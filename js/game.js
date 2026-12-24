(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const container = document.getElementById('game-container');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');
  const scoreEl = document.getElementById('score-value');
  const deliveriesEl = document.getElementById('deliveries-value');
  const levelValueEl = document.getElementById('level-value');
  const packageStatusEl = document.getElementById('package-status');
  const targetsStatusEl = document.getElementById('targets-status');
  const timeValueEl = document.getElementById('time-value');
  const detectionValueEl = document.getElementById('detection-value');
  const detectionFillEl = document.getElementById('detection-fill');
  const overlayTitleEl = overlay.querySelector('h2');
  const overlaySubtitleEl = overlay.querySelector('.overlay-subtitle');
  const instructionsListEl = document.getElementById('instructions-list');
  const victoryStatsEl = document.getElementById('victory-stats');
  const vTimeEl = document.getElementById('v-time');
  const vScoreEl = document.getElementById('v-score');
  const vStealthEl = document.getElementById('v-stealth');

  // Logical coordinate space (16:9)
  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 540;

  const state = {
    running: false,
    paused: false,
    failed: false,
    levelComplete: false,
    level: 1,
    level2Unlocked: false,
    targetDeliveries: 1,
    score: 0,
    deliveries: 0,
    detection: 0,
    maxDetection: 0,
    timeLeft: 60,
    lastTime: 0,
    keys: new Set(),
    stars: [],
    streetlights: [],
    guards: [],
    obstacles: [],
    traffic: [],
    searchlights: [],
    barriers: [],
    alertTimer: 0,
    player: {
      x: 120,
      y: 350,
      width: 32,
      height: 36,
      vx: 0,
      vy: 0,
      speed: 220,
      dir: 'right',
      carrying: false,
      walkBlend: 0,
      animTime: 0,
      deliverTimer: 0,
    },
    parcel: {
      x: 215,
      y: 350,
      radius: 12,
      pulse: 0,
    },
    dropoff: {
      x: 862,
      y: 238,
      radius: 26,
      pulse: 0,
    },
    dropoffs: [],
  };

  function setupLevel(level) {
    state.level = level;
    if (level === 1) {
      state.targetDeliveries = 1;
      state.guards = [
        { x: 425, y: 315, facing: Math.PI * 0.55, fov: Math.PI / 2.8, visionRange: 120 },
        { x: 615, y: 395, facing: -Math.PI * 0.65, fov: Math.PI / 2.8, visionRange: 125 },
        { x: 785, y: 295, facing: Math.PI * 0.8, fov: Math.PI / 2.8, visionRange: 115 },
      ];
      state.obstacles = [
        { x: 395, y: 264, w: 68, h: 30, type: 'car', color: '#2b4570' },
        { x: 650, y: 406, w: 70, h: 30, type: 'car', color: '#3b2d54' },
        { x: 110, y: 406, w: 66, h: 30, type: 'car', color: '#264d4d' },
        { x: 142, y: 224, w: 26, h: 26, type: 'tree' },
        { x: 452, y: 224, w: 26, h: 26, type: 'tree' },
        { x: 895, y: 456, w: 28, h: 28, type: 'tree' },
        { x: 250, y: 462, w: 54, h: 24, type: 'garden' },
        { x: 540, y: 462, w: 54, h: 24, type: 'garden' },
        { x: 340, y: 464, w: 72, h: 16, type: 'fence' },
        { x: 760, y: 464, w: 80, h: 16, type: 'wall' },
      ];
      state.dropoffs = [
        { x: 862, y: 238, radius: 26, pulse: 0, label: 'H#6', completed: false },
      ];
      state.traffic = [];
      state.searchlights = [];
      state.barriers = [];
    } else {
      // Level 2: tighter pathways, additional obstacles, 4 guards (with patrol routes), 2 deliveries
      state.targetDeliveries = 2;
      state.guards = [
        {
          x: 320,
          y: 310,
          facing: Math.PI * 0.45,
          fov: Math.PI / 2.6,
          visionRange: 125,
          speed: 55,
          waypointIndex: 1,
          waypoints: [
            { x: 250, y: 310 },
            { x: 390, y: 310 },
          ],
        },
        {
          x: 500,
          y: 385,
          facing: -Math.PI * 0.75,
          fov: Math.PI / 2.6,
          visionRange: 130,
          speed: 60,
          waypointIndex: 1,
          waypoints: [
            { x: 460, y: 385 },
            { x: 600, y: 385 },
          ],
        },
        {
          x: 690,
          y: 305,
          facing: Math.PI * 0.65,
          fov: Math.PI / 2.6,
          visionRange: 125,
          speed: 55,
          waypointIndex: 1,
          waypoints: [
            { x: 640, y: 270 },
            { x: 640, y: 365 },
          ],
        },
        {
          x: 810,
          y: 405,
          facing: -Math.PI * 0.6,
          fov: Math.PI / 2.6,
          visionRange: 120,
          speed: 50,
          waypointIndex: 1,
          waypoints: [
            { x: 760, y: 415 },
            { x: 880, y: 415 },
          ],
        },
      ];
      state.obstacles = [
        { x: 260, y: 264, w: 68, h: 30, type: 'car', color: '#2b4570' },
        { x: 460, y: 264, w: 68, h: 30, type: 'car', color: '#3b2d54' },
        { x: 640, y: 406, w: 70, h: 30, type: 'car', color: '#264d4d' },
        { x: 160, y: 406, w: 66, h: 30, type: 'car', color: '#2b4570' },
        { x: 360, y: 335, w: 60, h: 16, type: 'wall' },
        { x: 560, y: 335, w: 70, h: 16, type: 'fence' },
        { x: 740, y: 345, w: 54, h: 24, type: 'garden' },
        { x: 142, y: 224, w: 26, h: 26, type: 'tree' },
        { x: 452, y: 224, w: 26, h: 26, type: 'tree' },
        { x: 610, y: 224, w: 26, h: 26, type: 'tree' },
        { x: 895, y: 456, w: 28, h: 28, type: 'tree' },
        { x: 250, y: 462, w: 54, h: 24, type: 'garden' },
        { x: 540, y: 462, w: 54, h: 24, type: 'garden' },
      ];
      state.dropoffs = [
        { x: 382, y: 238, radius: 26, pulse: 0, label: 'H#3', completed: false },
        { x: 862, y: 238, radius: 26, pulse: 0, label: 'H#6', completed: false },
      ];
      state.traffic = [
        { x: 80, y: 356, w: 64, h: 28, speed: 105, dir: 1, color: '#2e4a7d' },
        { x: 780, y: 278, w: 64, h: 28, speed: 95, dir: -1, color: '#4a2e5c' },
      ];
      state.searchlights = [
        { x: 480, y: 242, angle: 0.4, speed: 0.75, fov: Math.PI / 5, range: 145 },
      ];
      state.barriers = [
        { x: 525, y: 254, w: 18, h: 72, timer: 0, period: 4.0, closed: true },
      ];
    }
  }
  function initEnvironment() {
    state.stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * (WORLD_HEIGHT * 0.42),
      r: Math.random() * 1.5 + 0.4,
      alpha: Math.random() * 0.6 + 0.25,
      twinkleSpeed: Math.random() * 2 + 1,
    }));

    state.streetlights = [95, 295, 495, 695, 885].map((x) => ({
      x,
      y: 236,
    }));

    state.deliverySpots = [
      { x: 78, y: 238, label: 'Maple #1' },
      { x: 222, y: 238, label: 'Maple #2' },
      { x: 382, y: 238, label: 'Maple #3' },
      { x: 540, y: 238, label: 'Maple #4' },
      { x: 704, y: 238, label: 'Maple #5' },
      { x: 862, y: 238, label: 'Maple #6' },
    ];

    setupLevel(state.level);
  }

  function resizeCanvas() {
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);

    ctx.setTransform(
      canvas.width / WORLD_WIDTH,
      0,
      0,
      canvas.height / WORLD_HEIGHT,
      0,
      0
    );
  }

  function isPointInVisionCone(px, py, guard) {
    const dx = px - guard.x;
    const dy = py - guard.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 22) return 'collision';
    if (dist > guard.visionRange) return false;

    const angleToPlayer = Math.atan2(dy, dx);
    let diff = angleToPlayer - guard.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    return Math.abs(diff) <= guard.fov / 2 ? 'vision' : false;
  }

  function triggerFailure(reason = 'Detection reached 100%.') {
    playDefeatSound();
    state.running = false;
    state.failed = true;
    state.levelComplete = false;
    victoryStatsEl.classList.add('hidden');
    instructionsListEl.classList.remove('hidden');
    overlayTitleEl.textContent = reason.includes('Time') ? "TIME'S UP!" : 'BUSTED!';
    overlaySubtitleEl.textContent = `${reason} You completed ${state.deliveries} deliveries with a score of ${Math.round(state.score)}.`;
    startBtn.textContent = 'Try Again';
    overlay.classList.remove('hidden');
  }

  function triggerLevelComplete() {
    playVictorySound();
    state.running = false;
    state.levelComplete = true;
    state.level2Unlocked = true;
    const elapsed = Math.max(0.1, 60 - state.timeLeft);
    const timeBonus = Math.round(state.timeLeft * 5);
    const stealthBonus = state.maxDetection === 0 ? 150 : state.maxDetection < 35 ? 50 : 0;
    const stealthLabel =
      state.maxDetection === 0
        ? 'Ghost (0%)'
        : state.maxDetection < 35
          ? `Clean (${Math.round(state.maxDetection)}%)`
          : `Spotted (${Math.round(state.maxDetection)}%)`;

    state.score = Math.round(state.score) + timeBonus + stealthBonus;
    updateHUD();

    vTimeEl.textContent = `${elapsed.toFixed(1)}s`;
    vScoreEl.textContent = String(state.score);
    vStealthEl.textContent = stealthLabel;
    victoryStatsEl.classList.remove('hidden');
    instructionsListEl.classList.add('hidden');

    if (state.level >= 2) {
      overlayTitleEl.textContent = 'NIGHT SHIFT COMPLETE!';
      overlaySubtitleEl.textContent = `All deliveries completed! Time Bonus: +${timeBonus} | Stealth Bonus: +${stealthBonus}.`;
      startBtn.textContent = 'Play Again';
    } else {
      overlayTitleEl.textContent = `LEVEL ${state.level} COMPLETE!`;
      overlaySubtitleEl.textContent = `Package delivered! Time Bonus: +${timeBonus} | Stealth Bonus: +${stealthBonus}. Level 2 is now unlocked!`;
      startBtn.textContent = 'Continue';
    }
    overlay.classList.remove('hidden');
  }
  function spawnParcel() {
    state.parcel.x = 100 + Math.random() * (WORLD_WIDTH - 200);
    state.parcel.y = 285 + Math.random() * 140;
  }

  function spawnDropoff() {
    const spots = state.deliverySpots;
    if (spots && spots.length > 0) {
      const spot = spots[Math.floor(Math.random() * spots.length)];
      state.dropoff.x = spot.x;
      state.dropoff.y = spot.y;
    } else {
      state.dropoff.x = 120 + Math.random() * (WORLD_WIDTH - 240);
      state.dropoff.y = 238;
    }
  }

  // Web Audio API synthesizer (no external assets required)
  let audioCtx = null;
  let stepTimer = 0;
  let alertCooldown = 0;

  function initAudio() {
    if (audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();

    // Subtle nighttime ambient hum
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 65;
    gain.gain.value = 0.018;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
  }

  function playTone(freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playPickupSound() {
    playTone(440, 0.1, 'triangle', 0.08, 0);
    playTone(660, 0.14, 'triangle', 0.08, 0.08);
  }

  function playDeliverySound() {
    playTone(523.25, 0.12, 'triangle', 0.09, 0);
    playTone(659.25, 0.12, 'triangle', 0.09, 0.09);
    playTone(783.99, 0.2, 'triangle', 0.1, 0.18);
  }

  function playAlertSound() {
    playTone(320, 0.12, 'sawtooth', 0.05, 0);
  }

  function playVictorySound() {
    playTone(523.25, 0.14, 'triangle', 0.1, 0);
    playTone(659.25, 0.14, 'triangle', 0.1, 0.12);
    playTone(783.99, 0.14, 'triangle', 0.1, 0.24);
    playTone(1046.5, 0.3, 'triangle', 0.12, 0.36);
  }

  function playDefeatSound() {
    playTone(260, 0.2, 'sawtooth', 0.08, 0);
    playTone(180, 0.35, 'sawtooth', 0.08, 0.18);
  }

  function updateHUD() {
    scoreEl.textContent = String(Math.round(state.score));
    deliveriesEl.textContent = `${state.deliveries} / ${state.targetDeliveries}`;
    if (levelValueEl) levelValueEl.textContent = `LVL ${state.level}`;
    if (state.player.carrying) {
      packageStatusEl.textContent = 'CARRYING';
      packageStatusEl.classList.remove('status-none');
      packageStatusEl.classList.add('status-carrying');
    } else {
      packageStatusEl.textContent = 'NONE';
      packageStatusEl.classList.remove('status-carrying');
      packageStatusEl.classList.add('status-none');
    }

    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';

    const secs = Math.ceil(state.timeLeft);
    timeValueEl.textContent = `${secs}s`;
    timeValueEl.style.color = secs <= 10 ? '#ff4d6d' : secs <= 20 ? '#ffb84d' : '#4deeea';

    if (targetsStatusEl && state.dropoffs.length > 0) {
      targetsStatusEl.textContent = state.dropoffs
        .map((d) => `${d.label}: ${d.completed ? 'Done' : 'Pending'}`)
        .join(' | ');
    }
  }

  function resolveObstacleCollisions(p) {
    const r = 12;
    for (const obs of state.obstacles) {
      const closestX = Math.max(obs.x, Math.min(p.x, obs.x + obs.w));
      const closestY = Math.max(obs.y, Math.min(p.y, obs.y + obs.h));
      const dx = p.x - closestX;
      const dy = p.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < r * r) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = r - dist;
          p.x += (dx / dist) * overlap;
          p.y += (dy / dist) * overlap;
        } else {
          // Center is inside AABB; push out along shortest axis
          const leftPen = p.x - obs.x;
          const rightPen = obs.x + obs.w - p.x;
          const topPen = p.y - obs.y;
          const bottomPen = obs.y + obs.h - p.y;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) p.x = obs.x - r;
          else if (minPen === rightPen) p.x = obs.x + obs.w + r;
          else if (minPen === topPen) p.y = obs.y - r;
          else p.y = obs.y + obs.h + r;
        }
      }
    }
    for (const b of state.barriers) {
      if (!b.closed) continue;
      const closestX = Math.max(b.x, Math.min(p.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(p.y, b.y + b.h));
      const dx = p.x - closestX;
      const dy = p.y - closestY;
      const distSq = dx * dx + dy * dy;
      if (distSq < r * r) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = r - dist;
          p.x += (dx / dist) * overlap;
          p.y += (dy / dist) * overlap;
        }
      }
    }
  }

  function updateHazards(dt) {
    const p = state.player;
    for (const car of state.traffic) {
      car.x += car.speed * car.dir * dt;
      if (car.dir > 0 && car.x > WORLD_WIDTH + 40) car.x = -car.w - 40;
      if (car.dir < 0 && car.x < -car.w - 40) car.x = WORLD_WIDTH + 40;
      const closestX = Math.max(car.x, Math.min(p.x, car.x + car.w));
      const closestY = Math.max(car.y, Math.min(p.y, car.y + car.h));
      const dx = p.x - closestX;
      const dy = p.y - closestY;
      if (dx * dx + dy * dy < 14 * 14) {
        p.y += p.y < car.y + car.h / 2 ? -18 : 18;
        state.detection = Math.min(100, state.detection + 15 * dt);
        state.score = Math.max(0, state.score - 15 * dt);
      }
    }
    for (const sl of state.searchlights) {
      sl.angle += sl.speed * dt;
      const dx = p.x - sl.x;
      const dy = p.y - sl.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= sl.range) {
        let diff = Math.atan2(dy, dx) - sl.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= sl.fov / 2) {
          state.detection = Math.min(100, state.detection + 40 * dt);
        }
      }
    }
    for (const b of state.barriers) {
      b.timer += dt;
      if (b.timer >= b.period) {
        b.timer = 0;
        b.closed = !b.closed;
      }
    }
  }

  function updateGuards(dt) {
    for (const g of state.guards) {
      if (!g.waypoints || g.waypoints.length < 2) continue;
      const target = g.waypoints[g.waypointIndex];
      const dx = target.x - g.x;
      const dy = target.y - g.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 4) {
        g.waypointIndex = (g.waypointIndex + 1) % g.waypoints.length;
      } else {
        const step = (g.speed || 50) * dt;
        g.x += (dx / dist) * Math.min(step, dist);
        g.y += (dy / dist) * Math.min(step, dist);
        g.facing = Math.atan2(dy, dx);
      }
    }
  }

  function update(dt) {
    const p = state.player;
    let dx = 0;
    let dy = 0;

    if (state.keys.has('ArrowUp') || state.keys.has('KeyW')) dy -= 1;
    if (state.keys.has('ArrowDown') || state.keys.has('KeyS')) dy += 1;
    if (state.keys.has('ArrowLeft') || state.keys.has('KeyA')) dx -= 1;
    if (state.keys.has('ArrowRight') || state.keys.has('KeyD')) dx += 1;

    const isMoving = dx !== 0 || dy !== 0;

    if (isMoving) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      p.vx = dx * p.speed;
      p.vy = dy * p.speed;

      if (Math.abs(dx) >= Math.abs(dy)) {
        p.dir = dx > 0 ? 'right' : 'left';
      } else {
        p.dir = dy > 0 ? 'down' : 'up';
      }
    } else {
      p.vx *= 0.82;
      p.vy *= 0.82;
    }

    // Smoothly blend between idle (0) and walking (1)
    const targetBlend = isMoving ? 1 : 0;
    p.walkBlend += (targetBlend - p.walkBlend) * Math.min(1, dt * 12);
    p.animTime += dt * (2.5 + p.walkBlend * 8.5);
    if (isMoving) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        playTone(110, 0.05, 'sine', 0.03);
        stepTimer = 0.28;
      }
    }
    if (p.deliverTimer > 0) {
      p.deliverTimer = Math.max(0, p.deliverTimer - dt);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player on the playable neighborhood road & sidewalks
    const minY = 228;
    const maxY = WORLD_HEIGHT - 30;
    p.x = Math.max(24, Math.min(WORLD_WIDTH - 24, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));

    resolveObstacleCollisions(p);

    state.parcel.pulse += dt * 3.5;
    for (const d of state.dropoffs) {
      d.pulse += dt * 2.5;
    }

    if (state.detection > 5) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 77, 109, ${(state.detection / 100) * 0.45})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.restore();
    }

    if (state.alertTimer > 0) {
      state.alertTimer = Math.max(0, state.alertTimer - dt);
    }

    updateGuards(dt);
    updateHazards(dt);

    // Check guard vision cones & player collision
    let seenType = false;
    for (const g of state.guards) {
      const hit = isPointInVisionCone(p.x, p.y, g);
      if (hit === 'collision') {
        seenType = 'collision';
        break;
      }
      if (hit === 'vision') {
        seenType = 'vision';
      }
    }

    if (alertCooldown > 0) alertCooldown -= dt;
    if (seenType && alertCooldown <= 0) {
      playAlertSound();
      alertCooldown = 0.7;
    }

    if (seenType === 'collision') {
      state.detection = Math.min(100, state.detection + 95 * dt);
      state.score = Math.max(0, state.score - 25 * dt);
    } else if (seenType === 'vision') {
      state.detection = Math.min(100, state.detection + 55 * dt);
      state.score = Math.max(0, state.score - 15 * dt);
    } else {
      state.detection = Math.max(0, state.detection - 28 * dt);
    }
    state.maxDetection = Math.max(state.maxDetection, state.detection);

    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft < 20) {
      state.score = Math.max(0, state.score - 5 * dt);
    }
    updateHUD();

    if (state.detection >= 100) {
      triggerFailure('Detection reached 100%.');
      return;
    }
    if (state.timeLeft <= 0) {
      triggerFailure('Time ran out before delivery.');
      return;
    }

    // Parcel & delivery interactions are handled via interaction key E
  }

  function drawSkyAndCity(timeSec) {
    const horizonY = 222;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#050814');
    skyGrad.addColorStop(1, '#101b36');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, horizonY);

    // Stars
    for (const s of state.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(timeSec * s.twinkleSpeed + s.x);
      ctx.fillStyle = `rgba(220, 235, 255, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon
    ctx.save();
    ctx.fillStyle = '#e8eefc';
    ctx.shadowColor = 'rgba(200, 220, 255, 0.45)';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(820, 68, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Yard & garden grass strip behind upper sidewalk
    ctx.fillStyle = '#0b1824';
    ctx.fillRect(0, horizonY - 12, WORLD_WIDTH, 14);

    // Picket fences between houses
    ctx.fillStyle = '#253352';
    for (let fx = 8; fx < WORLD_WIDTH; fx += 14) {
      ctx.fillRect(fx, horizonY - 18, 4, 16);
    }
    ctx.fillRect(0, horizonY - 13, WORLD_WIDTH, 3);

    // Neighborhood houses with chimneys, doors, gardens, and warm lit windows
    const houses = [
      { x: 28, w: 100, h: 72, roof: 30, lit: [true, false], color: '#131d36', roofColor: '#1d2b4d' },
      { x: 172, w: 104, h: 78, roof: 32, lit: [true, true], color: '#16223d', roofColor: '#223157' },
      { x: 332, w: 98, h: 68, roof: 28, lit: [false, true], color: '#121b33', roofColor: '#1b2847' },
      { x: 488, w: 108, h: 82, roof: 34, lit: [true, true], color: '#16223d', roofColor: '#24345c' },
      { x: 654, w: 100, h: 70, roof: 28, lit: [true, false], color: '#131d36', roofColor: '#1d2b4d' },
      { x: 812, w: 104, h: 76, roof: 30, lit: [false, true], color: '#16223d', roofColor: '#223157' },
    ];

    for (const h of houses) {
      const topY = horizonY - h.h;

      // Chimney
      ctx.fillStyle = '#1b2642';
      ctx.fillRect(h.x + h.w - 24, topY - h.roof + 4, 12, 22);

      // House body
      ctx.fillStyle = h.color;
      ctx.fillRect(h.x, topY, h.w, h.h);

      // Pitched roof
      ctx.fillStyle = h.roofColor;
      ctx.beginPath();
      ctx.moveTo(h.x - 7, topY);
      ctx.lineTo(h.x + h.w / 2, topY - h.roof);
      ctx.lineTo(h.x + h.w + 7, topY);
      ctx.closePath();
      ctx.fill();

      // Front door
      ctx.fillStyle = '#2c3d66';
      ctx.fillRect(h.x + h.w / 2 - 9, horizonY - 28, 18, 28);
      ctx.fillStyle = '#ffd27d';
      ctx.fillRect(h.x + h.w / 2 + 4, horizonY - 15, 3, 3);

      // Windows
      const positions = [h.x + 14, h.x + h.w - 30];
      positions.forEach((wx, idx) => {
        const isLit = h.lit[idx];
        ctx.fillStyle = isLit ? '#ffcf70' : '#182442';
        if (isLit) {
          ctx.shadowColor = 'rgba(255, 207, 112, 0.55)';
          ctx.shadowBlur = 12;
        }
        ctx.fillRect(wx, topY + 18, 16, 18);
        ctx.shadowBlur = 0;
      });

      // Garden shrubs flanking the front door
      ctx.fillStyle = '#12303a';
      ctx.beginPath();
      ctx.arc(h.x + 16, horizonY - 5, 9, 0, Math.PI * 2);
      ctx.arc(h.x + h.w - 16, horizonY - 5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRoad() {
    const upperSidewalkY = 222;
    const roadTop = 254;
    const roadBottom = 448;
    const lowerSidewalkY = 448;

    // Upper sidewalk
    ctx.fillStyle = '#1a2338';
    ctx.fillRect(0, upperSidewalkY, WORLD_WIDTH, roadTop - upperSidewalkY);
    ctx.fillStyle = '#263352';
    ctx.fillRect(0, roadTop - 4, WORLD_WIDTH, 4);

    // Sidewalk paving lines
    ctx.strokeStyle = 'rgba(10, 14, 26, 0.45)';
    ctx.lineWidth = 1.5;
    for (let sx = 0; sx < WORLD_WIDTH; sx += 48) {
      ctx.beginPath();
      ctx.moveTo(sx, upperSidewalkY);
      ctx.lineTo(sx, roadTop);
      ctx.stroke();
    }

    // Asphalt road
    ctx.fillStyle = '#0c111d';
    ctx.fillRect(0, roadTop, WORLD_WIDTH, roadBottom - roadTop);

    // Dashed center lane
    ctx.strokeStyle = 'rgba(255, 184, 77, 0.4)';
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.moveTo(0, (roadTop + roadBottom) / 2);
    ctx.lineTo(WORLD_WIDTH, (roadTop + roadBottom) / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Lower sidewalk & garden border
    ctx.fillStyle = '#1a2338';
    ctx.fillRect(0, lowerSidewalkY, WORLD_WIDTH, 32);
    ctx.fillStyle = '#263352';
    ctx.fillRect(0, lowerSidewalkY, WORLD_WIDTH, 4);

    // Lower garden grass & hedges
    ctx.fillStyle = '#0b1824';
    ctx.fillRect(0, lowerSidewalkY + 32, WORLD_WIDTH, WORLD_HEIGHT - (lowerSidewalkY + 32));
    ctx.fillStyle = '#12303a';
    for (let gx = 20; gx < WORLD_WIDTH; gx += 64) {
      ctx.beginPath();
      ctx.arc(gx, WORLD_HEIGHT - 16, 16, 0, Math.PI * 2);
      ctx.arc(gx + 20, WORLD_HEIGHT - 12, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    // Streetlights
    for (const light of state.streetlights) {
      ctx.fillStyle = '#253252';
      ctx.fillRect(light.x - 2, light.y - 44, 4, 44);

      const glow = ctx.createRadialGradient(
        light.x,
        light.y - 44,
        2,
        light.x,
        light.y - 10,
        95
      );
      glow.addColorStop(0, 'rgba(255, 200, 110, 0.35)');
      glow.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(light.x, light.y - 10, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd27d';
      ctx.beginPath();
      ctx.arc(light.x, light.y - 44, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawObjectives() {
    const p = state.player;

    if (!p.carrying) {
      const r = state.parcel.radius + Math.sin(state.parcel.pulse) * 2.5;
      ctx.save();
      ctx.shadowColor = '#4deeea';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#4deeea';
      ctx.beginPath();
      ctx.arc(state.parcel.x, state.parcel.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const dist = Math.hypot(p.x - state.parcel.x, p.y - state.parcel.y);
      if (dist < state.parcel.radius + 32) {
        ctx.save();
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#e6edf7';
        ctx.fillText('[E] Pick up', state.parcel.x, state.parcel.y - 22);
        ctx.restore();
      }
    } else {
      for (const d of state.dropoffs) {
        if (d.completed) continue;
        const r = d.radius + Math.sin(d.pulse) * 3;
        ctx.save();
        ctx.strokeStyle = '#ffb84d';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffb84d';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd27d';
        ctx.fillText(d.label, d.x, d.y + 4);
        ctx.restore();

        const dist = Math.hypot(p.x - d.x, p.y - d.y);
        if (dist < d.radius + 26) {
          ctx.save();
          ctx.font = '600 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffd27d';
          ctx.fillText('[E] Deliver', d.x, d.y - 32);
          ctx.restore();
        }
      }
    }
  }

  function drawPlayer() {
    const p = state.player;
    const stride = Math.sin(p.animTime) * p.walkBlend;
    const bob = Math.abs(Math.cos(p.animTime)) * p.walkBlend * 2.5 + Math.sin(p.animTime * 0.6) * (1 - p.walkBlend) * 1.1;
    const deliverProgress = p.deliverTimer > 0 ? 1 - p.deliverTimer / 0.45 : 0;
    const deliverLift = p.deliverTimer > 0 ? Math.sin(deliverProgress * Math.PI) * 6 : 0;

    ctx.save();
    ctx.translate(p.x, p.y - bob - deliverLift);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 16 + bob + deliverLift, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delivery action burst ring
    if (p.deliverTimer > 0) {
      ctx.strokeStyle = `rgba(255, 184, 77, ${1 - deliverProgress})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 14 + deliverProgress * 22, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Flashlight / headlamp beam in facing direction
    const dirAngles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    ctx.save();
    ctx.rotate(dirAngles[p.dir]);
    const beam = ctx.createRadialGradient(8, 0, 2, 75, 0, 85);
    beam.addColorStop(0, 'rgba(255, 238, 170, 0.28)');
    beam.addColorStop(1, 'rgba(255, 238, 170, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.lineTo(105, -36);
    ctx.lineTo(105, 36);
    ctx.lineTo(6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Legs (animated stride)
    ctx.fillStyle = '#141e38';
    const legOffset = stride * 5;
    if (p.dir === 'left' || p.dir === 'right') {
      ctx.fillRect(-5 + legOffset, 6, 5, 9);
      ctx.fillRect(1 - legOffset, 6, 5, 9);
    } else {
      ctx.fillRect(-6, 6 + legOffset * 0.6, 5, 9);
      ctx.fillRect(2, 6 - legOffset * 0.6, 5, 9);
    }

    // Torso / courier jacket
    ctx.fillStyle = '#253863';
    ctx.beginPath();
    ctx.roundRect(-9, -7, 18, 15, 5);
    ctx.fill();

    // Reflective safety stripe
    ctx.fillStyle = '#4deeea';
    ctx.fillRect(-8, 1, 16, 2.5);

    // Head / helmet
    ctx.fillStyle = '#e6edf7';
    ctx.beginPath();
    ctx.arc(0, -12, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Visor / face direction
    ctx.fillStyle = '#0d1528';
    if (p.dir === 'right') ctx.fillRect(2, -14, 5, 4);
    else if (p.dir === 'left') ctx.fillRect(-7, -14, 5, 4);
    else if (p.dir === 'down') ctx.fillRect(-4, -11, 8, 4);
    else ctx.fillRect(-4, -18, 8, 3);

    // Arms & carried package
    ctx.fillStyle = '#334b80';
    if (p.carrying) {
      // Arms raised holding package
      const pkgX = p.dir === 'left' ? -13 : p.dir === 'right' ? 5 : -6;
      const pkgY = p.dir === 'up' ? -16 : -2;
      ctx.fillRect(-10, -4, 4, 8);
      ctx.fillRect(6, -4, 4, 8);

      ctx.save();
      ctx.shadowColor = 'rgba(255, 184, 77, 0.7)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath();
      ctx.roundRect(pkgX, pkgY, 12, 10, 2);
      ctx.fill();
      ctx.restore();
    } else {
      const armSwing = stride * 4;
      ctx.fillRect(-12, -4 + armSwing, 4, 9);
      ctx.fillRect(8, -4 - armSwing, 4, 9);
    }

    ctx.restore();
  }

  function drawObstacles() {
    for (const obs of state.obstacles) {
      if (obs.type === 'car') {
        // Parked vehicle
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.roundRect(obs.x + 2, obs.y + 4, obs.w, obs.h, 6);
        ctx.fill();

        ctx.fillStyle = obs.color || '#2b4570';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 7);
        ctx.fill();

        // Roof & windshield
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(obs.x + 14, obs.y + 4, obs.w - 28, obs.h - 8, 4);
        ctx.fill();

        // Taillights
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(obs.x + 1, obs.y + 5, 3, 6);
        ctx.fillRect(obs.x + 1, obs.y + obs.h - 11, 3, 6);
      } else if (obs.type === 'tree') {
        const cx = obs.x + obs.w / 2;
        const cy = obs.y + obs.h / 2;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 8, obs.w * 0.48, obs.h * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#14383b';
        ctx.beginPath();
        ctx.arc(cx, cy, obs.w * 0.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1c4d4f';
        ctx.beginPath();
        ctx.arc(cx - 3, cy - 3, obs.w * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.type === 'garden') {
        // Raised garden planter
        ctx.fillStyle = '#24314d';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 4);
        ctx.fill();

        ctx.fillStyle = '#14383b';
        ctx.fillRect(obs.x + 4, obs.y + 4, obs.w - 8, obs.h - 8);

        ctx.fillStyle = '#ffd27d';
        ctx.fillRect(obs.x + 10, obs.y + 9, 4, 4);
        ctx.fillStyle = '#4deeea';
        ctx.fillRect(obs.x + 26, obs.y + 11, 4, 4);
        ctx.fillStyle = '#ff7eb6';
        ctx.fillRect(obs.x + 40, obs.y + 8, 4, 4);
      } else if (obs.type === 'fence') {
        ctx.fillStyle = '#2a395c';
        ctx.fillRect(obs.x, obs.y + 5, obs.w, 4);
        for (let fx = obs.x + 2; fx < obs.x + obs.w - 2; fx += 10) {
          ctx.fillRect(fx, obs.y, 4, obs.h);
        }
      } else if (obs.type === 'wall') {
        ctx.fillStyle = '#232e4a';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 3);
        ctx.fill();
        ctx.fillStyle = '#314066';
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, 4);
      }
    }
  }

  function drawHazards() {
    // Temporarily blocked pathways
    for (const b of state.barriers) {
      if (b.closed) {
        ctx.fillStyle = '#ffb84d';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#141a29';
        for (let sy = b.y + 4; sy < b.y + b.h - 4; sy += 12) {
          ctx.fillRect(b.x, sy, b.w, 5);
        }
      } else {
        ctx.strokeStyle = 'rgba(77, 238, 234, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.setLineDash([]);
      }
    }

    // Moving traffic
    for (const car of state.traffic) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.roundRect(car.x, car.y, car.w, car.h, 6);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(car.x + 12, car.y + 4, car.w - 24, car.h - 8, 4);
      ctx.fill();

      // Headlights in travel direction
      const frontX = car.dir > 0 ? car.x + car.w : car.x - 4;
      ctx.fillStyle = '#ffeaa7';
      ctx.fillRect(frontX, car.y + 5, 4, 5);
      ctx.fillRect(frontX, car.y + car.h - 10, 4, 5);
    }

    // Rotating searchlights
    for (const sl of state.searchlights) {
      const grad = ctx.createRadialGradient(sl.x, sl.y, 8, sl.x, sl.y, sl.range);
      grad.addColorStop(0, 'rgba(255, 200, 90, 0.35)');
      grad.addColorStop(1, 'rgba(255, 200, 90, 0.03)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.arc(sl.x, sl.y, sl.range, sl.angle - sl.fov / 2, sl.angle + sl.fov / 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGuards(timeSec) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3);
    for (const g of state.guards) {
      // Visible vision cone
      const startAngle = g.facing - g.fov / 2;
      const endAngle = g.facing + g.fov / 2;
      const coneGrad = ctx.createRadialGradient(g.x, g.y, 10, g.x, g.y, g.visionRange);
      coneGrad.addColorStop(0, 'rgba(255, 77, 109, 0.34)');
      coneGrad.addColorStop(1, 'rgba(255, 77, 109, 0.04)');

      ctx.save();
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.arc(g.x, g.y, g.visionRange, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 77, 109, ${0.4 + pulse * 0.25})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Guard character
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Uniform body
      ctx.fillStyle = '#1b2238';
      ctx.beginPath();
      ctx.roundRect(-8, -6, 16, 15, 4);
      ctx.fill();

      // Security badge
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(-2, -2, 4, 4);

      // Head & cap
      ctx.fillStyle = '#cfd8eb';
      ctx.beginPath();
      ctx.arc(0, -11, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111626';
      ctx.fillRect(-7, -17, 14, 4);
      ctx.restore();
    }
  }

  function render(timestamp) {
    const timeSec = timestamp * 0.001;
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    drawSkyAndCity(timeSec);
    drawRoad();
    drawObstacles();
    drawHazards();
    drawGuards(timeSec);
    drawObjectives();
    drawPlayer();

    if (state.running && !state.paused) {
      const objText = state.player.carrying
        ? 'Objective: Deliver the package to the amber zone [E] without being detected'
        : 'Objective: Pick up the cyan package [E]';
      ctx.save();
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(13, 19, 36, 0.78)';
      ctx.beginPath();
      ctx.roundRect(WORLD_WIDTH / 2 - 230, 12, 460, 28, 999);
      ctx.fill();
      ctx.fillStyle = state.player.carrying ? '#ffb84d' : '#4deeea';
      ctx.fillText(objText, WORLD_WIDTH / 2, 30);
      ctx.restore();
    }

    if (state.detection > 5) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 77, 109, ${(state.detection / 100) * 0.45})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.restore();
    }

    if (state.alertTimer > 0) {
      ctx.save();
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255, 77, 109, ${Math.min(1, state.alertTimer)})`;
      ctx.fillText('SPOTTED BY GUARD! Package dropped.', WORLD_WIDTH / 2, 200);
      ctx.restore();
    }
  }

  function gameLoop(timestamp) {
    if (!state.running) return;

    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    if (!state.paused) {
      update(dt);
    }

    render(timestamp);
    requestAnimationFrame(gameLoop);
  }

  function resetGame(nextLevel = 1) {
    state.level = nextLevel;
    state.score = 0;
    state.deliveries = 0;
    state.detection = 0;
    state.maxDetection = 0;
    state.timeLeft = nextLevel === 2 ? 75 : 60;
    state.failed = false;
    state.levelComplete = false;
    state.player.x = 120;
    state.player.y = 350;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.carrying = false;
    state.parcel.x = 215;
    state.parcel.y = 350;
    setupLevel(nextLevel);
    victoryStatsEl.classList.add('hidden');
    instructionsListEl.classList.remove('hidden');
    overlayTitleEl.textContent = 'NIGHT DELIVERY';
    overlaySubtitleEl.textContent =
      'Cruise through quiet midnight neighborhoods, pick up glowing parcels, and deliver them before dawn.';
    startBtn.textContent = 'Play';
    updateHUD();
  }

  function startGame() {
    initAudio();
    if (state.levelComplete) {
      resetGame(state.level >= 2 ? 1 : 2);
    } else if (state.failed) {
      resetGame(state.level);
    }
    if (!state.running) {
      state.running = true;
      state.paused = false;
      overlay.classList.add('hidden');
      state.lastTime = performance.now();
      requestAnimationFrame(gameLoop);
    } else if (state.paused) {
      state.paused = false;
      overlay.classList.add('hidden');
    }
  }

  function idleLoop(timestamp) {
    if (state.running) return;
    render(timestamp);
    requestAnimationFrame(idleLoop);
  }

  window.addEventListener('keydown', (e) => {
    if ((e.code === 'Enter' || e.code === 'Space') && (!state.running || state.paused)) {
      e.preventDefault();
      startGame();
      return;
    }
    if (e.code === 'KeyP' && state.running) {
      state.paused = !state.paused;
      overlay.classList.toggle('hidden', !state.paused);
      startBtn.textContent = state.paused ? 'Resume' : 'Play';
      return;
    }
    if (e.code === 'KeyE' && state.running && !state.paused) {
      const p = state.player;
      if (!p.carrying) {
        const dist = Math.hypot(p.x - state.parcel.x, p.y - state.parcel.y);
        if (dist < state.parcel.radius + 32) {
          p.carrying = true;
          state.score += 25;
          playPickupSound();
          updateHUD();
        }
      } else {
        for (const d of state.dropoffs) {
          if (d.completed) continue;
          const dist = Math.hypot(p.x - d.x, p.y - d.y);
          if (dist < d.radius + 26) {
            d.completed = true;
            p.carrying = false;
            p.deliverTimer = 0.45;
            state.deliveries += 1;
            state.score += 100;
            playDeliverySound();
            updateHUD();
            if (state.deliveries >= state.targetDeliveries) {
              triggerLevelComplete();
            } else {
              state.parcel.x = 150;
              state.parcel.y = 365;
            }
            break;
          }
        }
      }
      return;
    }
    state.keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    state.keys.delete(e.code);
  });

  window.addEventListener('resize', resizeCanvas);
  startBtn.addEventListener('click', startGame);

  // Mobile touch controls
  document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
    const key = btn.getAttribute('data-key');
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      state.keys.add(key);
    });
    const release = () => state.keys.delete(key);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  const touchActionBtn = document.getElementById('touch-action');
  if (touchActionBtn) {
    touchActionBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
    });
  }

  initEnvironment();
  resizeCanvas();
  updateHUD();
  requestAnimationFrame(idleLoop);
})();
