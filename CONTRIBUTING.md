# Contributing to Prez

The workflow is **one focused PR per GitHub issue**.

```
issue #N -> branch feat/N-short-slug -> small regular commits -> PR "Closes #N"
        -> GitHub Actions CI -> CodeRabbit review -> fix every valid finding
        -> owner approval -> merge
```

## Branches

| Prefix | Use for |
|---|---|
| `feat/` | New functionality |
| `fix/` | Bug fixes |
| `chore/` | Tooling, infra, deps. |
| `docs/` | Documentation only. |

Name branches `<type>/<n>-<slug>`, e.g. `feat/3-angular-material-scaffold`.

## Commits

**Conventional Commits**: `type(scope): imperative summary`, lowercase, e.g.
`chore(docker): pin postgres tag`. Commit in small logical steps — each commit builds and passes lint. Never commit `.env` or secrets.

## The loop

1. Pick the next open issue (see [PLAN.md §15](PLAN.md)).
2. Branch from the latest `master`, implement, and commit regularly.
3. Open a small PR (~100-300 changed lines) with `Closes #N`, a test plan, and screenshots for any UI change (light + dark).
4. Wait for CI (`.github/workflows/ci.yml`) — Angular lint/build/tests, Java format check/build/tests, and a Compose build smoke.
5. Fix **every valid CodeRabbit finding**, replying in the thread with the reasoning. If one is declined, say why in the PR thread.
6. **Do not merge until CI is green, CodeRabbit has no unresolved findings, and the repository owner has explicitly approved.** A green check alone is not enough; several reviews have posted actionable comments despite a green run.

## Running it

`docker compose up --build -d` is the one-command run (see README). Never use
`docker compose down -v` unless you intend to delete the database volume.

## Standards

Full checklist in [PLAN.md §14.4](PLAN.md).
