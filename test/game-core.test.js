// Unit tests for Fruitopia's pure game core.
// Runs under Node's built-in test runner (>= v18):
//     node --test test/
//
// No external deps, no bundler, no browser needed.

const test = require('node:test');
const assert = require('node:assert/strict');

const GC = require('../game-core.js');

// ────────────────────────────────────────────────────────────
// Deterministic RNG: yields a preset sequence then loops.
// Tests pass this in wherever createFruit or rollBomb accept an rng.
// ────────────────────────────────────────────────────────────
function seqRng(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

// ── getRank ─────────────────────────────────────────────────
test('getRank: score 0 returns Fruit Salad Beginner', () => {
  assert.equal(GC.getRank(0).label, 'Fruit Salad Beginner');
});

test('getRank: score at rank boundary (500) stays in lowest rank', () => {
  assert.equal(GC.getRank(500).label, 'Fruit Salad Beginner');
});

test('getRank: score 501 crosses into Smoothie Specialist', () => {
  assert.equal(GC.getRank(501).label, 'Smoothie Specialist');
});

test('getRank: score 2000 stays Smoothie Specialist', () => {
  assert.equal(GC.getRank(2000).label, 'Smoothie Specialist');
});

test('getRank: score 2001 is Blade Apprentice', () => {
  assert.equal(GC.getRank(2001).label, 'Blade Apprentice');
});

test('getRank: score 5001 is GOD OF THE ORCHARD', () => {
  assert.equal(GC.getRank(5001).label, 'GOD OF THE ORCHARD');
});

test('getRank: score 999999 still GOD rank (Infinity upper bound)', () => {
  assert.equal(GC.getRank(999999).label, 'GOD OF THE ORCHARD');
});

test('getRank: negative score falls back to beginner, no crash', () => {
  assert.equal(GC.getRank(-50).label, 'Fruit Salad Beginner');
});

test('getRank: NaN falls back safely', () => {
  assert.equal(GC.getRank(NaN).label, 'Fruit Salad Beginner');
});

// ── comboPoints ─────────────────────────────────────────────
test('comboPoints: combo < 3 gives just base points', () => {
  assert.equal(GC.comboPoints(10, 1), 10);
  assert.equal(GC.comboPoints(10, 2), 10);
});

test('comboPoints: combo >= 3 adds 50-point bonus', () => {
  assert.equal(GC.comboPoints(10, 3), 60);
  assert.equal(GC.comboPoints(10, 7), 60);
});

// ── isSliceHit ──────────────────────────────────────────────
test('isSliceHit: finger on top of fruit hits', () => {
  const hit = GC.isSliceHit({ x: 100, y: 100 }, { x: 100, y: 100, size: 40 });
  assert.equal(hit, true);
});

test('isSliceHit: finger just inside padding hits', () => {
  // distance = 49; size + padding = 40 + 10 = 50 → hit
  const hit = GC.isSliceHit({ x: 149, y: 100 }, { x: 100, y: 100, size: 40 });
  assert.equal(hit, true);
});

test('isSliceHit: finger outside padding misses', () => {
  // distance = 60; size + padding = 50 → miss
  const hit = GC.isSliceHit({ x: 160, y: 100 }, { x: 100, y: 100, size: 40 });
  assert.equal(hit, false);
});

test('isSliceHit: null finger returns false (no crash)', () => {
  assert.equal(GC.isSliceHit(null, { x: 0, y: 0, size: 10 }), false);
});

test('isSliceHit: null fruit returns false (no crash)', () => {
  assert.equal(GC.isSliceHit({ x: 0, y: 0 }, null), false);
});

// ── computeVelocity ─────────────────────────────────────────
test('computeVelocity: prev null returns 0', () => {
  assert.equal(GC.computeVelocity(null, { x: 0, y: 0 }, 16), 0);
});

test('computeVelocity: 16px in 16ms → velocity 16', () => {
  const v = GC.computeVelocity({ x: 0, y: 0 }, { x: 16, y: 0 }, 16);
  assert.equal(v, 16);
});

test('computeVelocity: dtMs clamped to >=1 so no division by zero', () => {
  // dt = 0 → clamped to 1. 10px / 1ms * 16 = 160
  const v = GC.computeVelocity({ x: 0, y: 0 }, { x: 10, y: 0 }, 0);
  assert.equal(v, 160);
});

test('computeVelocity: diagonal movement uses Pythagoras', () => {
  // 3-4-5 triangle → dist 5, dt 16ms → v = 5
  const v = GC.computeVelocity({ x: 0, y: 0 }, { x: 3, y: 4 }, 16);
  assert.equal(v, 5);
});

// ── rollBomb ────────────────────────────────────────────────
test('rollBomb: RNG below chance returns true', () => {
  assert.equal(GC.rollBomb(() => 0.05, 0.13), true);
});

test('rollBomb: RNG above chance returns false', () => {
  assert.equal(GC.rollBomb(() => 0.20, 0.13), false);
});

test('rollBomb: RNG exactly equal to chance returns false (strict <)', () => {
  assert.equal(GC.rollBomb(() => 0.13, 0.13), false);
});

// ── createFruit ─────────────────────────────────────────────
test('createFruit: throws on non-positive dimensions', () => {
  assert.throws(() => GC.createFruit({ width: 0, height: 600 }));
  assert.throws(() => GC.createFruit({ width: 800, height: -1 }));
});

test('createFruit: produces a bomb when RNG forces it', () => {
  // rng sequence: first call drives the bomb roll (0 < 0.13 → bomb)
  const rng = seqRng([0.01, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
  const f = GC.createFruit({ width: 800, height: 600, rng });
  assert.equal(f.def.isBomb, true);
  assert.equal(f.def.name, 'bomb');
});

test('createFruit: produces a non-bomb fruit when RNG says so', () => {
  // First RNG call 0.99 → no bomb, then 0 → first fruit (watermelon)
  const rng = seqRng([0.99, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]);
  const f = GC.createFruit({ width: 800, height: 600, rng });
  assert.equal(f.def.isBomb, undefined);
  assert.equal(f.def.name, 'watermelon');
});

test('createFruit: spawn position respects width bounds', () => {
  const rng = seqRng([0.99, 0.5, 0.0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
  const f = GC.createFruit({ width: 800, height: 600, rng });
  assert.ok(f.x >= 0 && f.x <= 800, `x out of bounds: ${f.x}`);
  assert.equal(f.y, 660); // height + 60
});

test('createFruit: higher difficulty yields faster vy (more negative)', () => {
  const rngA = seqRng([0.99, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
  const rngB = seqRng([0.99, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
  const slow = GC.createFruit({ width: 800, height: 600, rng: rngA, difficulty: 1 });
  const fast = GC.createFruit({ width: 800, height: 600, rng: rngB, difficulty: 2 });
  assert.ok(fast.vy < slow.vy, `expected fast.vy (${fast.vy}) < slow.vy (${slow.vy})`);
});

// ── nextDifficulty ──────────────────────────────────────────
test('nextDifficulty: no-op when not on a step boundary', () => {
  assert.equal(GC.nextDifficulty(1, 1), 1);
  assert.equal(GC.nextDifficulty(1, 599), 1);
});

test('nextDifficulty: bumps by 0.12 on boundary', () => {
  assert.equal(GC.nextDifficulty(1, 600).toFixed(2), '1.12');
});

test('nextDifficulty: caps at 2.2', () => {
  assert.equal(GC.nextDifficulty(2.2, 600), 2.2);
  assert.equal(GC.nextDifficulty(2.15, 600), 2.2);
});

test('nextDifficulty: frame 0 does not double-bump', () => {
  assert.equal(GC.nextDifficulty(1, 0), 1);
});

// ── topN ────────────────────────────────────────────────────
test('topN: sorts descending and trims', () => {
  assert.deepEqual(GC.topN([3, 1, 4, 1, 5, 9, 2, 6], 3), [9, 6, 5]);
});

test('topN: default n is 5', () => {
  const out = GC.topN([1, 2, 3, 4, 5, 6, 7]);
  assert.equal(out.length, 5);
  assert.deepEqual(out, [7, 6, 5, 4, 3]);
});

test('topN: filters non-numbers silently (corrupt localStorage safety)', () => {
  assert.deepEqual(GC.topN([100, 'bad', null, 50, undefined, NaN, 75], 3), [100, 75, 50]);
});

test('topN: non-array input returns empty list', () => {
  assert.deepEqual(GC.topN(null), []);
  assert.deepEqual(GC.topN('oops'), []);
});

test('topN: does not mutate input', () => {
  const input = [3, 1, 2];
  GC.topN(input, 2);
  assert.deepEqual(input, [3, 1, 2]);
});

// ── updateCombo ─────────────────────────────────────────────
test('updateCombo: slices within window increment the counter', () => {
  const r = GC.updateCombo(2, 1000, 1500); // 500ms < 650ms window
  assert.equal(r.combo, 3);
  assert.equal(r.lastSliceTime, 1500);
});

test('updateCombo: slice outside window resets to 1', () => {
  const r = GC.updateCombo(7, 1000, 2000); // 1000ms > 650ms window
  assert.equal(r.combo, 1);
});

test('updateCombo: first ever slice (lastSliceTime = 0) resets to 1', () => {
  const r = GC.updateCombo(0, 0, 10000);
  assert.equal(r.combo, 1);
});
