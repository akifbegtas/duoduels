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
  "emojiTahmin",
  "duello",
  "ikilem",
];
const VALID_GENDERS = ["male", "female"];
const VALID_GAME_MODES = ["cift", "duo", "tek", "team"];
const MODE_GAME_TYPES = {
  cift: [
    "telepati",
    "isimSehir",
    "pictionary",
    "tabu",
    "sayiTahmin",
    "bilBakalim",
    "emojiTahmin",
    "duello",
    "ikilem",
  ],
  duo: [
    "telepati",
    "isimSehir",
    "pictionary",
    "tabu",
    "sayiTahmin",
    "bilBakalim",
    "emojiTahmin",
    "duello",
    "ikilem",
  ],
  tek: [
    "pictionary",
    "imposter",
    "bilBakalim",
    "emojiTahmin",
    "duello",
    "ikilem",
  ],
  team: ["tabu", "emojiTahmin", "duello"],
};
const ALLOWED_EMOJIS = new Set([
  "👏", "😂", "😮", "🔥", "❤️", "🤔", "😎", "🎉", "💀", "🤣", "👀", "💪",
  "🫶", "🎯", "⚡", "👑",
]);
const QUICK_CHAT_KEYS = new Set([
  "taunt_hurry",
  "taunt_easy",
  "taunt_lucky",
  "taunt_epic",
  "taunt_oops",
  "taunt_sync",
  "taunt_ready",
  "taunt_rematch",
]);

function isGameSupportedForMode(gameType, gameMode) {
  return !!(
    MODE_GAME_TYPES[gameMode] && MODE_GAME_TYPES[gameMode].includes(gameType)
  );
}

// --- EMOJİ TAHMİN BULMACA BANKASI ---
const EMOJI_PUZZLES = [
  { emojis: "🦁👑🌅", catKey: "emoji_cat_movie", answer: "ASLAN KRAL", aliases: ["LION KING", "THE LION KING"] },
  { emojis: "🚢🧊💔", catKey: "emoji_cat_movie", answer: "TİTANİK", aliases: ["TITANIC", "TITANIK"] },
  { emojis: "🕷️🧑🕸️", catKey: "emoji_cat_movie", answer: "ÖRÜMCEK ADAM", aliases: ["SPIDERMAN", "SPIDER MAN"] },
  { emojis: "🦇🃏🌃", catKey: "emoji_cat_movie", answer: "BATMAN", aliases: ["KARA ŞÖVALYE", "THE DARK KNIGHT"] },
  { emojis: "🧙‍♂️💍🌋", catKey: "emoji_cat_movie", answer: "YÜZÜKLERİN EFENDİSİ", aliases: ["LORD OF THE RINGS"] },
  { emojis: "⚡👓🪄🏰", catKey: "emoji_cat_movie", answer: "HARRY POTTER", aliases: [] },
  { emojis: "❄️👸⛄", catKey: "emoji_cat_movie", answer: "KARLAR ÜLKESİ", aliases: ["FROZEN"] },
  { emojis: "🐠🔍🌊", catKey: "emoji_cat_movie", answer: "KAYIP BALIK NEMO", aliases: ["FINDING NEMO", "NEMO"] },
  { emojis: "🦖🏞️🧬", catKey: "emoji_cat_movie", answer: "JURASSIC PARK", aliases: ["JURA PARKI"] },
  { emojis: "🤖🌱🚀", catKey: "emoji_cat_movie", answer: "WALL E", aliases: ["WALLE", "VOL İ"] },
  { emojis: "🎈🏠👴👦", catKey: "emoji_cat_movie", answer: "YUKARI BAK", aliases: ["UP"] },
  { emojis: "🐼🥋🍜", catKey: "emoji_cat_movie", answer: "KUNG FU PANDA", aliases: [] },
  { emojis: "🦑🚦💰", catKey: "emoji_cat_movie", answer: "SQUID GAME", aliases: ["KALAMAR OYUNU"] },
  { emojis: "🎭🏦🔴🇪🇸", catKey: "emoji_cat_movie", answer: "LA CASA DE PAPEL", aliases: ["MONEY HEIST"] },
  { emojis: "💊🕶️💻🟩", catKey: "emoji_cat_movie", answer: "MATRIX", aliases: ["THE MATRIX", "MATRİX"] },
  { emojis: "🏴‍☠️🧭🚢💀", catKey: "emoji_cat_movie", answer: "KARAYİP KORSANLARI", aliases: ["PIRATES OF THE CARIBBEAN"] },
  { emojis: "🐀👨‍🍳🍲🇫🇷", catKey: "emoji_cat_movie", answer: "RATATOUILLE", aliases: ["RATATUY"] },
  { emojis: "🧞‍♂️🪔🐒🕌", catKey: "emoji_cat_movie", answer: "ALADDİN", aliases: ["ALADDIN", "ALAADDİN"] },
  { emojis: "😴💭🌀🏙️", catKey: "emoji_cat_movie", answer: "BAŞLANGIÇ", aliases: ["INCEPTION"] },
  { emojis: "🚀🕳️⏳🌽", catKey: "emoji_cat_movie", answer: "YILDIZLARARASI", aliases: ["INTERSTELLAR"] },
  { emojis: "👁️💧🌊", catKey: "emoji_cat_idiom", answer: "GÖZYAŞI", aliases: ["GÖZ YAŞI"] },
  { emojis: "🔥🍽️🌶️", catKey: "emoji_cat_food", answer: "ACILI EZME", aliases: ["ACI BİBER"] },
  { emojis: "☕🔮👀", catKey: "emoji_cat_life", answer: "KAHVE FALI", aliases: ["FAL"] },
  { emojis: "🌧️☀️🌈", catKey: "emoji_cat_life", answer: "GÖKKUŞAĞI", aliases: ["RAINBOW"] },
  { emojis: "🦷🧚‍♀️🪙🛏️", catKey: "emoji_cat_life", answer: "DİŞ PERİSİ", aliases: ["TOOTH FAIRY"] },
  { emojis: "🍯🐝🌸", catKey: "emoji_cat_food", answer: "BAL ARISI", aliases: ["ARI"] },
  { emojis: "🌙⭐🇹🇷", catKey: "emoji_cat_place", answer: "TÜRKİYE", aliases: ["TÜRK BAYRAĞI", "TURKEY"] },
  { emojis: "🗼🥐🧀🎨", catKey: "emoji_cat_place", answer: "PARİS", aliases: ["FRANSA", "PARIS"] },
  { emojis: "🍕🏛️🛵🎭", catKey: "emoji_cat_place", answer: "İTALYA", aliases: ["ROMA", "ITALY"] },
  { emojis: "🍣🗾🌸🗻", catKey: "emoji_cat_place", answer: "JAPONYA", aliases: ["TOKYO", "JAPAN"] },
  { emojis: "🐪🏜️🔺🌴", catKey: "emoji_cat_place", answer: "MISIR", aliases: ["PİRAMİTLER", "EGYPT"] },
  { emojis: "🌉🕌🐟🌷", catKey: "emoji_cat_place", answer: "İSTANBUL", aliases: ["ISTANBUL"] },
  { emojis: "🎈🏜️🧚🐎", catKey: "emoji_cat_place", answer: "KAPADOKYA", aliases: ["NEVŞEHİR", "CAPPADOCIA"] },
  { emojis: "🗽🚕🍔🏙️", catKey: "emoji_cat_place", answer: "NEW YORK", aliases: ["AMERİKA", "ABD"] },
  { emojis: "🫖🧀🫒🥚", catKey: "emoji_cat_food", answer: "SERPME KAHVALTI", aliases: ["KAHVALTI", "TÜRK KAHVALTISI"] },
  { emojis: "🥙🔥🍅🧅", catKey: "emoji_cat_food", answer: "DÖNER", aliases: ["İSKENDER", "KEBAP"] },
  { emojis: "🥟🧄🥣🇹🇷", catKey: "emoji_cat_food", answer: "MANTI", aliases: ["KAYSERİ MANTISI"] },
  { emojis: "🍉🧀🍞☀️", catKey: "emoji_cat_food", answer: "KARPUZ PEYNİR", aliases: ["KARPUZ"] },
  { emojis: "🧊☕🥛🥤", catKey: "emoji_cat_food", answer: "SOĞUK KAHVE", aliases: ["ICED COFFEE", "ICE LATTE"] },
  { emojis: "🎂🕯️🎁🎉", catKey: "emoji_cat_life", answer: "DOĞUM GÜNÜ", aliases: ["İYİ Kİ DOĞDUN", "BIRTHDAY"] },
  { emojis: "💍👰🤵💐", catKey: "emoji_cat_life", answer: "EVLİLİK TEKLİFİ", aliases: ["DÜĞÜN", "NİKAH"] },
  { emojis: "⏰😴🛌🔁", catKey: "emoji_cat_life", answer: "ALARMI ERTELEMEK", aliases: ["UYUYA KALMAK", "ALARM"] },
  { emojis: "🔋1️⃣😱🔌", catKey: "emoji_cat_life", answer: "ŞARJ BİTİYOR", aliases: ["DÜŞÜK PİL", "ŞARJ"] },
  { emojis: "👀❤️⚡", catKey: "emoji_cat_idiom", answer: "İLK GÖRÜŞTE AŞK", aliases: ["YILDIRIM AŞKI"] },
  { emojis: "🐘🏪💥🏺", catKey: "emoji_cat_idiom", answer: "ÇAM DEVİRMEK", aliases: ["SAKARLIK"] },
  { emojis: "👂🔔🗣️", catKey: "emoji_cat_idiom", answer: "KULAĞI ÇINLAMAK", aliases: ["KULAK ÇINLAMASI"] },
  { emojis: "🧊🫠🔥😅", catKey: "emoji_cat_idiom", answer: "BUZLAR ERİDİ", aliases: ["BUZLARI ERİTMEK"] },
  { emojis: "🦋🤰💓", catKey: "emoji_cat_idiom", answer: "KARNINDA KELEBEKLER UÇUŞMAK", aliases: ["HEYECAN", "AŞIK OLMAK"] },
  { emojis: "🌙🦉💻☕", catKey: "emoji_cat_life", answer: "GECE KUŞU", aliases: ["UYKUSUZLUK"] },
  { emojis: "🎧🏃‍♂️💨🔥", catKey: "emoji_cat_life", answer: "SABAH KOŞUSU", aliases: ["KARDİYO", "ANTRENMAN"] },
  { emojis: "🍿🛋️📺🌙", catKey: "emoji_cat_life", answer: "FİLM GECESİ", aliases: ["SİNEMA KEYFİ"] },
  { emojis: "🏕️🔥🌌🎸", catKey: "emoji_cat_life", answer: "KAMP ATEŞİ", aliases: ["KAMP"] },
  { emojis: "✈️🧳🛂🌍", catKey: "emoji_cat_life", answer: "DÜNYA TURU", aliases: ["YURT DIŞI TATİLİ", "SEYAHAT"] },
  { emojis: "🎮🕹️🏆👾", catKey: "emoji_cat_life", answer: "BİLGİSAYAR OYUNU", aliases: ["VIDEO OYUNU", "GAMING"] },
  { emojis: "🎤🎶💃🪩", catKey: "emoji_cat_music", answer: "KARAOKE", aliases: ["KONSER", "DİSKO"] },
  { emojis: "🎸🔥🤘🎤", catKey: "emoji_cat_music", answer: "ROCK KONSERİ", aliases: ["ROCK MÜZİK"] },
  { emojis: "🎹🎼🌙✨", catKey: "emoji_cat_music", answer: "AY IŞIĞI SONATI", aliases: ["PİYANO"] },
  { emojis: "🌞🌻🏖️🍦", catKey: "emoji_cat_life", answer: "YAZ TATİLİ", aliases: ["TATİL"] },
  { emojis: "⛄🧣🧤❄️", catKey: "emoji_cat_life", answer: "KARDAN ADAM", aliases: ["KIŞ TATİLİ"] },
  { emojis: "🕵️‍♂️🔍👣🧩", catKey: "emoji_cat_movie", answer: "SHERLOCK HOLMES", aliases: ["DEDEKTİF"] },
];

