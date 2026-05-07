# Fruitopia — Improvement Plan

Goal: turn `fruitopia-v3.html` into a polished hand-gesture Fruit Ninja with
testable game logic, proper keyboard/accessibility support, and a few
high-value features (pause, mute, leaderboard).

## Current State (as of 2026-04-21)
- Single-file HTML (~1700 lines) with MediaPipe Hands tracking index finger.
- Dwell-to-click menu, score/rank/combo system, bomb mechanic, slow-mo game
  over sequence, scorecard PNG download.
- Mouse/touch fallback exists.
- **Gaps:** no pause, no mute, no keyboard shortcuts, no leaderboard, no
  tests, game logic tightly coupled to DOM so nothing is unit-testable.

## Phases

### Phase 1 — Extract testable core *(done in this pass)*
Move pure logic to `game-core.js`, loaded both in the browser (attaches to
`window.GameCore`) and in Node (CommonJS export) so tests can require it
without a bundler.

Functions extracted:
- `getRank(score)` — score → rank lookup.
- `comboPoints(basePts, combo)` — base + combo bonus.
- `isSliceHit(finger, fruit, padding)` — circle-hit test.
- `computeVelocity(prev, curr, dtMs)` — pixel velocity per 16ms frame.
- `rollBomb(rng, chance)` — deterministic bomb roll given injected RNG.
- `createFruit(opts)` — fruit factory with injected RNG and definitions.
- `nextDifficulty(prev, elapsedFrames)` — difficulty ramp.
- `topN(scores, n)` — leaderboard sort/trim.

### Phase 2 — Bug fixes and small UX wins *(done in this pass)*
- Hardcoded "3 lives" in `updateLives()` becomes `MAX_LIVES` constant.
- Keyboard shortcuts: **Space** to start/restart, **P** to pause, **M** to
  mute, **Esc** returns to menu from gameover.
- Pause state with dim overlay and banner, freezes fruit physics and
  spawn timer.
- Mute toggle persisted in `localStorage.fruitopiaMuted`.
- Local leaderboard (top 5) in `localStorage.fruitopiaLeaderboard`, shown on
  game-over screen.
- Respect `prefers-reduced-motion`: skip screen-shake and reduce
  flash-overlay alpha.

### Phase 3 — Gesture improvements *(planned, not in this pass)*
- **Pinch** (thumb tip + index tip close) to confirm a button instead of
  dwell — faster UX.
- **Open palm** (all fingertips extended, Y above wrist) to pause.
- **Fist** (all fingertips below MCP joints) to resume.
- Visual feedback chip showing the currently-detected gesture.

### Phase 4 — Polish *(planned, not in this pass)*
- Settings panel with sliders for bomb frequency, dwell duration, tracking
  sensitivity.
- Haptic-style screen tint on near-misses.
- Replay of the final 3 seconds after game over.
- Share-link that encodes the final score in the scorecard PNG metadata.

### Phase 5 — Multi-player *(planned, not in this pass)*
- Two-hand co-op with distinct blade colors per hand.
- Pass-and-play turn mode.

## Non-goals
- Cloud accounts, online leaderboards, multiplayer over network — violates
  the privacy guardrail unless user opts in.
- Building tooling (Webpack/Vite) — the project runs from `file://` today
  and should continue to.

## Risks
- **MediaPipe CDN change.** If `cdn.jsdelivr.net/@mediapipe/hands` ever
  disappears or changes its API, hand tracking breaks. Mitigation: mouse
  fallback remains authoritative input path in tests.
- **Coordinate drift.** The viewport-to-canvas mapping is fragile across
  responsive breakpoints. Tests cover the math; visual sanity needed after
  any layout change.
- **False-positive slices from jitter.** Lowering the velocity threshold to
  help slower users risks ghost slices. Keep the threshold unit-tested.
