# The Farming Game — Local Financial Dashboard

A vibe-coded, local-only companion for the physical board game. The board, dice, cards, pieces, seasons, and turn order stay on the table; this app supplies private player ledgers, shared standings, bank-rule validation, local persistence, host correction, and undo.

This is an independent, unofficial companion and is not affiliated with or endorsed by the publisher or rights holders of The Farming Game. A separately purchased physical copy of the game is required. This repository does not include or replace the board, cards, artwork, instructions, pieces, or other physical game materials. See [NOTICE.md](NOTICE.md) for trademark and copyright details.

Future rule work can use the structured [board-space reference](reference/README.md), which keeps exact financial and movement mechanics from the owner's photographed edition while summarizing the copyrighted board wording. It is reference data only and is not applied by the current app.

## Screenshots

All names, balances, assets, and transactions shown below are fictional demo data.

### Host dashboard

![Host dashboard showing four fictional players, playing order, financial graphs, and public activity](docs/images/demo-host-dashboard.png)

### Player ledger

<img src="docs/images/demo-player-ledger.png" alt="Phone-sized player ledger showing fictional balances and a turn in progress" width="420">

## Start and join

Requires Node.js 22.6 or newer. Install dependencies once, then the app can run without an internet connection.

```bash
npm install
npm start
```

Open the printed `Host` address on this computer and choose **Start new game**. The host screen displays a four-digit code. On each phone or tablet, open the printed `Players` URL while connected to the same Wi-Fi, enter that code and a name, and join. If a phone cannot connect, allow incoming Node connections in the computer firewall and confirm both devices are on the same non-guest Wi-Fi. Guest networks often block device-to-device traffic.

### Setup with a coding assistant

Codex, Claude Code, Cursor, or another coding assistant can set up the repository from this instruction:

> Install the dependencies, run the complete verification suite, start the local server, and report the Host and Players addresses. Keep the app local-only, do not expose it to the public internet, and do not modify or commit anything under `data/`.

The expected commands are `npm install`, `npm run build`, and `npm start`.

## Operation

- Players record card/board income, expenses, purchases, ordinary borrowing, repayments, harvest proceeds, and interest. Private cash, notes, assets, and records appear only to that player and the host.
- Every player starts with $5,000 cash, a $5,000 bank note, 10 acres of grain, and 10 acres of hay. Grain and hay are valued at $2,000 per acre.
- Host sees standings and public activity, and can pause, undo the latest transaction, correct a player, mark audits, and eliminate a bankrupt player.
- Games persist automatically in `data/games.json` after every change and survive refreshes or server restarts. **Host-only saved games:** the saved-game list is available only on the computer running the server. Phones and tablets can still join and play normally, but they cannot view or resume other saved games. **Save file** still downloads a portable JSON backup; `/restore.html` restores that backup when needed.
- The app enforces 20% purchase down payments, the $50,000 ordinary credit ceiling, available cash, 10% bank-note interest, harvest arithmetic, and the audited $250,000 win threshold. New-game setup can optionally replace that threshold with a house-rule net-worth goal. Calendar years remain on the physical board and are not recorded in the app. Refinancing and physical card/board outcomes remain host-supervised because the app cannot observe the board.

## Verification

```bash
npm run build
```

This runs syntax/type-stripping checks, lint, and the financial-rule test suite.

## Local data and security

- The server listens on the local network so phones and tablets on the same Wi-Fi can join. Do not expose its port to the public internet.
- Game data and reconnect tokens are stored in `data/games.json`. That directory is ignored by Git and must never be committed.
- Treat exported game JSON files as private game records. Store them outside the repository.
- This project has no cloud accounts, analytics, advertising, or external database.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a change. Coding agents also read [AGENTS.md](AGENTS.md), which directs them to test and commit requested changes on a feature branch and prepare an upstream pull request instead of leaving contributors to work out the GitHub handoff themselves. Security concerns should follow [SECURITY.md](SECURITY.md).

## License

The original dashboard software is available under the [MIT License](LICENSE). That license does not cover The Farming Game name, game materials, artwork, instructions, or other third-party intellectual property described in [NOTICE.md](NOTICE.md).