// --- HIZLI DÜELLO (4 ŞIKLI BİLGİ ARENASI) SORU BANKASI ---
const DUELLO_QUESTIONS = [
  { catKey: "duel_cat_geo", q: "Dünya'nın yüzölçümü bakımından en büyük okyanusu hangisidir?", options: ["Atlas Okyanusu", "Pasifik (Büyük) Okyanus", "Hint Okyanusu", "Arktik Okyanusu"], a: 1 },
  { catKey: "duel_cat_sci", q: "Güneş sistemimizde 'Kızıl Gezegen' olarak bilinen gezegen hangisidir?", options: ["Venüs", "Jüpiter", "Mars", "Satürn"], a: 2 },
  { catKey: "duel_cat_gen", q: "Mona Lisa tablosunu hangi ünlü ressam yapmıştır?", options: ["Pablo Picasso", "Vincent van Gogh", "Michelangelo", "Leonardo da Vinci"], a: 3 },
  { catKey: "duel_cat_sci", q: "Altın elementinin periyodik tablodaki sembolü nedir?", options: ["Ag", "Au", "Fe", "Gd"], a: 1 },
  { catKey: "duel_cat_geo", q: "Türkiye'nin en büyük tatlı su gölü hangisidir?", options: ["Van Gölü", "Tuz Gölü", "Beyşehir Gölü", "Eğirdir Gölü"], a: 2 },
  { catKey: "duel_cat_sport", q: "Bir futbol maçında sahada toplam kaç oyuncu (iki takım dahil) başlar?", options: ["18", "20", "22", "24"], a: 2 },
  { catKey: "duel_cat_pop", q: "'Yüzüklerin Efendisi' serisinde Tek Yüzük'ü yok etmekle görevli Hobbit kimdir?", options: ["Samwise", "Frodo Baggins", "Bilbo Baggins", "Pippin"], a: 1 },
  { catKey: "duel_cat_sci", q: "İnsan vücudundaki en büyük iç organ hangisidir?", options: ["Kalp", "Karaciğer", "Akciğer", "Böbrek"], a: 1 },
  { catKey: "duel_cat_geo", q: "Japonya'nın başkenti neresidir?", options: ["Kyoto", "Osaka", "Tokyo", "Seul"], a: 2 },
  { catKey: "duel_cat_gen", q: "Satrançta sadece 'L' şeklinde hareket edebilen taş hangisidir?", options: ["Fil", "Kale", "At", "Vezir"], a: 2 },
  { catKey: "duel_cat_sci", q: "Suyun deniz seviyesinde donma noktası kaç Kelvin'dir?", options: ["0 K", "100 K", "273 K", "373 K"], a: 2 },
  { catKey: "duel_cat_geo", q: "Hangi ülke hem Asya hem Avrupa kıtasında toprağa sahiptir?", options: ["Yunanistan", "Mısır", "Kazakistan", "İran"], a: 2 },
  { catKey: "duel_cat_pop", q: "Harry Potter evreninde büyücülük okulunun adı nedir?", options: ["Narnia", "Hogwarts", "Mordor", "Asgard"], a: 1 },
  { catKey: "duel_cat_sport", q: "Olimpiyat halkalarında toplam kaç halka vardır?", options: ["4", "5", "6", "7"], a: 1 },
  { catKey: "duel_cat_sci", q: "Elmas hangi elementin saf kristal halidir?", options: ["Silisyum", "Karbon", "Kuvars", "Titanyum"], a: 1 },
  { catKey: "duel_cat_geo", q: "Avustralya'nın başkenti neresidir?", options: ["Sidney", "Melbourne", "Canberra", "Perth"], a: 2 },
  { catKey: "duel_cat_gen", q: "İstiklal Marşı'mızın bestecisi kimdir?", options: ["Mehmet Akif Ersoy", "Osman Zeki Üngör", "Cemal Reşit Rey", "Adnan Saygun"], a: 1 },
  { catKey: "duel_cat_sci", q: "Hangi hayvan uçabilen tek memelidir?", options: ["Uçan sincap", "Yarasa", "Devekuşu", "Penguen"], a: 1 },
  { catKey: "duel_cat_pop", q: "Dünyanın en çok satılan video oyunlarından 'Minecraft'ın ana karakterinin varsayılan adı nedir?", options: ["Alex", "Steve", "Mario", "Link"], a: 1 },
  { catKey: "duel_cat_geo", q: "Göbeklitepe hangi ilimizin sınırları içindedir?", options: ["Gaziantep", "Mardin", "Şanlıurfa", "Adıyaman"], a: 2 },
  { catKey: "duel_cat_sci", q: "Işık hızı saniyede yaklaşık kaç bin kilometredir?", options: ["30 bin", "150 bin", "300 bin", "600 bin"], a: 2 },
  { catKey: "duel_cat_sport", q: "Basketbolda serbest atış çizgisinden atılan basket kaç puan değerindedir?", options: ["1", "2", "3", "4"], a: 0 },
  { catKey: "duel_cat_gen", q: "Telefonu icat eden bilim insanı kimdir?", options: ["Thomas Edison", "Nikola Tesla", "Alexander Graham Bell", "Guglielmo Marconi"], a: 2 },
  { catKey: "duel_cat_geo", q: "Brezilya'da resmi olarak konuşulan dil hangisidir?", options: ["İspanyolca", "Portekizce", "Fransızca", "İngilizce"], a: 1 },
  { catKey: "duel_cat_pop", q: "Marvel evreninde 'Iron Man' karakterinin gerçek adı nedir?", options: ["Steve Rogers", "Bruce Wayne", "Tony Stark", "Peter Parker"], a: 2 },
  { catKey: "duel_cat_sci", q: "Dünya atmosferinde en yüksek oranda bulunan gaz hangisidir?", options: ["Oksijen", "Karbondioksit", "Azot (Nitrojen)", "Hidrojen"], a: 2 },
  { catKey: "duel_cat_geo", q: "Pamukkale Travertenleri hangi ilimizdedir?", options: ["Aydın", "Denizli", "Muğla", "Burdur"], a: 1 },
  { catKey: "duel_cat_gen", q: "Bir yılda kaç hafta tam olarak vardır (artık günler hariç)?", options: ["48", "50", "52", "54"], a: 2 },
  { catKey: "duel_cat_sport", q: "Teniste '0' puanı ifade etmek için kullanılan terim nedir?", options: ["Zero", "Deuce", "Love", "Ace"], a: 2 },
  { catKey: "duel_cat_sci", q: "Hangi gezegen halkalarıyla en meşhur olan gezegendir?", options: ["Uranüs", "Neptün", "Satürn", "Merkür"], a: 2 },
  { catKey: "duel_cat_pop", q: "'Suç ve Ceza' romanının yazarı kimdir?", options: ["Lev Tolstoy", "Fyodor Dostoyevski", "Anton Çehov", "Maksim Gorki"], a: 1 },
  { catKey: "duel_cat_geo", q: "Dünyanın en uzun nehri olarak kabul edilen iki nehirden Afrika'da olanı hangisidir?", options: ["Amazon", "Nil", "Kongo", "Nijer"], a: 1 },
  { catKey: "duel_cat_gen", q: "Mors alfabesinde 'SOS' sinyali nasıl kodlanır?", options: ["••• ——— •••", "——— ••• ———", "•—• —•— •—•", "••• ••• •••"], a: 0 },
  { catKey: "duel_cat_sci", q: "Hangi kan grubu 'genel alıcı' olarak bilinir?", options: ["0 Rh-", "A Rh+", "AB Rh+", "B Rh-"], a: 2 },
  { catKey: "duel_cat_geo", q: "Kanada'nın bayrağında hangi ağacın yaprağı bulunur?", options: ["Meşe", "Çınar", "Akçaağaç", "Sedir"], a: 2 },
  { catKey: "duel_cat_pop", q: "'Hababam Sınıfı' eserinin yazarı kimdir?", options: ["Aziz Nesin", "Rıfat Ilgaz", "Yaşar Kemal", "Haldun Taner"], a: 1 },
  { catKey: "duel_cat_sport", q: "Formula 1 yarışlarında yarışı bitiren bayrak hangisidir?", options: ["Yeşil Bayrak", "Sarı Bayrak", "Damalı Bayrak", "Mavi Bayrak"], a: 2 },
  { catKey: "duel_cat_sci", q: "DNA'nın çift sarmal yapısında Adenin (A) karşısına hangi baz gelir?", options: ["Guanin", "Sitozin", "Timin", "Urasil"], a: 2 },
  { catKey: "duel_cat_geo", q: "Sümela Manastırı hangi ilimizdedir?", options: ["Rize", "Trabzon", "Artvin", "Giresun"], a: 1 },
  { catKey: "duel_cat_gen", q: "Bir asır (yüzyıl) kaç saniye değil, kaç aydan oluşur?", options: ["600", "1000", "1200", "2400"], a: 2 },
  { catKey: "duel_cat_pop", q: "Star Wars serisinde 'Ben senin babanım' repliğiyle ünlü karakter kimdir?", options: ["Obi-Wan Kenobi", "Darth Vader", "Yoda", "Kylo Ren"], a: 1 },
  { catKey: "duel_cat_sci", q: "Güneş'e en yakın gezegen hangisidir?", options: ["Venüs", "Merkür", "Mars", "Dünya"], a: 1 },
  { catKey: "duel_cat_geo", q: "İtalya haritada hangi nesneye benzetilir?", options: ["Şapka", "Çizme", "Yelpaze", "Üçgen"], a: 1 },
  { catKey: "duel_cat_sport", q: "Voleybolda bir takım bir sette (tie-break hariç) en az kaç sayıya ulaşınca seti kazanır?", options: ["15", "21", "25", "30"], a: 2 },
  { catKey: "duel_cat_gen", q: "Gökkuşağının en dış (en üst) şeridinde hangi renk yer alır?", options: ["Mor", "Mavi", "Yeşil", "Kırmızı"], a: 3 },
  { catKey: "duel_cat_sci", q: "Bukalemunlar öncelikli olarak neden renk değiştirir?", options: ["Sadece gizlenmek için", "Duygu durumu ve ısı kontrolü için", "Uyudukları için", "Acıktıkları için"], a: 1 },
  { catKey: "duel_cat_geo", q: "Machu Picchu antik kenti hangi ülkededir?", options: ["Meksika", "Şili", "Peru", "Kolombiya"], a: 2 },
  { catKey: "duel_cat_pop", q: "'Kürk Mantolu Madonna' romanının yazarı kimdir?", options: ["Sabahattin Ali", "Oğuz Atay", "Orhan Pamuk", "Ahmet Hamdi Tanpınar"], a: 0 },
];

