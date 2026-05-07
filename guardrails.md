# Fruitopia — Guardrails

Non-negotiable rules for any change to this project. These exist to protect the
user, the codebase, and the experience.

## 1. Privacy & Safety
- **Webcam data never leaves the device.** No uploads, no analytics on video,
  no third-party hand-tracking APIs that transmit frames.
- **Ask for camera consent clearly.** Never auto-start with a silent prompt.
  Show a status string (`#cameraStatus`) so the user knows what is happening.
- **No personal data collection.** Only `localStorage` for scores and
  settings — nothing that identifies a user.
- **No telemetry to external services** (no Google Analytics, Sentry, etc.)
  without an explicit opt-in toggle.

## 2. Accessibility
- **Always ship a non-gesture fallback.** Mouse and touch input must work on
  every button and every slice action.
- **Keyboard shortcuts must exist** for the core flow: start, pause, restart,
  mute. Dwell-click alone is not enough.
- **Never rely on color alone** to convey state (e.g. low-lives, combo tier).
- **Respect `prefers-reduced-motion`.** Tone down shake/flash effects when the
  OS setting is on.
- **Camera failure is a normal state**, not an error. The game must remain
  playable with mouse/touch.

## 3. Performance
- **Target 60fps on mid-range laptops.** If a feature drops below 45fps, gate
  it behind a quality setting.
- **No synchronous work inside `requestAnimationFrame`** that exceeds ~8ms.
- **Cap particle count** (hard cap ~400) so long combos don't melt CPUs.
- **Do not call `getBoundingClientRect` more than once per frame per element**
  unless layout has changed.

## 4. Code Quality
- **Game logic must be pure and testable.** Any function that computes rank,
  spawns a fruit, detects a slice, or scores a combo must live in
  `game-core.js` with no DOM / canvas / audio dependencies.
- **Side-effecting code (DOM, canvas, audio, MediaPipe) stays in the HTML
  script block.** Keep the boundary sharp.
- **No `eval`, no `new Function`, no `innerHTML` with untrusted input.**
- **`localStorage` keys are namespaced** (`fruitopia*`) so they don't collide
  with other apps on the same origin.
- **Feature flags/settings live in one object**, not scattered globals.

## 5. Gesture UX
- **Dwell time ≥ 1.5s** for any destructive action (restart, quit). Short
  dwells cause accidental triggers.
- **Require minimum finger velocity** for slice (currently `> 8`) — do not
  reduce without testing for false positives.
- **Only one hand tracked at a time** unless a feature explicitly needs two,
  to avoid jittery finger-switching.
- **Confidence thresholds** (`minDetectionConfidence`, `minTrackingConfidence`)
  must stay ≥ 0.65 to avoid ghost slices.

## 6. Backwards Compatibility
- `localStorage` schema changes (`fruitopiaHSv3`, new keys) must be
  forward-read-safe: missing keys fall back to defaults, not crashes.
- Do not remove the mouse/touch fallback.
- Do not remove the single-file playable mode — `fruitopia-v3.html` should
  still run by double-clicking, with graceful degradation if sibling JS files
  are missing.

## 7. Testing
- Every pure function added to `game-core.js` must ship with at least one
  unit test in `test/`.
- Tests must run in Node's built-in test runner (`node --test`) — no build
  step, no npm install required.
- Don't mock what you can test directly. Ranks, combos, fruit factory with
  injected RNG, velocity math — all testable without a browser.

## 8. Things That Require Explicit User Approval
- Adding any network request (CDN script additions included).
- Changing the dwell duration below 1.5s.
- Adding multi-hand tracking.
- Shipping ads, upsells, or account systems.
- Removing the mouse/touch fallback.
