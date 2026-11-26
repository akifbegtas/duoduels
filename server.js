const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

// Server-side i18n helper (mirrors client translations for error messages)
const SERVER_MESSAGES = {
  tr: {
    room_not_found: "Oda bulunamadı!",
    only_host_start: "Sadece kurucu oyunu başlatabilir!",
    imposter_tek: "Imposter sadece tek modda oynanabilir!",
    imposter_min3: "Imposter için en az 3 oyuncu gerekli!",
    tek_pictionary: "Bu oyun seçilen modda desteklenmiyor!",
    min2_players: "En az 2 oyuncu gerekli!",
    not_enough_teams: "Yeterli takım yok!",
    only_host_settings: "Sadece kurucu ayarları değiştirebilir!",
    room_inactive: "Oda hareketsizlik nedeniyle kapatıldı.",
    wait_opponent: "Rakibin tahminini bekle!",
    searching_opponent: "Karşı cinsten oyuncu aranıyor...",
    eliminated: "ELENDİ! 💀",
    all_eliminated: "Herkes Elendi! 💀",
    opponent_left: "Rakip oyundan ayrıldı. Lobiye dönülüyor...",
    not_enough_players_continue: "Yeterli oyuncu kalmadığı için oyun sona erdi.",
  },
  en: {
    room_not_found: "Room not found!",
    only_host_start: "Only the host can start the game!",
    imposter_tek: "Imposter can only be played in single mode!",
    imposter_min3: "Imposter requires at least 3 players!",
    tek_pictionary: "This game is not available in the selected mode!",
    min2_players: "At least 2 players required!",
    not_enough_teams: "Not enough teams!",
    only_host_settings: "Only the host can change settings!",
    room_inactive: "Room closed due to inactivity.",
    wait_opponent: "Wait for your opponent's guess!",
    searching_opponent: "Searching for an opponent...",
    eliminated: "ELIMINATED! 💀",
    all_eliminated: "Everyone Eliminated! 💀",
    opponent_left: "Opponent left the game. Returning to lobby...",
    not_enough_players_continue: "Game ended because not enough players remain.",
  },
  ar: {
    room_not_found: "الغرفة غير موجودة!",
    only_host_start: "فقط المضيف يمكنه بدء اللعبة!",
    imposter_tek: "المحتال متاح فقط في الوضع الفردي!",
    imposter_min3: "المحتال يتطلب 3 لاعبين على الأقل!",
    tek_pictionary: "هذه اللعبة غير متاحة في الوضع المحدد!",
    min2_players: "يجب وجود لاعبين على الأقل!",
    not_enough_teams: "لا توجد فرق كافية!",
    only_host_settings: "فقط المضيف يمكنه تغيير الإعدادات!",
    room_inactive: "تم إغلاق الغرفة بسبب عدم النشاط.",
    wait_opponent: "انتظر تخمين خصمك!",
    searching_opponent: "البحث عن خصم...",
    eliminated: "تم الإقصاء! 💀",
    all_eliminated: "تم إقصاء الجميع! 💀",
    opponent_left: "غادر الخصم اللعبة. العودة إلى اللوبي...",
    not_enough_players_continue: "انتهت اللعبة لعدم بقاء عدد كافٍ من اللاعبين.",
  },
};

function serverT(key, lang) {
  lang = lang || "tr";
  return (
    (SERVER_MESSAGES[lang] && SERVER_MESSAGES[lang][key]) ||
    SERVER_MESSAGES.tr[key] ||
    key
  );
}

const app = express();
// Reverse proxy (Cloud Run / Render / Cloudflare) arkasında gerçek istemci IP'sini al
app.set("trust proxy", true);

const server = http.createServer(app);
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

app.use(express.json({ limit: "2mb" }));

// --- CORS Allowlist (case-insensitive + Capacitor iOS/Android + Cloud Run/Render) ---
function isAllowedOrigin(origin) {
  if (!origin) return true;
  const lower = String(origin).toLowerCase().trim();
  const exactAllowed = new Set([
    "https://duoduels.com",
    "https://www.duoduels.com",
    "https://duoduels.onrender.com",
    "https://duoduels-efwwv7zyia-ew.a.run.app",
    "https://duoduels-599689373205.europe-west1.run.app",
    "capacitor://localhost",
    "ionic://localhost",
    "duoduels://localhost",
    "https://localhost",
    "http://localhost",
  ]);
  if (exactAllowed.has(lower)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(lower)) return true;
  if (/^https?:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(lower)) return true;
  if (/^(capacitor|duoduels|ionic):\/\//.test(lower)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)?duoduels\.com$/.test(lower)) return true;
  if (/^https:\/\/duoduels[a-z0-9-]*(\.[a-z0-9-]+)*\.(run\.app|onrender\.com|vercel\.app|up\.railway\.app)$/.test(lower)) return true;
  return false;
}

const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (isAllowedOrigin(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
  allowEIO3: true,
  // Mobil arka plan / WhatsApp paylaşımı / Wi-Fi-LTE geçişlerinde kopmaları önle
  pingInterval: 15000,
  pingTimeout: 45000,
  connectTimeout: 20000,
  maxHttpBufferSize: 1e6,
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: false,
  },
});

// --- Security Headers ---
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://pagead2.googlesyndication.com; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' data: https://fonts.gstatic.com; " +
      "img-src 'self' data: blob: https://*.googlesyndication.com https://*.doubleclick.net; " +
      "connect-src 'self' https://duoduels.com https://*.duoduels.com wss://duoduels.com wss://*.duoduels.com https://*.run.app wss://*.run.app https://*.onrender.com wss://*.onrender.com https://*.vercel.app wss://*.vercel.app https://*.up.railway.app wss://*.up.railway.app http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:* https://*.googlesyndication.com https://*.doubleclick.net; " +
      "frame-src 'self' https://*.googlesyndication.com https://*.doubleclick.net;"
  );
  next();
});

// --- Health & Diagnostics Endpoint (before rate limiter) ---
const rooms = {};
const playerSockets = {}; // playerId -> socketId
const disconnectTimers = new Map(); // `${roomId}:${pid}` -> Timeout

function clearPlayerDisconnectTimer(roomId, pid) {
  const key = `${roomId}:${pid}`;
  const t = disconnectTimers.get(key);
  if (t) {
    clearTimeout(t);
    disconnectTimers.delete(key);
  }
}

app.get("/healthz", (req, res) => {
  res.status(200).json({
    ok: true,
    uptime: Math.round(process.uptime()),
    activeRooms: Object.keys(rooms).length,
    connectedPlayers: Object.keys(playerSockets).length,
    serverNow: Date.now(),
  });
});

app.get("/api/ping", (req, res) => {
  res.status(200).json({ ok: true, serverNow: Date.now() });
});

// --- HTTP Rate Limiting ---
const httpRateLimits = new Map();
app.use((req, res, next) => {
  if (req.path.startsWith("/socket.io")) return next();
  const ip = req.ip || (req.socket && req.socket.remoteAddress) || "unknown";
  const now = Date.now();
  let entry = httpRateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + 60000 };
    httpRateLimits.set(ip, entry);
  }
  entry.count++;
  if (entry.count > 600) {
    return res.status(429).json({ error: "Too many requests" });
  }
  next();
});

const httpCleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of httpRateLimits) {
    if (now > entry.resetAt) httpRateLimits.delete(ip);
  }
}, 5 * 60 * 1000);
if (httpCleanupInterval.unref) httpCleanupInterval.unref();

app.use(express.static(path.join(__dirname, "public")));

app.get("/terms", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "terms.html"));
});

app.get("/privacy", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "privacy.html"));
});

// --- Input Validation Helpers ---
const VALID_GAME_TYPES = [
  "telepati",
  "isimSehir",
  "pictionary",
  "tabu",
  "sayiTahmin",
  "imposter",
  "bilBakalim",
];
const VALID_GENDERS = ["male", "female"];
const VALID_GAME_MODES = ["cift", "duo", "tek", "team"];
const MODE_GAME_TYPES = {
  cift: ["telepati", "isimSehir", "pictionary", "tabu", "sayiTahmin", "bilBakalim"],
  duo: ["telepati", "isimSehir", "pictionary", "tabu", "sayiTahmin", "bilBakalim"],
  tek: ["pictionary", "imposter", "bilBakalim"],
  team: ["tabu"],
};
const ALLOWED_EMOJIS = new Set([
  "👏", "😂", "😮", "🔥", "❤️", "🤔", "😎", "🎉", "💀", "🤣", "👀", "💪",
]);

function isGameSupportedForMode(gameType, gameMode) {
  return !!(
    MODE_GAME_TYPES[gameMode] && MODE_GAME_TYPES[gameMode].includes(gameType)
  );
}

// --- BİL BAKALIM SORU BANKASI (Zenginleştirilmiş) ---
const BIL_BAKALIM_QUESTIONS = [
  { q: "İnsan vücudunda yetişkin bir bireyde kaç kemik bulunur?", a: 206, unit: "kemik" },
  { q: "Birleşmiş Milletler'ce tanınan Dünya'da kaç ülke vardır?", a: 195, unit: "ülke" },
  { q: "Bir fil bir günde ortalama kaç litre su içer?", a: 150, unit: "litre" },
  { q: "Bir ahtapotun kaç kalbi vardır?", a: 3, unit: "kalp" },
  { q: "Türkiye'nin kaç ili vardır?", a: 81, unit: "il" },
  { q: "İnsan gözü yaklaşık kaç farklı rengi ayırt edebilir?", a: 10000000, unit: "renk" },
  { q: "Ortalama bir kümülüs bulutu kaç ton ağırlığındadır?", a: 500, unit: "ton" },
  { q: "Bir salyangoz kesintisiz en fazla kaç yıl uyuyabilir?", a: 3, unit: "yıl" },
  { q: "Güneş'ten Dünya'ya ışığın ulaşması yaklaşık kaç dakika sürer?", a: 8, unit: "dakika" },
  { q: "İnsan beyni yaklaşık kaç milyar nöron içerir?", a: 86, unit: "milyar" },
  { q: "Bir bal arısının kanadı saniyede ortalama kaç kez çırpar?", a: 200, unit: "kez" },
  { q: "Tek bir insan hücresindeki DNA açıldığında kaç metre uzunluğundadır?", a: 2, unit: "metre" },
  { q: "Dünya'nın en derin noktası Mariana Çukuru kaç metre derinliktedir?", a: 11034, unit: "metre" },
  { q: "Bir Nil timsahı doğada ortalama kaç yıl yaşayabilir?", a: 70, unit: "yıl" },
  { q: "Ortalama bir insan hayatı boyunca yaklaşık kaç kilometre yürür?", a: 160000, unit: "km" },
  { q: "Türkiye'nin yüzölçümü kaç km²'dir?", a: 783562, unit: "km²" },
  { q: "Bir zürafanın dili ortalama kaç santimetre uzunluğundadır?", a: 45, unit: "cm" },
  { q: "Dünyadaki tüm karıncaların toplam biyokütlesi yaklaşık kaç milyon tondur?", a: 12, unit: "milyon ton" },
  { q: "Bir insanın tüm kan damarlarının toplam uzunluğu yaklaşık kaç km'dir?", a: 100000, unit: "km" },
  { q: "Okyanusların ortalama derinliği kaç metredir?", a: 3688, unit: "metre" },
  { q: "Bir koala günde kaç saate kadar uyuyabilir?", a: 22, unit: "saat" },
  { q: "İnsan vücudundaki bakteri sayısı, insan hücresi sayısının yaklaşık kaç katıdır?", a: 1, unit: "kat" },
  { q: "Orta boy bir muz yaklaşık kaç kalori içerir?", a: 89, unit: "kalori" },
  { q: "Dünya'nın ekvator çevresinin uzunluğu kaç km'dir?", a: 40075, unit: "km" },
  { q: "En hızlı kuş olan gökdoğan dalışta kaç km/saat hıza ulaşabilir?", a: 389, unit: "km/saat" },
  { q: "Bir süt ineği hayatı boyunca ortalama kaç litre süt verir?", a: 200000, unit: "litre" },
  { q: "Türkiye'de yaklaşık kaç farklı kuş türü gözlemlenmiştir?", a: 500, unit: "tür" },
  { q: "Bir insanın saç teli yılda ortalama kaç cm uzar?", a: 15, unit: "cm" },
  { q: "Bir karınca kendi ağırlığının yaklaşık kaç katını taşıyabilir?", a: 50, unit: "kat" },
  { q: "Dünyanın en yüksek dağı Everest kaç metre yüksekliğindedir?", a: 8849, unit: "metre" },
  { q: "Ağrı Dağı'nın yüksekliği kaç metredir?", a: 5137, unit: "metre" },
  { q: "Ay ile Dünya arasındaki ortalama mesafe kaç bin kilometredir?", a: 384, unit: "bin km" },
  { q: "Standart bir piyanonun toplam kaç tuşu vardır?", a: 88, unit: "tuş" },
  { q: "Bir olimpik yüzme havuzu kaç metre uzunluğundadır?", a: 50, unit: "metre" },
  { q: "İnsan kalbi bir günde ortalama kaç bin kez atar?", a: 100, unit: "bin kez" },
  { q: "Eyfel Kulesi anten dahil kaç metre yüksekliğindedir?", a: 330, unit: "metre" },
  { q: " İstanbul Boğazı'nın uzunluğu yaklaşık kaç kilometredir?", a: 30, unit: "km" },
  { q: "Bir çita koşarken en fazla kaç km/saat hıza ulaşabilir?", a: 120, unit: "km/saat" },
  { q: "Satranç tahtasında toplam kaç kare bulunur?", a: 64, unit: "kare" },
  { q: "Periyodik tabloda kaç element bulunmaktadır?", a: 118, unit: "element" },
  { q: "Yetişkin bir insanın ağzında yirmi yaş dişleri dahil kaç diş bulunur?", a: 32, unit: "diş" },
  { q: "Bir maraton koşusu yaklaşık kaç kilometredir?", a: 42, unit: "km" },
  { q: "Dünya'nın Güneş etrafındaki hızı saniyede yaklaşık kaç kilometredir?", a: 30, unit: "km/sn" },
  { q: "Mavi balinanın dili yaklaşık kaç ton ağırlığındadır?", a: 3, unit: "ton" },
  { q: "Sesin havadaki hızı saniyede yaklaşık kaç metredir?", a: 343, unit: "m/sn" },
];

function sanitizeString(str, maxLength = 50) {
  if (typeof str !== "string") return "";
  return str
    .trim()
    .substring(0, maxLength)
    .replace(/<[^>]*>/g, "");
}

function normalizeTurkishWord(str, maxLength = 40) {
  const clean = sanitizeString(str, maxLength).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return clean.toLocaleUpperCase("tr-TR");
}

function editDistance(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return 99;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[a.length][b.length];
}

function randomDigits(length = 4) {
  const size = Math.max(1, Number(length) || 4);
  let digits = "";
  do {
    digits = "";
    for (let i = 0; i < size; i++) {
      digits += Math.floor(Math.random() * 10).toString();
    }
  } while (/^(\d)\1*$/.test(digits));
  return digits;
}

function isValidRoomId(id) {
  return typeof id === "string" && /^[A-Z0-9]{5,6}$/.test(id);
}

function getValidRoom(roomId) {
  if (typeof roomId === "string") roomId = roomId.toUpperCase().trim();
  if (!isValidRoomId(roomId)) return null;
  const r = rooms[roomId] || null;
  if (r) r.lastActivity = Date.now();
  return r;
}

function generateRoomId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id;
  do {
    id = "";
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (rooms[id]);
  return id;
}

// --- Non-Disruptive Socket Rate Limiting (drops spam without triggering client disconnect banners) ---
io.use((socket, next) => {
  const limits = { count: 0, resetAt: Date.now() + 1000 };
  const drawLimits = { count: 0, resetAt: Date.now() + 1000 };
  const activityLimits = { count: 0, resetAt: Date.now() + 1000 };

  socket.use((packet, nextPacket) => {
    try {
      const event = Array.isArray(packet) ? packet[0] : "";
      const now = Date.now();

      if (event === "drawData") {
        if (now > drawLimits.resetAt) {
          drawLimits.count = 0;
          drawLimits.resetAt = now + 1000;
        }
        drawLimits.count++;
        if (drawLimits.count > 180) {
          // Sessizce düşür — client'ta sahte bağlantı hatası üretme
          return;
        }
        return nextPacket();
      }

      if (event === "playerActivity" || event === "pingCheck" || event === "clientPing") {
        if (now > activityLimits.resetAt) {
          activityLimits.count = 0;
          activityLimits.resetAt = now + 1000;
        }
        activityLimits.count++;
        if (activityLimits.count > 25) return;
        return nextPacket();
      }

      if (now > limits.resetAt) {
        limits.count = 0;
        limits.resetAt = now + 1000;
      }
      limits.count++;
      if (limits.count > 50) {
        return;
      }
      nextPacket();
    } catch (err) {
      console.error("[Middleware Error]:", err.message);
    }
  });
  next();
});

// --- Simple Handshake Auth ---
io.use((socket, next) => {
  const auth = socket.handshake.auth || {};
  const rawId = sanitizeString(auth.playerId || "", 64);
  socket.userId = rawId || `anon_${socket.id}`;
  socket.lang =
    typeof auth.lang === "string" && ["tr", "en", "ar"].includes(auth.lang)
      ? auth.lang
      : "tr";
  next();
});

function getSocketId(playerId) {
  return playerSockets[playerId] || null;
}

function emitToPlayer(playerId, event, payload) {
  const sid = getSocketId(playerId);
  if (sid) io.to(sid).emit(event, payload);
}

// --- Zero-Crash Room Timer & Epoch Manager ---
function scheduleRoomTimeout(room, fn, delayMs, expectedEpoch) {
  if (!room) return null;
  if (!room._timers) room._timers = new Set();
  const epoch = expectedEpoch !== undefined ? expectedEpoch : room.gameEpoch;
  const handle = setTimeout(() => {
    if (room._timers) room._timers.delete(handle);
    if (!rooms[room.id] || rooms[room.id] !== room) return;
    if (epoch !== undefined && room.gameEpoch !== epoch) return;
    try {
      fn();
    } catch (err) {
      console.error(`[RoomTimerError][room=${room.id}]:`, err);
    }
  }, Math.max(0, Number(delayMs) || 0));
  room._timers.add(handle);
  return handle;
}

function cancelRoomTimeout(room, handle) {
  if (!handle) return null;
  clearTimeout(handle);
  if (room && room._timers) room._timers.delete(handle);
  return null;
}

function clearAllRoomTimers(room) {
  if (!room) return;
  const timerKeys = [
    "pictionaryTimer",
    "tabuTimer",
    "imposterTimer",
    "isimSehirTimer",
    "sayiTahminTimer",
    "telepatiTimer",
    "bilBakalimTimer",
  ];
  for (const key of timerKeys) {
    if (room[key]) {
      clearTimeout(room[key]);
      room[key] = null;
    }
  }
  if (Array.isArray(room.pictionaryHintTimers)) {
    room.pictionaryHintTimers.forEach((t) => clearTimeout(t));
    room.pictionaryHintTimers = [];
  }
  if (room._timers) {
    for (const t of room._timers) {
      clearTimeout(t);
    }
    room._timers.clear();
  }
  room.phaseEndsAt = null;
}

// Safe Socket Event Registration — guarantees no handler can crash Node.js
function onSafe(socket, eventName, handler) {
  socket.on(eventName, (...args) => {
    try {
      handler(...args);
    } catch (err) {
      console.error(
        `[SocketHandlerError][event=${eventName}][user=${socket.userId}]:`,
        err
      );
    }
  });
}

const TURKISH_LETTERS = [
  "A", "B", "C", "Ç", "D", "E", "F", "G", "H", "I", "İ", "J", "K", "L",
  "M", "N", "O", "Ö", "P", "R", "S", "Ş", "T", "U", "Ü", "V", "Y", "Z",
];
const CATEGORIES = ["İSİM", "ŞEHİR", "HAYVAN"];

const EXAMPLES = {
  A: { İSİM: "Ayşe", ŞEHİR: "Ankara", HAYVAN: "Aslan" },
  B: { İSİM: "Burak", ŞEHİR: "Bursa", HAYVAN: "Balina" },
  C: { İSİM: "Cem", ŞEHİR: "Canberra", HAYVAN: "Ceylan" },
  Ç: { İSİM: "Çiğdem", ŞEHİR: "Çanakkale", HAYVAN: "Çakal" },
  D: { İSİM: "Deniz", ŞEHİR: "Denizli", HAYVAN: "Deve" },
  E: { İSİM: "Elif", ŞEHİR: "Edirne", HAYVAN: "Eşek" },
  F: { İSİM: "Fatma", ŞEHİR: "Frankfurt", HAYVAN: "Flamingo" },
  G: { İSİM: "Gül", ŞEHİR: "Gaziantep", HAYVAN: "Gorilla" },
  H: { İSİM: "Hakan", ŞEHİR: "Hatay", HAYVAN: "Hamster" },
  I: { İSİM: "Işıl", ŞEHİR: "Isparta", HAYVAN: "Iguana" },
  İ: { İSİM: "İrem", ŞEHİR: "İstanbul", HAYVAN: "İnek" },
  J: { İSİM: "Jale", ŞEHİR: "Johannesburg", HAYVAN: "Jaguar" },
  K: { İSİM: "Kemal", ŞEHİR: "Konya", HAYVAN: "Kanguru" },
  L: { İSİM: "Leyla", ŞEHİR: "Londra", HAYVAN: "Lama" },
  M: { İSİM: "Murat", ŞEHİR: "Mersin", HAYVAN: "Maymun" },
  N: { İSİM: "Naz", ŞEHİR: "Nevşehir", HAYVAN: "Narval" },
  O: { İSİM: "Okan", ŞEHİR: "Ordu", HAYVAN: "Okapi" },
  Ö: { İSİM: "Özge", ŞEHİR: "Ödenburg", HAYVAN: "Ördek" },
  P: { İSİM: "Pınar", ŞEHİR: "Paris", HAYVAN: "Penguen" },
  R: { İSİM: "Rüya", ŞEHİR: "Rize", HAYVAN: "Rakun" },
  S: { İSİM: "Selin", ŞEHİR: "Samsun", HAYVAN: "Sincap" },
  Ş: { İSİM: "Şeyma", ŞEHİR: "Şanlıurfa", HAYVAN: "Şahin" },
  T: { İSİM: "Tolga", ŞEHİR: "Trabzon", HAYVAN: "Tavşan" },
  U: { İSİM: "Umut", ŞEHİR: "Uşak", HAYVAN: "Uskumru" },
  Ü: { İSİM: "Ümit", ŞEHİR: "Üsküp", HAYVAN: "Üveyik" },
  V: { İSİM: "Volkan", ŞEHİR: "Van", HAYVAN: "Vaşak" },
  Y: { İSİM: "Yasemin", ŞEHİR: "Yozgat", HAYVAN: "Yunus" },
  Z: { İSİM: "Zeynep", ŞEHİR: "Zonguldak", HAYVAN: "Zebra" },
};

