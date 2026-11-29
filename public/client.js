// --- SOUND MANAGER (Web Audio API) ---
const SoundManager = (() => {
  let _enabled = localStorage.getItem('soundEnabled') !== 'false';
  let _hapticsEnabled = localStorage.getItem('hapticsEnabled') !== 'false';
  let _ctx = null;

  function getCtx() {
    if (!_ctx) {
      try { _ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    if (_ctx && _ctx.state === 'suspended') _ctx.resume().catch(() => {});
    return _ctx;
  }

  function play(type) {
    if (!_enabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      switch (type) {
        case 'click':
          osc.type = 'sine'; osc.frequency.value = 800;
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now); osc.stop(now + 0.08);
          break;
        case 'correct':
          osc.type = 'sine'; osc.frequency.value = 523;
          gain.gain.setValueAtTime(0.2, now);
          osc.frequency.setValueAtTime(659, now + 0.1);
          osc.frequency.setValueAtTime(784, now + 0.2);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now); osc.stop(now + 0.35);
          break;
        case 'wrong':
          osc.type = 'square'; osc.frequency.value = 200;
          gain.gain.setValueAtTime(0.15, now);
          osc.frequency.setValueAtTime(150, now + 0.15);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now); osc.stop(now + 0.3);
          break;
        case 'timer':
          osc.type = 'sine'; osc.frequency.value = 1000;
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          osc.start(now); osc.stop(now + 0.05);
          break;
        case 'roundStart':
          osc.type = 'sine'; osc.frequency.value = 440;
          gain.gain.setValueAtTime(0.18, now);
          osc.frequency.setValueAtTime(554, now + 0.1);
          osc.frequency.setValueAtTime(659, now + 0.2);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
          osc.start(now); osc.stop(now + 0.4);
          break;
        case 'gameOver':
          osc.type = 'sine'; osc.frequency.value = 784;
          gain.gain.setValueAtTime(0.2, now);
          osc.frequency.setValueAtTime(659, now + 0.15);
          osc.frequency.setValueAtTime(523, now + 0.3);
          osc.frequency.setValueAtTime(392, now + 0.45);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
          osc.start(now); osc.stop(now + 0.6);
          break;
        case 'win':
          osc.type = 'sine'; osc.frequency.value = 523;
          gain.gain.setValueAtTime(0.2, now);
          osc.frequency.setValueAtTime(659, now + 0.12);
          osc.frequency.setValueAtTime(784, now + 0.24);
          osc.frequency.setValueAtTime(1047, now + 0.36);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
          osc.start(now); osc.stop(now + 0.55);
          break;
        case 'notify':
          osc.type = 'sine'; osc.frequency.value = 600;
          gain.gain.setValueAtTime(0.12, now);
          osc.frequency.setValueAtTime(800, now + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.2);
          break;
        case 'lock':
          osc.type = 'triangle'; osc.frequency.value = 540;
          gain.gain.setValueAtTime(0.16, now);
          osc.frequency.setValueAtTime(720, now + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now); osc.stop(now + 0.14);
          break;
        case 'powerup':
          osc.type = 'sine'; osc.frequency.value = 480;
          gain.gain.setValueAtTime(0.18, now);
          osc.frequency.exponentialRampToValueAtTime(1180, now + 0.24);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now); osc.stop(now + 0.28);
          break;
        case 'streak':
          osc.type = 'triangle'; osc.frequency.value = 587;
          gain.gain.setValueAtTime(0.2, now);
          osc.frequency.setValueAtTime(784, now + 0.09);
          osc.frequency.setValueAtTime(988, now + 0.18);
          osc.frequency.setValueAtTime(1175, now + 0.27);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
          osc.start(now); osc.stop(now + 0.42);
          break;
        case 'nudge':
          osc.type = 'sine'; osc.frequency.value = 880;
          gain.gain.setValueAtTime(0.18, now);
          osc.frequency.setValueAtTime(660, now + 0.08);
          osc.frequency.setValueAtTime(990, now + 0.16);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now); osc.stop(now + 0.3);
          break;
        case 'match':
          osc.type = 'sine'; osc.frequency.value = 523;
          gain.gain.setValueAtTime(0.22, now);
          osc.frequency.setValueAtTime(659, now + 0.08);
          osc.frequency.setValueAtTime(784, now + 0.16);
          osc.frequency.setValueAtTime(1047, now + 0.24);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
          osc.start(now); osc.stop(now + 0.48);
          break;
        default:
          osc.stop(now);
      }
    } catch (e) {}
  }

  function haptic(style) {
    if (!_hapticsEnabled) return;
    try {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics) {
        const H = window.Capacitor.Plugins.Haptics;
        if (style === 'heavy') H.impact({ style: 'heavy' });
        else if (style === 'light') H.impact({ style: 'light' });
        else H.impact({ style: 'medium' });
      } else if (navigator.vibrate) {
        navigator.vibrate(style === 'heavy' ? 50 : style === 'light' ? 10 : 25);
      }
    } catch (e) {}
  }

  return {
    play,
    haptic,
    toggle(enabled) { _enabled = enabled; localStorage.setItem('soundEnabled', enabled); },
    toggleHaptics(enabled) { _hapticsEnabled = enabled; localStorage.setItem('hapticsEnabled', enabled); },
    get enabled() { return _enabled; },
    get hapticsEnabled() { return _hapticsEnabled; },
    init() {
      const sToggle = document.getElementById('sound-toggle');
      const hToggle = document.getElementById('haptics-toggle');
      if (sToggle) sToggle.checked = _enabled;
      if (hToggle) hToggle.checked = _hapticsEnabled;
    }
  };
})();

document.addEventListener('DOMContentLoaded', () => SoundManager.init());

// --- PREMIUM SWAL DEFAULTS ---
const _origSwalFire = Swal.fire.bind(Swal);
Swal.fire = function (opts) {
  if (typeof opts === 'object' && opts !== null) {
    const merged = {
      background: 'linear-gradient(145deg, rgba(20, 18, 50, 0.97), rgba(10, 8, 35, 0.98))',
      color: '#fff',
      backdrop: 'rgba(0,0,0,0.6)',
      customClass: { popup: 'swal-premium', confirmButton: 'swal-premium-btn', timerProgressBar: 'swal-premium-timer' },
      ...opts,
    };
    return _origSwalFire(merged);
  }
  return _origSwalFire(opts);
};

// --- ACCESSIBLE TOP-LAYER TOASTS & SCREEN READER ANNOUNCEMENTS ---
let _toastCounter = 0;
function announceStatus(message) {
  if (!message) return;
  if (typeof document.ariaNotify === 'function') {
    try { document.ariaNotify(message); return; } catch (e) {}
  }
  const ctxEl = document.getElementById('sr-live-context');
  const liveEl = document.getElementById('sr-live-announcer');
  if (liveEl) {
    if (ctxEl) ctxEl.style.display = '';
    liveEl.textContent = '';
    requestAnimationFrame(() => { liveEl.textContent = message; });
  }
}

function isModalDialogOpen() {
  if (document.body.classList.contains('swal2-shown')) return true;
  const htpDlg = document.getElementById('how-to-play-dialog');
  if (htpDlg && htpDlg.open) return true;
  const qr = document.getElementById('qr-scanner-modal');
  if (qr) return true;
  return false;
}

function showAppToast(message, icon = '⚡', durationMs = 2400) {
  if (!message || isModalDialogOpen()) return;
  const region = document.getElementById('toast-region');
  if (!region) return;

  // Limit concurrent stacked toasts to 3
  const existingToasts = region.querySelectorAll('.dd-toast');
  if (existingToasts.length >= 3) {
    dismissToastElement(existingToasts[0], false);
  }

  const toastId = 'dd-toast-' + (++_toastCounter);
  const priorFocus = document.activeElement;
  const toast = document.createElement('div');
  toast.id = toastId;
  toast.className = 'dd-toast';
  toast.setAttribute('popover', 'manual');

  const textSpan = document.createElement('span');
  textSpan.className = 'dd-toast-text';
  textSpan.textContent = (icon ? icon + ' ' : '') + message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'dd-toast-close';
  closeBtn.setAttribute('popovertarget', toastId);
  closeBtn.setAttribute('popovertargetaction', 'hide');
  closeBtn.setAttribute('aria-label', 'Kapat');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const hadFocus = toast.contains(document.activeElement);
    dismissToastElement(toast, hadFocus, priorFocus);
  });

  toast.appendChild(textSpan);
  toast.appendChild(closeBtn);
  region.appendChild(toast);

  try {
    if (typeof toast.showPopover === 'function') {
      toast.showPopover();
    } else {
      toast.classList.add(':popover-open');
    }
  } catch (e) {
    toast.classList.add(':popover-open');
  }

  announceStatus(message);

  let dismissTimer = null;
  const scheduleDismiss = (ms) => {
    clearTimeout(dismissTimer);
    dismissTimer = setTimeout(() => {
      if (toast.contains(document.activeElement)) {
        // Pause dismissal while keyboard focus is inside the toast
        return;
      }
      dismissToastElement(toast, false, priorFocus);
    }, ms);
  };

  toast.addEventListener('focusin', () => clearTimeout(dismissTimer));
  toast.addEventListener('focusout', (ev) => {
    if (!toast.contains(ev.relatedTarget)) {
      scheduleDismiss(1200);
    }
  });

  // Stack vertical offset cleanly for multiple active popovers
  repositionOpenToasts();
  scheduleDismiss(durationMs);
}

function dismissToastElement(toast, restoreFocus, priorFocus) {
  if (!toast || !toast.isConnected) return;
  const region = document.getElementById('toast-region');
  try {
    if (typeof toast.hidePopover === 'function') toast.hidePopover();
  } catch (e) {}
  toast.remove();
  repositionOpenToasts();

  if (restoreFocus && region) {
    const remaining = region.querySelector('.dd-toast .dd-toast-close');
    if (remaining) {
      remaining.focus();
    } else if (priorFocus && typeof priorFocus.focus === 'function') {
      priorFocus.focus();
    }
  }
}

function repositionOpenToasts() {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const openToasts = Array.from(region.querySelectorAll('.dd-toast'));
  openToasts.forEach((el, idx) => {
    const offset = 20 + (openToasts.length - 1 - idx) * 54;
    el.style.bottom = `calc(${offset}px + env(safe-area-inset-bottom))`;
  });
}

function showRoundToast(roundNum) {
  showAppToast(`${roundNum}. ${t('round_transition')}`, '⚡', 2200);
}

// --- SERVER ENVIRONMENT & RESILIENT SOCKET CONNECTION ---
const isNative = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
const isLocalDev = !isNative && (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  /^192\.168\.\d+\.\d+$/.test(window.location.hostname) ||
  /^10\.\d+\.\d+\.\d+$/.test(window.location.hostname)
);
const PRODUCTION_URL = 'https://duoduels.com';
const SERVER_URL = isLocalDev
  ? window.location.origin
  : isNative
    ? PRODUCTION_URL
    : (
        window.location.hostname === 'duoduels.com' ||
        window.location.hostname === 'www.duoduels.com' ||
        window.location.hostname.endsWith('.vercel.app') ||
        window.location.hostname.endsWith('.run.app') ||
        window.location.hostname.endsWith('.onrender.com') ||
        window.location.hostname.endsWith('.up.railway.app')
      )
      ? window.location.origin
      : PRODUCTION_URL;

let socket = null;
let _socketListenersAttached = false;
let _pendingConnectAction = null;
let _wasDisconnectedInRoom = false;
let _serverTimeOffset = 0;
let _pingIntervalId = null;
let _lastActivityEmitAt = 0;

window.socket = null;

function updateServerTimeOffset(serverNow) {
  if (typeof serverNow === 'number' && Number.isFinite(serverNow)) {
    _serverTimeOffset = serverNow - Date.now();
  }
}

function updateNetBadge(rttMs, state) {
  const badge = document.getElementById('live-net-badge');
  if (!badge) return;
  if (!currentRoom) {
    badge.style.display = 'none';
    return;
  }
  badge.style.display = 'inline-flex';
  if (state === 'offline') {
    badge.innerHTML = '<span class="live-net-dot bad"></span><span>Offline</span>';
    return;
  }
  const ms = Math.max(1, Math.round(rttMs || 25));
  const dotCls = ms > 260 ? 'bad' : ms > 130 ? 'warn' : '';
  badge.innerHTML = `<span class="live-net-dot ${dotCls}"></span><span>${ms}ms</span>`;
}

function startHeartbeatLoop() {
  if (_pingIntervalId) clearInterval(_pingIntervalId);
  _pingIntervalId = setInterval(() => {
    if (socket && socket.connected) {
      socket.emit('clientPing', { clientTime: Date.now() });
    }
  }, 10000);
}

function runWhenConnected(actionFn) {
  if (socket && socket.connected) {
    actionFn();
    return;
  }
  _pendingConnectAction = actionFn;
  connectSocket();
  if (!socket) {
    Swal.fire({ title: t('conn_lost'), text: t('conn_reconnecting'), icon: 'warning', timer: 2500, showConfirmButton: false });
  }
}

function connectSocket() {
  const playerId = (typeof getMyPlayerId === 'function' && getMyPlayerId()) ||
    (typeof currentUser !== 'undefined' && currentUser && currentUser.uid) ||
    null;
  if (!playerId) {
    console.warn('connectSocket: playerId yok, bağlanılamıyor');
    return;
  }

  myPlayerId = playerId;

  const authPayload = {
    lang: (typeof currentLang !== 'undefined' && currentLang) || 'tr',
    playerId,
  };

  if (socket) {
    socket.auth = authPayload;
    window.socket = socket;
    _attachDeferredSocketListeners();
    if (!socket.connected) {
      socket.connect();
    }
    return;
  }

  socket = io(SERVER_URL, {
    auth: authPayload,
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 350,
    reconnectionDelayMax: 3000,
    randomizationFactor: 0.25,
    timeout: 12000,
    // WebSocket-first pins the session to a single persistent TCP stream
    // and avoids multi-instance HTTP polling "400 Session ID unknown" errors.
    transports: ['websocket', 'polling'],
  });
  window.socket = socket;

  setupSocketListeners();
  _attachDeferredSocketListeners();
  startHeartbeatLoop();
}

// Instant recovery when returning from background (WhatsApp share, lock screen, network switch)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (!socket) {
    if (typeof currentUser !== 'undefined' && currentUser) connectSocket();
    return;
  }
  if (!socket.connected) {
    connectSocket();
  } else if (currentRoom) {
    socket.emit('clientPing', { clientTime: Date.now() });
    socket.emit('requestRoomSync', { roomId: currentRoom });
  }
});

window.addEventListener('online', () => {
  if (!socket || !socket.connected) {
    connectSocket();
  } else if (currentRoom) {
    socket.emit('requestRoomSync', { roomId: currentRoom });
  }
});

function emitPlayerActivity(state = 'typing', progress) {
  if (!socket || !socket.connected || !currentRoom || passPlayActive) return;
  const now = Date.now();
  if (state === 'typing' && now - _lastActivityEmitAt < 900) return;
  _lastActivityEmitAt = now;
  socket.emit('playerActivity', { roomId: currentRoom, state, progress });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let currentRoom = null;
let isHost = false;
let myPlayerId = null;
let amIPlaying = false;
let timerInterval = null;
let pendingRoomData = null;
let letterAnimationDone = true;
let pendingCategoryData = null;
let currentTargetLetter = null;
let selectedMode = 'cift';
let _listenersAttached = {};

// Bil Bakalım state (hoisted so global onclick & roomStateSync always have access)
let _bbMyPairId = null;
let _bbMyGender = null;
let _bbPairs = [];
let _bbAnswered = false;
let _bbTimerInterval = null;
let _bbHeadToHead = false;
let _duelTimerInterval = null;
let _myLobbyReady = false;

// --- EKRANLAR ---
const screens = {
  profileSetup: document.getElementById('profile-setup-screen'),
  lobby: document.getElementById('lobby-screen'),
  settings: document.getElementById('settings-screen'),
  passplaySetup: document.getElementById('passplay-setup-screen'),
  waiting: document.getElementById('waiting-screen'),
  game: document.getElementById('game-screen'),
  gameSelect: document.getElementById('game-select-screen'),
  gameSettings: document.getElementById('game-settings-screen'),
  isimSehir: document.getElementById('isimSehir-screen'),
  pictionary: document.getElementById('pictionary-screen'),
  tabu: document.getElementById('tabu-screen'),
  imposter: document.getElementById('imposter-screen'),
  sayiTahmin: document.getElementById('sayiTahmin-screen'),
  bilBakalim: document.getElementById('bilBakalim-screen'),
  emojiTahmin: document.getElementById('emojiTahmin-screen'),
  duello: document.getElementById('duello-screen'),
  ikilem: document.getElementById('ikilem-screen'),
};

function _routeScreenFocus(screenEl) {
  if (!screenEl) return;
  const active = document.activeElement;
  if (active && screenEl.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'BUTTON' || active.tagName === 'SELECT')) {
    return;
  }
  const heading = screenEl.querySelector('h1, h2, .turn-info, .duel-question-text, .ikilem-question-text') || screenEl;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  try { heading.focus({ preventScroll: true }); } catch (e) {}
}

function syncTopbarHud(activeScreenName) {
  const name = activeScreenName || Object.keys(screens).find((k) => screens[k] && screens[k].classList.contains('active')) || 'lobby';
  const gameScreens = ['game', 'isimSehir', 'pictionary', 'tabu', 'imposter', 'sayiTahmin', 'bilBakalim', 'emojiTahmin', 'duello', 'ikilem'];
  const inGame = gameScreens.includes(name);
  const inRoom = !!currentRoom && (name === 'waiting' || inGame);

  const leaveBtn = document.getElementById('hud-leave-btn');
  if (leaveBtn) leaveBtn.classList.toggle('hidden', !inRoom);

  const roomPill = document.getElementById('hud-room-pill');
  const roomCodeText = document.getElementById('hud-room-code-text');
  if (roomPill) {
    roomPill.classList.toggle('hidden', !inRoom || passPlayActive);
    if (roomCodeText && currentRoom && roomCodeText.dataset.copying !== '1') {
      roomCodeText.textContent = currentRoom;
    }
  }

  const scoreBtn = document.getElementById('hud-score-btn');
  const inlineScoreGames = ['sayiTahmin', 'bilBakalim'];
  const showScoreTrigger = inGame && !inlineScoreGames.includes(window._currentGameType);
  if (scoreBtn) {
    scoreBtn.classList.toggle('hidden', !showScoreTrigger);
  }

  if (!inGame) {
    const sbPanel = document.getElementById('scoreboard-panel');
    if (sbPanel) sbPanel.classList.remove('drawer-open');
    const summaryEl = document.getElementById('hud-score-summary');
    if (summaryEl) summaryEl.textContent = t('scores');
  }
}

function toggleScoreDrawer(forceState) {
  const panel = document.getElementById('scoreboard-panel');
  if (!panel) return;
  const next = typeof forceState === 'boolean' ? forceState : !panel.classList.contains('drawer-open');
  panel.classList.toggle('drawer-open', next);
  if (next) panel.style.display = 'block';
  SoundManager.play('click');
}

async function confirmExitActiveRoom() {
  if (!currentRoom) {
    showScreen('lobby');
    return;
  }
  if (document.body.classList.contains('game-active')) {
    const res = await Swal.fire({
      title: t('leave_game_title'),
      text: t('leave_game_text'),
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: t('leave_game_confirm'),
      cancelButtonText: t('cancel'),
    });
    if (!res.isConfirmed) return;
  }
  goToMainMenu();
}

function handleBrandClick(ev) {
  if (ev && ev.target && ev.target.closest && ev.target.closest('#interactive-heart')) return;
  if (!currentRoom) {
    const subScreens = ['gameSelect', 'gameSettings', 'passplaySetup', 'settings'];
    const activeKey = Object.keys(screens).find((k) => screens[k] && screens[k].classList.contains('active'));
    if (activeKey && subScreens.includes(activeKey)) {
      SoundManager.play('click');
      showScreen('lobby');
    }
  }
}

function copyHudRoomCode() {
  if (!currentRoom) return;
  const textEl = document.getElementById('hud-room-code-text');
  navigator.clipboard.writeText(currentRoom).then(() => {
    SoundManager.play('click');
    SoundManager.haptic('light');
    showAppToast(t('conn_copied'), '📋', 1600);
    if (textEl) {
      textEl.dataset.copying = '1';
      textEl.textContent = '✓ ' + currentRoom;
      setTimeout(() => {
        delete textEl.dataset.copying;
        if (currentRoom) textEl.textContent = currentRoom;
      }, 1300);
    }
  }).catch(() => {});
}

function showScreen(name) {
  const targetEl = screens[name];
  const alreadyActive = targetEl && targetEl.classList.contains('active');

  const applyDomUpdate = () => {
    Object.values(screens).forEach((s) => { if (s) s.classList.remove('active'); });
    if (targetEl) targetEl.classList.add('active');
    const gameScreens = ['game', 'isimSehir', 'pictionary', 'tabu', 'imposter', 'sayiTahmin', 'bilBakalim', 'emojiTahmin', 'duello', 'ikilem'];
    if (gameScreens.includes(name)) {
      document.body.classList.add('game-active');
    } else {
      document.body.classList.remove('game-active');
    }
    const authNav = document.getElementById('auth-navbar');
    const mainHeader = document.getElementById('main-header');
    const headerScreens = ['lobby', 'gameSelect', 'gameSettings', 'game', 'isimSehir', 'pictionary', 'tabu', 'imposter', 'sayiTahmin', 'bilBakalim', 'emojiTahmin', 'duello', 'ikilem', 'waiting', 'passplaySetup'];
    if (authNav) authNav.style.display = (name === 'profileSetup') ? 'flex' : 'none';
    if (mainHeader) mainHeader.style.display = headerScreens.includes(name) ? '' : 'none';
    const animTitle = document.getElementById('auth-title-animated');
    if (animTitle) {
      if (name === 'auth') {
        animTitle.style.removeProperty('display');
        animTitle.style.removeProperty('visibility');
      } else {
        animTitle.style.setProperty('display', 'none', 'important');
        animTitle.style.setProperty('visibility', 'hidden', 'important');
      }
    }
    syncTopbarHud(name);
    if (name === 'lobby' && typeof syncLobbyProfileUI === 'function') {
      syncLobbyProfileUI();
    }
    updateReactionButton();
    updateNetBadge(null, socket && socket.connected ? 'online' : 'offline');
  };

  applyDomUpdate();
  if (!alreadyActive) {
    _routeScreenFocus(targetEl);
  }
}

// --- TEMA DEĞİŞTİRME ---
function applyGenderTheme(gender) {
  document.body.classList.remove('theme-male', 'theme-female');
  if (gender === 'male') {
    document.body.classList.add('theme-male');
  } else if (gender === 'female') {
    document.body.classList.add('theme-female');
  }
  const usernameInput = document.getElementById('setup-username');
  if (usernameInput) {
    usernameInput.classList.remove('gender-border-male', 'gender-border-female');
    if (gender === 'male') usernameInput.classList.add('gender-border-male');
    else if (gender === 'female') usernameInput.classList.add('gender-border-female');
  }
  updateSvgColors(gender);
  if (typeof window.updateBgTheme === 'function') window.updateBgTheme(gender);
}

function updateSvgColors(gender) {
  const svg = document.getElementById('bg-svg');
  if (!svg) return;
  let c1, c2, c3;
  if (gender === 'male') {
    c1 = '#4A90D9'; c2 = '#3ABFBF'; c3 = '#5CB88A';
  } else if (gender === 'female') {
    c1 = '#e84393'; c2 = '#a855f7'; c3 = '#f78fb3';
  } else {
    c1 = '#95a5a6'; c2 = '#7f8c8d'; c3 = '#b2bec3';
  }
  const shapes = svg.querySelectorAll('circle, rect, polygon, path');
  shapes.forEach((s, i) => {
    const colors = [c1, c2, c3];
    s.setAttribute('stroke', colors[i % 3]);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateSvgColors(null);

  if (isNative) {
    document.addEventListener('focusin', function () {
      setTimeout(function () {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }, 80);
    });
    document.addEventListener('focusout', function () {
      setTimeout(function () {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }, 80);
    });
  }

  const genderRadios = document.querySelectorAll('input[name="setup-gender"]');
  genderRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
      applyGenderTheme(e.target.value);
    });
  });

  // Room code Enter key support
  const codeInp = document.getElementById('roomCodeInput');
  if (codeInp) {
    codeInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') joinRoom();
    });
  }

  const rcInp = document.getElementById('roundCountInput');
  if (rcInp) {
    rcInp.addEventListener('input', () => syncRoundPresetPills(rcInp.value));
  }

  // Interactive Header Heart Burst Easter Egg
  const heartEl = document.getElementById('interactive-heart');
  if (heartEl) {
    heartEl.style.cursor = 'pointer';
    const triggerHeartBurst = (ev) => {
      if (ev) ev.stopPropagation();
      SoundManager.play('match');
      SoundManager.haptic('light');
      heartEl.classList.remove('heart-pop');
      void heartEl.offsetWidth;
      heartEl.classList.add('heart-pop');
      const burstSet = ['💖', '✨', '💘', '⚡', '🫶'];
      for (let i = 0; i < 4; i++) {
        setTimeout(() => showReactionBubble(burstSet[i % burstSet.length], ''), i * 90);
      }
      if (socket && currentRoom) {
        socket.emit('sendReaction', { roomId: currentRoom, emoji: '❤️' });
      }
    };
    heartEl.addEventListener('click', triggerHeartBurst);
    heartEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        triggerHeartBurst(ev);
      }
    });
  }
});

// --- PASS & PLAY ---
let passPlayActive = false;
let passPlayP1Name = '';
let passPlayP2Name = '';
let passPlayP2Id = null;
let _ppCurrentPlayer = 'p1';
let _ppSecretDoneP1 = false;

function resetPassPlayState() {
  passPlayActive = false;
  passPlayP1Name = '';
  passPlayP2Name = '';
  passPlayP2Id = null;
  _ppCurrentPlayer = 'p1';
  _ppSecretDoneP1 = false;
  const lockEl = document.getElementById('passplay-lock');
  if (lockEl) lockEl.style.display = 'none';
}

function goToPassPlay() {
  if (currentRoom) leaveCurrentRoom();
  currentRoom = null;
  sessionStorage.removeItem('duoduels_room');
  if (typeof userProfile !== 'undefined' && userProfile) {
    const p1Inp = document.getElementById('pp-p1-name');
    if (p1Inp && !p1Inp.value) p1Inp.value = userProfile.username || '';
    if (userProfile.gender) {
      const gRadio = document.querySelector(`input[name="pp-p1-gender"][value="${userProfile.gender}"]`);
      if (gRadio) gRadio.checked = true;
    }
  }
  showScreen('passplaySetup');
}

