# Prez — Product & Technical Plan

> **Status:** Decisions captured — ready to move into implementation planning. **No application code has been written yet.**
> **Last updated:** 2026-11-30
> §16 is the decision log from our planning session. §17 lists the few remaining free-text questions.
> Repo: `https://github.com/Da-Sz/prez.git` · branch `master` · §15 holds the issue backlog.

---

## 0. At a glance — the confirmed v1

| | Decision |
|---|---|
| **What it is** | A lightweight, browser-based presentation tool with live audience interaction built in. |
| **Runs on** | The presenter's computer, **local by default**; a domain / cloud deployment comes later. |
| **Run it with** | **`docker compose up`** — one command, no local Java/Node install needed. |
| **Frontend** | Angular 22 + TypeScript, **Angular Material**, with a **dark / light theme switch**. |
| **Backend** | Java 25 + latest stable Spring Boot / Spring Framework, with a **PostgreSQL container** running locally. |
| **Accounts** | **Real presenter auth** (email/username + password). Audience has **no account**, just a **required nickname** at join. |
| **Editor** | **Blank canvas only** in v1. Essential, **highly modular** toolkit: text, shapes, images, plus a poll tool. |
| **Animation** | **Only the live result updates on the poll component animate.** No slide transitions, no element animations. |
| **Interaction v1** | **Multiple-choice polls only.** One QR per session + required nickname. One vote per participant, **changeable until closed**. |
| **Results v1** | **Animated horizontal bars with counts and %.** The renderer is **swappable** (pie etc. later) without backend changes. |
| **Presenter stage** | Fullscreen, slide strip + next-slide preview, speaker notes, timer/clock, pinned QR. |
| **Audience phone** | Shows **only the current interaction** — one clean card, no mirrored slides. |
| **Files** | JSON save/load only. No PDF, PNG or PPTX in v1. |
| **Languages** | **English only in v1**; strings centralized so i18n is cheap later (Phase 4). |
| **Workflow** | GitHub issue per feature → short branch → regular small commits → small PR → **CodeRabbit review** → fix → merge. |
| **Architected for later** | Session history + per-participant statistics (Phase 2), post-session results export, more interaction tools, more result renderers, leaderboards using nicknames, i18n (Phase 4). |
| **Explicitly not planned** | Multiple presenters / co-editing, installable audience PWA, phone-as-remote, mirrored slides on phones. |
| **Deadline** | None — phase at a comfortable pace, step by step. |

**The single most important architectural requirement:** every tool and every result display must be **pluggable** — adding a new one should be a new module, not edits to existing code, and tools must be able to interact with each other through contracts rather than direct imports. See **§7**.

---

## 1. Vision

A lightweight, browser-based presentation tool with **live audience interaction built in, not bolted on**.

- **Presenter side:** log in, build a deck (text, shapes, images) on a blank canvas, then present it fullscreen.
- **Audience side:** scan one QR code, enter a nickname, land on a mobile web page (no app install), and respond to the interactions embedded in the deck.
- **Killer flow:** presenter shows a multiple-choice question → phones submit an answer → counts and percentages animate onto the big screen in real time.
- **After the talk (Phase 2):** the presenter reopens the session and sees the statistics — who answered what.

**Positioning:** *"Lightweight PowerPoint + live interaction."* Deliberately **not** a full PowerPoint clone — the focused 20% of authoring features that covers 80% of talks, plus best-in-class live interaction.

### Goals
- Zero install for the audience (mobile web via QR).
- **One command to run** (`docker compose up`), no local Java/Node toolchain required. The **first build needs internet** to pull the pinned base images; later runs use Docker's local image cache (§13.4).
- Sub-second perceived latency between a tap and a bar moving on the big screen.
- The presenter stays in control: open / close voting, reveal results, reset, advance.
- **Extensibility:** new tools and new visualizations can be added cheaply, without touching core code.
- **Clean, reviewable code:** small PRs that CodeRabbit can review properly.

### Non-goals for v1
- Not a full OOXML / PowerPoint editor; no PPTX import.
- Not a screen-sharing or video-conferencing tool.
- Not a general-purpose polling SaaS (Mentimeter / Kahoot clone) — polls live **inside** slides.
- No audience accounts, no email/PII collection from spectators.
- No slide transitions, no element entrance animations, no themes/templates.
- No i18n library, no second language.
- No session-history/statistics UI (data capture yes, UI in Phase 2).
- No multiple presenters, no co-editing, no installable PWA.

---

## 2. How it works (end-to-end)

1. **Sign in** — The presenter logs in with email/username + password. Their deck library is private to them.
2. **Author** — Build a deck on a blank 16:9 canvas. Slides contain visual elements and optionally **one interactive element** (a poll in v1).
3. **Start a session** — "Present" creates a session with a short room code and a QR code pointing at `/join/<code>` on `APP_BASE_URL`.
4. **Join** — Spectators scan the QR, **must enter a nickname**, and are attached to the session over a persistent realtime channel. One QR for the whole talk.
5. **Drive** — The presenter advances slides with keyboard / click. Reaching an interactive slide broadcasts `interaction:open` to all phones, which render the question + options.
6. **Respond** — A tap sends a vote. The server validates it (one per participant, changeable), tallies, persists it with the nickname, and broadcasts `interaction:results`.
7. **Visualize** — The presenter screen animates the results using the poll's chosen renderer (bars + % in v1). Results can be hidden until the presenter chooses to reveal.
8. **Close & continue** — The presenter closes or resets the interaction; phones return to a "waiting for the next question" state.
9. **Archive** — Stopping a session writes a snapshot (deck + participants + every attributed response) so Phase 2 can show statistics.

### Simplified sequence
```text
Phone (audience)        Backend (Spring)            Presenter (Angular)
     |                      |<---------------------------|  POST /api/auth/login
     |                      |  load deck library ------->|
     |  GET /join/ABC        |                            |
     |  + nickname --------->|  create participant        |
     |  WS connect           |--------------------------->|  session started, QR shown
     |<=====================>|<==========================>|
     |                       |  slide:change #5 (poll)    |
     |  interaction:open <---|<---------------------------|  next slide
     |  vote {optionId: 2} ->|  validate + tally + persist|
     |                       |  interaction:results  ----->|  bars animate
     |  interaction:results <|                            |
     |                       |  interaction:close  <-------|  close / reveal
     |                       |  archive session   <--------|  stop session
```