const TABU_WORDS = [
  { word: "ARABA", forbidden: ["MOTOR", "TEKERLEK", "SÜRMEK", "ARAÇ", "TRAFİK"] },
  { word: "GÜNEŞ", forbidden: ["IŞIK", "SICAK", "GÖKYÜZÜ", "YILDIZ", "GÜNDÜZ"] },
  { word: "TELEFON", forbidden: ["ARAMAK", "KONUŞMAK", "CEP", "MESAJ", "EKRAN"] },
  { word: "OKUL", forbidden: ["ÖĞRETMEN", "ÖĞRENCİ", "DERS", "SINIF", "EĞİTİM"] },
  { word: "HASTANE", forbidden: ["DOKTOR", "HASTA", "İLAÇ", "AMELİYAT", "HEMŞİRE"] },
  { word: "FUTBOL", forbidden: ["TOP", "GOL", "SAHA", "MAÇ", "OYUNCU"] },
  { word: "DENİZ", forbidden: ["SU", "DALGA", "KUMSAL", "YÜZMEK", "OKYANUS"] },
  { word: "UÇAK", forbidden: ["UÇMAK", "PİLOT", "GÖKYÜZÜ", "HAVALİMANI", "KANAT"] },
  { word: "KİTAP", forbidden: ["OKUMAK", "SAYFA", "YAZAR", "KÜTÜPHANE", "ROMAN"] },
  { word: "MÜZİK", forbidden: ["ŞARKI", "ENSTRÜMAN", "DİNLEMEK", "NOTA", "MELODİ"] },
  { word: "SİNEMA", forbidden: ["FİLM", "İZLEMEK", "EKRAN", "OYUNCU", "BİLET"] },
  { word: "BİLGİSAYAR", forbidden: ["EKRAN", "KLAVYE", "MOUSE", "İNTERNET", "PROGRAM"] },
  { word: "PİZZA", forbidden: ["HAMUR", "PEYNİR", "İTALYAN", "DİLİM", "FIRIN"] },
  { word: "DOKTOR", forbidden: ["HASTA", "HASTANE", "İLAÇ", "MUAYENE", "SAĞLIK"] },
  { word: "ÖĞRETMEN", forbidden: ["OKUL", "DERS", "ÖĞRENCİ", "SINIF", "EĞİTİM"] },
  { word: "POLİS", forbidden: ["SUÇ", "KANUN", "KARAKOL", "EMNİYET", "SİREN"] },
  { word: "KÖPEK", forbidden: ["HAVLAMAK", "KUYRUK", "MAMA", "PATİ", "HAYVAN"] },
  { word: "KEDİ", forbidden: ["MİYAVLAMAK", "PATİ", "KUYRUK", "TÜYLÜ", "HAYVAN"] },
  { word: "BEBEK", forbidden: ["ÇOCUK", "AĞLAMAK", "KÜÇÜK", "ANNE", "DOĞMAK"] },
  { word: "DÜĞÜN", forbidden: ["EVLİLİK", "GELİN", "DAMAT", "NİKAH", "DANS"] },
  { word: "BAYRAM", forbidden: ["TATİL", "ŞEKER", "KURBAN", "KUTLAMA", "ZİYARET"] },
  { word: "TATİL", forbidden: ["DİNLENMEK", "SEYAHAT", "OTEL", "YAZ", "GEZİ"] },
  { word: "YAĞMUR", forbidden: ["SU", "BULUT", "ISLANMAK", "ŞEMSİYE", "DAMLA"] },
  { word: "KAR", forbidden: ["BEYAZ", "SOĞUK", "KIŞ", "KARDAN ADAM", "ERİMEK"] },
  { word: "RÜYA", forbidden: ["UYKU", "GÖRMEK", "GECE", "HAYAL", "UYUMAK"] },
  { word: "AŞK", forbidden: ["SEVGİ", "KALP", "SEVGİLİ", "ROMANTİK", "SEVMEK"] },
  { word: "ARKADAŞ", forbidden: ["DOST", "BERABER", "OKUL", "YAKIN", "SIRDAŞ"] },
  { word: "ANNE", forbidden: ["BABA", "ÇOCUK", "KADIN", "AİLE", "DOĞUM"] },
  { word: "BABA", forbidden: ["ANNE", "ÇOCUK", "ERKEK", "AİLE", "EVLAT"] },
  { word: "ÇOCUK", forbidden: ["KÜÇÜK", "BEBEK", "ANNE", "BABA", "OYUN"] },
  { word: "UYKU", forbidden: ["YATAK", "GECE", "UYUMAK", "RÜYA", "YORGUN"] },
  { word: "KAHVALTI", forbidden: ["SABAH", "YEMEK", "ÇAY", "YUMURTA", "EKMEK"] },
  { word: "AKŞAM YEMEĞİ", forbidden: ["GECE", "SOFRA", "YİYECEK", "AİLE", "MUTFAK"] },
  { word: "ÇAY", forbidden: ["İÇMEK", "SICAK", "BARDAK", "DEMLİK", "ŞEKER"] },
  { word: "KAHVE", forbidden: ["İÇMEK", "FİNCAN", "SICAK", "KAFEİN", "TÜRK"] },
  { word: "DONDURMA", forbidden: ["SOĞUK", "TATLI", "YEMEK", "KÜLAH", "YAZ"] },
  { word: "ÇİKOLATA", forbidden: ["TATLI", "KAKAO", "SÜTLÜ", "BİTTER", "ŞEKER"] },
  { word: "MARKET", forbidden: ["ALIŞVERİŞ", "MAĞAZA", "ÜRÜN", "KASA", "REYON"] },
  { word: "PARK", forbidden: ["AĞAÇ", "BANK", "YEŞİL", "YÜRÜMEK", "BAHÇE"] },
  { word: "ASKER", forbidden: ["ORDU", "SİLAH", "NÖBET", "VATAN", "ÜNİFORMA"] },
  { word: "BAYRAK", forbidden: ["KIRMIZI", "BEYAZ", "AY", "YILDIZ", "VATAN"] },
  { word: "İSTANBUL", forbidden: ["ŞEHİR", "BOĞAZ", "KÖPRÜ", "BÜYÜK", "TÜRKİYE"] },
  { word: "ANKARA", forbidden: ["BAŞKENT", "ŞEHİR", "MECLİS", "ANITKABİR", "TÜRKİYE"] },
  { word: "TRABZON", forbidden: ["KARADENİZ", "ŞEHİR", "HAMSİ", "YEŞİL", "UZUNGÖL"] },
  { word: "GALATASARAY", forbidden: ["FUTBOL", "SARI", "KIRMIZI", "TAKIM", "ASLAN"] },
  { word: "FENERBAHÇE", forbidden: ["FUTBOL", "SARI", "LACİVERT", "TAKIM", "KANARYA"] },
  { word: "BEŞİKTAŞ", forbidden: ["FUTBOL", "SİYAH", "BEYAZ", "TAKIM", "KARTAL"] },
  { word: "RAMAZAN", forbidden: ["ORUÇ", "İFTAR", "SAHUR", "PİDE", "DAVUL"] },
  { word: "YILBAŞI", forbidden: ["ARALIK", "AĞAÇ", "HEDİYE", "GECE", "GERİ SAYIM"] },
  { word: "KAMERA", forbidden: ["FOTOĞRAF", "ÇEKİM", "VİDEO", "LENS", "KAYIT"] },
  { word: "LAHMACUN", forbidden: ["KIYMA", "LİMON", "MAYDANOZ", "FIRIN", "ACILI"] },
  { word: "KEBAP", forbidden: ["ADANA", "URFA", "ET", "ŞİŞ", "MANGAL"] },
  { word: "KULAKLIK", forbidden: ["MÜZİK", "SES", "KULAK", "KABLO", "BLUETOOTH"] },
  { word: "PASAPORT", forbidden: ["YURT DIŞI", "VİZE", "HAVALİMANI", "SEYAHAT", "ÜLKE"] },
  { word: "ASANSÖR", forbidden: ["KAT", "BİNA", "İNMEK", "ÇIKMAK", "DÜĞME"] },
  { word: "AYNA", forbidden: ["BAKMAK", "YANSIMA", "CAM", "GÖRÜNTÜ", "BANYO"] },
  { word: "ŞEMSİYE", forbidden: ["YAĞMUR", "ISLANMAK", "AÇMAK", "HAVA", "GÜNEŞ"] },
  { word: "BAVUL", forbidden: ["TATİL", "EŞYA", "KIYAFET", "YOLCULUK", "ÇANTA"] },
  { word: "DEPREM", forbidden: ["SARSINTI", "FAY", "BİNA", "AFET", "ŞİDDET"] },
  { word: "PİLATES", forbidden: ["SPOR", "MAT", "ESNEMEK", "EGZERSİZ", "SALON"] },
];

const PICTIONARY_WORDS = [
  "ARABA", "EV", "AĞAÇ", "GÜNEŞ", "YILDIZ", "AY", "BULUT", "YAĞMUR", "KAR",
  "DENİZ", "BALIK", "KEDİ", "KÖPEK", "KUŞ", "KELEBEK", "ÇİÇEK", "GÜL", "KALP",
  "YÜZÜK", "PASTA", "DONDURMA", "PİZZA", "HAMBURGER", "ELMA", "MUZ", "ÇİLEK",
  "KARPUZ", "PORTAKAL", "ÜZÜM", "ARMUT", "FUTBOL", "BASKETBOL", "BİSİKLET",
  "UÇAK", "GEMİ", "TREN", "ROKET", "HELİKOPTER", "OTOBÜS", "MOTOSİKLET",
  "TELEFON", "BİLGİSAYAR", "TELEVİZYON", "KAMERA", "SAAT", "GÖZLÜK",
  "ŞEMSİYE", "ÇANTA", "AYAKKABI", "ŞAPKA", "KİTAP", "KALEM", "MASA",
  "SANDALYE", "YATAK", "LAMBA", "ANAHTAR", "MAKAS", "BARDAK", "TABAK",
  "GÖKKUŞAĞI", "YANARDAĞ", "PALMİYE", "KÖPRÜ", "KALE", "PİRAMİT", "BAYRAK",
  "MERDİVEN", "ÇİT", "KUYU", "ASLAN", "FİL", "ZÜRAFA", "PENGUEN", "YUNUS",
  "KAPLUMBAĞA", "YILAN", "TAVŞAN", "MAYMUN", "KARTAL", "KARDAN ADAM",
  "DENİZ FENERİ", "TELESKOP", "MİKROFON", "GİTAR", "AHTAPOT", "KAKTÜS",
  "PARAŞÜT", "PUSULA", "KRAL TACI",
];

const IMPOSTER_WORDS = [
  { word: "PİZZA", hint: "Yiyecek" },
  { word: "KÖPEK", hint: "Hayvan" },
  { word: "KEDİ", hint: "Hayvan" },
  { word: "İSTANBUL", hint: "Şehir" },
  { word: "FUTBOL", hint: "Spor" },
  { word: "ARABA", hint: "Araç" },
  { word: "GÜNEŞ", hint: "Gökyüzü" },
  { word: "OKUL", hint: "Bina" },
  { word: "DENİZ", hint: "Doğa" },
  { word: "SİNEMA", hint: "Eğlence" },
  { word: "KAHVALTI", hint: "Öğün" },
  { word: "HASTANE", hint: "Bina" },
  { word: "UÇAK", hint: "Ulaşım" },
  { word: "KİTAP", hint: "Nesne" },
  { word: "MÜZİK", hint: "Sanat" },
  { word: "BAYRAM", hint: "Kutlama" },
  { word: "YAĞMUR", hint: "Hava Durumu" },
  { word: "AŞK", hint: "Duygu" },
  { word: "DONDURMA", hint: "Yiyecek" },
  { word: "PLAJ", hint: "Mekan" },
  { word: "DOKTOR", hint: "Meslek" },
  { word: "GALATASARAY", hint: "Spor Kulübü" },
  { word: "RAMAZAN", hint: "Kültür" },
  { word: "DÜĞÜN", hint: "Tören" },
  { word: "BEBEK", hint: "İnsan" },
  { word: "KAHVE", hint: "İçecek" },
  { word: "KONSER", hint: "Etkinlik" },
  { word: "METRO", hint: "Ulaşım" },
  { word: "KAMP", hint: "Aktivite" },
  { word: "ASTRONOT", hint: "Meslek" },
];

// ============ BAĞLANTI VE SOCKET OLAYLARI ============

