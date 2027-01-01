(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const startBtn = document.getElementById("start-btn");
  const nextBtn = document.getElementById("next-btn");
  const retryBtn = document.getElementById("retry-btn");
  const overlay = document.getElementById("overlay");
  const overlayTitle = overlay.querySelector("h1");
  const overlaySubtitle = overlay.querySelector(".subtitle");

  const scoreVal = document.getElementById("score-val");
  const targetsVal = document.getElementById("targets-val");
  const waterBar = document.getElementById("water-bar");
  const timeVal = document.getElementById("time-val");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const TOTAL_TARGETS = 5;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LEVELS = {
    1: {
      timeLimit: 60,
      waterCap: 100,
      refillRate: 45,
      sprayCost: 28,
      buildings: [
        { x: 95, y: 70, w: 165, h: 110, color: "#1e293b" },
        { x: 350, y: 70, w: 220, h: 110, color: "#233044" },
        { x: 660, y: 70, w: 205, h: 110, color: "#1e293b" },
        { x: 95, y: 245, w: 165, h: 115, color: "#233044" },
        { x: 350, y: 245, w: 220, h: 115, color: "#1e293b" },
        { x: 660, y: 245, w: 205, h: 115, color: "#233044" },
        { x: 95, y: 420, w: 280, h: 80, color: "#1e293b" },
        { x: 465, y: 420, w: 400, h: 80, color: "#233044" }
      ],
      hydrants: [
        { x: 48, y: 270, r: 22, shape: "circle", state: "idle" },
        { x: 615, y: 212, r: 22, shape: "circle", state: "idle" },
        { x: 912, y: 390, r: 22, shape: "circle", state: "idle" }
      ],
      switches: [],
      starterSpot: { x: 305, y: 125 },
      laterSpots: [
        { x: 615, y: 125 },
        { x: 305, y: 305 },
        { x: 615, y: 305 },
        { x: 420, y: 460 }
      ]
    },
    2: {
      timeLimit: 75,
      waterCap: 55, // Strict resource cap
      refillRate: 40,
      sprayCost: 28,
      buildings: [
        { x: 110, y: 65, w: 190, h: 95, color: "#1e293b" },
        { x: 385, y: 65, w: 190, h: 160, color: "#233044" },
        { x: 660, y: 65, w: 190, h: 95, color: "#1e293b" },
        { x: 110, y: 235, w: 190, h: 120, color: "#233044" },
        { x: 660, y: 235, w: 190, h: 120, color: "#233044" },
        { x: 110, y: 420, w: 320, h: 75, color: "#1e293b" },
        { x: 520, y: 420, w: 330, h: 75, color: "#1e293b" }
      ],
      hydrants: [
        { x: 48, y: 460, r: 22, shape: "circle", state: "idle" },
        { x: 910, y: 140, r: 22, shape: "circle", state: "idle" }
      ],
      switches: [
        { x: 342, y: 200, r: 16, shape: "circle", state: "idle", label: "SW1" },
        { x: 618, y: 385, r: 16, shape: "circle", state: "idle", label: "SW2" }
      ],
      starterSpot: { x: 342, y: 110 },
      laterSpots: [
        { x: 618, y: 110 },
        { x: 480, y: 295, switchId: "SW1" },
        { x: 480, y: 385, switchId: "SW1" },
        { x: 905, y: 300, switchId: "SW2" },
        { x: 48, y: 200, switchId: "SW2" }
      ]
    }
  };

  let currentLevel = 1;
  let buildings = LEVELS[1].buildings;
  let hydrants = LEVELS[1].hydrants.map((h) => ({ ...h, resetValue: { ...h } }));
  let switches = [];

  const keys = new Set();
  const pointer = { x: WIDTH / 2, y: HEIGHT / 2, active: false, down: false };
  let gameState = "idle"; // "idle" | "playing" | "ended"
  let score = 0;
  let clearedTargets = 0;
  let timeLeft = 60;
  let lastTime = 0;

  const car = {
    x: 45,
    y: 45,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 14,
    water: 100,
    invalidFlash: 0
  };

  let targets = [];
  let waterDrops = [];
  let showFirstHint = true;

  function spawnTargets() {
    const cfg = LEVELS[currentLevel];
    const starterSpot = cfg.starterSpot;
    const laterSpots = cfg.laterSpots;
    targets = [
      {
        x: starterSpot.x,
        y: starterSpot.y,
        r: 18,
        shape: "circle",
        health: 100,
        state: "selected", // "idle" | "selected" | "completed"
        active: true,
        resetValue: { x: starterSpot.x, y: starterSpot.y, r: 18, health: 100, state: "selected", active: true }
      },
      ...laterSpots.map((spot) => {
        const startsActive = currentLevel === 2 && !spot.switchId;
        return {
          x: spot.x,
          y: spot.y,
          r: 18,
          shape: "circle",
          health: 100,
          state: "idle",
          active: startsActive,
          switchId: spot.switchId || null,
          resetValue: { x: spot.x, y: spot.y, r: 18, health: 100, state: "idle", active: startsActive, switchId: spot.switchId || null }
        };
      })
    ];
  }

  function resetGame() {
    const cfg = LEVELS[currentLevel];
    buildings = cfg.buildings;
    hydrants = cfg.hydrants.map((h) => ({ ...h, resetValue: { ...h } }));
    switches = cfg.switches.map((s) => ({ ...s, resetValue: { ...s } }));
    score = 0;
    clearedTargets = 0;
    timeLeft = cfg.timeLimit;
    showFirstHint = currentLevel === 1;
    car.x = 45;
    car.y = 45;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0;
    car.water = cfg.waterCap;
    waterDrops = [];
    clearInputs();
    spawnTargets();
    updateHUD();
  }

  function updateHUD() {
    const total = targets.length || TOTAL_TARGETS;
    scoreVal.textContent = String(score);
    targetsVal.textContent = `${clearedTargets} / ${total}`;
    waterBar.style.width = `${Math.max(0, Math.min(100, car.water))}%`;
    timeVal.textContent = String(Math.ceil(timeLeft));
  }

  function startGame() {
    resetGame();
    gameState = "playing";
    nextBtn.classList.add("hidden");
    overlay.classList.add("hidden");
  }

  function endGame(won) {
    gameState = "ended";
    const total = targets.length || TOTAL_TARGETS;
    overlayTitle.textContent = won ? `LEVEL ${currentLevel} COMPLETE!` : "TIME'S UP!";
    overlaySubtitle.textContent = won
      ? `All ${total} fire targets extinguished! Final Score: ${score}`
      : `Timer expired (${clearedTargets}/${total} targets cleared). Final Score: ${score}`;
    startBtn.textContent = "PLAY AGAIN";
    if (won && currentLevel === 1) {
      nextBtn.classList.remove("hidden");
    } else {
      nextBtn.classList.add("hidden");
    }
    overlay.classList.remove("hidden");
  }

  function deployWaterBurst() {
    if (gameState !== "playing") return;
    if (car.water <= 0) {
      car.invalidFlash = 0.35;
      return;
    }
    car.water = Math.max(0, car.water - 4);
    const aimAngle = pointer.active
      ? Math.atan2(pointer.y - car.y, pointer.x - car.x)
      : car.angle;
    const spread = (Math.random() - 0.5) * 0.2;
    const speed = 340;
    waterDrops.push({
      x: car.x + Math.cos(aimAngle) * 18,
      y: car.y + Math.sin(aimAngle) * 18,
      vx: Math.cos(aimAngle + spread) * speed + car.vx * 0.3,
      vy: Math.sin(aimAngle + spread) * speed + car.vy * 0.3,
      life: 0.45
    });
  }

  function clearInputs() {
    keys.clear();
    pointer.down = false;
    pointer.active = false;
  }

  function rectCircleCollide(rect, cx, cy, cr) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function update(dt) {
    if (gameState !== "playing") return;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      updateHUD();
      endGame(false);
      return;
    }

    // Vehicle controls
    const accel = 420;
    const turnSpeed = 3.4;
    const friction = 0.92;

    let forward = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) forward += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) forward -= 0.7;

    if (keys.has("KeyA") || keys.has("ArrowLeft")) car.angle -= turnSpeed * dt;
    if (keys.has("KeyD") || keys.has("ArrowRight")) car.angle += turnSpeed * dt;

    car.vx += Math.cos(car.angle) * forward * accel * dt;
    car.vy += Math.sin(car.angle) * forward * accel * dt;
    car.vx *= friction;
    car.vy *= friction;

    const nextX = Math.max(car.radius, Math.min(WIDTH - car.radius, car.x + car.vx * dt));
    const nextY = Math.max(car.radius, Math.min(HEIGHT - car.radius, car.y + car.vy * dt));

    let blockedX = false;
    let blockedY = false;
    for (const b of buildings) {
      if (rectCircleCollide(b, nextX, car.y, car.radius)) blockedX = true;
      if (rectCircleCollide(b, car.x, nextY, car.radius)) blockedY = true;
    }

    if (!blockedX) car.x = nextX;
    else car.vx *= -0.3;

    if (!blockedY) car.y = nextY;
    else car.vy *= -0.3;

    // Refill water at hydrants (respecting strict resource cap) and update hydrant state
    const cfg = LEVELS[currentLevel];
    const waterCap = cfg.waterCap;
    for (const h of hydrants) {
      const dist = Math.hypot(car.x - h.x, car.y - h.y);
      const pointerOver = pointer.active && Math.hypot(pointer.x - h.x, pointer.y - h.y) < h.r + 6;
      if (dist < h.r + car.radius) {
        car.water = Math.min(waterCap, car.water + cfg.refillRate * dt);
        h.state = car.water >= waterCap ? "completed" : "selected";
      } else if (pointerOver) {
        h.state = "selected";
      } else {
        h.state = "idle";
      }
    }

    // Secondary environmental switches (Level 2) — applied once per activation
    for (const sw of switches) {
      if (sw.state !== "completed" && Math.hypot(car.x - sw.x, car.y - sw.y) < sw.r + car.radius) {
        sw.state = "completed";
        score += 50;
        for (const t of targets) {
          if (t.switchId === sw.label) {
            t.active = true;
          }
        }
      }
    }

    // Decay feedback timers
    if (car.invalidFlash > 0) car.invalidFlash = Math.max(0, car.invalidFlash - dt);
    for (const t of targets) {
      if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dt * 3);
      if (t.state === "completed" && t.completePulse < 1) {
        t.completePulse = Math.min(1, (t.completePulse || 0) + dt * 3);
      }
    }

    // Deploy water with unified action (Spacebar or Pointer)
    if ((keys.has("Space") || pointer.down)) {
      if (car.water <= 0) {
        car.invalidFlash = 0.25;
      } else {
      car.water = Math.max(0, car.water - cfg.sprayCost * dt);
      const aimAngle = pointer.active
        ? Math.atan2(pointer.y - car.y, pointer.x - car.x)
        : car.angle;
      const spread = (Math.random() - 0.5) * 0.25;
      const speed = 340;
      waterDrops.push({
        x: car.x + Math.cos(aimAngle) * 18,
        y: car.y + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle + spread) * speed + car.vx * 0.3,
        vy: Math.sin(aimAngle + spread) * speed + car.vy * 0.3,
        life: 0.45
      });
      }
    }

    // Update water particles
    for (let i = waterDrops.length - 1; i >= 0; i--) {
      const d = waterDrops[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;

      let hit = false;
      for (const t of targets) {
        if (t.active && t.state !== "completed" && Math.hypot(d.x - t.x, d.y - t.y) < t.r + 6) {
          t.health -= 14;
          t.state = "selected";
          t.hitFlash = 1;
          hit = true;
          if (t.health <= 0) {
            t.state = "completed";
            t.completePulse = 0;
            clearedTargets += 1;
            score += 100 + Math.ceil(timeLeft) * 2;
            if (showFirstHint) {
              showFirstHint = false;
              // Activate later hazards after the guided starter target is cleared
              for (const later of targets) {
                later.active = true;
              }
            }
          }
          break;
        }
      }

      if (hit || d.life <= 0) {
        waterDrops.splice(i, 1);
      }
    }

    updateHUD();

    const allSwitchesDone = switches.every((sw) => sw.state === "completed");
    if (clearedTargets >= targets.length && allSwitchesDone) {
      endGame(true);
    }
  }

  function draw() {
    // Low-contrast street asphalt background
    ctx.fillStyle = "#141c2b";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle street lane markings
    ctx.strokeStyle = "#263244";
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.moveTo(0, 212);
    ctx.lineTo(WIDTH, 212);
    ctx.moveTo(0, 390);
    ctx.lineTo(WIDTH, 390);
    ctx.moveTo(305, 0);
    ctx.lineTo(305, HEIGHT);
    ctx.moveTo(615, 0);
    ctx.lineTo(615, HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    // Muted city buildings (background)
    for (const b of buildings) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "#2d3b4e";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }

    // Hydrant zones (idle, selected, completed)
    for (const h of hydrants) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      if (h.state === "completed") {
        ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
        ctx.strokeStyle = "#22c55e";
      } else if (h.state === "selected") {
        ctx.fillStyle = "rgba(56, 189, 248, 0.42)";
        ctx.strokeStyle = "#e0f2fe";
      } else {
        ctx.fillStyle = "rgba(56, 189, 248, 0.2)";
        ctx.strokeStyle = "#38bdf8";
      }
      ctx.fill();
      ctx.lineWidth = h.state === "selected" ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("H2O", h.x, h.y + 3);
    }

    // Secondary environmental switches (Level 2)
    for (const sw of switches) {
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.fillStyle = sw.state === "completed" ? "rgba(34, 197, 94, 0.3)" : "rgba(168, 85, 247, 0.3)";
      ctx.fill();
      ctx.strokeStyle = sw.state === "completed" ? "#22c55e" : "#a855f7";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(sw.label, sw.x, sw.y + 3);
    }

    // Fire targets (idle, selected, completed)
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      if (t.state === "completed") {
        const pulseR = prefersReducedMotion ? t.r * 0.7 : t.r * (0.7 + (t.completePulse || 0) * 0.25);
        ctx.beginPath();
        ctx.arc(t.x, t.y, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 3;
        ctx.stroke();
        continue;
      }

      if (!t.active) {
        // Inactive / idle later hazard (with matching switch symbol if gated)
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.85, 0, Math.PI * 2);
        ctx.strokeStyle = t.switchId ? "rgba(168, 85, 247, 0.7)" : "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (t.switchId) {
          ctx.fillStyle = "#e9d5ff";
          ctx.font = "bold 9px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(t.switchId, t.x, t.y + 3);
        }
        ctx.restore();
        continue;
      }

      // Active target: selected vs idle
      const isSelected = t.state === "selected" || (pointer.active && Math.hypot(pointer.x - t.x, pointer.y - t.y) < t.r + 10);
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? "#fb923c" : "#f97316";
      ctx.fill();
      ctx.strokeStyle = isSelected ? "#fef08a" : "#fde047";
      ctx.lineWidth = isSelected ? 3.5 : 2.5;
      ctx.stroke();

      // Target health bar
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(t.x - 16, t.y - t.r - 10, 32, 5);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(t.x - 16, t.y - t.r - 10, 32 * (Math.max(0, t.health) / 100), 5);

      // Short hint on first interaction, removed after success
      if (i === 0 && showFirstHint && gameState === "playing") {
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fillRect(t.x - 110, t.y + t.r + 8, 220, 22);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1;
        ctx.strokeRect(t.x - 110, t.y + t.r + 8, 220, 22);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Aim & hold Space or Click to spray!", t.x, t.y + t.r + 23);
      }
    }

    // Water stream particles
    ctx.fillStyle = "#38bdf8";
    for (const d of waterDrops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player fire truck
    ctx.save();
    const shakeX = !prefersReducedMotion && car.invalidFlash > 0 ? Math.sin(car.invalidFlash * 60) * 2.5 : 0;
    ctx.translate(car.x + shakeX, car.y);
    ctx.rotate(car.angle);

    if (car.invalidFlash > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, car.radius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-16, -10, 32, 20);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(4, -7, 8, 14);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-10, -4, 8, 8);

    ctx.restore();

    // Mapped pointer reticle
    if (pointer.active && gameState === "playing") {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 10, 0, Math.PI * 2);
      ctx.moveTo(pointer.x - 14, pointer.y);
      ctx.lineTo(pointer.x + 14, pointer.y);
      ctx.moveTo(pointer.x, pointer.y - 14);
      ctx.lineTo(pointer.x, pointer.y + 14);
      ctx.stroke();
      ctx.restore();
    }
  }

  function getCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  canvas.addEventListener("pointermove", (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.active = true;
  });

  canvas.addEventListener("pointerdown", (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.active = true;
    if (!pointer.down) {
      pointer.down = true;
      deployWaterBurst();
    }
  });

  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
    pointer.down = false;
  });

  // Single requestAnimationFrame loop
  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "KeyR") {
      startGame();
      return;
    }
    if (e.code === "Space" && !keys.has("Space")) {
      deployWaterBurst();
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", clearInputs);

  startBtn.addEventListener("click", () => {
    if (gameState === "ended") {
      currentLevel = 1;
    }
    startGame();
  });
  nextBtn.addEventListener("click", () => {
    currentLevel = 2;
    startGame();
  });
  retryBtn.addEventListener("click", startGame);

  resetGame();
  requestAnimationFrame(loop);
})();