// --- KİM DAHA ÇOK? (UYUM & İTİRAF) SORU BANKASI ---
const IKILEM_QUESTIONS = [
  "Kim sabah alarmı 5 kere erteleyip yine de geç kalır? ⏰",
  "Tartışmada haksız olduğunu anlasa bile kim son sözü söylemeye çalışır? 🗣️",
  "Zombi istilası çıksa kim ilk 10 dakikada elenir? 🧟",
  "Kim mesajı okuyup içinden cevap verip yazmayı tamamen unutur? 📱",
  "Issız bir adaya düşseniz kim liderliği ele alır? 🏝️",
  "Kim gece saat 02:00'de gizlice mutfağa atıştırmaya gider? 🍕",
  "Kim sürpriz saklamayı hiç beceremez ve hemen ağzından kaçırır? 🎁",
  "Kim film izlerken daha 15. dakikada uyuyakalır? 😴",
  "Kim alışverişe 'sadece bakacağım' diye girip poşetlerle çıkar? 🛍️",
  "Kim yol tarif ederken bile kaybolmayı başarır? 🧭",
  "Kim acıkınca bambaşka, sinirli bir insana dönüşür? 🍔",
  "Kim küstüğünde ilk gönül alan ve barışan taraf olur? 🫶",
  "Kim korku filminde en ufak seste yerinden sıçrar? 😱",
  "Kim telefonunun şarjını sürekli %1'de kullanır? 🪫",
  "Kim dışarı çıkmak için hazırlanırken en uzun süreyi harcar? 🪞",
  "Kim sosyal medyada eski fotoğrafları stalk'larken yanlışlıkla beğenir? 👀",
  "Kim piyango çıksa parayı 1 ayda bitirir? 💸",
  "Kim yemek seçme konusunda daha kaprislidir? 🍽️",
  "Kim gülmemesi gereken ciddi bir ortamda kahkaha krizine girer? 😂",
  "Kim araba kullanırken veya trafikte daha çok söylenir? 🚗",
  "Kim tatil planını dakika dakika Excel gibi yapan kişidir? 📋",
  "Kim bir sırrı mezara kadar saklayabilir? 🤫",
  "Kim yeni tanıştığı insanlarla 5 dakikada kırk yıllık dost olur? 🤝",
  "Kim üşengeçlik olimpiyatları olsa altın madalya alır? 🛋️",
  "Kim doğum günlerini ve özel tarihleri unutmaya daha yatkındır? 📅",
  "Kim mutfakta yemek yaparken ortalığı savaş alanına çevirir? 👨‍🍳",
  "Kim duygusal bir reklamda bile gözleri dolacak kadar romantiktir? 🥺",
  "Kim oyun kaybedince en çok mızıkçılık yapar? 🎮",
  "Kim mesajlaşırken tek kelimelik 'tmm / ok' cevabı atıp karşı tarafı çıldırtır? 💬",
  "Kim ünlü olma ihtimali en yüksek kişidir? 🌟",
  "Kim soğuk havada bile 'ben üşümüyorum' diye inat eder? 🥶",
  "Kim bir dizinin tüm sezonunu tek gecede bitirebilir? 📺",
  "Kim arkadaş grubunun en iyi tavsiye veren terapisti gibidir? 🧠",
  "Kim fotoğraf çekilirken 50 poz çekip sadece 1 tanesini beğenir? 📸",
  "Kim tehlikeli bir ekstrem sporu gözünü kırpmadan dener? 🪂",
  "Kim sipariş verirken menüye 20 dakika bakıp yine her zamankini söyler? 📜",
  "Kim küçük bir soğuk algınlığını bile ağır hastalık gibi yaşar? 🤒",
  "Kim hayvanları insanlardan daha çok sever? 🐾",
  "Kim spontane gece yarısı yolculuğuna anında 'hadi gidelim!' der? 🛣️",
  "Kim tartışma sonrası hiçbir şey olmamış gibi 'çay içelim mi?' diye gelir? ☕",
];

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

function resolveEffectivePlayerId(room, socket, data) {
  let pid = socket.userId;
  if (
    room &&
    room.passPlay &&
    data &&
    typeof data.passPlayActingAs === "string" &&
    data.passPlayActingAs === "passplay_" + socket.userId
  ) {
    pid = data.passPlayActingAs;
  }
  return pid;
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
    "emojiTimer",
    "duelloTimer",
    "ikilemTimer",
    "postGameTimer",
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
  if (Array.isArray(room.emojiHintTimers)) {
    room.emojiHintTimers.forEach((t) => clearTimeout(t));
    room.emojiHintTimers = [];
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
  onSafe(socket, "createRoom", (rawData, ack) => {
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
      // Emoji Tahmin specific
      emojiScores: {},
      emojiUsedIndices: [],
      emojiCurrentPuzzle: null,
      emojiRevealedIndices: [],
      emojiPersonalReveals: {},
      emojiBoostsLeft: {},
      emojiSolvedEntities: [],
      emojiHintTimers: [],
      emojiTimer: null,
      emojiSubTurn: "p1",
      _emojiRoundLocked: false,
      emojiLogs: [],
      // Hızlı Düello specific
      duelloScores: {},
      duelloUsedIndices: [],
      duelloCurrentQ: null,
      duelloAnswers: {},
      duelloJokers: {},
      duelloHiddenOptions: {},
      duelloDoubleActive: {},
      duelloStreaks: {},
      duelloLastResult: null,
      _duelloQuestionLocked: false,
      duelloTimer: null,
      // Kim Daha Çok? (İkilem) specific
      ikilemScores: {},
      ikilemMatchCounts: {},
      ikilemPickCounts: {},
      ikilemUsedIndices: [],
      ikilemCurrentQ: null,
      ikilemVotes: {},
      ikilemLastResult: null,
      _ikilemRoundLocked: false,
      ikilemTimer: null,
      // Interactive Rematch & Post-Game
      rematchVotes: new Set(),
      postGameTimer: null,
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
    if (typeof ack === "function") {
      try { ack({ ok: true, roomId }); } catch (e) {}
    }
  });

  // --- ODAYA KATILMA ---
  onSafe(socket, "joinRoom", (rawData, ack) => {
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
      if (typeof ack === "function") {
        try { ack({ ok: false, error: "room_not_found" }); } catch (e) {}
      }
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
      if (typeof ack === "function") {
        try { ack({ ok: true, roomId: cleanRoomId }); } catch (e) {}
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
    if (typeof ack === "function") {
      try { ack({ ok: true, roomId: cleanRoomId }); } catch (e) {}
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

    startRoomGame(room, socket);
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

  // --- LOBİ HAZIR / DÜRTME / HIZLI SOHBET / RÖVANŞ ---
  onSafe(socket, "toggleReady", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus !== "waiting") return;
    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) return;
    player.ready = !player.ready;
    emitLobbyUpdate(room.id);
    io.to(room.id).emit("playerReadyChanged", {
      playerId: pid,
      username: player.username,
      ready: player.ready,
    });
  });

  onSafe(socket, "sendNudge", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room) return;
    const now = Date.now();
    if (socket._lastNudgeAt && now - socket._lastNudgeAt < 3800) return;
    socket._lastNudgeAt = now;
    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) return;
    io.to(room.id).emit("nudgeReceived", {
      senderId: pid,
      username: player.username,
    });
  });

  onSafe(socket, "sendQuickChat", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room) return;
    const key = typeof data.key === "string" ? data.key.trim() : "";
    if (!QUICK_CHAT_KEYS.has(key)) return;
    const now = Date.now();
    if (socket._lastQuickChatAt && now - socket._lastQuickChatAt < 1200) return;
    socket._lastQuickChatAt = now;
    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) return;
    socket.to(room.id).emit("quickChatReceived", {
      key,
      senderId: pid,
      username: player.username,
    });
  });

  onSafe(socket, "requestRematch", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (!room || room.gameStatus === "playing") return;
    const pid = socket.userId;
    const player = findPlayerInRoom(room, pid);
    if (!player) return;

    if (isPlayerHost(room, pid)) {
      if (room.postGameTimer) {
        clearTimeout(room.postGameTimer);
        room.postGameTimer = null;
      }
      if (room.rematchVotes) room.rematchVotes.clear();
      io.to(room.id).emit("rematchStarting", { hostName: player.username });
      startRoomGame(room, socket);
      return;
    }

    if (!room.rematchVotes) room.rematchVotes = new Set();
    room.rematchVotes.add(pid);
    const activeHumans = getAllPlayersInRoom(room).filter(
      (p) => p && !p.disconnected && !String(p.id).startsWith("passplay_")
    );
    io.to(room.id).emit("rematchVoteUpdate", {
      playerId: pid,
      username: player.username,
      count: room.rematchVotes.size,
      total: Math.max(1, activeHumans.length),
    });
  });

  // --- EMOJİ TAHMİN OLAYLARI ---
  onSafe(socket, "emojiGuess", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "emojiTahmin" ||
      room._emojiRoundLocked ||
      !room.emojiCurrentPuzzle
    ) {
      return;
    }
    const pid = resolveEffectivePlayerId(room, socket, data);
    handleEmojiGuess(room, socket, pid, data.guess);
  });

  onSafe(socket, "emojiUseHint", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "emojiTahmin" ||
      room._emojiRoundLocked ||
      !room.emojiCurrentPuzzle
    ) {
      return;
    }
    const pid = resolveEffectivePlayerId(room, socket, data);
    handleEmojiPersonalHint(room, socket, pid);
  });

  // --- HIZLI DÜELLO OLAYLARI ---
  onSafe(socket, "duelloAnswer", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "duello" ||
      room._duelloQuestionLocked ||
      !room.duelloCurrentQ
    ) {
      return;
    }
    const pid = resolveEffectivePlayerId(room, socket, data);
    handleDuelloAnswer(room, socket, pid, data.choiceIndex);
  });

  onSafe(socket, "duelloUseJoker", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "duello" ||
      room._duelloQuestionLocked ||
      !room.duelloCurrentQ
    ) {
      return;
    }
    const pid = resolveEffectivePlayerId(room, socket, data);
    handleDuelloJoker(room, socket, pid, data.type);
  });

  // --- KİM DAHA ÇOK? (İKİLEM) OLAYLARI ---
  onSafe(socket, "ikilemVote", (rawData) => {
    const data = rawData && typeof rawData === "object" ? rawData : {};
    const room = getValidRoom(data.roomId);
    if (
      !room ||
      room.gameStatus !== "playing" ||
      room.gameType !== "ikilem" ||
      room._ikilemRoundLocked ||
      !room.ikilemCurrentQ
    ) {
      return;
    }
    const pid = resolveEffectivePlayerId(room, socket, data);
    handleIkilemVote(room, socket, pid, data.targetId);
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
  } else if (room.gameType === "emojiTahmin" && !room._emojiRoundLocked) {
    checkEmojiAllSolved(room);
  } else if (room.gameType === "duello" && !room._duelloQuestionLocked) {
    checkDuelloAllAnswered(room);
  } else if (room.gameType === "ikilem" && !room._ikilemRoundLocked) {
    checkIkilemAllVoted(room);
  }
}

