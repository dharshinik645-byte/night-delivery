(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const container = document.getElementById('game-container');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');
  const scoreEl = document.getElementById('score-value');
  const deliveriesEl = document.getElementById('deliveries-value');
  const packageStatusEl = document.getElementById('package-status');
  const detectionValueEl = document.getElementById('detection-value');
  const detectionFillEl = document.getElementById('detection-fill');
  const overlayTitleEl = overlay.querySelector('h2');
  const overlaySubtitleEl = overlay.querySelector('.overlay-subtitle');

  // Logical coordinate space (16:9)
  const WORLD_WIDTH = 960;
  const WORLD_HEIGHT = 540;

  const state = {
    running: false,
    paused: false,
    failed: false,
    score: 0,
    deliveries: 0,
    detection: 0,
    lastTime: 0,
    keys: new Set(),
    stars: [],
    streetlights: [],
    guards: [],
    alertTimer: 0,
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  },
    parcel: {
      x: 215,
      y: WORLD_HEIGHT * 0.65,
      radius: 12,
      pulse: 0,
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  },
    dropoff: {
      x: 800,
      y: 380,
      radius: 26,
      pulse: 0,
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  },
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  };

  function initEnvironment() {
    state.stars = Array.from({ length: 70 }, () => ({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * (WORLD_HEIGHT * 0.42),
      r: Math.random() * 1.5 + 0.4,
      alpha: Math.random() * 0.6 + 0.25,
      twinkleSpeed: Math.random() * 2 + 1,
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }));

    state.streetlights = [95, 295, 495, 695, 885].map((x) => ({
      x,
      y: 236,
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }));

    state.deliverySpots = [
      { x: 78, y: 238, label: 'Maple #1' },
      { x: 222, y: 238, label: 'Maple #2' },
      { x: 382, y: 238, label: 'Maple #3' },
      { x: 540, y: 238, label: 'Maple #4' },
      { x: 704, y: 238, label: 'Maple #5' },
      { x: 862, y: 238, label: 'Maple #6' },
    ];

    state.guards = [
      { x: 310, y: 315, facing: Math.PI * 0.25, fov: Math.PI / 2.6, visionRange: 130 },
      { x: 585, y: 390, facing: -Math.PI * 0.75, fov: Math.PI / 2.6, visionRange: 135 },
      { x: 765, y: 290, facing: Math.PI * 0.6, fov: Math.PI / 2.6, visionRange: 125 },
    ];
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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

  function triggerFailure() {
    state.running = false;
    state.failed = true;
    overlayTitleEl.textContent = 'BUSTED!';
    overlaySubtitleEl.textContent = `Detection reached 100%. You completed ${state.deliveries} deliveries with a score of ${state.score}.`;
    startBtn.textContent = 'Try Again';
    overlay.classList.remove('hidden');
  }
    state.parcel.x = 100 + Math.random() * (WORLD_WIDTH - 200);
    state.parcel.y = 285 + Math.random() * 140;
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  function spawnDropoff() {
    const spots = state.deliverySpots;
    if (spots && spots.length > 0) {
      const spot = spots[Math.floor(Math.random() * spots.length)];
      state.dropoff.x = spot.x;
      state.dropoff.y = spot.y;
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else {
      state.dropoff.x = 120 + Math.random() * (WORLD_WIDTH - 240);
      state.dropoff.y = 238;
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  function updateHUD() {
    scoreEl.textContent = String(state.score);
    deliveriesEl.textContent = String(state.deliveries);
    if (state.player.carrying) {
      packageStatusEl.textContent = 'CARRYING';
      packageStatusEl.classList.remove('status-none');
      packageStatusEl.classList.add('status-carrying');
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else {
      packageStatusEl.textContent = 'NONE';
      packageStatusEl.classList.remove('status-carrying');
      packageStatusEl.classList.add('status-none');
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else {
        p.dir = dy > 0 ? 'down' : 'up';
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else {
      p.vx *= 0.82;
      p.vy *= 0.82;
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

    // Smoothly blend between idle (0) and walking (1)
    const targetBlend = isMoving ? 1 : 0;
    p.walkBlend += (targetBlend - p.walkBlend) * Math.min(1, dt * 12);
    p.animTime += dt * (2.5 + p.walkBlend * 8.5);
    if (p.deliverTimer > 0) {
      p.deliverTimer = Math.max(0, p.deliverTimer - dt);
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player on the playable neighborhood road & sidewalks
    const minY = 228;
    const maxY = WORLD_HEIGHT - 30;
    p.x = Math.max(24, Math.min(WORLD_WIDTH - 24, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));

    state.parcel.pulse += dt * 3.5;
    state.dropoff.pulse += dt * 2.5;

    if (state.alertTimer > 0) {
      state.alertTimer = Math.max(0, state.alertTimer - dt);
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

    // Parcel pickup (handled via interaction key E)
    if (p.carrying) {
      // Check guard detection zones while carrying a package
      for (const g of state.guards) {
        const gDist = Math.hypot(p.x - g.x, p.y - g.y);
        if (gDist < g.radius) {
          p.carrying = false;
          state.score = Math.max(0, state.score - 25);
          state.alertTimer = 1.6;
          updateHUD();
          spawnParcel();
          return;
          const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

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
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
          const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
        ctx.fillRect(wx, topY + 18, 16, 18);
        ctx.shadowBlur = 0;
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  });

      // Garden shrubs flanking the front door
      ctx.fillStyle = '#12303a';
      ctx.beginPath();
      ctx.arc(h.x + 16, horizonY - 5, 9, 0, Math.PI * 2);
      ctx.arc(h.x + h.w - 16, horizonY - 5, 9, 0, Math.PI * 2);
      ctx.fill();
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else {
      ctx.fillRect(-6, 6 + legOffset * 0.6, 5, 9);
      ctx.fillRect(2, 6 - legOffset * 0.6, 5, 9);
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else {
      const armSwing = stride * 4;
      ctx.fillRect(-12, -4 + armSwing, 4, 9);
      ctx.fillRect(8, -4 - armSwing, 4, 9);
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

    ctx.restore();
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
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
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  function render(timestamp) {
    const timeSec = timestamp * 0.001;
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    drawSkyAndCity(timeSec);
    drawRoad();
    drawGuards(timeSec);
    drawObjectives();
    drawPlayer();

    if (state.alertTimer > 0) {
      ctx.save();
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255, 77, 109, ${Math.min(1, state.alertTimer)})`;
      ctx.fillText('SPOTTED BY GUARD! Package dropped.', WORLD_WIDTH / 2, 200);
      ctx.restore();
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  function gameLoop(timestamp) {
    if (!state.running) return;

    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    if (!state.paused) {
      update(dt);
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

    render(timestamp);
    requestAnimationFrame(gameLoop);
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  function resetGame() {
    state.score = 0;
    state.deliveries = 0;
    state.detection = 0;
    state.failed = false;
    state.player.x = 160;
    state.player.y = WORLD_HEIGHT * 0.65;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.carrying = false;
    state.parcel.x = 215;
    state.parcel.y = WORLD_HEIGHT * 0.65;
    overlayTitleEl.textContent = 'NIGHT DELIVERY';
    overlaySubtitleEl.textContent =
      'Cruise through quiet midnight neighborhoods, pick up glowing parcels, and deliver them before dawn.';
    startBtn.textContent = 'Play';
    updateHUD();
  }

  function startGame() {
    if (state.failed) {
      resetGame();
    }
    if (!state.running) {
      state.running = true;
      state.paused = false;
      overlay.classList.add('hidden');
      state.lastTime = performance.now();
      requestAnimationFrame(gameLoop);
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  } else if (state.paused) {
      state.paused = false;
      overlay.classList.add('hidden');
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  function idleLoop(timestamp) {
    if (state.running) return;
    render(timestamp);
    requestAnimationFrame(idleLoop);
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }

  window.addEventListener('keydown', (e) => {
    if ((e.code === 'Enter' || e.code === 'Space') && (!state.running || state.paused)) {
      e.preventDefault();
      startGame();
      return;
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    if (e.code === 'KeyP' && state.running) {
      state.paused = !state.paused;
      overlay.classList.toggle('hidden', !state.paused);
      startBtn.textContent = state.paused ? 'Resume' : 'Play';
      return;
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    if (e.code === 'KeyE' && state.running && !state.paused && !state.player.carrying) {
      const p = state.player;
      const dist = Math.hypot(p.x - state.parcel.x, p.y - state.parcel.y);
      if (dist < state.parcel.radius + 32) {
        p.carrying = true;
        state.score += 25;
        updateHUD();
        const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
      return;
      const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  }
    state.keys.add(e.code);
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  });

  window.addEventListener('keyup', (e) => {
    state.keys.delete(e.code);
    const pct = Math.round(state.detection);
    detectionValueEl.textContent = `${pct}%`;
    detectionFillEl.style.width = `${pct}%`;
    detectionValueEl.style.color = pct >= 70 ? '#ff4d6d' : pct >= 35 ? '#ffb84d' : '#4deeea';
  });

  window.addEventListener('resize', resizeCanvas);
  startBtn.addEventListener('click', startGame);

  initEnvironment();
  resizeCanvas();
  updateHUD();
  requestAnimationFrame(idleLoop);
})();