function goToPrivateRoom() {
  const proceed = () => {
    if (currentRoom) leaveCurrentRoom();
    currentRoom = null;
    sessionStorage.removeItem('duoduels_room');
    resetPassPlayState();
    pendingRoomData = {
      username: userProfile.username,
      gender: userProfile.gender,
      isUpdatingExistingRoom: false,
    };
    showScreen('gameSelect');
    selectMode('duo');
  };
  if (typeof requireProfile === 'function' && !userProfile) {
    requireProfile(proceed);
    return;
  }
  proceed();
}

function selectPassPlayGame(gameType) {
  const p1Name = (document.getElementById('pp-p1-name').value || '').trim();
  const p2Name = (document.getElementById('pp-p2-name').value || '').trim();
  if (!p1Name || !p2Name) {
    Swal.fire({ title: t('warning'), text: 'Her iki oyuncu için isim gir.', icon: 'warning' });
    return;
  }
  if (p1Name.length > 12 || p2Name.length > 12) {
    Swal.fire({ title: t('warning'), text: t('warn_name_long'), icon: 'warning' });
    return;
  }
  if (p1Name.toLowerCase() === p2Name.toLowerCase()) {
    Swal.fire({ title: t('warning'), text: 'İki oyuncuya farklı isim gir!', icon: 'warning' });
    return;
  }
  const fallbackGender = (typeof userProfile !== 'undefined' && userProfile && userProfile.gender) || 'male';
  const p1Gender = document.querySelector('input[name="pp-p1-gender"]:checked')?.value || fallbackGender;
  const p2Gender = document.querySelector('input[name="pp-p2-gender"]:checked')?.value || 'female';
  const rounds = Math.min(20, Math.max(1, parseInt(document.getElementById('pp-round-count').value, 10) || 5));

  passPlayP1Name = p1Name;
  passPlayP2Name = p2Name;
  passPlayActive = true;
  _ppCurrentPlayer = 'p1';
  _ppSecretDoneP1 = false;

  const _myIdForPP = typeof getMyPlayerId === 'function' ? getMyPlayerId() : (socket && socket.userId ? socket.userId : '');
  passPlayP2Id = 'passplay_' + _myIdForPP;

  const defaultTimes = { tabu: 60, emojiTahmin: 25, duello: 18, ikilem: 20 };
  const data = {
    username: p1Name,
    gender: p1Gender,
    gameType: gameType,
    gameMode: 'duo',
    coupleCount: 1,
    roundCount: rounds,
    roundTime: defaultTimes[gameType] || 30,
    passPlay: true,
    p2Username: p2Name,
    p2Gender: p2Gender,
  };

  runWhenConnected(() => {
    socket.emit('createRoom', data);
  });
}

function passPlaySwitch(nextPlayerName, onUnlock) {
  const titleEl = document.getElementById('pp-lock-title');
  const lockEl = document.getElementById('passplay-lock');
  if (titleEl) titleEl.textContent = t('pp_give_phone').replace('{name}', nextPlayerName);
  if (lockEl) lockEl.style.display = 'flex';
  window._ppUnlockCallback = onUnlock;
}

function passPlayUnlock() {
  const lockEl = document.getElementById('passplay-lock');
  if (lockEl) lockEl.style.display = 'none';
  if (window._ppUnlockCallback) {
    const cb = window._ppUnlockCallback;
    window._ppUnlockCallback = null;
    cb();
  }
}

// --- QR SCANNER ---
function openQrScanner() {
  if (typeof Html5Qrcode === 'undefined') {
    Swal.fire({ title: t('qr_scanner_failed'), text: t('qr_scanner_failed_text'), icon: 'error' });
    return;
  }
  const modal = document.createElement('div');
  modal.id = 'qr-scanner-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;';
  modal.innerHTML = '<div id="qr-reader" style="width:280px;border-radius:12px;overflow:hidden"></div><button style="background:rgba(255,255,255,0.1);color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:10px;padding:10px 28px;font-size:1rem;cursor:pointer" onclick="closeQrScanner()">' + t('qr_cancel') + '</button>';
  document.body.appendChild(modal);

  const html5Qrcode = new Html5Qrcode('qr-reader');
  window._html5QrcodeInstance = html5Qrcode;

  html5Qrcode.start(
    { facingMode: 'environment' },
    { fps: 10, qrbox: { width: 220, height: 220 } },
    (decodedText) => {
      html5Qrcode.stop().catch(() => {});
      closeQrScanner();
      try {
        const url = new URL(decodedText);
        const joinCode = url.searchParams.get('join');
        document.getElementById('roomCodeInput').value = (joinCode || decodedText).toUpperCase().trim().substring(0, 6);
        joinRoom();
      } catch (e) {
        document.getElementById('roomCodeInput').value = decodedText.toUpperCase().trim().substring(0, 6);
        joinRoom();
      }
    },
    () => {}
  ).catch((err) => {
    closeQrScanner();
    Swal.fire({ title: t('qr_camera_failed'), text: String(err), icon: 'error' });
  });
}

function closeQrScanner() {
  if (window._html5QrcodeInstance) {
    window._html5QrcodeInstance.stop().catch(() => {});
    window._html5QrcodeInstance = null;
  }
  const modal = document.getElementById('qr-scanner-modal');
  if (modal) modal.remove();
}

// --- ODA & OYUN KURULUMU ---
function createRoom() {
  if (!userProfile) return;
  if (currentRoom) leaveCurrentRoom();
  currentRoom = null;
  sessionStorage.removeItem('duoduels_room');
  resetPassPlayState();
  pendingRoomData = {
    username: userProfile.username,
    gender: userProfile.gender,
    isUpdatingExistingRoom: false,
  };
  showScreen('gameSelect');
  selectMode('cift');
}

const _modeIndex = { cift: 0, duo: 1, tek: 2, team: 3 };

function selectMode(mode) {
  selectedMode = mode;
  ['cift', 'duo', 'tek', 'team'].forEach((m) => {
    document.getElementById('mode-btn-' + m)?.classList.toggle('active', m === mode);
    document.getElementById('panel-' + m)?.classList.toggle('panel-active', m === mode);
  });
}

function syncRoundPresetPills(val) {
  const num = Number(val);
  const presets = [3, 5, 7, 10];
  const wrap = document.getElementById('roundCountPresets');
  if (!wrap) return;
  const pills = wrap.querySelectorAll('.preset-pill');
  pills.forEach((btn, idx) => {
    btn.classList.toggle('active', presets[idx] === num);
  });
}

function stepRoundCount(delta) {
  const inp = document.getElementById('roundCountInput');
  if (!inp) return;
  const cur = parseInt(inp.value, 10) || 5;
  const next = Math.min(20, Math.max(1, cur + delta));
  inp.value = next;
  syncRoundPresetPills(next);
  SoundManager.play('click');
  SoundManager.haptic('light');
}

function setRoundCountPreset(val) {
  const inp = document.getElementById('roundCountInput');
  if (!inp) return;
  const next = Math.min(20, Math.max(1, parseInt(val, 10) || 5));
  inp.value = next;
  syncRoundPresetPills(next);
  SoundManager.play('click');
  SoundManager.haptic('light');
}

function selectGame(type) {
  if (!pendingRoomData) {
    pendingRoomData = {
      username: (typeof userProfile !== 'undefined' && userProfile && userProfile.username) || 'Oyuncu',
      gender: (typeof userProfile !== 'undefined' && userProfile && userProfile.gender) || 'male',
    };
  }

  const tekAllowed = ['pictionary', 'imposter', 'bilBakalim', 'emojiTahmin', 'duello', 'ikilem'];
  if (selectedMode === 'tek' && !tekAllowed.includes(type)) {
    Swal.fire({ title: t('warning'), text: t('err_tek_pictionary'), icon: 'warning' });
    return;
  }

  const teamAllowed = ['tabu', 'emojiTahmin', 'duello'];
  if (selectedMode === 'team' && !teamAllowed.includes(type)) {
    Swal.fire({ title: t('warning'), text: t('err_tek_pictionary'), icon: 'warning' });
    return;
  }

  if (selectedMode === 'team') {
    const teamVal = document.getElementById('teamCountSelect').value;
    pendingRoomData.maxPlayers = teamVal || 4;
    pendingRoomData.coupleCount = null;
  } else if (selectedMode === 'cift') {
    const ciftVal = document.getElementById('ciftCountSelect').value;
    if (!ciftVal) {
      Swal.fire({
        html: `<div style="font-size:3.5rem;margin-bottom:10px">👆</div>
               <div style="font-size:1.3rem;font-weight:700;color:#fff;margin-bottom:6px">${t('pp_wait')}</div>
               <div style="font-size:0.95rem;color:rgba(255,255,255,0.7)">${t('pp_select_couples')}</div>`,
        confirmButtonText: t('pp_got_it'),
        timer: 3000,
        timerProgressBar: true,
      });
      return;
    }
    pendingRoomData.coupleCount = ciftVal;
  } else if (selectedMode === 'duo') {
    pendingRoomData.coupleCount = 1;
  } else {
    const tekVal = document.getElementById('tekCountSelect').value;
    if (!tekVal) {
      Swal.fire({
        html: `<div style="font-size:3.5rem;margin-bottom:10px">👆</div>
               <div style="font-size:1.3rem;font-weight:700;color:#fff;margin-bottom:6px">${t('pp_wait')}</div>
               <div style="font-size:0.95rem;color:rgba(255,255,255,0.7)">${t('pp_select_players')}</div>`,
        confirmButtonText: t('pp_got_it'),
        timer: 3000,
        timerProgressBar: true,
      });
      return;
    }
    pendingRoomData.maxPlayers = tekVal;
  }

  const tekCount2 = document.getElementById('tekCount2');
  if (tekCount2 && selectedMode === 'tek') {
    if (type === 'imposter') {
      tekCount2.disabled = true;
      tekCount2.style.display = 'none';
      const sel = document.getElementById('tekCountSelect');
      if (sel && sel.value === '2') {
        sel.value = '3';
        pendingRoomData.maxPlayers = '3';
      }
    } else {
      tekCount2.disabled = false;
      tekCount2.style.display = '';
    }
  }

  pendingRoomData.gameType = type;
  pendingRoomData.gameMode = selectedMode;

  const names = {
    telepati: t('game_telepati'),
    isimSehir: t('game_isim_sehir'),
    pictionary: t('game_pictionary'),
    tabu: t('game_tabu'),
    imposter: t('game_imposter'),
    sayiTahmin: t('game_sayi_tahmin'),
    bilBakalim: t('game_bil_bakalim'),
    emojiTahmin: t('game_emoji_tahmin'),
    duello: t('game_duello'),
    ikilem: t('game_ikilem'),
  };
  document.getElementById('settings-game-title').innerText = (names[type] || type) + t('game_settings');

  const timeInput = document.getElementById('roundTimeInput');
  const timeLabel = timeInput.parentElement;
  document.getElementById('digitCountRow').style.display = 'none';
  document.getElementById('targetScoreRow').style.display = 'none';
  const roundCountInput = document.getElementById('roundCountInput');
  const roundCountRow = roundCountInput.closest('.half-input');
  if (roundCountRow) roundCountRow.style.display = '';
  roundCountInput.value = 5;

  if (type === 'pictionary') {
    timeLabel.style.display = 'none';
    timeInput.value = 45;
  } else if (type === 'tabu') {
    timeLabel.style.display = '';
    timeInput.value = 60;
  } else if (type === 'imposter') {
    timeLabel.style.display = '';
    timeInput.value = 60;
  } else if (type === 'isimSehir') {
    timeLabel.style.display = '';
    timeInput.value = 20;
  } else if (type === 'sayiTahmin') {
    timeLabel.style.display = '';
    timeInput.value = 45;
    document.getElementById('digitCountRow').style.display = '';
  } else if (type === 'bilBakalim') {
    if (roundCountRow) roundCountRow.style.display = 'none';
    timeLabel.style.display = '';
    timeInput.value = 20;
    document.getElementById('targetScoreRow').style.display = '';
  } else if (type === 'emojiTahmin') {
    timeLabel.style.display = '';
    timeInput.value = 25;
    roundCountInput.value = 6;
  } else if (type === 'duello') {
    timeLabel.style.display = '';
    timeInput.value = 15;
    roundCountInput.value = 7;
  } else if (type === 'ikilem') {
    timeLabel.style.display = '';
    timeInput.value = 20;
    roundCountInput.value = 7;
  } else {
    timeLabel.style.display = '';
    timeInput.value = 10;
  }

  syncRoundPresetPills(roundCountInput.value);
  showScreen('gameSettings');
}

function goBackToGameSelect() {
  _resetCreateRoomButtonState();
  showScreen('gameSelect');
}

let _roomCreateRetryTimer = null;
let _roomCreateResetTimer = null;
let _roomCreateInFlight = false;

function _resetCreateRoomButtonState() {
  _roomCreateInFlight = false;
  if (_roomCreateRetryTimer) {
    clearTimeout(_roomCreateRetryTimer);
    _roomCreateRetryTimer = null;
  }
  if (_roomCreateResetTimer) {
    clearTimeout(_roomCreateResetTimer);
    _roomCreateResetTimer = null;
  }
  const btn = document.getElementById('btn-confirm-create-room');
  if (btn) {
    btn.disabled = false;
    btn.textContent = t('btn_create_room');
  }
}

function confirmGameSettings() {
  if (_roomCreateInFlight) return;
  if (!pendingRoomData) {
    pendingRoomData = {
      username: (typeof userProfile !== 'undefined' && userProfile && userProfile.username) || 'Oyuncu',
      gender: (typeof userProfile !== 'undefined' && userProfile && userProfile.gender) || 'male',
      gameMode: selectedMode || 'duo',
      gameType: 'telepati',
      coupleCount: selectedMode === 'duo' ? 1 : 2,
      isUpdatingExistingRoom: false,
    };
  }

  const payloadSnapshot = {
    ...pendingRoomData,
    roundCount: document.getElementById('roundCountInput').value,
    roundTime: document.getElementById('roundTimeInput').value,
    digitCount: document.getElementById('digitCountInput').value,
    targetScore: document.getElementById('targetScoreInput').value,
  };

  const btn = document.getElementById('btn-confirm-create-room');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('creating_room_wait');
  }
  _roomCreateInFlight = true;

  const isUpdating = !!(payloadSnapshot.isUpdatingExistingRoom && currentRoom);

  const sendRoomRequest = () => {
    if (!_roomCreateInFlight) return;
    if (isUpdating && currentRoom) {
      socket.emit('updateRoom', {
        roomId: currentRoom,
        gameType: payloadSnapshot.gameType,
        gameMode: payloadSnapshot.gameMode,
        roundCount: payloadSnapshot.roundCount,
        roundTime: payloadSnapshot.roundTime,
        digitCount: payloadSnapshot.digitCount,
        targetScore: payloadSnapshot.targetScore,
      });
    } else {
      socket.emit('createRoom', payloadSnapshot, (ack) => {
        if (ack && ack.ok && ack.roomId && !currentRoom) {
          // Fallback in case roomCreated event raced or arrived via ack first
          currentRoom = ack.roomId;
          sessionStorage.setItem('duoduels_room', ack.roomId);
          _resetCreateRoomButtonState();
          pendingRoomData = null;
          showScreen('waiting');
          const codeEl = document.getElementById('displayRoomCode');
          if (codeEl) codeEl.innerText = ack.roomId;
        }
      });
    }
  };

  runWhenConnected(sendRoomRequest);

  // Automatic retry after 3.2s if socket had to reconnect mid-flight
  _roomCreateRetryTimer = setTimeout(() => {
    if (!_roomCreateInFlight || currentRoom) return;
    runWhenConnected(sendRoomRequest);
  }, 3200);

  // Safety unlock after 8.5s so the button never stays disabled forever
  _roomCreateResetTimer = setTimeout(() => {
    if (!_roomCreateInFlight) return;
    _resetCreateRoomButtonState();
    Swal.fire({ title: t('conn_lost'), text: t('conn_reconnecting'), icon: 'warning', timer: 2500, showConfirmButton: false });
  }, 8500);
}

function joinRoom() {
  const code = document.getElementById('roomCodeInput').value.trim();
  if (!code) {
    Swal.fire({ title: t('warning'), text: t('warn_room_code'), icon: 'warning' });
    return;
  }
  const cleanCode = code.toUpperCase();
  const doJoin = () => {
    const joinBtn = document.getElementById('btn-join');
    if (joinBtn) joinBtn.disabled = true;
    let settled = false;
    const finishJoinBtn = () => {
      if (settled) return;
      settled = true;
      if (joinBtn) joinBtn.disabled = false;
    };
    const emitJoin = () => {
      if (settled && currentRoom === cleanCode) return;
      socket.emit('joinRoom', {
        roomId: cleanCode,
        username: userProfile.username,
        gender: userProfile.gender,
      }, (ack) => {
        finishJoinBtn();
        if (ack && ack.ok && ack.roomId && currentRoom !== ack.roomId) {
          currentRoom = ack.roomId;
          sessionStorage.setItem('duoduels_room', ack.roomId);
          showScreen('waiting');
          const disp = document.getElementById('displayRoomCode');
          if (disp) disp.innerText = ack.roomId;
        }
      });
    };
    runWhenConnected(emitJoin);
    setTimeout(() => {
      if (!settled && currentRoom !== cleanCode) runWhenConnected(emitJoin);
    }, 3200);
    setTimeout(finishJoinBtn, 7500);
  };
  if (typeof requireProfile === 'function' && !userProfile) {
    requireProfile(doJoin);
    return;
  }
  doJoin();
}

function copyRoomCode() {
  const el = document.getElementById('displayRoomCode');
  if (!el) return;
  const code = el.innerText;
  if (!code || code === t('conn_copied')) return;
  navigator.clipboard.writeText(code).then(() => {
    el.classList.add('code-copied');
    el.innerText = t('conn_copied');
    SoundManager.play('click');
    setTimeout(() => {
      el.innerText = code;
      el.classList.remove('code-copied');
    }, 1200);
  }).catch(() => {});
}

async function shareWhatsApp() {
  const code = document.getElementById('displayRoomCode')?.innerText || currentRoom || '';
  const url = 'https://www.duoduels.com/?join=' + encodeURIComponent(code);
  const message = t('share_msg').replace('{code}', code).replace('{url}', url);

  if (window.Capacitor && window.Capacitor.isNativePlatform()) {
    try {
      const { Share } = window.Capacitor.Plugins;
      await Share.share({
        title: 'DuoDuels',
        text: message,
        dialogTitle: t('share_title'),
      });
      return;
    } catch (e) {}
  }

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, '_blank');
}

async function leaveCurrentRoom() {
  if (!currentRoom || !socket || !socket.connected) return false;
  const roomToLeave = currentRoom;
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (didLeave) => {
      if (settled) return;
      settled = true;
      resolve(didLeave);
    };
    socket.emit('leaveRoom', roomToLeave, () => finish(true));
    setTimeout(() => finish(false), 500);
  });
}

function goToMainMenu() {
  clearInterval(timerInterval);
  if (_bbTimerInterval) { clearInterval(_bbTimerInterval); _bbTimerInterval = null; }
  if (_duelTimerInterval) { clearInterval(_duelTimerInterval); _duelTimerInterval = null; }
  leaveCurrentRoom();
  currentRoom = null;
  sessionStorage.removeItem('duoduels_room');
  pendingRoomData = null;
  amIPlaying = false;
  document.getElementById('scoreboard-panel').style.display = 'none';
  resetPassPlayState();
  hideConnectionStatus();
  showScreen('lobby');
}

function joinTeamSlot(idx, slot) {
  if (socket && currentRoom) {
    socket.emit('selectTeam', { roomId: currentRoom, teamIndex: idx, slot });
  }
}

function joinTeamGroup(groupIndex) {
  if (socket && currentRoom) {
    socket.emit('joinTeamGroup', { roomId: currentRoom, groupIndex });
  }
}

function startGame() {
  if (socket && currentRoom) {
    socket.emit('startGame', currentRoom);
  }
}

// --- DRIFT-FREE SERVER-SYNCHRONIZED COUNTDOWN TIMER ---
function startTimer(sec, timerElId, phaseEndsAt, serverNow) {
  const elId = timerElId || 'timer-countdown';
  const el = document.getElementById(elId);
  if (timerInterval) clearInterval(timerInterval);
  if (!el) return;

  if (serverNow) updateServerTimeOffset(serverNow);

  const fallbackMs = (Number(sec) || window._roundTime || 10) * 1000;
  const targetServerEnd = (typeof phaseEndsAt === 'number' && phaseEndsAt > 0)
    ? phaseEndsAt
    : (Date.now() + _serverTimeOffset + fallbackMs);

  let lastDisplayed = null;

  const tick = () => {
    const estimatedServerNow = Date.now() + _serverTimeOffset;
    const remainingSec = Math.max(0, Math.ceil((targetServerEnd - estimatedServerNow) / 1000));

    if (remainingSec !== lastDisplayed) {
      lastDisplayed = remainingSec;
      el.innerText = remainingSec;
      if (remainingSec <= 3 && remainingSec > 0) {
        el.style.color = '#e74c3c';
        el.classList.add('timer-urgent');
        SoundManager.play('timer');
      } else if (remainingSec === 0) {
        el.style.color = '#e74c3c';
        el.classList.remove('timer-urgent');
      } else {
        el.style.color = '#27ae60';
        el.classList.remove('timer-urgent');
      }
    }

    if (remainingSec <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      if (amIPlaying) {
        if (window._currentGameType === 'isimSehir') {
          sendIsimSehirWord(true);
        } else if (window._currentGameType === 'imposter') {
          const voteArea = document.getElementById('imposter-vote-area');
          if (voteArea && voteArea.classList.contains('hidden')) {
            sendImposterWord(true);
          }
        } else if (window._currentGameType === 'telepati') {
          sendWord(true);
        }
      }
    }
  };

  tick();
  timerInterval = setInterval(tick, 250);
}

// --- TELEPATİ ---
function sendWord(auto) {
  const inp = document.getElementById('wordInput');
  if (!inp || (inp.disabled && !auto)) return;
  let val = inp.value;
  if (auto && !val) val = '⏰';
  if (val && socket && currentRoom) {
    const payload = { roomId: currentRoom, word: val };
    if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
    socket.emit('submitWord', payload);
    inp.value = '';
    inp.disabled = true;
    document.getElementById('sendWordBtn').disabled = true;
    document.getElementById('left-status').innerText = t('conn_sent');
    clearInterval(timerInterval);
  }
}

// --- İSİM ŞEHİR ---
let _isimSehirSubmitted = false;

function sendAllIsimSehir(auto) {
  if (_isimSehirSubmitted || !socket || !currentRoom) return;

  const answers = {};
  const cats = ['isim', 'sehir', 'hayvan'];
  const catMap = { isim: 'İSİM', sehir: 'ŞEHİR', hayvan: 'HAYVAN' };

  cats.forEach((c) => {
    const inp = document.getElementById('isInput-' + c);
    if (!inp) return;
    let val = inp.value.trim();
    if (val && currentTargetLetter && val.toLocaleUpperCase('tr-TR').charAt(0) !== currentTargetLetter) {
      val = '';
      inp.value = '';
    }
    if (!val) val = '⏰';
    answers[catMap[c]] = val;
    inp.disabled = true;
  });

  _isimSehirSubmitted = true;
  const payload = { roomId: currentRoom, answers };
  if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
  socket.emit('submitAllIsimSehir', payload);
  document.getElementById('isSendAllBtn').disabled = true;
  document.getElementById('is-left-status').innerText = t('conn_sent');
  clearInterval(timerInterval);
}

function sendIsimSehirWord(auto) {
  sendAllIsimSehir(auto);
}

function animateLetter(targetLetter, callback) {
  const el = document.getElementById('spinning-letter');
  if (!el) { if (callback) callback(); return; }
  const letters = 'ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ';
  let speed = 45;
  let iteration = 0;
  const totalIterations = 22;

  function spin() {
    el.innerText = letters[Math.floor(Math.random() * letters.length)];
    el.classList.add('letter-spinning');
    iteration++;

    if (iteration < totalIterations) {
      speed += 14;
      setTimeout(spin, speed);
    } else {
      el.innerText = targetLetter;
      el.classList.remove('letter-spinning');
      el.classList.add('letter-final');
      setTimeout(() => {
        el.classList.remove('letter-final');
        if (callback) callback();
      }, 800);
    }
  }
  spin();
}

// --- CONNECTION STATUS BANNER ---
let _connBannerTimeout = null;
function showConnectionStatus(status) {
  const el = document.getElementById('connection-status');
  if (!el) return;
  clearTimeout(_connBannerTimeout);
  el.className = 'connection-status ' + status;
  if (status === 'disconnected') {
    el.innerText = t('conn_lost');
    announceStatus(t('conn_lost'));
  } else if (status === 'reconnected') {
    el.innerText = t('conn_reconnected');
    announceStatus(t('conn_reconnected'));
    _connBannerTimeout = setTimeout(() => hideConnectionStatus(), 2200);
  } else {
    el.innerText = t('conn_reconnecting');
  }
  el.style.display = 'block';
}

function hideConnectionStatus() {
  clearTimeout(_connBannerTimeout);
  const el = document.getElementById('connection-status');
  if (el) el.style.display = 'none';
}

function shouldShowConnectionStatus() {
  return !!currentRoom;
}

// --- KLAVYE YÖNETİMİ (iOS / Android) ---
(function initKeyboardHandling() {
  let keyboardVisible = false;

  function onKeyboardShow(keyboardHeight) {
    keyboardVisible = true;
    document.body.classList.add('keyboard-open');
    document.documentElement.classList.add('keyboard-open');
    document.documentElement.style.setProperty('--keyboard-height', keyboardHeight + 'px');
    const visibleHeight = window.innerHeight;
    document.body.style.height = visibleHeight + 'px';
    document.body.style.maxHeight = visibleHeight + 'px';
    const mc = document.querySelector('.main-container');
    if (mc) {
      mc.style.minHeight = visibleHeight + 'px';
      mc.style.maxHeight = visibleHeight + 'px';
    }
    scrollToActiveInput();
  }

  function onKeyboardHide() {
    keyboardVisible = false;
    document.body.classList.remove('keyboard-open');
    document.documentElement.classList.remove('keyboard-open');
    document.documentElement.style.removeProperty('--keyboard-height');
    document.body.style.height = '';
    document.body.style.maxHeight = '';
    const mc = document.querySelector('.main-container');
    if (mc) {
      mc.style.minHeight = '';
      mc.style.maxHeight = '';
    }
    window.scrollTo(0, 0);
  }

  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Keyboard) {
    const Keyboard = window.Capacitor.Plugins.Keyboard;
    Keyboard.addListener('keyboardWillShow', (info) => onKeyboardShow(info.keyboardHeight));
    Keyboard.addListener('keyboardWillHide', () => onKeyboardHide());
  }

  if (!isNative && window.visualViewport) {
    let initialHeight = window.visualViewport.height;
    window.visualViewport.addEventListener('resize', () => {
      const diff = initialHeight - window.visualViewport.height;
      if (diff > 100 && !keyboardVisible) {
        onKeyboardShow(diff);
      } else if (diff <= 100 && keyboardVisible) {
        onKeyboardHide();
      }
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(() => { initialHeight = window.visualViewport.height; }, 300);
    });
  }

  function scrollToActiveInput() {
    setTimeout(() => {
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  }

  document.addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      setTimeout(() => {
        e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 350);
    }
  });

  document.addEventListener('focusout', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      setTimeout(() => {
        const active = document.activeElement;
        if (!active || (active.tagName !== 'INPUT' && active.tagName !== 'TEXTAREA')) {
          window.scrollTo(0, 0);
        }
      }, 100);
    }
  });
})();

