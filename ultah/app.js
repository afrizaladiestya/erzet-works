(() => {
  'use strict';

  const THEMES = [
    {
      id: 'emerald',
      name: 'Emerald Gold',
      swatch: 'linear-gradient(135deg, #10b981, #fbbf24)',
      bg1: '#04120d',
      bg2: '#0b2e22',
      accent: '#10b981',
      accent2: '#fbbf24',
      confetti: ['#10b981', '#34d399', '#fbbf24', '#fef08a', '#ffffff']
    },
    {
      id: 'rose',
      name: 'Rose Blush',
      swatch: 'linear-gradient(135deg, #f43f5e, #fda4af)',
      bg1: '#1f0614',
      bg2: '#430c29',
      accent: '#f43f5e',
      accent2: '#fda4af',
      confetti: ['#f43f5e', '#fb7185', '#fda4af', '#fde047', '#ffffff']
    },
    {
      id: 'purple',
      name: 'Royal Purple',
      swatch: 'linear-gradient(135deg, #a855f7, #f472b6)',
      bg1: '#100724',
      bg2: '#24104d',
      accent: '#a855f7',
      accent2: '#f472b6',
      confetti: ['#a855f7', '#c084fc', '#f472b6', '#fde047', '#ffffff']
    },
    {
      id: 'sunset',
      name: 'Sunset Coral',
      swatch: 'linear-gradient(135deg, #f97316, #facc15)',
      bg1: '#1f0c05',
      bg2: '#471c0a',
      accent: '#f97316',
      accent2: '#facc15',
      confetti: ['#f97316', '#fb923c', '#facc15', '#fed7aa', '#ffffff']
    },
    {
      id: 'ocean',
      name: 'Ocean Blue',
      swatch: 'linear-gradient(135deg, #0ea5e9, #38bdf8)',
      bg1: '#041322',
      bg2: '#0a2d4d',
      accent: '#0ea5e9',
      accent2: '#38bdf8',
      confetti: ['#0ea5e9', '#38bdf8', '#7dd3fc', '#fde047', '#ffffff']
    },
    {
      id: 'midnight',
      name: 'Midnight Gold',
      swatch: 'linear-gradient(135deg, #27272a, #eab308)',
      bg1: '#09090b',
      bg2: '#1c1917',
      accent: '#eab308',
      accent2: '#fde047',
      confetti: ['#eab308', '#facc15', '#fde047', '#f5f5f4', '#a8a29e']
    },
    {
      id: 'mint',
      name: 'Pastel Mint',
      swatch: 'linear-gradient(135deg, #2dd4bf, #a7f3d0)',
      bg1: '#062124',
      bg2: '#0f3d42',
      accent: '#2dd4bf',
      accent2: '#a7f3d0',
      confetti: ['#2dd4bf', '#5eead4', '#a7f3d0', '#fef08a', '#ffffff']
    }
  ];

  const DEFAULT_MSG =
    'Semoga panjang umur, sehat selalu, dimudahkan rezekinya, dan penuh kebahagiaan di usia yang baru!';
  const HISTORY_KEY = 'erzet_ultah_history_v1';

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // DOM Elements
  const studioView = document.getElementById('studio-view');
  const shareView = document.getElementById('share-view');
  const inputName = document.getElementById('input-name');
  const inputDate = document.getElementById('input-date');
  const inputMsg = document.getElementById('input-msg');
  const themeGrid = document.getElementById('theme-grid');
  const previewThemeName = document.getElementById('preview-theme-name');
  const previewMount = document.getElementById('preview-card-mount');
  const shareGate = document.getElementById('share-gate');
  const btnOpenGreeting = document.getElementById('btn-open-greeting');
  const shareMount = document.getElementById('share-card-mount');
  const historySection = document.getElementById('history-section');
  const historyList = document.getElementById('history-list');
  const toastEl = document.getElementById('toast');

  const btnCopy = document.getElementById('btn-copy');
  const btnWa = document.getElementById('btn-wa');
  const btnDownload = document.getElementById('btn-download');
  const btnPreview = document.getElementById('btn-preview');
  const btnClearHistory = document.getElementById('btn-clear-history');

  const jumpscareOverlay = document.getElementById('jumpscare-overlay');
  const btnCloseJumpscare = document.getElementById('btn-close-jumpscare');
  const prikitiwAudio = new Audio('assets/prikitiw.mp3');
  prikitiwAudio.preload = 'auto';

  // State
  const state = {
    name: '',
    date: getTodayISO(),
    theme: 'emerald',
    msg: '',
    mode: 'studio' // 'studio' | 'share'
  };

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getThemeObj(id) {
    return THEMES.find((t) => t.id === id) || THEMES[0];
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateID(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return 'Hari Spesial';
    const [y, m, d] = isoDate.split('-').map(Number);
    return `${d} ${MONTHS_ID[m - 1] || ''} ${y}`;
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  function applyTheme(themeId) {
    const theme = getThemeObj(themeId);
    state.theme = theme.id;
    THEMES.forEach((t) => document.body.classList.remove(`theme-${t.id}`));
    document.body.classList.add(`theme-${theme.id}`);
    previewThemeName.textContent = theme.name;

    themeGrid.querySelectorAll('.theme-chip').forEach((chip) => {
      const isActive = chip.dataset.theme === theme.id;
      chip.classList.toggle('active', isActive);
      chip.setAttribute('aria-checked', String(isActive));
    });
  }

  function renderThemePicker() {
    themeGrid.innerHTML = THEMES.map(
      (t) => `
      <button
        type="button"
        class="theme-chip ${t.id === state.theme ? 'active' : ''}"
        data-theme="${t.id}"
        role="radio"
        aria-checked="${t.id === state.theme}"
      >
        <span class="theme-swatch" style="background:${t.swatch}"></span>
        <span>${escapeHtml(t.name)}</span>
      </button>
    `
    ).join('');

    themeGrid.querySelectorAll('.theme-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.theme);
        renderCard();
      });
    });
  }

  function buildCardMarkup() {
    const displayName = state.name.trim() || 'Sahabat Terbaik';
    const displayMsg = state.msg.trim() || DEFAULT_MSG;
    const dateFormatted = formatDateID(state.date);

    return `
      <article class="birthday-card">
        <div class="card-ribbon"></div>

        <p class="card-subtitle">Selamat Ulang Tahun</p>
        <h2 class="card-name">${escapeHtml(displayName)}</h2>

        <div class="card-date-box">
          <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>${escapeHtml(dateFormatted)}</span>
        </div>

        <p class="card-message">${escapeHtml(displayMsg)}</p>

        <div class="prank-zone">
          <button type="button" class="gift-btn">
            <svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5" rx="1"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>
            <span>Buka Kado</span>
          </button>
        </div>
      </article>
    `;
  }

  function renderCard() {
    const html = buildCardMarkup();
    const targetMount = state.mode === 'share' ? shareMount : previewMount;
    targetMount.innerHTML = html;

    const giftBtn = targetMount.querySelector('.gift-btn');
    if (giftBtn) {
      const taunts = [
        'Eits, meleset! 😜',
        'Pelan-pelan dong! 🏃',
        'Hampir kena! 😂',
        'Gak segampang itu! 🤣',
        'Wleee, kabur lagi! 👻',
        'Kurang cepat nih! ⚡',
        'Capek ya ngejarnya? 😅',
        'Dikit lagi lho! 👀',
        'Sabar ya, hampir dapat! 💨',
        'Oke deh, terakhir nih! 🤭'
      ];
      let dodges = 0;

      const dodgeGift = (e) => {
        if (dodges >= taunts.length) return;
        e.preventDefault();
        const zone = giftBtn.parentElement;
        const maxDx = zone ? Math.max(40, Math.floor((zone.clientWidth - giftBtn.offsetWidth) / 2)) : 80;
        const dx = Math.round((Math.random() * 2 - 1) * maxDx);
        const dy = Math.round(Math.random() * 22);
        giftBtn.style.transform = `translate(${dx}px, ${dy}px)`;
        giftBtn.textContent = taunts[dodges];
        dodges += 1;
        playNote(320 + dodges * 55, 0.08);
      };

      giftBtn.addEventListener('mouseenter', dodgeGift);
      giftBtn.addEventListener('touchstart', dodgeGift, { passive: false });
      giftBtn.addEventListener('click', () => {
        if (dodges < taunts.length) {
          dodgeGift({ preventDefault() {} });
          return;
        }
        giftBtn.style.transform = 'translate(0, 0)';
        giftBtn.disabled = true;
        giftBtn.textContent = '🥳 Kado Sudah Dibuka!';
        jumpscareOverlay.classList.remove('hidden');
        burstConfetti(160);
        playJumpscareStinger();
      });
    }
  }

  function buildShareUrl() {
    const name = state.name.trim() || 'Sahabat Terbaik';
    const compactDate = (state.date || getTodayISO()).replace(/-/g, '');
    const token = `${name}~${compactDate}~${state.theme}`;

    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('u', token);
    if (state.msg.trim()) url.searchParams.set('m', state.msg.trim());
    return url.toString();
  }

  function validateRequired() {
    if (!inputName.value.trim()) {
      inputName.focus();
      showToast('⚠️ Masukkan nama yang berulang tahun dulu ya.');
      return false;
    }
    if (!inputDate.value) {
      inputDate.focus();
      showToast('⚠️ Pilih tanggal ulang tahunnya dulu.');
      return false;
    }
    return true;
  }

  // ---------- History (LocalStorage) ----------
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveToHistory() {
    const name = state.name.trim();
    if (!name) return;
    const list = loadHistory().filter(
      (item) => !(item.name.toLowerCase() === name.toLowerCase() && item.date === state.date)
    );
    list.unshift({
      name,
      date: state.date,
      theme: state.theme,
      msg: state.msg.trim()
    });
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
    } catch {
      // Ignore storage quota errors
    }
    renderHistory();
  }

  function renderHistory() {
    const list = loadHistory();
    if (!list.length) {
      historySection.classList.add('hidden');
      return;
    }
    historySection.classList.remove('hidden');
    historyList.innerHTML = list
      .map(
        (item, idx) => `
        <button type="button" class="history-chip" data-idx="${idx}">
          <span>🎂</span>
          <span>${escapeHtml(item.name)}</span>
        </button>
      `
      )
      .join('');

    historyList.querySelectorAll('.history-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = list[Number(btn.dataset.idx)];
        if (!item) return;
        state.name = item.name;
        state.date = item.date;
        state.theme = item.theme || 'emerald';
        state.msg = item.msg || '';
        syncInputsFromState();
        applyTheme(state.theme);
        renderCard();
        showToast(`✅ Memuat data ${item.name}`);
      });
    });
  }

  function syncInputsFromState() {
    inputName.value = state.name;
    inputDate.value = state.date;
    inputMsg.value = state.msg;
  }

  // ---------- Mode Switching ----------
  function revealGreeting() {
    shareGate.classList.add('hidden');
    shareMount.classList.remove('hidden');
    renderCard();
    burstConfetti(140);
    startMusic();
    showToast('🔊 Pastikan volume suara kamu sedang menyala ya!');
  }

  function enterShareMode(isCreatorPreview = false) {
    state.mode = 'share';
    studioView.classList.add('hidden');
    shareView.classList.remove('hidden');
    applyTheme(state.theme);
    document.title = `Selamat Ulang Tahun, ${state.name.trim() || 'Sahabat'}! 🎂`;

    if (isCreatorPreview) {
      window.history.pushState({}, '', buildShareUrl());
    }
    shareMount.classList.add('hidden');
    shareGate.classList.remove('hidden');
  }

  function enterStudioMode() {
    state.mode = 'studio';
    stopMusic();
    shareView.classList.add('hidden');
    studioView.classList.remove('hidden');
    document.title = 'Ucapan Ulang Tahun — Erzet Works';
    const cleanUrl = new URL(window.location.href);
    cleanUrl.search = '';
    window.history.pushState({}, '', cleanUrl.toString());
    syncInputsFromState();
    applyTheme(state.theme);
    renderCard();
  }

  // ---------- Confetti Engine ----------
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let animId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function burstConfetti(count = 90) {
    const palette = getThemeObj(state.theme).confetti;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.42;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 10;
      particles.push({
        x: cx + (Math.random() - 0.5) * 120,
        y: cy + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 6 + Math.random() * 7,
        color: palette[Math.floor(Math.random() * palette.length)],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 12,
        alpha: 1,
        shape: Math.random() > 0.4 ? 'rect' : 'circle'
      });
    }

    if (!animId) {
      animateConfetti();
    }
  }

  function animateConfetti() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.alpha > 0.02 && p.y < window.innerHeight + 40);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24; // gravity
      p.vx *= 0.99;
      p.rotation += p.vRot;
      p.alpha -= 0.0055;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      animId = requestAnimationFrame(animateConfetti);
    } else {
      animId = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  // ---------- Web Audio Birthday Melody ----------
  let audioCtx = null;
  let musicPlaying = false;
  let musicTimer = null;
  let unlockListenerAttached = false;

  const MELODY = [
    [261.63, 0.3], [261.63, 0.2], [293.66, 0.5], [261.63, 0.5], [349.23, 0.5], [329.63, 0.9],
    [261.63, 0.3], [261.63, 0.2], [293.66, 0.5], [261.63, 0.5], [392.00, 0.5], [349.23, 0.9],
    [261.63, 0.3], [261.63, 0.2], [523.25, 0.5], [440.00, 0.5], [349.23, 0.5], [329.63, 0.5], [293.66, 0.8],
    [466.16, 0.3], [466.16, 0.2], [440.00, 0.5], [349.23, 0.5], [392.00, 0.5], [349.23, 1.0]
  ];

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playNote(freq, duration) {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, ctxAudio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.14, ctxAudio.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctxAudio.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start();
    osc.stop(ctxAudio.currentTime + duration + 0.02);
  }

  function playSuccessChime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playNote(f, 0.25), i * 80);
    });
  }

  function playJumpscareStinger() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;
    stopMusic();
    const now = ctxAudio.currentTime;

    // 1. Sub-bass impact slam
    const sub = ctxAudio.createOscillator();
    const subGain = ctxAudio.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.45);
    subGain.gain.setValueAtTime(0.85, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subGain).connect(ctxAudio.destination);
    sub.start(now);
    sub.stop(now + 0.58);

    // 2. White-noise scream burst
    const len = Math.floor(ctxAudio.sampleRate * 0.75);
    const buf = ctxAudio.createBuffer(1, len, ctxAudio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctxAudio.createBufferSource();
    noise.buffer = buf;
    const filter = ctxAudio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + 0.7);
    filter.Q.value = 1.8;
    const noiseGain = ctxAudio.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.75, now + 0.01);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    noise.connect(filter).connect(noiseGain).connect(ctxAudio.destination);
    noise.start(now);

    // 3. Dissonant screech cluster
    [311.13, 466.16, 659.25, 932.33, 1244.51].forEach((freq, idx) => {
      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.92, now + 0.7);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain).connect(ctxAudio.destination);
      osc.start(now);
      osc.stop(now + 0.78);
    });

    setTimeout(() => {
      if (jumpscareOverlay.classList.contains('hidden')) return;
      prikitiwAudio.currentTime = 0;
      prikitiwAudio.play().catch(() => {});
    }, 650);
  }

  function startMusic() {
    if (musicPlaying) return;
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;

    musicPlaying = true;

    let idx = 0;
    function step() {
      if (!musicPlaying) return;
      const [freq, dur] = MELODY[idx];
      playNote(freq, dur * 0.9);
      idx = (idx + 1) % MELODY.length;
      const pause = idx === 0 ? 1100 : dur * 1000;
      musicTimer = setTimeout(step, pause);
    }

    if (ctxAudio.state === 'running') {
      step();
    } else {
      ctxAudio.resume().then(() => {
        if (musicPlaying && !musicTimer) step();
      }).catch(() => {});
    }
  }

  function tryAutoplayMusic() {
    const ctxAudio = ensureAudioCtx();
    if (!ctxAudio) return;

    if (ctxAudio.state === 'running') {
      startMusic();
      return;
    }

    ctxAudio.resume().then(() => {
      if (state.mode === 'share' && ctxAudio.state === 'running') {
        startMusic();
      }
    }).catch(() => {});

    if (!unlockListenerAttached) {
      unlockListenerAttached = true;
      const unlock = () => {
        if (state.mode !== 'share') return;
        const c = ensureAudioCtx();
        if (!c) return;
        c.resume().then(() => {
          if (state.mode === 'share' && !musicPlaying) {
            startMusic();
          }
        }).catch(() => {});
      };
      ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        window.addEventListener(evt, unlock, { once: true, passive: true });
      });
    }
  }

  function stopMusic() {
    musicPlaying = false;
    clearTimeout(musicTimer);
    musicTimer = null;
  }

  // ---------- Download PNG Card Generator ----------
  function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(/\s+/);
    let line = '';
    let currentY = y;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      if (context.measureText(testLine).width > maxWidth && i > 0) {
        context.fillText(line.trim(), x, currentY);
        line = words[i] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    context.fillText(line.trim(), x, currentY);
    return currentY;
  }

  function downloadCardPng() {
    const theme = getThemeObj(state.theme);
    const W = 1080;
    const H = 1350;
    const offscreen = document.createElement('canvas');
    offscreen.width = W;
    offscreen.height = H;
    const c = offscreen.getContext('2d');

    // Background gradient
    const grad = c.createRadialGradient(W / 2, 220, 60, W / 2, H / 2, 950);
    grad.addColorStop(0, theme.bg2);
    grad.addColorStop(1, theme.bg1);
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);

    // Decorative confetti dots
    for (let i = 0; i < 65; i++) {
      c.fillStyle = theme.confetti[i % theme.confetti.length];
      c.globalAlpha = 0.25 + (i % 4) * 0.12;
      const rx = (i * 173) % W;
      const ry = (i * 251) % H;
      c.beginPath();
      c.arc(rx, ry, 4 + (i % 7), 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // Card frame
    const pad = 90;
    const cardW = W - pad * 2;
    const cardH = H - pad * 2;
    c.fillStyle = 'rgba(10, 18, 24, 0.72)';
    c.strokeStyle = theme.accent;
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(pad, pad, cardW, cardH, 48);
    c.fill();
    c.stroke();

    // Top ribbon
    const ribGrad = c.createLinearGradient(pad, pad, pad + cardW, pad);
    ribGrad.addColorStop(0, theme.accent);
    ribGrad.addColorStop(1, theme.accent2);
    c.fillStyle = ribGrad;
    c.beginPath();
    c.roundRect(pad, pad, cardW, 14, [48, 48, 0, 0]);
    c.fill();

    // Text content
    c.textAlign = 'center';
    c.fillStyle = theme.accent2;
    c.font = '700 30px Outfit, sans-serif';
    c.fillText('🎂  SELAMAT ULANG TAHUN  🎂', W / 2, 270);

    // Name
    c.fillStyle = '#ffffff';
    const displayName = state.name.trim() || 'Sahabat Terbaik';
    c.font = 'bold 78px Georgia, serif';
    const nameEndY = wrapText(c, displayName, W / 2, 420, cardW - 120, 92);

    // Date pill
    const dateStr = `📅  ${formatDateID(state.date)}`;
    c.font = '600 32px Outfit, sans-serif';
    const pillW = Math.min(cardW - 140, c.measureText(dateStr).width + 90);
    const pillY = nameEndY + 55;
    c.fillStyle = 'rgba(255,255,255,0.1)';
    c.beginPath();
    c.roundRect(W / 2 - pillW / 2, pillY, pillW, 68, 34);
    c.fill();
    c.fillStyle = theme.accent2;
    c.fillText(dateStr, W / 2, pillY + 45);

    // Message
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.font = '400 34px Outfit, sans-serif';
    const displayMsg = state.msg.trim() || DEFAULT_MSG;
    wrapText(c, displayMsg, W / 2, pillY + 165, cardW - 150, 52);

    const link = document.createElement('a');
    const safeFile = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `ultah-${safeFile || 'kartu'}.png`;
    link.href = offscreen.toDataURL('image/png');
    link.click();
    showToast('📥 Kartu ucapan berhasil diunduh!');
  }

  // ---------- Event Listeners ----------
  inputName.addEventListener('input', () => {
    state.name = inputName.value;
    renderCard();
  });

  inputDate.addEventListener('input', () => {
    state.date = inputDate.value;
    renderCard();
  });

  inputMsg.addEventListener('input', () => {
    state.msg = inputMsg.value;
    renderCard();
  });

  btnCopy.addEventListener('click', async () => {
    if (!validateRequired()) return;
    saveToHistory();
    const shareUrl = buildShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('🔗 Link ucapan disalin! Siap dibagikan.');
    } catch {
      window.prompt('Salin link berikut:', shareUrl);
    }
  });

  btnWa.addEventListener('click', () => {
    if (!validateRequired()) return;
    saveToHistory();
    const shareUrl = buildShareUrl();
    const text = `🎂 Selamat Ulang Tahun, *${state.name.trim()}*! 🎉\nAda kartu ucapan spesial buat kamu di sini:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });

  btnDownload.addEventListener('click', () => {
    if (!validateRequired()) return;
    saveToHistory();
    downloadCardPng();
  });

  btnPreview.addEventListener('click', () => {
    if (!validateRequired()) return;
    saveToHistory();
    enterShareMode(true);
  });

  btnClearHistory.addEventListener('click', () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
    showToast('🗑️ Riwayat dibersihkan.');
  });

  btnOpenGreeting.addEventListener('click', revealGreeting);

  const closeJumpscare = () => {
    jumpscareOverlay.classList.add('hidden');
    prikitiwAudio.pause();
    prikitiwAudio.currentTime = 0;
  };
  btnCloseJumpscare.addEventListener('click', closeJumpscare);
  jumpscareOverlay.addEventListener('click', (e) => {
    if (e.target === jumpscareOverlay) closeJumpscare();
  });

  window.addEventListener('popstate', initFromUrl);

  // ---------- Init ----------
  function initFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const u = params.get('u');
    let n = params.get('n');
    let t = params.get('t');
    let theme = params.get('theme');
    const m = params.get('m');

    if (u) {
      const [uName, uDate, uTheme] = u.split('~');
      if (uName) n = uName;
      if (uDate && /^\d{8}$/.test(uDate)) {
        t = `${uDate.slice(0, 4)}-${uDate.slice(4, 6)}-${uDate.slice(6, 8)}`;
      }
      if (uTheme) theme = uTheme;
    }

    renderThemePicker();

    if (n) {
      state.name = n;
      state.date = t || getTodayISO();
      state.theme = getThemeObj(theme).id;
      state.msg = m || '';
      enterShareMode(false);
    } else {
      state.date = getTodayISO();
      syncInputsFromState();
      applyTheme(state.theme);
      renderCard();
      renderHistory();
    }
  }

  initFromUrl();
})();
