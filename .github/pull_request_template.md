## Summary

<!-- What changed and why. -->

Closes #N

## Test plan

<!-- Commands run and their results. CI must be green. -->

- [ ] `npm ci && npm run lint && npm run format:check && npm test && npm run build` (frontend)
- [ ] `mvn -B -ntp verify` (backend)
- [ ] `docker compose -f compose.yaml config -q && docker compose -f compose.yaml build`

## Screenshots

<!-- Required for any UI change: light + dark theme. Delete this section if none. -->

| Light | Dark |
|---|---|
|  |  |

---
One issue = one small PR. Follow CONTRIBUTING.md and Conventional Commits. Address every valid CodeRabbit finding before merge.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