io.on("connection", (socket) => {
  const origin =
    socket.handshake.headers.origin ||
    socket.handshake.headers.referer ||
    "unknown";
  const playerId = socket.userId;

  // Eğer aynı oyuncunun eski bir socket'i hala açıksa, eskiyi superseded olarak işaretle
  const prevSocketId = playerSockets[playerId];
  if (prevSocketId && prevSocketId !== socket.id) {
    const prevSocket = io.sockets.sockets.get(prevSocketId);
    if (prevSocket) {
      prevSocket._superseded = true;
    }
  }
  playerSockets[playerId] = socket.id;

  // Eğer oyuncu zaten aktif bir odadaysa, anında socket'i odaya bağla ve disconnect sayacını durdur
  const existingRoomOnConnect = findRoomIdByPlayer(playerId);
  if (existingRoomOnConnect && rooms[existingRoomOnConnect]) {
    const r = rooms[existingRoomOnConnect];
    const p = findPlayerInRoom(r, playerId);
    if (p) {
      clearPlayerDisconnectTimer(existingRoomOnConnect, playerId);
      const wasDisconnected = !!p.disconnected;
      p.disconnected = false;
      p.disconnectedAt = null;
      p.socketId = socket.id;
      if (r.passPlay) {
        const ppId = "passplay_" + playerId;
        playerSockets[ppId] = socket.id;
        const p2 = findPlayerInRoom(r, ppId);
        if (p2) p2.socketId = socket.id;
      }
      socket.join(existingRoomOnConnect);
      if (wasDisconnected) {
        io.to(existingRoomOnConnect).emit("playerReconnected", {
          playerId,
          username: p.username,
        });
      }
    }
  }

  console.log(
    `Yeni bağlantı: socketId=${socket.id} userId=${playerId} origin=${origin} transport=${socket.conn.transport.name} recovered=${socket.recovered}`
  );

  // --- CANLI PING & SAAT SENKRONİZASYONU ---
  onSafe(socket, "pingCheck", (clientSentAt, ack) => {
    const payload = { clientSentAt, serverNow: Date.now() };
    if (typeof ack === "function") ack(payload);
    else socket.emit("pongCheck", payload);
  });

  onSafe(socket, "clientPing", (data = {}) => {
    const d = data && typeof data === "object" ? data : {};
    socket.emit("serverPong", {
      clientTime: d.clientTime || Date.now(),
      serverTime: Date.now(),
    });
  });

  onSafe(socket, "setLanguage", (data = {}) => {
    const d = data && typeof data === "object" ? data : {};
    const lang = sanitizeString(d.lang, 5).toLowerCase();
    socket.lang = ["tr", "en", "ar"].includes(lang) ? lang : "tr";
  });

  // --- CANLI YAZIYOR / AKTİVİTE GÖSTERGESİ ---
  onSafe(socket, "playerActivity", (data = {}) => {
    const d = data && typeof data === "object" ? data : {};
    const room = getValidRoom(d.roomId);
    if (!room || room.gameStatus !== "playing") return;
    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) return;
    const allowedStates = ["typing", "idle", "progress", "drawing"];
    const state = allowedStates.includes(d.state) ? d.state : "typing";
    const progress =
      typeof d.progress === "number"
        ? Math.max(0, Math.min(10, Math.floor(d.progress)))
        : undefined;
    socket.to(room.id).emit("playerActivity", {
      playerId: pid,
      username: player.username,
      state,
      progress,
    });
  });

  // --- ODA DURUM SENKRONİZASYONU İSTEĞİ (sekme dönüşü / anlık toparlanma) ---
  onSafe(socket, "requestRoomSync", (data = {}) => {
    const d = data && typeof data === "object" ? data : {};
    const room = getValidRoom(d.roomId);
    if (!room) {
      socket.emit("rejoinFailed");
      return;
    }
    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) {
      socket.emit("rejoinFailed");
      return;
    }
    clearPlayerDisconnectTimer(room.id, pid);
    player.disconnected = false;
    player.disconnectedAt = null;
    player.socketId = socket.id;
    playerSockets[pid] = socket.id;
    if (room.passPlay) {
      const ppId = "passplay_" + pid;
      playerSockets[ppId] = socket.id;
      const p2 = findPlayerInRoom(room, ppId);
      if (p2) p2.socketId = socket.id;
    }
    socket.join(room.id);
    emitLobbyUpdate(room.id);
    sendRoomStateSync(room, socket, pid);
  });

  // --- ODA OLUŞTURMA ---
  onSafe(socket, "createRoom", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const pid = socket.userId;

    // Eski odadaysa temizce çıkar
    const prevRoomId = findRoomIdByPlayer(pid);
    if (prevRoomId && rooms[prevRoomId]) {
      socket.leave(prevRoomId);
      removePlayerFromRoom(prevRoomId, pid);
    }

    const roomId = generateRoomId();

    const gameType = VALID_GAME_TYPES.includes(data.gameType)
      ? data.gameType
      : "telepati";
    const gameMode = VALID_GAME_MODES.includes(data.gameMode)
      ? data.gameMode
      : "cift";
    const username = sanitizeString(data.username, 12) || "Oyuncu";
    const gender = VALID_GENDERS.includes(data.gender) ? data.gender : "male";

    if (!isGameSupportedForMode(gameType, gameMode)) {
      socket.emit("gameError", serverT("tek_pictionary", socket.lang));
      return;
    }

    let count = parseInt(data.coupleCount, 10);
    if (gameMode === "duo") {
      if (!count || count < 1) count = 1;
    } else {
      if (!count || count < 2) count = 2;
    }
    if (count > 5) count = 5;

    let rounds = parseInt(data.roundCount, 10);
    if (!rounds || rounds < 1) rounds = 5;
    if (rounds > 20) rounds = 20;

    let time = parseInt(data.roundTime, 10);
    if (!time || time < 5) time = 10;
    if (time > 120) time = 120;

    const hostPlayer = {
      id: pid,
      socketId: socket.id,
      username: username,
      gender: gender,
      isHost: true,
      disconnected: false,
      disconnectedAt: null,
    };

    let teams = [];
    let players = [];
    let maxPlayers = 0;
    let teamGroups = [];

    if (gameMode === "tek") {
      players.push(hostPlayer);
      maxPlayers = Math.min(Math.max(parseInt(data.maxPlayers, 10) || 10, 2), 12);
    } else if (gameMode === "team") {
      maxPlayers = parseInt(data.maxPlayers, 10) || 6;
      if (maxPlayers < 4) maxPlayers = 4;
      if (maxPlayers > 10) maxPlayers = 10;
      teamGroups = [
        {
          id: 0,
          name: "Takım A",
          color: "#3498db",
          players: [hostPlayer],
          describerIndex: 0,
          score: 0,
        },
        {
          id: 1,
          name: "Takım B",
          color: "#e74c3c",
          players: [],
          describerIndex: 0,
          score: 0,
        },
      ];
    } else {
      for (let i = 0; i < count; i++) {
        teams.push({ id: i, name: `Takım ${i + 1}`, p1: null, p2: null });
      }
      teams[0].p1 = hostPlayer;
    }

    rooms[roomId] = {
      id: roomId,
      gameEpoch: 0,
      _timers: new Set(),
      phaseEndsAt: null,
      gameMode: gameMode,
      teams: teams,
      teamGroups: teamGroups,
      currentTeamGroupIndex: 0,
      players: players,
      maxPlayers: maxPlayers,
      spectators: [],
      gameStatus: "waiting",
      createdAt: Date.now(),
      lastActivity: Date.now(),
      gameType: gameType,
      currentPairIndex: 0,
      roundCount: rounds,
      roundTime: time,
      currentRound: 1,
      pairs: [],
      moves: {},
      scoreLocked: false,
      telepatiTimer: null,
      telepatiLogs: [],
      soloPlayers: [],
      currentDrawerIndex: 0,
      // Pictionary specific
      pictionaryScores: {},
      pictionaryUsedWords: [],
      pictionaryDrawerToggle: 0,
      pictionaryGuessOrder: [],
      pictionaryStrokes: [],
      pictionaryRevealedIndices: [],
      pictionaryHintTimers: [],
      pictionaryLogs: [],
      pictionaryTimer: null,
      // İsim Şehir specific
      currentLetter: null,
      currentCategory: null,
      categoryIndex: 0,
      isimSehirScores: {},
      isimSehirLocked: false,
      isimSehirLogs: [],
      usedLetters: [],
      isimSehirTimer: null,
      // Tabu specific
      tabuScores: {},
      tabuUsedWords: [],
      tabuTimer: null,
      tabuCurrentWord: null,
      tabuDescriberId: null,
      tabuGuesserId: null,
      tabuGuesserIds: [],
      tabuDescriberToggle: 0,
      tabuPassesLeft: 3,
      tabuStreak: 0,
      _tabuCardLocked: false,
      tabuLogs: [],
      // Sayı Tahmin specific
      sayiTahminSubPhase: null,
      sayiTahminSecrets: {},
      sayiTahminGuesses: {},
      sayiTahminPendingGuesses: {},
      sayiTahminCurrentTurn: null,
      sayiTahminRound: 1,
      sayiTahminDigitCount: Math.max(
        3,
        Math.min(6, parseInt(data.digitCount, 10) || 4)
      ),
      sayiTahminTimer: null,
      sayiTahminTieCount: 0,
      // Imposter specific
      imposterUsedWords: [],
      imposterSubmissions1: {},
      imposterSubmissions2: {},
      imposterVotes: {},
      imposterPhase: null,
      imposterScores: {},
      _imposterPhaseLock: false,
      imposterTimer: null,
      // Bil Bakalım specific
      bilBakalimScores: {},
      bilBakalimAnswers: {},
      bilBakalimCurrentQ: null,
      bilBakalimUsedQIndices: [],
      bilBakalimLastResult: null,
      bilBakalimSoloMode: false,
      bilBakalimContestants: [],
      _bilBakalimQuestionLocked: false,
      bilBakalimTimer: null,
      bilBakalimTargetScore: Math.min(
        Math.max(parseInt(data.targetScore, 10) || 10, 5),
        20
      ),
    };

    // --- Pass & Play desteği ---
    if (data.passPlay === true && gameMode === "duo") {
      rooms[roomId].passPlay = true;
      const p2Username = sanitizeString(data.p2Username, 12) || "Oyuncu 2";
      const p2Gender = data.p2Gender === "female" ? "female" : "male";
      const p2Id = "passplay_" + socket.userId;
      const p2 = {
        id: p2Id,
        socketId: socket.id,
        username: p2Username,
        gender: p2Gender,
        isHost: false,
        disconnected: false,
        disconnectedAt: null,
      };
      if (!rooms[roomId].teams[0]) {
        rooms[roomId].teams[0] = { id: 0, name: "Takım 1", p1: null, p2: null };
      }
      rooms[roomId].teams[0].p2 = p2;
      playerSockets[p2Id] = socket.id;
      console.log(
        `Pass&Play Oda: ${roomId} | P1:${username} P2:${p2Username}`
      );
    }

    console.log(
      `Oda Kuruldu: ${roomId} | Mod: ${gameMode} | Oyun: ${gameType} | Tur: ${rounds} | Süre: ${time}`
    );

    socket.join(roomId);
    socket.emit("roomCreated", roomId);
    emitLobbyUpdate(roomId);
  });

  // --- ODAYA KATILMA ---
  onSafe(socket, "joinRoom", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const cleanRoomId =
      typeof data.roomId === "string" ? data.roomId.toUpperCase().trim() : "";
    const cleanUsername = sanitizeString(data.username, 12) || "Oyuncu";
    const cleanGender = VALID_GENDERS.includes(data.gender)
      ? data.gender
      : "male";
    const room = getValidRoom(cleanRoomId);
    if (!room) {
      socket.emit("gameError", serverT("room_not_found", socket.lang));
      return;
    }

    const pid = socket.userId;
    const existingRoomId = findRoomIdByPlayer(pid);
    if (existingRoomId && existingRoomId !== cleanRoomId) {
      socket.leave(existingRoomId);
      removePlayerFromRoom(existingRoomId, pid);
    }

    // Zaten odada mı?
    const existingPlayer = findPlayerInRoom(room, pid);
    if (existingPlayer) {
      clearPlayerDisconnectTimer(cleanRoomId, pid);
      existingPlayer.socketId = socket.id;
      existingPlayer.disconnected = false;
      existingPlayer.disconnectedAt = null;
      playerSockets[pid] = socket.id;
      socket.join(cleanRoomId);
      socket.emit("joinedRoom", cleanRoomId);
      io.to(cleanRoomId).emit("playerReconnected", {
        playerId: pid,
        username: existingPlayer.username,
      });
      emitLobbyUpdate(cleanRoomId);
      if (room.gameStatus === "playing") {
        sendRoomStateSync(room, socket, pid);
      }
      return;
    }

    const newPlayer = {
      id: pid,
      socketId: socket.id,
      username: cleanUsername,
      gender: cleanGender,
      isHost: false,
      disconnected: false,
      disconnectedAt: null,
    };

    if (room.gameStatus === "waiting") {
      if (room.gameMode === "tek") {
        if (room.maxPlayers > 0 && room.players.length >= room.maxPlayers) {
          room.spectators.push(newPlayer);
        } else {
          room.players.push(newPlayer);
        }
      } else if (
        room.gameMode === "duo" &&
        room.teams &&
        room.teams[0] &&
        !room.teams[0].p2
      ) {
        room.teams[0].p2 = newPlayer;
      } else if (
        room.gameMode === "duo" &&
        room.teams &&
        room.teams[0] &&
        !room.teams[0].p1
      ) {
        room.teams[0].p1 = newPlayer;
      } else {
        room.spectators.push(newPlayer);
      }
    } else {
      room.spectators.push(newPlayer);
    }

    playerSockets[pid] = socket.id;
    socket.join(cleanRoomId);
    socket.emit("joinedRoom", cleanRoomId);
    emitLobbyUpdate(cleanRoomId);

    // Oyun devam ediyorsa yeni katılan izleyiciyi direkt canlı oyun ekranına senkronize et
    if (room.gameStatus === "playing") {
      sendRoomStateSync(room, socket, pid);
    }
  });

  // --- TAKIM SEÇME (ÇİFT / DUO MODU: Takım veya İzleyici Arası Esnek Geçiş) ---
  onSafe(socket, "selectTeam", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "waiting") return;
    if (room.gameMode !== "cift" && room.gameMode !== "duo") return;

    const { teamIndex, slot } = data;
    if (
      !Number.isInteger(teamIndex) ||
      teamIndex < 0 ||
      teamIndex >= room.teams.length
    ) {
      return;
    }
    if (slot !== "p1" && slot !== "p2") return;

    const targetTeam = room.teams[teamIndex];
    if (targetTeam[slot] !== null) return;

    const pid = socket.userId;
    let player = null;

    // Spectatordan veya başka bir takım slotundan oyuncuyu bul ve taşı
    const specIdx = room.spectators.findIndex((p) => p.id === pid);
    if (specIdx !== -1) {
      player = room.spectators.splice(specIdx, 1)[0];
    } else {
      for (const t of room.teams) {
        if (t.p1 && t.p1.id === pid) {
          player = t.p1;
          t.p1 = null;
          break;
        }
        if (t.p2 && t.p2.id === pid) {
          player = t.p2;
          t.p2 = null;
          break;
        }
      }
    }

    if (!player) return;
    targetTeam[slot] = player;
    emitLobbyUpdate(room.id);
  });

  // --- TAKIM MODU: Takıma katılma / değiştirme ---
  onSafe(socket, "joinTeamGroup", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room) return;
    if (room.gameMode !== "team") return;
    if (room.gameStatus !== "waiting") return;
    const { groupIndex } = data;
    if (
      !Number.isInteger(groupIndex) ||
      groupIndex < 0 ||
      groupIndex >= (room.teamGroups || []).length
    ) {
      return;
    }

    const pid = socket.userId;
    let player = null;
    for (const g of room.teamGroups) {
      const idx = g.players.findIndex((p) => p.id === pid);
      if (idx !== -1) {
        player = g.players.splice(idx, 1)[0];
        break;
      }
    }
    if (!player) {
      const idx = room.spectators.findIndex((p) => p.id === pid);
      if (idx !== -1) {
        player = room.spectators.splice(idx, 1)[0];
      }
    }
    if (!player) return;

    room.teamGroups[groupIndex].players.push(player);
    emitLobbyUpdate(room.id);
  });

  // --- OYUN BAŞLATMA ---
  onSafe(socket, "startGame", (rawRoomId) => {
    const roomId =
      typeof rawRoomId === "string" ? rawRoomId.toUpperCase().trim() : "";
    const room = getValidRoom(roomId);
    if (!room) return;
    if (room.gameStatus === "playing") return;

    const pid = socket.userId;
    if (!isPlayerHost(room, pid)) {
      socket.emit("gameError", serverT("only_host_start", socket.lang));
      return;
    }

    clearAllRoomTimers(room);
    room.gameEpoch = (room.gameEpoch || 0) + 1;
    const epoch = room.gameEpoch;

    // --- IMPOSTER OYUNU ---
    if (room.gameType === "imposter") {
      if (room.gameMode !== "tek") {
        socket.emit("gameError", serverT("imposter_tek", socket.lang));
        return;
      }
      const activePlayers = (room.players || []).filter((p) => !p.disconnected);
      if (activePlayers.length < 3) {
        socket.emit("gameError", serverT("imposter_min3", socket.lang));
        return;
      }
      room.gameStatus = "playing";
      room.currentRound = 1;
      room.roundCount = room.roundCount || 5;
      room.roundTime = room.roundTime || 60;
      room.imposterUsedWords = [];
      room.imposterSubmissions1 = {};
      room.imposterSubmissions2 = {};
      room.imposterVotes = {};
      room.imposterPhase = null;
      room._imposterPhaseLock = false;
      room.imposterScores = {};
      room.players.forEach((p) => {
        room.imposterScores[p.id] = 0;
      });

      io.to(roomId).emit("imposterStart", {
        roundCount: room.roundCount,
        roundTime: room.roundTime,
        serverNow: Date.now(),
      });

      scheduleRoomTimeout(room, () => startImposterRound(roomId), 2000, epoch);
      return;
    }

    // --- TEK MOD ---
    if (room.gameMode === "tek") {
      if (!isGameSupportedForMode(room.gameType, "tek")) {
        socket.emit("gameError", serverT("tek_pictionary", socket.lang));
        return;
      }
      const activePlayers = (room.players || []).filter((p) => !p.disconnected);
      if (activePlayers.length < 2) {
        socket.emit("gameError", serverT("min2_players", socket.lang));
        return;
      }

      if (room.gameType === "bilBakalim") {
        room.gameStatus = "playing";
        room.bilBakalimSoloMode = true;
        room.bilBakalimContestants = room.players.map((p) => ({
          id: p.id,
          username: p.username,
          gender: p.gender,
        }));
        room.bilBakalimScores = {};
        room.bilBakalimAnswers = {};
        room.bilBakalimUsedQIndices = [];
        room.bilBakalimLastResult = null;
        room.bilBakalimContestants.forEach((c) => {
          room.bilBakalimScores[c.id] = 0;
        });

        io.to(roomId).emit("bilBakalimStart", {
          soloMode: true,
          headToHead: true,
          gameMode: "tek",
          targetScore: room.bilBakalimTargetScore,
          roundTime: room.roundTime,
          contestants: room.bilBakalimContestants,
          pairs: room.bilBakalimContestants.map((c) => ({
            id: c.id,
            teamName: c.username,
            p1: c,
            p2: c,
          })),
          serverNow: Date.now(),
        });

        scheduleRoomTimeout(
          room,
          () => startBilBakalimQuestion(roomId),
          2000,
          epoch
        );
        return;
      }

      // Pictionary (Tek Mod)
      room.gameStatus = "playing";
      room.soloPlayers = [...room.players];
      room.currentRound = 1;
      room.currentDrawerIndex = 0;
      room.pictionaryScores = {};
      room.pictionaryStrokes = [];
      room.pictionaryLogs = [];
      room.soloPlayers.forEach((p) => {
        room.pictionaryScores[p.id] = 0;
      });

      io.to(roomId).emit("pictionaryStart", {
        roundCount: room.roundCount,
        gameMode: "tek",
        serverNow: Date.now(),
      });

      updatePictionaryLeaderboard(roomId);
      scheduleRoomTimeout(room, () => startPictionaryRound(roomId), 2000, epoch);
      return;
    }

    // --- TAKIM MODU (Tabu) ---
    if (room.gameMode === "team") {
      if (room.gameType !== "tabu") {
        socket.emit("gameError", serverT("tek_pictionary", socket.lang));
        return;
      }
      if (
        (room.teamGroups || []).length < 2 ||
        room.teamGroups[0].players.length < 2 ||
        room.teamGroups[1].players.length < 2
      ) {
        socket.emit("gameError", serverT("not_enough_teams", socket.lang));
        return;
      }

      room.gameStatus = "playing";
      room.currentRound = 1;
      room.currentTeamGroupIndex = 0;
      (room.teamGroups || []).forEach((g) => {
        g.score = 0;
        g.describerIndex = 0;
      });
      room.tabuScores = {};
      room.tabuUsedWords = [];
      room.tabuLogs = [];
      room.tabuStreak = 0;

      io.to(roomId).emit("tabuStart", {
        roundCount: room.roundCount,
        roundTime: room.roundTime,
        gameMode: "team",
        serverNow: Date.now(),
      });

      updateTabuLeaderboard(roomId);
      scheduleRoomTimeout(room, () => startTabuTurn(roomId), 2000, epoch);
      return;
    }

    // --- ÇİFT / DUO MODU ---
    const validPairs = [];
    room.teams.forEach((t) => {
      if (t.p1 && t.p2) {
        validPairs.push({
          id: `pair_${t.id}`,
          teamName: t.name,
          p1: t.p1,
          p2: t.p2,
          currentTurnAttempts: 0,
          totalAttempts: 0,
          isEliminated: false,
        });
      }
    });

    const minimumPairCount = room.gameMode === "cift" ? 2 : 1;
    if (validPairs.length < minimumPairCount) {
      socket.emit("gameError", serverT("not_enough_teams", socket.lang));
      return;
    }

    room.gameStatus = "playing";
    room.pairs = validPairs;
    room.currentPairIndex = 0;
    room.currentRound = 1;

    if (room.gameType === "pictionary") {
      room.pictionaryScores = {};
      room.pictionaryStrokes = [];
      room.pictionaryLogs = [];
      room.pictionaryDrawerToggle = 0;
      validPairs.forEach((p) => {
        room.pictionaryScores[p.id] = 0;
      });

      io.to(roomId).emit("pictionaryStart", {
        roundCount: room.roundCount,
        serverNow: Date.now(),
      });

      updatePictionaryLeaderboard(roomId);
      scheduleRoomTimeout(room, () => startPictionaryRound(roomId), 2000, epoch);
    } else if (room.gameType === "isimSehir") {
      room.isimSehirScores = {};
      room.isimSehirLogs = [];
      room.usedLetters = [];
      validPairs.forEach((p) => {
        room.isimSehirScores[p.id] = 0;
      });

      io.to(roomId).emit("isimSehirStart", {
        roundCount: room.roundCount,
        roundTime: room.roundTime,
        firstPair: validPairs[0],
        serverNow: Date.now(),
      });

      updateIsimSehirLeaderboard(roomId);
      scheduleRoomTimeout(room, () => startIsimSehirRound(roomId), 2000, epoch);
    } else if (room.gameType === "tabu") {
      room.tabuScores = {};
      room.tabuLogs = [];
      room.tabuDescriberToggle = 0;
      room.tabuStreak = 0;
      validPairs.forEach((p) => {
        room.tabuScores[p.id] = 0;
      });

      io.to(roomId).emit("tabuStart", {
        roundCount: room.roundCount,
        roundTime: room.roundTime,
        serverNow: Date.now(),
      });

      updateTabuLeaderboard(roomId);
      scheduleRoomTimeout(room, () => startTabuTurn(roomId), 2000, epoch);
    } else if (room.gameType === "sayiTahmin") {
      room.sayiTahminSecrets = {};
      room.sayiTahminGuesses = {};
      room.sayiTahminPendingGuesses = {};
      room.sayiTahminCurrentTurn = null;
      room.sayiTahminRound = 1;
      room.sayiTahminTieCount = 0;
      room.sayiTahminScores = {};
      validPairs.forEach((pair) => {
        room.sayiTahminScores[pair.p1.id] = 0;
        room.sayiTahminScores[pair.p2.id] = 0;
      });

      io.to(roomId).emit("sayiTahminStart", {
        roundCount: room.roundCount,
        roundTime: room.roundTime,
        pairs: validPairs,
        digitCount: room.sayiTahminDigitCount,
        serverNow: Date.now(),
      });

      scheduleRoomTimeout(
        room,
        () => startSayiTahminSecretPhase(roomId),
        1200,
        epoch
      );
    } else if (room.gameType === "bilBakalim") {
      room.bilBakalimScores = {};
      room.bilBakalimAnswers = {};
      room.bilBakalimUsedQIndices = [];
      room.bilBakalimLastResult = null;

      // Duo (1v1) modunda iki oyuncu birebir yarışır!
      if (validPairs.length === 1) {
        const pair = validPairs[0];
        room.bilBakalimSoloMode = true;
        room.bilBakalimContestants = [
          { id: pair.p1.id, username: pair.p1.username, gender: pair.p1.gender },
          { id: pair.p2.id, username: pair.p2.username, gender: pair.p2.gender },
        ];
        room.bilBakalimContestants.forEach((c) => {
          room.bilBakalimScores[c.id] = 0;
        });

        io.to(roomId).emit("bilBakalimStart", {
          soloMode: true,
          headToHead: true,
          gameMode: "duo",
          targetScore: room.bilBakalimTargetScore,
          roundTime: room.roundTime,
          contestants: room.bilBakalimContestants,
          pairs: room.bilBakalimContestants.map((c) => ({
            id: c.id,
            teamName: c.username,
            p1: c,
            p2: c,
          })),
          serverNow: Date.now(),
        });
      } else {
        room.bilBakalimSoloMode = false;
        room.bilBakalimContestants = [];
        validPairs.forEach((pair) => {
          room.bilBakalimScores[pair.id] = 0;
        });

        io.to(roomId).emit("bilBakalimStart", {
          soloMode: false,
          gameMode: room.gameMode,
          targetScore: room.bilBakalimTargetScore,
          roundTime: room.roundTime,
          pairs: validPairs.map((p) => ({
            id: p.id,
            teamName: p.teamName,
            p1: { id: p.p1.id, username: p.p1.username, gender: p.p1.gender },
            p2: { id: p.p2.id, username: p.p2.username, gender: p.p2.gender },
          })),
          serverNow: Date.now(),
        });
      }

      scheduleRoomTimeout(
        room,
        () => startBilBakalimQuestion(roomId),
        2200,
        epoch
      );
    } else {
      // Telepati
      room.telepatiLogs = [];
      room.moves = {};
      io.to(roomId).emit("gameInit", {
        roundCount: room.roundCount,
        roundTime: room.roundTime,
        serverNow: Date.now(),
      });

      updateLeaderboard(roomId);
      scheduleRoomTimeout(room, () => startTurn(roomId), 2000, epoch);
    }
  });

  // --- TELEPATİ: KELİME GÖNDERME ---
  onSafe(socket, "submitWord", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "playing" || room.gameType !== "telepati") {
      return;
    }

    const currentPair = room.pairs[room.currentPairIndex];
    if (!currentPair || currentPair.isEliminated) return;

    let pid = socket.userId;
    if (
      room.passPlay &&
      data.passPlayActingAs &&
      data.passPlayActingAs === currentPair.p2.id &&
      socket.id === currentPair.p2.socketId
    ) {
      pid = data.passPlayActingAs;
    }

    if (pid !== currentPair.p1.id && pid !== currentPair.p2.id) return;
    if (room.scoreLocked) return;

    if (!room.moves[currentPair.id]) room.moves[currentPair.id] = {};
    if (room.moves[currentPair.id][pid] !== undefined) return;

    const cleanWord = normalizeTurkishWord(data.word, 30) || "⏰";
    room.moves[currentPair.id][pid] = cleanWord;

    const partnerId =
      pid === currentPair.p1.id ? currentPair.p2.id : currentPair.p1.id;
    emitToPlayer(partnerId, "partnerSubmitted");

    const who = pid === currentPair.p1.id ? "p1" : "p2";
    io.to(room.id).emit("revealOneMove", { slot: who, word: cleanWord });

    // Pass & Play'de P1 gönderdikten sonra P2 için süreyi tazele
    if (room.passPlay && who === "p1") {
      scheduleTelepatiAttemptTimer(room.id, (room.roundTime + 15) * 1000);
    }

    const w1 = room.moves[currentPair.id][currentPair.p1.id];
    const w2 = room.moves[currentPair.id][currentPair.p2.id];

    if (w1 !== undefined && w2 !== undefined) {
      resolveTelepatiAttempt(room.id);
    }
  });

  // --- İSİM ŞEHİR: 3 CEVAP BİRDEN GÖNDERME ---
  onSafe(socket, "submitAllIsimSehir", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "isimSehir"
    ) {
      return;
    }

    const currentPair = room.pairs[room.currentPairIndex];
    if (!currentPair || room.isimSehirLocked) return;

    let pid = socket.userId;
    if (
      room.passPlay &&
      data.passPlayActingAs &&
      data.passPlayActingAs === currentPair.p2.id &&
      socket.id === currentPair.p2.socketId
    ) {
      pid = data.passPlayActingAs;
    }

    if (pid !== currentPair.p1.id && pid !== currentPair.p2.id) return;

    const answers =
      data.answers && typeof data.answers === "object" ? data.answers : {};

    const firstKey = currentPair.id + "_" + CATEGORIES[0];
    if (room.moves[firstKey] && room.moves[firstKey][pid] !== undefined) return;

    CATEGORIES.forEach((cat) => {
      const moveKey = currentPair.id + "_" + cat;
      if (!room.moves[moveKey]) room.moves[moveKey] = {};
      let cleanWord = normalizeTurkishWord(answers[cat], 30) || "⏰";
      if (
        cleanWord !== "⏰" &&
        room.currentLetter &&
        cleanWord.charAt(0) !== room.currentLetter
      ) {
        cleanWord = "⏰";
      }
      room.moves[moveKey][pid] = cleanWord;
    });

    const partnerId =
      pid === currentPair.p1.id ? currentPair.p2.id : currentPair.p1.id;
    emitToPlayer(partnerId, "partnerSubmitted");

    if (room.passPlay && pid === currentPair.p1.id) {
      if (room.isimSehirTimer) clearTimeout(room.isimSehirTimer);
      const waitMs = (room.roundTime + 15) * 1000;
      room.phaseEndsAt = Date.now() + waitMs;
      room.isimSehirTimer = scheduleRoomTimeout(
        room,
        () => autoSubmitIsimSehir(room.id),
        waitMs
      );
    }

    const w1 = room.moves[firstKey][currentPair.p1.id];
    const w2 = room.moves[firstKey][currentPair.p2.id];

    if (w1 !== undefined && w2 !== undefined) {
      resolveIsimSehirPairRound(room.id);
    }
  });

  // --- PICTIONARY: DRAW DATA ---
  onSafe(socket, "drawData", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameType !== "pictionary" ||
      room.gameStatus !== "playing" ||
      room._pictionaryRoundEnding
    ) {
      return;
    }

    // Sadece çizim sırası kendisinde olan oyuncu çizebilir
    const pid = socket.userId;
    if (!isCurrentPictionaryDrawer(room, pid)) return;

    if (data.clear === true) {
      room.pictionaryStrokes = [];
      socket.to(room.id).emit("drawData", { roomId: room.id, clear: true });
      return;
    }

    const x1 = Number(data.x1);
    const y1 = Number(data.y1);
    const x2 = Number(data.x2);
    const y2 = Number(data.y2);
    if (
      !Number.isFinite(x1) ||
      !Number.isFinite(y1) ||
      !Number.isFinite(x2) ||
      !Number.isFinite(y2)
    ) {
      return;
    }

    const stroke = {
      type: data.type === "shape" ? "shape" : "line",
      shape: typeof data.shape === "string" ? data.shape.slice(0, 16) : undefined,
      x1: Math.round(x1 * 10) / 10,
      y1: Math.round(y1 * 10) / 10,
      x2: Math.round(x2 * 10) / 10,
      y2: Math.round(y2 * 10) / 10,
      color: sanitizeString(data.color || "#000000", 16) || "#000000",
      thickness: Math.max(1, Math.min(30, Number(data.thickness) || 4)),
    };

    if (!Array.isArray(room.pictionaryStrokes)) room.pictionaryStrokes = [];
    if (room.pictionaryStrokes.length < 2000) {
      room.pictionaryStrokes.push(stroke);
    }

    socket.to(room.id).emit("drawData", stroke);
  });

  // --- PICTIONARY: GUESS ---
  onSafe(socket, "pictionaryGuess", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "pictionary" ||
      room._pictionaryRoundEnding
    ) {
      return;
    }

    const cleanGuess = normalizeTurkishWord(data.guess, 50);
    if (!cleanGuess) return;

    const word = room._currentPictionaryWord;
    if (!word) return;

    const pid = socket.userId;

    if (room.gameMode === "tek") {
      const player = room.soloPlayers.find((p) => p.id === pid);
      if (!player || !room.soloPlayers.length) return;

      const drawerIndex = room.currentDrawerIndex % room.soloPlayers.length;
      const drawer = room.soloPlayers[drawerIndex];
      if (!drawer || pid === drawer.id) return;
      if (room.pictionaryGuessOrder.includes(pid)) return;

      if (cleanGuess === word) {
        room.pictionaryGuessOrder.push(pid);
        const order = room.pictionaryGuessOrder.length;
        const guesserCount = Math.max(1, room.soloPlayers.length - 1);
        const points = Math.max(1, guesserCount - order + 1);

        room.pictionaryScores[pid] = (room.pictionaryScores[pid] || 0) + points;
        room.pictionaryScores[drawer.id] =
          (room.pictionaryScores[drawer.id] || 0) + 1;
        updatePictionaryLeaderboard(room.id);

        const logEntry = {
          type: "correct",
          teamName: player.username,
          points,
          order,
        };
        room.pictionaryLogs.unshift(logEntry);
        room.pictionaryLogs = room.pictionaryLogs.slice(0, 15);

        io.to(room.id).emit("pictionaryCorrect", {
          teamName: player.username,
          guesserId: pid,
          points: points,
          order: order,
          word: word,
          gameMode: "tek",
        });

        const activeGuessers = room.soloPlayers.filter(
          (p) => p.id !== drawer.id && !p.disconnected
        ).length;
        if (room.pictionaryGuessOrder.length >= Math.max(1, activeGuessers)) {
          endPictionaryRound(room.id);
        }
      } else if (word.length >= 4 && editDistance(cleanGuess, word) === 1) {
        // Çok yakın tahmin — kelimeyi diğerlerine sızdırmadan sadece tahmin edene bildir!
        socket.emit("pictionaryCloseGuess", { guess: cleanGuess });
      } else {
        room.pictionaryLogs.unshift({
          type: "wrong",
          guesserName: player.username,
          guess: cleanGuess,
        });
        room.pictionaryLogs = room.pictionaryLogs.slice(0, 15);
        io.to(room.id).emit("pictionaryWrongGuess", {
          guess: cleanGuess,
          guesserName: player.username,
        });
      }
    } else {
      const pair = room.pairs.find(
        (p) => !p.isEliminated && (p.p1.id === pid || p.p2.id === pid)
      );
      if (!pair) return;
      if (room.pictionaryGuessOrder.includes(pair.id)) return;

      const drawerIsP1 = room.pictionaryDrawerToggle % 2 === 0;
      const drawerId = drawerIsP1 ? pair.p1.id : pair.p2.id;
      if (pid === drawerId) return;

      if (cleanGuess === word) {
        room.pictionaryGuessOrder.push(pair.id);
        const order = room.pictionaryGuessOrder.length;
        const activePairs = room.pairs.filter((p) => !p.isEliminated).length;
        const points = Math.max(1, activePairs - order + 1);

        room.pictionaryScores[pair.id] =
          (room.pictionaryScores[pair.id] || 0) + points;
        updatePictionaryLeaderboard(room.id);

        room.pictionaryLogs.unshift({
          type: "correct",
          teamName: pair.teamName,
          points,
          order,
        });
        room.pictionaryLogs = room.pictionaryLogs.slice(0, 15);

        io.to(room.id).emit("pictionaryCorrect", {
          teamName: pair.teamName,
          pairId: pair.id,
          points: points,
          order: order,
          word: word,
        });

        if (room.pictionaryGuessOrder.length >= Math.max(1, activePairs)) {
          endPictionaryRound(room.id);
        }
      } else if (word.length >= 4 && editDistance(cleanGuess, word) === 1) {
        socket.emit("pictionaryCloseGuess", { guess: cleanGuess });
      } else {
        const guesserName =
          pid === pair.p1.id ? pair.p1.username : pair.p2.username;
        room.pictionaryLogs.unshift({
          type: "wrong",
          guesserName,
          guess: cleanGuess,
        });
        room.pictionaryLogs = room.pictionaryLogs.slice(0, 15);
        io.to(room.id).emit("pictionaryWrongGuess", {
          guess: cleanGuess,
          guesserName,
        });
      }
    }
  });

  // --- TABU: DOĞRU (anlatıcı tıklar) ---
  onSafe(socket, "tabuCorrect", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "playing" || room.gameType !== "tabu") {
      return;
    }
    if (!isAuthorizedTabuDescriber(room, socket)) return;
    if (!room.tabuCurrentWord || room._tabuCardLocked) return;

    room._tabuCardLocked = true;
    room.tabuStreak = (room.tabuStreak || 0) + 1;
    const wordText = room.tabuCurrentWord.word;

    if (room.gameMode === "team") {
      const team = (room.teamGroups || [])[room.currentTeamGroupIndex];
      if (!team) {
        room._tabuCardLocked = false;
        return;
      }
      team.score = (team.score || 0) + 1;
      updateTabuLeaderboard(room.id);
      room.tabuLogs.unshift({
        type: "correct",
        teamName: team.name,
        word: wordText,
      });
      room.tabuLogs = room.tabuLogs.slice(0, 15);

      io.to(room.id).emit("tabuCorrect", {
        word: wordText,
        teamName: team.name,
        score: team.score,
        streak: room.tabuStreak,
      });
      scheduleRoomTimeout(
        room,
        () => {
          room._tabuCardLocked = false;
          nextTabuWord(room.id);
        },
        400
      );
      return;
    }

    const pair = room.pairs[room.currentPairIndex];
    if (!pair) {
      room._tabuCardLocked = false;
      return;
    }
    room.tabuScores[pair.id] = (room.tabuScores[pair.id] || 0) + 1;
    updateTabuLeaderboard(room.id);
    room.tabuLogs.unshift({
      type: "correct",
      teamName: pair.teamName,
      word: wordText,
    });
    room.tabuLogs = room.tabuLogs.slice(0, 15);

    io.to(room.id).emit("tabuCorrect", {
      word: wordText,
      teamName: pair.teamName,
      score: room.tabuScores[pair.id],
      streak: room.tabuStreak,
    });

    scheduleRoomTimeout(
      room,
      () => {
        room._tabuCardLocked = false;
        nextTabuWord(room.id);
      },
      400
    );
  });

  // --- TABU: YANLIŞ (kart atlanır, seri sıfırlanır) ---
  onSafe(socket, "tabuWrong", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "playing" || room.gameType !== "tabu") {
      return;
    }
    if (!isAuthorizedTabuDescriber(room, socket)) return;
    if (!room.tabuCurrentWord || room._tabuCardLocked) return;

    room.tabuStreak = 0;
    const wordText = room.tabuCurrentWord.word;
    room.tabuLogs.unshift({ type: "wrong", word: wordText });
    room.tabuLogs = room.tabuLogs.slice(0, 15);

    io.to(room.id).emit("tabuWrong", { word: wordText });
    nextTabuWord(room.id);
  });

  // --- TABU: PAS (anlatıcı, tur başına 3 hak) ---
  onSafe(socket, "tabuPass", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "playing" || room.gameType !== "tabu") {
      return;
    }
    if (!isAuthorizedTabuDescriber(room, socket)) return;
    if (!room.tabuCurrentWord || room._tabuCardLocked) return;
    if ((room.tabuPassesLeft || 0) <= 0) return;

    room.tabuPassesLeft--;
    room.tabuStreak = 0;
    const wordText = room.tabuCurrentWord.word;
    room.tabuLogs.unshift({ type: "pass", word: wordText });
    room.tabuLogs = room.tabuLogs.slice(0, 15);

    io.to(room.id).emit("tabuPassed", {
      word: wordText,
      passesLeft: room.tabuPassesLeft,
    });

    nextTabuWord(room.id);
  });

  // --- IMPOSTER: KELİME GÖNDERME ---
  onSafe(socket, "submitImposterWord", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "playing" || room.gameType !== "imposter") {
      return;
    }
    if (room.imposterPhase !== "write1" && room.imposterPhase !== "write2") {
      return;
    }
    if (room._imposterPhaseLock) return;

    const pid = socket.userId;
    const player = room.players ? room.players.find((p) => p.id === pid) : null;
    if (!player) return;

    room.imposterSubmissions1 = room.imposterSubmissions1 || {};
    room.imposterSubmissions2 = room.imposterSubmissions2 || {};

    const subs =
      room.imposterPhase === "write1"
        ? room.imposterSubmissions1
        : room.imposterSubmissions2;
    if (subs[pid] !== undefined) return;

    const cleanWord = normalizeTurkishWord(data.word, 30) || "⏰";
    subs[pid] = cleanWord;

    const activePlayers = room.players.filter((p) => !p.disconnected);
    const submittedCount = activePlayers.filter(
      (p) => subs[p.id] !== undefined
    ).length;

    io.to(room.id).emit("imposterPlayerSubmitted", {
      username: player.username,
      playerId: pid,
      phase: room.imposterPhase,
      submittedCount,
      totalActive: activePlayers.length,
    });

    if (activePlayers.length > 0 && submittedCount >= activePlayers.length) {
      endImposterPhase(room.id);
    }
  });

  // --- IMPOSTER: OY VERME ---
  onSafe(socket, "submitImposterVote", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "playing" || room.gameType !== "imposter") {
      return;
    }
    if (room.imposterPhase !== "vote" || room._imposterPhaseLock) return;

    const pid = socket.userId;
    const { votedPlayerId } = data;
    const player = room.players ? room.players.find((p) => p.id === pid) : null;
    if (!player) return;

    room.imposterVotes = room.imposterVotes || {};
    if (room.imposterVotes[pid]) return;
    if (pid === votedPlayerId) return;
    if (!room.players.some((p) => p.id === votedPlayerId)) return;

    room.imposterVotes[pid] = votedPlayerId;

    const activeVoters = room.players.filter((p) => !p.disconnected);
    const votedCount = activeVoters.filter(
      (p) => room.imposterVotes[p.id] !== undefined
    ).length;

    io.to(room.id).emit("imposterPlayerVoted", {
      username: player.username,
      playerId: pid,
      votedCount,
      totalActive: activeVoters.length,
    });

    if (activeVoters.length > 0 && votedCount >= activeVoters.length) {
      endImposterVoting(room.id);
    }
  });

  // --- SAYI TAHMİN: GİZLİ SAYI GÖNDERME ---
  onSafe(socket, "submitSecretNumber", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "sayiTahmin" ||
      room.sayiTahminSubPhase !== "secret"
    ) {
      return;
    }

    const currentPair = room.pairs[room.currentPairIndex];
    if (!currentPair) return;

    let pid = socket.userId;
    if (
      room.passPlay &&
      data.passPlayActingAs &&
      data.passPlayActingAs === currentPair.p2.id &&
      socket.id === currentPair.p2.socketId
    ) {
      pid = data.passPlayActingAs;
    }
    if (pid !== currentPair.p1.id && pid !== currentPair.p2.id) return;

    const dc = room.sayiTahminDigitCount || 4;
    const str = String(data.number ?? "").trim();
    const digitRegex = new RegExp(`^\\d{${dc}}$`);
    if (str.length !== dc || !digitRegex.test(str)) {
      socket.emit("sayiTahminError", `${dc} haneli bir sayı girin!`);
      return;
    }
    if (new Set(str.split("")).size === 1) {
      socket.emit("sayiTahminError", "Tüm rakamlar aynı olamaz!");
      return;
    }

    const pairKey = currentPair.id;
    if (!room.sayiTahminSecrets[pairKey]) room.sayiTahminSecrets[pairKey] = {};
    if (room.sayiTahminSecrets[pairKey][pid]) return;
    room.sayiTahminSecrets[pairKey][pid] = str;

    const partnerId =
      pid === currentPair.p1.id ? currentPair.p2.id : currentPair.p1.id;
    emitToPlayer(partnerId, "partnerSecretSubmitted");
    socket.emit("secretSubmitted");

    const s1 = room.sayiTahminSecrets[pairKey][currentPair.p1.id];
    const s2 = room.sayiTahminSecrets[pairKey][currentPair.p2.id];
    if (s1 && s2) {
      if (room.sayiTahminTimer) {
        clearTimeout(room.sayiTahminTimer);
        room.sayiTahminTimer = null;
      }
      room.sayiTahminGuesses[pairKey] = { p1: [], p2: [] };
      scheduleRoomTimeout(room, () => startSayiTahminGuessPhase(room.id), 900);
    }
  });

  // --- SAYI TAHMİN: TAHMİN GÖNDERME ---
  onSafe(socket, "submitNumberGuess", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "sayiTahmin" ||
      room.sayiTahminSubPhase !== "guess"
    ) {
      return;
    }

    const currentPair = room.pairs[room.currentPairIndex];
    if (!currentPair) return;

    let pid = socket.userId;
    if (
      room.passPlay &&
      data.passPlayActingAs &&
      data.passPlayActingAs === currentPair.p2.id &&
      socket.id === currentPair.p2.socketId
    ) {
      pid = data.passPlayActingAs;
    }
    const isP1 = pid === currentPair.p1.id;
    const isP2 = pid === currentPair.p2.id;
    if (!isP1 && !isP2) return;

    const pairKey = currentPair.id;
    if (!room.sayiTahminPendingGuesses) room.sayiTahminPendingGuesses = {};
    if (!room.sayiTahminPendingGuesses[pairKey]) {
      room.sayiTahminPendingGuesses[pairKey] = {};
    }
    if (!room.sayiTahminGuesses[pairKey]) {
      room.sayiTahminGuesses[pairKey] = { p1: [], p2: [] };
    }

    const who = isP1 ? "p1" : "p2";
    if (room.sayiTahminPendingGuesses[pairKey][who]) {
      socket.emit("sayiTahminError", serverT("wait_opponent", socket.lang));
      return;
    }

    const dc = room.sayiTahminDigitCount || 4;
    const str = String(data.guess ?? "").trim();
    const digitRegex = new RegExp(`^\\d{${dc}}$`);
    if (str.length !== dc || !digitRegex.test(str)) {
      socket.emit("sayiTahminError", `${dc} haneli bir sayı girin!`);
      return;
    }
    if (new Set(str.split("")).size === 1) {
      socket.emit("sayiTahminError", "Tüm rakamlar aynı olamaz!");
      return;
    }

    recordSayiTahminPlayerGuess(room, currentPair, who, pid, str);

    socket.emit("sayiTahminGuessWaiting");

    const partnerId = isP1 ? currentPair.p2.id : currentPair.p1.id;
    emitToPlayer(partnerId, "sayiTahminPartnerGuessed");

    const pending = room.sayiTahminPendingGuesses[pairKey];
    if (pending.p1 && pending.p2) {
      if (room.sayiTahminTimer) {
        clearTimeout(room.sayiTahminTimer);
        room.sayiTahminTimer = null;
      }
      resolveSayiTahminGuessRound(room.id);
    }
  });

  // --- ODADAN AYRILMA ---
  onSafe(socket, "leaveRoom", (rawRoomId, ack) => {
    const roomId =
      typeof rawRoomId === "string" ? rawRoomId.toUpperCase().trim() : "";
    const room = getValidRoom(roomId);
    if (!room) {
      if (typeof ack === "function") ack(false);
      return;
    }
    const pid = socket.userId;
    socket.leave(roomId);
    removePlayerFromRoom(roomId, pid);
    if (typeof ack === "function") ack(true);
  });

  // --- ODA AYARLARINI GÜNCELLE ---
  onSafe(socket, "updateRoom", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "waiting") {
      return socket.emit("gameError", serverT("room_not_found", socket.lang));
    }
    const pid = socket.userId;
    if (!isPlayerHost(room, pid)) {
      socket.emit("gameError", serverT("only_host_settings", socket.lang));
      return;
    }

    // Oyun modu güncellenmişse oyuncuları güvenli şekilde yeni moda taşı
    const requestedMode = VALID_GAME_MODES.includes(data.gameMode)
      ? data.gameMode
      : room.gameMode;
    const nextGameType = VALID_GAME_TYPES.includes(data.gameType)
      ? data.gameType
      : room.gameType;

    if (!isGameSupportedForMode(nextGameType, requestedMode)) {
      socket.emit("gameError", serverT("tek_pictionary", socket.lang));
      return;
    }

    if (requestedMode !== room.gameMode) {
      reconfigureRoomMode(room, requestedMode, data);
    }

    room.gameType = nextGameType;
    room.roundCount = Math.min(Math.max(parseInt(data.roundCount, 10) || 5, 1), 20);
    room.roundTime = Math.min(Math.max(parseInt(data.roundTime, 10) || 10, 5), 120);
    if (data.digitCount) {
      room.sayiTahminDigitCount = Math.min(
        Math.max(parseInt(data.digitCount, 10) || 4, 3),
        6
      );
    }
    if (data.targetScore) {
      room.bilBakalimTargetScore = Math.min(
        Math.max(parseInt(data.targetScore, 10) || 10, 5),
        20
      );
    }

    io.to(room.id).emit("joinedRoom", room.id);
    emitLobbyUpdate(room.id);
  });

  // --- REJOIN (reconnection — hızlı ve yavaş her türlü yeniden bağlanmayı destekler!) ---
  onSafe(socket, "rejoinRoom", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const pid = socket.userId;
    const room = getValidRoom(data.roomId);
    if (!room) {
      socket.emit("rejoinFailed");
      return;
    }
    const player = findPlayerInRoom(room, pid);
    if (!player) {
      socket.emit("rejoinFailed");
      return;
    }

    // KRİTİK FIX: Hızlı Wi-Fi/LTE geçişlerinde eski soket henüz timeout olmadan yeni soket
    // gelebilir (player.disconnected === false). Artık oyuncuyu odadan ATMIYORUZ!
    clearPlayerDisconnectTimer(room.id, pid);
    player.disconnected = false;
    player.disconnectedAt = null;
    player.socketId = socket.id;
    playerSockets[pid] = socket.id;

    if (room.passPlay) {
      const ppId = "passplay_" + pid;
      playerSockets[ppId] = socket.id;
      const p2 = findPlayerInRoom(room, ppId);
      if (p2) p2.socketId = socket.id;
    }

    socket.join(room.id);
    socket.emit("rejoinSuccess", {
      roomId: room.id,
      gameStatus: room.gameStatus,
      gameType: room.gameType,
      gameMode: room.gameMode,
      currentRound: room.currentRound,
      roundCount: room.roundCount,
      roundTime: room.roundTime,
      serverNow: Date.now(),
    });
    io.to(room.id).emit("playerReconnected", {
      playerId: pid,
      username: player.username,
    });
    emitLobbyUpdate(room.id);

    if (room.gameStatus === "playing") {
      sendRoomStateSync(room, socket, pid);
    }
  });

  // --- BİL BAKALIM: CEVAP ---
  onSafe(socket, "bilBakalimAnswer", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "bilBakalim" ||
      room._bilBakalimQuestionLocked
    ) {
      return;
    }
    const pid = socket.userId;
    const parsed = parseFloat(data.answer);
    if (!Number.isFinite(parsed)) return;

    // Sadece yarışmacı oyuncular cevap verebilir
    const allPlayerIds = room.bilBakalimSoloMode
      ? (room.bilBakalimContestants || []).map((c) => c.id)
      : (room.pairs || [])
          .filter((p) => !p.isEliminated)
          .flatMap((p) => [p.p1.id, p.p2.id]);
    if (!allPlayerIds.includes(pid)) return;

    if (room.bilBakalimAnswers[pid] !== undefined) return;
    room.bilBakalimAnswers[pid] = parsed;

    const activeIds = allPlayerIds.filter((id) => {
      const pl = findPlayerInRoom(room, id);
      return pl && !pl.disconnected;
    });
    const answeredCount = activeIds.filter(
      (id) => room.bilBakalimAnswers[id] !== undefined
    ).length;

    io.to(room.id).emit("bilBakalimAnswerReceived", {
      playerId: pid,
      answeredCount,
      totalActive: activeIds.length,
    });

    if (activeIds.length > 0 && answeredCount >= activeIds.length) {
      endBilBakalimQuestion(room.id);
    }
  });

  // --- EMOJİ TEPKİLERİ ---
  onSafe(socket, "sendReaction", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room) return;
    const emoji = typeof data.emoji === "string" ? data.emoji.trim() : "";
    if (!ALLOWED_EMOJIS.has(emoji)) return;

    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) return;

    socket.to(room.id).emit("reactionReceived", {
      emoji,
      username: player.username,
      senderId: pid,
    });
  });

  // ============ BAĞLANTI KOPMA ============
  socket.on("disconnect", (reason) => {
    try {
      const pid = socket.userId;
      // Eğer bu oyuncu çoktan yeni bir socket ile yeniden bağlandıysa eski socket'in kapanmasını yoksay!
      if (socket._superseded || (pid && playerSockets[pid] && playerSockets[pid] !== socket.id)) {
        return;
      }

      if (pid && playerSockets[pid] === socket.id) {
        delete playerSockets[pid];
      }

      for (const roomId of Object.keys(rooms)) {
        const room = rooms[roomId];
        if (!room) continue;
        const player = findPlayerInRoom(room, pid);
        if (!player) continue;

        if (room.passPlay && playerSockets["passplay_" + pid] === socket.id) {
          delete playerSockets["passplay_" + pid];
        }

        clearPlayerDisconnectTimer(roomId, pid);

        player.disconnected = true;
        player.disconnectedAt = Date.now();
        const graceMs = room.gameStatus === "playing" ? 90000 : 45000;

        io.to(roomId).emit("playerDisconnected", {
          playerId: pid,
          username: player.username,
          graceSeconds: Math.round(graceMs / 1000),
          reason,
        });

        // Aktif oyun kvorum kontrolleri (bekleyen herkes zaten gönderdiyse kilitlenmesin)
        checkQuorumOnPlayerDisconnect(room);

        const timerHandle = setTimeout(() => {
          disconnectTimers.delete(`${roomId}:${pid}`);
          try {
            const r = rooms[roomId];
            if (!r) return;
            const p = findPlayerInRoom(r, pid);
            if (p && p.disconnected && !playerSockets[pid]) {
              removePlayerFromRoom(roomId, pid);
            }
          } catch (err) {
            console.error("[DisconnectGraceError]:", err);
          }
        }, graceMs);
        disconnectTimers.set(`${roomId}:${pid}`, timerHandle);
      }
    } catch (err) {
      console.error("[SocketDisconnectError]:", err);
    }
  });
});

