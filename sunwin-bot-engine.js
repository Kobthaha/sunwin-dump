(function (global) {
  'use strict';

  var STORAGE_KEY = 'sunwin_bots_v1';
  var LOCK_KEY = 'sunwin_bots_lock_v1';
  var EVENT_NAME = 'sunwin-bots-change';
  var VERSION = 1;
  var LOCK_TTL_MS = 4500;
  var LOOP_MS = 350;
  var TICK_BASE_MS = 2200;
  var FEED_LIMIT = 40;
  var CHAT_LIMIT = 30;
  var MAX_BALANCE = 999999999999;

  var TAB_ID = 'tab_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var lastTickAt = 0;

  var BOT_NAMES = [
    'TuanPro92', 'MinhGamer', 'LuckyBoy88', 'BaDaoSG', 'CoBaMienTay', 'AnhTuLoDe',
    'BeMapOfficial', 'HaiPhong86', 'QuangVip', 'LongSatThu', 'MitTo', 'HoangTuBai',
    'CauCa', 'ThanhCuoc', 'SoiGia', 'RuaVang', 'PhongDoc', 'TrumCuoi', 'DaiGiaSG',
    'KhoaTaiXiu', 'YenNhi99', 'BinZin', 'TyCon', 'DeMen', 'CaMap', 'SuTuBac',
    'MeoMun', 'RongCon', 'BuomDem', 'DoLa97', 'ChiHai', 'OngBaChu', 'TieuLong',
    'BatTu', 'SaoBang', 'HoangLong', 'KimNgan', 'BinhGold', 'TuanAnh', 'ManhHung'
  ];

  var GAMES = [
    { name: 'Tài Xỉu', weight: 22 },
    { name: 'Bầu Cua', weight: 15 },
    { name: 'Xóc Đĩa', weight: 12 },
    { name: 'Sicbo', weight: 10 },
    { name: 'Rồng Hổ', weight: 9 },
    { name: 'Nổ Hũ', weight: 10 },
    { name: 'Baccarat', weight: 8 },
    { name: 'Bắn Cá', weight: 6 },
    { name: 'Aviator', weight: 4 },
    { name: 'Tiến Lên', weight: 2 },
    { name: 'Poker', weight: 2 }
  ];

  var WIN_TABLE = [
    { mult: 1.2, weight: 0.38 },
    { mult: 1.5, weight: 0.26 },
    { mult: 2, weight: 0.18 },
    { mult: 3, weight: 0.09 },
    { mult: 5, weight: 0.05 },
    { mult: 8, weight: 0.025 },
    { mult: 15, weight: 0.01 },
    { mult: 30, weight: 0.004 },
    { mult: 100, weight: 0.001 },
    { mult: 500, weight: 0.0002 }
  ];
  var WIN_CHANCE = 0.38;

  var CHAT_LINES = [
    'Vừa vào bàn {game}, ai theo không?',
    'Hôm nay đỏ quá anh em ơi',
    'Nổ {game} rồi, vào húp nào',
    'Ai chỉ cách chơi {game} với',
    'Vừa thắng {amount} ở {game}, phê thật',
    'Tài xỉu nay về Tài liên tục',
    'Có ai chơi {game} không?',
    'Chúc cả nhà đỏ như son',
    'Bầu cua hôm nay bị nhà cái úp rồi',
    'Baccarat cửa Banker đang ăn đậm',
    'Mới vào game, cả nhà chỉ giáo thêm',
    'Xóc đĩa nay lệch hẳn một bên',
    'Nổ hũ liên tiếp, tay này đang son',
    'Dealer xinh quá trời luôn',
    'Vào {game} kiếm chút tiền cà phê nào'
  ];

  function now() { return Date.now(); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function makeId(prefix) { return prefix + '_' + Math.random().toString(36).slice(2, 8) + now().toString(36).slice(-4); }
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function round10k(value) { return Math.round(value / 10000) * 10000; }

  function normalizeBalance(value) {
    var n = Math.round(Number(value));
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(n, MAX_BALANCE);
  }

  function formatNumber(value) {
    var n = Math.round(Number(value) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatMoney(value) {
    return formatNumber(value) + ' ₫';
  }

  function pickGame() {
    var total = 0;
    var i;
    for (i = 0; i < GAMES.length; i++) total += GAMES[i].weight;
    var roll = Math.random() * total;
    for (i = 0; i < GAMES.length; i++) {
      roll -= GAMES[i].weight;
      if (roll <= 0) return GAMES[i].name;
    }
    return GAMES[0].name;
  }

  function rollWinMultiplier() {
    if (Math.random() >= WIN_CHANCE) return 0;
    var total = 0;
    var i;
    for (i = 0; i < WIN_TABLE.length; i++) total += WIN_TABLE[i].weight;
    var roll = Math.random() * total;
    for (i = 0; i < WIN_TABLE.length; i++) {
      roll -= WIN_TABLE[i].weight;
      if (roll <= 0) return WIN_TABLE[i].mult;
    }
    return 1.2;
  }

  function uniqueBotName(bots, base) {
    var taken = {};
    bots.forEach(function (bot) { taken[bot.name.toLowerCase()] = true; });
    var candidate = String(base || pick(BOT_NAMES)).slice(0, 24);
    var tries = 0;
    while (taken[candidate.toLowerCase()] && tries < 200) {
      tries += 1;
      candidate = (String(base || pick(BOT_NAMES)).slice(0, 20)) + tries;
    }
    return candidate;
  }

  function newBot(name, t) {
    var balance = round10k(rand(1500000, 320000000));
    return {
      id: makeId('bot'),
      name: name,
      game: pickGame(),
      balance: balance,
      bet: round10k(rand(100000, 2500000)),
      wins: randInt(3, 40),
      losses: randInt(3, 40),
      bets: 0,
      lastWin: 0,
      status: 'Đang chơi',
      lastAt: t,
      createdAt: t
    };
  }

  function computeOnline(base, t) {
    var b = clamp(Number(base) || 1280, 10, 999999);
    var wave = Math.sin(t / 45000) * 0.06 + Math.sin(t / 13000 + 1.3) * 0.025;
    return Math.max(1, Math.round(b * (1 + wave) + rand(-b * 0.012, b * 0.012)));
  }

  function seedFeed(bots, t) {
    var feed = [];
    var kinds = ['Tài Xỉu', 'Bầu Cua', 'Nổ Hũ', 'Sicbo', 'Xóc Đĩa', 'Baccarat'];
    for (var i = 0; i < 7; i++) {
      var bot = bots[randInt(0, bots.length - 1)];
      var mult = pick([1.5, 2, 2, 3, 5, 8, 15, 30]);
      var amount = round10k(rand(350000, 28000000));
      feed.push({
        id: makeId('f'),
        at: t - (i + 1) * randInt(25000, 160000),
        name: bot.name,
        game: kinds[i % kinds.length],
        amount: amount,
        mult: mult,
        kind: 'win'
      });
    }
    return feed;
  }

  function seedChat(bots, t) {
    var chat = [];
    for (var i = 0; i < 4; i++) {
      var bot = bots[randInt(0, bots.length - 1)];
      var line = pick(CHAT_LINES)
        .replace('{game}', pickGame())
        .replace('{amount}', formatMoney(round10k(rand(500000, 9000000))));
      chat.push({ id: makeId('c'), at: t - (i + 1) * randInt(30000, 140000), name: bot.name, text: line });
    }
    return chat;
  }

  function seedState(overrides) {
    var t = now();
    var opts = overrides || {};
    var names = BOT_NAMES.slice();
    for (var i = names.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = names[i];
      names[i] = names[j];
      names[j] = tmp;
    }
    var botCount = clamp(opts.botCount || 26, 6, 40);
    var bots = [];
    for (var k = 0; k < botCount; k++) bots.push(newBot(names[k], t));
    var onlineBase = clamp(opts.onlineBase || 1280, 10, 999999);
    return {
      version: VERSION,
      enabled: true,
      speed: 1,
      onlineBase: onlineBase,
      online: computeOnline(onlineBase, t),
      seq: 1,
      startedAt: t,
      updatedAt: t,
      stats: { rounds: 0, wagered: 0, paid: 0 },
      jackpot: { amount: 1245800000, hits: 0, updatedAt: t },
      bots: bots,
      feed: seedFeed(bots, t),
      chat: seedChat(bots, t)
    };
  }

  function isValidState(state) {
    return !!(state && typeof state === 'object' && state.version === VERSION &&
      Array.isArray(state.bots) && state.bots.length > 0 &&
      Array.isArray(state.feed) && Array.isArray(state.chat) &&
      state.stats && state.jackpot);
  }

  function readState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return isValidState(parsed) ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function writeState(next) {
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (err) { /* in-memory fallback */ }
  }

  var state = readState();
  if (!state) {
    state = seedState();
    writeState(state);
  }

  function notify() {
    try { global.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: clone(state) })); } catch (err) { /* CustomEvent unavailable */ }
  }

  function reloadFromStorage() {
    var fresh = readState();
    if (fresh) {
      state = fresh;
      notify();
    }
  }

  global.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY && event.newValue) reloadFromStorage();
  });

  function mutate(mutator) {
    var latest = readState();
    if (latest) state = latest;
    var next = clone(state);
    var t = now();
    mutator(next, t);
    next.updatedAt = t;
    state = next;
    writeState(next);
    notify();
    return clone(state);
  }

  function feedEntry(next, data, t) {
    next.feed.unshift({
      id: makeId('f'),
      at: t,
      name: data.name,
      game: data.game,
      amount: Math.round(data.amount || 0),
      mult: data.mult || 0,
      kind: data.kind || 'win'
    });
    if (next.feed.length > FEED_LIMIT) next.feed.length = FEED_LIMIT;
  }

  function chatEntry(next, name, text, t) {
    next.chat.unshift({ id: makeId('c'), at: t, name: name, text: String(text).slice(0, 180) });
    if (next.chat.length > CHAT_LIMIT) next.chat.length = CHAT_LIMIT;
  }

  function simulate(next, t) {
    next.seq = (next.seq || 0) + 1;
    next.online = computeOnline(next.onlineBase, t);

    var jackpot = next.jackpot;
    jackpot.amount = Math.round((jackpot.amount || 0) + rand(25000, 180000));
    jackpot.updatedAt = t;
    if (jackpot.amount > 2500000000 || Math.random() < 0.0012) {
      var lucky = pick(next.bots);
      var prize = jackpot.amount;
      lucky.balance = normalizeBalance(lucky.balance + prize);
      lucky.lastWin = prize;
      lucky.wins += 1;
      lucky.lastAt = t;
      lucky.status = 'Vừa nổ jackpot';
      next.stats.paid += prize;
      feedEntry(next, { name: lucky.name, game: 'Jackpot', amount: prize, mult: 0, kind: 'jackpot' }, t);
      chatEntry(next, lucky.name, 'Vừa nổ JACKPOT ' + formatMoney(prize) + '! Cảm ơn Sunwin', t);
      next.jackpot = { amount: round10k(rand(450000000, 900000000)), hits: (jackpot.hits || 0) + 1, updatedAt: t };
    }

    var actions = Math.random() < 0.45 ? 2 : 1;
    for (var i = 0; i < actions; i++) {
      var bot = pick(next.bots);
      if (!bot) continue;
      var game = Math.random() < 0.7 ? bot.game : pickGame();
      var bet = round10k(clamp(bot.bet * rand(0.6, 1.6), 50000, 15000000));
      if (bet < 50000) bet = 50000;
      if (bot.balance < bet) {
        bot.balance = normalizeBalance(bot.balance + round10k(rand(5000000, 40000000)));
      }
      bot.balance = normalizeBalance(bot.balance - bet);
      bot.bet = bet;
      bot.game = game;
      bot.bets = (bot.bets || 0) + 1;
      bot.lastAt = t;
      next.stats.rounds += 1;
      next.stats.wagered += bet;

      var mult = rollWinMultiplier();
      if (mult > 0) {
        var payout = Math.round(bet * mult);
        bot.balance = normalizeBalance(bot.balance + payout);
        bot.wins += 1;
        bot.lastWin = payout;
        bot.status = 'Vừa thắng ' + formatNumber(payout) + ' ₫';
        next.stats.paid += payout;
        feedEntry(next, { name: bot.name, game: game, amount: payout, mult: mult, kind: 'win' }, t);
        if (mult >= 15) {
          chatEntry(next, bot.name, 'Vừa nổ ' + mult + 'x ở ' + game + ' — ' + formatMoney(payout), t);
        }
      } else {
        bot.losses += 1;
        bot.lastWin = 0;
        bot.status = 'Đang cược ' + formatNumber(bet) + ' ₫';
      }
    }

    if (Math.random() < 0.16) {
      var talker = pick(next.bots);
      var line = pick(CHAT_LINES)
        .replace('{game}', pickGame())
        .replace('{amount}', formatMoney(round10k(rand(500000, 12000000))));
      chatEntry(next, talker.name, line, t);
    }
  }

  function doTick() {
    if (!state.enabled) return;
    mutate(function (next, t) { simulate(next, t); });
  }

  function isLeader() {
    var t = now();
    try {
      var raw = global.localStorage.getItem(LOCK_KEY);
      if (raw) {
        var lock = JSON.parse(raw);
        if (lock && lock.tabId !== TAB_ID && (t - lock.at) < LOCK_TTL_MS) return false;
      }
      global.localStorage.setItem(LOCK_KEY, JSON.stringify({ tabId: TAB_ID, at: t }));
      return true;
    } catch (err) {
      return true;
    }
  }

  function intervalForSpeed() {
    var speed = clamp(Number(state.speed) || 1, 0.25, 8);
    return Math.max(180, Math.round(TICK_BASE_MS / speed));
  }

  setInterval(function () {
    if (!state.enabled) return;
    if (!isLeader()) return;
    var t = now();
    if (t - lastTickAt < intervalForSpeed()) return;
    lastTickAt = t;
    try { doTick(); } catch (err) { /* keep loop alive */ }
  }, LOOP_MS);

  function pushWinEvent() {
    return mutate(function (next, t) {
      var bot = pick(next.bots);
      var amount = round10k(rand(8000000, 180000000));
      bot.balance = normalizeBalance(bot.balance + amount);
      bot.wins += 1;
      bot.lastWin = amount;
      bot.lastAt = t;
      bot.status = 'Vừa thắng ' + formatNumber(amount) + ' ₫';
      next.stats.paid += amount;
      feedEntry(next, { name: bot.name, game: bot.game || pickGame(), amount: amount, mult: Math.max(2, Math.round(amount / Math.max(1, bot.bet))), kind: 'win' }, t);
      chatEntry(next, bot.name, 'Vừa thắng lớn ' + formatMoney(amount) + ' ở ' + (bot.game || 'Tài Xỉu') + '!', t);
    });
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    EVENT_NAME: EVENT_NAME,
    getState: function () { return clone(state); },
    getOnline: function () { return state.online; },
    getFeed: function (limit) { return clone(state.feed.slice(0, limit || 12)); },
    getChat: function (limit) { return clone(state.chat.slice(0, limit || 12)); },
    subscribe: function (callback) {
      var handler = function (event) { if (event.type === EVENT_NAME) callback(api.getState()); };
      global.addEventListener(EVENT_NAME, handler);
      return function () { global.removeEventListener(EVENT_NAME, handler); };
    },
    tick: function () { doTick(); return api.getState(); },
    setEnabled: function (value) {
      return mutate(function (next) { next.enabled = !!value; });
    },
    setSpeed: function (value) {
      var speed = Number(value);
      if (!isFinite(speed)) speed = 1;
      speed = clamp(speed, 0.25, 8);
      return mutate(function (next) { next.speed = speed; });
    },
    setOnlineBase: function (value) {
      var base = Math.round(Number(value));
      if (!isFinite(base)) base = 1280;
      base = clamp(base, 10, 999999);
      return mutate(function (next, t) {
        next.onlineBase = base;
        next.online = computeOnline(base, t);
      });
    },
    reset: function () {
      var fresh = seedState({ onlineBase: state.onlineBase, botCount: state.bots.length });
      fresh.enabled = state.enabled;
      fresh.speed = state.speed;
      fresh.updatedAt = now();
      state = fresh;
      writeState(fresh);
      notify();
      return clone(fresh);
    },
    addBot: function (name) {
      return mutate(function (next, t) {
        if (next.bots.length >= 80) return;
        var botName = uniqueBotName(next.bots, name);
        var bot = newBot(botName, t);
        next.bots.push(bot);
        chatEntry(next, bot.name, 'Xin chào cả nhà, mình mới vào bàn ' + bot.game, t);
      });
    },
    removeBot: function (id) {
      return mutate(function (next) {
        if (next.bots.length <= 3) return;
        next.bots = next.bots.filter(function (bot) { return bot.id !== id; });
      });
    },
    updateBot: function (id, patch) {
      return mutate(function (next) {
        var bot = next.bots.find(function (item) { return item.id === id; });
        if (!bot || !patch) return;
        if (patch.balance != null) bot.balance = normalizeBalance(patch.balance);
        if (patch.game) bot.game = String(patch.game).slice(0, 30);
        if (patch.bet != null) bot.bet = round10k(clamp(Number(patch.bet) || 50000, 50000, 15000000));
        if (patch.status) bot.status = String(patch.status).slice(0, 60);
        bot.lastAt = now();
      });
    },
    adjustBotBalance: function (id, delta) {
      return mutate(function (next) {
        var bot = next.bots.find(function (item) { return item.id === id; });
        if (!bot) return;
        bot.balance = normalizeBalance(bot.balance + Number(delta));
        bot.lastAt = now();
      });
    },
    pushChat: function (name, text) {
      return mutate(function (next, t) { chatEntry(next, name || pick(next.bots).name, text, t); });
    },
    pushWinEvent: pushWinEvent,
    formatNumber: formatNumber,
    formatMoney: formatMoney,
    formatTime: function (ts) {
      try {
        var d = new Date(ts);
        var pad = function (n) { return n < 10 ? '0' + n : String(n); };
        return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      } catch (err) { return ''; }
    }
  };

  global.SunwinBots = api;
})(window);