---

## 3. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | **Angular 22 + TypeScript** (strict mode) | Standalone components, signals for state, lazy-loaded feature modules. Routes: `/login`, `/library`, `/editor/:deckId`, `/present/:code`, `/join/:code`, `/history`. |
| UI library | **Angular Material** + **Tailwind CSS** | Material emits M3 design tokens (`mat.theme`); Tailwind utilities consume them via `--color-*` aliases, with a minimal generated stylesheet and **no authored CSS rules**. Tokens use `light-dark()`, so the **dark ↔ light theme switch** is one `color-scheme` swap. Bundle fonts locally — no CDN. |
| Backend | **Java 25** (LTS) | Virtual threads suit the realtime fan-out nicely. |
| Framework | **Spring Boot 4.2.0** (pinned) | Exact GA patch pinned at I-03 kickoff; Spring Framework version comes from Boot's managed dependencies. Java 25 toolchain via `maven.compiler.release`. No `latest` tags. |
| Auth | **Spring Security** | Email/username + password, hashed (bcrypt/Argon2), session cookie or JWT. Audience endpoints public; editor/presenter/history protected. |
| Realtime | **WebSocket (STOMP)** primary, **SSE + REST** fallback | STOMP gives per-session topics; the fallback covers venue networks that block WebSockets. |
| Persistence | **PostgreSQL** (container) | Repositories behind interfaces; migrations via Flyway/Liquibase. *Decision changed from embedded H2 — see §13.* |
| Containers | **Docker + Docker Compose** | Three services: `frontend` (nginx), `backend` (Spring), `db` (PostgreSQL). Multi-stage builds, one `docker compose up`. See §13. |
| CI | **GitHub Actions** | Lint, build, test and Docker build on every PR. See §14. |

> ⚠️ **Version check at kickoff:** confirm the current Angular 22.x patch, the compatible Angular Material version, Java 25, PostgreSQL tag and the latest Spring GA release, then pin all of them. **No `latest` image tags.** Angular's ~6-month cadence means a newer major may exist by the time we start — we use what you asked for unless you say otherwise.

---

## 4. Architecture

```text
 ┌───────────────────────────────────────────────────────────────────────┐
 │  Presenter browser (Angular 22 + Angular Material)                     │
 │  ┌──────────┐ ┌────────────┐ ┌──────────────┐ ┌────────────────────┐  │
 │  │ Auth /   │ │ Editor     │ │ Presenter    │ │ History / stats    │  │
 │  │ library  │ │ (registry) │ │ stage        │ │ (Phase 2)          │  │
 │  └──────────┘ └────────────┘ └──────────────┘ └────────────────────┘  │
 └──────────────────────────────┬────────────────────────────────────────┘
                                │ HTTP (nginx) + WebSocket
 ┌───────────────────────────────▼────────────────────────────────────────┐
 │  Spring Boot backend (single process)                                   │
 │  ┌────────────┐ ┌──────────────┐ ┌────────────┐ ┌──────────────────┐  │
 │  │ Security   │ │ Deck repo    │ │ Session    │ │ Interaction       │  │
 │  │ (presenter)│ │ (PostgreSQL) │ │ registry + │ │ handler strategies│  │
 │  │            │ │              │ │ tally      │ │ (pluggable)       │  │
 │  └────────────┘ └──────────────┘ └────────────┘ └──────────────────┘  │
 │  Archive writer → session snapshots + attributed votes                  │
 └───────────────────────────────┬────────────────────────────────────────┘
                                 │
 ┌───────────────────────────────▼────────────────────────────────────────┐
 │  Audience phones — mobile web, no install, no account, nickname only    │
 └────────────────────────────────────────────────────────────────────────┘
```

**Container layout (§13):**
```text
 browser ──> frontend (nginx :80) ──┬──> /        : Angular SPA (static)
                                    ├──> /api/    : proxy → backend:8080
                                    └──> /ws/     : proxy → backend:8080 (WS upgrade)
                       backend (Spring :8080) ──> db (PostgreSQL :5432, named volume)
```

**Key design choices**
- **Session-scoped live state.** A session owns the deck snapshot, current slide index, participants, and per-interaction tallies. Held in memory for speed; the durable copy lives in PostgreSQL.
- **The server is the source of truth for votes.** Clients never compute totals — they render exactly what the server broadcasts.
- **Votes are persisted from day one**, attributed to the participant's nickname, even before the statistics UI exists (Phase 2). Retrofitting attribution later would be painful.
- **Presenter → server → audience.** Never audience → audience.
- **Reconnection.** Each participant gets an ID kept in `sessionStorage`; on reconnect they re-attach and receive a full `session:state` snapshot. Votes are idempotent by `(interactionId, participantId)`.
- **QR payload.** `APP_BASE_URL + /join/<code>` — `APP_BASE_URL` is an env var, so pointing it at a LAN IP or later a domain is a config change, not a code change.
- **Deployment-agnostic.** No hardcoded `localhost`, no cloud-only SDKs; fonts and assets bundled locally so the running app depends on no external services. The pinned base images still have to reach Docker for the first build (§13.4).

---

## 5. Data model (sketch)

```ts
Presenter     { id, email, username, passwordHash, createdAt }
Deck          { id, presenterId, name, slides: Slide[], schemaVersion, updatedAt }
Slide         { id, background, elements: Element[], interaction?: Interaction,
                notes?, order }
Element       { id, type: string,           // registry key, NOT a closed union
                x, y, w, h, rotation, z, style, content }
Interaction   { id, type: string,          // 'poll' in v1, registry key
                question, options: [{ id, label }],
                status: 'draft' | 'open' | 'closed',
                settings: { changeable: true, showResultsLive, rendererId: 'bars-percent' } }
Session       { code, deckId, presenterId, currentSlideIndex,
                participants[], startedAt, state }
Participant   { id, sessionCode, nickname /* required */, joinedAt }
Vote          { interactionId, participantId, nickname, optionId, at,
                revision }                 // changeable ⇒ keep an audit trail
Results       { interactionId, total, counts: Record<optionId, number> }
SessionArchive{ id, sessionCode, presenterId, deckSnapshot,
                startedAt, endedAt, participants[], votes[], finalResults[] }
```

