# Contributing

Thanks for helping improve the local Farming Game dashboard.

By submitting a contribution, you agree that it may be distributed under the repository's MIT License. Do not submit third-party game artwork, card text, rulebook pages, scans, or other material you do not have permission to license.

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

## Scope

This application complements the physical game. Do not add copied board artwork, card scans, rulebook pages, or other copyrighted game materials. Document any rule interpretation and keep host overrides available where the physical outcome cannot be verified by software.
