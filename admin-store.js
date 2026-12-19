(function (global) {
  'use strict';

  var STORAGE_KEY = 'sunwin_admin_store_v1';
  var EVENT_NAME = 'sunwin-admin-change';
  var MAX_BALANCE = 999999999999;
  var ADMIN_SEED_BALANCE = 500000000;
  var REGISTER_BONUS = 5000000;

  function now() {
    return Date.now();
  }

  function makeId(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 10) + now().toString(36).slice(-4);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeUsername(value) {
    return String(value == null ? '' : value).trim().toLowerCase();
  }

  function normalizeBalance(value) {
    if (value === '' || value == null) return null;
    var n = Number(String(value).replace(/[^0-9.-]/g, ''));
    if (!isFinite(n)) return null;
    n = Math.round(n);
    if (n < 0 || n > MAX_BALANCE) return null;
    return n;
  }

  function seedState() {
    var t = now();
    return {
      version: 1,
      currentUserId: 'u_admin',
      seq: 5,
      users: [
        {
          id: 'u_admin', username: 'admin', password: 'admin123', role: 'admin',
          displayName: 'Quản trị viên', balance: ADMIN_SEED_BALANCE, active: true,
          createdAt: t, updatedAt: t
        },
        {
          id: 'u_player01', username: 'nguoidung01', password: '123456', role: 'user',
          displayName: 'Người chơi 01', balance: 25000000, active: true,
          createdAt: t, updatedAt: t
        },
        {
          id: 'u_player02', username: 'nguoidung02', password: '123456', role: 'user',
          displayName: 'Người chơi 02', balance: 8500000, active: true,
          createdAt: t, updatedAt: t
        },
        {
          id: 'u_player03', username: 'nguoidung03', password: '123456', role: 'user',
          displayName: 'Người chơi 03', balance: 1200000, active: true,
          createdAt: t, updatedAt: t
        },
        {
          id: 'u_dealer01', username: 'dealer_baucua', password: '123456', role: 'user',
          displayName: 'Dealer Bầu Cua', balance: 150000000, active: true,
          createdAt: t, updatedAt: t
        }
      ],
      logs: [
        { id: makeId('log'), at: t, actor: 'system', action: 'seed', target: 'admin', before: null, after: ADMIN_SEED_BALANCE, note: 'Khởi tạo tài khoản admin với 500.000.000 ₫' }
      ]
    };
  }

  function isValidState(state) {
    return !!(state && typeof state === 'object' && state.version === 1 &&
      Array.isArray(state.users) && state.users.length > 0 && Array.isArray(state.logs));
  }

  function readRaw() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return isValidState(parsed) ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  var state = readRaw();
  if (!state) {
    state = seedState();
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* storage may be blocked */ }
  }

  function persist(next) {
    state = next;
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* in-memory fallback */ }
    notify();
  }

  function notify() {
    try {
      global.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: clone(state) }));
    } catch (err) { /* CustomEvent unavailable */ }
  }

  function reloadFromStorage() {
    var raw = readRaw();
    if (raw) {
      state = raw;
      notify();
    }
  }

  global.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY) reloadFromStorage();
  });

  function getState() {
    return clone(state);
  }

  function currentUser() {
    return state.users.find(function (user) { return user.id === state.currentUserId; }) || null;
  }

  function publicUser(user) {
    if (!user) return null;
    return {
      id: user.id, username: user.username, role: user.role,
      displayName: user.displayName, balance: user.balance,
      active: user.active, createdAt: user.createdAt, updatedAt: user.updatedAt
    };
  }

  function requireAdmin(actor) {
    if (!actor || actor.role !== 'admin' || !actor.active) {
      return 'Chỉ tài khoản admin mới có quyền thực hiện thao tác này.';
    }
    return null;
  }

  function addLog(next, actorName, action, targetName, before, after, note) {
    next.logs.unshift({
      id: makeId('log'), at: now(), actor: actorName, action: action,
      target: targetName, before: before, after: after, note: note || ''
    });
    if (next.logs.length > 300) next.logs.length = 300;
  }

  function authenticate(username, password) {
    var name = normalizeUsername(username);
    var found = state.users.find(function (user) {
      return normalizeUsername(user.username) === name && user.password === String(password == null ? '' : password);
    });
    return found ? publicUser(found) : null;
  }

  function setCurrentUser(userId) {
    var exists = state.users.some(function (user) { return user.id === userId; });
    if (!exists) return false;
    var next = clone(state);
    next.currentUserId = userId;
    persist(next);
    return true;
  }

  function logout() {
    var next = clone(state);
    next.currentUserId = '';
    persist(next);
  }

  function listUsers() {
    return state.users.map(publicUser);
  }

  function findUser(userId) {
    var found = state.users.find(function (user) { return user.id === userId; });
    return found ? publicUser(found) : null;
  }

  function actorFor(options) {
    if (options && options.actor) {
      var fromOpt = state.users.find(function (user) { return user.id === options.actor.id || user.username === options.actor; });
      return fromOpt || null;
    }
    return currentUser();
  }

  function setBalance(userId, newBalance, options) {
    var actor = actorFor(options);
    var denied = requireAdmin(actor);
    if (denied) return { ok: false, error: denied };
    var value = normalizeBalance(newBalance);
    if (value === null) return { ok: false, error: 'Số tiền không hợp lệ (0 đến 999.999.999.999 ₫).' };
    var target = state.users.find(function (user) { return user.id === userId; });
    if (!target) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    var next = clone(state);
    var nextTarget = next.users.find(function (user) { return user.id === userId; });
    var before = nextTarget.balance;
    nextTarget.balance = value;
    nextTarget.updatedAt = now();
    addLog(next, actor.username, 'set_balance', nextTarget.username, before, value, options && options.note);
    persist(next);
    return { ok: true, user: publicUser(nextTarget), before: before, after: value };
  }

  function adjustBalance(userId, delta, options) {
    var target = state.users.find(function (user) { return user.id === userId; });
    if (!target) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    var step = Number(delta);
    if (!isFinite(step) || Math.round(step) === 0) return { ok: false, error: 'Mức điều chỉnh không hợp lệ.' };
    var result = setBalance(userId, target.balance + Math.round(step), options);
    if (result.ok) {
      var actor = actorFor(options) || { username: 'system' };
      var next = clone(state);
      next.logs[0].action = step > 0 ? 'add_balance' : 'sub_balance';
      next.logs[0].actor = actor.username;
      next.logs[0].note = (options && options.note) || ((step > 0 ? '+' : '') + String(Math.round(step)));
      persist(next);
    }
    return result;
  }

  function createUser(input, options) {
    var actor = actorFor(options);
    var denied = requireAdmin(actor);
    if (denied) return { ok: false, error: denied };
    var data = input || {};
    var username = normalizeUsername(data.username);
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
      return { ok: false, error: 'Tên đăng nhập 3–24 ký tự, chỉ a-z, 0-9, dấu . _ -' };
    }
    if (state.users.some(function (user) { return normalizeUsername(user.username) === username; })) {
      return { ok: false, error: 'Tên đăng nhập đã tồn tại.' };
    }
    var password = String(data.password == null ? '' : data.password);
    if (password.length < 4) return { ok: false, error: 'Mật khẩu tối thiểu 4 ký tự.' };
    var balance = data.balance === '' || data.balance == null ? 0 : normalizeBalance(data.balance);
    if (balance === null) return { ok: false, error: 'Số dư khởi tạo không hợp lệ.' };
    var role = data.role === 'admin' ? 'admin' : 'user';
    var t = now();
    var user = {
      id: 'u_' + username.slice(0, 12) + '_' + Math.random().toString(36).slice(2, 6),
      username: username,
      password: password,
      role: role,
      displayName: String(data.displayName || username).trim().slice(0, 40) || username,
      balance: balance,
      active: true,
      createdAt: t,
      updatedAt: t
    };
    var next = clone(state);
    next.users.push(user);
    addLog(next, actor.username, 'create_user', user.username, null, balance, 'role=' + role);
    persist(next);
    return { ok: true, user: publicUser(user) };
  }

  function registerUser(input) {
    var data = input || {};
    var username = normalizeUsername(data.username);
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
      return { ok: false, error: 'Tên đăng nhập 3–24 ký tự, chỉ a-z, 0-9, dấu . _ -' };
    }
    if (state.users.some(function (user) { return normalizeUsername(user.username) === username; })) {
      return { ok: false, error: 'Tên đăng nhập đã tồn tại.' };
    }
    var password = String(data.password == null ? '' : data.password);
    if (password.length < 6) return { ok: false, error: 'Mật khẩu tối thiểu 6 ký tự.' };
    if (password.length > 60) return { ok: false, error: 'Mật khẩu tối đa 60 ký tự.' };
    var displayName = String(data.displayName || username).trim().slice(0, 40) || username;
    var t = now();
    var user = {
      id: 'u_' + username.slice(0, 12) + '_' + Math.random().toString(36).slice(2, 6),
      username: username,
      password: password,
      role: 'user',
      displayName: displayName,
      balance: REGISTER_BONUS,
      active: true,
      createdAt: t,
      updatedAt: t
    };
    var next = clone(state);
    next.users.push(user);
    addLog(next, 'self', 'register_user', user.username, null, REGISTER_BONUS, 'Đăng ký tài khoản mới');
    persist(next);
    return { ok: true, user: publicUser(user) };
  }

  function isUsernameTaken(username) {
    var name = normalizeUsername(username);
    return state.users.some(function (user) { return normalizeUsername(user.username) === name; });
  }

  function deleteUser(userId, options) {
    var actor = actorFor(options);
    var denied = requireAdmin(actor);
    if (denied) return { ok: false, error: denied };
    var target = state.users.find(function (user) { return user.id === userId; });
    if (!target) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    if (target.id === actor.id) return { ok: false, error: 'Không thể xoá tài khoản đang đăng nhập.' };
    var next = clone(state);
    next.users = next.users.filter(function (user) { return user.id !== userId; });
    if (!next.users.some(function (user) { return user.role === 'admin'; })) {
      return { ok: false, error: 'Phải còn ít nhất một tài khoản admin.' };
    }
    addLog(next, actor.username, 'delete_user', target.username, target.balance, null, '');
    persist(next);
    return { ok: true };
  }

  function getLogs(limit) {
    return clone(state.logs.slice(0, limit || 50));
  }

  function resetStore() {
    var fresh = seedState();
    persist(fresh);
    return getState();
  }

  function exportStore() {
    return JSON.stringify(state, null, 2);
  }

  function importStore(jsonText) {
    var parsed;
    try { parsed = JSON.parse(String(jsonText)); } catch (err) { return { ok: false, error: 'JSON không hợp lệ.' }; }
    if (!isValidState(parsed)) return { ok: false, error: 'Cấu trúc dữ liệu không đúng.' };
    var next = clone(parsed);
    next.users.forEach(function (user) {
      user.balance = normalizeBalance(user.balance) === null ? 0 : normalizeBalance(user.balance);
      user.role = user.role === 'admin' ? 'admin' : 'user';
      user.active = user.active !== false;
    });
    if (!next.users.some(function (user) { return user.role === 'admin'; })) {
      return { ok: false, error: 'Dữ liệu nhập vào phải có ít nhất một admin.' };
    }
    if (!next.users.some(function (user) { return user.id === next.currentUserId; })) {
      next.currentUserId = next.users.find(function (user) { return user.role === 'admin'; }).id;
    }
    addLog(next, 'system', 'import', 'store', null, null, '');
    persist(next);
    return { ok: true };
  }

  function subscribe(callback) {
    var handler = function (event) {
      if (event.type === EVENT_NAME) callback(getState());
    };
    global.addEventListener(EVENT_NAME, handler);
    return function () { global.removeEventListener(EVENT_NAME, handler); };
  }

  function formatNumber(value) {
    var n = Math.round(Number(value) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatMoney(value) {
    return formatNumber(value) + ' ₫';
  }

  function parseMoneyInput(text) {
    return normalizeBalance(String(text == null ? '' : text).replace(/[.,\s₫]/g, ''));
  }

  global.SunwinAdminStore = {
    STORAGE_KEY: STORAGE_KEY,
    EVENT_NAME: EVENT_NAME,
    ADMIN_SEED_BALANCE: ADMIN_SEED_BALANCE,
    REGISTER_BONUS: REGISTER_BONUS,
    MAX_BALANCE: MAX_BALANCE,
    getState: getState,
    getCurrentUser: function () { return publicUser(currentUser()); },
    setCurrentUser: setCurrentUser,
    logout: logout,
    authenticate: authenticate,
    listUsers: listUsers,
    findUser: findUser,
    setBalance: setBalance,
    adjustBalance: adjustBalance,
    createUser: createUser,
    registerUser: registerUser,
    isUsernameTaken: isUsernameTaken,
    deleteUser: deleteUser,
    getLogs: getLogs,
    resetStore: resetStore,
    exportStore: exportStore,
    importStore: importStore,
    subscribe: subscribe,
    formatNumber: formatNumber,
    formatMoney: formatMoney,
    parseMoneyInput: parseMoneyInput
  };
})(window);