Notes:
- `type` is a **string registry key**, not a TypeScript union — this is what makes new tools addable without editing core types.
- `schemaVersion` + per-element `type` let older decks survive when new tools are added; unknown element types are preserved, not dropped.
- Decks are plain JSON — portable, diff-able, trivial to export/import.

---

## 6. Look & feel

**Angular Material throughout**, with a **dark / light theme toggle** (persisted per presenter). The slide canvas itself is always a blank white 16:9 surface in v1 — no built-in themes or templates.

### 6.1 Editor
```text
 ┌──────────────────────────────────────────────────────────────────────┐
 │ Prez   [+ Text] [▭ Shape] [🖼 Image] [📊 Poll]   │ ☀/🌙 │ ▶ Present │ │ ← toolbar
 ├────────────┬───────────────────────────────────────┬─────────────────┤
 │ Slides     │                                       │ Properties      │
 │ ┌────┐ 1   │      ┌───────────────────────────┐     │ ▸ Position      │
 │ │    │     │      │                           │     │ ▸ Typography    │
 │ └────┘     │      │      16 : 9 blank canvas  │     │ ▸ Fill / Stroke │
 │ ┌────┐ 2   │      │                           │     │ ▸ Interaction   │
 │ │ ▪▪ │ ◀   │      │                           │     │   question      │
 │ └────┘     │      │                           │     │   options       │
 │ [+ Add]    │      └───────────────────────────┘     │   renderer: ▾   │ ← bars / pie later
 ├────────────┴───────────────────────────────────────┴─────────────────┤
 │ ‹  Slide 2 of 12   ·   Saved   ·   100%   −  ───  +                  │
 └──────────────────────────────────────────────────────────────────────┘
```
Left = slide thumbnails (drag to reorder), center = WYSIWYG canvas, right = contextual inspector. The inspector is provided by the selected element's tool module (§7). The renderer dropdown comes from the result-renderer registry.

### 6.2 Presenter stage — fullscreen, distraction-free
```text
 ┌──────────────────────────────────────────────────────────────────────┐
 │                                                                      │
 │                    (current slide, 16:9, fullscreen)                  │
 │              "Which feature matters most to you?"                     │
 │                                                                      │
 │              ████████████████████░░░  42%  (18)   Live results      │
 │              ██████████░░░░░░░░░░░░░░  21%  (9)                    │
 │              ███████████████░░░░░░░░░░  33%  (14)                  │
 │                                                                      │
 │  ┌────────┐                                                           │
 │  │  QR    │  ABC123 · 41 joined   ‹ 2/12 ›   ⏱ 12:04   📝 notes      │ ← subtle bar
 │  └────────┘                                                           │
 └──────────────────────────────────────────────────────────────────────┘
```
QR pinned in a corner, participant count, slide strip + next preview, timer, speaker notes. Control bar auto-hides while presenting. Keyboard: `← →` navigate, `Space` next, `F` fullscreen, `Esc` leave.

### 6.3 Audience phone — one card, thumb-friendly
```text
 ┌─────────────────────┐
 │  Prez · Room ABC123 │
 │  ● Alice · connected│
 ├─────────────────────┤
 │  Which feature      │
 │  matters most?      │
 │  ┌───────────────┐  │
 │  │ ○ Live polls  │  │
 │  └───────────────┘  │
 │  ┌───────────────┐  │
 │  │ ✓ Export PDF  │  │ ← tap to confirm / change
 │  └───────────────┘  │
 │  ✓ Answer sent      │
 │  You can change it  │
 │  until it closes.   │
 └─────────────────────┘
```
Nickname entry is **required** on first join. Big tap targets, immediate local confirmation, no scrolling, fits a 360 px screen, follows the phone's light/dark setting. **Only the current interaction is shown — never a mirrored slide.**

---

## 7. Extensibility — a first-class requirement

> You asked for the toolkit to be **very modular**, for new tools to be **easy to add**, and for tools to be able to **interact with each other**, plus a **swappable results display**. This section is therefore part of the core architecture, not an afterthought. It is the main thing that separates this design from a quick prototype — and the main thing that keeps the code reviewable.

### 7.1 Frontend — the tool registry

Every tool (text, shape, image, poll, and all future ones) is a self-contained module implementing one contract:

```ts
interface ToolDefinition<T> {
  id: string;                       // registry key, stored in deck JSON
  label: string; icon: string; category: 'content' | 'interactive';
  createDefault(): T;               // new element dropped on the canvas
  renderer: Type<ElementRenderer<T>>;   // how it draws on the slide
  inspector: Type<Inspector<T>>;        // how it appears in the properties panel
  capabilities: { provides: string[]; consumes: string[] };
  serialize(e: T): unknown; deserialize(raw: unknown, version: number): T;
  validate(e: T): string[];
}
```

- Tools register through a DI **multi-provider token** (`TOOL_REGISTRY`) and are auto-discovered. Adding a tool = add one folder + one provider. **No switch statements in the canvas, no edits to core files.**
- The canvas renders elements with dynamic component creation keyed by `element.type`; the inspector does the same. A tool can be lazy-loaded so the initial bundle stays light.
- **Deck JSON is future-proof:** `schemaVersion` on the deck + `type` string on each element. Unknown types are preserved on load rather than discarded, so old decks keep working as tools are added.

### 7.2 Tool-to-tool interaction (without coupling)

- A **typed event bus / capability broker** instead of direct imports. Tools declare `provides` / `consumes` capabilities; the broker wires them at runtime.
- Example: the poll tool provides `resultSource`; any `ResultRenderer` consumes `resultSource`. A future pie chart subscribes to the same event — the poll tool never learns it exists.
- Example: a future theme tool provides `styleTokens`; every content tool consumes them.
- Rule: **tools never import each other.** If two tools need to cooperate, they do it through a capability contract.

### 7.3 Result-renderer registry (swappable displays)

```ts
interface ResultRenderer {
  id: string;                  // 'bars-percent' in v1
  label: string;
  component: Type<ResultsView>;
  supportsLive: boolean;
  minOptions?: number;
}
```