function computeScoreboardSnapshot(room) {
  if (!room) return [];
  if (room.gameType === "emojiTahmin") {
    return buildEmojiLeaderboard(room);
  }
  if (room.gameType === "duello") {
    return buildDuelloLeaderboard(room);
  }
  if (room.gameType === "ikilem") {
    return buildIkilemLeaderboard(room);
  }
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
    return;
  }

  if (room.gameType === "emojiTahmin") {
    const pz = room.emojiCurrentPuzzle;
    const personal = (room.emojiPersonalReveals && room.emojiPersonalReveals[pid]) || [];
    const combinedRevealed = Array.from(
      new Set([...(room.emojiRevealedIndices || []), ...personal])
    );
    const entityId = getEmojiEntityIdForPlayer(room, pid);
    targetSocket.emit("roomStateSync", {
      ...base,
      emojiTahmin: pz
        ? {
            emojis: pz.emojis,
            catKey: pz.catKey,
            wordHint: buildMaskedWordHint(pz.answer, combinedRevealed),
            boostsLeft:
              room.emojiBoostsLeft && room.emojiBoostsLeft[pid] !== undefined
                ? room.emojiBoostsLeft[pid]
                : 2,
            alreadySolved: !!(
              entityId && (room.emojiSolvedEntities || []).includes(entityId)
            ),
            canPlay: !!entityId,
            subTurn: room.emojiSubTurn || "p1",
            logs: room.emojiLogs || [],
          }
        : null,
    });
    return;
  }

  if (room.gameType === "duello") {
    const q = room.duelloCurrentQ;
    const activeIds = getDuelloActiveContestantIds(room);
    const jokers = (room.duelloJokers && room.duelloJokers[pid]) || {
      fifty: true,
      double: true,
    };
    targetSocket.emit("roomStateSync", {
      ...base,
      duello: q
        ? {
            catKey: q.catKey,
            question: q.q,
            options: q.options,
            questionNo: room.currentRound,
            totalRounds: room.roundCount,
            canPlay: activeIds.includes(pid),
            myChoice:
              room.duelloAnswers && room.duelloAnswers[pid]
                ? room.duelloAnswers[pid].choiceIndex
                : null,
            hiddenIndices:
              (room.duelloHiddenOptions && room.duelloHiddenOptions[pid]) || [],
            doubleActive: !!(
              room.duelloDoubleActive && room.duelloDoubleActive[pid]
            ),
            jokers,
            streak: (room.duelloStreaks && room.duelloStreaks[pid]) || 0,
            lockedPlayerIds: Object.keys(room.duelloAnswers || {}),
            lastResult: room._duelloQuestionLocked
              ? room.duelloLastResult
              : null,
          }
        : null,
    });
    return;
  }

  if (room.gameType === "ikilem") {
    const candidates = getIkilemCandidatesForPlayer(room, pid);
    targetSocket.emit("roomStateSync", {
      ...base,
      ikilem: room.ikilemCurrentQ
        ? {
            question: room.ikilemCurrentQ,
            round: room.currentRound,
            totalRounds: room.roundCount,
            gameMode: room.gameMode,
            candidates,
            canPlay: candidates.length > 0 && isIkilemVoter(room, pid),
            myVote: (room.ikilemVotes && room.ikilemVotes[pid]) || null,
            votedPlayerIds: Object.keys(room.ikilemVotes || {}),
            compatibilityPct: getMyPairCompatibilityPct(room, pid),
            lastResult: room._ikilemRoundLocked ? room.ikilemLastResult : null,
          }
        : null,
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

  room.postGameTimer = scheduleRoomTimeout(room, () => {
    room.gameStatus = "waiting";
    emitBackToSelect(roomId);
  }, 5500);
}

// ============ OYUN BAŞLATMA MERKEZİ (startGame & Rövanş ortak) ============

function schedulePostGameReturn(room, delayMs = 6000) {
  if (!room) return;
  if (room.postGameTimer) clearTimeout(room.postGameTimer);
  room.postGameTimer = scheduleRoomTimeout(room, () => {
    room.postGameTimer = null;
    room.gameStatus = "waiting";
    emitBackToSelect(room.id);
  }, delayMs);
}

function startRoomGame(room, socket) {
  if (!room || room.gameStatus === "playing") return;
  const roomId = room.id;

  clearAllRoomTimers(room);
  if (room.rematchVotes) room.rematchVotes.clear();
  getAllPlayersInRoom(room).forEach((p) => {
    if (p) p.ready = false;
  });

  room.gameEpoch = (room.gameEpoch || 0) + 1;
  const epoch = room.gameEpoch;

  // --- IMPOSTER OYUNU ---
  if (room.gameType === "imposter") {
    if (room.gameMode !== "tek") {
      if (socket) socket.emit("gameError", serverT("imposter_tek", socket.lang));
      return;
    }
    const activePlayers = (room.players || []).filter((p) => !p.disconnected);
    if (activePlayers.length < 3) {
      if (socket) socket.emit("gameError", serverT("imposter_min3", socket.lang));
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

    scheduleRoomTimeout(room, () => startImposterRound(roomId), 1800, epoch);
    return;
  }

  // --- TEK MOD ---
  if (room.gameMode === "tek") {
    if (!isGameSupportedForMode(room.gameType, "tek")) {
      if (socket) socket.emit("gameError", serverT("tek_pictionary", socket.lang));
      return;
    }
    const activePlayers = (room.players || []).filter((p) => !p.disconnected);
    if (activePlayers.length < 2) {
      if (socket) socket.emit("gameError", serverT("min2_players", socket.lang));
      return;
    }

    if (room.gameType === "emojiTahmin") {
      initEmojiTahminGame(room, epoch);
      return;
    }
    if (room.gameType === "duello") {
      initDuelloGame(room, epoch);
      return;
    }
    if (room.gameType === "ikilem") {
      initIkilemGame(room, epoch);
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
        1800,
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
    scheduleRoomTimeout(room, () => startPictionaryRound(roomId), 1800, epoch);
    return;
  }

  // --- TAKIM MODU (Tabu / Emoji Tahmin / Hızlı Düello) ---
  if (room.gameMode === "team") {
    if (!isGameSupportedForMode(room.gameType, "team")) {
      if (socket) socket.emit("gameError", serverT("tek_pictionary", socket.lang));
      return;
    }
    if (
      (room.teamGroups || []).length < 2 ||
      room.teamGroups[0].players.length < 2 ||
      room.teamGroups[1].players.length < 2
    ) {
      if (socket) socket.emit("gameError", serverT("not_enough_teams", socket.lang));
      return;
    }

    (room.teamGroups || []).forEach((g) => {
      g.score = 0;
      g.describerIndex = 0;
    });

    if (room.gameType === "emojiTahmin") {
      initEmojiTahminGame(room, epoch);
      return;
    }
    if (room.gameType === "duello") {
      initDuelloGame(room, epoch);
      return;
    }

    room.gameStatus = "playing";
    room.currentRound = 1;
    room.currentTeamGroupIndex = 0;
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
    scheduleRoomTimeout(room, () => startTabuTurn(roomId), 1800, epoch);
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
    if (socket) socket.emit("gameError", serverT("not_enough_teams", socket.lang));
    return;
  }

  room.gameStatus = "playing";
  room.pairs = validPairs;
  room.currentPairIndex = 0;
  room.currentRound = 1;

  if (room.gameType === "emojiTahmin") {
    initEmojiTahminGame(room, epoch);
    return;
  }
  if (room.gameType === "duello") {
    initDuelloGame(room, epoch);
    return;
  }
  if (room.gameType === "ikilem") {
    initIkilemGame(room, epoch);
    return;
  }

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
    scheduleRoomTimeout(room, () => startPictionaryRound(roomId), 1800, epoch);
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
    scheduleRoomTimeout(room, () => startIsimSehirRound(roomId), 1800, epoch);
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
    scheduleRoomTimeout(room, () => startTabuTurn(roomId), 1800, epoch);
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
      1800,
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
    scheduleRoomTimeout(room, () => startTurn(roomId), 1800, epoch);
  }
}

// ============ 1) EMOJİ TAHMİN OYUN MOTORU ============

function getEmojiEntities(room) {
  if (!room) return [];
  if (room.gameMode === "tek") {
    return (room.players || []).map((p) => ({
      id: p.id,
      name: p.username,
      memberIds: [p.id],
    }));
  }
  if (room.gameMode === "team") {
    return (room.teamGroups || []).map((g) => ({
      id: `team_${g.id}`,
      name: g.name,
      memberIds: (g.players || []).map((p) => p.id),
    }));
  }
  if (room.gameMode === "duo" && room.pairs && room.pairs[0]) {
    const pair = room.pairs[0];
    return [
      { id: pair.p1.id, name: pair.p1.username, memberIds: [pair.p1.id] },
      { id: pair.p2.id, name: pair.p2.username, memberIds: [pair.p2.id] },
    ];
  }
  return (room.pairs || [])
    .filter((p) => !p.isEliminated)
    .map((p) => ({
      id: p.id,
      name: p.teamName,
      memberIds: [p.p1.id, p.p2.id],
    }));
}

function getEmojiEntityIdForPlayer(room, pid) {
  const ent = getEmojiEntities(room).find((e) => e.memberIds.includes(pid));
  return ent ? ent.id : null;
}

function buildEmojiLeaderboard(room) {
  return getEmojiEntities(room)
    .map((e) => ({
      id: e.id,
      name: e.name,
      score: (room.emojiScores && room.emojiScores[e.id]) || 0,
      eliminated: false,
    }))
    .sort((a, b) => b.score - a.score)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}

function initEmojiTahminGame(room, epoch) {
  const roomId = room.id;
  room.gameStatus = "playing";
  room.currentRound = 1;
  room.roundCount = room.roundCount || 6;
  room.roundTime = Math.max(15, room.roundTime || 25);
  room.emojiScores = {};
  room.emojiUsedIndices = [];
  room.emojiCurrentPuzzle = null;
  room.emojiRevealedIndices = [];
  room.emojiPersonalReveals = {};
  room.emojiBoostsLeft = {};
  room.emojiSolvedEntities = [];
  room.emojiLogs = [];
  room.emojiSubTurn = "p1";
  room._emojiRoundLocked = false;

  getEmojiEntities(room).forEach((e) => {
    room.emojiScores[e.id] = 0;
    e.memberIds.forEach((mid) => {
      room.emojiBoostsLeft[mid] = 2;
    });
  });

  io.to(roomId).emit("emojiStart", {
    roundCount: room.roundCount,
    roundTime: room.roundTime,
    gameMode: room.gameMode,
    passPlay: !!room.passPlay,
    serverNow: Date.now(),
  });
  io.to(roomId).emit("updateScoreboard", buildEmojiLeaderboard(room));
  scheduleRoomTimeout(room, () => startEmojiRound(roomId), 1500, epoch);
}

function pickNextEmojiPuzzle(room) {
  let available = EMOJI_PUZZLES.map((_, i) => i).filter(
    (i) => !room.emojiUsedIndices.includes(i)
  );
  if (available.length === 0) {
    room.emojiUsedIndices = [];
    available = EMOJI_PUZZLES.map((_, i) => i);
  }
  const idx = available[Math.floor(Math.random() * available.length)];
  room.emojiUsedIndices.push(idx);
  return EMOJI_PUZZLES[idx];
}

function startEmojiRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  if (room.currentRound > room.roundCount) {
    finishEmojiGame(roomId);
    return;
  }

  if (Array.isArray(room.emojiHintTimers)) {
    room.emojiHintTimers.forEach((t) => clearTimeout(t));
  }
  room.emojiHintTimers = [];
  room.emojiRevealedIndices = [];
  room.emojiPersonalReveals = {};
  room.emojiSolvedEntities = [];
  room._emojiRoundLocked = false;
  room.emojiRoundStartedAt = Date.now();

  const puzzle = pickNextEmojiPuzzle(room);
  room.emojiCurrentPuzzle = puzzle;

  const roundSec = room.roundTime || 25;
  room.phaseEndsAt = Date.now() + roundSec * 1000;
  const wordHint = buildMaskedWordHint(puzzle.answer, []);

  let activeTurnName = null;
  if (room.passPlay && room.pairs && room.pairs[0]) {
    const pair = room.pairs[0];
    activeTurnName =
      room.emojiSubTurn === "p2" ? pair.p2.username : pair.p1.username;
  }

  io.to(roomId).emit("emojiRoundStart", {
    round: room.currentRound,
    totalRounds: room.roundCount,
    roundTime: roundSec,
    emojis: puzzle.emojis,
    catKey: puzzle.catKey,
    wordHint,
    subTurn: room.emojiSubTurn || "p1",
    activeTurnName,
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
  });

  // Progressive automatic hints at 38% and 68% of round time
  const letterIndices = puzzle.answer
    .split("")
    .map((ch, idx) => (ch !== " " ? idx : -1))
    .filter((idx) => idx >= 0);

  if (letterIndices.length >= 4) {
    [0.38, 0.68].forEach((ratio) => {
      const hTimer = scheduleRoomTimeout(
        room,
        () => {
          if (room._emojiRoundLocked || room.emojiCurrentPuzzle !== puzzle) return;
          const unrevealed = letterIndices.filter(
            (i) => !room.emojiRevealedIndices.includes(i)
          );
          if (unrevealed.length <= 2) return;
          const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
          room.emojiRevealedIndices.push(pick);
          io.to(roomId).emit("emojiHintUpdate", {
            wordHint: buildMaskedWordHint(puzzle.answer, room.emojiRevealedIndices),
          });
        },
        Math.round(roundSec * 1000 * ratio)
      );
      if (hTimer) room.emojiHintTimers.push(hTimer);
    });
  }

  if (room.emojiTimer) clearTimeout(room.emojiTimer);
  room.emojiTimer = scheduleRoomTimeout(
    room,
    () => endEmojiRound(roomId),
    roundSec * 1000
  );
}

function normalizeGuessCompare(str) {
  return normalizeTurkishWord(str, 60)
    .replace(/[^A-Z0-9ÇĞİÖŞÜ ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function handleEmojiPersonalHint(room, socket, pid) {
  const entityId = getEmojiEntityIdForPlayer(room, pid);
  if (!entityId || (room.emojiSolvedEntities || []).includes(entityId)) return;
  const left =
    room.emojiBoostsLeft && room.emojiBoostsLeft[pid] !== undefined
      ? room.emojiBoostsLeft[pid]
      : 0;
  if (left <= 0) return;

  const ans = room.emojiCurrentPuzzle.answer;
  const personal = room.emojiPersonalReveals[pid] || [];
  const combined = new Set([...(room.emojiRevealedIndices || []), ...personal]);
  const unrevealed = ans
    .split("")
    .map((ch, idx) => (ch !== " " && !combined.has(idx) ? idx : -1))
    .filter((idx) => idx >= 0);
  if (unrevealed.length <= 1) return;

  const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
  personal.push(pick);
  room.emojiPersonalReveals[pid] = personal;
  room.emojiBoostsLeft[pid] = left - 1;

  const updatedCombined = Array.from(
    new Set([...(room.emojiRevealedIndices || []), ...personal])
  );
  socket.emit("emojiPersonalHint", {
    wordHint: buildMaskedWordHint(ans, updatedCombined),
    boostsLeft: room.emojiBoostsLeft[pid],
  });
}

function handleEmojiGuess(room, socket, pid, rawGuess) {
  const guess = normalizeGuessCompare(rawGuess);
  if (!guess) return;

  // Pass & Play: sadece sıradaki oyuncu tahmin edebilir
  if (room.passPlay && room.pairs && room.pairs[0]) {
    const expectedId =
      room.emojiSubTurn === "p2" ? room.pairs[0].p2.id : room.pairs[0].p1.id;
    if (pid !== expectedId) return;
  }

  const entityId = getEmojiEntityIdForPlayer(room, pid);
  if (!entityId) return;
  if (room.emojiSolvedEntities.includes(entityId)) return;

  const pz = room.emojiCurrentPuzzle;
  const targets = [pz.answer, ...(pz.aliases || [])].map(normalizeGuessCompare);

  const isExact = targets.includes(guess);
  if (!isExact) {
    const isClose = targets.some(
      (tStr) => tStr.length >= 4 && editDistance(guess, tStr) === 1
    );
    if (isClose) {
      socket.emit("emojiCloseGuess", { guess: sanitizeString(rawGuess, 40) });
    } else {
      socket.emit("emojiWrongGuess", { guess: sanitizeString(rawGuess, 40) });
    }
    return;
  }

  // Doğru tahmin!
  room.emojiSolvedEntities.push(entityId);
  const order = room.emojiSolvedEntities.length;
  const elapsedSec = (Date.now() - (room.emojiRoundStartedAt || Date.now())) / 1000;
  const lightning = elapsedSec <= 6.5;
  const basePts = order === 1 ? 3 : order === 2 ? 2 : 1;
  const totalPts = basePts + (lightning ? 1 : 0);

  room.emojiScores[entityId] = (room.emojiScores[entityId] || 0) + totalPts;
  if (room.gameMode === "team") {
    const g = (room.teamGroups || []).find((tg) => `team_${tg.id}` === entityId);
    if (g) g.score = room.emojiScores[entityId];
  }

  const player = findPlayerInRoom(room, pid);
  const ent = getEmojiEntities(room).find((e) => e.id === entityId);
  const logEntry = {
    solverName: player ? player.username : "Oyuncu",
    entityName: ent ? ent.name : "",
    points: totalPts,
    lightning,
    order,
  };
  room.emojiLogs = [logEntry, ...(room.emojiLogs || [])].slice(0, 15);

  io.to(room.id).emit("emojiCorrectGuess", {
    ...logEntry,
    playerId: pid,
    entityId,
    answerForSolver: room.passPlay ? pz.answer : undefined,
  });
  io.to(room.id).emit("updateScoreboard", buildEmojiLeaderboard(room));

  if (room.passPlay) {
    endEmojiRound(room.id);
    return;
  }

  checkEmojiAllSolved(room);
}

function checkEmojiAllSolved(room) {
  if (!room || room._emojiRoundLocked) return;
  const activeEntities = getEmojiEntities(room).filter((e) =>
    e.memberIds.some((mid) => {
      const pl = findPlayerInRoom(room, mid);
      return pl && !pl.disconnected;
    })
  );
  if (
    activeEntities.length > 0 &&
    activeEntities.every((e) => room.emojiSolvedEntities.includes(e.id))
  ) {
    endEmojiRound(room.id);
  }
}

function endEmojiRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room._emojiRoundLocked) return;
  room._emojiRoundLocked = true;

  if (room.emojiTimer) {
    clearTimeout(room.emojiTimer);
    room.emojiTimer = null;
  }
  if (Array.isArray(room.emojiHintTimers)) {
    room.emojiHintTimers.forEach((t) => clearTimeout(t));
    room.emojiHintTimers = [];
  }

  const pz = room.emojiCurrentPuzzle;
  io.to(roomId).emit("emojiRoundEnd", {
    answer: pz ? pz.answer : "",
    emojis: pz ? pz.emojis : "",
    solvedCount: (room.emojiSolvedEntities || []).length,
    leaderboard: buildEmojiLeaderboard(room),
  });

  // Pass & Play: P1 bittiyse aynı tur içinde P2'ye yeni emoji bulmacası ver
  if (room.passPlay && room.emojiSubTurn === "p1" && room.pairs && room.pairs[0]) {
    room.emojiSubTurn = "p2";
    scheduleRoomTimeout(room, () => {
      io.to(roomId).emit("emojiPassPlayHandover", {
        nextPlayerName: room.pairs[0].p2.username,
      });
      startEmojiRound(roomId);
    }, 2400);
    return;
  }

  room.emojiSubTurn = "p1";
  room.currentRound++;
  if (room.currentRound <= room.roundCount) {
    io.to(roomId).emit("roundChanged", room.currentRound);
    scheduleRoomTimeout(room, () => startEmojiRound(roomId), 2900);
  } else {
    scheduleRoomTimeout(room, () => finishEmojiGame(roomId), 2600);
  }
}

function finishEmojiGame(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  clearAllRoomTimers(room);
  room.gameStatus = "finished";

  const ranking = buildEmojiLeaderboard(room);
  const top = ranking[0] || null;
  io.to(roomId).emit("emojiGameOver", {
    winnerName: top ? top.name : "",
    winnerScore: top ? top.score : 0,
    ranking,
    canRematch: !room.passPlay,
  });

  schedulePostGameReturn(room, 7500);
}

// ============ 2) HIZLI DÜELLO (4 ŞIKLI BİLGİ ARENASI) MOTORU ============

function getDuelloActiveContestantIds(room) {
  if (!room) return [];
  if (room.gameMode === "tek") {
    return (room.players || []).filter((p) => !p.disconnected).map((p) => p.id);
  }
  if (room.gameMode === "team") {
    return (room.teamGroups || [])
      .flatMap((g) => g.players || [])
      .filter((p) => !p.disconnected)
      .map((p) => p.id);
  }
  return (room.pairs || [])
    .filter((pr) => !pr.isEliminated)
    .flatMap((pr) => [pr.p1, pr.p2])
    .filter((p) => p && !p.disconnected)
    .map((p) => p.id);
}

function getDuelloEntityForPlayer(room, pid) {
  if (room.gameMode === "tek") {
    const p = (room.players || []).find((pl) => pl.id === pid);
    return p ? { id: p.id, name: p.username } : null;
  }
  if (room.gameMode === "team") {
    const g = (room.teamGroups || []).find((tg) =>
      (tg.players || []).some((p) => p.id === pid)
    );
    return g ? { id: `team_${g.id}`, name: g.name, group: g } : null;
  }
  if (room.gameMode === "duo" && room.pairs && room.pairs[0]) {
    const pr = room.pairs[0];
    if (pr.p1.id === pid) return { id: pr.p1.id, name: pr.p1.username };
    if (pr.p2.id === pid) return { id: pr.p2.id, name: pr.p2.username };
    return null;
  }
  const pr = (room.pairs || []).find(
    (p) => !p.isEliminated && (p.p1.id === pid || p.p2.id === pid)
  );
  return pr ? { id: pr.id, name: pr.teamName } : null;
}

function buildDuelloLeaderboard(room) {
  let entities = [];
  if (room.gameMode === "tek") {
    entities = (room.players || []).map((p) => ({ id: p.id, name: p.username }));
  } else if (room.gameMode === "team") {
    entities = (room.teamGroups || []).map((g) => ({
      id: `team_${g.id}`,
      name: g.name,
    }));
  } else if (room.gameMode === "duo" && room.pairs && room.pairs[0]) {
    entities = [
      { id: room.pairs[0].p1.id, name: room.pairs[0].p1.username },
      { id: room.pairs[0].p2.id, name: room.pairs[0].p2.username },
    ];
  } else {
    entities = (room.pairs || []).map((p) => ({
      id: p.id,
      name: p.teamName,
      eliminated: !!p.isEliminated,
    }));
  }

  return entities
    .map((e) => ({
      id: e.id,
      name: e.name,
      score: (room.duelloScores && room.duelloScores[e.id]) || 0,
      eliminated: !!e.eliminated,
    }))
    .sort((a, b) => b.score - a.score)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}

function initDuelloGame(room, epoch) {
  const roomId = room.id;
  room.gameStatus = "playing";
  room.currentRound = 1;
  room.roundCount = room.roundCount || 7;
  room.roundTime = Math.max(10, Math.min(45, room.roundTime || 15));
  room.duelloScores = {};
  room.duelloUsedIndices = [];
  room.duelloCurrentQ = null;
  room.duelloAnswers = {};
  room.duelloJokers = {};
  room.duelloHiddenOptions = {};
  room.duelloDoubleActive = {};
  room.duelloStreaks = {};
  room.duelloLastResult = null;
  room._duelloQuestionLocked = false;

  buildDuelloLeaderboard(room).forEach((e) => {
    room.duelloScores[e.id] = 0;
  });
  getDuelloActiveContestantIds(room).forEach((pid) => {
    room.duelloJokers[pid] = { fifty: true, double: true };
    room.duelloStreaks[pid] = 0;
  });

  io.to(roomId).emit("duelloStart", {
    roundCount: room.roundCount,
    roundTime: room.roundTime,
    gameMode: room.gameMode,
    passPlay: !!room.passPlay,
    p1Name: room.passPlay && room.pairs[0] ? room.pairs[0].p1.username : null,
    p2Name: room.passPlay && room.pairs[0] ? room.pairs[0].p2.username : null,
    serverNow: Date.now(),
  });
  io.to(roomId).emit("updateScoreboard", buildDuelloLeaderboard(room));
  scheduleRoomTimeout(room, () => startDuelloQuestion(roomId), 1500, epoch);
}

function startDuelloQuestion(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  if (room.currentRound > room.roundCount) {
    finishDuelloGame(roomId);
    return;
  }

  let available = DUELLO_QUESTIONS.map((_, i) => i).filter(
    (i) => !room.duelloUsedIndices.includes(i)
  );
  if (available.length === 0) {
    room.duelloUsedIndices = [];
    available = DUELLO_QUESTIONS.map((_, i) => i);
  }
  const qIdx = available[Math.floor(Math.random() * available.length)];
  room.duelloUsedIndices.push(qIdx);
  const q = DUELLO_QUESTIONS[qIdx];

  room.duelloCurrentQ = q;
  room.duelloAnswers = {};
  room.duelloHiddenOptions = {};
  room.duelloDoubleActive = {};
  room.duelloLastResult = null;
  room._duelloQuestionLocked = false;
  room.duelloQuestionStartedAt = Date.now();

  const sec = room.roundTime || 15;
  room.phaseEndsAt = Date.now() + sec * 1000;

  io.to(roomId).emit("duelloQuestion", {
    questionNo: room.currentRound,
    totalRounds: room.roundCount,
    roundTime: sec,
    catKey: q.catKey,
    question: q.q,
    options: q.options,
    phaseEndsAt: room.phaseEndsAt,
    serverNow: Date.now(),
  });

  if (room.duelloTimer) clearTimeout(room.duelloTimer);
  room.duelloTimer = scheduleRoomTimeout(
    room,
    () => endDuelloQuestion(roomId),
    sec * 1000
  );
}

function handleDuelloJoker(room, socket, pid, type) {
  const activeIds = getDuelloActiveContestantIds(room);
  if (!activeIds.includes(pid)) return;
  if (room.duelloAnswers[pid] !== undefined) return;
  if (!room.duelloJokers[pid]) {
    room.duelloJokers[pid] = { fifty: true, double: true };
  }

  if (type === "fifty" && room.duelloJokers[pid].fifty) {
    room.duelloJokers[pid].fifty = false;
    const wrongIndices = [0, 1, 2, 3].filter(
      (idx) => idx !== room.duelloCurrentQ.a
    );
    // Shuffle and drop 2 wrong options
    wrongIndices.sort(() => Math.random() - 0.5);
    const hidden = wrongIndices.slice(0, 2);
    room.duelloHiddenOptions[pid] = hidden;
    socket.emit("duelloFiftyResult", {
      actorId: pid,
      hiddenIndices: hidden,
      jokers: room.duelloJokers[pid],
    });
  } else if (type === "double" && room.duelloJokers[pid].double) {
    room.duelloJokers[pid].double = false;
    room.duelloDoubleActive[pid] = true;
    const pl = findPlayerInRoom(room, pid);
    socket.emit("duelloJokerUpdated", {
      actorId: pid,
      jokers: room.duelloJokers[pid],
      doubleActive: true,
    });
    io.to(room.id).emit("duelloPlayerDoubled", {
      playerId: pid,
      username: pl ? pl.username : "Oyuncu",
    });
  }
}

function handleDuelloAnswer(room, socket, pid, rawChoice) {
  const choiceIndex = parseInt(rawChoice, 10);
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) return;
  const activeIds = getDuelloActiveContestantIds(room);
  if (!activeIds.includes(pid)) return;
  if (room.duelloAnswers[pid] !== undefined) return;

  room.duelloAnswers[pid] = {
    choiceIndex,
    answeredAt: Date.now(),
  };

  const pl = findPlayerInRoom(room, pid);
  const answeredCount = activeIds.filter(
    (id) => room.duelloAnswers[id] !== undefined
  ).length;

  io.to(room.id).emit("duelloPlayerLocked", {
    playerId: pid,
    username: pl ? pl.username : "Oyuncu",
    answeredCount,
    totalActive: activeIds.length,
  });

  // Pass & Play: P1 kilitledikten sonra P2 için süreyi tazele
  if (
    room.passPlay &&
    room.pairs &&
    room.pairs[0] &&
    pid === room.pairs[0].p1.id &&
    room.duelloAnswers[room.pairs[0].p2.id] === undefined
  ) {
    const extraMs = (room.roundTime + 12) * 1000;
    room.phaseEndsAt = Date.now() + extraMs;
    room.duelloQuestionStartedAt = Date.now();
    if (room.duelloTimer) clearTimeout(room.duelloTimer);
    room.duelloTimer = scheduleRoomTimeout(
      room,
      () => endDuelloQuestion(room.id),
      extraMs
    );
    socket.emit("duelloPassPlaySwitch", {
      nextPlayerName: room.pairs[0].p2.username,
      roundTime: room.roundTime,
      phaseEndsAt: room.phaseEndsAt,
      serverNow: Date.now(),
    });
    return;
  }

  checkDuelloAllAnswered(room);
}

function checkDuelloAllAnswered(room) {
  if (!room || room._duelloQuestionLocked) return;
  const activeIds = getDuelloActiveContestantIds(room);
  if (
    activeIds.length > 0 &&
    activeIds.every((id) => room.duelloAnswers[id] !== undefined)
  ) {
    endDuelloQuestion(room.id);
  }
}

function endDuelloQuestion(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room._duelloQuestionLocked) return;
  room._duelloQuestionLocked = true;

  if (room.duelloTimer) {
    clearTimeout(room.duelloTimer);
    room.duelloTimer = null;
  }

  const q = room.duelloCurrentQ;
  const correctIdx = q ? q.a : 0;
  const totalMs = Math.max(1000, (room.roundTime || 15) * 1000);
  const activeIds = getDuelloActiveContestantIds(room);
  const playerResults = [];

  activeIds.forEach((pid) => {
    const pl = findPlayerInRoom(room, pid);
    const ans = room.duelloAnswers[pid];
    const ent = getDuelloEntityForPlayer(room, pid);
    const doubled = !!(room.duelloDoubleActive && room.duelloDoubleActive[pid]);
    let delta = 0;
    let isCorrect = false;

    if (ans && ans.choiceIndex === correctIdx) {
      isCorrect = true;
      const elapsed = Math.max(
        0,
        (ans.answeredAt || Date.now()) - (room.duelloQuestionStartedAt || Date.now())
      );
      const speedBonus = Math.max(
        1,
        Math.min(10, Math.round(((totalMs - Math.min(totalMs, elapsed)) / totalMs) * 10))
      );
      room.duelloStreaks[pid] = (room.duelloStreaks[pid] || 0) + 1;
      const streakBonus = room.duelloStreaks[pid] >= 3 ? 3 : 0;
      delta = (10 + speedBonus + streakBonus) * (doubled ? 2 : 1);
    } else {
      room.duelloStreaks[pid] = 0;
      delta = doubled ? -5 : 0;
    }

    if (ent) {
      room.duelloScores[ent.id] = Math.max(
        0,
        (room.duelloScores[ent.id] || 0) + delta
      );
      if (ent.group) ent.group.score = room.duelloScores[ent.id];
    }

    playerResults.push({
      playerId: pid,
      username: pl ? pl.username : "Oyuncu",
      choiceIndex: ans ? ans.choiceIndex : null,
      isCorrect,
      doubled,
      streak: room.duelloStreaks[pid] || 0,
      delta,
    });
  });

  const leaderboard = buildDuelloLeaderboard(room);
  const resultPayload = {
    correctIndex: correctIdx,
    correctText: q && q.options ? q.options[correctIdx] : "",
    playerResults,
    scores: room.duelloScores,
    leaderboard,
  };
  room.duelloLastResult = resultPayload;

  io.to(roomId).emit("duelloResult", resultPayload);
  io.to(roomId).emit("updateScoreboard", leaderboard);

  room.currentRound++;
  if (room.currentRound <= room.roundCount) {
    scheduleRoomTimeout(room, () => startDuelloQuestion(roomId), 3600);
  } else {
    scheduleRoomTimeout(room, () => finishDuelloGame(roomId), 3600);
  }
}

function finishDuelloGame(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  clearAllRoomTimers(room);
  room.gameStatus = "finished";

  const ranking = buildDuelloLeaderboard(room);
  const top = ranking[0] || null;
  io.to(roomId).emit("duelloGameOver", {
    winnerName: top ? top.name : "",
    winnerScore: top ? top.score : 0,
    ranking,
    canRematch: !room.passPlay,
  });

  schedulePostGameReturn(room, 7500);
}

// ============ 3) KİM DAHA ÇOK? (İKİLEM & UYUM OYUNU) MOTORU ============

function isIkilemVoter(room, pid) {
  if (!room) return false;
  if (room.gameMode === "tek") {
    return (room.players || []).some((p) => p.id === pid);
  }
  return (room.pairs || []).some(
    (pr) => !pr.isEliminated && (pr.p1.id === pid || pr.p2.id === pid)
  );
}

function getIkilemCandidatesForPlayer(room, pid) {
  if (!room) return [];
  if (room.gameMode === "tek") {
    return (room.players || []).map((p) => ({
      id: p.id,
      username: p.username,
      gender: p.gender,
    }));
  }
  const myPair =
    (room.pairs || []).find(
      (pr) => !pr.isEliminated && (pr.p1.id === pid || pr.p2.id === pid)
    ) || (room.pairs || [])[0];
  if (!myPair) return [];
  return [
    { id: myPair.p1.id, username: myPair.p1.username, gender: myPair.p1.gender },
    { id: myPair.p2.id, username: myPair.p2.username, gender: myPair.p2.gender },
  ];
}

function getMyPairCompatibilityPct(room, pid) {
  if (!room || room.gameMode === "tek") return null;
  const pair =
    (room.pairs || []).find((pr) => pr.p1.id === pid || pr.p2.id === pid) ||
    (room.pairs || [])[0];
  if (!pair) return null;
  const completedRounds = Math.max(
    0,
    room._ikilemRoundLocked ? room.currentRound : room.currentRound - 1
  );
  if (completedRounds <= 0) return 100;
  const matches = (room.ikilemMatchCounts && room.ikilemMatchCounts[pair.id]) || 0;
  return Math.round((matches / completedRounds) * 100);
}

function buildIkilemLeaderboard(room) {
  if (room.gameMode === "tek") {
    return (room.players || [])
      .map((p) => ({
        id: p.id,
        name: p.username,
        score: (room.ikilemScores && room.ikilemScores[p.id]) || 0,
        eliminated: false,
      }))
      .sort((a, b) => b.score - a.score)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }
  return (room.pairs || [])
    .map((pr) => ({
      id: pr.id,
      name:
        room.gameMode === "duo"
          ? `${pr.p1.username} & ${pr.p2.username}`
          : pr.teamName,
      score: (room.ikilemScores && room.ikilemScores[pr.id]) || 0,
      eliminated: !!pr.isEliminated,
    }))
    .sort((a, b) => b.score - a.score)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));
}

