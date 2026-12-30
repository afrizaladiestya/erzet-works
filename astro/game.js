(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;
  const HIGHSCORE_KEY = 'astro_defender_highscore_v1';

  const ui = {
    score: document.getElementById('score'),
    wave: document.getElementById('wave'),
    lives: document.getElementById('lives'),
    highscore: document.getElementById('highscore'),
    finalScore: document.getElementById('final-score'),
    newRecord: document.getElementById('new-record'),
    overlayStart: document.getElementById('overlay-start'),
    overlayPause: document.getElementById('overlay-pause'),
    overlayGameover: document.getElementById('overlay-gameover'),
    btnStart: document.getElementById('btn-start'),
    btnPause: document.getElementById('btn-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartPause: document.getElementById('btn-restart-pause'),
    btnRestart: document.getElementById('btn-restart'),
    btnSound: document.getElementById('btn-sound')
  };

  // Retro Web Audio synthesizer (tanpa file audio eksternal)
  const Sound = (() => {
    let audioCtx = null;
    let enabled = true;

    function ensureCtx() {
      if (!enabled) return null;
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function tone(freq, duration, type = 'square', volume = 0.05, slideTo = null) {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    return {
      get enabled() { return enabled; },
      toggle() {
        enabled = !enabled;
        ui.btnSound.textContent = enabled ? '🔊' : '🔇';
      },
      shoot() { tone(760, 0.07, 'square', 0.035, 320); },
      hit() { tone(220, 0.08, 'triangle', 0.05, 110); },
      explode() { tone(140, 0.22, 'sawtooth', 0.07, 42); },
      powerup() { tone(520, 0.16, 'sine', 0.06, 980); },
      damage() { tone(180, 0.28, 'sawtooth', 0.09, 60); }
    };
  })();

  const keys = Object.create(null);
  const pointer = { active: false, x: W / 2, y: H - 90 };

  let state = 'start'; // 'start' | 'playing' | 'paused' | 'gameover'
  let score = 0;
  let highScore = Number(localStorage.getItem(HIGHSCORE_KEY) || 0);
  let wave = 1;
  let lastTime = 0;
  let spawnTimer = 0;
  let powerupTimer = 8;

  const stars = Array.from({ length: 70 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.8 + 0.5,
    speed: Math.random() * 75 + 30
  }));

  const player = {
    x: W / 2,
    y: H - 80,
    w: 36,
    h: 38,
    speed: 330,
    lives: 3,
    invuln: 0,
    fireCooldown: 0,
    rapidTimer: 0,
    spreadTimer: 0
  };

  let bullets = [];
  let enemies = [];
  let enemyBullets = [];
  let powerups = [];
  let particles = [];

  ui.highscore.textContent = highScore;

  function setOverlay(mode) {
    ui.overlayStart.classList.toggle('visible', mode === 'start');
    ui.overlayPause.classList.toggle('visible', mode === 'paused');
    ui.overlayGameover.classList.toggle('visible', mode === 'gameover');
  }

  function updateHud() {
    ui.score.textContent = score;
    ui.wave.textContent = wave;
    ui.lives.textContent = '❤️'.repeat(Math.max(0, player.lives)) || '💀';
    ui.highscore.textContent = highScore;
  }

  function resetGame() {
    score = 0;
    wave = 1;
    spawnTimer = 0.6;
    powerupTimer = 9;
    player.x = W / 2;
    player.y = H - 80;
    player.lives = 3;
    player.invuln = 0;
    player.fireCooldown = 0;
    player.rapidTimer = 0;
    player.spreadTimer = 0;
    bullets = [];
    enemies = [];
    enemyBullets = [];
    powerups = [];
    particles = [];
    ui.newRecord.classList.add('hidden');
    updateHud();
  }

  function startGame() {
    resetGame();
    state = 'playing';
    setOverlay(null);
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      setOverlay('paused');
    } else if (state === 'paused') {
      state = 'playing';
      setOverlay(null);
      lastTime = performance.now();
    }
  }

  function gameOver() {
    state = 'gameover';
    ui.finalScore.textContent = score;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem(HIGHSCORE_KEY, String(highScore));
      ui.newRecord.classList.remove('hidden');
      updateHud();
    }
    setOverlay('gameover');
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 170 + 40;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: Math.random() * 0.35 + 0.2,
        maxLife: 0.55,
        size: Math.random() * 3 + 1.5,
        color
      });
    }
  }

  function spawnEnemy() {
    const roll = Math.random();
    let type = 'drone';
    if (wave >= 3 && roll > 0.78) type = 'cruiser';
    else if (wave >= 2 && roll > 0.48) type = 'zig';

    const cfg = {
      drone:   { w: 30, h: 28, hp: 1, speed: 120 + wave * 10, score: 10, color: '#fb7185' },
      zig:     { w: 32, h: 30, hp: 2, speed: 145 + wave * 12, score: 25, color: '#f59e0b' },
      cruiser: { w: 46, h: 40, hp: 4 + Math.floor(wave / 3), speed: 75 + wave * 6, score: 50, color: '#c084fc' }
    }[type];

    enemies.push({
      type,
      x: Math.random() * (W - cfg.w - 24) + cfg.w / 2 + 12,
      y: -cfg.h,
      w: cfg.w,
      h: cfg.h,
      hp: cfg.hp,
      maxHp: cfg.hp,
      speed: cfg.speed,
      score: cfg.score,
      color: cfg.color,
      phase: Math.random() * Math.PI * 2,
      shootTimer: 1.2 + Math.random() * 1.4
    });
  }

  function spawnPowerup(x, y) {
    const types = ['rapid', 'spread', 'heal'];
    const kind = types[Math.floor(Math.random() * types.length)];
    powerups.push({
      x,
      y,
      r: 12,
      vy: 110,
      kind
    });
  }

  function firePlayerBullets() {
    const interval = player.rapidTimer > 0 ? 0.1 : 0.2;
    if (player.fireCooldown > 0) return;
    player.fireCooldown = interval;

    const baseY = player.y - player.h / 2;
    if (player.spreadTimer > 0) {
      bullets.push({ x: player.x, y: baseY, vx: 0, vy: -520 });
      bullets.push({ x: player.x - 10, y: baseY + 4, vx: -95, vy: -500 });
      bullets.push({ x: player.x + 10, y: baseY + 4, vx: 95, vy: -500 });
    } else {
      bullets.push({ x: player.x, y: baseY, vx: 0, vy: -520 });
    }
    Sound.shoot();
  }

  function hitTest(ax, ay, aw, ah, bx, by, bw, bh) {
    return Math.abs(ax - bx) * 2 < aw + bw && Math.abs(ay - by) * 2 < ah + bh;
  }

  function damagePlayer() {
    if (player.invuln > 0) return;
    player.lives -= 1;
    player.invuln = 1.6;
    Sound.damage();
    spawnParticles(player.x, player.y, '#38bdf8', 18);
    updateHud();
    if (player.lives <= 0) {
      gameOver();
    }
  }

  function update(dt) {
    // Update background starfield in all states
    for (const s of stars) {
      s.y += s.speed * dt;
      if (s.y > H) {
        s.y = -2;
        s.x = Math.random() * W;
      }
    }

    if (state !== 'playing') return;

    // Timers
    if (player.invuln > 0) player.invuln -= dt;
    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (player.rapidTimer > 0) player.rapidTimer -= dt;
    if (player.spreadTimer > 0) player.spreadTimer -= dt;

    // Player movement
    let dx = 0;
    let dy = 0;
    if (keys.ArrowLeft || keys.KeyA) dx -= 1;
    if (keys.ArrowRight || keys.KeyD) dx += 1;
    if (keys.ArrowUp || keys.KeyW) dy -= 1;
    if (keys.ArrowDown || keys.KeyS) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * player.speed * dt;
      player.y += (dy / len) * player.speed * dt;
    } else if (pointer.active) {
      const followSpeed = 16;
      player.x += (pointer.x - player.x) * Math.min(1, followSpeed * dt);
      player.y += (pointer.y - player.y) * Math.min(1, followSpeed * dt);
    }

    player.x = Math.max(player.w / 2 + 6, Math.min(W - player.w / 2 - 6, player.x));
    player.y = Math.max(player.h / 2 + 20, Math.min(H - player.h / 2 - 10, player.y));

    if (keys.Space || pointer.active) {
      firePlayerBullets();
    }

    // Wave progression every 180 points
    const targetWave = Math.floor(score / 180) + 1;
    if (targetWave !== wave) {
      wave = targetWave;
      updateHud();
    }

    // Spawn enemies
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      spawnTimer = Math.max(0.28, 1.05 - wave * 0.06);
    }

    // Periodic powerup
    powerupTimer -= dt;
    if (powerupTimer <= 0) {
      spawnPowerup(Math.random() * (W - 60) + 30, -20);
      powerupTimer = 11 + Math.random() * 5;
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > W + 20) bullets.splice(i, 1);
    }

    // Update enemy bullets
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      if (hitTest(eb.x, eb.y, 8, 8, player.x, player.y, player.w * 0.7, player.h * 0.7)) {
        enemyBullets.splice(i, 1);
        damagePlayer();
        continue;
      }
      if (eb.y > H + 20) enemyBullets.splice(i, 1);
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.y += e.speed * dt;
      if (e.type === 'zig') {
        e.phase += dt * 4.2;
        e.x += Math.sin(e.phase) * 130 * dt;
        e.x = Math.max(e.w / 2 + 6, Math.min(W - e.w / 2 - 6, e.x));
      } else if (e.type === 'cruiser') {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 20 && e.y < H - 140) {
          enemyBullets.push({ x: e.x, y: e.y + e.h / 2, vx: 0, vy: 240 + wave * 8 });
          e.shootTimer = 1.6;
        }
      }

      // Check collision with player
      if (hitTest(e.x, e.y, e.w, e.h, player.x, player.y, player.w * 0.75, player.h * 0.75)) {
        enemies.splice(i, 1);
        spawnParticles(e.x, e.y, e.color, 14);
        damagePlayer();
        continue;
      }

      // Check bullets hitting enemy
      let destroyed = false;
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (hitTest(b.x, b.y, 6, 14, e.x, e.y, e.w, e.h)) {
          bullets.splice(j, 1);
          e.hp -= 1;
          if (e.hp <= 0) {
            enemies.splice(i, 1);
            score += e.score;
            updateHud();
            Sound.explode();
            spawnParticles(e.x, e.y, e.color, 16);
            if (Math.random() < 0.14) spawnPowerup(e.x, e.y);
            destroyed = true;
            break;
          } else {
            Sound.hit();
            spawnParticles(b.x, b.y, '#ffffff', 4);
          }
        }
      }
      if (destroyed) continue;

      if (e.y > H + e.h) {
        enemies.splice(i, 1);
      }
    }

    // Update powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.vy * dt;
      if (hitTest(p.x, p.y, p.r * 2, p.r * 2, player.x, player.y, player.w, player.h)) {
        if (p.kind === 'rapid') player.rapidTimer = 7;
        else if (p.kind === 'spread') player.spreadTimer = 7;
        else if (p.kind === 'heal' && player.lives < 4) player.lives += 1;
        Sound.powerup();
        updateHud();
        powerups.splice(i, 1);
        continue;
      }
      if (p.y > H + 30) powerups.splice(i, 1);
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }

  function drawPlayer() {
    if (player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Thruster flame
    const flameH = 8 + Math.random() * 7;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-6, 15);
    ctx.lineTo(0, 15 + flameH);
    ctx.lineTo(6, 15);
    ctx.closePath();
    ctx.fill();

    // Ship body
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(17, 15);
    ctx.lineTo(5, 11);
    ctx.lineTo(0, 16);
    ctx.lineTo(-5, 11);
    ctx.lineTo(-17, 15);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(0, -3, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function draw() {
    ctx.fillStyle = '#040710';
    ctx.fillRect(0, 0, W, H);

    // Stars
    ctx.fillStyle = '#cbd5e1';
    for (const s of stars) {
      ctx.globalAlpha = Math.min(1, s.r / 2 + 0.2);
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    // Powerups
    for (const p of powerups) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.kind === 'rapid' ? '#facc15' : p.kind === 'spread' ? '#a855f7' : '#22c55e';
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#040710';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind === 'rapid' ? 'R' : p.kind === 'spread' ? '3' : '+', 0, 1);
      ctx.restore();
    }

    // Player bullets
    ctx.fillStyle = '#7dd3fc';
    for (const b of bullets) {
      ctx.fillRect(b.x - 2, b.y - 7, 4, 14);
    }

    // Enemy bullets
    ctx.fillStyle = '#f43f5e';
    for (const eb of enemyBullets) {
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      if (e.type === 'cruiser') {
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-e.w / 2, -e.h / 2, e.w, e.h, 8);
        } else {
          ctx.rect(-e.w / 2, -e.h / 2, e.w, e.h);
        }
      } else {
        ctx.moveTo(0, e.h / 2);
        ctx.lineTo(e.w / 2, -e.h / 2);
        ctx.lineTo(0, -e.h / 4);
        ctx.lineTo(-e.w / 2, -e.h / 2);
        ctx.closePath();
      }
      ctx.fill();

      if (e.maxHp > 1) {
        const barW = e.w;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-barW / 2, -e.h / 2 - 7, barW, 4);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(-barW / 2, -e.h / 2 - 7, barW * ratio, 4);
      }
      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    if (state === 'playing' || state === 'paused') {
      drawPlayer();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyP' && (state === 'playing' || state === 'paused')) {
      togglePause();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * W;
    pointer.y = ((clientY - rect.top) / rect.height) * H - 36;
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointer.active = true;
    updatePointer(e.clientX, e.clientY);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointer.active) return;
    updatePointer(e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', () => { pointer.active = false; });
  window.addEventListener('pointercancel', () => { pointer.active = false; });

  ui.btnStart.addEventListener('click', startGame);
  ui.btnRestart.addEventListener('click', startGame);
  ui.btnRestartPause.addEventListener('click', startGame);
  ui.btnPause.addEventListener('click', togglePause);
  ui.btnResume.addEventListener('click', togglePause);
  ui.btnSound.addEventListener('click', () => Sound.toggle());

  lastTime = performance.now();
  requestAnimationFrame(loop);
})();
