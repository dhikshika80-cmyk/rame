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
