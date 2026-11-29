# The Farming Game — Local Financial Dashboard

A vibe-coded, local-only companion for the physical board game. The board, dice, cards, pieces, seasons, and turn order stay on the table; this app supplies private player ledgers, shared standings, bank-rule validation, local persistence, host correction, and undo.

This is an independent, unofficial companion and is not affiliated with or endorsed by the publisher or rights holders of The Farming Game. A separately purchased physical copy of the game is required. This repository does not include or replace the board, cards, artwork, instructions, pieces, or other physical game materials. See [NOTICE.md](NOTICE.md) for trademark and copyright details.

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
- Games persist automatically in `data/games.json` after every change and survive refreshes or server restarts. Browser tokens reconnect each device. **Save file** downloads a portable JSON snapshot. To restore it, open `/restore.html` in the same host browser, choose the JSON save, and press **Restore game**. This advanced control stays outside the player flow.
- The app enforces 20% purchase down payments, the $50,000 ordinary credit ceiling, available cash, 10% bank-note interest, harvest arithmetic, and the audited $250,000 win threshold. New-game setup can optionally replace that threshold with a house-rule net-worth goal. Calendar years remain on the physical board and are not recorded in the app. Refinancing and physical card/board outcomes remain host-supervised because the app cannot observe the board.

## Source-rule interpretation

The supplied instruction photos establish that the game calls wheat acreage “grain,” the same 10 fruit acres count as both cherries and apples, livestock sales do not use harvest-rate matching, and doubled harvest markers persist until that crop sells. These physical ownership/marker facts stay on the board; the app accepts the applicable acreage, rate, and doubled state, then validates the calculation. Bankruptcy requires bank refinancing and forced asset sales before elimination; because the photographed instructions do not provide a universal liquidation price table, the host records those transactions and may correct totals rather than the app inventing prices.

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

Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a change. Security concerns should follow [SECURITY.md](SECURITY.md).

## License

The original dashboard software is available under the [MIT License](LICENSE). That license does not cover The Farming Game name, game materials, artwork, instructions, or other third-party intellectual property described in [NOTICE.md](NOTICE.md).