function initIkilemGame(room, epoch) {
  const roomId = room.id;
  room.gameStatus = "playing";
  room.currentRound = 1;
  room.roundCount = room.roundCount || 7;
  room.roundTime = Math.max(10, Math.min(45, room.roundTime || 18));
  room.ikilemScores = {};
  room.ikilemMatchCounts = {};
  room.ikilemPickCounts = {};
  room.ikilemUsedIndices = [];
  room.ikilemCurrentQ = null;
  room.ikilemVotes = {};
  room.ikilemLastResult = null;
  room._ikilemRoundLocked = false;

  if (room.gameMode === "tek") {
    (room.players || []).forEach((p) => {
      room.ikilemScores[p.id] = 0;
      room.ikilemPickCounts[p.id] = 0;
    });
  } else {
    (room.pairs || []).forEach((pr) => {
      room.ikilemScores[pr.id] = 0;
      room.ikilemMatchCounts[pr.id] = 0;
      room.ikilemPickCounts[pr.p1.id] = 0;
      room.ikilemPickCounts[pr.p2.id] = 0;
    });
  }

  io.to(roomId).emit("ikilemStart", {
    roundCount: room.roundCount,
    roundTime: room.roundTime,
    gameMode: room.gameMode,
    passPlay: !!room.passPlay,
    serverNow: Date.now(),
  });
  io.to(roomId).emit("updateScoreboard", buildIkilemLeaderboard(room));
  scheduleRoomTimeout(room, () => startIkilemRound(roomId), 1400, epoch);
}

function startIkilemRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing") return;

  if (room.currentRound > room.roundCount) {
    finishIkilemGame(roomId);
    return;
  }

  let available = IKILEM_QUESTIONS.map((_, i) => i).filter(
    (i) => !room.ikilemUsedIndices.includes(i)
  );
  if (available.length === 0) {
    room.ikilemUsedIndices = [];
    available = IKILEM_QUESTIONS.map((_, i) => i);
  }
  const qIdx = available[Math.floor(Math.random() * available.length)];
  room.ikilemUsedIndices.push(qIdx);
  room.ikilemCurrentQ = IKILEM_QUESTIONS[qIdx];
  room.ikilemVotes = {};
  room.ikilemLastResult = null;
  room._ikilemRoundLocked = false;

  const sec = room.roundTime || 18;
  room.phaseEndsAt = Date.now() + sec * 1000;

  // Her oyuncuya kendi çiftinin (veya tek modda tüm odanın) aday kartlarını gönder
  getAllPlayersInRoom(room).forEach((pl) => {
    if (!pl || String(pl.id).startsWith("passplay_")) return;
    emitToPlayer(pl.id, "ikilemQuestion", {
      round: room.currentRound,
      totalRounds: room.roundCount,
      roundTime: sec,
      gameMode: room.gameMode,
      question: room.ikilemCurrentQ,
      candidates: getIkilemCandidatesForPlayer(room, pl.id),
      canPlay: isIkilemVoter(room, pl.id),
      compatibilityPct: getMyPairCompatibilityPct(room, pl.id),
      phaseEndsAt: room.phaseEndsAt,
      serverNow: Date.now(),
    });
  });

  if (room.ikilemTimer) clearTimeout(room.ikilemTimer);
  room.ikilemTimer = scheduleRoomTimeout(
    room,
    () => endIkilemRound(roomId),
    sec * 1000
  );
}

