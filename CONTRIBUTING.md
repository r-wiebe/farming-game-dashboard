# Contributing

Thanks for helping improve the local Farming Game dashboard.

By submitting a contribution, you agree that it may be distributed under the repository's MIT License. Do not submit third-party game artwork, card text, rulebook pages, scans, or other material you do not have permission to license.

Coding agents automatically read [AGENTS.md](AGENTS.md). It tells Codex, Claude Code, Cursor, and similar tools to finish changes on a tested feature branch and prepare a pull request back to this repository. The agent should handle the branch, commit, fork detection, and pull-request draft; the contributor only confirms immediately before anything is published through their GitHub account.

## Development

1. Install Node.js 22.6 or newer.
2. Run `npm ci`.
3. Start the development server with `npm run dev`.
4. Keep changes focused and do not commit anything from `data/` or `work/`.

Before opening a pull request, run:

```bash
npm run build
```

This runs the syntax checks, lint, and financial-rule tests. Add or update tests when changing calculations, purchase validation, debt rules, turn order, or win eligibility.

## Pull requests

Submit changes to `r-wiebe/farming-game-dashboard:main` from a focused feature branch. Contributors without upstream write access should push that branch to their fork. The pull-request template records the change, verification, safety checks, and any game-rule interpretation so the maintainer can evaluate it without reconstructing the work.

## Scope

This application complements the physical game. Do not add copied board artwork, card scans, rulebook pages, or other copyrighted game materials. Document any rule interpretation and keep host overrides available where the physical outcome cannot be verified by software.
