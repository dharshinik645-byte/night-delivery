(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const container = document.getElementById('game-container');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');
  const scoreEl = document.getElementById('score-value');
  const deliveriesEl = document.getElementById('deliveries-value');

  // Logical coordinate space (16:9)
  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 540;

  const state = {
    running: false,
    paused: false,
    score: 0,
    deliveries: 0,
    lastTime: 0,
    keys: new Set(),
    stars: [],
    streetlights: [],
    player: {
      x: 160,
      y: WORLD_HEIGHT * 0.65,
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
      x: 420,
      y: 340,
      radius: 12,
      pulse: 0,
    },
    dropoff: {
      x: 800,
      y: 380,
      radius: 26,
      pulse: 0,
    },
  };

  function initEnvironment() {
    state.stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * (WORLD_HEIGHT * 0.42),
      r: Math.random() * 1.5 + 0.4,
      alpha: Math.random() * 0.6 + 0.25,
      twinkleSpeed: Math.random() * 2 + 1,
    }));

    state.streetlights = [120, 320, 520, 720, 900].map((x) => ({
      x,
      y: WORLD_HEIGHT * 0.46,
    }));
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

  function spawnParcel() {
    state.parcel.x = 120 + Math.random() * (WORLD_WIDTH - 240);
    state.parcel.y = WORLD_HEIGHT * 0.52 + Math.random() * (WORLD_HEIGHT * 0.36);
  }

  function spawnDropoff() {
    state.dropoff.x = 120 + Math.random() * (WORLD_WIDTH - 240);
    state.dropoff.y = WORLD_HEIGHT * 0.52 + Math.random() * (WORLD_HEIGHT * 0.36);
  }

  function updateHUD() {
    scoreEl.textContent = String(state.score);
    deliveriesEl.textContent = String(state.deliveries);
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
    if (p.deliverTimer > 0) {
      p.deliverTimer = Math.max(0, p.deliverTimer - dt);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player on the playable night street area
    const minY = WORLD_HEIGHT * 0.48;
    const maxY = WORLD_HEIGHT - 28;
    p.x = Math.max(28, Math.min(WORLD_WIDTH - 28, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));

    state.parcel.pulse += dt * 3.5;
    state.dropoff.pulse += dt * 2.5;

    // Parcel pickup
    if (!p.carrying) {
      const dist = Math.hypot(p.x - state.parcel.x, p.y - state.parcel.y);
      if (dist < state.parcel.radius + 22) {
        p.carrying = true;
        state.score += 25;
        updateHUD();
      }
    } else {
      // Dropoff delivery
      const dist = Math.hypot(p.x - state.dropoff.x, p.y - state.dropoff.y);
      if (dist < state.dropoff.radius + 18) {
        p.carrying = false;
        p.deliverTimer = 0.45;
        state.deliveries += 1;
        state.score += 100;
        updateHUD();
        spawnParcel();
        spawnDropoff();
      }
    }
  }

  function drawSkyAndCity(timeSec) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT * 0.48);
    skyGrad.addColorStop(0, '#050814');
    skyGrad.addColorStop(1, '#101b36');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT * 0.48);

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
    ctx.arc(820, 76, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Neighborhood houses with warm lit windows
    const houses = [
      { x: 24, w: 96, h: 66, roof: 28, lit: [true, false] },
      { x: 165, w: 110, h: 74, roof: 32, lit: [true, true] },
      { x: 330, w: 92, h: 62, roof: 26, lit: [false, true] },
      { x: 475, w: 118, h: 78, roof: 34, lit: [true, true] },
      { x: 650, w: 98, h: 68, roof: 28, lit: [true, false] },
      { x: 805, w: 112, h: 72, roof: 30, lit: [false, true] },
    ];

    const horizonY = WORLD_HEIGHT * 0.46;
    for (const h of houses) {
      const topY = horizonY - h.h;
      ctx.fillStyle = '#0d1529';
      ctx.fillRect(h.x, topY, h.w, h.h);

      // Pitched roof
      ctx.fillStyle = '#141f3a';
      ctx.beginPath();
      ctx.moveTo(h.x - 6, topY);
      ctx.lineTo(h.x + h.w / 2, topY - h.roof);
      ctx.lineTo(h.x + h.w + 6, topY);
      ctx.closePath();
      ctx.fill();

      // Windows
      const winW = 16;
      const winH = 18;
      const positions = [h.x + 18, h.x + h.w - 34];
      positions.forEach((wx, idx) => {
        const isLit = h.lit[idx];
        ctx.fillStyle = isLit ? '#ffcf70' : '#182442';
        if (isLit) {
          ctx.shadowColor = 'rgba(255, 207, 112, 0.55)';
          ctx.shadowBlur = 12;
        }
        ctx.fillRect(wx, topY + 18, winW, winH);
        ctx.shadowBlur = 0;
      });
    }
  }

  function drawRoad() {
    const roadTop = WORLD_HEIGHT * 0.46;
    ctx.fillStyle = '#0c111d';
    ctx.fillRect(0, roadTop, WORLD_WIDTH, WORLD_HEIGHT - roadTop);

    // Sidewalk edge
    ctx.fillStyle = '#1b243b';
    ctx.fillRect(0, roadTop, WORLD_WIDTH, 10);

    // Dashed center lane
    ctx.strokeStyle = 'rgba(255, 184, 77, 0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.moveTo(0, WORLD_HEIGHT * 0.72);
    ctx.lineTo(WORLD_WIDTH, WORLD_HEIGHT * 0.72);
    ctx.stroke();
    ctx.setLineDash([]);

    // Streetlights
    for (const light of state.streetlights) {
      ctx.fillStyle = '#253252';
      ctx.fillRect(light.x - 2, light.y - 42, 4, 42);

      const glow = ctx.createRadialGradient(
        light.x,
        light.y - 42,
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
      ctx.arc(light.x, light.y - 42, 3.5, 0, Math.PI * 2);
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
    } else {
      const r = state.dropoff.radius + Math.sin(state.dropoff.pulse) * 3;
      ctx.save();
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ffb84d';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(state.dropoff.x, state.dropoff.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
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

  function render(timestamp) {
    const timeSec = timestamp * 0.001;
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    drawSkyAndCity(timeSec);
    drawRoad();
    drawObjectives();
    drawPlayer();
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

  function startGame() {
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
    state.keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    state.keys.delete(e.code);
  });

  window.addEventListener('resize', resizeCanvas);
  startBtn.addEventListener('click', startGame);

  initEnvironment();
  resizeCanvas();
  updateHUD();
  requestAnimationFrame(idleLoop);
})();