function handleIkilemVote(room, socket, pid, targetId) {
  if (!isIkilemVoter(room, pid)) return;
  if (room.ikilemVotes[pid] !== undefined) return;
  const candidates = getIkilemCandidatesForPlayer(room, pid);
  if (!candidates.some((c) => c.id === targetId)) return;

  room.ikilemVotes[pid] = targetId;
  room.ikilemPickCounts[targetId] = (room.ikilemPickCounts[targetId] || 0) + 1;

  const voter = findPlayerInRoom(room, pid);
  const activeVoters = getActiveIkilemVoterIds(room);
  const votedCount = activeVoters.filter(
    (id) => room.ikilemVotes[id] !== undefined
  ).length;

  io.to(room.id).emit("ikilemPlayerVoted", {
    playerId: pid,
    username: voter ? voter.username : "Oyuncu",
    votedCount,
    totalActive: activeVoters.length,
  });

  // Pass & Play: P1 oy verdikten sonra P2 için ekran kilidi geçişi
  if (
    room.passPlay &&
    room.pairs &&
    room.pairs[0] &&
    pid === room.pairs[0].p1.id &&
    room.ikilemVotes[room.pairs[0].p2.id] === undefined
  ) {
    const extraMs = (room.roundTime + 12) * 1000;
    room.phaseEndsAt = Date.now() + extraMs;
    if (room.ikilemTimer) clearTimeout(room.ikilemTimer);
    room.ikilemTimer = scheduleRoomTimeout(
      room,
      () => endIkilemRound(room.id),
      extraMs
    );
    socket.emit("ikilemPassPlaySwitch", {
      nextPlayerName: room.pairs[0].p2.username,
      roundTime: room.roundTime,
      phaseEndsAt: room.phaseEndsAt,
      serverNow: Date.now(),
    });
    return;
  }

  checkIkilemAllVoted(room);
}

