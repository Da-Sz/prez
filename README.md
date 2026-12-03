# Prez

> Lightweight PowerPoint + live interaction.

Prez is a browser-based presentation tool with live audience interaction built
in, not bolted on. Sign in, build a deck on a blank canvas, present fullscreen,
and let the audience answer multiple-choice polls from their phones in real
time — no app install, no account for spectators. Results animate onto the big
screen as votes arrive.

The full product and technical plan — decisions, architecture, the modular tool
registry, the realtime protocol and the issue backlog — lives in
[PLAN.md](PLAN.md).

---

## Status

🚧 **Phase 0 — infrastructure.** Done: repo hygiene (I-01), the Angular 22 +
Angular Material + Tailwind frontend scaffold with the dark/light theme switch
(I-02), the Spring Boot 4.2.0 / Java 25 backend scaffold (I-03), and the
three-service Docker Compose stack (I-04). Still to come: CI (I-05) and the
Phase 0 spike (I-06) — one focused PR per issue (see
[PLAN.md §15](PLAN.md) for the backlog). `docker compose up --build -d` is now
the one command needed to run the whole app.

## Run it with one command

Prez runs on the presenter's own machine — a local PostgreSQL container, with
no CDN, external fonts or cloud services at runtime. You only need
[Docker](https://docs.docker.com/get-docker/) with the Compose plugin; the
Compose flow needs no local Java, Node, Maven or npm install. Local development
of each app does need its toolchain — see the sections below.

The **first `docker compose up --build` needs internet** to pull the pinned
base images; later runs use Docker's local cache. For a machine with no
internet, see the base-image provisioning note in [PLAN.md §13.4](PLAN.md).

```bash
cp .env.example .env         # then set APP_BASE_URL and the passwords
docker compose up --build -d
docker compose logs -f
```

Open <http://localhost:8080>. To stop (the database volume is preserved):

```bash
docker compose down          # never add -v unless you want the data wiped
```

### Frontend development (I-02)

The Angular app lives in `frontend/`. With Node/npm installed locally:

```bash
cd frontend
npm ci
npm run build        # ng build (production)
npm run lint         # eslint (angular-eslint + typescript-eslint)
npm run format:check
npm start            # ng serve on http://localhost:4200
```

All Angular, Material, Tailwind and tooling versions are pinned exactly in
`frontend/package.json` and locked in `frontend/package-lock.json`. Styling is
Tailwind utility classes: the only stylesheets are `src/styles.css` (Tailwind
entry plus M3 token aliases) and `src/theme.scss` (the `mat.theme` mixin that
emits Angular Material's M3 tokens). There are no authored CSS rules. The app
uses system fonts and makes no external font or CDN requests.

### Backend development (I-03)

The Spring Boot app lives in `backend/`. With JDK 25 and Maven 3.9.x installed
locally:

```bash
cd backend
mvn verify           # Spotless format check + compile + tests
mvn spring-boot:run  # http://localhost:8080
```

`backend/pom.xml` pins Spring Boot **4.2.0** and `maven.compiler.release=25`.
Spring Boot Actuator exposes `/actuator/health`; an integration test asserts it
returns `UP`. The package layout separates `config`, `domain`, `api`, `session`
and `interaction`, and controllers return DTO records only.

### Line endings (Windows)

All text files are LF, enforced by `.gitattributes` and `.editorconfig`. This
matters because the backend image is built in a Linux container where Spotless
requires LF — copying a CRLF working tree into that container makes
`mvn package` fail.

Fresh clones are correct automatically. But a Windows checkout made **before**
`.gitattributes` existed can still hold CRLF files: `git pull` does not rewrite
unchanged files, so the backend build keeps failing there. Commit or stash any
local work first. **Run the refresh from the repository root** — the preceding
section `cd`s into `backend/`, where `.` would only cover backend files:

```bash
cd "$(git rev-parse --show-toplevel)"   # repository root, not backend/
git rm --cached -r .   # forget the cached CRLF entries
git reset --hard       # re-check out every tracked file with the LF rule
```

Or simply re-clone the repository. Untracked/ignored files such as `.env` are
not affected. Verify with `git ls-files --eol` — text files should report
`w/lf`; `w/crlf` means the refresh is still needed.

### Configuration

`.env.example` is committed and contains no secrets; copy it to `.env`
(gitignored) and edit the values before the first run:

| Variable | Example | Purpose |
|---|---|---|
| `POSTGRES_DB` | `prez` | PostgreSQL database name |
| `POSTGRES_USER` | `prez` | PostgreSQL user |
| `POSTGRES_PASSWORD` | `<change-me>` | PostgreSQL password |
| `APP_BASE_URL` | `http://localhost:8080` | **What the QR encodes.** Set to `http://<LAN-IP>:8080` for real presentations so phones can reach it. |
| `JWT_SECRET` | `<change-me>` | Auth / session secret |
| `APP_PORT` | `8080` | Host port for the frontend |

> ⚠️ `APP_BASE_URL` must be reachable from the audience's phones. Leaving it
> at `localhost` only works when a phone is the very same machine. Set it to
> your computer's LAN IP before presenting.

One `nginx` container serves the Angular SPA and proxies `/api/` and `/ws/` to
the Spring Boot backend; durable data lives on a named PostgreSQL volume. See
[PLAN.md §13](PLAN.md) for the full container layout and nginx configuration.

## Repository layout

```
.
├── .github/            # (I-05) CI workflow + issue/PR templates
├── frontend/           # Angular 22 + Angular Material SPA, nginx.conf (I-02, I-04)
│   └── .dockerignore  # build context for the frontend image
├── backend/            # Spring Boot, Java 25 — REST, WebSocket, auth (I-03, I-04)
│   └── .dockerignore  # build context for the backend image
├── .editorconfig       # shared formatting rules for frontend and backend
├── .env.example        # (I-04) committed, secret-free configuration template
├── .gitignore
├── compose.yaml        # (I-04) nginx + backend + db
├── LICENSE             # GNU GPL v3
├── PLAN.md             # product & technical plan
└── README.md
```

## Development / contributing

The workflow is one focused PR per GitHub issue:

```
issue #N → branch feat|fix|chore|docs/<N>-<slug> → small Conventional Commits
        → PR "Closes #N" → GitHub Actions CI → CodeRabbit review → fix → merge
```

Keep PRs small (~100–300 changed lines), commit in small logical steps, and
address every valid review finding before merging. Conventional Commit style:
`chore(docker): pin postgres tag`. The full checklist in `CONTRIBUTING.md`
arrives with I-05; the rationale is in [PLAN.md §14](PLAN.md).

## License

Distributed under the [GNU General Public License v3.0](LICENSE). See
[LICENSE](LICENSE) for the full text.
