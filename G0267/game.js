(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const startBtn = document.getElementById("start-btn");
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

  // City blocks (obstacles) creating a street grid for 960x540
  const buildings = [
    { x: 95, y: 70, w: 165, h: 110, color: "#334155" },
    { x: 350, y: 70, w: 220, h: 110, color: "#475569" },
    { x: 660, y: 70, w: 205, h: 110, color: "#334155" },
    { x: 95, y: 245, w: 165, h: 115, color: "#475569" },
    { x: 350, y: 245, w: 220, h: 115, color: "#334155" },
    { x: 660, y: 245, w: 205, h: 115, color: "#475569" },
    { x: 95, y: 420, w: 280, h: 80, color: "#334155" },
    { x: 465, y: 420, w: 400, h: 80, color: "#475569" }
  ];

  // Hydrant refill zones on streets
  const hydrants = [
    { x: 48, y: 270, r: 22 },
    { x: 615, y: 212, r: 22 },
    { x: 912, y: 390, r: 22 }
  ];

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
    water: 100
  };

  let targets = [];
  let waterDrops = [];

  function spawnTargets() {
    const streetSpots = [
      { x: 305, y: 125 },
      { x: 615, y: 125 },
      { x: 305, y: 305 },
      { x: 615, y: 305 },
      { x: 420, y: 460 },
      { x: 48, y: 390 },
      { x: 912, y: 135 },
      { x: 460, y: 212 }
    ];
    // Shuffle and pick TOTAL_TARGETS
    const shuffled = streetSpots.sort(() => Math.random() - 0.5);
    targets = shuffled.slice(0, TOTAL_TARGETS).map((spot) => ({
      x: spot.x,
      y: spot.y,
      r: 18,
      health: 100,
      extinguished: false
    }));
  }

  function resetGame() {
    score = 0;
    clearedTargets = 0;
    timeLeft = 60;
    car.x = 45;
    car.y = 45;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0;
    car.water = 100;
    waterDrops = [];
    spawnTargets();
    updateHUD();
  }

  function updateHUD() {
    scoreVal.textContent = String(score);
    targetsVal.textContent = `${clearedTargets} / ${TOTAL_TARGETS}`;
    waterBar.style.width = `${Math.max(0, Math.min(100, car.water))}%`;
    timeVal.textContent = String(Math.ceil(timeLeft));
  }

  function startGame() {
    resetGame();
    gameState = "playing";
    overlay.classList.add("hidden");
  }

  function endGame(won) {
    gameState = "ended";
    overlayTitle.textContent = won ? "MISSION COMPLETE!" : "TIME'S UP!";
    overlaySubtitle.textContent = `Final Score: ${score} | Targets Cleared: ${clearedTargets}/${TOTAL_TARGETS}`;
    startBtn.textContent = "PLAY AGAIN";
    overlay.classList.remove("hidden");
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

    // Refill water at hydrants
    for (const h of hydrants) {
      const dist = Math.hypot(car.x - h.x, car.y - h.y);
      if (dist < h.r + car.radius) {
        car.water = Math.min(100, car.water + 45 * dt);
      }
    }

    // Deploy water with Spacebar or Pointer
    if ((keys.has("Space") || pointer.down) && car.water > 0) {
      car.water = Math.max(0, car.water - 28 * dt);
      const aimAngle = pointer.down && pointer.active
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

    // Update water particles
    for (let i = waterDrops.length - 1; i >= 0; i--) {
      const d = waterDrops[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;

      let hit = false;
      for (const t of targets) {
        if (!t.extinguished && Math.hypot(d.x - t.x, d.y - t.y) < t.r + 6) {
          t.health -= 14;
          hit = true;
          if (t.health <= 0) {
            t.extinguished = true;
            clearedTargets += 1;
            score += 100 + Math.ceil(timeLeft) * 2;
          }
          break;
        }
      }

      if (hit || d.life <= 0) {
        waterDrops.splice(i, 1);
      }
    }

    updateHUD();

    if (clearedTargets >= TOTAL_TARGETS) {
      endGame(true);
    }
  }

  function draw() {
    // Street asphalt background
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle street lane markings
    ctx.strokeStyle = "#334155";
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

    // City buildings
    for (const b of buildings) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }

    // Hydrant zones
    for (const h of hydrants) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("H2O", h.x, h.y + 3);
    }

    // Fire targets
    for (const t of targets) {
      if (t.extinguished) {
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 2;
        ctx.stroke();
        continue;
      }

      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Target health bar
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(t.x - 16, t.y - t.r - 10, 32, 5);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(t.x - 16, t.y - t.r - 10, 32 * (Math.max(0, t.health) / 100), 5);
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
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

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
    pointer.down = true;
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
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  startBtn.addEventListener("click", startGame);
  retryBtn.addEventListener("click", startGame);

  resetGame();
  requestAnimationFrame(loop);
})();
