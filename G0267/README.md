# G0267 — City Water Run

A 2D HTML5 Canvas fire-truck navigation and water-deployment game built with vanilla JavaScript.

## Controls
- **Drive:** `W` / `A` / `S` / `D` or `Arrow Keys`
- **Aim & Deploy Water:** Move pointer + Click, or `Spacebar`
- **Refill Water:** Drive over blue `H2O` hydrant zones
- **Reset / Retry:** Click `RETRY` or press `R`

## Level 1 Rules & Guided Starter Stage
1. **Start:** Click `START MISSION` to hide the overlay and begin with `60` seconds, `100%` water, and `0 / 5` targets cleared.
2. **First Hint:** Only the starter target at `(305, 125)` is active, displaying `"Aim & hold Space or Click to spray!"`. The remaining 4 targets stay inactive (dim dashed rings).
3. **Incorrect / Out-of-Range Action:** Spraying outside the `~153 px` stream range (`0.45 s` at `340 px/s`) or at inactive targets produces no damage and no score change.
4. **Winning Sequence:**
   - Steer within range of `(305, 125)` and deploy water until its health bar reaches `0`.
   - The starter target turns green (`completed`), the first-interaction hint disappears, and the remaining 4 targets activate.
   - Navigate the city streets, refill at `H2O` hydrants as needed, and extinguish all 5 targets before the timer reaches `0` to trigger `MISSION COMPLETE!`.
5. **Restart:** Clicking `RETRY` or pressing `R` restores the opening arrangement (`0` score, `0 / 5` targets, `100%` water, `60s` timer, starter target active, hint visible).

## Level 2 Rules (Switches & Strict Resource Cap)
- **Strict Water Cap:** Max water is capped at `55%` (`waterCap: 55`), requiring hydrant refills (`40/s` refill rate).
- **Environmental Switches:** Drive over `SW1` and `SW2` to unlock their matching gated targets (`SW1` / `SW2` dashed purple rings) and earn `+50` points each.
- **Victory:** Requires all 6 targets extinguished and both `SW1` and `SW2` activated before `75s` expires.

## Regression Test Log
- **Automated / Live Browser Run:** *Not run in this session (`chrome_devtools` MCP server unavailable; local HTTP server outside sandbox not permitted).*
- **Code-Verified Checks:**
  - **L1 → Next → L2 → Play Again:** `START MISSION` starts L1; L1 win reveals `NEXT LEVEL` (`currentLevel = 2`); `PLAY AGAIN` resets `currentLevel = 1`.
  - **Keyboard & Pointer:** `Space` (`keydown`) and `pointerdown` both invoke `deployWaterBurst()`; held `Space` and `pointer.down` share the same `update(dt)` stream logic; `blur` clears `keys` and `pointer`.
  - **Boundary Cases:** Out-of-range droplets expire at `0.45s` without damaging targets; spraying at `car.water <= 0` triggers `invalidFlash` without spawning droplets; `SW1`/`SW2` apply once per activation.
  - **Failure & 3 Restarts:** `timeLeft <= 0` triggers `TIME'S UP!` with progress; `RETRY` / `R` resets current stage; `PLAY AGAIN` restores L1; single `requestAnimationFrame(loop)` maintained.

## Static Release Notes
- **Bundle:** Self-contained static folder (`index.html`, `style.css`, `game.js`, `README.md`) using relative paths (`style.css`, `game.js`) with no debug overlays or external dependencies.
- **Playable Objective:** Rapidly navigate city streets and deploy water at targets in Fire Truck Run across Level 1 (guided starter) and Level 2 (switches `SW1`/`SW2` + `55%` water cap).
- **AI Assistance & Team Changes:** Built and iteratively refined with AI assistance (Antigravity) across project setup, `960×540` canvas layout, scene art, interactive objects, unified controls, Level 1/2 rules, motion feedback, and level flow.
- **Open Issues:** Live browser playthrough and DevTools console check were not executed in this session (`chrome_devtools` MCP server unavailable; unsandboxed local HTTP server not permitted).


