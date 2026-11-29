# Board-space reference

`board-spaces.json` is a machine-readable transcription of the financial and movement mechanics visible in the owner's photographed 1979 board. `harvest-roll-sheet.json` records every photographed Hay, Fruit, Grain, and Livestock payout for dice rolls 1–6. `game-rules.json` records the setup, movement, harvest, banking, purchase-window, bankruptcy, and end-game mechanics confirmed by the photographed instructions. These files are kept for future app upgrades; the current app does not apply them automatically.

The public file uses short original summaries instead of reproducing the board's full wording. Exact dollar amounts, percentages, multipliers, conditions, harvest adjustments, card draws, and destinations are retained. The photographs are not part of this repository.

## Conventions

- `week` is the space's order within its printed month while traveling from Christmas Vacation toward Spring Planting.
- Special spaces have no week number.
- `effects` are applied in array order.
- `timing` records when a movement occurs if it is not immediate.
- `harvestBoundaries` records the month/week spaces enclosed by each colored harvest band.
- Harvest proceeds are stored as arrays aligned with each table's `quantities` array. For example, the third value for roll 4 is the payout for the third listed quantity.
- `sourcePhotos` identifies the user-provided photo numbers used for verification. It does not point to committed image files.

Before adding automatic rules, verify the relevant entry against the physical edition being played.