- v1 registers **`bars-percent`** (animated horizontal bars with counts and %).
- The presenter picks a renderer per interaction in the properties inspector; `Interaction.settings.rendererId` stores the choice.
- **The server sends pure tallies — renderers are 100% frontend.** Adding pie, donut, word cloud, leaderboard or a quiz reveal never touches the backend or the presenter stage.
- Planned later renderers: `pie`, `donut`, `wordcloud`, `leaderboard` (nicknames make leaderboards possible).

### 7.4 Backend — interaction handler strategies

- `InteractionHandler` strategy interface keyed by interaction type; Spring injects `Map<String, InteractionHandler>`.
- Adding a quiz or word cloud = one new `@Component`, **not** a new `if/else` branch. Each handler owns only validation + aggregation for its type.
- The `vote → validate → tally → persist → broadcast` pipeline is type-agnostic.
- Repositories sit behind interfaces (PostgreSQL today; still swappable later).

### 7.5 "Add a new tool" checklist (the acceptance test for this architecture)

1. Add one frontend folder implementing `ToolDefinition`; register it in the DI token.
2. (If interactive) add one Spring `@Component` implementing `InteractionHandler`.
3. (If a new chart) add one `ResultRenderer` registration.
4. **Zero changes** to the canvas, presenter stage, vote pipeline, protocol, or existing tools.

If step 4 ever fails, the architecture has drifted and should be fixed before adding more tools.

> **Don't over-engineer:** registries are plain interfaces + DI tokens + a small event bus. No module federation, no plugin marketplace, no speculation about tools we haven't planned. §7.5 is the only complexity we deliberately pay for.

---

## 8. Feature catalogue (confirmed)

| Area | Feature | Priority |
|---|---|---|
| Auth | Presenter login (email/username + password), protected editor/library/history | **v1** |
| Library | Create / open / edit decks, private per presenter | **v1** |
| Editor | Blank canvas, 16:9, no themes/templates | **v1** |
| Editor | Text boxes (font, size, color, alignment) | **v1** |
| Editor | Shapes (rect, ellipse, line, arrow), fill & stroke | **v1** |
| Editor | Images (upload / paste / URL), fit & crop | **v1** |
| Editor | Move, resize, rotate, z-order, align, duplicate, delete | **v1** |
| Editor | Undo / redo (command stack) | **v1** |
| Editor | Slides: add, duplicate, delete, reorder, thumbnails | **v1** |
| Editor | Zoom, snap-to-grid / guides, grouping, connectors, gradients, custom fonts | Later |
| Editor | **Modular tool registry + capability broker** | **v1 (architecture)** |
| Animation | Slide transitions, element entrance animations | **Not in v1** |
| Animation | **Live result updates on the poll component** | **v1 — the only animation** |
| Themes | Built-in themes / theme editor / PPTX theme import | **Not in v1** |
| UI | Angular Material, dark ↔ light theme switch | **v1** |
| Interactive | Multiple-choice polls + live results | **v1** |
| Interactive | Quiz, word cloud, Q&A/upvotes, reactions, rating, ranking, open feedback | Later |
| Interactive | Leaderboards using nicknames | Later |
| Results | `bars-percent` renderer + swappable renderer registry | **v1** |
| Results | Pie / donut / word cloud / leaderboard renderers | Later |
| Session | Start / stop session, room code + QR | **v1** |
| Session | **Nickname required at join**, stored with every vote | **v1** |
| Session | Open / close / reset interaction, hide / reveal results | **v1** |
| Session | One vote per participant, changeable until closed | **v1** |
| Session | Reconnect + full state re-sync | **v1** |
| Presenter | Fullscreen stage, keyboard nav | **v1** |
| Presenter | Slide strip + next-slide preview, speaker notes, timer/clock | **v1** |
| Presenter | Phone as remote control | **Not planned** |
| Audience | Mobile join page, required nickname, vote UI, "waiting" state | **v1** |
| Audience | Mirrored slides / deck browser on phone | **Not in v1** |
| Audience | Installable PWA / offline audience page | **Not planned** |
| History | Persist attributed votes + session snapshots from day one | **v1 (data)** |
| History | Session list + statistics view ("who answered what") | **Phase 2 (confirmed)** |
| I/O | Save / load deck as JSON | **v1** |
| I/O | Post-session results export (CSV/report) | Later (Phase 2) |
| I/O | PDF / PNG export, PPTX import | **Not planned for now** |
| Platform | Docker Compose (nginx + backend + db) | **v1** |
| Platform | GitHub Actions CI + issue/PR templates | **v1 (infra)** |
| Platform | Multi-language UI (i18n) — English only, strings centralized | **Phase 4** |
| Platform | Cloud / domain deployment + HTTPS | Later (Phase 4) |
| Platform | Accessibility pass, load testing | Later |

---

## 9. Realtime protocol (draft)

**Client → server**
`session:join {code, nickname}`, `vote:submit {interactionId, optionId}`, `presenter:slide {index}`, `presenter:interaction:open | close | reset | reveal`, `presenter:session:stop`

**Server → clients**
`session:state` (full snapshot on connect), `slide:changed`, `interaction:opened`, `interaction:results` (coalesced, throttled ~100 ms), `interaction:closed`, `participant:count {total}`

**Topics:** `/topic/session/{code}/…` for broadcasts, `/app/…` for inbound, `/user/queue/…` for presenter-private messages.

**Rules**
- Votes are idempotent by `(interactionId, participantId)`. A changed vote creates a new revision; the tally uses the latest.
- Result broadcasts are throttled so a burst of taps doesn't flood phones.
- The server sends **plain tallies**, never rendered charts — renderers are frontend-only (§7.3).
- On reconnect, the client receives a full `session:state` to re-sync.
- REST handles auth, deck CRUD, history and export; WebSocket handles live session traffic.
- nginx must forward `Upgrade` / `Connection` headers on `/ws/` (§13).

---

## 10. Non-functional

