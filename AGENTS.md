# AGENTS.md — Farming Game Dashboard

This file contains project-specific instructions for Codex, Claude Code, Cursor, and other coding agents working in this repository.

## Finish and verify changes

- Keep changes focused on the user's request.
- Preserve saved games. Never commit or replace files under `data/` or `work/`.
- Do not add game scans, photographs, copied card text, copied rulebook text, or other third-party game materials.
- Run `npm run build` before declaring a code change complete. Fix failures and add tests for changed behavior.
- Add a plain-language entry under **Unreleased** in `docs/RELEASE-NOTES.md` for user-visible changes.

## Prepare every contribution for upstream review

Unless the user explicitly says the work is private or must stay local, leave completed changes ready to merge into the public upstream repository:

1. Confirm the upstream repository is `https://github.com/r-wiebe/farming-game-dashboard` and fetch its current `main` branch.
2. Work on a focused branch named `contrib/<short-description>` (use the tool's required branch prefix instead if its environment imposes one). Never force-push or commit directly to upstream `main`.
3. Complete the implementation, tests, release note, and documentation before asking the user anything about GitHub.
4. Run `npm run build`, review the diff, and commit the finished work with a concise message.
5. Detect the contributor's GitHub setup:
   - If they have write access to upstream, push the feature branch there.
   - Otherwise, use their existing fork. If no fork exists, prepare to create one with GitHub CLI and add it as a writable remote.
6. Prepare a pull request into `r-wiebe/farming-game-dashboard:main` using `.github/pull_request_template.md`. Include what changed, how it was tested, and any rule interpretation or data migration.
7. Immediately before creating a public fork, pushing a public branch, or opening the pull request, ask one clear confirmation because that publishes code and text under the contributor's GitHub account. Do not ask them how contribution workflows work or hand them a list of Git commands.
8. After confirmation, create the fork if needed, push the branch, open a ready-for-review pull request, and return its link. Use a draft pull request only when the user explicitly requests unfinished review.

If GitHub authentication or tooling is unavailable, still leave a tested, committed feature branch and report the single concrete blocker. Do not leave uncommitted work or make the contributor design the handoff themselves.

## Pull-request quality

- One purpose per pull request; exclude unrelated cleanup.
- Never include saved games, player names, tokens, local IP addresses, `.env` files, or generated QR codes.
- Explain visible behavior rather than internal implementation details.
- Link an issue when one exists, but an issue is not required for a useful contribution.
- Maintainers decide whether and when a pull request is merged.