// ============ HELPER VE SENKRONİZASYON FONKSİYONLARI ============

function getAllPlayersInRoom(room) {
  if (!room) return [];
  const list = [];
  if (room.gameMode === "tek") {
    list.push(...(room.players || []));
  } else if (room.gameMode === "team") {
    (room.teamGroups || []).forEach((g) => list.push(...(g.players || [])));
  } else {
    (room.teams || []).forEach((t) => {
      if (t.p1) list.push(t.p1);
      if (t.p2) list.push(t.p2);
    });
  }
  list.push(...(room.spectators || []));
  return list;
}

function reconfigureRoomMode(room, newMode, data = {}) {
  const allPlayers = getAllPlayersInRoom(room).filter(
    (p) => p && !String(p.id).startsWith("passplay_")
  );
  room.passPlay = false;
  room.gameMode = newMode;
  room.teams = [];
  room.teamGroups = [];
  room.players = [];
  room.spectators = [];

  if (newMode === "tek") {
    room.maxPlayers = Math.min(Math.max(parseInt(data.maxPlayers, 10) || 10, 2), 12);
    allPlayers.forEach((p, idx) => {
      if (idx < room.maxPlayers) room.players.push(p);
      else room.spectators.push(p);
    });
  } else if (newMode === "team") {
    room.maxPlayers = Math.min(Math.max(parseInt(data.maxPlayers, 10) || 6, 4), 10);
    room.teamGroups = [
      { id: 0, name: "Takım A", color: "#3498db", players: [], describerIndex: 0, score: 0 },
      { id: 1, name: "Takım B", color: "#e74c3c", players: [], describerIndex: 0, score: 0 },
    ];
    allPlayers.forEach((p, idx) => {
      room.teamGroups[idx % 2].players.push(p);
    });
  } else {
    let count = parseInt(data.coupleCount, 10);
    if (newMode === "duo") count = 1;
    else if (!count || count < 2) count = Math.max(2, Math.ceil(allPlayers.length / 2));
    count = Math.min(count, 5);
    for (let i = 0; i < count; i++) {
      room.teams.push({ id: i, name: `Takım ${i + 1}`, p1: null, p2: null });
    }
    const host = allPlayers.find((p) => p.isHost) || allPlayers[0];
    if (host) room.teams[0].p1 = host;
    allPlayers.forEach((p) => {
      if (host && p.id === host.id) return;
      room.spectators.push(p);
    });
  }
}

function findPlayerInRoom(room, pid) {
  if (!room || !pid) return null;
  if (room.gameMode === "tek") {
    return (
      (room.players || []).find((p) => p.id === pid) ||
      (room.spectators || []).find((p) => p.id === pid) ||
      null
    );
  }
  if (room.gameMode === "team") {
    for (const g of room.teamGroups || []) {
      const p = (g.players || []).find((pl) => pl.id === pid);
      if (p) return p;
    }
    return (room.spectators || []).find((p) => p.id === pid) || null;
  }
  for (const t of room.teams || []) {
    if (t.p1 && t.p1.id === pid) return t.p1;
    if (t.p2 && t.p2.id === pid) return t.p2;
  }
  return (room.spectators || []).find((p) => p.id === pid) || null;
}

function findRoomIdByPlayer(pid) {
  if (!pid) return null;
  for (const roomId of Object.keys(rooms)) {
    if (findPlayerInRoom(rooms[roomId], pid)) return roomId;
  }
  return null;
}

function isCurrentPictionaryDrawer(room, pid) {
  if (!room || room.gameType !== "pictionary") return false;
  if (room.gameMode === "tek") {
    if (!room.soloPlayers || !room.soloPlayers.length) return false;
    const drawer =
      room.soloPlayers[room.currentDrawerIndex % room.soloPlayers.length];
    return !!(drawer && drawer.id === pid);
  }
  const drawerIsP1 = room.pictionaryDrawerToggle % 2 === 0;
  return (room.pairs || []).some((pair) => {
    if (pair.isEliminated) return false;
    const drawer = drawerIsP1 ? pair.p1 : pair.p2;
    return drawer && drawer.id === pid;
  });
}

function isAuthorizedTabuDescriber(room, socket) {
  const pid = socket.userId;
  if (pid === room.tabuDescriberId) return true;
  if (room.passPlay && room.tabuDescriberId === "passplay_" + pid) return true;
  return false;
}