function getActiveIkilemVoterIds(room) {
  if (room.gameMode === "tek") {
    return (room.players || []).filter((p) => !p.disconnected).map((p) => p.id);
  }
  return (room.pairs || [])
    .filter((pr) => !pr.isEliminated)
    .flatMap((pr) => [pr.p1, pr.p2])
    .filter((p) => p && !p.disconnected)
    .map((p) => p.id);
}

function checkIkilemAllVoted(room) {
  if (!room || room._ikilemRoundLocked) return;
  const activeVoters = getActiveIkilemVoterIds(room);
  if (
    activeVoters.length > 0 &&
    activeVoters.every((id) => room.ikilemVotes[id] !== undefined)
  ) {
    endIkilemRound(room.id);
  }
}

function endIkilemRound(roomId) {
  const room = rooms[roomId];
  if (!room || room.gameStatus !== "playing" || room._ikilemRoundLocked) return;
  room._ikilemRoundLocked = true;

  if (room.ikilemTimer) {
    clearTimeout(room.ikilemTimer);
    room.ikilemTimer = null;
  }

  let resultPayload = null;

  if (room.gameMode === "tek") {
    const counts = {};
    (room.players || []).forEach((p) => {
      counts[p.id] = 0;
    });
    Object.values(room.ikilemVotes || {}).forEach((tid) => {
      if (counts[tid] !== undefined) counts[tid]++;
    });
    const maxVotes = Math.max(0, ...Object.values(counts));
    const topIds =
      maxVotes > 0
        ? Object.keys(counts).filter((id) => counts[id] === maxVotes)
        : [];

    (room.players || []).forEach((p) => {
      const myTarget = room.ikilemVotes[p.id];
      if (myTarget && topIds.includes(myTarget)) {
        room.ikilemScores[p.id] = (room.ikilemScores[p.id] || 0) + 2;
      }
    });

    resultPayload = {
      gameMode: "tek",
      question: room.ikilemCurrentQ,
      topIds,
      voteBreakdown: (room.players || []).map((p) => ({
        id: p.id,
        username: p.username,
        votesReceived: counts[p.id] || 0,
        votedForName:
          ((room.players || []).find((x) => x.id === room.ikilemVotes[p.id]) || {})
            .username || "—",
      })),
      leaderboard: buildIkilemLeaderboard(room),
    };
  } else {
    const pairResults = (room.pairs || [])
      .filter((pr) => !pr.isEliminated)
      .map((pr) => {
        const v1 = room.ikilemVotes[pr.p1.id] || null;
        const v2 = room.ikilemVotes[pr.p2.id] || null;
        const matched = !!(v1 && v2 && v1 === v2);
        if (matched) {
          room.ikilemScores[pr.id] = (room.ikilemScores[pr.id] || 0) + 2;
          room.ikilemMatchCounts[pr.id] =
            (room.ikilemMatchCounts[pr.id] || 0) + 1;
        }
        const nameFor = (id) =>
          id === pr.p1.id
            ? pr.p1.username
            : id === pr.p2.id
              ? pr.p2.username
              : "—";
        const pct = Math.round(
          (((room.ikilemMatchCounts && room.ikilemMatchCounts[pr.id]) || 0) /
            Math.max(1, room.currentRound)) *
            100
        );
        return {
          pairId: pr.id,
          teamName: pr.teamName,
          p1Name: pr.p1.username,
          p2Name: pr.p2.username,
          p1Picked: nameFor(v1),
          p2Picked: nameFor(v2),
          matched,
          chosenName: matched ? nameFor(v1) : null,
          compatibilityPct: pct,
        };
      });

    resultPayload = {
      gameMode: room.gameMode,
      question: room.ikilemCurrentQ,
      pairResults,
      leaderboard: buildIkilemLeaderboard(room),
    };
  }

  room.ikilemLastResult = resultPayload;
  io.to(roomId).emit("ikilemResult", resultPayload);
  io.to(roomId).emit("updateScoreboard", resultPayload.leaderboard);

  room.currentRound++;
  if (room.currentRound <= room.roundCount) {
    scheduleRoomTimeout(room, () => startIkilemRound(roomId), 3700);
  } else {
    scheduleRoomTimeout(room, () => finishIkilemGame(roomId), 3700);
  }
}

function finishIkilemGame(roomId) {
  const room = rooms[roomId];
  if (!room) return;
  clearAllRoomTimers(room);
  room.gameStatus = "finished";

  const ranking = buildIkilemLeaderboard(room);
  const top = ranking[0] || null;
  let pairCompat = null;
  if (room.gameMode !== "tek" && room.pairs && room.pairs[0]) {
    const pr = room.pairs.find((p) => p.id === (top && top.id)) || room.pairs[0];
    pairCompat = Math.round(
      (((room.ikilemMatchCounts && room.ikilemMatchCounts[pr.id]) || 0) /
        Math.max(1, room.roundCount)) *
        100
    );
  }

  io.to(roomId).emit("ikilemGameOver", {
    gameMode: room.gameMode,
    winnerName: top ? top.name : "",
    winnerScore: top ? top.score : 0,
    compatibilityPct: pairCompat,
    ranking,
    canRematch: !room.passPlay,
  });

  schedulePostGameReturn(room, 7500);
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

    if (
      room.gameType === "emojiTahmin" ||
      room.gameType === "duello" ||
      room.gameType === "ikilem"
    ) {
      if (!room.players || room.players.length < 2) {
        abortActiveGameToLobby(room, "not_enough_players_continue");
        return;
      }
      checkQuorumOnPlayerDisconnect(room);
      return;
    }
  }

  // 2) TAKIM MODU (Tabu / Emoji Tahmin / Hızlı Düello)
  if (room.gameMode === "team") {
    const g0 = (room.teamGroups && room.teamGroups[0]?.players.length) || 0;
    const g1 = (room.teamGroups && room.teamGroups[1]?.players.length) || 0;
    if (g0 < 2 || g1 < 2) {
      abortActiveGameToLobby(room, "not_enough_players_continue");
      return;
    }
    if (room.gameType === "tabu" && removedPid === room.tabuDescriberId) {
      endTabuTurn(roomId);
    } else {
      checkQuorumOnPlayerDisconnect(room);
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
  }
  if (
    room.gameType === "bilBakalim" ||
    room.gameType === "emojiTahmin" ||
    room.gameType === "duello" ||
    room.gameType === "ikilem"
  ) {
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
  const digitResults = new Array(dc).fill("gray");
  const remainingTargetCounts = {};
  let greens = 0;

  // 1. Aşama: Doğru yerdeki rakamları (yeşil) işaretle ve kalan hedef rakam frekanslarını say
  for (let i = 0; i < dc; i++) {
    if (guessDigits[i] === targetDigits[i]) {
      digitResults[i] = "green";
      greens++;
    } else {
      const td = targetDigits[i];
      remainingTargetCounts[td] = (remainingTargetCounts[td] || 0) + 1;
    }
  }

  // 2. Aşama: Doğru rakam ama yanlış yer (sarı) kontrolü
  for (let i = 0; i < dc; i++) {
    if (digitResults[i] === "green") continue;
    const gd = guessDigits[i];
    if (remainingTargetCounts[gd] > 0) {
      digitResults[i] = "yellow";
      remainingTargetCounts[gd]--;
    }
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
    ready: !!p.ready,
    disconnected: !!p.disconnected,
  };
}

function emitBackToSelect(roomId) {
  const room = rooms[roomId];
  if (!room) return;

  clearAllRoomTimers(room);
  room.gameEpoch = (room.gameEpoch || 0) + 1;
  room.gameStatus = "waiting";
  if (room.rematchVotes) room.rematchVotes.clear();
  getAllPlayersInRoom(room).forEach((p) => {
    if (p) p.ready = false;
  });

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
