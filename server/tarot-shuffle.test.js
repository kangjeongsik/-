import assert from "node:assert/strict";
import test from "node:test";
import { shuffleCardCount, shuffleCardVisible, shuffleProgress, tarotShuffleTime } from "../src/tarot-shuffle.js";
import { tarotDeck } from "../src/tarot-data.js";

test("C shuffle shows exactly 26 of 78 cards and returns to the original selection row", () => {
  const distances = tarotDeck.map((_, i) => i - Math.floor(tarotDeck.length / 2));
  assert.equal(tarotDeck.length, 78);
  assert.equal(shuffleCardCount, 26);
  assert.equal(distances.filter(distance => shuffleCardVisible(distance, 0)).length, 26);
  assert.equal(distances.filter(distance => shuffleCardVisible(distance, .359)).length, 26);
  assert.equal(distances.filter(distance => shuffleCardVisible(distance, .36)).length, 11);
  assert.deepEqual(distances.filter(distance => shuffleCardVisible(distance, 1)),
    [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]);
});

test("C shuffle uses 3.5 seconds of normalized progress after the renderer starts", () => {
  assert.equal(tarotShuffleTime, 3500);
  assert.equal(shuffleProgress(null, 5000), 0);
  assert.equal(shuffleProgress(1000, 900), 0);
  assert.equal(shuffleProgress(1000, 2750), .5);
  assert.equal(shuffleProgress(1000, 4500), 1);
  assert.equal(shuffleProgress(1000, 5500), 1);
});