function checkQuorumOnPlayerDisconnect(room) {
  if (!room || room.gameStatus !== "playing") return;

  if (room.gameType === "imposter") {
    const activePlayers = (room.players || []).filter((p) => !p.disconnected);
    if (activePlayers.length === 0) return;
    if (room.imposterPhase === "write1" || room.imposterPhase === "write2") {
      const subs =
        room.imposterPhase === "write1"
          ? room.imposterSubmissions1 || {}
          : room.imposterSubmissions2 || {};
      const submittedCount = activePlayers.filter(
        (p) => subs[p.id] !== undefined
      ).length;
      if (submittedCount >= activePlayers.length) {
        endImposterPhase(room.id);
      }
    } else if (room.imposterPhase === "vote") {
      const votes = room.imposterVotes || {};
      const votedCount = activePlayers.filter(
        (p) => votes[p.id] !== undefined
      ).length;
      if (votedCount >= activePlayers.length) {
        endImposterVoting(room.id);
      }
    }
  } else if (room.gameType === "bilBakalim" && !room._bilBakalimQuestionLocked) {
    const allPlayerIds = room.bilBakalimSoloMode
      ? (room.bilBakalimContestants || []).map((c) => c.id)
      : (room.pairs || [])
          .filter((p) => !p.isEliminated)
          .flatMap((p) => [p.p1.id, p.p2.id]);
    const activeIds = allPlayerIds.filter((id) => {
      const pl = findPlayerInRoom(room, id);
      return pl && !pl.disconnected;
    });
    if (
      activeIds.length > 0 &&
      activeIds.every((id) => room.bilBakalimAnswers[id] !== undefined)
    ) {
      endBilBakalimQuestion(room.id);
    }
  }
}

function computeScoreboardSnapshot(room) {
  if (!room) return [];
  if (room.gameType === "telepati") {
    return [...(room.pairs || [])]
      .sort((a, b) => a.totalAttempts - b.totalAttempts)
      .map((p, i) => ({
        rank: i + 1,
        name: p.teamName,
        score: p.totalAttempts,
        eliminated: p.isEliminated,
      }));
  }
  if (room.gameType === "isimSehir") {
    return [...(room.pairs || [])]
      .sort(
        (a, b) =>
          (room.isimSehirScores[b.id] || 0) - (room.isimSehirScores[a.id] || 0)
      )
      .map((p, i) => ({
        rank: i + 1,
        name: p.teamName,
        score: room.isimSehirScores[p.id] || 0,
        eliminated: !!p.isEliminated,
      }));
  }
  if (room.gameType === "pictionary") {
    if (room.gameMode === "tek") {
      return [...(room.soloPlayers || [])]
        .sort(
          (a, b) =>
            (room.pictionaryScores[b.id] || 0) -
            (room.pictionaryScores[a.id] || 0)
        )
        .map((p, i) => ({
          rank: i + 1,
          name: p.username,
          score: room.pictionaryScores[p.id] || 0,
          eliminated: false,
        }));
    }
    return [...(room.pairs || [])]
      .sort(
        (a, b) =>
          (room.pictionaryScores[b.id] || 0) -
          (room.pictionaryScores[a.id] || 0)
      )
      .map((p, i) => ({
        rank: i + 1,
        name: p.teamName,
        score: room.pictionaryScores[p.id] || 0,
        eliminated: !!p.isEliminated,
      }));
  }
  if (room.gameType === "tabu") {
    if (room.gameMode === "team") {
      return [...(room.teamGroups || [])]
        .sort((a, b) => (b.score || 0) - (a.score || 0))
        .map((t, i) => ({
          rank: i + 1,
          name: t.name,
          score: t.score || 0,
          eliminated: false,
        }));
    }
    return [...(room.pairs || [])]
      .sort(
        (a, b) => (room.tabuScores[b.id] || 0) - (room.tabuScores[a.id] || 0)
      )
      .map((p, i) => ({
        rank: i + 1,
        name: p.teamName,
        score: room.tabuScores[p.id] || 0,
        eliminated: !!p.isEliminated,
      }));
  }
  return [];
}

function buildMaskedWordHint(word, revealedIndices = []) {
  if (!word) return "";
  const revSet = new Set(revealedIndices);
  return word
    .split("")
    .map((ch, idx) => {
      if (ch === " ") return "   ";
      return revSet.has(idx) ? ch : "_";
    })
    .join(" ");
}

// --- TAM OYUN DURUMU SNAPSHOT'I (Kesintisiz Reconnect & Mid-Game İzleyici Desteği) ---
function sendRoomStateSync(room, targetSocket, pid) {
  if (!room || !targetSocket) return;
  const now = Date.now();
  const base = {
    roomId: room.id,
    gameStatus: room.gameStatus,
    gameType: room.gameType,
    gameMode: room.gameMode,
    passPlay: !!room.passPlay,
    currentRound: room.currentRound,
    roundCount: room.roundCount,
    roundTime: room.roundTime,
    phaseEndsAt: room.phaseEndsAt || null,
    serverNow: now,
    scoreboard: computeScoreboardSnapshot(room),
  };

  if (room.gameStatus !== "playing") {
    targetSocket.emit("roomStateSync", base);
    return;
  }

  if (room.gameType === "telepati") {
    const p = room.pairs[room.currentPairIndex];
    const pairMoves = (p && room.moves[p.id]) || {};
    const isPlayerInPair = p && (pid === p.p1.id || pid === p.p2.id);
    const partnerId =
      p && isPlayerInPair ? (pid === p.p1.id ? p.p2.id : p.p1.id) : null;
    targetSocket.emit("roomStateSync", {
      ...base,
      telepati: p
        ? {
            p1: p.p1,
            p2: p.p2,
            mySubmitted: isPlayerInPair && pairMoves[pid] !== undefined,
            partnerSubmitted:
              isPlayerInPair && partnerId && pairMoves[partnerId] !== undefined,
            p1Word: !isPlayerInPair ? pairMoves[p.p1.id] || null : null,
            p2Word: !isPlayerInPair ? pairMoves[p.p2.id] || null : null,
            logs: room.telepatiLogs || [],
          }
        : null,
    });
    return;
  }

  if (room.gameType === "isimSehir") {
    const p = room.pairs[room.currentPairIndex];
    const firstKey = p ? p.id + "_" + CATEGORIES[0] : "";
    const firstMoves = (firstKey && room.moves[firstKey]) || {};
    const isPlayerInPair = p && (pid === p.p1.id || pid === p.p2.id);
    const partnerId =
      p && isPlayerInPair ? (pid === p.p1.id ? p.p2.id : p.p1.id) : null;
    targetSocket.emit("roomStateSync", {
      ...base,
      isimSehir: p
        ? {
            letter: room.currentLetter,
            categories: CATEGORIES,
            p1: p.p1,
            p2: p.p2,
            mySubmitted: isPlayerInPair && firstMoves[pid] !== undefined,
            partnerSubmitted:
              isPlayerInPair &&
              partnerId &&
              firstMoves[partnerId] !== undefined,
            logs: room.isimSehirLogs || [],
          }
        : null,
    });
    return;
  }

  if (room.gameType === "pictionary") {
    let drawer = null;
    let guesser = null;
    let alreadyGuessed = false;
    if (room.gameMode === "tek") {
      if (room.soloPlayers && room.soloPlayers.length > 0) {
        drawer =
          room.soloPlayers[room.currentDrawerIndex % room.soloPlayers.length];
        if (
          drawer &&
          pid !== drawer.id &&
          room.soloPlayers.some((sp) => sp.id === pid)
        ) {
          guesser = room.soloPlayers.find((sp) => sp.id === pid);
        }
        alreadyGuessed = (room.pictionaryGuessOrder || []).includes(pid);
      }
    } else {
      const drawerIsP1 = room.pictionaryDrawerToggle % 2 === 0;
      const myPair = (room.pairs || []).find(
        (pr) => !pr.isEliminated && (pr.p1.id === pid || pr.p2.id === pid)
      );
      const refPair = myPair || (room.pairs || [])[0];
      if (refPair) {
        drawer = drawerIsP1 ? refPair.p1 : refPair.p2;
        guesser = drawerIsP1 ? refPair.p2 : refPair.p1;
      }
      if (myPair) {
        alreadyGuessed = (room.pictionaryGuessOrder || []).includes(myPair.id);
      }
    }

    const amDrawer = !!(drawer && drawer.id === pid);
    const computedHint = !amDrawer
      ? buildMaskedWordHint(
          room._currentPictionaryWord,
          room.pictionaryRevealedIndices || []
        )
      : null;
    targetSocket.emit("roomStateSync", {
      ...base,
      pictionary: {
        round: room.currentRound,
        totalRounds: room.roundCount,
        gameMode: room.gameMode,
        drawerId: drawer ? drawer.id : null,
        drawerName: drawer ? drawer.username : "",
        guesserId: guesser ? guesser.id : null,
        guesserName: guesser ? guesser.username : "",
        word: amDrawer ? room._currentPictionaryWord : null,
        wordHint: computedHint,
        hintMask: computedHint,
        alreadyGuessed,
        strokes: room.pictionaryStrokes || [],
        logs: room.pictionaryLogs || [],
      },
    });
    return;
  }

  if (room.gameType === "tabu") {
    let tabuState = null;
    const hiddenIds =
      room.gameMode === "team"
        ? room.tabuGuesserIds || []
        : room.tabuGuesserId
          ? [room.tabuGuesserId]
          : [];
    const canSeeCard = room.passPlay || !hiddenIds.includes(pid);

    if (room.gameMode === "team") {
      const team = (room.teamGroups || [])[room.currentTeamGroupIndex];
      const describer =
        team &&
        (team.players || []).find((p) => p.id === room.tabuDescriberId);
      const guessers = team
        ? (team.players || []).filter((p) => p.id !== room.tabuDescriberId)
        : [];
      tabuState = {
        gameMode: "team",
        teamId: team ? team.id : 0,
        teamName: team ? team.name : "",
        teamColor: team ? team.color : "#e67e22",
        describer: describer || { id: room.tabuDescriberId, username: "?" },
        guesserIds: room.tabuGuesserIds || [],
        guesserNames: guessers.map((g) => g.username),
        passesLeft: room.tabuPassesLeft,
        streak: room.tabuStreak || 0,
        card: canSeeCard ? room.tabuCurrentWord : null,
        currentWord: canSeeCard ? room.tabuCurrentWord : null,
        logs: room.tabuLogs || [],
      };
    } else {
      const pair = (room.pairs || [])[room.currentPairIndex];
      if (pair) {
        const describerIsP1 = room.tabuDescriberToggle % 2 === 0;
        const describer = describerIsP1 ? pair.p1 : pair.p2;
        const guesser = describerIsP1 ? pair.p2 : pair.p1;
        tabuState = {
          gameMode: room.gameMode,
          pairId: pair.id,
          teamName: pair.teamName,
          describer,
          guesser,
          passesLeft: room.tabuPassesLeft,
          streak: room.tabuStreak || 0,
          card: canSeeCard ? room.tabuCurrentWord : null,
          currentWord: canSeeCard ? room.tabuCurrentWord : null,
          logs: room.tabuLogs || [],
        };
      }
    }

    targetSocket.emit("roomStateSync", {
      ...base,
      tabu: tabuState,
    });
    return;
  }

  if (room.gameType === "imposter") {
    const isPlayer = (room.players || []).some((p) => p.id === pid);
    const isImp = isPlayer && pid === room.imposterId;
    const wordObj = room.imposterCurrentWord || { word: "???", hint: "" };
    const subs =
      room.imposterPhase === "write1"
        ? room.imposterSubmissions1 || {}
        : room.imposterSubmissions2 || {};

    targetSocket.emit("roomStateSync", {
      ...base,
      imposter: {
        phase: room.imposterPhase || "write1",
        isSpectator: !isPlayer,
        isImposter: isImp,
        word: isImp ? null : wordObj.word,
        hint: isImp ? wordObj.hint : null,
        mySubmitted: isPlayer && subs[pid] !== undefined,
        myVotedFor: isPlayer ? (room.imposterVotes || {})[pid] || null : null,
        players: (room.players || []).map((p) => ({
          playerId: p.id,
          username: p.username,
        })),
        results1: (room.players || []).map((p) => ({
          username: p.username,
          playerId: p.id,
          word: (room.imposterSubmissions1 || {})[p.id] || "...",
        })),
        results2: (room.players || []).map((p) => ({
          username: p.username,
          playerId: p.id,
          word: (room.imposterSubmissions2 || {})[p.id] || "...",
        })),
      },
    });
    return;
  }

  if (room.gameType === "sayiTahmin") {
    const pair = (room.pairs || [])[room.currentPairIndex];
    const pairKey = pair ? pair.id : "";
    const secrets = (pairKey && room.sayiTahminSecrets[pairKey]) || {};
    const guesses = (pairKey && room.sayiTahminGuesses[pairKey]) || {
      p1: [],
      p2: [],
    };
    const pending = (pairKey &&
      room.sayiTahminPendingGuesses &&
      room.sayiTahminPendingGuesses[pairKey]) || {};
    const isP1 = pair && pid === pair.p1.id;
    const isP2 = pair && pid === pair.p2.id;
    const who = isP1 ? "p1" : isP2 ? "p2" : null;
    const partnerWho = isP1 ? "p2" : isP2 ? "p1" : null;
    const partnerId = isP1 ? pair.p2.id : isP2 ? pair.p1.id : null;

    // Karşılaştırmalı tamamlanmış tahmin geçmişi (pending olmayanlar)
    const completedCount = Math.min(
      (guesses.p1 || []).length - (pending.p1 ? 1 : 0),
      (guesses.p2 || []).length - (pending.p2 ? 1 : 0)
    );
    const historyRounds = [];
    const historyP1 = [];
    const historyP2 = [];
    for (let i = 0; i < Math.max(0, completedCount); i++) {
      const g1 = guesses.p1[i];
      const g2 = guesses.p2[i];
      if (g1 && g2 && pair) {
        const p1Entry = {
          who: "p1",
          guesserId: pair.p1.id,
          guesserName: pair.p1.username,
          guess: g1.guess,
          greens: g1.greens,
          digitResults: g1.digitResults,
          digitCount: room.sayiTahminDigitCount || 4,
          guessCount: i + 1,
        };
        const p2Entry = {
          who: "p2",
          guesserId: pair.p2.id,
          guesserName: pair.p2.username,
          guess: g2.guess,
          greens: g2.greens,
          digitResults: g2.digitResults,
          digitCount: room.sayiTahminDigitCount || 4,
          guessCount: i + 1,
        };
        historyP1.push(p1Entry);
        historyP2.push(p2Entry);
        historyRounds.push({ p1Result: p1Entry, p2Result: p2Entry });
      }
    }

    targetSocket.emit("roomStateSync", {
      ...base,
      sayiTahmin: pair
        ? {
            subPhase: room.sayiTahminSubPhase || "secret",
            digitCount: room.sayiTahminDigitCount || 4,
            p1: pair.p1,
            p2: pair.p2,
            teamName: pair.teamName,
            mySecretSubmitted: !!(who && secrets[pid]),
            partnerSecretSubmitted: !!(partnerId && secrets[partnerId]),
            myGuessWaiting: !!(who && pending[who]),
            partnerGuessed: !!(partnerWho && pending[partnerWho]),
            myGuessPending: !!(who && pending[who]),
            partnerGuessPending: !!(partnerWho && pending[partnerWho]),
            historyP1,
            historyP2,
            historyRounds,
          }
        : null,
    });
    return;
  }

  if (room.gameType === "bilBakalim") {
    const pairsPayload = room.bilBakalimSoloMode
      ? (room.bilBakalimContestants || []).map((c) => ({
          id: c.id,
          teamName: c.username,
          p1: c,
          p2: c,
        }))
      : (room.pairs || []).map((p) => ({
          id: p.id,
          teamName: p.teamName,
          p1: { id: p.p1.id, username: p.p1.username, gender: p.p1.gender },
          p2: { id: p.p2.id, username: p.p2.username, gender: p.p2.gender },
        }));

    const qObj = room.bilBakalimCurrentQ
      ? {
          question: room.bilBakalimCurrentQ.q,
          unit: room.bilBakalimCurrentQ.unit,
          questionNo: (room.bilBakalimUsedQIndices || []).length,
        }
      : null;

    targetSocket.emit("roomStateSync", {
      ...base,
      bilBakalim: {
        soloMode: !!room.bilBakalimSoloMode,
        headToHead: !!room.bilBakalimSoloMode,
        targetScore: room.bilBakalimTargetScore,
        pairs: pairsPayload,
        scores: room.bilBakalimScores || {},
        question: qObj,
        currentQuestion: qObj,
        myAnswered: room.bilBakalimAnswers[pid] !== undefined,
        lastResult: room._bilBakalimQuestionLocked
          ? room.bilBakalimLastResult
          : null,
      },
    });
  }
}

// ============ BİL BAKALIM HELPER'LARI ============

function startBilBakalimQuestion(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  const available = BIL_BAKALIM_QUESTIONS.map((_, i) => i).filter(
    (i) => !room.bilBakalimUsedQIndices.includes(i)
  );

  if (available.length === 0) {
    endBilBakalimGame(roomId, "questions_exhausted");
    return;
  }

  const qIndex = available[Math.floor(Math.random() * available.length)];
  room.bilBakalimUsedQIndices.push(qIndex);
  room.bilBakalimCurrentQ = { ...BIL_BAKALIM_QUESTIONS[qIndex], index: qIndex };
  room.bilBakalimAnswers = {};
  room.bilBakalimLastResult = null;
  room._bilBakalimQuestionLocked = false;

  const roundTime = room.roundTime || 20;
  room.phaseEndsAt = Date.now() + roundTime * 1000;

  io.to(roomId).emit("bilBakalimQuestion", {
    question: room.bilBakalimCurrentQ.q,
    unit: room.bilBakalimCurrentQ.unit,
    roundTime: roundTime,
    questionNo: room.bilBakalimUsedQIndices.length,
    scores: room.bilBakalimScores,
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
  });

  if (room.bilBakalimTimer) clearTimeout(room.bilBakalimTimer);
  room.bilBakalimTimer = scheduleRoomTimeout(
    room,
    () => endBilBakalimQuestion(roomId),
    roundTime * 1000
  );
}

function endBilBakalimQuestion(roomId) {
  const room = rooms[roomId];
  if (!room || !room.bilBakalimCurrentQ || room._bilBakalimQuestionLocked) return;
  room._bilBakalimQuestionLocked = true;
  room.phaseEndsAt = null;

  if (room.bilBakalimTimer) {
    clearTimeout(room.bilBakalimTimer);
    room.bilBakalimTimer = null;
  }

  const correctAnswer = room.bilBakalimCurrentQ.a;
  const answers = room.bilBakalimAnswers || {};
  const roundWinners = {};
  const genderResults = {};

  if (room.bilBakalimSoloMode) {
    // 1v1 (Duo) veya Tek (Free-For-All) Modu: Tüm yarışmacılar doğrudan birbirine karşı yarışır!
    const contestants = (room.bilBakalimContestants || []).map((c) => {
      const ans = answers[c.id];
      roundWinners[c.id] = 0;
      return {
        pairId: c.id,
        playerId: c.id,
        username: c.username,
        answer: ans !== undefined ? ans : null,
        diff: ans !== undefined ? Math.abs(ans - correctAnswer) : Infinity,
      };
    });

    const minDiff =
      contestants.length > 0
        ? Math.min(...contestants.map((c) => c.diff))
        : Infinity;
    let winners = [];
    if (minDiff !== Infinity) {
      winners = contestants.filter((c) => c.diff === minDiff);
      winners.forEach((w) => {
        roundWinners[w.pairId] = 1;
        room.bilBakalimScores[w.pairId] =
          (room.bilBakalimScores[w.pairId] || 0) + 1;
      });
    }

    genderResults.duel = {
      title: "⚔️ Düello",
      contestants,
      winners: winners.map((w) => w.pairId),
      tied: winners.length > 1,
    };
  } else {
    // Çiftler Modu (2+ Çift)
    const activePairs = (room.pairs || []).filter((p) => !p.isEliminated);
    activePairs.forEach((p) => {
      roundWinners[p.id] = 0;
    });

    // Tüm çiftlerde 1 erkek + 1 kadın varsa cinsiyet grubuyla, yoksa Slot 1 / Slot 2 eşleşmesiyle puanla
    const allMixedGender = activePairs.every(
      (p) => p.p1.gender !== p.p2.gender
    );

    if (allMixedGender) {
      ["male", "female"].forEach((gender) => {
        const contestants = activePairs
          .map((pair) => {
            const player =
              pair.p1.gender === gender
                ? pair.p1
                : pair.p2.gender === gender
                  ? pair.p2
                  : null;
            if (!player) return null;
            const ans = answers[player.id];
            return {
              pairId: pair.id,
              playerId: player.id,
              username: player.username,
              answer: ans !== undefined ? ans : null,
              diff: ans !== undefined ? Math.abs(ans - correctAnswer) : Infinity,
            };
          })
          .filter(Boolean);

        if (contestants.length < 2) return;
        const minDiff = Math.min(...contestants.map((c) => c.diff));
        if (minDiff === Infinity) {
          genderResults[gender] = { contestants, winners: [], tied: false };
          return;
        }
        const winners = contestants.filter((c) => c.diff === minDiff);
        winners.forEach((w) => {
          roundWinners[w.pairId] = (roundWinners[w.pairId] || 0) + 1;
        });
        genderResults[gender] = {
          contestants,
          winners: winners.map((w) => w.pairId),
          tied: winners.length > 1,
        };
      });
    } else {
      // Aynı cinsiyetli çiftler varsa kimse dışarıda kalmasın: p1'ler kendi arasında, p2'ler kendi arasında!
      [
        { key: "slot1", label: "⚡ 1. Oyuncular", prop: "p1" },
        { key: "slot2", label: "🔥 2. Oyuncular", prop: "p2" },
      ].forEach(({ key, label, prop }) => {
        const contestants = activePairs.map((pair) => {
          const player = pair[prop];
          const ans = answers[player.id];
          return {
            pairId: pair.id,
            playerId: player.id,
            username: player.username,
            answer: ans !== undefined ? ans : null,
            diff: ans !== undefined ? Math.abs(ans - correctAnswer) : Infinity,
          };
        });
        if (contestants.length < 2) return;
        const minDiff = Math.min(...contestants.map((c) => c.diff));
        if (minDiff === Infinity) {
          genderResults[key] = { title: label, contestants, winners: [], tied: false };
          return;
        }
        const winners = contestants.filter((c) => c.diff === minDiff);
        winners.forEach((w) => {
          roundWinners[w.pairId] = (roundWinners[w.pairId] || 0) + 1;
        });
        genderResults[key] = {
          title: label,
          contestants,
          winners: winners.map((w) => w.pairId),
          tied: winners.length > 1,
        };
      });
    }

    activePairs.forEach((p) => {
      room.bilBakalimScores[p.id] =
        (room.bilBakalimScores[p.id] || 0) + (roundWinners[p.id] || 0);
    });
  }

  const resultPayload = {
    correctAnswer: correctAnswer,
    unit: room.bilBakalimCurrentQ.unit,
    answers: answers,
    genderResults: genderResults,
    roundWinners: roundWinners,
    scores: room.bilBakalimScores,
    targetScore: room.bilBakalimTargetScore,
  };
  room.bilBakalimLastResult = resultPayload;

  io.to(roomId).emit("bilBakalimResult", resultPayload);

  const scoreValues = Object.values(room.bilBakalimScores || {});
  const targetReached = scoreValues.some(
    (sc) => (sc || 0) >= room.bilBakalimTargetScore
  );

  if (targetReached) {
    scheduleRoomTimeout(
      room,
      () => endBilBakalimGame(roomId, "target_reached"),
      4000
    );
  } else {
    scheduleRoomTimeout(room, () => startBilBakalimQuestion(roomId), 4800);
  }
}

function endBilBakalimGame(roomId, reason) {
  const room = rooms[roomId];
  if (!room) return;
  clearAllRoomTimers(room);
  room.gameStatus = "finished";

  const entries = room.bilBakalimSoloMode
    ? (room.bilBakalimContestants || []).map((c) => ({
        pairId: c.id,
        teamName: c.username,
        score: room.bilBakalimScores[c.id] || 0,
      }))
    : (room.pairs || []).map((p) => ({
        pairId: p.id,
        teamName: p.teamName,
        score: room.bilBakalimScores[p.id] || 0,
      }));

  const sorted = [...entries].sort((a, b) => b.score - a.score);

  io.to(roomId).emit("bilBakalimEnd", {
    reason: reason,
    scores: room.bilBakalimScores,
    winner: sorted[0] ? sorted[0].pairId : null,
    ranking: sorted,
  });

  scheduleRoomTimeout(room, () => {
    room.gameStatus = "waiting";
    emitBackToSelect(roomId);
  }, 5500);
}

