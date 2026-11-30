import test from "node:test";
import assert from "node:assert/strict";
import {
  ASSET_CATALOG,
  STARTING_CASH,
  STARTING_DEBT,
  assetValue,
  canRecordOffTurn,
  consolidateAssets,
  netWorth,
  validateTransaction,
  harvestAmount,
  interestDue,
  interestDueAtRate,
  movePlayer,
  playersMatchingName,
  startingAssets,
  winEligible,
  type Player,
} from "../src/rules.ts";
import {
  isLoopbackAddress,
  savedGameSummaries,
} from "../src/saved-games.ts";
import { contributionStatus } from "../src/repository.ts";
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
test("saved games are summarized newest first for the host landing screen", () => {
  const summaries = savedGameSummaries({
    older: {
      code: "1111",
      hostToken: "older-token",
      createdAt: "2026-01-01T12:00:00.000Z",
      players: [{ id: "p1", name: "Alex" }],
      transactions: [],
      currentPlayerId: "p1",
    },
    newer: {
      code: "2222",
      hostToken: "newer-token",
      createdAt: "2026-01-02T12:00:00.000Z",
      updatedAt: "2026-01-03T12:00:00.000Z",
      players: [
        { id: "p2", name: "Jamie" },
        { id: "p3", name: "Taylor" },
      ],
      transactions: [],
      currentPlayerId: "p3",
    },
  });
  assert.deepEqual(
    summaries.map((game) => [game.code, game.currentPlayerName, game.playerCount]),
    [
      ["2222", "Taylor", 2],
      ["1111", "Alex", 1],
    ],
  );
  assert.equal(summaries[0].token, "newer-token");
});
test("saved-game access recognizes only loopback addresses", () => {
  assert.equal(isLoopbackAddress("127.0.0.1"), true);
  assert.equal(isLoopbackAddress("::1"), true);
  assert.equal(isLoopbackAddress("::ffff:127.0.0.1"), true);
  assert.equal(isLoopbackAddress("192.168.1.25"), false);
});
test("repository changes are detected before host shutdown", () => {
  assert.deepEqual(
    contributionStatus({
      porcelain: " M src/server.ts",
      branch: "contrib/shutdown",
      upstream: "origin/contrib/shutdown",
      ahead: 1,
    }).reasons,
    [
      "Uncommitted code changes",
      "1 local commit has not been pushed",
      "Feature branch contrib/shutdown may still need a pull request",
    ],
  );
  assert.equal(
    contributionStatus({
      porcelain: "",
      branch: "main",
      upstream: "origin/main",
      ahead: 0,
    }).pending,
    false,
  );
});
test("an existing player name can reconnect without creating a duplicate", () => {
  const players = [p({ id: "one", name: "Ryan Wiebe" }), p({ id: "two", name: "Ryan Yost" })];
  assert.deepEqual(
    playersMatchingName(players, "  ryan wiebe  ").map((player) => player.id),
    ["one"],
  );
  assert.deepEqual(playersMatchingName(players, "New Player"), []);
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
test("host can adjust player order without changing the players", () => {
  const players = [
    { id: "one" },
    { id: "two" },
    { id: "three" },
    { id: "four" },
  ];
  assert.deepEqual(
    movePlayer(players, "one", "up", "three").map((player) => player.id),
    ["three", "one", "four", "two"],
  );
  assert.deepEqual(
    movePlayer(players, "three", "down", "three").map(
      (player) => player.id,
    ),
    ["three", "four", "one", "two"],
  );
});
test("matching asset purchases consolidate into one quantity", () => {
  const assets = consolidateAssets([
    { id: "first", name: "Fruit", category: "fruit", quantity: 5, unitValue: 5000 },
    { id: "second", name: "fruit", category: "fruit", quantity: 5, unitValue: 5000 },
  ]);
  assert.equal(assets.length, 1);
  assert.equal(assets[0].id, "first");
  assert.equal(assets[0].quantity, 10);
  assert.equal(assetValue(p({ assets })), 50000);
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
test("interest supports a player-entered percentage and validates its amount", () => {
  assert.equal(interestDue(12345.67), 1234.57);
  assert.equal(interestDueAtRate(5000, 7.5), 375);
  assert.doesNotThrow(() =>
    validateTransaction(p({ debt: 5000 }), "interest", 375, {
      percentage: 7.5,
    }),
  );
  assert.throws(() =>
    validateTransaction(p({ debt: 5000 }), "interest", 500, {
      percentage: 7.5,
    }),
  );
});
test("win requires net assets, audit, and completed current year", () => {
  const x = p({ cash: 250000, auditPassed: true });
  assert.equal(winEligible(x, false), false);
  assert.equal(winEligible(x, true), true);
  assert.equal(winEligible(p({ cash: 100000, auditPassed: true }), true, 100000), true);
});
test("new players receive ten acres each of grain and hay valued at $2,000 per acre", () => {
  const assets = startingAssets();
  assert.deepEqual(
    assets.map((a) => [a.name, a.quantity, a.category, a.unitValue]),
    [
      ["Grain", 10, "grain", 2000],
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
test("asset catalog uses the confirmed board values", () => {
  assert.deepEqual(
    Object.fromEntries(ASSET_CATALOG.map((a) => [a.key, a.unitValue])),
    {
      grain: 2000,
      hay: 2000,
      "hay-inheritance": 2000,
      fruit: 5000,
      cow: 500,
      tractor: 10000,
      harvester: 10000,
      ahtanum: 20000,
      rattlesnake: 30000,
      cascade: 40000,
      toppenish: 50000,
    },
  );
});
test("Uncle Bert's Hay inheritance requires $10,000 cash and adds standard-value Hay", () => {
  assert.doesNotThrow(() =>
    validateTransaction(p({ cash: 10000 }), "purchase", 10000, {
      assetKey: "hay-inheritance",
      price: 10000,
      downPayment: 10000,
      quantity: 10,
    }),
  );
  assert.throws(() =>
    validateTransaction(p({ cash: 10000 }), "purchase", 2000, {
      assetKey: "hay-inheritance",
      price: 10000,
      downPayment: 2000,
      quantity: 10,
    }),
    /full cash payment/,
  );
});
test("catalog purchases reject altered board values", () => {
  assert.doesNotThrow(() =>
    validateTransaction(p(), "purchase", 100, {
      assetKey: "cow",
      price: 500,
      downPayment: 100,
      quantity: 1,
    }),
  );
  assert.throws(
    () =>
      validateTransaction(p(), "purchase", 100, {
        assetKey: "cow",
        price: 600,
        downPayment: 100,
        quantity: 1,
      }),
    /board value/,
  );
});
test("off-turn entries only allow acres, cows, and equipment purchases", () => {
  for (const category of [
    "land",
    "grain",
    "hay",
    "fruit",
    "cattle",
    "equipment",
  ])
    assert.equal(canRecordOffTurn("purchase", category), true);
  assert.equal(canRecordOffTurn("purchase", "other"), false);
  assert.equal(canRecordOffTurn("income", "land"), false);
  assert.equal(canRecordOffTurn("expense", "equipment"), false);
});