- **Latency:** vote → on-screen bar update under 300 ms on a LAN.
- **Scale:** assumed **small room (<50)**, designed to handle a few hundred concurrent phones without a rewrite. *Assumption — confirm in §17.*
- **No external runtime services:** no CDNs, no external fonts, no analytics, no cloud API calls at runtime — Angular Material and fonts bundled locally, all three containers run on the presenter's machine. The first `docker compose up` still needs internet to pull the pinned base images (§13.4).
- **Security / privacy:**
  - Presenter passwords hashed; auth required for editor, library, history and presenter controls.
  - Random 6-character room codes; audience endpoints public but scoped to a session and rate-limited; no CORS wildcard.
  - **Nickname is required.** Votes are attributed to nicknames and persisted. No email/PII is collected from spectators, but answers are *not* anonymous to the presenter. The join page must say so plainly, and must also disclose that **v1 uses plain HTTP on the LAN**, so someone able to observe the network could also read nicknames and answers in transit (e.g. *"Your nickname and answers are recorded and visible to the presenter. This connection is not encrypted, so others on this network could see them too."*).
  - Nicknames appear in saved statistics; they are **not displayed live in v1**, but are available for future leaderboards.
  - No secrets in code, image or logs; env vars only; containers run as non-root.
- **Resilience:** refreshing the presenter tab must not kill the session; participant reconnect re-syncs state; PostgreSQL holds the durable copy on a named volume.
- **Accessibility:** keyboard navigation in the editor, WCAG-AA contrast in both themes, 44 px tap targets on phones, `prefers-reduced-motion` respected.
- **Extensibility:** §7.5 is the acceptance test. Prefer a small registry over a plugin framework.
- **Simplicity:** no speculative abstractions, YAGNI, small focused modules. CodeRabbit reviews every PR — see §14.

---

## 11. Risks & mitigations