// ============ ODA VE OYUNCU AYRILMA YÖNETİMİ ============

function isRoomEmpty(room) {
  const hasTeamPlayers = room.teams && room.teams.some((t) => t.p1 || t.p2);
  const hasTeamGroupPlayers =
    room.teamGroups && room.teamGroups.some((g) => g.players.length > 0);
  const hasSoloPlayers = room.players && room.players.length > 0;
  const hasSpectators = room.spectators && room.spectators.length > 0;
  return (
    !hasTeamPlayers &&
    !hasTeamGroupPlayers &&
    !hasSoloPlayers &&
    !hasSpectators
  );
}

function findNextHost(room) {
  if (room.gameMode === "tek") {
    return (room.players || []).find((p) => !p.disconnected) || null;
  }
  if (room.gameMode === "team") {
    for (const g of room.teamGroups || []) {
      const p = (g.players || []).find((pl) => !pl.disconnected);
      if (p) return p;
    }
    return (room.spectators || []).find((p) => !p.disconnected) || null;
  }
  for (const t of room.teams || []) {
    if (t.p1 && !t.p1.disconnected && !String(t.p1.id).startsWith("passplay_")) {
      return t.p1;
    }
    if (t.p2 && !t.p2.disconnected && !String(t.p2.id).startsWith("passplay_")) {
      return t.p2;
    }
  }
  return (room.spectators || []).find((p) => !p.disconnected) || null;
}

function isPlayerHost(room, pid) {
  if (!room || !pid) return false;
  if (room.gameMode === "tek") {
    return (room.players || []).some((p) => p.id === pid && p.isHost);
  }
  if (room.gameMode === "team") {
    for (const g of room.teamGroups || []) {
      if ((g.players || []).some((p) => p.id === pid && p.isHost)) return true;
    }
    return (room.spectators || []).some((p) => p.id === pid && p.isHost);
  }
  for (const t of room.teams || []) {
    if (t.p1 && t.p1.id === pid && t.p1.isHost) return true;
    if (t.p2 && t.p2.id === pid && t.p2.isHost) return true;
  }
  return (room.spectators || []).some((p) => p.id === pid && p.isHost);
}

function removePlayerFromRoom(roomId, pid) {
  const room = rooms[roomId];
  if (!room) return;

  clearPlayerDisconnectTimer(roomId, pid);

  const wasHost = isPlayerHost(room, pid);
  const wasPlayingGame = room.gameStatus === "playing";
  let wasCurrentPictionarySoloDrawer = false;

  if (
    wasPlayingGame &&
    room.gameMode === "tek" &&
    room.gameType === "pictionary" &&
    room.soloPlayers &&
    room.soloPlayers.length > 0
  ) {
    const curDrawer =
      room.soloPlayers[room.currentDrawerIndex % room.soloPlayers.length];
    if (curDrawer && curDrawer.id === pid) {
      wasCurrentPictionarySoloDrawer = true;
    }
  }

  // Pass & Play odayı kurucu terk ettiyse sanal P2'yi de sil
  if (room.passPlay && wasHost) {
    const ppId = "passplay_" + pid;
    delete playerSockets[ppId];
    room.teams.forEach((t) => {
      if (t.p2 && t.p2.id === ppId) t.p2 = null;
    });
  }

  if (room.gameMode === "tek") {
    room.players = (room.players || []).filter((p) => p.id !== pid);
    if (room.soloPlayers) {
      room.soloPlayers = room.soloPlayers.filter((p) => p.id !== pid);
    }
    if (room.bilBakalimContestants) {
      room.bilBakalimContestants = room.bilBakalimContestants.filter(
        (c) => c.id !== pid
      );
    }
  } else if (room.gameMode === "team") {
    (room.teamGroups || []).forEach((g) => {
      g.players = (g.players || []).filter((p) => p.id !== pid);
    });
  } else {
    (room.teams || []).forEach((t) => {
      if (t.p1 && t.p1.id === pid) t.p1 = null;
      if (t.p2 && t.p2.id === pid) t.p2 = null;
    });
  }
  room.spectators = (room.spectators || []).filter((p) => p.id !== pid);

  if (isRoomEmpty(room)) {
    clearAllRoomTimers(room);
    _cleanupDisconnectedRoomSockets(room);
    delete rooms[roomId];
    console.log(`Oda silindi (boş): ${roomId}`);
    return;
  }

  if (wasHost) {
    const newHost = findNextHost(room);
    if (newHost) {
      newHost.isHost = true;
      io.to(roomId).emit("hostChanged", {
        newHostId: newHost.id,
        newHostName: newHost.username,
      });
      console.log(`Host transfer: ${roomId} -> ${newHost.username}`);
    } else {
      clearAllRoomTimers(room);
      _cleanupDisconnectedRoomSockets(room);
      io.to(roomId).emit("hostLeft");
      delete rooms[roomId];
      console.log(`Oda silindi (aktif host kalmadı): ${roomId}`);
      return;
    }
  }

  // Aktif oyun sırasında ayrılan oyuncunun oyunu dondurmasını / çökertmesini engelle!
  if (wasPlayingGame && rooms[roomId]) {
    handlePlayerRemovedDuringGame(room, pid, wasCurrentPictionarySoloDrawer);
  }

  if (rooms[roomId]) {
    emitLobbyUpdate(roomId);
  }
}

function handlePlayerRemovedDuringGame(
  room,
  removedPid,
  wasCurrentPictionarySoloDrawer
) {
  const roomId = room.id;

  // 1) TEK MODU
  if (room.gameMode === "tek") {
    if (room.gameType === "pictionary") {
      if (!room.soloPlayers || room.soloPlayers.length < 2) {
        abortActiveGameToLobby(room, "not_enough_players_continue");
        return;
      }
      if (wasCurrentPictionarySoloDrawer) {
        endPictionaryRound(roomId);
      } else {
        const drawer =
          room.soloPlayers[room.currentDrawerIndex % room.soloPlayers.length];
        const remainingGuessers = room.soloPlayers.filter(
          (p) => drawer && p.id !== drawer.id
        ).length;
        if (room.pictionaryGuessOrder.length >= Math.max(1, remainingGuessers)) {
          endPictionaryRound(roomId);
        } else {
          updatePictionaryLeaderboard(roomId);
        }
      }
      return;
    }

    if (room.gameType === "imposter") {
      if (!room.players || room.players.length < 3) {
        abortActiveGameToLobby(room, "not_enough_players_continue");
        return;
      }
      if (removedPid === room.imposterId) {
        // Imposter oyundan ayrıldıysa turu sonlandırıp sıradaki tura geç
        endImposterVoting(roomId);
        return;
      }
      checkQuorumOnPlayerDisconnect(room);
      return;
    }

    if (room.gameType === "bilBakalim") {
      if (!room.bilBakalimContestants || room.bilBakalimContestants.length < 2) {
        endBilBakalimGame(roomId, "opponent_left");
        return;
      }
      checkQuorumOnPlayerDisconnect(room);
      return;
    }
  }

  // 2) TAKIM MODU (Tabu)
  if (room.gameMode === "team") {
    const g0 = (room.teamGroups && room.teamGroups[0]?.players.length) || 0;
    const g1 = (room.teamGroups && room.teamGroups[1]?.players.length) || 0;
    if (g0 < 2 || g1 < 2) {
      abortActiveGameToLobby(room, "not_enough_players_continue");
      return;
    }
    if (removedPid === room.tabuDescriberId) {
      endTabuTurn(roomId);
    }
    return;
  }

  // 3) ÇİFT / DUO MODU
  const affectedPair = (room.pairs || []).find(
    (p) => !p.isEliminated && (p.p1.id === removedPid || p.p2.id === removedPid)
  );
  if (!affectedPair) return;

  affectedPair.isEliminated = true;
  const alivePairs = (room.pairs || []).filter((p) => !p.isEliminated);

  if (room.gameMode === "duo" || alivePairs.length === 0) {
    abortActiveGameToLobby(room, "opponent_left");
    return;
  }

  if (alivePairs.length === 1 && room.gameMode === "cift") {
    // Son kalan çift hükmen kazanır
    const winner = alivePairs[0];
    clearAllRoomTimers(room);
    room.gameEpoch++;
    room.gameStatus = "finished";
    if (room.gameType === "telepati") {
      io.to(roomId).emit("telepatiGameOver", {
        winnerTeam: winner.teamName,
        winnerP1: winner.p1.username,
        winnerP2: winner.p2.username,
        winnerIds: [winner.p1.id, winner.p2.id],
        winnerScore: winner.totalAttempts,
        lastStanding: true,
      });
    } else if (room.gameType === "bilBakalim") {
      endBilBakalimGame(roomId, "opponent_left");
      return;
    } else {
      io.to(roomId).emit(
        "gameOver",
        `${winner.teamName} kazandı! (Diğer takımlar ayrıldı) 🏆`
      );
    }
    scheduleRoomTimeout(room, () => {
      room.gameStatus = "waiting";
      emitBackToSelect(roomId);
    }, 4500);
    return;
  }

  // 2+ aktif çift kaldıysa ve sıra ayrılan çifte aitse sıradakine geç
  const currentPair = room.pairs[room.currentPairIndex];
  if (currentPair && currentPair.id === affectedPair.id) {
    if (room.gameType === "telepati") nextTurn(roomId);
    else if (room.gameType === "isimSehir") nextIsimSehirStep(roomId);
    else if (room.gameType === "tabu") endTabuTurn(roomId);
    else if (room.gameType === "sayiTahmin") nextSayiTahminStep(roomId);
  } else if (room.gameType === "bilBakalim") {
    checkQuorumOnPlayerDisconnect(room);
  }
}

function abortActiveGameToLobby(room, messageKey) {
  if (!room) return;
  const roomId = room.id;
  clearAllRoomTimers(room);
  room.gameEpoch = (room.gameEpoch || 0) + 1;
  room.gameStatus = "waiting";
  io.to(roomId).emit("gameOver", serverT(messageKey || "not_enough_players_continue"));
  scheduleRoomTimeout(room, () => {
    emitBackToSelect(roomId);
  }, 2200);
}

// Sadece gerçekten kopuk olan veya sanal passplay kayıtlarını temizle (bağlı soketleri silme!)
function _cleanupDisconnectedRoomSockets(room) {
  if (!room) return;
  for (const p of getAllPlayersInRoom(room)) {
    if (!p || !p.id) continue;
    if (String(p.id).startsWith("passplay_") || p.disconnected) {
      delete playerSockets[p.id];
    }
  }
}

// ============ TELEPATİ FONKSİYONLARI ============

function scheduleTelepatiAttemptTimer(roomId, customDelayMs) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;
  if (room.telepatiTimer) clearTimeout(room.telepatiTimer);

  const delayMs = customDelayMs || (room.roundTime + 3) * 1000;
  room.phaseEndsAt = Date.now() + delayMs;

  room.telepatiTimer = scheduleRoomTimeout(
    room,
    () => {
      const r = rooms[roomId];
      if (!r || r.gameStatus !== "playing" || r.scoreLocked) return;
      const currentPair = r.pairs ? r.pairs[r.currentPairIndex] : null;
      if (!currentPair || currentPair.isEliminated) return;
      if (!r.moves[currentPair.id]) r.moves[currentPair.id] = {};
      if (r.moves[currentPair.id][currentPair.p1.id] === undefined) {
        r.moves[currentPair.id][currentPair.p1.id] = "⏰";
      }
      if (r.moves[currentPair.id][currentPair.p2.id] === undefined) {
        r.moves[currentPair.id][currentPair.p2.id] = "⏰";
      }
      resolveTelepatiAttempt(roomId);
    },
    delayMs
  );
}

function resolveTelepatiAttempt(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room.scoreLocked) return;
  const currentPair = room.pairs ? room.pairs[room.currentPairIndex] : null;
  if (!currentPair) return;

  const pairMoves = room.moves[currentPair.id] || {};
  const w1 = pairMoves[currentPair.p1.id] ?? "⏰";
  const w2 = pairMoves[currentPair.p2.id] ?? "⏰";

  room.scoreLocked = true;
  if (room.telepatiTimer) {
    clearTimeout(room.telepatiTimer);
    room.telepatiTimer = null;
  }

  currentPair.currentTurnAttempts++;
  const isMatch = w1 === w2 && w1 !== "⏰";
  if (!isMatch) currentPair.totalAttempts++;

  updateLeaderboard(roomId);

  const result = {
    pairId: currentPair.id,
    p1Word: w1,
    p2Word: w2,
    attempts: currentPair.currentTurnAttempts,
    totalMistakes: currentPair.totalAttempts,
    match: isMatch,
    serverNow: Date.now(),
  };

  if (!Array.isArray(room.telepatiLogs)) room.telepatiLogs = [];
  room.telepatiLogs.unshift({ p1Word: w1, p2Word: w2, match: isMatch });
  room.telepatiLogs = room.telepatiLogs.slice(0, 12);

  if (currentPair.totalAttempts >= 20 && !currentPair.isEliminated) {
    currentPair.isEliminated = true;
    io.to(roomId).emit("spectatorUpdate", result);
    io.to(roomId).emit(
      "gameOver",
      currentPair.teamName + " " + serverT("eliminated")
    );

    const alive = room.pairs.filter((p) => !p.isEliminated);
    if (alive.length > 1) {
      scheduleRoomTimeout(room, () => nextTurn(roomId), 2400);
    } else if (alive.length === 1) {
      const winner = alive[0];
      const winnerIds = [winner.p1.id, winner.p2.id];
      scheduleRoomTimeout(room, () => {
        io.to(roomId).emit("telepatiGameOver", {
          winnerTeam: winner.teamName,
          winnerP1: winner.p1.username,
          winnerP2: winner.p2.username,
          winnerIds: winnerIds,
          winnerScore: winner.totalAttempts,
          lastStanding: true,
        });
        room.gameStatus = "finished";
        scheduleRoomTimeout(room, () => {
          room.gameStatus = "waiting";
          emitBackToSelect(roomId);
        }, 6500);
      }, 2200);
    } else {
      scheduleRoomTimeout(room, () => {
        io.to(roomId).emit("gameOver", serverT("all_eliminated"));
        room.gameStatus = "finished";
        scheduleRoomTimeout(room, () => {
          room.gameStatus = "waiting";
          emitBackToSelect(roomId);
        }, 5000);
      }, 2200);
    }
    return;
  }

  scheduleRoomTimeout(room, () => {
    room.moves[currentPair.id] = {};
    if (isMatch) {
      io.to(roomId).emit("spectatorUpdate", result);
      emitToPlayer(currentPair.p1.id, "levelFinished", { success: true });
      emitToPlayer(currentPair.p2.id, "levelFinished", { success: true });
      nextTurn(roomId);
    } else {
      // KRİTİK FIX: Eşleşme olmadığında kilidi aç ve yeni deneme sayacını başlat!
      room.scoreLocked = false;
      const overlayBufferMs = 2400;
      const nextDelayMs = overlayBufferMs + (room.roundTime + 3) * 1000;
      scheduleTelepatiAttemptTimer(roomId, nextDelayMs);
      io.to(roomId).emit("spectatorUpdate", {
        ...result,
        nextAttemptEndsAt: Date.now() + overlayBufferMs + room.roundTime * 1000,
      });
    }
  }, 350);
}

function nextTurn(roomId) {
  const room = rooms[roomId];
  if (!room || !room.pairs || room.pairs.length === 0) return;

  const totalRoundsSnapshot = room.roundCount;
  const maxIterations = room.pairs.length * (totalRoundsSnapshot + 2);

  for (let i = 0; i < maxIterations; i++) {
    room.currentPairIndex++;

    if (room.currentPairIndex >= room.pairs.length) {
      room.currentPairIndex = 0;
      room.currentRound++;

      if (room.currentRound > totalRoundsSnapshot) {
        const aliveOrAll = room.pairs.filter((p) => !p.isEliminated);
        const pool = aliveOrAll.length > 0 ? aliveOrAll : room.pairs;
        const sorted = [...pool].sort(
          (a, b) => a.totalAttempts - b.totalAttempts
        );
        const winner = sorted[0];
        if (!winner) return;
        const winnerIds = [winner.p1.id, winner.p2.id];
        io.to(roomId).emit("telepatiGameOver", {
          winnerTeam: winner.teamName,
          winnerP1: winner.p1.username,
          winnerP2: winner.p2.username,
          winnerIds: winnerIds,
          winnerScore: winner.totalAttempts,
        });
        room.gameStatus = "finished";
        scheduleRoomTimeout(room, () => {
          room.gameStatus = "waiting";
          emitBackToSelect(roomId);
        }, 6500);
        return;
      }

      io.to(roomId).emit("roundChanged", room.currentRound);
    }

    const nextP = room.pairs[room.currentPairIndex];
    if (!nextP || nextP.isEliminated) {
      const alive = room.pairs.filter((p) => !p.isEliminated);
      if (alive.length === 0) {
        io.to(roomId).emit("gameOver", serverT("all_eliminated"));
        room.gameStatus = "finished";
        scheduleRoomTimeout(room, () => {
          room.gameStatus = "waiting";
          emitBackToSelect(roomId);
        }, 5000);
        return;
      }
      if (alive.length === 1 && room.pairs.length > 1) {
        const winner = alive[0];
        const winnerIds = [winner.p1.id, winner.p2.id];
        io.to(roomId).emit("telepatiGameOver", {
          winnerTeam: winner.teamName,
          winnerP1: winner.p1.username,
          winnerP2: winner.p2.username,
          winnerIds: winnerIds,
          winnerScore: winner.totalAttempts,
          lastStanding: true,
        });
        room.gameStatus = "finished";
        scheduleRoomTimeout(room, () => {
          room.gameStatus = "waiting";
          emitBackToSelect(roomId);
        }, 6500);
        return;
      }
      continue;
    }

    scheduleRoomTimeout(room, () => startTurn(roomId), 1500);
    return;
  }
}

function startTurn(roomId) {
  const room = rooms[roomId];
  if (!room || !room.pairs || room.pairs.length === 0) return;
  const p = room.pairs[room.currentPairIndex];
  if (!p) return;

  room.scoreLocked = false;
  room.telepatiLogs = [];
  p.currentTurnAttempts = 0;
  room.moves[p.id] = {};

  const endsAt = Date.now() + room.roundTime * 1000;
  scheduleTelepatiAttemptTimer(roomId, (room.roundTime + 3) * 1000);
  room.phaseEndsAt = endsAt;

  io.to(roomId).emit("turnStarted", {
    p1: p.p1,
    p2: p.p2,
    currentRound: room.currentRound,
    totalRounds: room.roundCount,
    totalMistakes: p.totalAttempts || 0,
    phaseEndsAt: endsAt,
    serverNow: Date.now(),
  });
}

function updateLeaderboard(roomId) {
  const room = rooms[roomId];
  if (!room || !room.pairs || room.pairs.length === 0) return;
  io.to(roomId).emit("updateScoreboard", computeScoreboardSnapshot(room));
}

// ============ İSİM ŞEHİR FONKSİYONLARI ============

function findNextAlivePairIndex(room, startIndex) {
  if (!room || !room.pairs) return -1;
  for (let i = startIndex; i < room.pairs.length; i++) {
    if (!room.pairs[i].isEliminated) return i;
  }
  return -1;
}

function startIsimSehirRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  const firstAliveIdx = findNextAlivePairIndex(room, 0);
  if (firstAliveIdx === -1) return;

  const available = TURKISH_LETTERS.filter(
    (l) => !room.usedLetters.includes(l)
  );
  if (available.length === 0) {
    room.usedLetters = [];
    available.push(...TURKISH_LETTERS);
  }
  const letter = available[Math.floor(Math.random() * available.length)];
  room.usedLetters.push(letter);
  room.currentLetter = letter;
  room.categoryIndex = 0;
  room.currentPairIndex = firstAliveIdx;
  room.isimSehirLocked = false;
  room.isimSehirLogs = [];

  const pair = room.pairs[room.currentPairIndex];
  CATEGORIES.forEach((cat) => {
    room.moves[pair.id + "_" + cat] = {};
  });

  io.to(roomId).emit("letterSelected", {
    letter: letter,
    currentRound: room.currentRound,
    totalRounds: room.roundCount,
    serverNow: Date.now(),
  });

  scheduleRoomTimeout(room, () => {
    const activePair = room.pairs[room.currentPairIndex];
    if (!activePair) return;
    const endsAt = Date.now() + room.roundTime * 1000;
    room.phaseEndsAt = endsAt;

    io.to(roomId).emit("allCategoriesStart", {
      letter: letter,
      categories: CATEGORIES,
      p1: activePair.p1,
      p2: activePair.p2,
      currentRound: room.currentRound,
      totalRounds: room.roundCount,
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    });

    if (room.isimSehirTimer) clearTimeout(room.isimSehirTimer);
    room.isimSehirTimer = scheduleRoomTimeout(
      room,
      () => autoSubmitIsimSehir(roomId),
      (room.roundTime + 3) * 1000
    );
  }, 3500);
}

function resolveIsimSehirPairRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room.isimSehirLocked) return;
  const currentPair = room.pairs[room.currentPairIndex];
  if (!currentPair) return;

  room.isimSehirLocked = true;
  room.phaseEndsAt = null;
  if (room.isimSehirTimer) {
    clearTimeout(room.isimSehirTimer);
    room.isimSehirTimer = null;
  }

  const allResults = [];
  let matchCount = 0;

  CATEGORIES.forEach((cat) => {
    const moveKey = currentPair.id + "_" + cat;
    const m = room.moves[moveKey] || {};
    const p1w = m[currentPair.p1.id] ?? "⏰";
    const p2w = m[currentPair.p2.id] ?? "⏰";
    const isMatch = p1w === p2w && p1w !== "⏰";

    if (isMatch) {
      room.isimSehirScores[currentPair.id] =
        (room.isimSehirScores[currentPair.id] || 0) + 1;
      matchCount++;
    }

    const bothFailed = p1w === "⏰" && p2w === "⏰";
    const example =
      bothFailed && EXAMPLES[room.currentLetter]
        ? EXAMPLES[room.currentLetter][cat]
        : null;

    allResults.push({
      pairId: currentPair.id,
      p1Word: p1w,
      p2Word: p2w,
      match: isMatch,
      category: cat,
      example: example,
    });
  });

  room.isimSehirLogs = allResults;
  updateIsimSehirLeaderboard(roomId);

  if (matchCount > 0) {
    emitToPlayer(currentPair.p1.id, "levelFinished", { success: true });
    emitToPlayer(currentPair.p2.id, "levelFinished", { success: true });
  }

  room.categoryIndex = CATEGORIES.length - 1;
  scheduleRoomTimeout(room, () => {
    io.to(roomId).emit("isimSehirAllResults", {
      results: allResults,
      p1: currentPair.p1,
      p2: currentPair.p2,
    });
    const animDelay = allResults.length * 2600 + 500;
    scheduleRoomTimeout(room, () => nextIsimSehirStep(roomId), animDelay);
  }, 400);
}

function autoSubmitIsimSehir(roomId) {
  const room = rooms[roomId];
  if (
    !room ||
    room.gameStatus !== "playing" ||
    room.gameType !== "isimSehir" ||
    room.isimSehirLocked
  ) {
    return;
  }
  const currentPair = room.pairs[room.currentPairIndex];
  if (!currentPair) return;

  CATEGORIES.forEach((cat) => {
    const moveKey = currentPair.id + "_" + cat;
    if (!room.moves[moveKey]) room.moves[moveKey] = {};
    if (room.moves[moveKey][currentPair.p1.id] === undefined) {
      room.moves[moveKey][currentPair.p1.id] = "⏰";
    }
    if (room.moves[moveKey][currentPair.p2.id] === undefined) {
      room.moves[moveKey][currentPair.p2.id] = "⏰";
    }
  });

  resolveIsimSehirPairRound(roomId);
}

