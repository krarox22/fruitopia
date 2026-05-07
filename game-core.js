// ═══════════════════════════════════════════════════════════════
//  Fruitopia — Pure Game Core
//  No DOM / canvas / audio / MediaPipe. Safe to unit-test in Node.
//  Loaded as a classic script in the browser (attaches window.GameCore)
//  and as a CommonJS module in tests (module.exports = GameCore).
// ═══════════════════════════════════════════════════════════════
(function (global) {
  'use strict';

  const MAX_LIVES = 3;
  const DEFAULT_BOMB_CHANCE = 0.13;
  const COMBO_BONUS_POINTS = 50;
  const COMBO_WINDOW_MS = 650;
  const SLICE_PADDING = 10;
  const MIN_SLICE_VELOCITY = 8;

  const RANKS = [
    { min: 0,    max: 500,      icon: '🥗', label: 'Fruit Salad Beginner', color: '#7BEBB0' },
    { min: 501,  max: 2000,     icon: '🥤', label: 'Smoothie Specialist',  color: '#56ccf2' },
    { min: 2001, max: 5000,     icon: '🗡️', label: 'Blade Apprentice',     color: '#F9A74B' },
    { min: 5001, max: Infinity, icon: '👑', label: 'GOD OF THE ORCHARD',   color: '#FFD700' },
  ];

  const FRUITS = [
    { name: 'watermelon', color: '#3DDC84', juiceColor: '#1DB954', innerColor: '#FF4757', bgPulse: [61, 220, 132], size: 52, points: 10 },
    { name: 'strawberry', color: '#FF4757', juiceColor: '#C0392B', innerColor: '#FF9EB5', bgPulse: [255, 71, 87],  size: 38, points: 10 },
    { name: 'pineapple',  color: '#FFD32A', juiceColor: '#FFA502', innerColor: '#FFF3B0', bgPulse: [255, 211, 42], size: 48, points: 10 },
    { name: 'orange',     color: '#FF6B35', juiceColor: '#E84B0F', innerColor: '#FFE0C8', bgPulse: [255, 107, 53], size: 44, points: 10 },
    { name: 'grape',      color: '#A855F7', juiceColor: '#7C3AED', innerColor: '#DDD6FE', bgPulse: [168, 85, 247], size: 40, points: 10 },
  ];

  const BOMB = { name: 'bomb', color: '#2C3E50', juiceColor: '#E74C3C', size: 46, isBomb: true };

  /**
   * Return the rank object whose [min, max] window contains `score`.
   * Falls back to the first rank if score is negative (defensive).
   */
  function getRank(score) {
    if (typeof score !== 'number' || Number.isNaN(score)) return RANKS[0];
    if (score < 0) return RANKS[0];
    return RANKS.find(r => score >= r.min && score <= r.max) || RANKS[0];
  }

  /**
   * Score gained for a slice given base points and the current combo counter.
   * A combo of 3+ grants a flat bonus on top of base points.
   */
  function comboPoints(basePts, combo) {
    if (combo >= 3) return basePts + COMBO_BONUS_POINTS;
    return basePts;
  }

  /**
   * Is the finger close enough to a fruit to count as a slice?
   * Pure circle-hit test; caller separately enforces a velocity minimum.
   */
  function isSliceHit(finger, fruit, padding = SLICE_PADDING) {
    if (!finger || !fruit) return false;
    const dx = finger.x - fruit.x;
    const dy = finger.y - fruit.y;
    return Math.sqrt(dx * dx + dy * dy) < fruit.size + padding;
  }

  /**
   * Pixels per 16ms-frame. Matches the formula used in the live game so
   * threshold tuning in tests reflects the real experience.
   */
  function computeVelocity(prev, curr, dtMs) {
    if (!prev || !curr) return 0;
    const dt = Math.max(dtMs, 1);
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    return Math.sqrt(dx * dx + dy * dy) * (16 / dt);
  }

  /**
   * Deterministic bomb roll. Accepts an injectable RNG (defaults Math.random)
   * so tests can feed a sequence.
   */
  function rollBomb(rng = Math.random, chance = DEFAULT_BOMB_CHANCE) {
    return rng() < chance;
  }

  /**
   * Build a new fruit for the given viewport, with all physics seeded but
   * no DOM/canvas touch. `rng`, `fruits`, `bomb`, `bombChance`, and
   * `difficulty` are injectable so tests can reproduce bugs exactly.
   */
  function createFruit({
    width,
    height,
    rng = Math.random,
    fruits = FRUITS,
    bomb = BOMB,
    bombChance = DEFAULT_BOMB_CHANCE,
    difficulty = 1,
  }) {
    if (!(width > 0) || !(height > 0)) {
      throw new Error('createFruit: width and height must be positive');
    }
    const isBomb = rng() < bombChance;
    const def = isBomb ? bomb : fruits[Math.floor(rng() * fruits.length)];
    const leftSide = rng() < 0.5;
    const x = leftSide
      ? 60 + rng() * width * 0.35
      : width - 60 - rng() * width * 0.35;
    const vx = (leftSide ? 1 : -1) * (2 + rng() * 4) * difficulty;
    const vy = -(12 + rng() * 8) * difficulty * 0.9;
    return {
      def,
      x,
      y: height + 60,
      vx,
      vy,
      size: def.size,
      rotation: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 0.1,
      eyeAnim: rng() * Math.PI * 2,
      sliced: false,
      opacity: 1,
      scale: 1,
    };
  }

  /**
   * Ramp difficulty: every `step` frames, bump by `bump` up to `cap`.
   * Returns the new difficulty; callers manage the frame counter.
   */
  function nextDifficulty(prev, elapsedFrames, step = 600, bump = 0.12, cap = 2.2) {
    if (elapsedFrames > 0 && elapsedFrames % step === 0) {
      return Math.min(prev + bump, cap);
    }
    return prev;
  }

  /**
   * Top-N sort for the local leaderboard. Non-numbers are filtered out,
   * so corrupted `localStorage` never crashes the game.
   */
  function topN(scores, n = 5) {
    if (!Array.isArray(scores)) return [];
    return scores
      .filter(s => typeof s === 'number' && Number.isFinite(s))
      .slice()
      .sort((a, b) => b - a)
      .slice(0, n);
  }

  /**
   * Combo counter update: if now - lastSlice < window, increment; else reset
   * to 1 for the fresh slice. Returns { combo, lastSliceTime }.
   */
  function updateCombo(prevCombo, lastSliceTime, now, window = COMBO_WINDOW_MS) {
    const within = now - lastSliceTime < window;
    return {
      combo: within ? prevCombo + 1 : 1,
      lastSliceTime: now,
    };
  }

  const GameCore = {
    // constants
    MAX_LIVES,
    DEFAULT_BOMB_CHANCE,
    COMBO_BONUS_POINTS,
    COMBO_WINDOW_MS,
    SLICE_PADDING,
    MIN_SLICE_VELOCITY,
    RANKS,
    FRUITS,
    BOMB,
    // functions
    getRank,
    comboPoints,
    isSliceHit,
    computeVelocity,
    rollBomb,
    createFruit,
    nextDifficulty,
    topN,
    updateCombo,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameCore;
  } else {
    global.GameCore = GameCore;
  }
})(typeof window !== 'undefined' ? window : globalThis);