// --- PICTIONARY HELPERS ---
let picIsDrawer = false;
let picDrawing = false;
let picLastEmit = 0;
let picColor = '#000000';
let picCtx = null;
let picLastX = 0, picLastY = 0;
let picLastEmitX = 0, picLastEmitY = 0;
let picCurrentTool = 'pen';
let picShapeStartX = 0, picShapeStartY = 0;
let picSnapshotData = null;
let _pictionaryCanvasInitialized = false;

function initPictionaryCanvas() {
  const canvas = document.getElementById('pic-canvas');
  if (!canvas) return;
  picCtx = canvas.getContext('2d');
  picCtx.lineCap = 'round';
  picCtx.lineJoin = 'round';

  if (_pictionaryCanvasInitialized) return;
  _pictionaryCanvasInitialized = true;

  document.querySelectorAll('.pic-color').forEach((el) => {
    el.addEventListener('click', () => {
      document.querySelectorAll('.pic-color').forEach((c) => c.classList.remove('active'));
      el.classList.add('active');
      picColor = el.dataset.color;
      if (picCurrentTool === 'eraser') selectTool('pen');
    });
  });

  document.querySelectorAll('.pic-tool-icon[data-tool]').forEach((el) => {
    if (el.dataset.tool === 'clear') return;
    el.addEventListener('click', () => selectTool(el.dataset.tool));
  });

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches && e.touches[0]) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    if (!picIsDrawer) return;
    e.preventDefault();
    picDrawing = true;
    const pos = getPos(e);
    picLastX = pos.x;
    picLastY = pos.y;
    picLastEmitX = pos.x;
    picLastEmitY = pos.y;

    if (['square', 'rectangle', 'triangle', 'circle'].includes(picCurrentTool)) {
      picShapeStartX = pos.x;
      picShapeStartY = pos.y;
      picSnapshotData = picCtx.getImageData(0, 0, canvas.width, canvas.height);
    }
  };

  const moveDraw = (e) => {
    if (!picIsDrawer || !picDrawing) return;
    e.preventDefault();
    const pos = getPos(e);
    const color = picCurrentTool === 'eraser' ? '#ffffff' : picColor;
    const thickness = parseInt(document.getElementById('pic-thickness').value, 10) || 4;

    if (picCurrentTool === 'pen' || picCurrentTool === 'eraser') {
      drawLine(picLastX, picLastY, pos.x, pos.y, color, thickness);

      const now = Date.now();
      if (now - picLastEmit > 22) {
        socket.emit('drawData', {
          roomId: currentRoom,
          x1: picLastEmitX,
          y1: picLastEmitY,
          x2: pos.x,
          y2: pos.y,
          color,
          thickness,
        });
        picLastEmitX = pos.x;
        picLastEmitY = pos.y;
        picLastEmit = now;
      }

      picLastX = pos.x;
      picLastY = pos.y;
    } else {
      if (picSnapshotData) picCtx.putImageData(picSnapshotData, 0, 0);
      drawShapePreview(picShapeStartX, picShapeStartY, pos.x, pos.y, color, thickness);
    }
  };

  const endDraw = (e) => {
    if (!picIsDrawer || !picDrawing) {
      picDrawing = false;
      return;
    }

    if (picCurrentTool === 'pen' || picCurrentTool === 'eraser') {
      const color = picCurrentTool === 'eraser' ? '#ffffff' : picColor;
      const thickness = parseInt(document.getElementById('pic-thickness').value, 10) || 4;
      if (picLastEmitX !== picLastX || picLastEmitY !== picLastY) {
        socket.emit('drawData', {
          roomId: currentRoom,
          x1: picLastEmitX,
          y1: picLastEmitY,
          x2: picLastX,
          y2: picLastY,
          color,
          thickness,
        });
      }
    } else if (['square', 'rectangle', 'triangle', 'circle'].includes(picCurrentTool)) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      let endX = picLastX, endY = picLastY;
      if (e.changedTouches && e.changedTouches[0]) {
        endX = (e.changedTouches[0].clientX - rect.left) * scaleX;
        endY = (e.changedTouches[0].clientY - rect.top) * scaleY;
      } else if (typeof e.clientX === 'number') {
        endX = (e.clientX - rect.left) * scaleX;
        endY = (e.clientY - rect.top) * scaleY;
      }

      const color = picColor;
      const thickness = parseInt(document.getElementById('pic-thickness').value, 10) || 4;

      if (picSnapshotData) picCtx.putImageData(picSnapshotData, 0, 0);
      drawShape(picCurrentTool, picShapeStartX, picShapeStartY, endX, endY, color, thickness);
      socket.emit('drawData', {
        roomId: currentRoom,
        type: 'shape',
        shape: picCurrentTool,
        x1: picShapeStartX,
        y1: picShapeStartY,
        x2: endX,
        y2: endY,
        color,
        thickness,
      });
      picSnapshotData = null;
    }

    picDrawing = false;
  };

  canvas.addEventListener('mousedown', startDraw);
  canvas.addEventListener('mousemove', moveDraw);
  canvas.addEventListener('mouseup', endDraw);
  canvas.addEventListener('mouseleave', endDraw);
  canvas.addEventListener('touchstart', startDraw, { passive: false });
  canvas.addEventListener('touchmove', moveDraw, { passive: false });
  canvas.addEventListener('touchend', endDraw);
}

function selectTool(tool) {
  picCurrentTool = tool;
  document.querySelectorAll('.pic-tool-icon[data-tool]').forEach((el) => {
    if (el.dataset.tool === 'clear') return;
    el.classList.toggle('active', el.dataset.tool === tool);
  });
}

function drawLine(x1, y1, x2, y2, color, thickness) {
  if (!picCtx) return;
  picCtx.strokeStyle = color;
  picCtx.lineWidth = thickness;
  picCtx.beginPath();
  picCtx.moveTo(x1, y1);
  picCtx.lineTo(x2, y2);
  picCtx.stroke();
}

function drawShapePreview(x1, y1, x2, y2, color, thickness) {
  if (!picCtx) return;
  picCtx.strokeStyle = color;
  picCtx.lineWidth = thickness;
  picCtx.setLineDash([6, 4]);
  drawShapePath(picCurrentTool, x1, y1, x2, y2);
  picCtx.setLineDash([]);
}

function drawShape(shape, x1, y1, x2, y2, color, thickness) {
  if (!picCtx) return;
  picCtx.strokeStyle = color;
  picCtx.lineWidth = thickness;
  picCtx.setLineDash([]);
  drawShapePath(shape, x1, y1, x2, y2);
}

function drawShapePath(shape, x1, y1, x2, y2) {
  picCtx.beginPath();
  if (shape === 'square') {
    const size = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    const sx = x2 > x1 ? x1 : x1 - size;
    const sy = y2 > y1 ? y1 : y1 - size;
    picCtx.rect(sx, sy, size, size);
  } else if (shape === 'rectangle') {
    picCtx.rect(x1, y1, x2 - x1, y2 - y1);
  } else if (shape === 'triangle') {
    const midX = (x1 + x2) / 2;
    picCtx.moveTo(midX, y1);
    picCtx.lineTo(x2, y2);
    picCtx.lineTo(x1, y2);
    picCtx.closePath();
  } else if (shape === 'circle') {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.abs(x2 - x1) / 2;
    const ry = Math.abs(y2 - y1) / 2;
    picCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }
  picCtx.stroke();
}

function resetPictionaryCanvasSurface() {
  const canvas = document.getElementById('pic-canvas');
  if (!canvas) return;
  initPictionaryCanvas();
  picCtx.clearRect(0, 0, canvas.width, canvas.height);
  picCtx.fillStyle = '#ffffff';
  picCtx.fillRect(0, 0, canvas.width, canvas.height);
}

function replayPictionaryStrokes(strokes) {
  resetPictionaryCanvasSurface();
  if (!Array.isArray(strokes)) return;
  strokes.forEach((s) => {
    if (s.type === 'shape') {
      drawShape(s.shape, s.x1, s.y1, s.x2, s.y2, s.color, s.thickness);
    } else {
      drawLine(s.x1, s.y1, s.x2, s.y2, s.color, s.thickness);
    }
  });
}

function clearCanvas() {
  if (!picIsDrawer || !socket || !currentRoom) return;
  resetPictionaryCanvasSurface();
  socket.emit('drawData', { roomId: currentRoom, clear: true });
}

function sendPictionaryGuess() {
  const inp = document.getElementById('pic-guess-input');
  if (!inp || !socket || !currentRoom) return;
  const val = inp.value.trim();
  if (!val) return;
  socket.emit('pictionaryGuess', { roomId: currentRoom, guess: val });
  inp.value = '';
}

// --- TABU HELPERS ---
let tabuRole = null;
let tabuPassesLeft = 3;

function _setTabuPassCount(n) {
  tabuPassesLeft = n;
  const el = document.getElementById('tabu-pass-count');
  if (el) el.innerText = n;
  const btn = document.getElementById('tabu-btn-pass');
  if (btn) btn.disabled = n <= 0 || tabuRole !== 'describer';
}

function _setTabuButtonsEnabled(enabled) {
  ['tabu-btn-correct', 'tabu-btn-wrong'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = !enabled;
  });
  const passBtn = document.getElementById('tabu-btn-pass');
  if (passBtn) passBtn.disabled = !enabled || tabuPassesLeft <= 0;
}

function sendTabuCorrect() {
  if (tabuRole !== 'describer' || !socket || !currentRoom) return;
  _setTabuButtonsEnabled(false);
  SoundManager.play('correct');
  SoundManager.haptic('light');
  socket.emit('tabuCorrect', { roomId: currentRoom });
}

function sendTabuWrong() {
  if (tabuRole !== 'describer' || !socket || !currentRoom) return;
  _setTabuButtonsEnabled(false);
  SoundManager.play('wrong');
  SoundManager.haptic('medium');
  socket.emit('tabuWrong', { roomId: currentRoom });
}

function sendTabuPass() {
  if (tabuRole !== 'describer' || tabuPassesLeft <= 0 || !socket || !currentRoom) return;
  _setTabuButtonsEnabled(false);
  SoundManager.play('click');
  socket.emit('tabuPass', { roomId: currentRoom });
}

// --- IMPOSTER HELPERS ---
let imposterIsMe = false;

function sendImposterWord(auto) {
  const inp = document.getElementById('imposterWordInput');
  if (!inp || (inp.disabled && !auto) || !socket || !currentRoom) return;
  let val = inp.value;
  if (auto && !val) val = '⏰';
  if (val) {
    socket.emit('submitImposterWord', { roomId: currentRoom, word: val });
    inp.value = '';
    inp.disabled = true;
    document.getElementById('imposterSendBtn').disabled = true;
    clearInterval(timerInterval);
  }
}

function sendImposterVote(playerId) {
  if (!socket || !currentRoom) return;
  socket.emit('submitImposterVote', {
    roomId: currentRoom,
    votedPlayerId: playerId,
  });
  document.querySelectorAll('.imposter-vote-btn').forEach((btn) => {
    btn.disabled = true;
    if (btn.dataset.pid === playerId) btn.classList.add('voted');
  });
}

// --- SAYI TAHMİN HELPERS ---
let _stSecretSubmitted = false;
let _stDigitCount = 4;

function sendSecretNumber() {
  if (_stSecretSubmitted || !socket || !currentRoom) return;
  const dc = _stDigitCount;
  const inp = document.getElementById('st-secret-input');
  const val = inp.value.trim();
  if (!val || val.length !== dc) {
    document.getElementById('st-secret-status').innerText = `${dc} ${t('st_enter_digit')}`;
    return;
  }
  const regex = new RegExp(`^\\d{${dc}}$`);
  if (!regex.test(val)) {
    document.getElementById('st-secret-status').innerText = t('st_only_digits');
    return;
  }
  if (new Set(val.split('')).size === 1) {
    document.getElementById('st-secret-status').innerText = t('st_same_digits');
    return;
  }
  _stSecretSubmitted = true;
  const secretPayload = { roomId: currentRoom, number: val };
  if (passPlayActive && _ppCurrentPlayer === 'p2') secretPayload.passPlayActingAs = passPlayP2Id;
  socket.emit('submitSecretNumber', secretPayload);
  inp.disabled = true;
  document.getElementById('st-secret-btn').disabled = true;
  document.getElementById('st-secret-status').innerHTML = '<div class="st-waiting-spinner"><span class="hourglass">⏳</span> ' + t('st_waiting') + '</div>';
}

function sendNumberGuess() {
  if (!socket || !currentRoom) return;
  const dc = _stDigitCount;
  const inp = document.getElementById('st-guess-input');
  const val = inp.value.trim();
  if (!val || val.length !== dc) return;
  const regex = new RegExp(`^\\d{${dc}}$`);
  if (!regex.test(val)) return;
  if (new Set(val.split('')).size === 1) return;
  const guessPayload = { roomId: currentRoom, guess: val };
  if (passPlayActive && _ppCurrentPlayer === 'p2') guessPayload.passPlayActingAs = passPlayP2Id;
  socket.emit('submitNumberGuess', guessPayload);
  inp.value = '';
  inp.disabled = true;
  document.getElementById('st-guess-btn').disabled = true;
}

// --- BİL BAKALIM HELPERS ---
function _bbUpdateScores(scores, targetScore) {
  const scoresEl = document.getElementById('bb-scores');
  if (!scoresEl || !_bbPairs.length) return;
  const html = _bbPairs.map((pair) => {
    const sc = (scores && scores[pair.id]) || 0;
    const isMe = pair.id === _bbMyPairId;
    return '<div class="bb-score-chip' + (isMe ? ' bb-score-me' : '') + '">' +
      '<span class="bb-score-name">' + escapeHtml(pair.teamName) + '</span>' +
      '<span class="bb-score-val">' + sc + (targetScore ? '/' + targetScore : '') + '</span>' +
      '</div>';
  }).join('');
  scoresEl.innerHTML = html;
}

function sendBilBakalimAnswer() {
  if (_bbAnswered || !socket || !currentRoom) return;
  const input = document.getElementById('bb-answer-input');
  if (!input) return;
  const val = parseFloat(input.value);
  if (!Number.isFinite(val)) { input.focus(); return; }

  _bbAnswered = true;
  input.disabled = true;
  const sendBtn = document.getElementById('bb-send-btn');
  if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = t('bb_answered'); }
  const statusEl = document.getElementById('bb-answered-status');
  if (statusEl) statusEl.textContent = t('bb_answered');

  socket.emit('bilBakalimAnswer', { roomId: currentRoom, answer: val });
}

// --- RENDER SCOREBOARD HELPER ---
function renderScoreboard(scores) {
  const list = document.getElementById('scoreboard-list');
  if (!list || !Array.isArray(scores)) return;
  list.innerHTML = '';
  scores.forEach((s) => {
    const cls = s.eliminated ? 'score-item score-eliminated' : (s.rank === 1 ? 'score-item score-rank-1' : 'score-item');
    let icon = s.eliminated ? '💀' : `#${s.rank}`;
    if (s.rank === 1 && !s.eliminated) icon = '🥇';
    else if (s.rank === 2 && !s.eliminated) icon = '🥈';
    else if (s.rank === 3 && !s.eliminated) icon = '🥉';

    list.innerHTML += `<div class="${cls}">
      <span class="score-item-name">${icon} ${escapeHtml(s.name)}</span>
      <span class="score-item-val">${s.score}${window._currentGameType === 'telepati' ? '/20' : t('points_suffix')}</span>
    </div>`;
  });

  const summaryEl = document.getElementById('hud-score-summary');
  if (summaryEl) {
    const top = scores.find((s) => !s.eliminated) || scores[0];
    if (top) {
      const shortName = top.name.length > 10 ? top.name.slice(0, 9) + '…' : top.name;
      summaryEl.textContent = `${shortName} · ${top.score}`;
    } else {
      summaryEl.textContent = t('scores');
    }
  }
  syncTopbarHud();
}

function ensureGameInputListeners() {
  if (!_listenersAttached.wordInput) {
    const wInp = document.getElementById('wordInput');
    if (wInp) {
      wInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendWord(); });
      wInp.addEventListener('input', () => emitPlayerActivity('typing'));
    }
    _listenersAttached.wordInput = true;
  }
  if (!_listenersAttached.isAllInputs) {
    const cats = ['isim', 'sehir', 'hayvan'];
    cats.forEach((c) => {
      const inp = document.getElementById('isInput-' + c);
      if (inp) {
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendAllIsimSehir(); });
        inp.addEventListener('input', () => {
          const filled = cats.filter((k) => {
            const el = document.getElementById('isInput-' + k);
            return el && el.value.trim().length > 0;
          }).length;
          emitPlayerActivity('progress', filled);
        });
      }
    });
    _listenersAttached.isAllInputs = true;
  }
  if (!_listenersAttached.picGuessInput) {
    const pInp = document.getElementById('pic-guess-input');
    if (pInp) {
      pInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendPictionaryGuess(); });
    }
    _listenersAttached.picGuessInput = true;
  }
  if (!_listenersAttached.imposterWordInput) {
    const iInp = document.getElementById('imposterWordInput');
    if (iInp) {
      iInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendImposterWord(); });
      iInp.addEventListener('input', () => emitPlayerActivity('typing'));
    }
    _listenersAttached.imposterWordInput = true;
  }
  if (!_listenersAttached.stSecretInput) {
    const sInp = document.getElementById('st-secret-input');
    const gInp = document.getElementById('st-guess-input');
    if (sInp) sInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendSecretNumber(); });
    if (gInp) {
      gInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendNumberGuess(); });
      gInp.addEventListener('input', () => emitPlayerActivity('typing'));
    }
    _listenersAttached.stSecretInput = true;
  }
  if (!_listenersAttached.bbAnswerInput) {
    const bInp = document.getElementById('bb-answer-input');
    if (bInp) {
      bInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendBilBakalimAnswer(); });
      bInp.addEventListener('input', () => emitPlayerActivity('typing'));
    }
    _listenersAttached.bbAnswerInput = true;
  }
  if (!_listenersAttached.emojiGuessInput) {
    const eInp = document.getElementById('emoji-guess-input');
    if (eInp) {
      eInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendEmojiGuess(); });
      eInp.addEventListener('input', () => emitPlayerActivity('typing'));
    }
    _listenersAttached.emojiGuessInput = true;
  }
}