| Risk | Mitigation |
|---|---|
| LAN URL in a QR (phones can't resolve a laptop hostname) | `APP_BASE_URL` env var set to the machine's LAN IP; show a short join code as fallback. |
| **QR points at `localhost` by mistake** | Document `APP_BASE_URL` prominently in `.env.example` and README; validate at session start. |
| HTTPS / mixed-content when the domain arrives | Plain HTTP on LAN in v1; terminate TLS at deploy time. No hardcoded scheme. **Public internet exposure (Phase 4 domain deployment) is gated on working HTTPS + secure WebSockets (WSS) and an HTTPS join URL**, verified before widening access and preserved on rollback; otherwise stay in local mode (LAN access only). LAN phone access in v1 is not covered by this gate. The join notice discloses the v1 plaintext link (§10). |
| WebSockets blocked (or by nginx) | Explicit `Upgrade` headers in `nginx.conf`; SSE + REST fallback path. |
| Images bloat deck JSON / in-memory sessions | Resize and compress on upload, cap file size. |
| **Modularity tax — over-engineering v1** | Keep registries tiny. No module federation, no plugin marketplace. Validate with §7.5. |
| **Compose is 3 containers, not 1** | Accepted trade-off for the conventional layout. Healthchecks + `depends_on: service_healthy` make startup deterministic. |
| **Auth on a local app with no mail server** | No mail server needed in v1 — recovery path to be decided (§17). |
| **"Cloud" wording vs local DB** | Resolved: PostgreSQL container runs locally; Phase 4 hosted deployment is config-only. |
| **Nickname-attributed votes vs audience privacy** | Disclose clearly on the join page; never collect emails. |
| Angular Material theming / bundle size | M3 tokens for one-switch dark/light; tree-shake; bundle fonts locally. |
| Scope creep toward a full PowerPoint clone | Keep the "20% of features" rule; PPTX import explicitly out of scope. |
| Exact framework versions | Pin at kickoff (§3). |

---

## 12. Roadmap (proposed phases)

No deadline — we work through issues step by step, one small PR at a time.

- **Phase 0 — Infrastructure & spike.**
  - Repo hygiene, `.github` templates, GitHub Actions CI, **Docker Compose stack (nginx / backend / db)**.
  - Scaffold Angular 22 + Material (dark/light) and Spring Boot (Java 25).
  - Pin all versions.
  - Prove: WebSocket loop + QR join with a real phone on a LAN, Spring Security login, and the **tool registry pattern with one dummy tool**.
- **Phase 1 — v1 vertical slice.**
  - Presenter auth, deck library (PostgreSQL), JSON save/load.
  - Blank-canvas editor with the essential modular toolkit: text, shape, image, poll.
  - Session + QR + **required nickname** join; one changeable vote; live animated bars + %.
  - Fullscreen stage with slide strip/next preview, speaker notes, timer, pinned QR.
  - Audience join page; presenter open/close/reset/reveal; session stop → archive snapshot.
  - **Persist attributed votes and session snapshots from day one.**
  - Dark/light theme switch.
- **Phase 2 — Consolidation + history (stats UI confirmed here).** Undo/redo polish, reconnect resilience, **session history view with per-participant statistics**, **post-session results export**, accessibility basics, `prefers-reduced-motion`.
- **Phase 3 — New tools & displays (proving the registry).** Quiz, word cloud, Q&A/reactions; `pie` / `donut` / `leaderboard` renderers (nicknames); slide transitions + element entrances. Each should land via §7.5 with zero core changes.
- **Phase 4 — Reach & polish.** Deploy behind a domain + HTTPS (config-only), **i18n** (extract centralized strings + add a locale), full accessibility pass, load test for a few hundred phones, final docs. **HTTPS + secure WebSockets (WSS) + an HTTPS join URL are prerequisites for public internet exposure (this Phase 4 domain deployment)** (§11); if they cannot be verified or a rollback would drop back to plaintext, do not widen access. v1 LAN phone access stays plain HTTP and is outside this gate.

**Not in the roadmap** (per your answers): multiple presenters / co-editing, audience PWA, PDF/PNG export, PPTX import, phone-as-remote, mirrored slides on phones.

---

## 13. Docker & Compose

**Goal: `docker compose up` is the only command needed to run the whole app.** No local Java, Node, Maven or npm required.

### 13.1 Layout — the conventional decoupled stack

| Service | Image / build | Role |
|---|---|---|
| `frontend` | Multi-stage: `node:24.22.3-alpine` builds Angular → `nginx:1.29.8-alpine` (non-root, port 8080) | Serves the Angular SPA, proxies `/api/` and `/ws/` to `backend` |
| `backend` | Multi-stage: `maven:3.9.16-eclipse-temurin-25` build → `eclipse-temurin:25.0.5.1_2-jre` runtime (non-root) | REST + WebSocket + auth + persistence |
| `db` | `postgres:18.7-alpine` | PostgreSQL, data on a named volume |

`compose.yaml`: one named network, one named volume for PG data, `depends_on: db: condition: service_healthy`, healthchecks on backend (`/actuator/health`) and db (`pg_isready`), restart policy `unless-stopped`, non-root users, **pinned tags (never `latest`)**, ports exposed only for `frontend`.

### 13.2 nginx.conf responsibilities
- `try_files $uri $uri/ /index.html` for Angular client-side routing.
- `location /api/` → `proxy_pass http://backend:8080;`.
- `location /ws/` → WebSocket upgrade (`proxy_http_version 1.1`, `Upgrade`, `Connection "upgrade"`, longer read timeout).
- gzip + long cache headers for hashed assets, no-cache for `index.html`.

### 13.3 Configuration
`.env.example` (committed) → `.env` (gitignored), containing:
```dotenv
POSTGRES_DB=prez
POSTGRES_USER=prez
POSTGRES_PASSWORD=<change-me>
APP_BASE_URL=http://localhost:8080   # set to http://<LAN-IP>:8080 for real presentations
JWT_SECRET=<change-me>               # or session secret
APP_PORT=8080
```
`APP_BASE_URL` is what the QR encodes — it must be reachable from the phones. No secret is ever baked into an image or committed.

### 13.4 Commands (README)
```bash
cp .env.example .env      # then set APP_BASE_URL + passwords
docker compose up --build -d
docker compose logs -f
docker compose down       # keeps the volume; never use -v unless you want data wiped
```
Open `http://localhost:8080`.

**Prerequisite: image provisioning.** Every base-image tag is pinned (§3, §13.5). The **first `docker compose up --build` needs internet**: Compose pulls the base images and the builds run `npm ci`, Maven and `apt-get`, which fetch dependencies the base images do not contain. Later runs use Docker's local cache.

For a machine with no internet, build the stack on a connected machine and export the resulting images together with PostgreSQL (`docker save -o prez-images.tar prez-frontend prez-backend postgres:18.7-alpine`, using the Compose project name `prez`). Transfer the archive **plus `compose.yaml` and a `.env` prepared from `.env.example`** — the offline machine has no checkout, so `docker compose up` needs both files locally. Load the images (`docker load -i prez-images.tar`), then start the stack **without rebuilding** (`docker compose up -d` from the directory holding `compose.yaml`, no `--build`). This supports offline *startup* only; it does not promise offline *builds*. Offline operation was never a v1 requirement (G1) — this is an optional deployment recipe, not a guarantee.

### 13.5 Good practices (CodeRabbit will check these)
Multi-stage builds · `.dockerignore` for both images · non-root runtime users · healthchecks + `depends_on` · pinned base-image tags · named volume with no host-path coupling · env-only config · no secrets in layers or logs · `.editorconfig` shared between front and back.

> **Decision change:** the earlier "embedded H2 file DB on the machine" becomes **PostgreSQL in a container**. It is still local (runs on the presenter's machine), and it makes the Phase 4 hosted deployment a config-only change. Repository interfaces keep the code decoupled either way.

---

## 14. GitHub workflow & coding standards

Repo: `https://github.com/Da-Sz/prez.git`, default branch `master`.

### 14.1 The loop (one issue at a time)
```text
issue #N → branch feat/N-short-slug → small regular commits → PR "Closes #N"
        → GitHub Actions CI → CodeRabbit review → fix every valid finding → merge
        → next issue
```
- **CodeRabbit reviews pull requests, not issues.** That is exactly why one issue must equal one small, focused PR.
- Target **~100–300 changed lines per PR**; split the issue if it grows beyond that.
- **Commit regularly, step by step**: small logical commits, each one builds and passes lint. No "wip" dumps, no single mega-commit.
- Branch names: `feat/<n>-<slug>`, `fix/<n>-<slug>`, `chore/<n>-<slug>`, `docs/<n>-<slug>`.
- **Conventional Commits**: `feat(editor): add text tool`, `fix(ws): reconnect on stale session`, `chore(docker): pin postgres tag`. Imperative, scoped, lowercase.
- PR description: summary, `Closes #N`, test plan, screenshots for any UI change.

### 14.2 CI (`.github/workflows/ci.yml`)
On every PR: Angular lint + build + unit tests · Java format check + build + tests · `docker compose build` smoke · no secrets printed. CI must be green before merge.

### 14.3 Repo files
`.github/ISSUE_TEMPLATE/feature.md`, `.github/pull_request_template.md`, `CONTRIBUTING.md` (the loop above), `.editorconfig`, `.gitignore`, `.dockerignore`, `.env.example`, `README.md`. Optional `.coderabbit.yaml` to tune review aggressiveness.

### 14.4 Coding standards — the checklist CodeRabbit will enforce

**TypeScript / Angular**
- `strict: true`; **no `any`**, no unjustified non-null assertions.
- Standalone components, signals, `ChangeDetectionStrategy.OnPush`, `takeUntilDestroyed` for subscriptions.
- **All HTML templates live in a dedicated `.html` file** (`templateUrl`); no inline `template:` strings. Enforced by `@angular-eslint/component-max-inline-declarations` with `template: 0`, plus `no-restricted-syntax` on `Component` decorators so identifier-valued `template` properties are rejected too.
- No business logic in templates; small single-purpose components; pure functions for geometry/tally math.
- Tool modules never import each other (§7.2); deck JSON goes through `serialize`/`deserialize`.

**Java / Spring**
- Constructor injection only; DTOs/records at the API boundary, **never expose entities**.
- Bean Validation (`@Valid`) on inbound DTOs; explicit error responses and HTTP status codes.
- No raw types, no `System.out`, no swallowed exceptions, no empty catch blocks; SLF4J logging.
- Repositories behind interfaces; `InteractionHandler` strategies instead of `if/else` type chains (§7.4).
- Flyway/Liquibase migrations for every schema change.

**General**
- No hardcoded URLs, credentials or secrets; env/config only.
- No dead code, no commented-out code, no `TODO` without a linked issue.
- YAGNI: no speculative abstractions — **except the §7 registries, which are a stated requirement**.
- Meaningful names, small functions, one responsibility per file.
- Tests for every new piece of pure logic (vote tally, changeable-vote revision, registry lookup, renderers); tests run in CI.
- Accessibility for UI work: labels, keyboard, AA contrast in both themes, 44 px tap targets, `prefers-reduced-motion`.
- Docs: README updated for any run/config change; **PLAN.md §16 updated whenever a decision changes**.
- Address **every valid CodeRabbit finding** before merge; if one is declined, say why in the PR thread.

### 14.5 Issue timing — done
**Phase 0–1 tickets are created on GitHub** (issues **#2–#21**, opened 2026-11-30) with the eight custom labels. Phase 2–4 tickets stay in this plan as a provisional backlog and get opened in small batches at kickoff.

A `gh` write-permission probe consumed issue **#1** and was removed by GitHub, so numbering starts at #2. Nothing else was left behind.

### 14.6 GitHub permissions reference

| Operation | Classic PAT scope | Fine-grained PAT permission (on `Da-Sz/prez`) |
|---|---|---|
| `git add` / `commit` / `checkout` / `switch` / `branch` / `status` / `diff` / `log` / `stash` | **none — purely local, no network** | none |
| `git fetch` / `git pull` (HTTPS remote) | `repo` (or `public_repo`) | Contents: Read |
| `git push` commits / branches | `repo` (or `public_repo`) | Contents: Read and write |
| `git push` a file under `.github/workflows/` | additionally `workflow` | Workflows: Read and write |
| `gh issue create` | `repo` / `public_repo` | Issues: Read and write |
| `gh issue close` / edit / comment / label / milestone | `repo` / `public_repo` | Issues: Read and write (covers labels) |
| `gh pr create` / merge / review | `repo` / `public_repo` | Pull requests: Read and write + Contents: Read |
| GitHub Actions CI | **none** — built-in `GITHUB_TOKEN` is automatic | — |
| CodeRabbit reviews | **none from me** — GitHub App installed by the owner | — |

Recommended single token: **classic PAT with `repo` + `workflow`**. `gh auth setup-git` wires it as the git credential helper for pushes. Note that `gh auth status` only proves a token is *valid*, and `gh repo view` succeeds on a **public** repo even unauthenticated — neither proves write access. A write probe (create a label + create an issue) is the only reliable check.

---

## 15. Issue backlog

One issue = one focused PR. `S` = a sitting, `M` = a couple. Local IDs `I-xx` are stable references used here and in commit messages until GitHub numbers exist.

### Phase 0 — Infrastructure (created 2026-11-30)

| ID | Title | Depends on | Size |
|---|---|---|---|
| I-01 | Repo hygiene: `.gitignore`, `.dockerignore`, `.editorconfig`, README, LICENSE check | — | S |
| I-02 | Scaffold Angular 22 app with Angular Material + dark/light theme tokens | I-01 | S |
| I-03 | Scaffold Spring Boot (Java 25) with `/actuator/health` + base package structure | I-01 | S |
| I-04 | Docker Compose: nginx + backend + PostgreSQL, multi-stage Dockerfiles, `.env.example`, healthchecks | I-02, I-03 | M |
| I-05 | GitHub Actions CI (lint, build, test, Docker build) + issue/PR templates + CONTRIBUTING.md | I-01 | M |
| I-06 | Phase 0 spike: WebSocket + QR join on a real LAN phone + tool-registry proof | I-04 | M |

### Phase 1 — v1 (created 2026-11-30)

| ID | Title | Depends on | Size |
|---|---|---|---|
| I-07 | Presenter auth: entity, migration, register/login, password hashing, Spring Security, protected routes | I-03 | M |
| I-08 | Deck CRUD REST (DTOs + validation, private per presenter) + deck JSON schema, `schemaVersion`, save/load | I-07 | M |
| I-09 | Login + deck library screens (Angular Material) | I-02, I-08 | S |
| I-10 | **Tool registry contract + DI token + capability broker** (architecture core, §7.1–7.2) | I-02 | M |
| I-11 | Editor shell: slide strip, blank 16:9 canvas, properties inspector, slide add/duplicate/delete/reorder | I-10 | M |
| I-12 | Content tools: text + shape | I-10 | M |
| I-13 | Image tool (upload / paste / URL, fit & crop) | I-10 | S |
| I-14 | Element operations (move/resize/rotate/z-order/align/duplicate/delete) + undo/redo command stack | I-11 | M |
| I-15 | Session model + room code + QR generation/pinning (`APP_BASE_URL`) + WebSocket/STOMP setup | I-04, I-08 | M |
| I-16 | Join with **required nickname** + reconnect/full-state re-sync + audience join page + waiting state | I-15 | M |
| I-17 | Presenter stage: fullscreen, keyboard nav, slide strip/next preview, speaker notes, timer/clock | I-11, I-15 | M |
| I-18 | Poll tool + `InteractionHandler` strategy + vote endpoint (one changeable vote, attributed, persisted) | I-10, I-15 | M |
| I-19 | Tally + throttled results broadcast + **result-renderer registry** + animated bars+% component | I-18 | M |
| I-20 | Presenter controls (open/close/reset/reveal) + session stop → archive snapshot | I-18, I-19 | S |

### Phase 2–4 — provisional (stay in PLAN.md for now)

| ID | Title | Phase |
|---|---|---|
| P2-01 | Session history list + per-participant statistics view ("who answered what") | 2 |
| P2-02 | Post-session results export (CSV/report) | 2 |
| P2-03 | Reconnect resilience + edge-case tests; accessibility pass; `prefers-reduced-motion` | 2 |
| P3-01 | Quiz interaction tool (proves §7.5) | 3 |
| P3-02 | Word cloud tool | 3 |
| P3-03 | Q&A + reactions tool | 3 |
| P3-04 | `pie` / `donut` result renderers + per-interaction renderer picker UI | 3 |
| P3-05 | Leaderboard renderer using nicknames | 3 |
| P3-06 | Slide transitions + element entrance animations | 3 |
| P4-01 | Domain + HTTPS deployment (config-only) | 4 |
| P4-02 | i18n: extract centralized strings + add second locale | 4 |
| P4-03 | Load test (few hundred phones) + final README/architecture docs | 4 |

Each GitHub issue body should contain: **context**, **acceptance criteria**, **out of scope**, **test plan**, and a link back to this plan's section. Labels: `phase-0`/`phase-1`/…, `frontend`/`backend`/`infra`, `size:S`/`size:M`.

**GitHub issue mapping (2026-11-30):** I-01→#2 · I-02→#3 · I-03→#4 · I-04→#5 · I-05→#6 · I-06→#7 · I-07→#8 · I-08→#9 · I-09→#10 · I-10→#11 · I-11→#12 · I-12→#13 · I-13→#14 · I-14→#15 · I-15→#16 · I-16→#17 · I-17→#18 · I-18→#19 · I-19→#20 · I-20→#21. All on [Da-Sz/prez](https://github.com/Da-Sz/prez/issues). Issue #1 was a `gh` write-permission probe removed by GitHub, so numbering starts at #2.

---

## 16. Decision log

All decisions from our planning sessions, 2026-11-30.

| # | Question | Decision | Affects |
|---|---|---|---|
| A1 | How do phones reach the app? | **Local / LAN by default; a domain may come later.** Config-driven `APP_BASE_URL`. | §3, §4, §13 |
| A2 | Where are decks saved / accounts? | **Saved in the app's backend DB; no audience accounts, but a presenter account exists.** | §3, §4, §5 |
| A3 | How do spectators join / get identified? | **One QR per session + nickname.** | §2, §4, §9 |
| A4 | Interactive types in v1? | **Multiple-choice polls only.** | §5, §8, §12 |
| B1 | Editor capability? | **Essential toolkit**, but with the explicit requirement that it be **very modular**: new tools easily addable and able to interact with each other. | §7 (core section), §8 |
| B2 | Import / export formats? | **JSON save/load only.** | §8, §12 |
| B3 | Animation? | **None in v1** for slides/elements. | §8 |
| B4 | Templates / theming? | **Blank canvas only in v1.** | §6, §8 |
| C1 | What do spectators see on their phones? | **Current interaction only.** | §6.3, §8 |
| C2 | Presenter controls? | **Slide strip + next preview, speaker notes, timer/clock.** No phone-as-remote. | §6.2, §8 |
| C3 | Voting rules? | **One vote per participant, changeable until closed.** | §5, §9 |
| C4 | Results display? | **Animated bars + % in v1**, future switch to pie/other → swappable renderer registry. | §7.3, §8 |
| D1 | Visual style? | **Angular Material**, with **dark / light theme selection**. | §3, §6 |
| D2 | "Cloud" storage clarified? | **Backend DB on the machine** (local persistence). | §3, §4, §13 |
| D3 | Presenter account scope? | **Normal auth (email/username + password).** Private deck library + **old presentation sessions with statistics of who answered what**. | §3, §4, §5, §12 |
| D4 | Extras to architect for? | **Post-session results export** + **multi-language UI** — yes. **Co-editing** + **PWA** — no. | §8, §12 |
| E1 | Session history / statistics in v1 or Phase 2? | **Phase 2.** (Vote data is still captured in v1.) | §8, §12, §15 |
| E2 | Which languages for i18n? | *User asked what i18n means.* → **Deferred to Phase 4** (F3). | §8, §12 |
| E3 | Nickname policy? | **Required.** Saved in stats; **may be displayed for leaderboards in future**. Not shown live in v1. | §5, §8, §10 |
| E4 | Deadline / target event? | **None.** Phase at a comfortable pace, step by step. | §12, §14 |
| E5 | Confirm the animation split? | **Only live result updates on the poll component animate.** No slide/element animations. | §0, §8 |
| F1 | Docker Compose shape? | **Most conventional: nginx + backend + DB** (3 services), one `docker compose up`. | §0, §3, §13 |
| F2 | When to create GitHub issues? | **Open Phase 0–1 tickets now** — done: **#2–#21** with 8 custom labels. Phase 2–4 backlog stays in PLAN.md. | §14.5, §15 |
| F3 | What to do about i18n? | **Defer to Phase 4.** v1 English-only, strings centralized, **no i18n library in v1**. | §0, §8, §12 |
| G1 | Must v1 run with no internet? | **No — never a user requirement.** The "fully offline / no internet needed" wording was a planning assumption and has been removed. The first `docker compose up` needs internet to pull the pinned base images (or images pre-loaded); §13.4 documents the optional offline provisioning recipe. The no-CDNs / no-external-runtime-services constraint stays. | §0, §1, §4, §10, §13, §17, README |
| G2 | Frontend styling approach? | **Tailwind CSS utilities, with only a minimal generated stylesheet** (`@import "tailwindcss"` plus the `mat.theme` M3-token mixin). No authored CSS rules. Angular Material theming stays, so D1 is unchanged. | §3, §6, §14.4 |
| G3 | Backend framework version? | **Spring Boot 4.2.0** — current GA at I-03 kickoff, pinned in `backend/pom.xml` with `maven.compiler.release=25`. Spring Framework comes from Boot's managed dependencies. | §3, §13 |

---

## 17. Still open — remaining free-text questions

**Resolved in this round:** stats UI → Phase 2 · nickname → required · deadline → none · animation → poll results only · i18n → deferred to Phase 4 · Docker → 3-service Compose (nginx + backend + PostgreSQL) · issues → **Phase 0–1 created on GitHub (#2–#21)** · gh installed · **"no internet" wording removed — never a user requirement (G1)** · frontend styling → Tailwind utilities + minimal CSS (G2).

**Still unanswered** (low impact — happy to proceed on assumptions):

1. **Name & branding.** I used "Prez" as a placeholder — what should the app actually be called?
2. **Audience size.** I assumed a small room (<50) but designed for a few hundred. Real target?
3. **Password recovery.** For a local app with no mail server, do you want a recovery path (reset file / admin CLI), or is "no reset in v1" fine?
4. **Export format.** You picked post-session results export — CSV, JSON, or an on-screen printable report?
5. **Which language(s)** when Phase 4 arrives (and which stays the default).

Once these are settled (or you say "go with the assumptions"), the next step is implementation: create the Phase 0–1 GitHub issues, then start at I-01. **No code until you say go.**
