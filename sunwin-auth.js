(function (global) {
  'use strict';

  if (global.__SUNWIN_PROXY_ACTIVE) return; // local server: native login/register against real backend
  if (global.__sunwinAuthLoaded) return;
  global.__sunwinAuthLoaded = true;

  var Store = global.SunwinAdminStore;
  var Session = global.SunwinSession;

  var GAME_CONFIG_MODULE = 'chunks:///_virtual/GameConfigManager.ts';
  var EVENT_MODULE = 'chunks:///_virtual/EventManager.ts';

  var els = {};
  var syncTimer = null;
  var lastAppliedKey = '';
  var toastTimer = null;
  var mounted = false;

  var STYLE = [
    '#sunwin-auth-root{position:fixed;right:14px;bottom:14px;z-index:2147482000;font:13px/1.45 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;color:#f6ead9;text-align:left}',
    '#sunwin-auth-root *{box-sizing:border-box}',
    '#sunwin-auth-root [hidden]{display:none!important}',
    '#sunwin-auth-root .sa-pill{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#ffe08a,#d79a2c);color:#2a1206;border:1px solid #f1c25a;border-radius:999px;padding:9px 16px;font:inherit;font-weight:800;font-size:13px;letter-spacing:.4px;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.5)}',
    '#sunwin-auth-root .sa-pill:hover{background:linear-gradient(135deg,#ffe9a6,#e4a93a)}',
    '#sunwin-auth-root .sa-chip{display:flex;align-items:center;gap:9px;background:linear-gradient(180deg,rgba(35,20,16,.96),rgba(16,9,7,.96));border:1px solid #d79a2c;border-radius:14px;padding:7px 9px 7px 8px;box-shadow:0 12px 30px rgba(0,0,0,.55);backdrop-filter:blur(6px)}',
    '#sunwin-auth-root .sa-ava{width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,#ffe08a,#d79a2c);color:#2a1206;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:14px;flex:none}',
    '#sunwin-auth-root .sa-chip-info{display:grid;line-height:1.2;min-width:0}',
    '#sunwin-auth-root .sa-chip-name{font-size:12.5px;font-weight:700;color:#f6ead9;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#sunwin-auth-root .sa-chip-bal{font-size:13px;font-weight:800;color:#f5c451;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '#sunwin-auth-root .sa-chip-out{background:transparent;border:1px solid rgba(215,154,44,.4);color:#b79d86;border-radius:8px;padding:5px 8px;font:inherit;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap}',
    '#sunwin-auth-root .sa-chip-out:hover{border-color:#ff6b5e;color:#ffb3aa}',
    '#sunwin-auth-root .sa-overlay{position:fixed;inset:0;background:rgba(6,3,2,.72);display:flex;align-items:center;justify-content:center;z-index:2147483000;padding:16px;backdrop-filter:blur(3px)}',
    '#sunwin-auth-root .sa-box{position:relative;width:100%;max-width:420px;max-height:calc(100vh - 32px);overflow:auto;background:linear-gradient(180deg,#231410,#1b0f0b);border:1px solid #d79a2c;border-radius:16px;padding:22px;box-shadow:0 24px 70px rgba(0,0,0,.65);color:#f6ead9}',
    '#sunwin-auth-root .sa-close{position:absolute;top:8px;right:12px;background:transparent;border:0;color:#b79d86;font-size:26px;line-height:1;cursor:pointer;font-family:inherit}',
    '#sunwin-auth-root .sa-close:hover{color:#f5c451}',
    '#sunwin-auth-root .sa-head{display:flex;align-items:center;gap:11px;margin-bottom:14px}',
    '#sunwin-auth-root .sa-logo{width:40px;height:40px;border-radius:11px;background:linear-gradient(135deg,#ffe08a,#d79a2c);color:#2a1206;font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;letter-spacing:.3px;flex:none}',
    '#sunwin-auth-root .sa-head strong{display:block;font-size:15px;letter-spacing:.8px}',
    '#sunwin-auth-root .sa-head small{display:block;color:#b79d86;font-size:11.5px;font-weight:400}',
    '#sunwin-auth-root .sa-tabs{display:flex;gap:6px;background:#170d0a;border:1px solid #4a2d1e;border-radius:11px;padding:4px;margin-bottom:14px}',
    '#sunwin-auth-root .sa-tab{flex:1;background:transparent;border:0;color:#b79d86;border-radius:8px;padding:8px 10px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}',
    '#sunwin-auth-root .sa-tab.is-active{background:linear-gradient(135deg,#ffe08a,#d79a2c);color:#2a1206}',
    '#sunwin-auth-root .sa-form{display:grid;gap:11px}',
    '#sunwin-auth-root .sa-form label{display:grid;gap:5px;font-size:12px;color:#b79d86;font-weight:600}',
    '#sunwin-auth-root .sa-form input{width:100%;background:#170d0a;border:1px solid #4a2d1e;border-radius:9px;color:#f6ead9;padding:10px 12px;font:inherit;font-size:13.5px;outline:none}',
    '#sunwin-auth-root .sa-form input:focus{border-color:#f5c451;box-shadow:0 0 0 2px rgba(245,196,81,.15)}',
    '#sunwin-auth-root .sa-pass-wrap{position:relative;display:block}',
    '#sunwin-auth-root .sa-pass-wrap input{padding-right:52px}',
    '#sunwin-auth-root .sa-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);background:transparent;border:0;color:#b79d86;font:inherit;font-size:11px;font-weight:700;cursor:pointer;padding:4px 6px}',
    '#sunwin-auth-root .sa-eye:hover{color:#f5c451}',
    '#sunwin-auth-root .sa-error{margin:0;color:#ff8f85;background:rgba(255,107,94,.08);border:1px solid rgba(255,107,94,.35);border-radius:9px;padding:8px 10px;font-size:12.5px;line-height:1.45}',
    '#sunwin-auth-root .sa-submit{margin-top:2px;background:linear-gradient(135deg,#ffe08a,#d79a2c);border:1px solid #f1c25a;color:#2a1206;border-radius:10px;padding:11px 14px;font:inherit;font-size:13.5px;font-weight:800;letter-spacing:.4px;cursor:pointer}',
    '#sunwin-auth-root .sa-submit:hover{background:linear-gradient(135deg,#ffe9a6,#e4a93a)}',
    '#sunwin-auth-root .sa-submit:disabled{opacity:.6;cursor:default}',
    '#sunwin-auth-root .sa-hint{margin:2px 0 0;color:#b79d86;font-size:11.5px;line-height:1.55}',
    '#sunwin-auth-root .sa-hint code{background:#120a08;border:1px solid #4a2d1e;border-radius:5px;padding:0 5px;color:#f5c451;font-size:11px}',
    '#sunwin-auth-root .sa-hint b{color:#f5c451}',
    '#sunwin-auth-root .sa-foot{margin:12px 0 0;padding-top:10px;border-top:1px dashed #4a2d1e;color:#8d7765;font-size:11px}',
    '#sunwin-auth-root .sa-toast{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);background:#2a1810;border:1px solid #d79a2c;color:#f6ead9;padding:9px 16px;border-radius:999px;font-size:12.5px;z-index:2147483500;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:calc(100vw - 30px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '@media (max-width:560px){#sunwin-auth-root{right:8px;bottom:8px}#sunwin-auth-root .sa-chip-name{max-width:96px}#sunwin-auth-root .sa-toast{bottom:64px}}'
  ].join('\n');

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function isModuleRegistered(name) {
    try {
      if (typeof System === 'undefined' || !System.entries) return false;
      var entries = Array.from(System.entries());
      for (var i = 0; i < entries.length; i++) {
        if (entries[i][0] === name) return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  function sessionUser() {
    if (!Store || !Session) return null;
    var id = Session.userId();
    if (!id) return null;
    return Store.findUser(id);
  }

  function showToast(text) {
    if (!els.toast) return;
    els.toast.textContent = text;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (els.toast) els.toast.hidden = true; }, 2800);
  }

  function setError(node, message) {
    if (!node) return;
    if (!message) {
      node.textContent = '';
      node.hidden = true;
      return;
    }
    node.textContent = message;
    node.hidden = false;
  }

  function setTab(tab) {
    var isRegister = tab === 'register';
    els.tabLogin.classList.toggle('is-active', !isRegister);
    els.tabRegister.classList.toggle('is-active', isRegister);
    els.loginForm.hidden = isRegister;
    els.registerForm.hidden = !isRegister;
    els.title.textContent = isRegister ? 'ĐĂNG KÝ' : 'ĐĂNG NHẬP';
    setError(els.loginError, '');
    setError(els.registerError, '');
    setTimeout(function () {
      var focusEl = isRegister ? els.regUser : els.loginUser;
      if (focusEl && els.modal && !els.modal.hidden) focusEl.focus();
    }, 30);
  }

  function openModal(tab) {
    if (!els.modal) return;
    els.modal.hidden = false;
    els.loginPass.value = '';
    els.regPass.value = '';
    els.regPass2.value = '';
    setTab(tab || 'login');
  }

  function closeModal() {
    if (!els.modal) return;
    els.modal.hidden = true;
    setError(els.loginError, '');
    setError(els.registerError, '');
  }

  function updateUI() {
    if (!mounted) return;
    var user = sessionUser();
    if (user) {
      els.openBtn.hidden = true;
      els.chip.hidden = false;
      els.ava.textContent = String(user.displayName || user.username || '?').trim().slice(0, 1).toUpperCase();
      els.chipName.textContent = '@' + user.username;
      els.chipBalance.textContent = Store.formatMoney(user.balance);
      els.chip.title = user.displayName + ' (@' + user.username + ')';
    } else {
      els.openBtn.hidden = false;
      els.chip.hidden = true;
    }
  }

  var LOCAL_HTTP = 'https://local.sunwin.invalid/';
  var LOCAL_WS = 'wss://local.sunwin.invalid/ws';

  // The lobby's setToken() runs new URL() on every domain/WS field; regdis fails
  // under file/local origins and leaves them '', which aborts native loginCompleted.
  function fillEmptyUrls(G) {
    var keys = Object.keys(G);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var value = G[key];
      if (typeof value !== 'string' || value !== '') continue;
      if (!/(URL|Url)$/.test(key)) continue;
      if (/ava/i.test(key)) continue;
      G[key] = /ws/i.test(key) || /^wss?:/i.test(key) ? LOCAL_WS : LOCAL_HTTP;
    }
  }

  function applyToGameConfig(G, user) {
    fillEmptyUrls(G);
    G.gold = user.balance;
    G.goldSafe = 0;
    G.username = user.username;
    G.displayName = user.displayName;
    G.uid = user.id;
    G.email = '';
    G.loginInfo = JSON.stringify({
      username: user.username,
      displayName: user.displayName,
      gold: user.balance,
      goldSafe: 0,
      uid: user.id,
      id: user.id,
      avaURL: '',
      avaURLId: '',
      customerID: user.id,
      phoneNumber: '',
      email: '',
      emailVerified: false
    });
    G.signature = 'local.' + user.id;
    G.serverAccessToken = 'local.' + user.id + '.' + user.createdAt;
    G.serverRefreshToken = 'local.refresh.' + user.id;
    G.wsToken = 'local-ws.' + user.id;
    try {
      global.localStorage.setItem('user_token', G.serverAccessToken);
      global.localStorage.setItem('refresh_token', G.serverRefreshToken);
      global.localStorage.setItem('user_name', user.username);
      global.localStorage.setItem('IS_LAST_LOGIN_SUCCEED', 'true');
    } catch (err) { /* storage blocked */ }
  }

  function emitGameEvent(name, payload) {
    if (!isModuleRegistered(EVENT_MODULE)) return;
    System.import(EVENT_MODULE).then(function (E) {
      try {
        var key = E && E.EventKey && E.EventKey[name];
        if (key == null || !E.eventManager) return;
        E.eventManager.emit(key, payload);
      } catch (err) { /* lobby not listening */ }
    }).catch(function () {});
  }

  function notifyGame(user) {
    emitGameEvent('RefreshMoney');
    emitGameEvent('OnRefreshMoney');
    emitGameEvent('CallLobbyOnLoggedIn', {
      username: user.username,
      displayName: user.displayName,
      gold: user.balance,
      goldSafe: 0,
      uid: user.id
    });
    try { global.__sunwinAuthSynced = { username: user.username, gold: user.balance, at: Date.now() }; } catch (err) { /* ignore */ }
  }

  function syncGame(user) {
    if (!user || typeof System === 'undefined' || !System.import) return;
    if (!isModuleRegistered(GAME_CONFIG_MODULE)) {
      if (!syncTimer) {
        syncTimer = setInterval(function () {
          var current = sessionUser();
          if (!current) {
            clearInterval(syncTimer);
            syncTimer = null;
            return;
          }
          if (isModuleRegistered(GAME_CONFIG_MODULE)) {
            clearInterval(syncTimer);
            syncTimer = null;
            syncGame(current);
          }
        }, 400);
      }
      return;
    }
    var key = user.id + '|' + user.balance + '|' + user.displayName + '|' + user.username;
    if (key === lastAppliedKey) return;
    lastAppliedKey = key;
    System.import(GAME_CONFIG_MODULE).then(function (mod) {
      var G = mod && mod.GameConfigManager;
      if (!G) return;
      applyToGameConfig(G, user);
      notifyGame(user);
    }).catch(function () { lastAppliedKey = ''; });
  }

  function resetGameConfig() {
    lastAppliedKey = '';
    if (!isModuleRegistered(GAME_CONFIG_MODULE)) return;
    System.import(GAME_CONFIG_MODULE).then(function (mod) {
      try {
        var G = mod && mod.GameConfigManager;
        if (!G) return;
        G.gold = 0;
        G.goldSafe = 0;
        G.username = '';
        G.displayName = '';
        G.uid = '';
        G.loginInfo = '';
        G.signature = '';
        G.serverAccessToken = '';
        G.serverRefreshToken = '';
        G.wsToken = '';
        try {
          global.localStorage.removeItem('user_token');
          global.localStorage.removeItem('refresh_token');
          global.localStorage.removeItem('user_name');
          global.localStorage.removeItem('IS_LAST_LOGIN_SUCCEED');
        } catch (err) { /* storage blocked */ }
      } catch (err) { /* ignore */ }
      emitGameEvent('RefreshMoney');
      emitGameEvent('OnRefreshMoney');
      emitGameEvent('CallLobbyOnNoLogin');
    }).catch(function () {});
  }

  function onLoggedIn(user, isNew) {
    updateUI();
    syncGame(user);
    if (isNew) {
      showToast('Đăng ký thành công! Nhận ' + Store.formatMoney(Store.REGISTER_BONUS) + ' — xin chào @' + user.username);
    } else {
      showToast('Xin chào @' + user.username + ' — ' + Store.formatMoney(user.balance));
    }
  }

  function logout() {
    if (Session) Session.clear();
    updateUI();
    resetGameConfig();
    showToast('Đã đăng xuất');
  }

  function submitLogin(event) {
    event.preventDefault();
    setError(els.loginError, '');
    if (!Store) {
      setError(els.loginError, 'Thiếu admin-store.js.');
      return;
    }
    var username = els.loginUser.value.trim();
    var password = els.loginPass.value;
    if (!username) {
      setError(els.loginError, 'Vui lòng nhập tên đăng nhập.');
      els.loginUser.focus();
      return;
    }
    if (!password) {
      setError(els.loginError, 'Vui lòng nhập mật khẩu.');
      els.loginPass.focus();
      return;
    }
    var user = Store.authenticate(username, password);
    if (!user) {
      setError(els.loginError, 'Sai tên đăng nhập hoặc mật khẩu.');
      els.loginPass.select();
      return;
    }
    if (!user.active) {
      setError(els.loginError, 'Tài khoản này đang bị khoá.');
      return;
    }
    els.loginPass.value = '';
    Session.set(user.id);
    closeModal();
    onLoggedIn(user, false);
  }

  function submitRegister(event) {
    event.preventDefault();
    setError(els.registerError, '');
    if (!Store) {
      setError(els.registerError, 'Thiếu admin-store.js.');
      return;
    }
    var username = els.regUser.value.trim();
    var displayName = els.regDisplay.value.trim();
    var password = els.regPass.value;
    var password2 = els.regPass2.value;
    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(username)) {
      setError(els.registerError, 'Tên đăng nhập 3–24 ký tự, chỉ gồm a-z, 0-9 và dấu . _ -');
      els.regUser.focus();
      return;
    }
    if (password.length < 6) {
      setError(els.registerError, 'Mật khẩu tối thiểu 6 ký tự.');
      els.regPass.focus();
      return;
    }
    if (password !== password2) {
      setError(els.registerError, 'Mật khẩu nhập lại không khớp.');
      els.regPass2.focus();
      return;
    }
    var result = Store.registerUser({ username: username, password: password, displayName: displayName });
    if (!result.ok) {
      setError(els.registerError, result.error);
      return;
    }
    els.regPass.value = '';
    els.regPass2.value = '';
    els.regUser.value = '';
    els.regDisplay.value = '';
    Session.set(result.user.id);
    closeModal();
    onLoggedIn(result.user, true);
  }

  function buildUI() {
    if (mounted) return;
    if (!document.body) return;
    mounted = true;

    var style = make('style');
    style.id = 'sunwin-auth-style';
    style.textContent = STYLE;
    document.head.appendChild(style);

    var root = make('div');
    root.id = 'sunwin-auth-root';
    root.innerHTML = [
      '<button type="button" class="sa-pill" id="sunwin-auth-open">ĐĂNG NHẬP / ĐĂNG KÝ</button>',
      '<div class="sa-chip" id="sunwin-auth-chip" hidden>',
      '  <span class="sa-ava" id="sunwin-auth-ava">S</span>',
      '  <span class="sa-chip-info"><b class="sa-chip-name" id="sunwin-auth-name"></b><span class="sa-chip-bal" id="sunwin-auth-balance"></span></span>',
      '  <button type="button" class="sa-chip-out" id="sunwin-auth-logout">Đăng xuất</button>',
      '</div>',
      '<div class="sa-overlay" id="sunwin-auth-modal" hidden>',
      '  <div class="sa-box" role="dialog" aria-modal="true" aria-labelledby="sunwin-auth-title">',
      '    <button type="button" class="sa-close" id="sunwin-auth-close" aria-label="Đóng">×</button>',
      '    <div class="sa-head">',
      '      <span class="sa-logo">SUN</span>',
      '      <div><strong id="sunwin-auth-title">ĐĂNG NHẬP</strong><small>Tài khoản game Sunwin của bạn</small></div>',
      '    </div>',
      '    <div class="sa-tabs">',
      '      <button type="button" class="sa-tab is-active" id="sunwin-auth-tab-login">Đăng nhập</button>',
      '      <button type="button" class="sa-tab" id="sunwin-auth-tab-register">Đăng ký</button>',
      '    </div>',
      '    <form class="sa-form" id="sunwin-auth-login-form" autocomplete="off">',
      '      <label>Tên đăng nhập<input id="sunwin-auth-login-user" name="username" type="text" maxlength="24" placeholder="Tên đăng nhập" required></label>',
      '      <label>Mật khẩu<span class="sa-pass-wrap"><input id="sunwin-auth-login-pass" name="password" type="password" maxlength="60" placeholder="Mật khẩu" required><button type="button" class="sa-eye" data-eye="sunwin-auth-login-pass">Hiện</button></span></label>',
      '      <p class="sa-error" id="sunwin-auth-login-error" hidden></p>',
      '      <button type="submit" class="sa-submit">ĐĂNG NHẬP</button>',
      '      <p class="sa-hint">Tài khoản mẫu: <code>admin</code> / <code>admin123</code> — số dư <b>500.000.000 ₫</b> · <code>nguoidung01</code> / <code>123456</code></p>',
      '    </form>',
      '    <form class="sa-form" id="sunwin-auth-register-form" autocomplete="off" hidden>',
      '      <label>Tên đăng nhập<input id="sunwin-auth-reg-user" name="username" type="text" maxlength="24" placeholder="3–24 ký tự: a-z, 0-9, . _ -" required></label>',
      '      <label>Tên hiển thị (tuỳ chọn)<input id="sunwin-auth-reg-display" name="displayName" type="text" maxlength="40" placeholder="Tên hiển thị"></label>',
      '      <label>Mật khẩu<span class="sa-pass-wrap"><input id="sunwin-auth-reg-pass" name="password" type="password" maxlength="60" placeholder="Tối thiểu 6 ký tự" required><button type="button" class="sa-eye" data-eye="sunwin-auth-reg-pass">Hiện</button></span></label>',
      '      <label>Nhập lại mật khẩu<input id="sunwin-auth-reg-pass2" name="password2" type="password" maxlength="60" placeholder="Nhập lại mật khẩu" required></label>',
      '      <p class="sa-error" id="sunwin-auth-reg-error" hidden></p>',
      '      <button type="submit" class="sa-submit">TẠO TÀI KHOẢN</button>',
      '      <p class="sa-hint">Tài khoản mới nhận ngay <b>5.000.000 ₫</b> tiền thưởng và tự động đăng nhập.</p>',
      '    </form>',
      '    <p class="sa-foot">Tài khoản được lưu cục bộ trên trình duyệt này.</p>',
      '  </div>',
      '</div>',
      '<div class="sa-toast" id="sunwin-auth-toast" hidden></div>'
    ].join('');
    document.body.appendChild(root);

    els.root = root;
    els.openBtn = root.querySelector('#sunwin-auth-open');
    els.chip = root.querySelector('#sunwin-auth-chip');
    els.ava = root.querySelector('#sunwin-auth-ava');
    els.chipName = root.querySelector('#sunwin-auth-name');
    els.chipBalance = root.querySelector('#sunwin-auth-balance');
    els.logoutBtn = root.querySelector('#sunwin-auth-logout');
    els.modal = root.querySelector('#sunwin-auth-modal');
    els.closeBtn = root.querySelector('#sunwin-auth-close');
    els.title = root.querySelector('#sunwin-auth-title');
    els.tabLogin = root.querySelector('#sunwin-auth-tab-login');
    els.tabRegister = root.querySelector('#sunwin-auth-tab-register');
    els.loginForm = root.querySelector('#sunwin-auth-login-form');
    els.registerForm = root.querySelector('#sunwin-auth-register-form');
    els.loginUser = root.querySelector('#sunwin-auth-login-user');
    els.loginPass = root.querySelector('#sunwin-auth-login-pass');
    els.loginError = root.querySelector('#sunwin-auth-login-error');
    els.regUser = root.querySelector('#sunwin-auth-reg-user');
    els.regDisplay = root.querySelector('#sunwin-auth-reg-display');
    els.regPass = root.querySelector('#sunwin-auth-reg-pass');
    els.regPass2 = root.querySelector('#sunwin-auth-reg-pass2');
    els.registerError = root.querySelector('#sunwin-auth-reg-error');
    els.toast = root.querySelector('#sunwin-auth-toast');

    els.openBtn.addEventListener('click', function () { openModal('login'); });
    els.logoutBtn.addEventListener('click', logout);
    els.closeBtn.addEventListener('click', closeModal);
    els.modal.addEventListener('click', function (event) {
      if (event.target === els.modal) closeModal();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && els.modal && !els.modal.hidden) closeModal();
    });
    els.tabLogin.addEventListener('click', function () { setTab('login'); });
    els.tabRegister.addEventListener('click', function () { setTab('register'); });
    els.loginForm.addEventListener('submit', submitLogin);
    els.registerForm.addEventListener('submit', submitRegister);
    root.addEventListener('click', function (event) {
      var eye = event.target.closest && event.target.closest('[data-eye]');
      if (!eye) return;
      var input = document.getElementById(eye.getAttribute('data-eye'));
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.textContent = show ? 'Ẩn' : 'Hiện';
    });

    updateUI();

    var user = sessionUser();
    if (user) syncGame(user);
    else if (!syncTimer) {
      if (!isModuleRegistered(GAME_CONFIG_MODULE)) {
        syncTimer = setInterval(function () {
          var current = sessionUser();
          if (current) {
            clearInterval(syncTimer);
            syncTimer = null;
            syncGame(current);
          } else if (isModuleRegistered(GAME_CONFIG_MODULE)) {
            clearInterval(syncTimer);
            syncTimer = null;
          }
        }, 500);
      }
    }

    var params = new URLSearchParams(global.location.search);
    if (params.get('registered') === '1' && user) {
      showToast('Đăng ký thành công! Xin chào @' + user.username + ' — ' + Store.formatMoney(user.balance));
    }
    if (params.get('register') === '1' || params.get('dangky') === '1') {
      setTimeout(function () { openModal('register'); }, 500);
    } else if (params.get('login') === '1' && !user) {
      setTimeout(function () { openModal('login'); }, 500);
    }
  }

  if (Store) {
    Store.subscribe(function () {
      updateUI();
      var user = sessionUser();
      if (user) syncGame(user);
      else if (lastAppliedKey) resetGameConfig();
    });
  }

  if (global.addEventListener) {
    global.addEventListener('sunwin-session-change', function () {
      updateUI();
      var user = sessionUser();
      if (user) syncGame(user);
      else lastAppliedKey = '';
    });
  }

  /* ---- XHR hook: route native game login/register popups to the local account store ---- */

  function authSuccessPayload(user) {
    var info = {
      username: user.username,
      displayName: user.displayName,
      gold: user.balance,
      goldSafe: 0,
      uid: user.id,
      id: user.id,
      avaURL: '',
      avaURLId: '',
      customerID: user.id,
      phoneNumber: '',
      email: '',
      emailVerified: false,
      brand: 'sunwin',
      status: 1
    };
    return {
      status: 0,
      data: {
        info: info,
        signature: 'local.' + user.id,
        accessToken: 'local.' + user.id + '.' + user.createdAt,
        refreshToken: 'local.refresh.' + user.id,
        wsToken: 'local-ws.' + user.id,
        token: 'local.' + user.id
      }
    };
  }

  function handleAuthIntercept(command, data) {
    if (!Store || !Session || !data) return null;
    var isRegister = /register/i.test(command);
    try {
      global.__sunwinAuthIntercepts = global.__sunwinAuthIntercepts || [];
      global.__sunwinAuthIntercepts.push({ command: command, username: data.username || '', at: Date.now() });
    } catch (err) { /* ignore */ }

    if (isRegister) {
      var username = String(data.username || '').trim();
      var password = String(data.password || '');
      var displayName = data.displayName || data.fullName || data.name || '';
      var created = Store.registerUser({ username: username, password: password, displayName: displayName });
      if (!created.ok) {
        return { status: 1, message: created.error, data: { message: created.error } };
      }
      Session.set(created.user.id);
      updateUI();
      syncGame(created.user);
      return authSuccessPayload(created.user);
    }

    var loginUser = String(data.username || '').trim();
    var loginPass = String(data.password || '');
    var user = Store.authenticate(loginUser, loginPass);
    if (!user) {
      var failure = 'Sai tên đăng nhập hoặc mật khẩu.';
      return { status: 1, message: failure, data: { message: failure } };
    }
    if (!user.active) {
      var locked = 'Tài khoản này đang bị khoá.';
      return { status: 1, message: locked, data: { message: locked } };
    }
    Session.set(user.id);
    updateUI();
    syncGame(user);
    return authSuccessPayload(user);
  }

  function fakeXhrResponse(xhr, payload) {
    var text = JSON.stringify(payload);
    setTimeout(function () {
      try {
        Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true });
        Object.defineProperty(xhr, 'status', { value: 200, configurable: true });
        Object.defineProperty(xhr, 'statusText', { value: 'OK', configurable: true });
        Object.defineProperty(xhr, 'responseText', { value: text, configurable: true });
        var body = text;
        try { body = xhr.responseType === 'json' ? payload : text; } catch (err) { body = text; }
        Object.defineProperty(xhr, 'response', { value: body, configurable: true });
      } catch (err) { /* properties already locked */ }
      try { xhr.dispatchEvent(new Event('readystatechange')); } catch (err) { /* ignore */ }
      try { xhr.dispatchEvent(new Event('load')); } catch (err) { /* ignore */ }
      try { xhr.dispatchEvent(new Event('loadend')); } catch (err) { /* ignore */ }
    }, 25);
  }

  if (typeof XMLHttpRequest !== 'undefined') {
    var nativeOpen = XMLHttpRequest.prototype.open;
    var nativeSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url) {
      this.__sunwinReq = { method: method, url: String(url == null ? '' : url) };
      return nativeOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function (body) {
      try {
        if (body && typeof body === 'string' && body.charAt(0) === '{') {
          var data = JSON.parse(body);
          var command = data && data.command;
          if (command && /^(loginWebHash|loginHash|registerWebHash|registerHash)$/.test(command)) {
            var payload = handleAuthIntercept(command, data);
            if (payload) {
              fakeXhrResponse(this, payload);
              return;
            }
          }
        }
      } catch (err) { /* fall through to native send */ }
      return nativeSend.apply(this, arguments);
    };
  }

  function start() {
    buildUI();
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);

  global.SunwinAuth = {
    open: openModal,
    close: closeModal,
    logout: logout,
    getSessionUser: sessionUser,
    handleAuthIntercept: handleAuthIntercept,
    syncGame: function () { var user = sessionUser(); if (user) syncGame(user); }
  };
})(window);
