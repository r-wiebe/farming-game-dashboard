# Release notes

## Unreleased

### Added

- The host dashboard can safely turn off the local server; if repository changes are detected, it first offers a coding-agent prompt for preparing a GitHub pull request.
- The host start screen now lists games saved on that computer with players, current turn, and last-played time, and can resume them after the server restarts.
- New-game setup can keep the official $250,000 finish line or set an optional house-rule net-worth goal for that game.
- The Uncle Bert inheritance preset requires $10,000 cash and adds 10 Hay acres at their normal $20,000 asset value without financing.
- Players can open a payoff modal beside their bank-note balance and record a full or partial debt payment.
- Active players can choose bank-note interest, enter a percentage, and add the calculated expense against their own debt to the current turn.
- Active players now see every item added during the current turn and the net cash gained or lost before finishing; the summary persists through refreshes and server restarts.
- Asset purchase presets now include grain and hay at $2,000 per acre, fruit at $5,000 per acre, cows at $500 each, $10,000 tractors and harvesters, and the four confirmed lifetime ridge leases.
- Players can buy grain, hay, and fruit acreage between turns, along with cows, equipment, and land.
- New players begin with $5,000 cash and a $5,000 bank note.
- In-progress host dashboard keeps players in playing order, emphasizes available cash and debt, and shows net-worth progress as secondary context.
- New players begin with 10 acres each of grain and hay, valued at $2,000 per acre.
- Host dashboard QR code for opening the local join page directly from a phone.
- Local Farming Game dashboard with private phone ledgers, shared host standings, a four-digit join code, automatic financial rule checks, local save/resume, host corrections, and undo.

### Changed

- The app’s start/join and host-code screens now clearly state that every device must use the same local, non-guest Wi-Fi network.
- Public-repository documentation now explains installation, local-data privacy, contribution checks, security reporting, and the project’s independent fan-made status.
- The original dashboard code is MIT licensed, with a separate notice clarifying that the physical game, trademarks, and copyrighted game materials are not included or licensed.
- The host player list now rotates with the turn: the current player stays on top and the player who just finished moves to the bottom.
- The host dashboard now merges each player’s cash, debt, net worth, graphs, status, and correction control into one compact row, highlights the current turn, and lets the host adjust playing order.
- A player’s net-worth progress bar turns green when they reach or exceed the $250,000 goal.
- Asset purchase quantities now use the game’s packages: 10 Grain acres for $20,000, 10 Hay acres for $20,000, 5 Fruit acres for $25,000, and 10 livestock-auction cows for $5,000 per quantity.
- Waiting players no longer see an Off-turn purchase card; purchasing assets stays in the active-turn flow.
- Choosing a regular month now immediately opens the Week 1–4 chooser.
- Asset purchases no longer require a Month and Week; the board-space picker stays available for the other turn items.
- Wheat is now consistently called Grain, and existing Wheat and Grain holdings merge into one Grain quantity without changing their value.
- Turn descriptions now use Month and Week buttons; regular months offer weeks 1–4, while Christmas Vacation, Spring Planting, Independence Day Bash, and Harvest Moon require no week.
- Income and Expense are now large one-tap turn buttons, while less common transaction types remain under More options.
- Buying more of an already-owned matching asset now increases its quantity instead of creating another asset line.
- Ridge purchase presets now use the complete option-to-buy totals: $20,000 for Ahtanum, $30,000 for Rattlesnake, $40,000 for Cascade, and $50,000 for Toppenish.
- A turn now asks for its board-space or card description only once, and every entered line item can be edited before the turn is finished.
- Harvest proceeds are now entered directly as an amount and description, without rate, acreage, or doubled-harvest fields.
- Asset purchases no longer repeat the down payment in a generic amount field, and preset assets hide custom name and category fields.
- The host financial dashboard now uses more of the screen while public activity stays in a compact sidebar.
- The join QR code is hidden after the first player joins so the host screen prioritizes game standings.
- Players can add multiple financial entries during their turn, then finish it to advance in playing order. Off-turn entries are limited to purchases of acres, cows, and equipment.
- The active turn now has a dedicated host banner and correction control, while each player's available cash is the dashboard's dominant figure.
- Undone transactions and their undo records no longer clutter the visible activity feed.
- Removed the special 10% interest shortcut; players record board-triggered interest as a normal expense.
- Live updates no longer collapse transaction menus or interrupt players while they are entering an item.
- Mobile turn entry now separates repeated item entry from the final finish-turn action with full-width controls.
- Removed calendar-year tracking from the current game workflow.

### Fixed

- Joining with an existing player's name now reconnects that device to the saved player instead of adding a duplicate player.
- Purchase activity now names the asset and quantity bought instead of showing only the board space and payment.
- The bank-note payoff button now stays aligned to the right of the balance row.
- Host dashboard debt bars now use the $50,000 maximum player debt as their fixed scale.
- Mobile cards, turn summaries, edit controls, forms, and long labels now stay within the phone screen and stack cleanly at narrow widths.