// --- FULL MID-GAME STATE RESTORATION (roomStateSync) ---
function applyRoomStateSync(data) {
  if (!data || !data.roomId) return;
  if (data.serverNow) updateServerTimeOffset(data.serverNow);

  currentRoom = data.roomId;
  sessionStorage.setItem('duoduels_room', data.roomId);
  myPlayerId = getMyPlayerId();

  if (data.gameStatus !== 'playing') {
    if (data.gameStatus === 'waiting') {
      showScreen('waiting');
      const codeEl = document.getElementById('displayRoomCode');
      if (codeEl) codeEl.innerText = data.roomId;
    }
    return;
  }

  ensureGameInputListeners();
  window._currentGameType = data.gameType;
  window._roundTime = data.roundTime || 10;
  window._totalRounds = data.roundCount || 5;

  const screenMap = {
    telepati: 'game',
    isimSehir: 'isimSehir',
    pictionary: 'pictionary',
    tabu: 'tabu',
    imposter: 'imposter',
    sayiTahmin: 'sayiTahmin',
    bilBakalim: 'bilBakalim',
    emojiTahmin: 'emojiTahmin',
    duello: 'duello',
    ikilem: 'ikilem',
  };
  const screenName = screenMap[data.gameType];
  if (screenName) showScreen(screenName);

  if (Array.isArray(data.scoreboard) && data.scoreboard.length > 0 && data.gameType !== 'sayiTahmin' && data.gameType !== 'bilBakalim') {
    document.getElementById('scoreboard-panel').style.display = 'block';
    renderScoreboard(data.scoreboard);
  }

  // 1) TELEPATİ SYNC
  if (data.gameType === 'telepati' && data.telepati) {
    const tp = data.telepati;
    document.getElementById('attempts-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.roundCount}`;
    const iamP1 = myPlayerId === tp.p1.id;
    const iamP2 = myPlayerId === tp.p2.id;
    amIPlaying = iamP1 || iamP2;
    window._iamP2 = iamP2;

    const p1El = document.getElementById('left-panel');
    const p2El = document.getElementById('right-panel');
    const infoBar = document.getElementById('turn-info-bar');
    const inpArea = document.getElementById('input-area-left');
    const specL = document.getElementById('spectator-view-left');
    const specR = document.getElementById('spectator-view-right');
    const leftStatus = document.getElementById('left-status');
    const rightStatus = document.getElementById('right-status');

    if (amIPlaying) {
      const me = iamP2 ? tp.p2 : tp.p1;
      const partner = iamP2 ? tp.p1 : tp.p2;
      document.getElementById('leftName').innerText = me.username;
      document.getElementById('rightName').innerText = partner.username;
      p1El.className = `game-panel panel-${me.gender}`;
      p2El.className = `game-panel panel-${partner.gender}`;

      infoBar.innerText = t('telepati_your_turn');
      infoBar.style.backgroundColor = '#27ae60';
      inpArea.classList.remove('hidden');
      specL.classList.add('hidden');
      specR.classList.add('hidden');
      leftStatus.classList.remove('hidden');
      rightStatus.classList.remove('hidden');

      const inp = document.getElementById('wordInput');
      inp.disabled = !!tp.mySubmitted;
      document.getElementById('sendWordBtn').disabled = !!tp.mySubmitted;
      leftStatus.innerText = tp.mySubmitted ? t('conn_sent') : '...';
      rightStatus.innerText = tp.partnerSubmitted ? t('submitted') : t('writing');
    } else {
      document.getElementById('leftName').innerText = tp.p1.username;
      document.getElementById('rightName').innerText = tp.p2.username;
      p1El.className = `game-panel panel-${tp.p1.gender}`;
      p2El.className = `game-panel panel-${tp.p2.gender}`;
      infoBar.innerText = `${tp.p1.username} & ${tp.p2.username} ${t('playing')}`;
      infoBar.style.backgroundColor = '#34495e';
      inpArea.classList.add('hidden');
      specL.classList.remove('hidden');
      specR.classList.remove('hidden');
      leftStatus.classList.add('hidden');
      rightStatus.classList.add('hidden');
      specL.innerText = tp.p1Word || '🤔';
      specR.innerText = tp.p2Word || '🤔';
    }
    if (data.phaseEndsAt && !tp.mySubmitted) {
      startTimer(data.roundTime, 'timer-countdown', data.phaseEndsAt, data.serverNow);
    }
  }

  // 2) İSİM ŞEHİR SYNC
  if (data.gameType === 'isimSehir' && data.isimSehir) {
    const is = data.isimSehir;
    currentTargetLetter = is.letter;
    letterAnimationDone = true;
    document.getElementById('spinning-letter').innerText = is.letter;
    document.getElementById('is-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.roundCount}`;
    document.querySelectorAll('.cat-tab').forEach((tab) => tab.classList.add('cat-active'));

    const iamP1 = myPlayerId === is.p1.id;
    const iamP2 = myPlayerId === is.p2.id;
    amIPlaying = iamP1 || iamP2;
    window._iamP2 = iamP2;
    _isimSehirSubmitted = !!is.mySubmitted;

    const infoBar = document.getElementById('isimSehir-turn-info');
    const allInputs = document.getElementById('is-all-inputs');
    const specArea = document.getElementById('is-spectator-area');

    if (amIPlaying) {
      infoBar.innerText = t('is_fill_all');
      infoBar.style.backgroundColor = '#27ae60';
      allInputs.classList.remove('hidden');
      specArea.classList.add('hidden');
      ['isim', 'sehir', 'hayvan'].forEach((c) => {
        const inp = document.getElementById('isInput-' + c);
        inp.disabled = !!is.mySubmitted;
        inp.placeholder = is.letter + '...';
      });
      document.getElementById('isSendAllBtn').disabled = !!is.mySubmitted;
      document.getElementById('is-left-status').innerText = is.mySubmitted ? t('conn_sent') : '...';
    } else {
      infoBar.innerText = `${is.p1.username} & ${is.p2.username} ${t('playing')}`;
      infoBar.style.backgroundColor = '#34495e';
      allInputs.classList.add('hidden');
      specArea.classList.remove('hidden');
    }
    if (data.phaseEndsAt && !is.mySubmitted) {
      startTimer(data.roundTime, 'is-timer', data.phaseEndsAt, data.serverNow);
    }
  }

  // 3) PICTIONARY SYNC
  if (data.gameType === 'pictionary' && data.pictionary) {
    const pic = data.pictionary;
    document.getElementById('pic-round-display').innerText = `${t('round_label')} ${pic.round} / ${pic.totalRounds}`;
    replayPictionaryStrokes(pic.strokes || []);

    const amDrawer = myPlayerId === pic.drawerId;
    const amGuesser = !amDrawer && pic.guesserId === myPlayerId;
    picIsDrawer = amDrawer;
    amIPlaying = amDrawer || amGuesser;

    const infoBar = document.getElementById('pic-turn-info');
    const wordDisplay = document.getElementById('pic-word-display');
    const leftTools = document.getElementById('pic-left-tools');
    const colorBar = document.getElementById('pic-color-bar');
    const guessArea = document.getElementById('pic-guess-area');

    if (amDrawer) {
      infoBar.innerText = pic.gameMode === 'tek' ? t('pic_draw_everyone') : `${t('pic_draw')} ${pic.drawerName} ${t('pic_you_drawing')}`;
      infoBar.style.backgroundColor = '#e67e22';
      wordDisplay.classList.remove('hidden');
      wordDisplay.innerText = `${t('pic_word')} ${pic.word || ''}`;
      leftTools.classList.remove('hidden');
      colorBar.classList.remove('hidden');
      guessArea.classList.add('hidden');
    } else if (amGuesser) {
      infoBar.innerText = `${t('pic_guess')} ${pic.drawerName} ${t('pic_drawing')}`;
      infoBar.style.backgroundColor = '#27ae60';
      if (pic.hintMask) {
        wordDisplay.classList.remove('hidden');
        wordDisplay.innerText = `${t('pic_hint_label')} ${pic.hintMask}`;
      } else {
        wordDisplay.classList.add('hidden');
      }
      leftTools.classList.add('hidden');
      colorBar.classList.add('hidden');
      guessArea.classList.toggle('hidden', !!pic.alreadyGuessed);
      document.getElementById('pic-guess-input').disabled = !!pic.alreadyGuessed;
      document.getElementById('pic-guess-btn').disabled = !!pic.alreadyGuessed;
    } else {
      infoBar.innerText = `${pic.drawerName} ${t('pic_drawing')}`;
      infoBar.style.backgroundColor = '#34495e';
      wordDisplay.classList.add('hidden');
      leftTools.classList.add('hidden');
      colorBar.classList.add('hidden');
      guessArea.classList.add('hidden');
    }
    if (data.phaseEndsAt) {
      startTimer(45, 'pic-timer', data.phaseEndsAt, data.serverNow);
    }
  }

  // 4) TABU SYNC
  if (data.gameType === 'tabu' && data.tabu) {
    const tb = data.tabu;
    document.getElementById('tabu-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.roundCount}`;
    _setTabuPassCount(tb.passesLeft != null ? tb.passesLeft : 3);

    const infoBar = document.getElementById('tabu-turn-info');
    const cardEl = document.getElementById('tabu-card');
    const guesserWaiting = document.getElementById('tabu-guesser-waiting');
    const controls = document.getElementById('tabu-controls');

    const amDescriber = passPlayActive || (tb.describer && myPlayerId === tb.describer.id);
    const amGuesser = !passPlayActive && (
      tb.gameMode === 'team'
        ? (tb.guesserIds || []).includes(myPlayerId)
        : (tb.guesser && myPlayerId === tb.guesser.id)
    );
    amIPlaying = amDescriber || amGuesser;

    if (amDescriber) {
      tabuRole = 'describer';
      infoBar.innerText = `${tb.teamName || ''} • ${t('pic_describe')}`;
      infoBar.style.backgroundColor = tb.teamColor || '#e67e22';
      cardEl.classList.remove('hidden');
      guesserWaiting.classList.add('hidden');
      controls.classList.remove('hidden');
      _setTabuButtonsEnabled(true);
    } else if (amGuesser) {
      tabuRole = 'guesser';
      infoBar.innerText = `${t('pic_guess')} ${tb.describer.username} ${t('tabu_describing')}`;
      infoBar.style.backgroundColor = '#27ae60';
      cardEl.classList.add('hidden');
      guesserWaiting.classList.remove('hidden');
      controls.classList.add('hidden');
    } else {
      tabuRole = 'spectator';
      infoBar.innerText = `${tb.describer ? tb.describer.username : ''} ${t('tabu_describing')} 👀`;
      infoBar.style.backgroundColor = '#34495e';
      cardEl.classList.remove('hidden');
      guesserWaiting.classList.add('hidden');
      controls.classList.add('hidden');
    }

    if (tb.card) {
      document.getElementById('tabu-main-word').innerText = tb.card.word;
      for (let i = 0; i < 5; i++) {
        const fEl = document.getElementById('tabu-f' + (i + 1));
        if (fEl) fEl.innerText = tb.card.forbidden[i] || '---';
      }
    }
    if (data.phaseEndsAt) {
      startTimer(data.roundTime, 'tabu-timer', data.phaseEndsAt, data.serverNow);
    }
  }

  // 5) IMPOSTER SYNC
  if (data.gameType === 'imposter' && data.imposter) {
    const imp = data.imposter;
    amIPlaying = !imp.isSpectator;
    imposterIsMe = !!imp.isImposter;
    document.getElementById('imposter-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.roundCount}`;

    const hintEl = document.getElementById('imposter-hint');
    if (imp.isSpectator) {
      document.getElementById('imposter-turn-info').innerText = t('imp_watching');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#34495e';
      document.getElementById('imposter-title').innerText = t('imp_word');
      document.getElementById('imposter-main-word').innerText = imp.word || '???';
      hintEl.classList.add('hidden');
    } else if (imp.isImposter) {
      document.getElementById('imposter-title').innerText = '🕵️ ' + t('imp_impostor');
      document.getElementById('imposter-main-word').innerText = '???';
      hintEl.classList.remove('hidden');
      hintEl.innerText = `${t('imp_hint')} ${imp.hint || ''}`;
    } else {
      document.getElementById('imposter-title').innerText = t('imp_word');
      document.getElementById('imposter-main-word').innerText = imp.word || '---';
      hintEl.classList.add('hidden');
    }

    const inputArea = document.getElementById('imposter-input-area');
    const voteArea = document.getElementById('imposter-vote-area');
    const inp = document.getElementById('imposterWordInput');
    const sendBtn = document.getElementById('imposterSendBtn');

    if (imp.phase === 'vote') {
      inputArea.classList.add('hidden');
      if (amIPlaying) {
        voteArea.classList.remove('hidden');
        const voteList = document.getElementById('imposter-vote-list');
        voteList.innerHTML = '';
        (imp.players || []).forEach((p) => {
          if (p.playerId === myPlayerId) return;
          const btn = document.createElement('button');
          btn.className = 'imposter-vote-btn' + (imp.myVotedFor === p.playerId ? ' voted' : '');
          btn.dataset.pid = p.playerId;
          btn.disabled = !!imp.myVotedFor;
          btn.innerText = p.username;
          btn.onclick = () => sendImposterVote(p.playerId);
          voteList.appendChild(btn);
        });
      } else {
        voteArea.classList.add('hidden');
      }
      if (data.phaseEndsAt) startTimer(30, 'imposter-timer', data.phaseEndsAt, data.serverNow);
    } else {
      voteArea.classList.add('hidden');
      if (amIPlaying && (imp.phase === 'write1' || imp.phase === 'write2')) {
        inputArea.classList.remove('hidden');
        inp.disabled = !!imp.mySubmitted;
        sendBtn.disabled = !!imp.mySubmitted;
      } else {
        inputArea.classList.add('hidden');
      }
      if (data.phaseEndsAt && !imp.mySubmitted) {
        startTimer(data.roundTime, 'imposter-timer', data.phaseEndsAt, data.serverNow);
      }
    }
  }

  // 6) SAYI TAHMİN SYNC
  if (data.gameType === 'sayiTahmin' && data.sayiTahmin) {
    const st = data.sayiTahmin;
    _stDigitCount = st.digitCount || 4;
    const iamP1 = myPlayerId === st.p1.id;
    const iamP2 = myPlayerId === st.p2.id;
    amIPlaying = iamP1 || iamP2;
    document.getElementById('st-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.roundCount}`;

    const secretArea = document.getElementById('st-secret-area');
    const guessArea = document.getElementById('st-guess-area');
    const historyArea = document.getElementById('st-history');
    const waitArea = document.getElementById('st-wait-area');
    const infoBar = document.getElementById('st-turn-info');

    if (st.subPhase === 'secret') {
      _stSecretSubmitted = !!st.mySecretSubmitted;
      guessArea.classList.add('hidden');
      historyArea.classList.add('hidden');
      if (amIPlaying) {
        secretArea.classList.remove('hidden');
        waitArea.classList.add('hidden');
        const inp = document.getElementById('st-secret-input');
        inp.maxLength = _stDigitCount;
        inp.disabled = !!st.mySecretSubmitted;
        document.getElementById('st-secret-btn').disabled = !!st.mySecretSubmitted;
        infoBar.innerText = st.mySecretSubmitted ? t('st_waiting') : t('st_enter_secret_btn');
      } else {
        secretArea.classList.add('hidden');
        waitArea.classList.remove('hidden');
      }
    } else {
      secretArea.classList.add('hidden');
      historyArea.classList.remove('hidden');
      document.getElementById('st-history-left').innerHTML = '';
      document.getElementById('st-history-right').innerHTML = '';

      if (amIPlaying) {
        const myData = iamP1 ? st.p1 : st.p2;
        const opData = iamP1 ? st.p2 : st.p1;
        window._stMyId = myPlayerId;
        document.getElementById('st-history-left-title').innerText = myData.username + ' ' + t('st_me');
        document.getElementById('st-history-right-title').innerText = opData.username;
        guessArea.classList.remove('hidden');
        waitArea.classList.add('hidden');
        const inp = document.getElementById('st-guess-input');
        inp.maxLength = _stDigitCount;
        inp.disabled = !!st.myGuessWaiting;
        document.getElementById('st-guess-btn').disabled = !!st.myGuessWaiting;
        infoBar.innerText = st.myGuessWaiting
          ? t('st_waiting')
          : st.partnerGuessed
            ? '⚡ ' + t('st_opponent_sent')
            : `${opData.username} ${t('st_guess_number')}`;
      } else {
        window._stMyId = null;
        document.getElementById('st-history-left-title').innerText = st.p1.username;
        document.getElementById('st-history-right-title').innerText = st.p2.username;
        guessArea.classList.add('hidden');
        waitArea.classList.remove('hidden');
      }

      const maxLen = Math.max((st.historyP1 || []).length, (st.historyP2 || []).length);
      for (let i = 0; i < maxLen; i++) {
        if (st.historyP1[i]) _addGuessToHistory(st.historyP1[i], _stDigitCount);
        if (st.historyP2[i]) _addGuessToHistory(st.historyP2[i], _stDigitCount);
      }
    }
    if (data.phaseEndsAt) {
      startTimer(data.roundTime, 'st-timer', data.phaseEndsAt, data.serverNow);
    }
  }

  // 7) BİL BAKALIM SYNC
  if (data.gameType === 'bilBakalim' && data.bilBakalim) {
    const bb = data.bilBakalim;
    _bbPairs = bb.pairs || [];
    _bbHeadToHead = !!bb.headToHead;
    _bbMyPairId = null;
    _bbMyGender = null;
    _bbPairs.forEach((pair) => {
      if (pair.p1 && pair.p1.id === myPlayerId) { _bbMyPairId = pair.id; _bbMyGender = pair.p1.gender; }
      if (pair.p2 && pair.p2.id === myPlayerId) { _bbMyPairId = pair.id; _bbMyGender = pair.p2.gender; }
    });
    const targetEl = document.getElementById('bb-target-label');
    if (targetEl) targetEl.textContent = t('bb_target_score') + ' ' + bb.targetScore;
    _bbUpdateScores(bb.scores || {}, bb.targetScore);

    if (bb.question) {
      _bbAnswered = !!bb.myAnswered;
      document.getElementById('bb-question-area').style.opacity = '1';
      document.getElementById('bb-question-no').textContent = t('bb_question_no') + ' ' + bb.question.questionNo;
      document.getElementById('bb-question-text').textContent = bb.question.question;
      document.getElementById('bb-unit').textContent = bb.question.unit || '';
      const input = document.getElementById('bb-answer-input');
      const sendBtn = document.getElementById('bb-send-btn');
      if (input) input.disabled = !!bb.myAnswered;
      if (sendBtn) {
        sendBtn.disabled = !!bb.myAnswered;
        sendBtn.textContent = bb.myAnswered ? t('bb_answered') : t('bb_send');
      }
      if (data.phaseEndsAt) {
        startBilBakalimCountdown(data.roundTime || 20, data.phaseEndsAt, data.serverNow);
      }
    }
  }

  // 8) EMOJİ TAHMİN SYNC
  if (data.gameType === 'emojiTahmin' && data.emojiTahmin) {
    const em = data.emojiTahmin;
    amIPlaying = !!em.canPlay;
    if (passPlayActive) _ppCurrentPlayer = em.subTurn || 'p1';
    document.getElementById('emoji-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.roundCount}`;
    document.getElementById('emoji-stage').innerText = em.emojis || '❓';
    document.getElementById('emoji-category-badge').innerText = t(em.catKey || 'emoji_cat_life');
    document.getElementById('emoji-word-hint').innerText = em.wordHint || '';
    _updateEmojiBoostBtn(em.boostsLeft != null ? em.boostsLeft : 0, !em.canPlay || !!em.alreadySolved);
    const inp = document.getElementById('emoji-guess-input');
    const btn = document.getElementById('emoji-guess-btn');
    if (inp) inp.disabled = !em.canPlay || !!em.alreadySolved;
    if (btn) btn.disabled = !em.canPlay || !!em.alreadySolved;
    const infoEl = document.getElementById('emoji-turn-info');
    if (infoEl) {
      infoEl.innerText = em.alreadySolved
        ? '✅ ' + t('emoji_solved_wait')
        : em.canPlay
          ? '⚡ ' + t('emoji_solve_prompt')
          : t('imp_watching');
    }
    if (data.phaseEndsAt) {
      startTimer(data.roundTime || 25, 'emoji-timer', data.phaseEndsAt, data.serverNow);
    }
  }

  // 9) HIZLI DÜELLO SYNC
  if (data.gameType === 'duello' && data.duello) {
    const dl = data.duello;
    amIPlaying = !!dl.canPlay;
    document.getElementById('duel-round-badge').innerText = `${t('bb_question_no')} ${dl.questionNo} / ${dl.totalRounds}`;
    document.getElementById('duel-category-badge').innerText = t(dl.catKey || 'duel_cat_gen');
    document.getElementById('duel-question-text').innerText = dl.question || '';
    _updateDuelloStreakBadge(dl.streak || 0);
    _updateDuelloJokerButtons(dl.jokers || { fifty: false, double: false }, !!dl.doubleActive, dl.myChoice !== null || !dl.canPlay);
    _renderDuelloOptions(dl.options || [], dl.myChoice, dl.hiddenIndices || [], !dl.canPlay);
    if (dl.lastResult) {
      _applyDuelloResultToOptions(dl.lastResult);
    } else if (data.phaseEndsAt) {
      startDuelloCountdown(data.roundTime || 15, data.phaseEndsAt, data.serverNow);
    }
  }

  // 10) KİM DAHA ÇOK? (İKİLEM) SYNC
  if (data.gameType === 'ikilem' && data.ikilem) {
    const ik = data.ikilem;
    amIPlaying = !!ik.canPlay;
    _renderIkilemQuestionState({
      round: ik.round,
      totalRounds: ik.totalRounds,
      roundTime: data.roundTime || 20,
      gameMode: ik.gameMode,
      question: ik.question,
      candidates: ik.candidates || [],
      canPlay: ik.canPlay,
      compatibilityPct: ik.compatibilityPct,
      myVote: ik.myVote,
      phaseEndsAt: data.phaseEndsAt,
      serverNow: data.serverNow,
    });
    if (ik.lastResult) {
      _renderIkilemRoundResult(ik.lastResult);
    }
  }
}

function startBilBakalimCountdown(totalSec, phaseEndsAt, serverNow) {
  if (_bbTimerInterval) clearInterval(_bbTimerInterval);
  if (serverNow) updateServerTimeOffset(serverNow);
  const timerLabel = document.getElementById('bb-timer-label');
  const timerBar = document.getElementById('bb-timer-bar');
  const totalMs = Math.max(1000, (totalSec || 20) * 1000);
  const targetEnd = phaseEndsAt || (Date.now() + _serverTimeOffset + totalMs);

  const tick = () => {
    const remMs = Math.max(0, targetEnd - (Date.now() + _serverTimeOffset));
    const remSec = Math.ceil(remMs / 1000);
    if (timerLabel) timerLabel.textContent = remSec;
    if (timerBar) timerBar.style.width = Math.max(0, Math.min(100, (remMs / totalMs) * 100)) + '%';
    if (remMs <= 0) {
      clearInterval(_bbTimerInterval);
      _bbTimerInterval = null;
    }
  };
  tick();
  _bbTimerInterval = setInterval(tick, 200);
}

function _addGuessToHistory(result, dc) {
  const div = document.createElement('div');
  div.className = 'st-history-item';

  const digits = String(result.guess || '').split('');
  const results = result.digitResults || [];

  let digitBoxes = '';
  for (let i = 0; i < digits.length; i++) {
    const r = results[i];
    const colorCls = (r === 'green' || r === true)
      ? 'st-digit-green'
      : r === 'yellow'
        ? 'st-digit-yellow'
        : 'st-digit-gray';
    digitBoxes += `<span class="st-digit-box ${colorCls}">${escapeHtml(digits[i])}</span>`;
  }

  div.innerHTML = `
    <span class="st-history-digits">${digitBoxes}</span>
    <span class="st-history-count">#${result.guessCount}</span>
  `;

  let targetList;
  if (window._stMyId) {
    const isMyGuess = result.guesserId === window._stMyId;
    targetList = isMyGuess
      ? document.getElementById('st-history-left')
      : document.getElementById('st-history-right');
  } else {
    targetList = result.who === 'p1'
      ? document.getElementById('st-history-left')
      : document.getElementById('st-history-right');
  }
  if (targetList) targetList.prepend(div);
}

function showMatchOverlay(leftName, rightName, leftWord, rightWord, isMatch, callback, categoryLabel) {
  const overlay = document.createElement('div');
  overlay.className = 'match-overlay';
  overlay.innerHTML = `
    ${categoryLabel ? `<div class="match-category-label">${escapeHtml(categoryLabel)}</div>` : ''}
    <div class="match-player-names">
      <span class="match-player-name">${escapeHtml(leftName)}</span>
      <span class="match-player-name">${escapeHtml(rightName)}</span>
    </div>
    <div class="match-words-row">
      <div class="match-word-card word-left">${escapeHtml(leftWord)}</div>
      <div class="match-vs">VS</div>
      <div class="match-word-card word-right">${escapeHtml(rightWord)}</div>
    </div>
    <div class="match-result-badge ${isMatch ? 'result-success' : 'result-fail'}">
      ${isMatch ? t('match_yes') : t('match_no')}
    </div>
  `;
  document.body.appendChild(overlay);
  SoundManager.play(isMatch ? 'correct' : 'wrong');
  setTimeout(() => {
    overlay.classList.add('fade-out');
    setTimeout(() => {
      overlay.remove();
      if (callback) callback();
    }, 400);
  }, 1900);
}

function addIsimSehirLogItem(res) {
  const div = document.createElement('div');
  div.className = res.match ? 'log-item log-success' : 'log-item log-fail';
  let resultText = `${escapeHtml(res.category)}: ${escapeHtml(res.p1Word)} - ${escapeHtml(res.p2Word)} ${res.match ? '✅ +1' : '❌ 0'}`;
  if (res.example) {
    resultText += ` (${t('example_prefix')}${escapeHtml(res.example)})`;
  }
  div.innerHTML = resultText;
  document.getElementById('is-game-log').prepend(div);
}

function renderSlot(p, i, slot, hostId) {
  if (p) {
    const genderClass = p.gender === 'female' ? 'slot-female' : 'slot-male';
    const discClass = p.disconnected ? ' player-disconnected' : '';
    const icon = p.gender === 'female' ? '👩' : '👨';
    const hostBadge = p.id === hostId ? ' <span class="host-badge">' + t('host_label') + '</span>' : '';
    const readyBadge = (!p.isHost && p.id !== hostId && p.ready) ? ' <span class="ready-badge">✓ ' + t('lobby_ready_short') + '</span>' : '';
    return `<div class="slot filled ${genderClass}${discClass}" data-pid="${escapeHtml(p.id)}">${icon} ${escapeHtml(p.username)}${hostBadge}${readyBadge}</div>`;
  }
  return `<div class="slot empty" onclick="joinTeamSlot(${i}, '${slot}')">${t('join_slot')}</div>`;
}

// ============ SOCKET LISTENERS ============
function setupSocketListeners() {
  if (_socketListenersAttached) return;
  _socketListenersAttached = true;

  ensureGameInputListeners();

  socket.on('connect', () => {
    myPlayerId = getMyPlayerId();
    socket.emit('clientPing', { clientTime: Date.now() });

    if (_pendingConnectAction) {
      const fn = _pendingConnectAction;
      _pendingConnectAction = null;
      fn();
      return;
    }

    const savedRoom = sessionStorage.getItem('duoduels_room');
    if (!currentRoom && savedRoom) currentRoom = savedRoom;

    if (currentRoom) {
      socket.emit('rejoinRoom', { roomId: currentRoom });
      if (_wasDisconnectedInRoom) {
        showConnectionStatus('reconnecting');
      }
    } else {
      hideConnectionStatus();
      const joinParam = new URLSearchParams(location.search).get('join');
      if (joinParam && userProfile) {
        const code = joinParam.toUpperCase().trim().substring(0, 6);
        const codeInput = document.getElementById('roomCodeInput');
        if (codeInput) codeInput.value = code;
        // Clean query param so subsequent reconnects don't re-trigger auto-join
        try { window.history.replaceState({}, '', location.pathname); } catch (e) {}
        setTimeout(() => joinRoom(), 250);
      }
    }
  });

  socket.on('serverPong', (data) => {
    if (!data) return;
    const now = Date.now();
    const rtt = Math.max(1, now - (Number(data.clientTime) || now));
    if (typeof data.serverTime === 'number') {
      _serverTimeOffset = data.serverTime - (now - Math.round(rtt / 2));
    }
    updateNetBadge(rtt, 'online');
  });

  socket.on('disconnect', () => {
    updateNetBadge(null, 'offline');
    if (shouldShowConnectionStatus()) {
      _wasDisconnectedInRoom = true;
      showConnectionStatus('disconnected');
    } else {
      hideConnectionStatus();
    }
  });

  socket.on('connect_error', (err) => {
    console.warn('Socket connect_error:', err && err.message);
    updateNetBadge(null, 'offline');
    if (shouldShowConnectionStatus()) {
      _wasDisconnectedInRoom = true;
      showConnectionStatus('disconnected');
    }
  });

  socket.on('error', (err) => {
    console.warn('Socket error:', err);
    if (!socket.connected && shouldShowConnectionStatus()) {
      showConnectionStatus('disconnected');
    }
  });

  socket.on('rejoinSuccess', (data) => {
    if (data && data.serverNow) updateServerTimeOffset(data.serverNow);
    currentRoom = data.roomId;
    sessionStorage.setItem('duoduels_room', data.roomId);
    if (_wasDisconnectedInRoom) {
      _wasDisconnectedInRoom = false;
      showConnectionStatus('reconnected');
    } else {
      hideConnectionStatus();
    }
    updateNetBadge(25, 'online');

    if (data.gameStatus === 'waiting') {
      showScreen('waiting');
      document.getElementById('displayRoomCode').innerText = data.roomId;
    }
  });

  socket.on('roomStateSync', (data) => {
    applyRoomStateSync(data);
  });

  socket.on('rejoinFailed', () => {
    _wasDisconnectedInRoom = false;
    hideConnectionStatus();
    resetPassPlayState();
    currentRoom = null;
    sessionStorage.removeItem('duoduels_room');
    document.getElementById('scoreboard-panel').style.display = 'none';
    showScreen('lobby');
    Swal.fire({ title: t('conn_room_gone'), text: t('conn_room_gone_text'), icon: 'warning' });
  });

  socket.on('gameError', (msg) => {
    _resetCreateRoomButtonState();
    Swal.fire({ title: t('error'), text: msg, icon: 'error' });
  });

  socket.on('roomCreated', (id) => {
    _resetCreateRoomButtonState();
    pendingRoomData = null;
    currentRoom = id;
    sessionStorage.setItem('duoduels_room', id);
    showScreen('waiting');
    document.getElementById('displayRoomCode').innerText = id;
    updateNetBadge(20, 'online');

    showInterstitialAd();

    const qrCanvas = document.getElementById('room-qr-canvas');
    const qrSection = document.getElementById('room-qr-section');
    if (qrCanvas && typeof QRCode !== 'undefined') {
      const joinUrl = 'https://www.duoduels.com/?join=' + id;
      QRCode.toCanvas(qrCanvas, joinUrl, { width: 160, margin: 1 }, (err) => {
        if (!err && qrSection) qrSection.style.display = '';
      });
    }

    if (passPlayActive) {
      setTimeout(() => {
        if (currentRoom && socket) socket.emit('startGame', currentRoom);
      }, 350);
    }
  });

  socket.on('joinedRoom', (id) => {
    _resetCreateRoomButtonState();
    pendingRoomData = null;
    currentRoom = id;
    sessionStorage.setItem('duoduels_room', id);
    showScreen('waiting');
    document.getElementById('displayRoomCode').innerText = id;
    updateNetBadge(20, 'online');
  });

  socket.on('hostChanged', (data) => {
    showAppToast(`${data.newHostName} ${t('new_host')}`, '👑', 3000);
  });

  socket.on('playerDisconnected', (data) => {
    document.querySelectorAll('.slot.filled').forEach((el) => {
      if ((data.playerId && el.dataset.pid === data.playerId) || el.textContent.includes(data.username)) {
        el.classList.add('player-disconnected');
      }
    });
    if (data && data.username) {
      showAppToast(`${data.username} bağlantısı koptu, bekleniyor...`, '⚠️', 2600);
    }
  });

  socket.on('playerReconnected', (data) => {
    document.querySelectorAll('.slot.filled.player-disconnected').forEach((el) => {
      if ((data.playerId && el.dataset.pid === data.playerId) || el.textContent.includes(data.username)) {
        el.classList.remove('player-disconnected');
      }
    });
    if (data && data.username && data.playerId !== myPlayerId) {
      showAppToast(`${data.username} geri bağlandı!`, '🟢', 2200);
    }
  });

  // Live typing / progress indicator from partner or opponents
  socket.on('playerActivity', (data) => {
    if (!data || data.playerId === myPlayerId) return;
    if (window._currentGameType === 'telepati' && amIPlaying) {
      const rs = document.getElementById('right-status');
      if (rs && rs.innerText !== t('submitted')) {
        rs.innerText = t('live_typing');
        rs.classList.add('typing-live-pulse');
        clearTimeout(rs._typingReset);
        rs._typingReset = setTimeout(() => rs.classList.remove('typing-live-pulse'), 1400);
      }
    } else if (window._currentGameType === 'isimSehir' && typeof data.progress === 'number') {
      const rs = document.getElementById('is-right-status');
      if (rs && rs.innerText !== t('submitted')) {
        rs.innerText = `✍️ ${data.progress}/3`;
      }
    }
  });

  socket.on('hostLeft', () => {
    clearInterval(timerInterval);
    if (_bbTimerInterval) { clearInterval(_bbTimerInterval); _bbTimerInterval = null; }
    if (_duelTimerInterval) { clearInterval(_duelTimerInterval); _duelTimerInterval = null; }
    resetPassPlayState();
    currentRoom = null;
    sessionStorage.removeItem('duoduels_room');
    amIPlaying = false;
    document.getElementById('scoreboard-panel').style.display = 'none';
    Swal.close();
    document.querySelectorAll('.match-overlay').forEach((el) => el.remove());
    Swal.fire({ title: t('conn_room_closed'), text: t('conn_room_closed_text'), icon: 'warning' });
    showScreen('lobby');
  });

  socket.on('playerReadyChanged', (data) => {
    if (!data) return;
    if (data.playerId === myPlayerId) {
      _myLobbyReady = !!data.ready;
      _syncLobbyReadyButton();
    } else if (data.ready) {
      SoundManager.play('notify');
      showAppToast(`${data.username} ${t('toast_player_ready')}`, '✅', 1800);
    }
  });

  socket.on('nudgeReceived', (data) => {
    if (!data) return;
    SoundManager.play('nudge');
    SoundManager.haptic('medium');
    const card = document.querySelector('#waiting-screen .waiting-header') || document.querySelector('.screen.active');
    if (card) {
      card.classList.remove('nudge-shake');
      void card.offsetWidth;
      card.classList.add('nudge-shake');
    }
    showAppToast(`${data.username} ${t('toast_nudged')}`, '🔔', 2300);
  });

  socket.on('rematchStarting', (data) => {
    Swal.close();
    SoundManager.play('roundStart');
    SoundManager.haptic('medium');
    if (data && data.hostName) {
      showAppToast(`${data.hostName} ${t('toast_rematch_started')}`, '🔄', 2000);
    }
  });

  socket.on('rematchVoteUpdate', (data) => {
    if (!data) return;
    SoundManager.play('notify');
    showAppToast(`${data.username} ${t('toast_wants_rematch')} (${data.count}/${data.total})`, '🔄', 2600);
  });

  socket.on('updateLobby', (data) => {
    const pid = getMyPlayerId();
    isHost = pid === data.hostId;
    const hostEl = document.getElementById('host-controls');
    const memberEl = document.getElementById('member-message');

    // Update current game pill in waiting screen
    const gamePill = document.getElementById('waiting-game-pill');
    if (gamePill && data.gameType) {
      const gameIconMap = {
        telepati: '🧠 ' + t('game_telepati'),
        isimSehir: '🔤 ' + t('game_isim_sehir'),
        pictionary: '🎨 ' + t('game_pictionary'),
        tabu: '🚫 ' + t('game_tabu'),
        sayiTahmin: '🔢 ' + t('game_sayi_tahmin'),
        imposter: '🕵️ ' + t('game_imposter'),
        bilBakalim: '🎯 ' + t('game_bil_bakalim'),
        emojiTahmin: '😄 ' + t('game_emoji_tahmin'),
        duello: '⚔️ ' + t('game_duello'),
        ikilem: '💞 ' + t('game_ikilem'),
      };
      gamePill.textContent = gameIconMap[data.gameType] || ('🎮 ' + data.gameType);
    }

    const iAmSpectator = data.spectators && data.spectators.some((s) => s.id === pid);
    let myPlayerObj = null;
    if (data.gameMode === 'team') {
      (data.teamGroups || []).forEach((g) => {
        const found = (g.players || []).find((p) => p.id === pid);
        if (found) myPlayerObj = found;
      });
    } else if (data.gameMode === 'tek') {
      myPlayerObj = (data.players || []).find((p) => p.id === pid) || null;
    } else {
      (data.teams || []).forEach((tm) => {
        if (tm.p1 && tm.p1.id === pid) myPlayerObj = tm.p1;
        if (tm.p2 && tm.p2.id === pid) myPlayerObj = tm.p2;
      });
    }
    const iAmPlayer = !!myPlayerObj;
    _myLobbyReady = !!(myPlayerObj && myPlayerObj.ready);

    const readyBtn = document.getElementById('btn-ready-toggle');
    if (readyBtn) {
      readyBtn.classList.toggle('hidden', isHost || !iAmPlayer);
      _syncLobbyReadyButton();
    }

    if (iAmSpectator && !iAmPlayer) amIPlaying = false;

    if (isHost) {
      hostEl.classList.remove('hidden');
      memberEl.classList.add('hidden');
    } else {
      hostEl.classList.add('hidden');
      memberEl.classList.remove('hidden');
      if (iAmSpectator && !iAmPlayer) {
        memberEl.innerHTML = '<span style="opacity:0.7;font-size:0.9em">👁 ' + t('spectator_msg') + '</span>';
      } else {
        memberEl.innerHTML = memberEl.dataset.defaultText || t('waiting_host');
      }
    }

    const div = document.getElementById('teams-container');
    div.innerHTML = '';

    if (data.gameMode === 'team') {
      (data.teamGroups || []).forEach((g, gi) => {
        const players = g.players || [];
        const slots = players.map((p) => {
          const icon = p.gender === 'female' ? '👩' : '👨';
          const cls = p.gender === 'female' ? 'slot-female' : 'slot-male';
          const disc = p.disconnected ? ' player-disconnected' : '';
          const hostBadge = p.id === data.hostId ? ' <span class="host-badge">' + t('host_label') + '</span>' : '';
          const readyBadge = (!p.isHost && p.id !== data.hostId && p.ready) ? ' <span class="ready-badge">✓ ' + t('lobby_ready_short') + '</span>' : '';
          return `<div class="slot filled ${cls}${disc}" data-pid="${escapeHtml(p.id)}">${icon} ${escapeHtml(p.username)}${hostBadge}${readyBadge}</div>`;
        }).join('');
        const iAmHere = players.some((p) => p.id === pid);
        const joinBtn = iAmHere
          ? ''
          : `<div class="slot empty" onclick="joinTeamGroup(${gi})">➕ ${escapeHtml(g.name)} ${t('join_slot') || 'Katıl'}</div>`;
        div.innerHTML += `<div class="team-card" style="border-top:4px solid ${g.color || '#888'};">
          <div class="team-title" style="color:${g.color || '#fff'};">${escapeHtml(g.name)} (${players.length})</div>
          <div class="tek-players-list">${slots}</div>
          ${joinBtn}
        </div>`;
      });
    } else if (data.gameMode === 'tek') {
      const playerSlots = (data.players || []).map((p) => {
        const icon = p.gender === 'female' ? '👩' : '👨';
        const cls = p.gender === 'female' ? 'slot-female' : 'slot-male';
        const disc = p.disconnected ? ' player-disconnected' : '';
        const hostBadge = p.id === data.hostId ? ' <span class="host-badge">' + t('host_label') + '</span>' : '';
        const readyBadge = (!p.isHost && p.id !== data.hostId && p.ready) ? ' <span class="ready-badge">✓ ' + t('lobby_ready_short') + '</span>' : '';
        return `<div class="slot filled ${cls}${disc}" data-pid="${escapeHtml(p.id)}">${icon} ${escapeHtml(p.username)}${hostBadge}${readyBadge}</div>`;
      }).join('');
      const maxLabel = data.maxPlayers > 0 ? `${data.players.length}/${data.maxPlayers}` : `${data.players.length}`;
      div.innerHTML = `<div class="team-card" style="grid-column:1/-1;">
        <div class="team-title">${t('players_label')} (${maxLabel})</div>
        <div class="tek-players-list">${playerSlots}</div>
      </div>`;
    } else {
      (data.teams || []).forEach((team, i) => {
        div.innerHTML += `<div class="team-card">
          <div class="team-title">${escapeHtml(team.name)}</div>
          <div class="slots-container">
            ${renderSlot(team.p1, i, 'p1', data.hostId)}
            ${renderSlot(team.p2, i, 'p2', data.hostId)}
          </div>
        </div>`;
      });
    }

    const specTitle = document.querySelector('.spectators-area h3');
    if (specTitle) {
      specTitle.innerText = data.gameMode === 'tek' ? t('spectators') : t('lobby_select_team');
    }
    const specs = (data.spectators || []).map((p) => {
      const icon = p.gender === 'female' ? '👩' : '👨';
      const cls = p.gender === 'female' ? 'spec-female' : 'spec-male';
      const isMe = p.id === pid ? ' style="outline:2px solid var(--theme-primary);border-radius:6px;padding:2px 4px;" title="' + t('you_label') + '"' : '';
      return `<span class="${cls}"${isMe}>${icon} ${escapeHtml(p.username)}</span>`;
    }).join('');
    document.getElementById('spectator-list').innerHTML = specs;
  });

  // --- TELEPATİ SOCKET ---
  socket.on('gameInit', (data) => {
    window._currentGameType = 'telepati';
    showScreen('game');
    window._roundTime = data.roundTime || 10;
    window._totalRounds = data.roundCount || 5;

    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('error_count');
    document.getElementById('score-note-text').innerText = '20 ' + t('error_eliminate') + ' 💀';
    document.getElementById('attempts-display').innerText = `${t('round_label')} 1 / ${window._totalRounds}`;

    showAppToast(t('starting'), '🚀', 1500);
    ensureGameInputListeners();
  });

  socket.on('turnStarted', (data) => {
    const curR = data.currentRound || 1;
    const totR = data.totalRounds || window._totalRounds || 5;
    if (passPlayActive) _ppCurrentPlayer = 'p1';

    document.getElementById('attempts-display').innerText = `${t('round_label')} ${curR} / ${totR}`;
    document.getElementById('game-log').innerHTML = '';
    startTimer(data.roundTime || window._roundTime, 'timer-countdown', data.phaseEndsAt, data.serverNow);

    document.getElementById('leftName').innerText = data.p1.username;
    document.getElementById('rightName').innerText = data.p2.username;

    const p1 = document.getElementById('left-panel');
    const p2 = document.getElementById('right-panel');
    p1.className = `game-panel panel-${data.p1.gender}`;
    p2.className = `game-panel panel-${data.p2.gender}`;

    const iamP1 = myPlayerId === data.p1.id;
    const iamP2 = myPlayerId === data.p2.id;
    amIPlaying = iamP1 || iamP2;
    window._iamP2 = iamP2;

    const infoBar = document.getElementById('turn-info-bar');
    const inpArea = document.getElementById('input-area-left');
    const specL = document.getElementById('spectator-view-left');
    const specR = document.getElementById('spectator-view-right');
    const leftStatus = document.getElementById('left-status');
    const rightStatus = document.getElementById('right-status');

    if (amIPlaying) {
      infoBar.innerText = t('telepati_your_turn');
      infoBar.style.backgroundColor = '#27ae60';
      inpArea.classList.remove('hidden');
      specL.classList.add('hidden');
      specR.classList.add('hidden');
      leftStatus.classList.remove('hidden');
      rightStatus.classList.remove('hidden');
      leftStatus.innerText = '...';
      rightStatus.innerText = t('writing');

      const inp = document.getElementById('wordInput');
      inp.disabled = false;
      document.getElementById('sendWordBtn').disabled = false;
      inp.value = '';
      inp.focus();

      if (iamP2) {
        document.getElementById('leftName').innerText = data.p2.username;
        document.getElementById('rightName').innerText = data.p1.username;
        p1.className = `game-panel panel-${data.p2.gender}`;
        p2.className = `game-panel panel-${data.p1.gender}`;
      }
    } else {
      infoBar.innerText = `${data.p1.username} & ${data.p2.username} ${t('playing')}`;
      infoBar.style.backgroundColor = '#34495e';
      inpArea.classList.add('hidden');
      specL.classList.remove('hidden');
      specR.classList.remove('hidden');
      leftStatus.classList.add('hidden');
      rightStatus.classList.add('hidden');
      specL.innerText = '🤔';
      specR.innerText = '🤔';
    }
  });

  socket.on('partnerSubmitted', () => {
    if (passPlayActive && _ppCurrentPlayer === 'p1') {
      _ppCurrentPlayer = 'p2';
      const gameType = window._currentGameType;
      passPlaySwitch(passPlayP2Name, () => {
        if (gameType === 'isimSehir') {
          _isimSehirSubmitted = false;
          ['isim', 'sehir', 'hayvan'].forEach((c) => {
            const inp = document.getElementById('isInput-' + c);
            if (inp) { inp.disabled = false; inp.value = ''; }
          });
          const btn = document.getElementById('isSendAllBtn');
          if (btn) btn.disabled = false;
          document.getElementById('is-left-status').innerText = '...';
          const nameEl = document.getElementById('isLeftName');
          if (nameEl) nameEl.innerText = passPlayP2Name;
          startTimer(window._roundTime, 'is-timer');
        } else {
          const inp = document.getElementById('wordInput');
          if (inp) { inp.disabled = false; inp.value = ''; inp.focus(); }
          const btn = document.getElementById('sendWordBtn');
          if (btn) btn.disabled = false;
          document.getElementById('left-status').innerText = '...';
          document.getElementById('right-status').innerText = t('writing');
          const nameEl = document.getElementById('leftName');
          if (nameEl) nameEl.innerText = passPlayP2Name;
          startTimer(window._roundTime);
        }
      });
      return;
    }

    if (amIPlaying) {
      SoundManager.play('notify');
      if (window._currentGameType === 'isimSehir') {
        document.getElementById('is-right-status').innerText = t('submitted');
      } else {
        const rs = document.getElementById('right-status');
        rs.classList.remove('typing-live-pulse');
        rs.innerText = t('submitted');
      }
    }
  });

  socket.on('revealOneMove', (data) => {
    if (!amIPlaying) {
      const el = window._currentGameType === 'isimSehir'
        ? (data.slot === 'p1' ? document.getElementById('is-spectator-left') : document.getElementById('is-spectator-right'))
        : (data.slot === 'p1' ? document.getElementById('spectator-view-left') : document.getElementById('spectator-view-right'));
      if (el) el.innerText = data.word;
    }
  });

  socket.on('spectatorUpdate', (res) => {
    clearInterval(timerInterval);
    const div = document.createElement('div');
    div.className = res.match ? 'log-item log-success' : 'log-item log-fail';
    div.innerHTML = `${escapeHtml(res.p1Word)} - ${escapeHtml(res.p2Word)} ${res.match ? '✅' : '❌'}`;

    document.getElementById('game-log').prepend(div);
    const lName = document.getElementById('leftName').innerText;
    const rName = document.getElementById('rightName').innerText;
    const myWord = window._iamP2 ? res.p2Word : res.p1Word;
    const partnerWord = window._iamP2 ? res.p1Word : res.p2Word;

    if (!amIPlaying) {
      document.getElementById('spectator-view-left').innerText = res.p1Word;
      document.getElementById('spectator-view-right').innerText = res.p2Word;
      showMatchOverlay(lName, rName, res.p1Word, res.p2Word, res.match, () => {
        if (!res.match) startTimer(window._roundTime);
      });
    } else {
      document.getElementById('left-status').innerText = myWord;
      document.getElementById('right-status').innerText = partnerWord;
      showMatchOverlay(lName, rName, myWord, partnerWord, res.match, () => {
        if (!res.match) {
          if (passPlayActive) {
            _ppCurrentPlayer = 'p1';
            document.getElementById('leftName').innerText = passPlayP1Name;
          }
          const inp = document.getElementById('wordInput');
          inp.value = '';
          inp.disabled = false;
          document.getElementById('sendWordBtn').disabled = false;
          inp.focus();
          document.getElementById('left-status').innerText = t('retry');
          document.getElementById('right-status').innerText = t('writing');
          startTimer(window._roundTime);
        }
      });
    }
  });

  socket.on('updateScoreboard', (scores) => {
    renderScoreboard(scores);
  });

  socket.on('levelFinished', () => {
    showAppToast(t('matched'), '🎉', 1600);
  });

  socket.on('roundChanged', (r) => {
    SoundManager.play('roundStart');
    SoundManager.haptic('medium');
    showRoundToast(r);
  });

  socket.on('gameOver', (msg) => {
    SoundManager.play('gameOver');
    SoundManager.haptic('heavy');
    const rematchBtn = (!passPlayActive && currentRoom)
      ? `<div style="margin-top:16px"><button type="button" class="rematch-cta-btn" onclick="triggerRematch()">🔄 ${t('btn_rematch_now')}</button></div>`
      : '';
    Swal.fire({
      title: t('finished'),
      html: `<div style="font-size:1.05rem">${escapeHtml(msg)}</div>${rematchBtn}`,
      confirmButtonText: t('btn_ok'),
    });
  });

  socket.on('telepatiGameOver', (data) => {
    clearInterval(timerInterval);
    const iWon = data.winnerIds && data.winnerIds.includes(myPlayerId);
    const rematchBtn = !passPlayActive
      ? `<div style="margin-top:14px"><button type="button" class="rematch-cta-btn" onclick="triggerRematch()">🔄 ${t('btn_rematch_now')}</button></div>`
      : '';

    if (iWon) {
      SoundManager.play('win');
      SoundManager.haptic('heavy');
      if (typeof confetti === 'function') {
        confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
        setTimeout(() => confetti({ particleCount: 80, spread: 60, origin: { y: 0.5 } }), 500);
      }
      Swal.fire({
        title: t('you_won'),
        html: `<div style="font-size:1.2rem;margin:10px 0">
          <strong>${escapeHtml(data.winnerP1)} & ${escapeHtml(data.winnerP2)}</strong>
        </div>
        <div style="font-size:2.5rem;margin:10px 0">🎉🥳🎊</div>
        <div style="color:#27ae60;font-weight:bold">${data.lastStanding ? t('last_standing') : t('least_errors')}</div>${rematchBtn}`,
        confirmButtonColor: '#27ae60',
        confirmButtonText: t('great_job'),
      });
    } else {
      SoundManager.play('gameOver');
      SoundManager.haptic('medium');
      Swal.fire({
        title: t('you_lost'),
        html: `<div style="font-size:1rem;margin:10px 0">
          ${t('winner_prefix')}<strong>${escapeHtml(data.winnerTeam)}</strong>
        </div>
        <div style="font-size:1rem">${escapeHtml(data.winnerP1)} & ${escapeHtml(data.winnerP2)} ${t('winner_suffix')}</div>
        <div style="font-size:2rem;margin:10px 0">😤</div>
        <div style="color:#e67e22;font-weight:bold">${t('next_time')}</div>${rematchBtn}`,
        confirmButtonColor: '#e74c3c',
        confirmButtonText: t('btn_retry'),
      });
    }
  });

  socket.on('backToSelect', (data) => {
    clearInterval(timerInterval);
    if (_bbTimerInterval) { clearInterval(_bbTimerInterval); _bbTimerInterval = null; }
    if (_duelTimerInterval) { clearInterval(_duelTimerInterval); _duelTimerInterval = null; }
    Swal.close();
    document.getElementById('scoreboard-panel').style.display = 'none';
    const lockEl = document.getElementById('passplay-lock');
    if (lockEl) lockEl.style.display = 'none';

    if (passPlayActive) {
      resetPassPlayState();
      leaveCurrentRoom();
      currentRoom = null;
      sessionStorage.removeItem('duoduels_room');
      showScreen('passplaySetup');
      return;
    }

    if (data.hostId && myPlayerId === data.hostId) {
      showScreen('gameSelect');
      pendingRoomData = {
        username: userProfile ? userProfile.username : 'Kurucu',
        gender: userProfile ? userProfile.gender : 'male',
        isUpdatingExistingRoom: true,
      };
      if (data.gameMode) selectMode(data.gameMode);

      const container = document.getElementById('select-players-container');
      const box = document.getElementById('select-players-box');
      if (container && box && data.players) {
        box.innerHTML = '';
        data.players.forEach((p) => {
          const icon = p.gender === 'female' ? '👩' : '👨';
          const cls = p.gender === 'female' ? 'spec-female' : 'spec-male';
          const span = document.createElement('span');
          span.className = cls;
          span.innerText = `${icon} ${p.username}`;
          box.appendChild(span);
        });
        container.classList.remove('hidden');
      }
    } else {
      showScreen('waiting');
      document.getElementById('displayRoomCode').innerText = currentRoom;
    }
  });

  // --- İSİM ŞEHİR SOCKET ---
  socket.on('isimSehirStart', (data) => {
    window._currentGameType = 'isimSehir';
    showScreen('isimSehir');
    window._roundTime = data.roundTime || 10;
    window._totalRounds = data.roundCount || 5;

    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('score_wins');
    document.getElementById('is-round-display').innerText = `${t('round_label')} 1 / ${window._totalRounds}`;

    if (data.firstPair) {
      const p1El = document.getElementById('is-left-panel');
      const p2El = document.getElementById('is-right-panel');
      const iamP2 = myPlayerId === data.firstPair.p2.id;
      const leftP = iamP2 ? data.firstPair.p2 : data.firstPair.p1;
      const rightP = iamP2 ? data.firstPair.p1 : data.firstPair.p2;
      document.getElementById('isLeftName').innerText = leftP.username;
      document.getElementById('isRightName').innerText = rightP.username;
      p1El.className = `game-panel panel-${leftP.gender}`;
      p2El.className = `game-panel panel-${rightP.gender}`;
    }

    showAppToast(t('is_starting'), '🔤', 1500);
    ensureGameInputListeners();
  });

  socket.on('letterSelected', (data) => {
    letterAnimationDone = false;
    currentTargetLetter = data.letter;

    animateLetter(data.letter, () => {
      letterAnimationDone = true;
      if (pendingCategoryData) {
        startTimer(
          pendingCategoryData.roundTime || window._roundTime,
          'is-timer',
          pendingCategoryData.phaseEndsAt,
          pendingCategoryData.serverNow
        );
        pendingCategoryData = null;
      }
    });

    if (data.currentRound) {
      document.getElementById('is-round-display').innerText =
        `${t('round_label')} ${data.currentRound} / ${data.totalRounds || window._totalRounds}`;
    }
  });

  socket.on('categoryStart', (data) => {
    pendingCategoryData = data;
    if (letterAnimationDone) startTimer(window._roundTime, 'is-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('allCategoriesStart', (data) => {
    pendingCategoryData = data;
    currentTargetLetter = data.letter || currentTargetLetter;
    _isimSehirSubmitted = false;
    if (passPlayActive) _ppCurrentPlayer = 'p1';

    const iamP1 = myPlayerId === data.p1.id;
    const iamP2 = myPlayerId === data.p2.id;
    amIPlaying = iamP1 || iamP2;
    window._iamP2 = iamP2;

    document.querySelectorAll('.cat-tab').forEach((tab) => tab.classList.add('cat-active'));
    document.getElementById('is-game-log').innerHTML = '';

    const infoBar = document.getElementById('isimSehir-turn-info');
    const allInputs = document.getElementById('is-all-inputs');
    const specArea = document.getElementById('is-spectator-area');

    const leftP = iamP2 ? data.p2 : data.p1;
    const rightP = iamP2 ? data.p1 : data.p2;
    document.getElementById('isLeftName').innerText = leftP.username;
    document.getElementById('isRightName').innerText = rightP.username;
    document.getElementById('is-left-panel').className = `game-panel panel-${leftP.gender}`;
    document.getElementById('is-right-panel').className = `game-panel panel-${rightP.gender}`;

    if (amIPlaying) {
      infoBar.innerText = t('is_fill_all');
      infoBar.style.backgroundColor = '#27ae60';
      allInputs.classList.remove('hidden');
      specArea.classList.add('hidden');

      ['isim', 'sehir', 'hayvan'].forEach((c) => {
        const inp = document.getElementById('isInput-' + c);
        inp.value = '';
        inp.disabled = false;
        inp.placeholder = data.letter + '...';
        const handler = function () {
          const typed = inp.value.toLocaleUpperCase('tr-TR');
          if (typed.length > 0 && currentTargetLetter && typed.charAt(0) !== currentTargetLetter) {
            inp.value = '';
            inp.classList.add('pic-guess-wrong');
            setTimeout(() => inp.classList.remove('pic-guess-wrong'), 400);
          }
        };
        if (inp._letterHandler) inp.removeEventListener('input', inp._letterHandler);
        inp.addEventListener('input', handler);
        inp._letterHandler = handler;
      });
      document.getElementById('isSendAllBtn').disabled = false;
      document.getElementById('is-left-status').innerText = '...';
      document.getElementById('isInput-isim').focus();
    } else {
      infoBar.innerText = `${data.p1.username} & ${data.p2.username} ${t('playing')}`;
      infoBar.style.backgroundColor = '#34495e';
      allInputs.classList.add('hidden');
      specArea.classList.remove('hidden');
      document.getElementById('is-spectator-left').innerText = '🤔';
      document.getElementById('is-spectator-right').innerText = '🤔';
      document.getElementById('is-right-status').innerText = t('writing');
    }

    if (letterAnimationDone) {
      pendingCategoryData = null;
      startTimer(data.roundTime || window._roundTime, 'is-timer', data.phaseEndsAt, data.serverNow);
    }
  });

  socket.on('isimSehirResult', (res) => {
    clearInterval(timerInterval);
    SoundManager.play(res.accepted ? 'correct' : 'wrong');
    SoundManager.haptic(res.accepted ? 'light' : 'medium');
    addIsimSehirLogItem(res);
  });

  socket.on('isimSehirAllResults', (data) => {
    clearInterval(timerInterval);
    const results = data.results || [];
    const p1 = data.p1;
    const p2 = data.p2;

    function showNext(index) {
      if (index >= results.length) return;
      const res = results[index];
      addIsimSehirLogItem(res);

      const leftName = amIPlaying && window._iamP2 ? p2.username : p1.username;
      const rightName = amIPlaying && window._iamP2 ? p1.username : p2.username;
      const leftWord = amIPlaying && window._iamP2 ? res.p2Word : res.p1Word;
      const rightWord = amIPlaying && window._iamP2 ? res.p1Word : res.p2Word;

      showMatchOverlay(leftName, rightName, leftWord, rightWord, res.match, () => showNext(index + 1), res.category);
    }
    showNext(0);
  });

  socket.on('isimSehirGameOver', (msg) => {
    SoundManager.play('gameOver');
    Swal.fire({ title: t('finished'), text: msg });
  });

  // --- PICTIONARY SOCKET ---
  socket.on('pictionaryStart', (data) => {
    window._currentGameType = 'pictionary';
    showScreen('pictionary');
    window._roundTime = 45;
    window._totalRounds = data.roundCount || 5;

    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('pic_first_guess');
    document.getElementById('pic-round-display').innerText = `${t('round_label')} 1 / ${window._totalRounds}`;

    initPictionaryCanvas();
    ensureGameInputListeners();
    showAppToast(t('pic_starting'), '🎨', 1500);
  });

  socket.on('pictionaryRound', (data) => {
    document.getElementById('pic-round-display').innerText = `${t('round_label')} ${data.round} / ${data.totalRounds}`;
    document.getElementById('pic-game-log').innerHTML = '';
    resetPictionaryCanvasSurface();

    const canvas = document.getElementById('pic-canvas');
    const amDrawer = myPlayerId === data.drawerId;
    const amGuesser = data.gameMode === 'tek'
      ? (!amDrawer && data.guesserId === myPlayerId)
      : (myPlayerId === data.guesserId);

    picIsDrawer = amDrawer;
    amIPlaying = amDrawer || amGuesser;

    const infoBar = document.getElementById('pic-turn-info');
    const wordDisplay = document.getElementById('pic-word-display');
    const leftTools = document.getElementById('pic-left-tools');
    const colorBar = document.getElementById('pic-color-bar');
    const guessArea = document.getElementById('pic-guess-area');

    selectTool('pen');

    if (amDrawer) {
      infoBar.innerText = data.gameMode === 'tek'
        ? t('pic_draw_everyone')
        : `${t('pic_draw')} ${data.drawerName} ${t('pic_you_drawing')}`;
      infoBar.style.backgroundColor = '#e67e22';
      wordDisplay.classList.remove('hidden');
      wordDisplay.innerText = `${t('pic_word')} ${data.word}`;
      leftTools.classList.remove('hidden');
      colorBar.classList.remove('hidden');
      guessArea.classList.add('hidden');
      canvas.style.cursor = 'crosshair';
    } else if (amGuesser) {
      infoBar.innerText = `${t('pic_guess')} ${data.drawerName} ${t('pic_drawing')}`;
      infoBar.style.backgroundColor = '#27ae60';
      if (data.hintMask) {
        wordDisplay.classList.remove('hidden');
        wordDisplay.innerText = `${t('pic_hint_label')} ${data.hintMask}`;
      } else {
        wordDisplay.classList.add('hidden');
      }
      leftTools.classList.add('hidden');
      colorBar.classList.add('hidden');
      guessArea.classList.remove('hidden');
      canvas.style.cursor = 'default';
      const inp = document.getElementById('pic-guess-input');
      inp.disabled = false;
      document.getElementById('pic-guess-btn').disabled = false;
      inp.value = '';
      inp.focus();
    } else {
      infoBar.innerText = data.guesserName
        ? `${data.drawerName} ${t('pic_drawing')}, ${data.guesserName} ${t('pic_guessing')}`
        : `${data.drawerName} ${t('pic_drawing')}`;
      infoBar.style.backgroundColor = '#34495e';
      wordDisplay.classList.add('hidden');
      leftTools.classList.add('hidden');
      colorBar.classList.add('hidden');
      guessArea.classList.add('hidden');
      canvas.style.cursor = 'default';
    }

    startTimer(data.roundTime || 45, 'pic-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('pictionaryHint', (data) => {
    if (!data || !data.mask || picIsDrawer) return;
    const wordDisplay = document.getElementById('pic-word-display');
    if (wordDisplay) {
      wordDisplay.classList.remove('hidden');
      wordDisplay.innerText = `${t('pic_hint_label')} ${data.mask}`;
      SoundManager.play('notify');
    }
  });

  socket.on('pictionaryCloseGuess', () => {
    SoundManager.play('notify');
    SoundManager.haptic('light');
    const inp = document.getElementById('pic-guess-input');
    if (inp) {
      inp.classList.add('pic-guess-close');
      setTimeout(() => inp.classList.remove('pic-guess-close'), 800);
    }
    showAppToast(t('pic_close_guess'), '🔥', 2000);
  });

  socket.on('drawData', (data) => {
    if (!data) return;
    if (data.clear) {
      resetPictionaryCanvasSurface();
      return;
    }
    if (!picCtx) initPictionaryCanvas();
    if (data.type === 'shape') {
      drawShape(data.shape, data.x1, data.y1, data.x2, data.y2, data.color, data.thickness);
    } else {
      drawLine(data.x1, data.y1, data.x2, data.y2, data.color, data.thickness);
    }
  });

  socket.on('pictionaryWrongGuess', (data) => {
    if (amIPlaying && !picIsDrawer) {
      const inp = document.getElementById('pic-guess-input');
      inp.classList.add('pic-guess-wrong');
      setTimeout(() => inp.classList.remove('pic-guess-wrong'), 400);
    }
    const div = document.createElement('div');
    div.className = 'log-item log-fail';
    div.innerHTML = `${escapeHtml(data.guesserName)}: "${escapeHtml(data.guess)}" ❌`;
    document.getElementById('pic-game-log').prepend(div);
  });

  socket.on('pictionaryCorrect', (data) => {
    SoundManager.play('correct');
    SoundManager.haptic('medium');
    const div = document.createElement('div');
    div.className = 'log-item log-success';
    div.innerHTML = `${escapeHtml(data.teamName)} ${t('pic_correct')} +${data.points}${t('points_suffix')} (${data.order}. ${t('pic_order')})`;
    document.getElementById('pic-game-log').prepend(div);

    if (data.gameMode === 'tek') {
      if (data.guesserId === myPlayerId) {
        document.getElementById('pic-guess-input').disabled = true;
        document.getElementById('pic-guess-btn').disabled = true;
        showAppToast(`${t('pic_correct_title')} +${data.points}${t('points_suffix')}`, '🎉', 1800);
      }
    } else {
      clearInterval(timerInterval);
      if (amIPlaying) {
        document.getElementById('pic-guess-area').classList.add('hidden');
        showAppToast(`${t('pic_correct_title')} +${data.points}${t('points_suffix')}`, '🎉', 1800);
      }
    }
  });

  socket.on('pictionaryRoundEnd', (data) => {
    clearInterval(timerInterval);
    const wordDisplay = document.getElementById('pic-word-display');
    wordDisplay.classList.remove('hidden');
    wordDisplay.innerText = `${t('pic_answer')} ${data.word}`;
    document.getElementById('pic-left-tools').classList.add('hidden');
    document.getElementById('pic-color-bar').classList.add('hidden');
    document.getElementById('pic-guess-area').classList.add('hidden');
    picIsDrawer = false;
  });

  socket.on('pictionaryGameOver', (msg) => {
    SoundManager.play('gameOver');
    SoundManager.haptic('heavy');
    Swal.fire({ title: t('finished'), text: msg });
  });

  // --- TABU SOCKET ---
  socket.on('tabuStart', (data) => {
    window._currentGameType = 'tabu';
    showScreen('tabu');
    window._roundTime = data.roundTime || 60;
    window._totalRounds = data.roundCount || 5;

    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('tabu_most_words');
    document.getElementById('tabu-round-display').innerText = `${t('round_label')} 1 / ${window._totalRounds}`;

    showAppToast(t('tabu_starting'), '🚫', 1500);
  });

  socket.on('tabuTurn', (data) => {
    document.getElementById('tabu-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.totalRounds}`;
    document.getElementById('tabu-game-log').innerHTML = '';

    const infoBar = document.getElementById('tabu-turn-info');
    const cardEl = document.getElementById('tabu-card');
    const guesserWaiting = document.getElementById('tabu-guesser-waiting');
    const controls = document.getElementById('tabu-controls');

    _setTabuPassCount(data.passesLeft != null ? data.passesLeft : 3);

    // Pass & Play Tabu: whoever's turn it is to describe holds the phone!
    if (passPlayActive && data.describer) {
      amIPlaying = true;
      tabuRole = 'describer';
      infoBar.innerText = `${data.describer.username} • ${t('pic_describe')} (${data.guesser.username} ${t('pic_will_guess')})`;
      infoBar.style.backgroundColor = '#e67e22';
      cardEl.classList.remove('hidden');
      guesserWaiting.classList.add('hidden');
      controls.classList.remove('hidden');
      _setTabuButtonsEnabled(true);
      startTimer(data.roundTime, 'tabu-timer', data.phaseEndsAt, data.serverNow);
      return;
    }

    if (data.gameMode === 'team') {
      const amDescriber = myPlayerId === data.describer.id;
      const amGuesser = (data.guesserIds || []).includes(myPlayerId);
      amIPlaying = amDescriber || amGuesser;
      const teamName = data.teamName || '';

      if (amDescriber) {
        tabuRole = 'describer';
        infoBar.innerText = `${teamName} • ${t('pic_describe')}`;
        infoBar.style.backgroundColor = data.teamColor || '#e67e22';
        cardEl.classList.remove('hidden');
        guesserWaiting.classList.add('hidden');
        controls.classList.remove('hidden');
        _setTabuButtonsEnabled(true);
      } else if (amGuesser) {
        tabuRole = 'guesser';
        infoBar.innerText = `${teamName} • ${t('pic_guess')} (${data.describer.username})`;
        infoBar.style.backgroundColor = '#27ae60';
        cardEl.classList.add('hidden');
        guesserWaiting.classList.remove('hidden');
        controls.classList.add('hidden');
      } else {
        tabuRole = 'spectator';
        infoBar.innerText = `${teamName} ${t('tabu_describing')} 👀`;
        infoBar.style.backgroundColor = '#34495e';
        cardEl.classList.remove('hidden');
        guesserWaiting.classList.add('hidden');
        controls.classList.add('hidden');
      }

      startTimer(data.roundTime, 'tabu-timer', data.phaseEndsAt, data.serverNow);
      return;
    }

    const amDescriber = myPlayerId === data.describer.id;
    const amGuesser = myPlayerId === data.guesser.id;
    amIPlaying = amDescriber || amGuesser;

    if (amDescriber) {
      tabuRole = 'describer';
      infoBar.innerText = `${t('pic_describe')} ${data.guesser.username} ${t('pic_will_guess')}`;
      infoBar.style.backgroundColor = '#e67e22';
      cardEl.classList.remove('hidden');
      guesserWaiting.classList.add('hidden');
      controls.classList.remove('hidden');
      _setTabuButtonsEnabled(true);
    } else if (amGuesser) {
      tabuRole = 'guesser';
      infoBar.innerText = `${t('pic_guess')} ${data.describer.username} ${t('tabu_describing')}`;
      infoBar.style.backgroundColor = '#27ae60';
      cardEl.classList.add('hidden');
      guesserWaiting.classList.remove('hidden');
      controls.classList.add('hidden');
    } else {
      tabuRole = 'spectator';
      infoBar.innerText = `${data.describer.username} ${t('tabu_describing')}, ${data.guesser.username} ${t('pic_guessing')}`;
      infoBar.style.backgroundColor = '#34495e';
      cardEl.classList.remove('hidden');
      guesserWaiting.classList.add('hidden');
      controls.classList.add('hidden');
    }

    startTimer(data.roundTime, 'tabu-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('tabuNewWord', (data) => {
    document.getElementById('tabu-main-word').innerText = data.word;
    document.getElementById('tabu-f1').innerText = data.forbidden[0];
    document.getElementById('tabu-f2').innerText = data.forbidden[1];
    document.getElementById('tabu-f3').innerText = data.forbidden[2];
    document.getElementById('tabu-f4').innerText = data.forbidden[3];
    document.getElementById('tabu-f5').innerText = data.forbidden[4];
  });

  socket.on('tabuNewRound', () => {
    if (tabuRole === 'describer') _setTabuButtonsEnabled(true);
  });

  socket.on('tabuCorrect', (data) => {
    const streakTag = data.streak && data.streak >= 2 ? ` 🔥${data.streak}x` : '';
    const logDiv = document.createElement('div');
    logDiv.className = 'log-item log-success';
    logDiv.innerHTML = `${escapeHtml(data.teamName)}: "${escapeHtml(data.word)}" ✅ +1${streakTag}`;
    document.getElementById('tabu-game-log').prepend(logDiv);

    if (data.streak && data.streak >= 3) {
      showAppToast(`${data.streak}x ${t('tabu_streak')}`, '🔥', 1600);
    }
  });

  socket.on('tabuWrong', (data) => {
    const logDiv = document.createElement('div');
    logDiv.className = 'log-item log-fail';
    logDiv.innerHTML = `✗ "${escapeHtml(data.word)}" ${t('tabu_skipped') || 'atlandı'}`;
    document.getElementById('tabu-game-log').prepend(logDiv);
  });

  socket.on('tabuPassed', (data) => {
    const logDiv = document.createElement('div');
    logDiv.className = 'log-item log-neutral';
    logDiv.innerHTML = `⏭ "${escapeHtml(data.word)}" - ${t('tabu_pass') || 'Pas'}`;
    document.getElementById('tabu-game-log').prepend(logDiv);
    if (typeof data.passesLeft === 'number') _setTabuPassCount(data.passesLeft);
  });

  socket.on('tabuTurnEnd', (data) => {
    clearInterval(timerInterval);
    const logDiv = document.createElement('div');
    logDiv.className = 'log-item';
    logDiv.innerHTML = `⏰ ${escapeHtml(data.teamName)}: ${data.score}${t('points_suffix')}`;
    document.getElementById('tabu-game-log').prepend(logDiv);

    document.getElementById('tabu-card').classList.add('hidden');
    document.getElementById('tabu-guesser-waiting').classList.add('hidden');
    document.getElementById('tabu-controls').classList.add('hidden');
    _setTabuButtonsEnabled(false);
  });

  socket.on('tabuGameOver', (msg) => {
    SoundManager.play('gameOver');
    SoundManager.haptic('heavy');
    Swal.fire({ title: t('finished'), text: msg });
  });

  // --- IMPOSTER SOCKET ---
  socket.on('imposterStart', (data) => {
    window._currentGameType = 'imposter';
    showScreen('imposter');
    window._roundTime = data.roundTime || 60;
    window._totalRounds = data.roundCount || 5;
    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('score_wins');
    document.getElementById('imposter-round-display').innerText = `${t('round_label')} 1 / ${window._totalRounds}`;

    ensureGameInputListeners();
    showAppToast(t('imp_starting'), '🕵️', 1500);
  });

  socket.on('imposterRound', (data) => {
    amIPlaying = !data.isSpectator;
    imposterIsMe = !!data.isImposter;
    document.getElementById('imposter-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.totalRounds}`;
    document.getElementById('imposter-game-log').innerHTML = '';
    document.getElementById('imposter-answers').classList.add('hidden');
    document.getElementById('imposter-answers').innerHTML = '';
    document.getElementById('imposter-vote-area').classList.add('hidden');

    const inp = document.getElementById('imposterWordInput');
    inp.disabled = false;
    inp.value = '';
    document.getElementById('imposterSendBtn').disabled = false;
    document.getElementById('imposter-input-area').classList.remove('hidden');
    document.getElementById('imposter-submitted-list').classList.add('hidden');
    document.getElementById('imposter-submitted-list').innerHTML = '';

    const phaseLabel = document.getElementById('imposter-phase-label');
    phaseLabel.classList.remove('hidden');
    phaseLabel.innerText = t('imp_write_round1');

    const hintEl = document.getElementById('imposter-hint');

    if (data.isSpectator) {
      document.getElementById('imposter-turn-info').innerText = t('imp_watching');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#34495e';
      document.getElementById('imposter-title').innerText = t('imp_word');
      document.getElementById('imposter-main-word').innerText = data.word || '???';
      hintEl.classList.add('hidden');
      document.getElementById('imposter-input-area').classList.add('hidden');
      document.getElementById('imposter-screen').style.background = '';
      startTimer(data.roundTime, 'imposter-timer', data.phaseEndsAt, data.serverNow);
      return;
    }

    if (data.isImposter) {
      document.getElementById('imposter-turn-info').innerText = t('imp_you_impostor');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#e74c3c';
      document.getElementById('imposter-screen').style.background = 'linear-gradient(135deg, #e74c3c22, #c0392b22)';
      document.getElementById('imposter-title').innerText = '🕵️ ' + t('imp_impostor');
      document.getElementById('imposter-main-word').innerText = '???';
      hintEl.classList.remove('hidden');
      hintEl.innerText = `${t('imp_hint')} ${data.hint}`;
    } else {
      document.getElementById('imposter-turn-info').innerText = t('imp_write_clue');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#27ae60';
      document.getElementById('imposter-screen').style.background = '';
      document.getElementById('imposter-title').innerText = t('imp_word');
      document.getElementById('imposter-main-word').innerText = data.word;
      hintEl.classList.add('hidden');
    }

    inp.focus();
    startTimer(data.roundTime, 'imposter-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('imposterPlayerSubmitted', (data) => {
    const list = document.getElementById('imposter-submitted-list');
    list.classList.remove('hidden');
    const span = document.createElement('div');
    span.className = 'imposter-submitted-item';
    const progressSuffix = data.totalCount ? ` (${data.submittedCount}/${data.totalCount})` : '';
    span.innerText = `✅ ${data.username} ${t('imp_submitted')}${progressSuffix}`;
    list.appendChild(span);
  });

  socket.on('imposterPhaseResults', (data) => {
    clearInterval(timerInterval);
    document.getElementById('imposter-input-area').classList.add('hidden');
    document.getElementById('imposter-submitted-list').classList.add('hidden');
    document.getElementById('imposter-timer').innerText = '';

    const answersEl = document.getElementById('imposter-answers');
    answersEl.classList.remove('hidden');

    if (data.phase === 'write1') {
      answersEl.innerHTML = '<h4>' + t('imp_round1') + '</h4>';
      (data.results || []).forEach((r) => {
        const div = document.createElement('div');
        div.className = 'imposter-answer-item';
        div.innerText = `${r.username}: "${r.word}"`;
        answersEl.appendChild(div);
      });
      document.getElementById('imposter-turn-info').innerText = t('imp_answers_revealed') + ' ' + t('imp_round2_prep');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#8e44ad';
    } else if (data.phase === 'write2') {
      answersEl.innerHTML = '<h4>' + t('imp_round1') + '</h4>';
      (data.results1 || []).forEach((r) => {
        const div = document.createElement('div');
        div.className = 'imposter-answer-item';
        div.innerText = `${r.username}: "${r.word}"`;
        answersEl.appendChild(div);
      });
      const h2 = document.createElement('h4');
      h2.innerText = t('imp_round2');
      h2.style.marginTop = '12px';
      answersEl.appendChild(h2);
      (data.results2 || []).forEach((r) => {
        const div = document.createElement('div');
        div.className = 'imposter-answer-item';
        div.innerText = `${r.username}: "${r.word}"`;
        answersEl.appendChild(div);
      });
      document.getElementById('imposter-turn-info').innerText = t('imp_answers_revealed') + ' ' + t('imp_vote_prep');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#8e44ad';
    }
  });

  socket.on('imposterPhase2Start', (data) => {
    document.getElementById('imposter-phase-label').innerText = t('imp_write_round2');
    document.getElementById('imposter-submitted-list').classList.add('hidden');
    document.getElementById('imposter-submitted-list').innerHTML = '';

    if (!amIPlaying) {
      document.getElementById('imposter-input-area').classList.add('hidden');
      startTimer(data.roundTime, 'imposter-timer', data.phaseEndsAt, data.serverNow);
      return;
    }

    const inp = document.getElementById('imposterWordInput');
    inp.disabled = false;
    inp.value = '';
    document.getElementById('imposterSendBtn').disabled = false;
    document.getElementById('imposter-input-area').classList.remove('hidden');

    if (imposterIsMe) {
      document.getElementById('imposter-turn-info').innerText = t('imp_round2_impostor');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#e74c3c';
    } else {
      document.getElementById('imposter-turn-info').innerText = t('imp_round2_normal');
      document.getElementById('imposter-turn-info').style.backgroundColor = '#27ae60';
    }

    inp.focus();
    startTimer(data.roundTime, 'imposter-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('imposterVoteStart', (data) => {
    document.getElementById('imposter-input-area').classList.add('hidden');
    document.getElementById('imposter-submitted-list').classList.add('hidden');
    document.getElementById('imposter-submitted-list').innerHTML = '';
    document.getElementById('imposter-phase-label').innerText = t('imp_vote_phase');

    document.getElementById('imposter-turn-info').innerText = amIPlaying ? t('imp_vote_prompt') : t('imp_watching');
    document.getElementById('imposter-turn-info').style.backgroundColor = amIPlaying ? '#e67e22' : '#34495e';

    const voteArea = document.getElementById('imposter-vote-area');
    const voteList = document.getElementById('imposter-vote-list');
    voteList.innerHTML = '';

    if (amIPlaying) {
      voteArea.classList.remove('hidden');
      (data.players || []).forEach((p) => {
        if (p.playerId === myPlayerId) return;
        const btn = document.createElement('button');
        btn.className = 'imposter-vote-btn';
        btn.dataset.pid = p.playerId;
        btn.innerText = p.username;
        btn.onclick = () => sendImposterVote(p.playerId);
        voteList.appendChild(btn);
      });
    } else {
      voteArea.classList.add('hidden');
    }

    startTimer(data.roundTime || 30, 'imposter-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('imposterPlayerVoted', (data) => {
    const list = document.getElementById('imposter-submitted-list');
    list.classList.remove('hidden');
    const span = document.createElement('div');
    span.className = 'imposter-submitted-item';
    const progressSuffix = data.totalCount ? ` (${data.votedCount}/${data.totalCount})` : '';
    span.innerText = `🗳️ ${data.username} ${t('imp_voted')}${progressSuffix}`;
    list.appendChild(span);
  });

  socket.on('imposterVoteResult', (data) => {
    clearInterval(timerInterval);
    document.getElementById('imposter-timer').innerText = '';
    document.getElementById('imposter-vote-area').classList.add('hidden');
    document.getElementById('imposter-submitted-list').classList.add('hidden');
    document.getElementById('imposter-phase-label').classList.add('hidden');

    const infoBar = document.getElementById('imposter-turn-info');
    if (data.imposterCaught) {
      infoBar.innerText = `${t('imp_caught')} 🎉 ${data.imposterName} ${t('imp_was')}`;
      infoBar.style.backgroundColor = '#27ae60';
      SoundManager.play('win');
    } else {
      infoBar.innerText = `${t('imp_won')} 🕵️ ${data.imposterName} ${t('imp_was')}`;
      infoBar.style.backgroundColor = '#e74c3c';
      SoundManager.play('wrong');
    }

    document.getElementById('imposter-title').innerText = t('imp_result');
    document.getElementById('imposter-main-word').innerText = data.secretWord;
    document.getElementById('imposter-hint').classList.add('hidden');
    document.getElementById('imposter-screen').style.background = '';

    const log = document.getElementById('imposter-game-log');
    log.innerHTML = '';

    (data.voteDetails || []).forEach((v) => {
      const div = document.createElement('div');
      const badge = v.isImposter ? ' 🕵️' : '';
      const voteBadge = v.votes > 0 ? ` (${v.votes} ${t('imp_votes')})` : '';
      div.className = v.isImposter ? 'log-item log-fail' : 'log-item log-success';
      div.innerHTML = `${escapeHtml(v.username)}${badge} → ${escapeHtml(v.votedFor)}${voteBadge}`;
      log.appendChild(div);
    });

    if (data.imposterCaught && typeof confetti === 'function') {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
  });

  socket.on('imposterGameOver', (data) => {
    SoundManager.play('gameOver');
    SoundManager.haptic('heavy');
    if (typeof data === 'string') {
      Swal.fire({ title: t('finished'), text: data });
      return;
    }
    const scoresHtml = (data.scores || []).map((s) =>
      `<div style="display:flex;justify-content:space-between;padding:6px 12px;margin:4px 0;background:rgba(255,255,255,0.05);border-radius:8px">
        <span>${escapeHtml(s.username)}</span>
        <span style="font-weight:bold">${s.score} ${t('points_suffix').trim()}</span>
      </div>`
    ).join('');
    Swal.fire({
      title: t('game_over'),
      html: `<div style="padding:10px 0">
        <div style="font-size:1.1rem;margin-bottom:12px">${escapeHtml(data.message)}</div>
        ${scoresHtml}
      </div>`,
    });
  });

  // --- SAYI TAHMİN SOCKET ---
  socket.on('sayiTahminError', (msg) => {
    showAppToast(msg, '⚠️', 2200);
  });

  socket.on('sayiTahminStart', (data) => {
    window._currentGameType = 'sayiTahmin';
    _stDigitCount = data.digitCount || 4;
    showScreen('sayiTahmin');
    window._totalRounds = data.roundCount || 5;
    document.getElementById('scoreboard-panel').style.display = 'none';
    document.getElementById('st-round-display').innerText = `${t('round_label')} 1 / ${window._totalRounds}`;
    document.getElementById('st-game-log').innerHTML = '';

    ensureGameInputListeners();
    showAppToast(`${t('st_title')} (${_stDigitCount} ${t('st_digits')})`, '🔢', 1600);
  });

  socket.on('sayiTahminSecretPhase', (data) => {
    _stSecretSubmitted = false;
    const dc = data.digitCount || _stDigitCount;
    _stDigitCount = dc;
    let iamP1 = myPlayerId === data.p1.id;
    let iamP2 = myPlayerId === data.p2.id;
    if (passPlayActive && iamP1) {
      iamP2 = false;
      _ppCurrentPlayer = 'p1';
      _ppSecretDoneP1 = false;
    }
    amIPlaying = iamP1 || iamP2;

    if (data.currentRound > 1) showRoundToast(data.currentRound);
    document.getElementById('st-round-display').innerText = `${t('round_label')} ${data.currentRound} / ${data.totalRounds}`;

    const infoBar = document.getElementById('st-turn-info');
    const secretArea = document.getElementById('st-secret-area');
    const guessArea = document.getElementById('st-guess-area');
    const historyArea = document.getElementById('st-history');
    const waitArea = document.getElementById('st-wait-area');
    const phaseLabel = document.getElementById('st-phase-label');

    guessArea.classList.add('hidden');
    historyArea.classList.add('hidden');
    waitArea.classList.add('hidden');
    document.getElementById('st-history-left').innerHTML = '';
    document.getElementById('st-history-right').innerHTML = '';
    document.getElementById('st-game-log').innerHTML = '';

    const secretTitle = secretArea.querySelector('h3');
    if (secretTitle) secretTitle.innerText = `${dc} ${t('st_enter_secret')}`;
    const secretDesc = secretArea.querySelector('p');
    if (secretDesc) secretDesc.innerText = `0-9 ${t('st_pick_digits')} ${dc} ${t('st_pick_number')}`;

    if (amIPlaying) {
      const myData = iamP1 ? data.p1 : data.p2;
      window._stMyGender = myData.gender;

      infoBar.innerText = t('st_enter_secret_btn');
      infoBar.style.background = 'var(--theme-gradient)';
      secretArea.classList.remove('hidden');
      phaseLabel.classList.remove('hidden');
      phaseLabel.innerText = `${data.p1.username} vs ${data.p2.username}`;

      const inp = document.getElementById('st-secret-input');
      inp.value = '';
      inp.disabled = false;
      inp.maxLength = dc;
      inp.placeholder = `Örn: ${'123456'.slice(0, dc)}`;
      inp.classList.remove('gender-border-male', 'gender-border-female');
      inp.classList.add(myData.gender === 'female' ? 'gender-border-female' : 'gender-border-male');
      document.getElementById('st-secret-btn').disabled = false;
      document.getElementById('st-secret-status').innerHTML = '';
      inp.focus();
    } else {
      infoBar.innerText = `${data.p1.username} & ${data.p2.username} ${t('st_selecting')}`;
      infoBar.style.background = 'var(--theme-gradient)';
      secretArea.classList.add('hidden');
      phaseLabel.classList.remove('hidden');
      phaseLabel.innerText = `${data.teamName}`;
      waitArea.classList.remove('hidden');
      document.querySelector('#st-wait-area .st-wait-text').innerText = t('st_players_selecting');
    }

    startTimer(data.roundTime || 45, 'st-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('secretSubmitted', () => {
    if (amIPlaying) {
      if (passPlayActive && _ppCurrentPlayer === 'p1') {
        _ppCurrentPlayer = 'p2';
        _stSecretSubmitted = false;
        passPlaySwitch(passPlayP2Name, () => {
          const dc = _stDigitCount;
          document.getElementById('st-turn-info').innerText = t('st_enter_secret_btn');
          document.getElementById('st-secret-area').classList.remove('hidden');
          const inp = document.getElementById('st-secret-input');
          inp.value = '';
          inp.disabled = false;
          inp.maxLength = dc;
          inp.placeholder = `Örn: ${'123456'.slice(0, dc)}`;
          document.getElementById('st-secret-btn').disabled = false;
          document.getElementById('st-secret-status').innerHTML = '';
          inp.focus();
        });
        return;
      }
      document.getElementById('st-secret-status').innerHTML = '<div class="st-waiting-spinner"><span class="hourglass">⏳</span> ' + t('st_waiting') + '</div>';
    }
  });

  socket.on('partnerSecretSubmitted', () => {
    if (amIPlaying && !_stSecretSubmitted) {
      SoundManager.play('notify');
      document.getElementById('st-secret-status').innerHTML = '<div class="st-waiting-spinner"><span class="hourglass">⏳</span> ' + t('st_partner_ready') + '</div>';
    }
  });

  socket.on('sayiTahminGuessStart', (data) => {
    let iamP1 = myPlayerId === data.p1.id;
    let iamP2 = myPlayerId === data.p2.id;
    if (passPlayActive && iamP1) {
      iamP2 = false;
      _ppCurrentPlayer = 'p1';
    }
    amIPlaying = iamP1 || iamP2;

    const infoBar = document.getElementById('st-turn-info');
    const secretArea = document.getElementById('st-secret-area');
    const guessArea = document.getElementById('st-guess-area');
    const historyArea = document.getElementById('st-history');
    const waitArea = document.getElementById('st-wait-area');

    secretArea.classList.add('hidden');
    historyArea.classList.remove('hidden');
    waitArea.classList.add('hidden');

    const leftCol = document.getElementById('st-history-left').parentElement;
    const rightCol = document.getElementById('st-history-right').parentElement;
    leftCol.classList.remove('gender-male', 'gender-female');
    rightCol.classList.remove('gender-male', 'gender-female');

    if (amIPlaying) {
      const myData = iamP1 ? data.p1 : data.p2;
      const opData = iamP1 ? data.p2 : data.p1;
      document.getElementById('st-history-left-title').innerText = myData.username + ' ' + t('st_me');
      document.getElementById('st-history-right-title').innerText = opData.username;
      window._stMyId = myPlayerId;

      leftCol.classList.add(myData.gender === 'female' ? 'gender-female' : 'gender-male');
      rightCol.classList.add(opData.gender === 'female' ? 'gender-female' : 'gender-male');

      infoBar.innerText = `${opData.username} ${t('st_guess_number')}`;
      infoBar.style.background = 'var(--theme-gradient)';
      guessArea.classList.remove('hidden');

      const dc = data.digitCount || _stDigitCount;
      document.getElementById('st-target-label').innerText = `${opData.username} ${t('st_guess_digit')}`;
      const inp = document.getElementById('st-guess-input');
      inp.value = '';
      inp.disabled = false;
      inp.maxLength = dc;
      inp.placeholder = `${dc} haneli tahmin...`;
      inp.classList.remove('gender-border-male', 'gender-border-female');
      inp.classList.add(myData.gender === 'female' ? 'gender-border-female' : 'gender-border-male');
      document.getElementById('st-guess-btn').disabled = false;
      inp.focus();
    } else {
      document.getElementById('st-history-left-title').innerText = data.p1.username;
      document.getElementById('st-history-right-title').innerText = data.p2.username;
      window._stMyId = null;

      leftCol.classList.add(data.p1.gender === 'female' ? 'gender-female' : 'gender-male');
      rightCol.classList.add(data.p2.gender === 'female' ? 'gender-female' : 'gender-male');

      infoBar.innerText = `${data.p1.username} vs ${data.p2.username} - ${t('st_guessing')}`;
      infoBar.style.background = 'var(--theme-gradient)';
      guessArea.classList.add('hidden');
      waitArea.classList.remove('hidden');
      document.querySelector('#st-wait-area .st-wait-text').innerText = t('st_players_guessing');
    }

    startTimer(data.roundTime || 45, 'st-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('sayiTahminGuessWaiting', () => {
    if (!amIPlaying) return;

    if (passPlayActive && _ppCurrentPlayer === 'p1') {
      _ppCurrentPlayer = 'p2';
      passPlaySwitch(passPlayP2Name, () => {
        const dc = _stDigitCount;
        document.getElementById('st-turn-info').innerText = t('st_guess_p1');
        document.getElementById('st-guess-area').classList.remove('hidden');
        const inp = document.getElementById('st-guess-input');
        inp.value = '';
        inp.disabled = false;
        inp.maxLength = dc;
        inp.placeholder = `${dc} haneli tahmin...`;
        document.getElementById('st-guess-btn').disabled = false;
        inp.focus();
      });
      return;
    }

    const infoBar = document.getElementById('st-turn-info');
    infoBar.innerHTML = '<span class="hourglass" style="font-size:1.1rem">⏳</span> ' + t('st_waiting');
    infoBar.style.background = 'var(--theme-gradient-hover)';
  });

  socket.on('sayiTahminPartnerGuessed', () => {
    if (!amIPlaying) return;
    const inp = document.getElementById('st-guess-input');
    if (inp && !inp.disabled) {
      SoundManager.play('notify');
      const infoBar = document.getElementById('st-turn-info');
      infoBar.innerText = '⚡ ' + t('st_opponent_sent');
      infoBar.style.background = 'var(--theme-gradient-hover)';
    }
  });

  socket.on('sayiTahminBothResults', (data) => {
    const dc = (data.p1Result && data.p1Result.digitCount) || _stDigitCount;
    if (data.p1Result) _addGuessToHistory(data.p1Result, dc);
    if (data.p2Result) _addGuessToHistory(data.p2Result, dc);
  });

  socket.on('sayiTahminNextRoundReady', (data) => {
    const roundTime = (data && data.roundTime) || 45;
    startTimer(roundTime, 'st-timer', data && data.phaseEndsAt, data && data.serverNow);

    if (!amIPlaying) return;

    if (passPlayActive) {
      _ppCurrentPlayer = 'p1';
      passPlaySwitch(passPlayP1Name, () => {
        const inp = document.getElementById('st-guess-input');
        inp.disabled = false;
        inp.value = '';
        inp.focus();
        document.getElementById('st-guess-btn').disabled = false;
        const infoBar = document.getElementById('st-turn-info');
        infoBar.innerText = t('st_new_guess');
        infoBar.style.background = 'var(--theme-gradient)';
      });
      return;
    }

    const inp = document.getElementById('st-guess-input');
    inp.disabled = false;
    inp.value = '';
    inp.focus();
    document.getElementById('st-guess-btn').disabled = false;

    const infoBar = document.getElementById('st-turn-info');
    infoBar.innerText = t('st_new_guess');
    infoBar.style.background = 'var(--theme-gradient)';
  });

  socket.on('sayiTahminTie', (data) => {
    clearInterval(timerInterval);
    document.getElementById('st-timer').innerText = '';

    Swal.fire({
      title: `${data.currentRound}. ${t('st_round_tie')}`,
      html: `<div style="padding:15px 0 10px">
        <div style="font-size:3rem;margin-bottom:10px">🤝</div>
        <div style="font-size:0.95rem;color:rgba(255,255,255,0.7);margin-bottom:14px">${t('st_both_guessed').replace('{count}', data.guessCount)}</div>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          <div style="padding:10px 16px;background:rgba(243,156,18,0.15);border:1px solid rgba(243,156,18,0.3);border-radius:12px;flex:1;min-width:100px">
            <span style="font-size:0.7rem;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px">${escapeHtml(data.p1Name)}</span>
            <div style="font-size:1.5rem;font-weight:900;letter-spacing:6px;color:#f39c12;margin-top:4px;font-family:monospace">${escapeHtml(data.p1Secret)}</div>
          </div>
          <div style="padding:10px 16px;background:rgba(243,156,18,0.15);border:1px solid rgba(243,156,18,0.3);border-radius:12px;flex:1;min-width:100px">
            <span style="font-size:0.7rem;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px">${escapeHtml(data.p2Name)}</span>
            <div style="font-size:1.5rem;font-weight:900;letter-spacing:6px;color:#f39c12;margin-top:4px;font-family:monospace">${escapeHtml(data.p2Secret)}</div>
          </div>
        </div>
      </div>`,
      confirmButtonColor: '#f39c12',
      confirmButtonText: t('btn_continue_game'),
      timer: 3300,
      timerProgressBar: true,
    });
  });

  socket.on('sayiTahminWin', (data) => {
    clearInterval(timerInterval);
    document.getElementById('st-timer').innerText = '';
    const iWon = data.winnerId === myPlayerId;

    if (iWon) {
      SoundManager.play('win');
      if (typeof confetti === 'function') confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
    } else {
      SoundManager.play('wrong');
    }

    Swal.fire({
      title: iWon ? t('st_you_won') : `${data.winnerName} ${t('st_player_won')}`,
      html: `<div style="position:relative;padding:20px 0 10px">
        <div style="font-size:3.5rem;margin-bottom:12px;filter:drop-shadow(0 4px 12px rgba(0,0,0,0.3))">${iWon ? '🏆' : '😤'}</div>
        <div style="display:inline-block;background:${iWon ? 'linear-gradient(135deg,#27ae60,#2ecc71)' : 'linear-gradient(135deg,#e74c3c,#c0392b)'};padding:8px 20px;border-radius:30px;margin-bottom:14px">
          <span style="font-size:1.1rem;font-weight:800;color:#fff;letter-spacing:0.5px">${escapeHtml(data.winnerName)}</span>
          <span style="font-size:0.95rem;color:rgba(255,255,255,0.85);margin-left:6px">${data.guessCount} ${t('st_in_guesses')}</span>
        </div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:10px;flex-wrap:wrap">
          <div style="padding:10px 16px;background:rgba(39,174,96,0.15);border:1px solid rgba(39,174,96,0.3);border-radius:12px;flex:1;min-width:120px">
            <span style="font-size:0.7rem;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px">${escapeHtml(data.winnerName)}</span>
            <div style="font-size:1.6rem;font-weight:900;letter-spacing:6px;color:#2ecc71;margin-top:4px;font-family:monospace">${escapeHtml(data.winnerSecret)}</div>
          </div>
          <div style="padding:10px 16px;background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.3);border-radius:12px;flex:1;min-width:120px">
            <span style="font-size:0.7rem;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px">${escapeHtml(data.loserName)}</span>
            <div style="font-size:1.6rem;font-weight:900;letter-spacing:6px;color:#e74c3c;margin-top:4px;font-family:monospace">${escapeHtml(data.targetSecret)}</div>
          </div>
        </div>
      </div>`,
      confirmButtonColor: iWon ? '#27ae60' : '#e74c3c',
      confirmButtonText: iWon ? t('st_great') : t('btn_ok'),
      timer: 3400,
      timerProgressBar: true,
    });
  });

  socket.on('sayiTahminGameOver', (data) => {
    clearInterval(timerInterval);
    SoundManager.play('gameOver');
    SoundManager.haptic('heavy');
    if (typeof data === 'string') {
      Swal.fire({ title: t('finished'), text: data });
      return;
    }

    let scoresHtml = '';
    (data.scores || []).forEach((pair) => {
      const p1Won = pair.p1.wins > pair.p2.wins;
      const p2Won = pair.p2.wins > pair.p1.wins;
      const tie = pair.p1.wins === pair.p2.wins;

      scoresHtml += `
        <div style="display:flex;align-items:center;justify-content:center;gap:12px;margin:12px 0;padding:14px;background:rgba(255,255,255,0.05);border-radius:14px;border:1px solid rgba(255,255,255,0.08)">
          <div style="flex:1;text-align:center">
            <div style="font-size:0.75rem;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">${escapeHtml(pair.p1.name)}</div>
            <div style="font-size:2.2rem;font-weight:900;color:${p1Won ? '#2ecc71' : tie ? '#f39c12' : '#e74c3c'}">${pair.p1.wins}</div>
          </div>
          <div style="font-size:1.2rem;font-weight:800;color:rgba(255,255,255,0.3)">-</div>
          <div style="flex:1;text-align:center">
            <div style="font-size:0.75rem;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">${escapeHtml(pair.p2.name)}</div>
            <div style="font-size:2.2rem;font-weight:900;color:${p2Won ? '#2ecc71' : tie ? '#f39c12' : '#e74c3c'}">${pair.p2.wins}</div>
          </div>
        </div>`;
    });

    Swal.fire({
      title: t('game_over'),
      html: `<div style="padding:10px 0">
        <div style="font-size:0.85rem;color:rgba(255,255,255,0.5);margin-bottom:8px">${data.roundCount} ${t('st_rounds_done')}</div>
        ${scoresHtml}
        ${!passPlayActive ? `<div style="margin-top:14px"><button type="button" class="rematch-cta-btn" onclick="triggerRematch()">🔄 ${t('btn_rematch_now')}</button></div>` : ''}
      </div>`,
      confirmButtonText: t('btn_ok'),
    });
  });

  // --- BİL BAKALIM SOCKET ---
  socket.on('bilBakalimStart', (data) => {
    window._currentGameType = 'bilBakalim';
    _bbPairs = data.pairs || [];
    _bbHeadToHead = !!data.headToHead;
    _bbMyPairId = null;
    _bbMyGender = null;

    const myId = typeof getMyPlayerId === 'function' ? getMyPlayerId() : null;
    _bbPairs.forEach((pair) => {
      if (pair.p1 && pair.p1.id === myId) { _bbMyPairId = pair.id; _bbMyGender = pair.p1.gender; }
      if (pair.p2 && pair.p2.id === myId) { _bbMyPairId = pair.id; _bbMyGender = pair.p2.gender; }
    });

    const targetEl = document.getElementById('bb-target-label');
    if (targetEl) targetEl.textContent = t('bb_target_score') + ' ' + data.targetScore;

    showScreen('bilBakalim');
    ensureGameInputListeners();
    _bbUpdateScores({}, data.targetScore);

    const questionArea = document.getElementById('bb-question-area');
    if (questionArea) questionArea.style.opacity = '0.4';
    const questionText = document.getElementById('bb-question-text');
    if (questionText) questionText.textContent = '...';
  });

  socket.on('bilBakalimQuestion', (data) => {
    _bbAnswered = false;
    SoundManager.play('roundStart');

    const questionArea = document.getElementById('bb-question-area');
    if (questionArea) questionArea.style.opacity = '1';

    const questionNo = document.getElementById('bb-question-no');
    if (questionNo) questionNo.textContent = t('bb_question_no') + ' ' + data.questionNo;

    const questionText = document.getElementById('bb-question-text');
    if (questionText) questionText.textContent = data.question;

    const unitEl = document.getElementById('bb-unit');
    if (unitEl) unitEl.textContent = data.unit || '';

    const genderLabel = document.getElementById('bb-gender-label');
    if (genderLabel) {
      genderLabel.textContent = _bbHeadToHead
        ? t('bb_duel_group')
        : (_bbMyGender === 'female' ? t('bb_women_group') : t('bb_men_group'));
    }

    const input = document.getElementById('bb-answer-input');
    if (input) { input.value = ''; input.disabled = !_bbMyPairId; if (_bbMyPairId) input.focus(); }
    const sendBtn = document.getElementById('bb-send-btn');
    if (sendBtn) { sendBtn.disabled = !_bbMyPairId; sendBtn.textContent = t('bb_send'); }
    const statusEl = document.getElementById('bb-answered-status');
    if (statusEl) statusEl.textContent = _bbMyPairId ? '' : t('bb_watching');

    document.getElementById('bb-result-area')?.classList.add('hidden');
    document.getElementById('bb-answer-area')?.classList.remove('hidden');

    _bbUpdateScores(data.scores, null);
    startBilBakalimCountdown(data.roundTime || 20, data.phaseEndsAt, data.serverNow);
  });

  socket.on('bilBakalimAnswerReceived', (data) => {
    const statusEl = document.getElementById('bb-answered-status');
    if (!statusEl) return;
    const myId = typeof getMyPlayerId === 'function' ? getMyPlayerId() : null;
    const countSuffix = data.totalCount ? ` (${data.answeredCount}/${data.totalCount})` : '';
    if (data.playerId !== myId) {
      SoundManager.play('notify');
      statusEl.textContent = t('bb_opponent_answered') + countSuffix;
    } else if (_bbAnswered) {
      statusEl.textContent = t('bb_answered') + countSuffix;
    }
  });

  socket.on('bilBakalimResult', (data) => {
    if (_bbTimerInterval) { clearInterval(_bbTimerInterval); _bbTimerInterval = null; }
    SoundManager.play('correct');

    document.getElementById('bb-answer-area')?.classList.add('hidden');
    document.getElementById('bb-result-area')?.classList.remove('hidden');

    const correctEl = document.getElementById('bb-correct-answer');
    if (correctEl) {
      correctEl.innerHTML = '✅ ' + t('bb_correct_answer') + ' <strong>' + Number(data.correctAnswer).toLocaleString('tr-TR') + ' ' + escapeHtml(data.unit || '') + '</strong>';
    }

    const listEl = document.getElementById('bb-results-list');
    if (listEl) {
      let html = '';
      const genderMap = { male: t('bb_men_group'), female: t('bb_women_group'), duel: t('bb_duel_group') };
      Object.keys(data.genderResults || {}).forEach((key) => {
        const gr = data.genderResults[key];
        const title = gr.title || genderMap[key] || key;
        html += '<div class="bb-gender-result"><div class="bb-gender-title">' + escapeHtml(title) + '</div>';
        (gr.contestants || []).forEach((c) => {
          const isWinner = (gr.winners || []).includes(c.pairId);
          let pairName = '';
          _bbPairs.forEach((p) => { if (p.id === c.pairId) pairName = p.teamName; });
          const subLabel = pairName && pairName !== c.username ? ' <small>(' + escapeHtml(pairName) + ')</small>' : '';
          html += '<div class="bb-result-row' + (isWinner ? ' bb-winner' : '') + '">';
          html += '<span class="bb-result-name">' + (isWinner ? '🏆 ' : '') + escapeHtml(c.username) + subLabel + '</span>';
          html += '<span class="bb-result-val">' + (c.answer !== null ? Number(c.answer).toLocaleString('tr-TR') : '—') + '</span>';
          html += '</div>';
        });
        html += '</div>';
      });
      listEl.innerHTML = html;
    }

    _bbUpdateScores(data.scores, data.targetScore);
  });

  socket.on('bilBakalimEnd', (data) => {
    SoundManager.play('win');
    SoundManager.haptic('heavy');
    if (_bbTimerInterval) { clearInterval(_bbTimerInterval); _bbTimerInterval = null; }
    if (typeof confetti === 'function') confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });

    const winnerPair = _bbPairs.find((p) => p.id === data.winner);
    const scoresHtml = (data.ranking || []).map((r, i) =>
      '<div style="margin:6px 0; font-size:' + (i === 0 ? '1.2rem' : '1rem') + '">' +
      (i === 0 ? '🏆 ' : (i === 1 ? '🥈 ' : '🥉 ')) +
      '<strong>' + escapeHtml(r.teamName) + '</strong>: ' + r.score + t('points_suffix') + '</div>'
    ).join('');

    Swal.fire({
      title: '🎯 ' + t('bb_final_rankings'),
      html: '<div style="padding:10px 0">' +
        (winnerPair ? '<div style="font-size:1.3rem;margin-bottom:10px">🏆 ' + t('bb_champion') + ': <strong>' + escapeHtml(winnerPair.teamName) + '</strong></div>' : '') +
        scoresHtml +
        (!passPlayActive ? `<div style="margin-top:16px"><button type="button" class="rematch-cta-btn" onclick="triggerRematch()">🔄 ${t('btn_rematch_now')}</button></div>` : '') +
        '</div>',
      confirmButtonText: t('btn_ok'),
    });
  });

  // --- EMOJİ TAHMİN SOCKET ---
  socket.on('emojiStart', (data) => {
    window._currentGameType = 'emojiTahmin';
    window._roundTime = data.roundTime || 25;
    window._totalRounds = data.roundCount || 6;
    if (passPlayActive) _ppCurrentPlayer = 'p1';
    showScreen('emojiTahmin');
    ensureGameInputListeners();
    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('score_wins');
    document.getElementById('emoji-game-log').innerHTML = '';
    _updateEmojiBoostBtn(2, false);
    showAppToast(t('emoji_starting'), '😄', 1500);
  });

  socket.on('emojiRoundStart', (data) => {
    SoundManager.play('roundStart');
    if (passPlayActive) _ppCurrentPlayer = data.subTurn || 'p1';
    document.getElementById('emoji-round-display').innerText = `${t('round_label')} ${data.round} / ${data.totalRounds}`;
    const stageEl = document.getElementById('emoji-stage');
    if (stageEl) {
      stageEl.innerText = data.emojis || '❓';
      stageEl.classList.remove('emoji-pop-in');
      void stageEl.offsetWidth;
      stageEl.classList.add('emoji-pop-in');
    }
    document.getElementById('emoji-category-badge').innerText = t(data.catKey || 'emoji_cat_life');
    document.getElementById('emoji-word-hint').innerText = data.wordHint || '';
    document.getElementById('emoji-feedback').innerText = '';

    const inp = document.getElementById('emoji-guess-input');
    const btn = document.getElementById('emoji-guess-btn');
    if (inp) { inp.value = ''; inp.disabled = false; inp.focus(); }
    if (btn) btn.disabled = false;
    const hb = document.getElementById('emoji-hint-btn');
    if (hb) hb.disabled = (parseInt(document.getElementById('emoji-boost-count')?.innerText, 10) || 0) <= 0;

    const infoEl = document.getElementById('emoji-turn-info');
    if (infoEl) {
      infoEl.innerText = data.activeTurnName
        ? `⚡ ${data.activeTurnName} — ${t('emoji_solve_prompt')}`
        : `⚡ ${t('emoji_solve_prompt')}`;
      infoEl.style.backgroundColor = '#8e44ad';
    }
    startTimer(data.roundTime || 25, 'emoji-timer', data.phaseEndsAt, data.serverNow);
  });

  socket.on('emojiHintUpdate', (data) => {
    if (!data || !data.wordHint) return;
    const hintEl = document.getElementById('emoji-word-hint');
    if (hintEl) hintEl.innerText = data.wordHint;
    SoundManager.play('notify');
  });

  socket.on('emojiPersonalHint', (data) => {
    if (!data) return;
    SoundManager.play('powerup');
    SoundManager.haptic('light');
    if (data.wordHint) document.getElementById('emoji-word-hint').innerText = data.wordHint;
    _updateEmojiBoostBtn(data.boostsLeft, false);
  });

  socket.on('emojiCloseGuess', (data) => {
    SoundManager.play('notify');
    SoundManager.haptic('medium');
    const fb = document.getElementById('emoji-feedback');
    if (fb) {
      fb.innerText = `🔥 "${data.guess}" — ${t('pic_close_guess')}`;
      fb.className = 'emoji-feedback close-hit';
    }
  });

  socket.on('emojiWrongGuess', (data) => {
    SoundManager.play('wrong');
    SoundManager.haptic('light');
    const fb = document.getElementById('emoji-feedback');
    if (fb) {
      fb.innerText = `✗ "${data.guess}"`;
      fb.className = 'emoji-feedback wrong-hit';
    }
  });

  socket.on('emojiCorrectGuess', (data) => {
    if (!data) return;
    const isMe = data.playerId === myPlayerId || (passPlayActive && data.playerId === passPlayP2Id);
    SoundManager.play(data.lightning ? 'streak' : 'correct');
    SoundManager.haptic(isMe ? 'heavy' : 'light');

    const logEl = document.getElementById('emoji-game-log');
    if (logEl) {
      const div = document.createElement('div');
      div.className = 'log-item log-success';
      const bolt = data.lightning ? '⚡ ' : '✅ ';
      div.textContent = `${bolt}${data.solverName} ${t('pic_correct')} (+${data.points})`;
      logEl.prepend(div);
    }

    if (isMe && !passPlayActive) {
      const inp = document.getElementById('emoji-guess-input');
      const btn = document.getElementById('emoji-guess-btn');
      if (inp) inp.disabled = true;
      if (btn) btn.disabled = true;
      document.getElementById('emoji-turn-info').innerText = '✅ ' + t('emoji_solved_wait');
      document.getElementById('emoji-turn-info').style.backgroundColor = '#27ae60';
    }
  });

  socket.on('emojiRoundEnd', (data) => {
    clearInterval(timerInterval);
    if (!data) return;
    const hintEl = document.getElementById('emoji-word-hint');
    if (hintEl) hintEl.innerText = data.answer || '';
    const fb = document.getElementById('emoji-feedback');
    if (fb) {
      fb.innerText = `✨ ${t('pic_answer')} ${data.answer}`;
      fb.className = 'emoji-feedback answer-reveal';
    }
  });

  socket.on('emojiPassPlayHandover', (data) => {
    if (!passPlayActive || !data) return;
    _ppCurrentPlayer = 'p2';
    passPlaySwitch(data.nextPlayerName || passPlayP2Name, () => {
      const inp = document.getElementById('emoji-guess-input');
      if (inp && !inp.disabled) inp.focus();
    });
  });

  socket.on('emojiGameOver', (data) => {
    clearInterval(timerInterval);
    _showPodiumModal('😄 ' + t('game_emoji_tahmin'), data);
  });

  // --- HIZLI DÜELLO SOCKET ---
  socket.on('duelloStart', (data) => {
    window._currentGameType = 'duello';
    window._roundTime = data.roundTime || 15;
    window._totalRounds = data.roundCount || 7;
    if (passPlayActive) _ppCurrentPlayer = 'p1';
    showScreen('duello');
    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('score_wins');
    _updateDuelloStreakBadge(0);
    _updateDuelloJokerButtons({ fifty: true, double: true }, false, false);
    showAppToast(t('duel_starting'), '⚔️', 1500);
  });

  socket.on('duelloQuestion', (data) => {
    SoundManager.play('roundStart');
    if (passPlayActive) _ppCurrentPlayer = 'p1';
    document.getElementById('duel-round-badge').innerText = `${t('bb_question_no')} ${data.questionNo} / ${data.totalRounds}`;
    document.getElementById('duel-category-badge').innerText = t(data.catKey || 'duel_cat_gen');
    document.getElementById('duel-question-text').innerText = data.question || '';
    document.getElementById('duel-locked-strip').innerHTML = '';

    // Re-enable remaining jokers for new question
    const fiftyBtn = document.getElementById('duel-joker-fifty');
    const dblBtn = document.getElementById('duel-joker-double');
    if (fiftyBtn && !fiftyBtn.dataset.used) fiftyBtn.disabled = false;
    if (dblBtn) {
      dblBtn.classList.remove('active-risk');
      if (!dblBtn.dataset.used) dblBtn.disabled = false;
    }

    _renderDuelloOptions(data.options || [], null, [], false);
    startDuelloCountdown(data.roundTime || 15, data.phaseEndsAt, data.serverNow);
  });

  socket.on('duelloFiftyResult', (data) => {
    if (!data) return;
    SoundManager.play('powerup');
    SoundManager.haptic('medium');
    const fiftyBtn = document.getElementById('duel-joker-fifty');
    if (fiftyBtn) {
      fiftyBtn.disabled = true;
      fiftyBtn.dataset.used = '1';
    }
    (data.hiddenIndices || []).forEach((idx) => {
      const btn = document.querySelector(`.duel-opt-btn[data-opt="${idx}"]`);
      if (btn) {
        btn.disabled = true;
        btn.classList.add('duel-opt-eliminated');
      }
    });
  });

  socket.on('duelloJokerUpdated', (data) => {
    if (!data) return;
    SoundManager.play('powerup');
    SoundManager.haptic('heavy');
    const dblBtn = document.getElementById('duel-joker-double');
    if (dblBtn) {
      dblBtn.disabled = true;
      dblBtn.dataset.used = '1';
      if (data.doubleActive) dblBtn.classList.add('active-risk');
    }
  });

  socket.on('duelloPlayerDoubled', (data) => {
    if (!data) return;
    showAppToast(`🔥 ${data.username} ${t('duel_activated_2x')}`, '🔥', 2000);
  });

  socket.on('duelloPlayerLocked', (data) => {
    if (!data) return;
    if (data.playerId !== myPlayerId) SoundManager.play('lock');
    const strip = document.getElementById('duel-locked-strip');
    if (strip && !strip.querySelector(`[data-pid="${CSS.escape(data.playerId)}"]`)) {
      const chip = document.createElement('span');
      chip.className = 'duel-lock-chip';
      chip.dataset.pid = data.playerId;
      chip.textContent = `⚡ ${data.username}`;
      strip.appendChild(chip);
    }
  });

  socket.on('duelloPassPlaySwitch', (data) => {
    if (!passPlayActive || !data) return;
    _ppCurrentPlayer = 'p2';
    passPlaySwitch(data.nextPlayerName || passPlayP2Name, () => {
      // Reset option selection visually so P2 doesn't see P1's pick!
      document.querySelectorAll('.duel-opt-btn').forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove('duel-opt-selected', 'duel-opt-eliminated');
      });
      startDuelloCountdown(data.roundTime || 15, data.phaseEndsAt, data.serverNow);
    });
  });

  socket.on('duelloResult', (data) => {
    if (_duelTimerInterval) { clearInterval(_duelTimerInterval); _duelTimerInterval = null; }
    if (!data) return;
    _applyDuelloResultToOptions(data);
    const meRes = (data.playerResults || []).find((r) => r.playerId === myPlayerId);
    if (meRes) {
      _updateDuelloStreakBadge(meRes.streak || 0);
      SoundManager.play(meRes.isCorrect ? (meRes.streak >= 3 ? 'streak' : 'correct') : 'wrong');
      SoundManager.haptic(meRes.isCorrect ? 'medium' : 'light');
    } else {
      SoundManager.play('notify');
    }
  });

  socket.on('duelloGameOver', (data) => {
    if (_duelTimerInterval) { clearInterval(_duelTimerInterval); _duelTimerInterval = null; }
    // Reset joker used flags for next match
    const fiftyBtn = document.getElementById('duel-joker-fifty');
    const dblBtn = document.getElementById('duel-joker-double');
    if (fiftyBtn) delete fiftyBtn.dataset.used;
    if (dblBtn) { delete dblBtn.dataset.used; dblBtn.classList.remove('active-risk'); }
    _showPodiumModal('⚔️ ' + t('game_duello'), data);
  });

  // --- KİM DAHA ÇOK? (İKİLEM & UYUM) SOCKET ---
  socket.on('ikilemStart', (data) => {
    window._currentGameType = 'ikilem';
    window._roundTime = data.roundTime || 20;
    window._totalRounds = data.roundCount || 7;
    if (passPlayActive) _ppCurrentPlayer = 'p1';
    showScreen('ikilem');
    document.getElementById('scoreboard-panel').style.display = 'block';
    document.getElementById('scoreboard-title').innerText = '📊 ' + t('scores');
    document.getElementById('score-note-text').innerText = t('score_wins');
    showAppToast(t('ikilem_starting'), '💞', 1500);
  });

  socket.on('ikilemQuestion', (data) => {
    SoundManager.play('roundStart');
    if (passPlayActive) _ppCurrentPlayer = 'p1';
    _renderIkilemQuestionState(data);
  });

  socket.on('ikilemPlayerVoted', (data) => {
    if (!data) return;
    if (data.playerId !== myPlayerId) SoundManager.play('lock');
    const stEl = document.getElementById('ikilem-vote-status');
    if (stEl) {
      stEl.textContent = `🗳️ ${data.votedCount}/${data.totalActive} ${t('imp_voted')}`;
    }
  });

  socket.on('ikilemPassPlaySwitch', (data) => {
    if (!passPlayActive || !data) return;
    _ppCurrentPlayer = 'p2';
    passPlaySwitch(data.nextPlayerName || passPlayP2Name, () => {
      document.querySelectorAll('.ikilem-candidate-card').forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove('selected');
      });
      startTimer(data.roundTime || 20, 'ikilem-timer', data.phaseEndsAt, data.serverNow);
    });
  });

  socket.on('ikilemResult', (data) => {
    clearInterval(timerInterval);
    if (!data) return;
    _renderIkilemRoundResult(data);
  });

  socket.on('ikilemGameOver', (data) => {
    clearInterval(timerInterval);
    _showPodiumModal('💞 ' + t('game_ikilem'), data);
  });
}

// --- YENİ OYUNLAR VE ETKİLEŞİM YARDIMCILARI ---

function _syncLobbyReadyButton() {
  const btn = document.getElementById('btn-ready-toggle');
  if (!btn) return;
  btn.classList.toggle('is-ready', _myLobbyReady);
  btn.textContent = _myLobbyReady ? ('✅ ' + t('lobby_ready_done')) : ('✋ ' + t('lobby_ready_btn'));
}

function toggleReadyState() {
  if (!socket || !currentRoom) return;
  SoundManager.play('click');
  SoundManager.haptic('light');
  socket.emit('toggleReady', { roomId: currentRoom });
}

function sendRoomNudge() {
  if (!socket || !currentRoom) return;
  SoundManager.play('click');
  SoundManager.haptic('light');
  socket.emit('sendNudge', { roomId: currentRoom });
}

function triggerRematch() {
  if (!socket || !currentRoom) return;
  SoundManager.play('click');
  SoundManager.haptic('medium');
  socket.emit('requestRematch', { roomId: currentRoom });
}

function _updateEmojiBoostBtn(boostsLeft, forceDisable) {
  const countEl = document.getElementById('emoji-boost-count');
  const btn = document.getElementById('emoji-hint-btn');
  const n = Math.max(0, Number(boostsLeft) || 0);
  if (countEl) countEl.innerText = n;
  if (btn) btn.disabled = !!forceDisable || n <= 0;
}

function sendEmojiGuess() {
  const inp = document.getElementById('emoji-guess-input');
  if (!inp || inp.disabled || !socket || !currentRoom) return;
  const val = inp.value.trim();
  if (!val) return;
  const payload = { roomId: currentRoom, guess: val };
  if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
  socket.emit('emojiGuess', payload);
  inp.value = '';
}

function requestEmojiHint() {
  if (!socket || !currentRoom) return;
  const payload = { roomId: currentRoom };
  if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
  socket.emit('emojiUseHint', payload);
}

function _updateDuelloStreakBadge(streak) {
  const el = document.getElementById('duel-streak-badge');
  if (!el) return;
  if (streak >= 2) {
    el.classList.remove('hidden');
    el.textContent = `🔥 ${streak}x ${t('tabu_streak')}`;
  } else {
    el.classList.add('hidden');
  }
}

function _updateDuelloJokerButtons(jokers, doubleActive, locked) {
  const fiftyBtn = document.getElementById('duel-joker-fifty');
  const dblBtn = document.getElementById('duel-joker-double');
  if (fiftyBtn) {
    fiftyBtn.disabled = locked || !jokers.fifty;
    if (!jokers.fifty) fiftyBtn.dataset.used = '1';
    else delete fiftyBtn.dataset.used;
  }
  if (dblBtn) {
    dblBtn.disabled = locked || !jokers.double;
    dblBtn.classList.toggle('active-risk', !!doubleActive);
    if (!jokers.double) dblBtn.dataset.used = '1';
    else delete dblBtn.dataset.used;
  }
}

function _renderDuelloOptions(options, selectedIndex, hiddenIndices, readOnly) {
  const grid = document.getElementById('duel-options-grid');
  if (!grid) return;
  const letters = ['A', 'B', 'C', 'D'];
  grid.innerHTML = '';
  options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'duel-opt-btn';
    btn.dataset.opt = String(idx);
    if (selectedIndex === idx) btn.classList.add('duel-opt-selected');
    if ((hiddenIndices || []).includes(idx)) btn.classList.add('duel-opt-eliminated');
    btn.disabled = !!readOnly || selectedIndex !== null || (hiddenIndices || []).includes(idx);
    btn.innerHTML = `
      <span class="duel-opt-letter">${letters[idx] || (idx + 1)}</span>
      <span class="duel-opt-text">${escapeHtml(optText)}</span>
      <span class="duel-opt-picks" id="duel-opt-picks-${idx}"></span>
    `;
    btn.addEventListener('click', () => sendDuelloChoice(idx));
    grid.appendChild(btn);
  });
}

function sendDuelloChoice(choiceIndex) {
  if (!socket || !currentRoom) return;
  SoundManager.play('lock');
  SoundManager.haptic('light');
  document.querySelectorAll('.duel-opt-btn').forEach((btn) => {
    btn.disabled = true;
    if (Number(btn.dataset.opt) === choiceIndex) btn.classList.add('duel-opt-selected');
  });
  document.getElementById('duel-joker-fifty')?.setAttribute('disabled', 'disabled');
  document.getElementById('duel-joker-double')?.setAttribute('disabled', 'disabled');

  const payload = { roomId: currentRoom, choiceIndex };
  if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
  socket.emit('duelloAnswer', payload);
}

function useDuelloJoker(type) {
  if (!socket || !currentRoom) return;
  const payload = { roomId: currentRoom, type };
  if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
  socket.emit('duelloUseJoker', payload);
}

function _applyDuelloResultToOptions(res) {
  document.querySelectorAll('.duel-opt-btn').forEach((btn) => {
    btn.disabled = true;
    const idx = Number(btn.dataset.opt);
    if (idx === res.correctIndex) {
      btn.classList.add('duel-opt-correct');
    } else if (btn.classList.contains('duel-opt-selected')) {
      btn.classList.add('duel-opt-wrong');
    }
  });
  (res.playerResults || []).forEach((pr) => {
    if (pr.choiceIndex === null || pr.choiceIndex === undefined) return;
    const picksContainer = document.getElementById(`duel-opt-picks-${pr.choiceIndex}`);
    if (picksContainer) {
      const tag = document.createElement('span');
      tag.className = 'duel-pick-avatar';
      const sign = pr.delta > 0 ? `+${pr.delta}` : pr.delta < 0 ? `${pr.delta}` : '0';
      tag.textContent = `${pr.username} (${sign})`;
      picksContainer.appendChild(tag);
    }
  });
}

function startDuelloCountdown(totalSec, phaseEndsAt, serverNow) {
  if (_duelTimerInterval) clearInterval(_duelTimerInterval);
  if (serverNow) updateServerTimeOffset(serverNow);
  const label = document.getElementById('duel-timer-label');
  const bar = document.getElementById('duel-timer-bar');
  const totalMs = Math.max(1000, (totalSec || 15) * 1000);
  const targetEnd = phaseEndsAt || (Date.now() + _serverTimeOffset + totalMs);
  let lastSec = null;

  const tick = () => {
    const remMs = Math.max(0, targetEnd - (Date.now() + _serverTimeOffset));
    const remSec = Math.ceil(remMs / 1000);
    if (label && remSec !== lastSec) {
      lastSec = remSec;
      label.textContent = remSec;
      if (remSec <= 3 && remSec > 0) SoundManager.play('timer');
    }
    if (bar) bar.style.width = Math.max(0, Math.min(100, (remMs / totalMs) * 100)) + '%';
    if (remMs <= 0) {
      clearInterval(_duelTimerInterval);
      _duelTimerInterval = null;
    }
  };
  tick();
  _duelTimerInterval = setInterval(tick, 180);
}

function _renderIkilemQuestionState(data) {
  document.getElementById('ikilem-round-badge').innerText = `${t('round_label')} ${data.round} / ${data.totalRounds}`;
  document.getElementById('ikilem-question-text').innerText = data.question || '';
  document.getElementById('ikilem-result-area')?.classList.add('hidden');
  document.getElementById('ikilem-candidates-grid')?.classList.remove('hidden');
  document.getElementById('ikilem-vote-status').innerText = data.myVote ? ('✓ ' + t('conn_sent')) : '';

  const compatWrap = document.getElementById('ikilem-compat-wrap');
  const compatLabel = document.getElementById('ikilem-compat-label');
  if (compatWrap && compatLabel) {
    if (data.gameMode === 'tek' || data.compatibilityPct === null || data.compatibilityPct === undefined) {
      compatWrap.style.display = 'none';
    } else {
      compatWrap.style.display = 'inline-flex';
      compatLabel.textContent = `${t('ikilem_compat')}: %${data.compatibilityPct}`;
    }
  }

  const grid = document.getElementById('ikilem-candidates-grid');
  if (grid) {
    grid.innerHTML = '';
    (data.candidates || []).forEach((cand) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const gCls = cand.gender === 'female' ? 'cand-female' : 'cand-male';
      btn.className = `ikilem-candidate-card ${gCls}${data.myVote === cand.id ? ' selected' : ''}`;
      btn.disabled = !data.canPlay || !!data.myVote;
      const avatarEmoji = cand.gender === 'female' ? '👩' : '👨';
      btn.innerHTML = `
        <span class="ikilem-cand-avatar">${avatarEmoji}</span>
        <span class="ikilem-cand-name">${escapeHtml(cand.username)}</span>
      `;
      btn.addEventListener('click', () => sendIkilemVote(cand.id, btn));
      grid.appendChild(btn);
    });
  }

  startTimer(data.roundTime || 20, 'ikilem-timer', data.phaseEndsAt, data.serverNow);
}

function sendIkilemVote(targetId, clickedBtn) {
  if (!socket || !currentRoom) return;
  SoundManager.play('lock');
  SoundManager.haptic('medium');
  document.querySelectorAll('.ikilem-candidate-card').forEach((b) => {
    b.disabled = true;
    b.classList.remove('selected');
  });
  if (clickedBtn) clickedBtn.classList.add('selected');

  const payload = { roomId: currentRoom, targetId };
  if (passPlayActive && _ppCurrentPlayer === 'p2') payload.passPlayActingAs = passPlayP2Id;
  socket.emit('ikilemVote', payload);
}

function _renderIkilemRoundResult(data) {
  document.getElementById('ikilem-candidates-grid')?.classList.add('hidden');
  const resArea = document.getElementById('ikilem-result-area');
  if (!resArea) return;
  resArea.classList.remove('hidden');

  if (data.gameMode === 'tek') {
    SoundManager.play('correct');
    const rows = (data.voteBreakdown || []).map((v) => {
      const crowned = (data.topIds || []).includes(v.id);
      return `<div class="ikilem-res-row${crowned ? ' ikilem-res-match' : ''}">
        <span>${crowned ? '👑 ' : ''}${escapeHtml(v.username)} <small style="opacity:0.65">(→ ${escapeHtml(v.votedForName)})</small></span>
        <strong>${v.votesReceived} ${t('imp_votes')}</strong>
      </div>`;
    }).join('');
    resArea.innerHTML = `<div class="ikilem-res-title">🗳️ ${t('imp_answers_revealed')}</div>${rows}`;
    return;
  }

  const pairResults = data.pairResults || [];
  const anyMatch = pairResults.some((pr) => pr.matched);
  SoundManager.play(anyMatch ? 'match' : 'wrong');
  if (anyMatch && typeof confetti === 'function') {
    confetti({ particleCount: 55, spread: 65, origin: { y: 0.65 } });
  }

  const compatLabel = document.getElementById('ikilem-compat-label');
  if (compatLabel && pairResults[0]) {
    compatLabel.textContent = `${t('ikilem_compat')}: %${pairResults[0].compatibilityPct}`;
  }

  resArea.innerHTML = pairResults.map((pr) => `
    <div class="ikilem-res-row ${pr.matched ? 'ikilem-res-match' : 'ikilem-res-split'}">
      <div class="ikilem-res-badge">${pr.matched ? ('💘 ' + t('ikilem_full_sync') + ' (+2)') : ('😅 ' + t('ikilem_split'))}</div>
      <div class="ikilem-res-picks">
        <span><strong>${escapeHtml(pr.p1Name)}</strong> 👉 ${escapeHtml(pr.p1Picked)}</span>
        <span><strong>${escapeHtml(pr.p2Name)}</strong> 👉 ${escapeHtml(pr.p2Picked)}</span>
      </div>
    </div>
  `).join('');
}

function _showPodiumModal(gameTitle, data) {
  const ranking = (data && data.ranking) || [];
  SoundManager.play('win');
  SoundManager.haptic('heavy');
  if (typeof confetti === 'function') {
    confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
  }

  const rowsHtml = ranking.map((r, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
    return `<div class="podium-row${i === 0 ? ' podium-first' : ''}">
      <span>${medal} <strong>${escapeHtml(r.name)}</strong></span>
      <span>${r.score}${t('points_suffix')}</span>
    </div>`;
  }).join('');

  const compatBanner = (data && typeof data.compatibilityPct === 'number')
    ? `<div class="podium-compat-banner">💘 ${t('ikilem_compat')}: <strong>%${data.compatibilityPct}</strong></div>`
    : '';

  const rematchHtml = (!passPlayActive && data && data.canRematch !== false)
    ? `<div style="margin-top:16px">
        <button type="button" class="rematch-cta-btn" onclick="triggerRematch()">🔄 ${t('btn_rematch_now')}</button>
      </div>`
    : '';

  Swal.fire({
    title: gameTitle + ' — ' + t('game_over'),
    html: `<div style="padding:8px 0">${compatBanner}${rowsHtml}${rematchHtml}</div>`,
    confirmButtonText: t('btn_ok'),
  });
}

// --- REKLAM YÖNETİMİ ---
(function () {
  const toggle = document.getElementById('ad-bottombar-toggle');
  const bar = document.getElementById('ad-bottombar');
  if (toggle && bar) {
    toggle.addEventListener('click', function () {
      const collapsed = bar.classList.toggle('collapsed');
      toggle.textContent = collapsed ? '▲ Reklam' : '▼ Gizle';
    });
  }
})();

function showInterstitialAd() { /* no-op */ }
window.showInterstitialAd = showInterstitialAd;

// ===== EMOJI REACTIONS & QUICK CHAT =====
let _reactionPanelOpen = false;
const GAME_SCREENS = [
  'telepati',
  'isimSehir',
  'pictionary',
  'tabu',
  'imposter',
  'sayiTahmin',
  'bilBakalim',
  'emojiTahmin',
  'duello',
  'ikilem',
  'waiting',
];

function toggleReactionPanel() {
  _reactionPanelOpen = !_reactionPanelOpen;
  const panel = document.getElementById('reaction-panel');
  if (panel) panel.style.display = _reactionPanelOpen ? '' : 'none';
  SoundManager.play('click');
}

function sendReaction(emoji) {
  if (!socket || !currentRoom) return;
  socket.emit('sendReaction', { roomId: currentRoom, emoji });
  showReactionBubble(emoji, '');
  _reactionPanelOpen = false;
  const panel = document.getElementById('reaction-panel');
  if (panel) panel.style.display = 'none';
  SoundManager.play('click');
  SoundManager.haptic('light');
}

function sendQuickChat(key) {
  if (!socket || !currentRoom) return;
  socket.emit('sendQuickChat', { roomId: currentRoom, key });
  showQuickChatBubble(t(key), t('you_label'));
  _reactionPanelOpen = false;
  const panel = document.getElementById('reaction-panel');
  if (panel) panel.style.display = 'none';
  SoundManager.play('lock');
  SoundManager.haptic('light');
}

function showQuickChatBubble(message, username) {
  const overlay = document.getElementById('reaction-overlay');
  if (!overlay || !message) return;

  const x = 16 + Math.random() * 54;
  const pill = document.createElement('div');
  pill.className = 'quick-chat-floating';
  pill.style.left = x + '%';
  pill.style.bottom = '16%';
  pill.innerHTML = username
    ? `<span class="qc-sender">${escapeHtml(username)}:</span> <span>${escapeHtml(message)}</span>`
    : `<span>${escapeHtml(message)}</span>`;
  overlay.appendChild(pill);

  setTimeout(() => pill.remove(), 2900);
}

function showReactionBubble(emoji, username) {
  const overlay = document.getElementById('reaction-overlay');
  if (!overlay) return;

  const x = 20 + Math.random() * 60;
  const bubble = document.createElement('div');
  bubble.className = 'reaction-bubble';
  bubble.textContent = emoji;
  bubble.style.left = x + '%';
  bubble.style.bottom = '15%';
  overlay.appendChild(bubble);

  if (username) {
    const label = document.createElement('div');
    label.className = 'reaction-bubble-label';
    label.textContent = username;
    label.style.left = x + '%';
    label.style.bottom = '12%';
    overlay.appendChild(label);
    setTimeout(() => label.remove(), 2200);
  }

  setTimeout(() => bubble.remove(), 2200);
}

function updateReactionButton() {
  const btn = document.getElementById('reaction-btn');
  const panel = document.getElementById('reaction-panel');
  if (!btn) return;

  const currentScreenEl = document.querySelector('.screen.active');
  if (!currentScreenEl) {
    btn.style.display = 'none';
    if (panel) panel.style.display = 'none';
    _reactionPanelOpen = false;
    return;
  }

  const screenId = currentScreenEl.id;
  const isGameScreen = GAME_SCREENS.some((g) => screenId.includes(g)) || screenId === 'game-screen';
  btn.style.display = (isGameScreen && currentRoom) ? '' : 'none';
  if (!isGameScreen && panel) {
    panel.style.display = 'none';
    _reactionPanelOpen = false;
  }
}

function _attachDeferredSocketListeners() {
  if (!socket || socket._reactionListenersAttached) return;
  socket._reactionListenersAttached = true;

  socket.on('reactionReceived', (data) => {
    if (!data) return;
    showReactionBubble(data.emoji, data.username);
    SoundManager.play('notify');
  });

  socket.on('quickChatReceived', (data) => {
    if (!data || !data.key) return;
    showQuickChatBubble(t(data.key), data.username);
    SoundManager.play('notify');
    SoundManager.haptic('light');
  });
}

// --- GLOBAL EXPORTS (All HTML onclick handlers unconditionally available) ---
window.goToPassPlay         = goToPassPlay;
window.goToPrivateRoom      = goToPrivateRoom;
window.selectPassPlayGame   = selectPassPlayGame;
window.openQrScanner        = openQrScanner;
window.closeQrScanner       = closeQrScanner;
window.passPlayUnlock       = passPlayUnlock;
window.createRoom           = createRoom;
window.joinRoom             = joinRoom;
window.selectMode           = selectMode;
window.selectGame           = selectGame;
window.goBackToGameSelect   = goBackToGameSelect;
window.confirmGameSettings  = confirmGameSettings;
window.showScreen           = showScreen;
window.leaveCurrentRoom     = leaveCurrentRoom;
window.resetPassPlayState   = resetPassPlayState;
window.goToMainMenu         = goToMainMenu;
window.startGame            = startGame;
window.joinTeamSlot         = joinTeamSlot;
window.joinTeamGroup        = joinTeamGroup;
window.copyRoomCode         = copyRoomCode;
window.shareWhatsApp        = shareWhatsApp;
window.sendWord             = sendWord;
window.sendAllIsimSehir     = sendAllIsimSehir;
window.sendIsimSehirWord    = sendIsimSehirWord;
window.sendPictionaryGuess  = sendPictionaryGuess;
window.clearCanvas          = clearCanvas;
window.sendTabuCorrect      = sendTabuCorrect;
window.sendTabuWrong        = sendTabuWrong;
window.sendTabuPass         = sendTabuPass;
window.sendImposterWord     = sendImposterWord;
window.sendImposterVote     = sendImposterVote;
window.sendSecretNumber     = sendSecretNumber;
window.sendNumberGuess      = sendNumberGuess;
window.sendBilBakalimAnswer = sendBilBakalimAnswer;
window.sendEmojiGuess       = sendEmojiGuess;
window.requestEmojiHint     = requestEmojiHint;
window.sendDuelloChoice     = sendDuelloChoice;
window.useDuelloJoker       = useDuelloJoker;
window.sendIkilemVote       = sendIkilemVote;
window.toggleReadyState     = toggleReadyState;
window.sendRoomNudge        = sendRoomNudge;
window.triggerRematch       = triggerRematch;
window.toggleReactionPanel  = toggleReactionPanel;
window.sendReaction         = sendReaction;
window.sendQuickChat        = sendQuickChat;
window.toggleScoreDrawer    = toggleScoreDrawer;
window.confirmExitActiveRoom = confirmExitActiveRoom;
window.handleBrandClick     = handleBrandClick;
window.copyHudRoomCode      = copyHudRoomCode;
window.stepRoundCount       = stepRoundCount;
window.setRoundCountPreset  = setRoundCountPreset;