function nextIsimSehirStep(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  room.categoryIndex = 0;
  const nextIdx = findNextAlivePairIndex(room, room.currentPairIndex + 1);

  if (nextIdx !== -1) {
    room.currentPairIndex = nextIdx;
    room.isimSehirLocked = false;
    room.isimSehirLogs = [];
    const pair = room.pairs[room.currentPairIndex];
    CATEGORIES.forEach((cat) => {
      room.moves[pair.id + "_" + cat] = {};
    });

    const endsAt = Date.now() + room.roundTime * 1000;
    room.phaseEndsAt = endsAt;

    io.to(roomId).emit("allCategoriesStart", {
      letter: room.currentLetter,
      categories: CATEGORIES,
      p1: pair.p1,
      p2: pair.p2,
      currentRound: room.currentRound,
      totalRounds: room.roundCount,
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    });

    if (room.isimSehirTimer) clearTimeout(room.isimSehirTimer);
    room.isimSehirTimer = scheduleRoomTimeout(
      room,
      () => autoSubmitIsimSehir(roomId),
      (room.roundTime + 3) * 1000
    );
    return;
  }

  room.currentPairIndex = 0;
  room.currentRound++;

  if (room.currentRound > room.roundCount) {
    const sorted = [...room.pairs].sort(
      (a, b) =>
        (room.isimSehirScores[b.id] || 0) - (room.isimSehirScores[a.id] || 0)
    );
    const winner = sorted[0];
    if (winner) {
      const winScore = room.isimSehirScores[winner.id] || 0;
      io.to(roomId).emit(
        "isimSehirGameOver",
        `${winner.teamName} kazandı! (${winScore} puan) 🏆`
      );
    }
    room.gameStatus = "finished";
    scheduleRoomTimeout(room, () => {
      room.gameStatus = "waiting";
      emitBackToSelect(roomId);
    }, 5000);
    return;
  }

  io.to(roomId).emit("roundChanged", room.currentRound);
  scheduleRoomTimeout(room, () => startIsimSehirRound(roomId), 2000);
}

function updateIsimSehirLeaderboard(roomId) {
  const room = rooms[roomId];
  if (!room || !room.pairs || room.pairs.length === 0) return;
  io.to(roomId).emit("updateScoreboard", computeScoreboardSnapshot(room));
}

// ============ PICTIONARY FONKSİYONLARI ============

function schedulePictionaryHints(room) {
  if (!room || !room._currentPictionaryWord) return;
  if (Array.isArray(room.pictionaryHintTimers)) {
    room.pictionaryHintTimers.forEach((t) => clearTimeout(t));
  }
  room.pictionaryHintTimers = [];
  room.pictionaryRevealedIndices = [];

  const word = room._currentPictionaryWord;
  const letterIndices = [];
  for (let i = 0; i < word.length; i++) {
    if (word[i] !== " ") letterIndices.push(i);
  }
  if (letterIndices.length < 3) return;

  const emitHintToGuessers = () => {
    if (room.gameStatus !== "playing" || room._pictionaryRoundEnding) return;
    const unrevealed = letterIndices.filter(
      (idx) => !room.pictionaryRevealedIndices.includes(idx)
    );
    if (unrevealed.length <= 2) return;
    const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
    room.pictionaryRevealedIndices.push(pick);
    const hintText = buildMaskedWordHint(word, room.pictionaryRevealedIndices);

    const allInRoom = io.sockets.adapter.rooms.get(room.id);
    if (!allInRoom) return;
    for (const sid of allInRoom) {
      const sock = io.sockets.sockets.get(sid);
      if (sock && !isCurrentPictionaryDrawer(room, sock.userId)) {
        io.to(sid).emit("pictionaryHint", { hint: hintText, mask: hintText });
      }
    }
  };

  room.pictionaryHintTimers.push(
    scheduleRoomTimeout(room, emitHintToGuessers, 22000),
    scheduleRoomTimeout(room, emitHintToGuessers, 34000)
  );
}

function startPictionaryRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  room._pictionaryRoundEnding = false;
  room.pictionaryStrokes = [];
  room.pictionaryLogs = [];
  room.pictionaryGuessOrder = [];
  room.pictionaryRevealedIndices = [];

  let available = PICTIONARY_WORDS.filter(
    (w) => !room.pictionaryUsedWords.includes(w)
  );
  if (available.length === 0) {
    room.pictionaryUsedWords = [];
    available = [...PICTIONARY_WORDS];
  }
  const word = available[Math.floor(Math.random() * available.length)];
  room.pictionaryUsedWords.push(word);
  room._currentPictionaryWord = word;

  const roundDurationSec = 45;
  const endsAt = Date.now() + roundDurationSec * 1000;
  room.phaseEndsAt = endsAt;
  const maskedBlank = buildMaskedWordHint(word, []);

  if (room.gameMode === "tek") {
    if (!room.soloPlayers || room.soloPlayers.length < 2) {
      abortActiveGameToLobby(room, "not_enough_players_continue");
      return;
    }
    const drawerIndex = room.currentDrawerIndex % room.soloPlayers.length;
    const drawer = room.soloPlayers[drawerIndex];

    const baseData = {
      round: room.currentRound,
      totalRounds: room.roundCount,
      drawerId: drawer.id,
      drawerName: drawer.username,
      gameMode: "tek",
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    };

    emitToPlayer(drawer.id, "pictionaryRound", { ...baseData, word: word });

    room.soloPlayers.forEach((p) => {
      if (p.id !== drawer.id) {
        emitToPlayer(p.id, "pictionaryRound", {
          ...baseData,
          guesserId: p.id,
          guesserName: p.username,
          wordHint: maskedBlank,
          hintMask: maskedBlank,
        });
      }
    });

    room.spectators.forEach((s) => {
      emitToPlayer(s.id, "pictionaryRound", {
        ...baseData,
        wordHint: maskedBlank,
        hintMask: maskedBlank,
      });
    });
  } else {
    const activePairs = (room.pairs || []).filter((p) => !p.isEliminated);
    if (activePairs.length === 0) {
      abortActiveGameToLobby(room, "not_enough_players_continue");
      return;
    }
    const drawerIsP1 = room.pictionaryDrawerToggle % 2 === 0;

    activePairs.forEach((pair) => {
      const drawer = drawerIsP1 ? pair.p1 : pair.p2;
      const guesser = drawerIsP1 ? pair.p2 : pair.p1;

      const baseData = {
        round: room.currentRound,
        totalRounds: room.roundCount,
        drawerId: drawer.id,
        guesserId: guesser.id,
        drawerName: drawer.username,
        guesserName: guesser.username,
        phaseEndsAt: endsAt,
        serverNow: Date.now(),
      };

      emitToPlayer(drawer.id, "pictionaryRound", { ...baseData, word: word });
      emitToPlayer(guesser.id, "pictionaryRound", {
        ...baseData,
        wordHint: maskedBlank,
        hintMask: maskedBlank,
      });
    });

    const firstPair = activePairs[0];
    const drawer0 = drawerIsP1 ? firstPair.p1 : firstPair.p2;
    const guesser0 = drawerIsP1 ? firstPair.p2 : firstPair.p1;
    room.spectators.forEach((s) => {
      emitToPlayer(s.id, "pictionaryRound", {
        round: room.currentRound,
        totalRounds: room.roundCount,
        drawerId: drawer0.id,
        guesserId: guesser0.id,
        drawerName: drawer0.username,
        guesserName: guesser0.username,
        wordHint: maskedBlank,
        hintMask: maskedBlank,
        phaseEndsAt: endsAt,
        serverNow: Date.now(),
      });
    });
  }

  schedulePictionaryHints(room);

  if (room.pictionaryTimer) clearTimeout(room.pictionaryTimer);
  room.pictionaryTimer = scheduleRoomTimeout(
    room,
    () => endPictionaryRound(roomId),
    roundDurationSec * 1000
  );
}

function endPictionaryRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room._pictionaryRoundEnding) {
    return;
  }

  room._pictionaryRoundEnding = true;
  room.phaseEndsAt = null;

  if (room.pictionaryTimer) {
    clearTimeout(room.pictionaryTimer);
    room.pictionaryTimer = null;
  }
  if (Array.isArray(room.pictionaryHintTimers)) {
    room.pictionaryHintTimers.forEach((t) => clearTimeout(t));
    room.pictionaryHintTimers = [];
  }

  io.to(roomId).emit("pictionaryRoundEnd", {
    word: room._currentPictionaryWord,
  });

  updatePictionaryLeaderboard(roomId);

  if (room.gameMode === "tek") {
    if (!room.soloPlayers || room.soloPlayers.length < 2) {
      abortActiveGameToLobby(room, "not_enough_players_continue");
      return;
    }
    room.currentDrawerIndex++;
    if (room.currentDrawerIndex % room.soloPlayers.length === 0) {
      room.currentRound++;
    }
  } else {
    room.pictionaryDrawerToggle++;
    if (room.pictionaryDrawerToggle % 2 === 0) {
      room.currentRound++;
    }
  }

  if (room.currentRound > room.roundCount) {
    scheduleRoomTimeout(room, () => {
      if (room.gameMode === "tek") {
        const sorted = [...(room.soloPlayers || [])].sort(
          (a, b) =>
            (room.pictionaryScores[b.id] || 0) -
            (room.pictionaryScores[a.id] || 0)
        );
        const winner = sorted[0];
        if (winner) {
          const winScore = room.pictionaryScores[winner.id] || 0;
          io.to(roomId).emit(
            "pictionaryGameOver",
            `${winner.username} kazandı! (${winScore} puan) 🏆`
          );
        }
      } else {
        const sorted = [...(room.pairs || [])].sort(
          (a, b) =>
            (room.pictionaryScores[b.id] || 0) -
            (room.pictionaryScores[a.id] || 0)
        );
        const winner = sorted[0];
        if (winner) {
          const winScore = room.pictionaryScores[winner.id] || 0;
          io.to(roomId).emit(
            "pictionaryGameOver",
            `${winner.teamName} kazandı! (${winScore} puan) 🏆`
          );
        }
      }
      room.gameStatus = "finished";
      scheduleRoomTimeout(room, () => {
        room.gameStatus = "waiting";
        emitBackToSelect(roomId);
      }, 5000);
    }, 2500);
    return;
  }

  const roundChanged =
    room.gameMode === "tek"
      ? room.soloPlayers.length > 0 &&
        room.currentDrawerIndex % room.soloPlayers.length === 0
      : room.pictionaryDrawerToggle % 2 === 0;
  if (roundChanged) {
    io.to(roomId).emit("roundChanged", room.currentRound);
  }
  scheduleRoomTimeout(room, () => startPictionaryRound(roomId), 3000);
}

function updatePictionaryLeaderboard(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  io.to(roomId).emit("updateScoreboard", computeScoreboardSnapshot(room));
}

// ============ TABU FONKSİYONLARI ============

function startTabuTurn(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  room._tabuCardLocked = false;
  room.tabuStreak = 0;
  room.tabuLogs = [];

  if (room.gameMode === "team") {
    const teams = room.teamGroups || [];
    const team = teams[room.currentTeamGroupIndex];
    if (!team || team.players.length < 2) {
      abortActiveGameToLobby(room, "not_enough_players_continue");
      return;
    }

    // Kopuk olmayan anlatıcıyı tercih et
    let describer = team.players[team.describerIndex % team.players.length];
    if (describer && describer.disconnected) {
      const onlineIdx = team.players.findIndex((p) => !p.disconnected);
      if (onlineIdx !== -1) {
        team.describerIndex = onlineIdx;
        describer = team.players[onlineIdx];
      }
    }
    const guessers = team.players.filter((p) => p.id !== describer.id);

    room.tabuDescriberId = describer.id;
    room.tabuGuesserIds = guessers.map((p) => p.id);
    room.tabuGuesserId = null;
    room.tabuPassesLeft = 3;
    room.tabuCurrentTeamId = team.id;
    const endsAt = Date.now() + room.roundTime * 1000;
    room.phaseEndsAt = endsAt;

    io.to(roomId).emit("tabuTurn", {
      gameMode: "team",
      teamId: team.id,
      teamName: team.name,
      teamColor: team.color,
      describer: describer,
      guesserIds: room.tabuGuesserIds,
      guesserNames: guessers.map((p) => p.username),
      currentRound: room.currentRound,
      totalRounds: room.roundCount,
      roundTime: room.roundTime,
      passesLeft: room.tabuPassesLeft,
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    });

    pickAndSendTabuWord(roomId);

    if (room.tabuTimer) clearTimeout(room.tabuTimer);
    room.tabuTimer = scheduleRoomTimeout(
      room,
      () => endTabuTurn(roomId),
      room.roundTime * 1000
    );
    return;
  }

  const aliveIdx = findNextAlivePairIndex(room, room.currentPairIndex);
  if (aliveIdx === -1) {
    abortActiveGameToLobby(room, "not_enough_players_continue");
    return;
  }
  room.currentPairIndex = aliveIdx;
  const pair = room.pairs[room.currentPairIndex];

  const describerIsP1 = room.tabuDescriberToggle % 2 === 0;
  const describer = describerIsP1 ? pair.p1 : pair.p2;
  const guesser = describerIsP1 ? pair.p2 : pair.p1;

  room.tabuDescriberId = describer.id;
  room.tabuGuesserId = guesser.id;
  room.tabuGuesserIds = [];
  room.tabuPassesLeft = 3;

  // Pass & Play'de cihaz değişimi için ekstra 3sn tampon tanı
  const effectiveTime = room.roundTime;
  const endsAt = Date.now() + effectiveTime * 1000;
  room.phaseEndsAt = endsAt;

  io.to(roomId).emit("tabuTurn", {
    pairId: pair.id,
    teamName: pair.teamName,
    describer: describer,
    guesser: guesser,
    passPlay: !!room.passPlay,
    currentRound: room.currentRound,
    totalRounds: room.roundCount,
    roundTime: effectiveTime,
    passesLeft: room.tabuPassesLeft,
    phaseEndsAt: endsAt,
    serverNow: Date.now(),
  });

  pickAndSendTabuWord(roomId);

  if (room.tabuTimer) clearTimeout(room.tabuTimer);
  room.tabuTimer = scheduleRoomTimeout(
    room,
    () => endTabuTurn(roomId),
    (effectiveTime + (room.passPlay ? 8 : 0)) * 1000
  );
}

function pickAndSendTabuWord(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  let available = TABU_WORDS.filter(
    (w) => !room.tabuUsedWords.includes(w.word)
  );
  if (available.length === 0) {
    room.tabuUsedWords = [];
    available = [...TABU_WORDS];
  }
  const wordObj = available[Math.floor(Math.random() * available.length)];
  room.tabuUsedWords.push(wordObj.word);
  room.tabuCurrentWord = wordObj;

  if (room.passPlay) {
    // Pass & Play'de tek cihaz var ve telefonu anlatıcı tutuyor — kartı her zaman göster!
    io.to(roomId).emit("tabuNewWord", {
      word: wordObj.word,
      forbidden: wordObj.forbidden,
    });
    io.to(roomId).emit("tabuNewRound");
    return;
  }

  const hiddenIds =
    room.gameMode === "team"
      ? room.tabuGuesserIds || []
      : room.tabuGuesserId
        ? [room.tabuGuesserId]
        : [];
  const hiddenSocketIds = new Set(
    hiddenIds.map((id) => playerSockets[id]).filter(Boolean)
  );

  const allInRoom = io.sockets.adapter.rooms.get(roomId);
  if (allInRoom) {
    for (const sid of allInRoom) {
      if (!hiddenSocketIds.has(sid)) {
        io.to(sid).emit("tabuNewWord", {
          word: wordObj.word,
          forbidden: wordObj.forbidden,
        });
      }
    }
  }

  io.to(roomId).emit("tabuNewRound");
}

function nextTabuWord(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;
  pickAndSendTabuWord(roomId);
}

function endTabuTurn(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  room.phaseEndsAt = null;
  room._tabuCardLocked = false;
  if (room.tabuTimer) {
    clearTimeout(room.tabuTimer);
    room.tabuTimer = null;
  }

  if (room.gameMode === "team") {
    const teams = room.teamGroups || [];
    const team = teams[room.currentTeamGroupIndex];
    if (team) {
      io.to(roomId).emit("tabuTurnEnd", {
        teamName: team.name,
        score: team.score || 0,
      });
      team.describerIndex =
        (team.describerIndex + 1) % Math.max(1, team.players.length);
    }

    room.currentTeamGroupIndex =
      (room.currentTeamGroupIndex + 1) % Math.max(1, teams.length);

    if (room.currentTeamGroupIndex === 0) {
      room.currentRound++;
      if (room.currentRound > room.roundCount) {
        scheduleRoomTimeout(room, () => {
          const sorted = [...teams].sort(
            (a, b) => (b.score || 0) - (a.score || 0)
          );
          const winner = sorted[0];
          if (!winner) return;
          let msg;
          if (
            sorted.length >= 2 &&
            (sorted[0].score || 0) === (sorted[1].score || 0)
          ) {
            msg = `Berabere! (${winner.score || 0} puan) 🤝`;
          } else {
            msg = `${winner.name} kazandı! (${winner.score || 0} puan) 🏆`;
          }
          io.to(roomId).emit("tabuGameOver", msg);
          room.gameStatus = "finished";
          scheduleRoomTimeout(room, () => {
            room.gameStatus = "waiting";
            emitBackToSelect(roomId);
          }, 5000);
        }, 2500);
        return;
      }
      io.to(roomId).emit("roundChanged", room.currentRound);
    }

    scheduleRoomTimeout(room, () => startTabuTurn(roomId), 3000);
    return;
  }

  if (!room.pairs || room.pairs.length === 0) return;

  const pair = room.pairs[room.currentPairIndex];
  if (pair) {
    io.to(roomId).emit("tabuTurnEnd", {
      teamName: pair.teamName,
      score: room.tabuScores[pair.id] || 0,
    });
  }

  // Duo modunda her turda P1 ve P2 sırayla anlatır; Çift modunda tüm çiftler oynadıktan sonra roller değişir
  const nextAliveIdx = findNextAlivePairIndex(room, room.currentPairIndex + 1);
  if (nextAliveIdx !== -1) {
    room.currentPairIndex = nextAliveIdx;
    scheduleRoomTimeout(room, () => startTabuTurn(roomId), 3000);
    return;
  }

  room.currentPairIndex = 0;
  room.tabuDescriberToggle++;

  // Duo modunda iki kişi de anlatınca 1 tam tur tamamlanmış olsun, Çift modunda her geçişte veya rol değişiminde
  const shouldAdvanceRound =
    room.pairs.length === 1 ? room.tabuDescriberToggle % 2 === 0 : true;
  if (shouldAdvanceRound) {
    room.currentRound++;
  }

  if (room.currentRound > room.roundCount) {
    scheduleRoomTimeout(room, () => {
      const sorted = [...room.pairs].sort(
        (a, b) => (room.tabuScores[b.id] || 0) - (room.tabuScores[a.id] || 0)
      );
      const winner = sorted[0];
      if (winner) {
        const winScore = room.tabuScores[winner.id] || 0;
        io.to(roomId).emit(
          "tabuGameOver",
          `${winner.teamName} kazandı! (${winScore} puan) 🏆`
        );
      }
      room.gameStatus = "finished";
      scheduleRoomTimeout(room, () => {
        room.gameStatus = "waiting";
        emitBackToSelect(roomId);
      }, 5000);
    }, 2500);
    return;
  }

  if (shouldAdvanceRound) {
    io.to(roomId).emit("roundChanged", room.currentRound);
  }
  scheduleRoomTimeout(room, () => startTabuTurn(roomId), 3000);
}

function updateTabuLeaderboard(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  io.to(roomId).emit("updateScoreboard", computeScoreboardSnapshot(room));
}

// ============ IMPOSTER FONKSİYONLARI ============

function startImposterRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;
  if (!room.players || room.players.length < 3) {
    abortActiveGameToLobby(room, "not_enough_players_continue");
    return;
  }

  let available = IMPOSTER_WORDS.filter(
    (w) => !room.imposterUsedWords.includes(w.word)
  );
  if (available.length === 0) {
    room.imposterUsedWords = [];
    available = [...IMPOSTER_WORDS];
  }
  const wordObj = available[Math.floor(Math.random() * available.length)];
  room.imposterUsedWords.push(wordObj.word);
  room.imposterCurrentWord = wordObj;
  room.imposterSubmissions1 = {};
  room.imposterSubmissions2 = {};
  room.imposterVotes = {};
  room.imposterPhase = "write1";
  room._imposterPhaseLock = false;

  const onlinePlayers = room.players.filter((p) => !p.disconnected);
  const candidatePool = onlinePlayers.length > 0 ? onlinePlayers : room.players;
  const imposterIdx = Math.floor(Math.random() * candidatePool.length);
  room.imposterId = candidatePool[imposterIdx].id;

  const endsAt = Date.now() + room.roundTime * 1000;
  room.phaseEndsAt = endsAt;

  room.players.forEach((p) => {
    const isImp = p.id === room.imposterId;
    emitToPlayer(p.id, "imposterRound", {
      currentRound: room.currentRound,
      totalRounds: room.roundCount,
      roundTime: room.roundTime,
      isImposter: isImp,
      word: isImp ? null : wordObj.word,
      hint: isImp ? wordObj.hint : null,
      phase: "write1",
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    });
  });

  (room.spectators || []).forEach((s) => {
    emitToPlayer(s.id, "imposterRound", {
      currentRound: room.currentRound,
      totalRounds: room.roundCount,
      roundTime: room.roundTime,
      isImposter: false,
      word: wordObj.word,
      hint: null,
      phase: "write1",
      isSpectator: true,
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    });
  });

  if (room.imposterTimer) clearTimeout(room.imposterTimer);
  room.imposterTimer = scheduleRoomTimeout(
    room,
    () => endImposterPhase(roomId),
    room.roundTime * 1000
  );
}

function endImposterPhase(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room._imposterPhaseLock) return;

  room._imposterPhaseLock = true;
  room.phaseEndsAt = null;
  if (room.imposterTimer) {
    clearTimeout(room.imposterTimer);
    room.imposterTimer = null;
  }

  if (room.imposterPhase === "write1") {
    room.players.forEach((p) => {
      if (!room.imposterSubmissions1[p.id]) {
        room.imposterSubmissions1[p.id] = "⏰";
      }
    });

    const results1 = room.players.map((p) => ({
      username: p.username,
      playerId: p.id,
      word: room.imposterSubmissions1[p.id],
    }));

    io.to(roomId).emit("imposterPhaseResults", {
      phase: "write1",
      results: results1,
    });

    scheduleRoomTimeout(room, () => {
      room.imposterPhase = "write2";
      room._imposterPhaseLock = false;
      const endsAt = Date.now() + room.roundTime * 1000;
      room.phaseEndsAt = endsAt;

      io.to(roomId).emit("imposterPhase2Start", {
        roundTime: room.roundTime,
        phaseEndsAt: endsAt,
        serverNow: Date.now(),
      });

      if (room.imposterTimer) clearTimeout(room.imposterTimer);
      room.imposterTimer = scheduleRoomTimeout(
        room,
        () => endImposterPhase(roomId),
        room.roundTime * 1000
      );
    }, 3000);
  } else if (room.imposterPhase === "write2") {
    room.players.forEach((p) => {
      if (!room.imposterSubmissions2[p.id]) {
        room.imposterSubmissions2[p.id] = "⏰";
      }
    });

    const results1 = room.players.map((p) => ({
      username: p.username,
      playerId: p.id,
      word: room.imposterSubmissions1[p.id],
    }));
    const results2 = room.players.map((p) => ({
      username: p.username,
      playerId: p.id,
      word: room.imposterSubmissions2[p.id],
    }));

    io.to(roomId).emit("imposterPhaseResults", {
      phase: "write2",
      results1: results1,
      results2: results2,
    });

    scheduleRoomTimeout(room, () => {
      room.imposterPhase = "vote";
      room._imposterPhaseLock = false;
      const voteSeconds = 30;
      const endsAt = Date.now() + voteSeconds * 1000;
      room.phaseEndsAt = endsAt;

      const playerList = room.players.map((p) => ({
        playerId: p.id,
        username: p.username,
      }));
      io.to(roomId).emit("imposterVoteStart", {
        players: playerList,
        roundTime: voteSeconds,
        phaseEndsAt: endsAt,
        serverNow: Date.now(),
      });

      if (room.imposterTimer) clearTimeout(room.imposterTimer);
      room.imposterTimer = scheduleRoomTimeout(
        room,
        () => {
          if (room.imposterPhase !== "vote") return;
          endImposterVoting(roomId);
        },
        voteSeconds * 1000
      );
    }, 3000);
  } else {
    room._imposterPhaseLock = false;
  }
}

