# Board-space reference

`board-spaces.json` is a machine-readable transcription of the financial and movement mechanics visible in the owner's photographed 1979 board. It is kept for future app upgrades; the current app does not apply these spaces automatically.

The public file uses short original summaries instead of reproducing the board's full wording. Exact dollar amounts, percentages, multipliers, conditions, harvest adjustments, card draws, and destinations are retained. The photographs are not part of this repository.

## Conventions

- `week` is the space's order within its printed month while traveling from Christmas Vacation toward Spring Planting.
- Special spaces have no week number.
- `effects` are applied in array order.
- `timing` records when a movement occurs if it is not immediate.
- `harvestLabels` records the printed harvest names without guessing which spaces trigger them. Exact trigger ranges and the price/roll sheet still require a complete, square-on source image before they can be encoded.
- `sourcePhotos` identifies the user-provided photo numbers used for verification. It does not point to committed image files.

Before adding automatic rules, verify the relevant entry against the physical edition being played.
