import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const board = JSON.parse(
  fs.readFileSync(new URL("../reference/board-spaces.json", import.meta.url), "utf8"),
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