function endImposterVoting(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;
  if (room.imposterPhase === "result") return;

  room.imposterPhase = "result";
  room._imposterPhaseLock = true;
  room.phaseEndsAt = null;

  if (room.imposterTimer) {
    clearTimeout(room.imposterTimer);
    room.imposterTimer = null;
  }

  const voteCounts = {};
  (room.players || []).forEach((p) => (voteCounts[p.id] = 0));
  Object.values(room.imposterVotes || {}).forEach((votedId) => {
    if (voteCounts[votedId] !== undefined) {
      voteCounts[votedId] = (voteCounts[votedId] || 0) + 1;
    }
  });

  let maxVotes = 0;
  let maxVotedId = null;
  let tiedPlayers = [];
  for (const [pid, count] of Object.entries(voteCounts)) {
    if (count > maxVotes) {
      maxVotes = count;
      maxVotedId = pid;
      tiedPlayers = [pid];
    } else if (count === maxVotes && maxVotes > 0) {
      tiedPlayers.push(pid);
    }
  }
  if (tiedPlayers.length > 1) {
    maxVotedId = null;
  }

  const imposterCaught = maxVotedId !== null && maxVotedId === room.imposterId;
  const imposterPlayer = (room.players || []).find(
    (p) => p.id === room.imposterId
  );
  const votedPlayer = maxVotedId
    ? (room.players || []).find((p) => p.id === maxVotedId)
    : null;

  if (!room.imposterScores) room.imposterScores = {};
  if (imposterCaught) {
    Object.entries(room.imposterVotes || {}).forEach(([voterId, votedId]) => {
      if (votedId === room.imposterId) {
        room.imposterScores[voterId] = (room.imposterScores[voterId] || 0) + 1;
      }
    });
  } else if (room.imposterId) {
    room.imposterScores[room.imposterId] =
      (room.imposterScores[room.imposterId] || 0) + 2;
  }

  const voteDetails = (room.players || []).map((p) => {
    const votedFor = (room.imposterVotes || {})[p.id];
    const votedForPlayer = (room.players || []).find((v) => v.id === votedFor);
    return {
      username: p.username,
      playerId: p.id,
      votedFor: votedForPlayer ? votedForPlayer.username : "-",
      votedForId: votedFor,
      isImposter: p.id === room.imposterId,
      votes: voteCounts[p.id] || 0,
    };
  });

  io.to(roomId).emit("imposterVoteResult", {
    imposterCaught: imposterCaught,
    imposterId: room.imposterId,
    imposterName: imposterPlayer ? imposterPlayer.username : "?",
    votedPlayerId: maxVotedId,
    votedPlayerName: votedPlayer
      ? votedPlayer.username
      : tiedPlayers.length > 1
        ? "Berabere!"
        : "?",
    maxVotes: maxVotes,
    tied: tiedPlayers.length > 1,
    secretWord: room.imposterCurrentWord ? room.imposterCurrentWord.word : "?",
    voteDetails: voteDetails,
    scores: (room.players || []).map((p) => ({
      username: p.username,
      score: room.imposterScores[p.id] || 0,
    })),
  });

  room.currentRound++;
  if (room.currentRound > room.roundCount) {
    scheduleRoomTimeout(room, () => {
      const scoreList = (room.players || [])
        .map((p) => ({
          playerId: p.id,
          username: p.username,
          score: room.imposterScores[p.id] || 0,
        }))
        .sort((a, b) => b.score - a.score);
      const winner = scoreList[0];
      io.to(roomId).emit("imposterGameOver", {
        message: winner
          ? `${winner.username} kazandı! (${winner.score} puan) 🏆`
          : "Oyun bitti!",
        scores: scoreList,
      });
      room.gameStatus = "finished";
      scheduleRoomTimeout(room, () => {
        room.gameStatus = "waiting";
        emitBackToSelect(roomId);
      }, 5000);
    }, 7000);
    return;
  }

  scheduleRoomTimeout(room, () => {
    io.to(roomId).emit("roundChanged", room.currentRound);
    scheduleRoomTimeout(room, () => startImposterRound(roomId), 2000);
  }, 7000);
}

// ============ SAYI TAHMİN FONKSİYONLARI ============

function recordSayiTahminPlayerGuess(room, currentPair, who, pid, str) {
  const pairKey = currentPair.id;
  const dc = room.sayiTahminDigitCount || 4;
  const isP1 = who === "p1";

  const targetSecret = isP1
    ? room.sayiTahminSecrets[pairKey][currentPair.p2.id]
    : room.sayiTahminSecrets[pairKey][currentPair.p1.id];

  const safeTarget = targetSecret || randomDigits(dc);
  const targetDigits = safeTarget.split("");
  const guessDigits = str.split("");
  const digitResults = [];
  let greens = 0;

  for (let i = 0; i < dc; i++) {
    const isGreen = guessDigits[i] === targetDigits[i];
    digitResults.push(isGreen);
    if (isGreen) greens++;
  }

  const guesserName = isP1
    ? currentPair.p1.username
    : currentPair.p2.username;
  if (!room.sayiTahminGuesses[pairKey]) {
    room.sayiTahminGuesses[pairKey] = { p1: [], p2: [] };
  }
  room.sayiTahminGuesses[pairKey][who].push({
    guess: str,
    greens,
    digitResults,
  });

  if (!room.sayiTahminPendingGuesses) room.sayiTahminPendingGuesses = {};
  if (!room.sayiTahminPendingGuesses[pairKey]) {
    room.sayiTahminPendingGuesses[pairKey] = {};
  }
  room.sayiTahminPendingGuesses[pairKey][who] = {
    who,
    guesserId: pid,
    guesserName,
    guess: str,
    greens,
    digitResults,
    digitCount: dc,
    guessCount: room.sayiTahminGuesses[pairKey][who].length,
  };
}

function startSayiTahminSecretPhase(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  const aliveIdx = findNextAlivePairIndex(room, room.currentPairIndex);
  if (aliveIdx === -1) {
    abortActiveGameToLobby(room, "not_enough_players_continue");
    return;
  }
  room.currentPairIndex = aliveIdx;
  const pair = room.pairs[room.currentPairIndex];

  const pairKey = pair.id;
  room.sayiTahminSubPhase = "secret";
  room.sayiTahminSecrets[pairKey] = {};
  room.sayiTahminGuesses[pairKey] = { p1: [], p2: [] };
  if (!room.sayiTahminPendingGuesses) room.sayiTahminPendingGuesses = {};
  room.sayiTahminPendingGuesses[pairKey] = {};

  const secretSec = 60;
  const endsAt = Date.now() + secretSec * 1000;
  room.phaseEndsAt = endsAt;

  io.to(roomId).emit("sayiTahminSecretPhase", {
    p1: pair.p1,
    p2: pair.p2,
    currentRound: room.currentRound,
    totalRounds: room.roundCount,
    teamName: pair.teamName,
    digitCount: room.sayiTahminDigitCount || 4,
    roundTime: secretSec,
    phaseEndsAt: endsAt,
    serverNow: Date.now(),
  });

  if (room.sayiTahminTimer) clearTimeout(room.sayiTahminTimer);
  room.sayiTahminTimer = scheduleRoomTimeout(
    room,
    () => autoSubmitSayiTahminSecret(roomId),
    (secretSec + 3) * 1000
  );
}

function startSayiTahminGuessPhase(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  const pair = room.pairs[room.currentPairIndex];
  if (!pair) return;

  room.sayiTahminSubPhase = "guess";
  if (!room.sayiTahminPendingGuesses) room.sayiTahminPendingGuesses = {};
  room.sayiTahminPendingGuesses[pair.id] = {};

  const guessSec = Math.max(30, room.roundTime || 60);
  const endsAt = Date.now() + guessSec * 1000;
  room.phaseEndsAt = endsAt;

  io.to(roomId).emit("sayiTahminGuessStart", {
    p1: pair.p1,
    p2: pair.p2,
    roundTime: guessSec,
    digitCount: room.sayiTahminDigitCount || 4,
    phaseEndsAt: endsAt,
    serverNow: Date.now(),
  });

  if (room.sayiTahminTimer) clearTimeout(room.sayiTahminTimer);
  room.sayiTahminTimer = scheduleRoomTimeout(
    room,
    () => autoSubmitSayiTahminGuess(roomId),
    (guessSec + 3) * 1000
  );
}

function resolveSayiTahminGuessRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;
  const currentPair = room.pairs[room.currentPairIndex];
  if (!currentPair) return;
  const pairKey = currentPair.id;
  const dc = room.sayiTahminDigitCount || 4;
  if (!room.sayiTahminPendingGuesses) return;
  const pending = room.sayiTahminPendingGuesses[pairKey];
  if (!pending || !pending.p1 || !pending.p2) return;

  room.phaseEndsAt = null;
  const bothPayload = { p1Result: pending.p1, p2Result: pending.p2 };
  io.to(roomId).emit("sayiTahminBothResults", bothPayload);

  room.sayiTahminPendingGuesses[pairKey] = {};

  const p1Won = pending.p1.greens === dc;
  const p2Won = pending.p2.greens === dc;

  if (p1Won || p2Won) {
    if (p1Won && p2Won && pending.p1.guessCount === pending.p2.guessCount) {
      room.sayiTahminTieCount = (room.sayiTahminTieCount || 0) + 1;
      const p1Secret = room.sayiTahminSecrets[pairKey][currentPair.p1.id];
      const p2Secret = room.sayiTahminSecrets[pairKey][currentPair.p2.id];
      io.to(roomId).emit("sayiTahminTie", {
        p1Name: currentPair.p1.username,
        p2Name: currentPair.p2.username,
        p1Secret,
        p2Secret,
        guessCount: pending.p1.guessCount,
        currentRound: room.currentRound,
        pairId: pairKey,
        teamName: currentPair.teamName,
      });
      if (room.sayiTahminTieCount >= 3) {
        room.sayiTahminTieCount = 0;
        scheduleRoomTimeout(room, () => nextSayiTahminStep(roomId), 3500);
      } else {
        scheduleRoomTimeout(
          room,
          () => startSayiTahminSecretPhase(roomId),
          3500
        );
      }
      return;
    }

    let winnerId,
      winnerName,
      loserName,
      winnerGuess,
      targetSecretForWinner,
      winnerGuessCount;
    if (p1Won && p2Won) {
      if (pending.p1.guessCount < pending.p2.guessCount) {
        winnerId = currentPair.p1.id;
        winnerName = currentPair.p1.username;
        loserName = currentPair.p2.username;
        winnerGuess = pending.p1.guess;
        targetSecretForWinner =
          room.sayiTahminSecrets[pairKey][currentPair.p2.id];
        winnerGuessCount = pending.p1.guessCount;
      } else {
        winnerId = currentPair.p2.id;
        winnerName = currentPair.p2.username;
        loserName = currentPair.p1.username;
        winnerGuess = pending.p2.guess;
        targetSecretForWinner =
          room.sayiTahminSecrets[pairKey][currentPair.p1.id];
        winnerGuessCount = pending.p2.guessCount;
      }
    } else if (p1Won) {
      winnerId = currentPair.p1.id;
      winnerName = currentPair.p1.username;
      loserName = currentPair.p2.username;
      winnerGuess = pending.p1.guess;
      targetSecretForWinner =
        room.sayiTahminSecrets[pairKey][currentPair.p2.id];
      winnerGuessCount = pending.p1.guessCount;
    } else {
      winnerId = currentPair.p2.id;
      winnerName = currentPair.p2.username;
      loserName = currentPair.p1.username;
      winnerGuess = pending.p2.guess;
      targetSecretForWinner =
        room.sayiTahminSecrets[pairKey][currentPair.p1.id];
      winnerGuessCount = pending.p2.guessCount;
    }

    room.sayiTahminTieCount = 0;
    if (!room.sayiTahminScores) room.sayiTahminScores = {};
    room.sayiTahminScores[winnerId] =
      (room.sayiTahminScores[winnerId] || 0) + 1;
    const winnerSecret = room.sayiTahminSecrets[pairKey][winnerId];

    io.to(roomId).emit("sayiTahminWin", {
      winnerName,
      winnerId,
      loserName,
      guess: winnerGuess,
      targetSecret: targetSecretForWinner,
      winnerSecret,
      guessCount: winnerGuessCount,
      pairId: pairKey,
      teamName: currentPair.teamName,
    });
    scheduleRoomTimeout(room, () => nextSayiTahminStep(roomId), 3500);
    return;
  }

  // Kimse bilmediyse yeni tahmin turu başlat
  scheduleRoomTimeout(room, () => {
    const guessSec = Math.max(30, room.roundTime || 60);
    const endsAt = Date.now() + guessSec * 1000;
    room.phaseEndsAt = endsAt;

    io.to(roomId).emit("sayiTahminNextRoundReady", {
      roundTime: guessSec,
      phaseEndsAt: endsAt,
      serverNow: Date.now(),
    });

    if (room.sayiTahminTimer) clearTimeout(room.sayiTahminTimer);
    room.sayiTahminTimer = scheduleRoomTimeout(
      room,
      () => autoSubmitSayiTahminGuess(roomId),
      (guessSec + 3) * 1000
    );
  }, 800);
}

function autoSubmitSayiTahminSecret(roomId) {
  const room = rooms[roomId];
  if (
    !room ||
    room.gameStatus !== "playing" ||
    room.gameType !== "sayiTahmin" ||
    room.sayiTahminSubPhase !== "secret"
  ) {
    return;
  }
  const pair = room.pairs[room.currentPairIndex];
  if (!pair) return;
  const pairKey = pair.id;
  if (!room.sayiTahminSecrets[pairKey]) room.sayiTahminSecrets[pairKey] = {};
  const dc = room.sayiTahminDigitCount || 4;
  if (!room.sayiTahminSecrets[pairKey][pair.p1.id]) {
    room.sayiTahminSecrets[pairKey][pair.p1.id] = randomDigits(dc);
  }
  if (!room.sayiTahminSecrets[pairKey][pair.p2.id]) {
    room.sayiTahminSecrets[pairKey][pair.p2.id] = randomDigits(dc);
  }
  room.sayiTahminGuesses[pairKey] = { p1: [], p2: [] };
  scheduleRoomTimeout(room, () => startSayiTahminGuessPhase(roomId), 900);
}

function autoSubmitSayiTahminGuess(roomId) {
  const room = rooms[roomId];
  if (
    !room ||
    room.gameStatus !== "playing" ||
    room.gameType !== "sayiTahmin" ||
    room.sayiTahminSubPhase !== "guess"
  ) {
    return;
  }
  const currentPair = room.pairs[room.currentPairIndex];
  if (!currentPair) return;
  const pairKey = currentPair.id;
  if (!room.sayiTahminPendingGuesses) room.sayiTahminPendingGuesses = {};
  if (!room.sayiTahminPendingGuesses[pairKey]) {
    room.sayiTahminPendingGuesses[pairKey] = {};
  }
  const pending = room.sayiTahminPendingGuesses[pairKey];
  const dc = room.sayiTahminDigitCount || 4;

  // Eğer ikisi de hiç tahmin yapmadıysa ve 12+ tahmin olduysa kilitlenmeyi önlemek için geç,
  // aksi halde geciken oyuncuya rastgele geçerli tahmin üret ki aktif oyuncunun tahmini boşa gitmesin!
  const totalGuessesDone =
    ((room.sayiTahminGuesses[pairKey] &&
      room.sayiTahminGuesses[pairKey].p1.length) ||
      0);
  if (!pending.p1 && !pending.p2 && totalGuessesDone >= 15) {
    nextSayiTahminStep(roomId);
    return;
  }

  if (!pending.p1) {
    recordSayiTahminPlayerGuess(
      room,
      currentPair,
      "p1",
      currentPair.p1.id,
      randomDigits(dc)
    );
  }
  if (!pending.p2) {
    recordSayiTahminPlayerGuess(
      room,
      currentPair,
      "p2",
      currentPair.p2.id,
      randomDigits(dc)
    );
  }
  resolveSayiTahminGuessRound(roomId);
}

function nextSayiTahminStep(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  const nextIdx = findNextAlivePairIndex(room, room.currentPairIndex + 1);
  if (nextIdx !== -1) {
    room.currentPairIndex = nextIdx;
    scheduleRoomTimeout(room, () => startSayiTahminSecretPhase(roomId), 1000);
    return;
  }

  room.currentPairIndex = 0;
  room.currentRound++;

  if (room.currentRound > room.roundCount) {
    const scores = room.sayiTahminScores || {};
    const scoreList = room.pairs.map((pair) => ({
      p1: { id: pair.p1.id, name: pair.p1.username, wins: scores[pair.p1.id] || 0 },
      p2: { id: pair.p2.id, name: pair.p2.username, wins: scores[pair.p2.id] || 0 },
      teamName: pair.teamName,
    }));
    io.to(roomId).emit("sayiTahminGameOver", {
      message: "Oyun bitti! 🏆",
      scores: scoreList,
      roundCount: room.roundCount,
    });
    room.gameStatus = "finished";
    scheduleRoomTimeout(room, () => {
      room.gameStatus = "waiting";
      emitBackToSelect(roomId);
    }, 5000);
    return;
  }

  io.to(roomId).emit("roundChanged", room.currentRound);
  scheduleRoomTimeout(room, () => startSayiTahminSecretPhase(roomId), 1200);
}

// ============ LOBİ VE SEÇİM EKRANINA DÖNÜŞ ============

function resolveHostId(room) {
  if (!room) return null;
  if (room.gameMode === "tek") {
    const host = (room.players || []).find((p) => p.isHost);
    return host
      ? host.id
      : room.players && room.players.length > 0
        ? room.players[0].id
        : null;
  }
  if (room.gameMode === "team") {
    for (const g of room.teamGroups || []) {
      const host = (g.players || []).find((p) => p.isHost);
      if (host) return host.id;
    }
    const specHost = (room.spectators || []).find((s) => s.isHost);
    if (specHost) return specHost.id;
    for (const g of room.teamGroups || []) {
      if (g.players && g.players[0]) return g.players[0].id;
    }
    return null;
  }
  for (const t of room.teams || []) {
    if (t.p1 && t.p1.isHost) return t.p1.id;
    if (t.p2 && t.p2.isHost) return t.p2.id;
  }
  const specHost = (room.spectators || []).find((s) => s.isHost);
  if (specHost) return specHost.id;
  if (room.teams && room.teams[0] && room.teams[0].p1) {
    return room.teams[0].p1.id;
  }
  return null;
}

function serializePlayerForClient(p) {
  if (!p) return null;
  return {
    id: p.id,
    username: p.username,
    gender: p.gender,
    isHost: !!p.isHost,
    disconnected: !!p.disconnected,
  };
}

function emitBackToSelect(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  clearAllRoomTimers(room);
  room.gameEpoch = (room.gameEpoch || 0) + 1;
  room.gameStatus = "waiting";

  // Pass & Play'de kurucuyu doğrudan Pass & Play kurulum veya lobiye döndürmek yerine temizce sıfırla
  room.currentRound = 1;
  room.currentPairIndex = 0;
  room.moves = {};
  room.scoreLocked = false;
  room.pairs = [];
  room.pictionaryScores = {};
  room.pictionaryUsedWords = [];
  room.pictionaryDrawerToggle = 0;
  room.pictionaryGuessOrder = [];
  room.pictionaryStrokes = [];
  room.pictionaryLogs = [];
  room.currentDrawerIndex = 0;
  room.isimSehirScores = {};
  room.isimSehirLocked = false;
  room.isimSehirLogs = [];
  room.usedLetters = [];
  room.categoryIndex = 0;
  room.tabuScores = {};
  room.tabuUsedWords = [];
  room.tabuCurrentWord = null;
  room.tabuStreak = 0;
  room.tabuLogs = [];
  room.imposterUsedWords = [];
  room.imposterPhase = null;
  room._imposterPhaseLock = false;
  room.sayiTahminSecrets = {};
  room.sayiTahminGuesses = {};
  room.sayiTahminPendingGuesses = {};
  room.sayiTahminCurrentTurn = null;
  room.sayiTahminSubPhase = null;
  room.bilBakalimCurrentQ = null;
  room.bilBakalimLastResult = null;
  room._bilBakalimQuestionLocked = false;

  const playerList = getAllPlayersInRoom(room)
    .filter((p) => p && !String(p.id).startsWith("passplay_"))
    .map((p) => ({
      username: p.username,
      gender: p.gender,
    }));

  const hostId = resolveHostId(room);

  io.to(roomId).emit("backToSelect", {
    players: playerList,
    hostId: hostId,
    gameMode: room.gameMode,
    passPlay: !!room.passPlay,
  });

  emitLobbyUpdate(roomId);
}

function emitLobbyUpdate(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  room.lastActivity = Date.now();
  const hostId = resolveHostId(room);

  // _disconnectTimer gibi circular Timeout objelerini JSON serileştirmesinden izole et!
  const safeTeams = (room.teams || []).map((t) => ({
    id: t.id,
    name: t.name,
    p1: serializePlayerForClient(t.p1),
    p2: serializePlayerForClient(t.p2),
  }));
  const safeTeamGroups = (room.teamGroups || []).map((g) => ({
    id: g.id,
    name: g.name,
    color: g.color,
    score: g.score || 0,
    players: (g.players || []).map(serializePlayerForClient),
  }));
  const safePlayers = (room.players || []).map(serializePlayerForClient);
  const safeSpectators = (room.spectators || []).map(serializePlayerForClient);

  io.to(roomId).emit("updateLobby", {
    gameMode: room.gameMode,
    gameType: room.gameType,
    teams: safeTeams,
    teamGroups: safeTeamGroups,
    players: safePlayers,
    maxPlayers: room.maxPlayers || 0,
    spectators: safeSpectators,
    hostId: hostId,
  });
}

// ============ INACTIVE ROOM CLEANUP ============
const ROOM_TIMEOUTS = {
  waiting: 30 * 60 * 1000,
  playing: 3 * 60 * 60 * 1000,
  finished: 15 * 60 * 1000,
};

const roomCleanupInterval = setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  for (const roomId of Object.keys(rooms)) {
    const room = rooms[roomId];
    if (!room) continue;
    const age = now - (room.lastActivity || room.createdAt || now);
    const limit = ROOM_TIMEOUTS[room.gameStatus] || ROOM_TIMEOUTS.waiting;

    if (age > limit) {
      clearAllRoomTimers(room);
      _cleanupDisconnectedRoomSockets(room);
      io.to(roomId).emit("gameError", serverT("room_inactive"));
      delete rooms[roomId];
      cleaned++;
      console.log(
        `Oda temizlendi (hareketsiz, ${Math.round(age / 60000)}dk): ${roomId}`
      );
    }
  }
  if (cleaned > 0) {
    console.log(
      `Oda temizliği: ${cleaned} oda silindi. Aktif odalar: ${Object.keys(rooms).length}`
    );
  }
}, 5 * 60 * 1000);
if (roomCleanupInterval.unref) roomCleanupInterval.unref();

// Global error handlers to prevent crashes
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err && err.message ? err.message : err);
  if (err && err.stack) console.error(err.stack);
});
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

function gracefulShutdown(signal) {
  console.log(`${signal} alındı, sunucu güvenli şekilde kapatılıyor...`);
  for (const roomId of Object.keys(rooms)) {
    clearAllRoomTimers(rooms[roomId]);
  }
  io.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

const PORT = process.env.PORT || 3000;
if (process.env.DUODUELS_TEST === "1") {
  module.exports = { app, server, io, rooms, playerSockets };
} else {
  server.listen(PORT, () => console.log(`Sunucu ${PORT} portunda!`));
}
