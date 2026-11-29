import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const board = JSON.parse(
  fs.readFileSync(new URL("../reference/board-spaces.json", import.meta.url), "utf8"),
);
const rollSheet = JSON.parse(
  fs.readFileSync(new URL("../reference/harvest-roll-sheet.json", import.meta.url), "utf8"),
);
const gameRules = JSON.parse(
  fs.readFileSync(new URL("../reference/game-rules.json", import.meta.url), "utf8"),
);

test("board reference has unique ordered spaces and valid movement targets", () => {
  assert.equal(board.spaces.length, 49);
  assert.deepEqual(
    board.spaces.map((space: { sequence: number }) => space.sequence),
    Array.from({ length: 49 }, (_, index) => index + 1),
  );
  const ids = new Set(board.spaces.map((space: { id: string }) => space.id));
  assert.equal(ids.size, board.spaces.length);
  for (const space of board.spaces) {
    for (const effect of space.effects) {
      if (effect.type === "move_to") assert.ok(ids.has(effect.target), effect.target);
    }
  }
});

test("board reference preserves verified financial values", () => {
  const byId = Object.fromEntries(board.spaces.map((space: { id: string }) => [space.id, space]));
  assert.deepEqual(byId["christmas-vacation"].effects.map((effect: { amount: number }) => effect.amount), [1000, 5000]);
  assert.equal(byId["january-1"].effects[0].percentage, 10);
  assert.equal(byId["march-1"].effects[0].amount, 2000);
  assert.equal(byId["july-4"].effects[0].amount, 50);
  assert.equal(byId["august-4"].effects[0].amount, -50);
  assert.equal(byId["november-4"].effects[0].amount, 1000);
  assert.equal(byId["december-1"].effects[0].amount, 500);
});

test("board reference preserves the colored harvest boundaries", () => {
  const spaces = new Set(board.spaces.map((space: { id: string }) => space.id));
  const boundaries = Object.fromEntries(
    board.harvestBoundaries.map((boundary: { id: string }) => [boundary.id, boundary.spaceIds]),
  );
  for (const spaceIds of Object.values(boundaries) as string[][]) {
    for (const spaceId of spaceIds) assert.ok(spaces.has(spaceId), spaceId);
  }
  assert.deepEqual(boundaries["first-hay-cutting"], ["may-3", "may-4", "june-1", "june-2"]);
  assert.deepEqual(boundaries["livestock-sales"], ["september-3", "september-4", "october-1"]);
  assert.deepEqual(boundaries["corn-harvest"], ["december-1", "december-2"]);
});

test("harvest roll sheet has complete dice rows aligned to its quantities", () => {
  assert.deepEqual(Object.keys(rollSheet.tables), ["hay", "fruit", "grain", "livestock"]);
  for (const table of Object.values(rollSheet.tables) as Array<{
    quantities: number[];
    proceedsByRoll: Record<string, number[]>;
  }>) {
    assert.deepEqual(Object.keys(table.proceedsByRoll), ["1", "2", "3", "4", "5", "6"]);
    for (const proceeds of Object.values(table.proceedsByRoll)) {
      assert.equal(proceeds.length, table.quantities.length);
      assert.ok(proceeds.every((amount) => Number.isInteger(amount) && amount > 0));
    }
  }
});

test("harvest roll sheet preserves photographed corner and irregular values", () => {
  assert.equal(rollSheet.tables.hay.proceedsByRoll["1"][0], 400);
  assert.equal(rollSheet.tables.hay.proceedsByRoll["5"][5], 13200);
  assert.equal(rollSheet.tables.fruit.proceedsByRoll["6"][3], 70000);
  assert.deepEqual(rollSheet.tables.grain.proceedsByRoll["4"], [3800, 7500, 11300, 15000, 18800, 22500]);
  assert.equal(rollSheet.tables.livestock.proceedsByRoll["3"][5], 16800);
  assert.equal(rollSheet.tables.livestock.proceedsByRoll["6"][5], 45000);
});

test("instruction reference preserves setup, bank, and end-game values", () => {
  assert.equal(gameRules.setup.startingCash, 5000);
  assert.equal(gameRules.setup.startingBankNotes, 5000);
  assert.equal(gameRules.setup.startingOptionToBuyCards, 2);
  assert.equal(gameRules.bank.minimumPurchaseDownPaymentPercentage, 20);
  assert.equal(gameRules.bank.ordinaryCreditLimit, 50000);
  assert.equal(gameRules.bankruptcy.cashShortfallBeforeCreditLimit.refinanceFee, 1000);
  assert.equal(gameRules.bankruptcy.cashShortfallAtCreditLimit.salePricePercentageOfOriginalPurchasePrice, 50);
  assert.equal(gameRules.endGame.fullTimeFarmerThreshold, 250000);
  assert.equal(gameRules.endGame.winner, "highest_net_worth");
});

test("instruction reference preserves harvest and ownership rules", () => {
  assert.equal(gameRules.harvest.frequency, "first_landing_in_each_colored_harvest_season");
  assert.equal(gameRules.harvest.repeatLandingInSameSeason.secondHarvest, false);
  assert.equal(gameRules.harvest.repeatLandingInSameSeason.applyLandingSpace, true);
  assert.equal(gameRules.harvest.livestockSale.reducesOwnedCows, false);
  assert.equal(gameRules.doubledHarvest.double, "rate_chart_payout");
  assert.equal(gameRules.doubledHarvest.doNotDouble, "acreage");
  assert.deepEqual(gameRules.ownershipEquivalencies[0].alsoHarvestsAs, ["wheat", "corn"]);
  assert.deepEqual(gameRules.ownershipEquivalencies[1].alsoHarvestsAs, ["cherries", "apples"]);
});
