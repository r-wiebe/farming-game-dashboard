import test from "node:test";
import assert from "node:assert/strict";
import {
  STARTING_CASH,
  STARTING_DEBT,
  assetValue,
  canRecordOffTurn,
  netWorth,
  validateTransaction,
  harvestAmount,
  interestDue,
  startingAssets,
  winEligible,
  type Player,
} from "../src/rules.ts";
const p = (over: Partial<Player> = {}): Player => ({
  id: "p",
  token: "t",
  name: "Ryan",
  cash: 5000,
  debt: 0,
  assets: [],
  eliminated: false,
  auditPassed: false,
  ...over,
});
test("net worth includes asset value and subtracts notes", () => {
  const x = p({
    cash: 12000,
    debt: 3000,
    assets: [
      {
        id: "a",
        name: "Land",
        category: "land",
        quantity: 2,
        unitValue: 10000,
      },
    ],
  });
  assert.equal(assetValue(x), 20000);
  assert.equal(netWorth(x), 29000);
});
test("ordinary credit stops at $50,000", () => {
  assert.doesNotThrow(() =>
    validateTransaction(p({ debt: 49000 }), "borrow", 1000),
  );
  assert.throws(
    () => validateTransaction(p({ debt: 49000 }), "borrow", 1001),
    /50,000/,
  );
});
test("purchase requires 20% down and sufficient cash", () => {
  assert.doesNotThrow(() =>
    validateTransaction(p(), "purchase", 2000, {
      price: 10000,
      downPayment: 2000,
    }),
  );
  assert.throws(
    () =>
      validateTransaction(p(), "purchase", 1999, {
        price: 10000,
        downPayment: 1999,
      }),
    /20%/,
  );
});
test("host can override credit and down payment for refinancing", () =>
  assert.doesNotThrow(() =>
    validateTransaction(p({ debt: 50000 }), "purchase", 1, {
      price: 10000,
      downPayment: 1,
      hostOverride: true,
    }),
  ));
test("harvest calculation supports persistent doubled marker", () => {
  assert.equal(harvestAmount(220, 10), 2200);
  assert.equal(harvestAmount(220, 10, true), 4400);
});
test("interest is ten percent and money-rounded", () =>
  assert.equal(interestDue(12345.67), 1234.57));
test("win requires net assets, audit, and completed current year", () => {
  const x = p({ cash: 250000, auditPassed: true });
  assert.equal(winEligible(x, false), false);
  assert.equal(winEligible(x, true), true);
});
test("new players receive ten acres each of wheat and hay valued at $2,000 per acre", () => {
  const assets = startingAssets();
  assert.deepEqual(
    assets.map((a) => [a.name, a.quantity, a.category, a.unitValue]),
    [
      ["Wheat", 10, "grain", 2000],
      ["Hay", 10, "hay", 2000],
    ],
  );
  assert.equal(assetValue(p({ assets })), 40000);
});
test("players start with $5,000 cash and $5,000 in bank notes", () => {
  assert.equal(STARTING_CASH, 5000);
  assert.equal(STARTING_DEBT, 5000);
  assert.equal(
    netWorth(
      p({ cash: STARTING_CASH, debt: STARTING_DEBT, assets: startingAssets() }),
    ),
    40000,
  );
});
test("off-turn entries only allow acres, cows, and equipment purchases", () => {
  for (const category of ["land", "cattle", "equipment"])
    assert.equal(canRecordOffTurn("purchase", category), true);
  for (const category of ["grain", "hay", "fruit", "other"])
    assert.equal(canRecordOffTurn("purchase", category), false);
  assert.equal(canRecordOffTurn("income", "land"), false);
  assert.equal(canRecordOffTurn("expense", "equipment"), false);
});
