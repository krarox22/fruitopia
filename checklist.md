# Fruitopia — Improvement Checklist

Concrete work items, ordered roughly by priority. Checked boxes were done in
this pass; unchecked are scoped for future work.

## Testability
- [x] Extract pure game logic into `game-core.js` (dual CJS/browser export).
- [x] Add `test/game-core.test.js` using Node's built-in `node:test` runner.
- [x] Cover: `getRank`, `comboPoints`, `isSliceHit`, `computeVelocity`,
      `rollBomb`, `createFruit`, `nextDifficulty`, `topN`.
- [ ] Add integration smoke test with headless Chromium (Playwright) —
      optional, requires npm install.

## Bugs
- [x] `updateLives()` hard-coded `3` → now uses `MAX_LIVES` constant.
- [x] `semitonePitch` not bounded when game resumes after pause — clamp.
- [x] `prefers-reduced-motion` ignored — now gates screen shake + flash.
- [x] Keyboard focus inside input fields (none today, but guard anyway)
      must not trigger global shortcuts.
- [ ] Coordinate mapping drifts after sidebar collapse at `<660px` — needs
      resize handler audit. (Deferred.)
- [ ] If both mouse moves and MediaPipe reports a hand, they fight for
      `fingerPos`. Decide a priority. (Deferred.)

## Features
- [x] **Keyboard shortcuts:** Space = start/restart, P = pause, M = mute,
      Esc = back to menu from gameover.
- [x] **Pause** state with banner and dim overlay.
- [x] **Mute** toggle, persisted in `localStorage.fruitopiaMuted`.
- [x] **Local leaderboard** — top 5 scores in `localStorage`, rendered on
      the game-over screen.
- [x] **Reduced-motion respect** — `@media (prefers-reduced-motion: reduce)`
      and JS gate.
- [ ] **Pinch-to-click** as faster alternative to dwell. (Deferred.)
- [ ] **Open-palm-to-pause** gesture. (Deferred.)
- [ ] **Settings panel** — bomb frequency, dwell duration sliders.
      (Deferred.)
- [ ] **Difficulty presets** — Chill / Classic / Pro. (Deferred.)

## UX Polish
- [ ] First-run tutorial card ("Swipe your finger across a fruit").
- [ ] Show combo label without crowding score.
- [ ] Near-miss "whoosh" when finger passes within 10px of a fruit.
- [ ] Small FPS readout when a debug query string is present.

## Accessibility
- [x] All buttons operable with mouse/touch/keyboard in addition to dwell.
- [ ] `aria-label` on score pills and rank badge.
- [ ] Announce combo tier via `aria-live` polite region for screen readers.
- [ ] High-contrast mode.

## Code Hygiene
- [x] Namespace `localStorage` keys with `fruitopia*` prefix (already
      mostly done; audited in this pass).
- [ ] Split giant `<script>` into `game-core.js` (done), `audio.js`,
      `rendering.js`, `input.js` once the project grows.
- [ ] Add JSDoc to every exported function in `game-core.js`.

## Deployment / Distribution
- [ ] `README.md` with screenshots and a "click to play" link.
- [ ] GitHub Pages deploy workflow.
- [ ] PWA manifest so the game is installable.

## Definition of Done (this pass)
- ✅ `guardrails.md`, `plan.md`, `checklist.md` written.
- ✅ `game-core.js` created, loaded by the HTML, and exporting pure
   functions to both browser and Node.
- ✅ Unit tests written in `test/game-core.test.js`.
- ✅ `node --test test/` passes with every assertion green.
- ✅ HTML improvements: keyboard shortcuts, pause, mute, leaderboard,
   reduced-motion.
