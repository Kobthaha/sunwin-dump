(function () {
  'use strict';

  if (window.__sunwinAdminHudLoaded) return;
  window.__sunwinAdminHudLoaded = true;

  var Store = window.SunwinAdminStore;
  if (!Store) return;

  var COLLAPSE_KEY = 'sunwin_admin_hud_collapsed';
  var root = null;
  var collapsed = false;
  try { collapsed = window.localStorage.getItem(COLLAPSE_KEY) === '1'; } catch (err) { /* ignore */ }

  var style = document.createElement('style');
  style.textContent = [
    '#sunwin-admin-hud{position:fixed;right:14px;bottom:14px;z-index:2147483000;font:13px/1.45 "Segoe UI",system-ui,Arial,sans-serif;color:#f6ead9;width:330px;max-width:calc(100vw - 24px)}',
    '#sunwin-admin-hud *{box-sizing:border-box}',
    '#sunwin-admin-hud .hud-box{background:linear-gradient(180deg,rgba(35,20,16,.97),rgba(16,9,7,.97));border:1px solid #d79a2c;border-radius:14px;box-shadow:0 16px 42px rgba(0,0,0,.6),0 0 0 1px rgba(245,196,81,.08) inset;overflow:hidden;backdrop-filter:blur(6px)}',
    '#sunwin-admin-hud.is-collapsed{width:auto}',
    '#sunwin-admin-hud.is-collapsed .hud-body{display:none}',
    '#sunwin-admin-hud .hud-head{display:flex;align-items:center;gap:8px;padding:9px 11px;background:linear-gradient(135deg,rgba(245,196,81,.16),rgba(215,154,44,.05));border-bottom:1px solid rgba(215,154,44,.35)}',
    '#sunwin-admin-hud .hud-dot{width:22px;height:22px;border-radius:7px;background:linear-gradient(135deg,#ffe08a,#d79a2c);color:#2a1206;font-weight:900;font-size:9px;display:inline-flex;align-items:center;justify-content:center;flex:none}',
    '#sunwin-admin-hud .hud-title{font-weight:700;letter-spacing:.6px;font-size:12px;flex:1;white-space:nowrap}',
    '#sunwin-admin-hud .hud-ico{background:transparent;border:1px solid rgba(215,154,44,.35);color:#f5c451;border-radius:7px;padding:2px 7px;font-size:11px;cursor:pointer;line-height:1.5;text-decoration:none;white-space:nowrap}',
    '#sunwin-admin-hud .hud-ico:hover{background:rgba(245,196,81,.14)}',
    '#sunwin-admin-hud .hud-body{padding:11px}',
    '#sunwin-admin-hud .hud-account{display:flex;align-items:center;gap:8px;margin-bottom:8px}',
    '#sunwin-admin-hud .hud-account label{color:#b79d86;font-size:11px;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap}',
    '#sunwin-admin-hud select{flex:1;min-width:0;background:#170d0a;border:1px solid #4a2d1e;border-radius:8px;color:#f6ead9;padding:5px 7px;font:inherit;font-size:12px;outline:none}',
    '#sunwin-admin-hud .hud-balance-card{background:#160c09;border:1px solid #4a2d1e;border-radius:11px;padding:9px 11px;margin-bottom:9px}',
    '#sunwin-admin-hud .hud-balance-label{display:flex;justify-content:space-between;align-items:center;color:#b79d86;font-size:10.5px;text-transform:uppercase;letter-spacing:.6px;margin-bottom:2px}',
    '#sunwin-admin-hud .hud-balance{font-size:21px;font-weight:800;color:#f5c451;letter-spacing:.2px;font-variant-numeric:tabular-nums}',
    '#sunwin-admin-hud .hud-name{color:#b79d86;font-size:11.5px;margin-top:1px}',
    '#sunwin-admin-hud .hud-badge{display:inline-block;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.4px;border:1px solid #4a2d1e;color:#b79d86}',
    '#sunwin-admin-hud .hud-badge-admin{color:#f5c451;border-color:#d79a2c;background:rgba(245,196,81,.12)}',
    '#sunwin-admin-hud .hud-section-title{font-size:10.5px;text-transform:uppercase;letter-spacing:.6px;color:#b79d86;margin:0 0 6px;display:flex;justify-content:space-between;align-items:center}',
    '#sunwin-admin-hud .hud-list{display:grid;gap:6px;max-height:196px;overflow:auto;padding-right:2px}',
    '#sunwin-admin-hud .hud-row{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;background:#1a0f0b;border:1px solid rgba(74,45,30,.75);border-radius:9px;padding:6px 8px}',
    '#sunwin-admin-hud .hud-row-user{font-weight:600;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#sunwin-admin-hud .hud-row-money{color:#f5c451;font-weight:700;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '#sunwin-admin-hud .hud-row-actions{display:flex;gap:4px;align-items:center;grid-column:1/-1}',
    '#sunwin-admin-hud input{width:100%;min-width:0;background:#120a08;border:1px solid #4a2d1e;border-radius:7px;color:#f6ead9;padding:4px 6px;font:inherit;font-size:11.5px;outline:none}',
    '#sunwin-admin-hud input:focus{border-color:#f5c451}',
    '#sunwin-admin-hud .hud-btn{background:#2c1a14;border:1px solid #4a2d1e;color:#f6ead9;border-radius:7px;padding:4px 8px;font:inherit;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}',
    '#sunwin-admin-hud .hud-btn:hover{border-color:#d79a2c;background:#382017}',
    '#sunwin-admin-hud .hud-btn-gold{background:linear-gradient(135deg,#ffe08a,#d79a2c);border-color:#f1c25a;color:#2a1206}',
    '#sunwin-admin-hud .hud-btn-gold:hover{background:linear-gradient(135deg,#ffe9a6,#e4a93a)}',
    '#sunwin-admin-hud .hud-note{color:#b79d86;font-size:11.5px;margin:0}',
    '#sunwin-admin-hud .hud-toast{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);background:#2a1810;border:1px solid #d79a2c;color:#f6ead9;border-radius:999px;padding:5px 12px;font-size:11.5px;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.5)}',
    '#sunwin-admin-hud .hud-toast.err{border-color:#ff6b5e;color:#ffd0cb}',
    '#sunwin-admin-hud .hud-pos{position:relative}'
  ].join('\n');
  document.head.appendChild(style);

  function h(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var toastTimer = null;
  var message = '';
  var messageError = false;

  function showMessage(text, isError) {
    message = text;
    messageError = !!isError;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { message = ''; render(); }, 2400);
    render();
  }

  function setCollapsed(value) {
    collapsed = !!value;
    try { window.localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch (err) { /* ignore */ }
    render();
  }

  function isModuleRegistered(name) {
    try {
      var entries = Array.from(System.entries());
      for (var i = 0; i < entries.length; i++) {
        if (entries[i][0] === name) return true;
      }
      return false;
    } catch (err) { return false; }
  }

  function syncGameAccount(user) {
    if (!user || typeof System === 'undefined' || !System.import) return;
    try {
      if (!isModuleRegistered('chunks:///_virtual/GameConfigManager.ts')) return;
      var apply = function (mod) {
        try {
          var G = mod && mod.GameConfigManager;
          if (!G) return;
          G.gold = user.balance;
          G.goldSafe = 0;
          G.username = user.username;
          G.displayName = user.displayName;
          G.uid = user.id;
          if (!G.loginInfo) G.loginInfo = JSON.stringify({ username: user.username, displayName: user.displayName });
          if (!isModuleRegistered('chunks:///_virtual/EventManager.ts')) return;
          System.import('chunks:///_virtual/EventManager.ts').then(function (E) {
            try {
              var key = E.EventKey && E.EventKey.RefreshMoney;
              if (key) E.eventManager.emit(key);
            } catch (err) { /* not logged in yet */ }
          }).catch(function () {});
        } catch (err) { /* game not ready */ }
      };
      System.import('chunks:///_virtual/GameConfigManager.ts').then(apply).catch(function () {});
    } catch (err) { /* game not ready */ }
  }

  function otherUsers(current) {
    return Store.listUsers().filter(function (user) { return user.id !== current.id; });
  }

  function render() {
    if (!root) return;
    var state = Store.getState();
    var current = Store.getCurrentUser();
    var users = state.users;
    var isAdmin = !!current && current.role === 'admin';

    var html = '<div class="hud-pos"><div class="hud-box">' +
      '<div class="hud-head">' +
        '<span class="hud-dot">SUN</span>' +
        '<span class="hud-title">SUNWIN ADMIN</span>' +
        '<a class="hud-ico" href="admin.html" title="Mở trang quản trị">Trang quản trị</a>' +
        '<button class="hud-ico" type="button" data-hud="toggle" title="Thu gọn / mở rộng">' + (collapsed ? '▲' : '▼') + '</button>' +
      '</div>' +
      '<div class="hud-body">';

    html += '<div class="hud-account"><label for="hud-account-select">Tài khoản</label>' +
      '<select id="hud-account-select" data-hud="switch">' +
      users.map(function (user) {
        return '<option value="' + h(user.id) + '"' + (current && user.id === current.id ? ' selected' : '') + '>' +
          h(user.username) + ' — ' + (user.role === 'admin' ? 'ADMIN' : 'Người chơi') + '</option>';
      }).join('') +
      '</select></div>';

    if (!current) {
      html += '<p class="hud-note">Chưa chọn tài khoản. <a href="admin.html" style="color:#f5c451">Đăng nhập admin</a></p>';
    } else {
      html += '<div class="hud-balance-card">' +
        '<div class="hud-balance-label"><span>Số dư</span>' +
        '<span class="hud-badge ' + (isAdmin ? 'hud-badge-admin' : '') + '">' + (isAdmin ? 'ADMIN' : 'NGƯỜI CHƠI') + '</span></div>' +
        '<div class="hud-balance">' + Store.formatMoney(current.balance) + '</div>' +
        '<div class="hud-name">@' + h(current.username) + ' · ' + h(current.displayName) + '</div>' +
        '</div>';

      if (isAdmin) {
        var others = otherUsers(current);
        var totalOther = others.reduce(function (sum, user) { return sum + user.balance; }, 0);
        html += '<div class="hud-section-title"><span>Chỉnh tiền tài khoản khác</span><span>' + Store.formatMoney(totalOther) + '</span></div>';
        html += '<div class="hud-list">';
        if (!others.length) {
          html += '<p class="hud-note">Chưa có tài khoản nào khác.</p>';
        } else {
          html += others.map(function (user) {
            return '<div class="hud-row" data-user="' + h(user.id) + '">' +
              '<span class="hud-row-user">' + h(user.username) + '</span>' +
              '<span class="hud-row-money">' + Store.formatMoney(user.balance) + '</span>' +
              '<div class="hud-row-actions">' +
                '<input type="text" inputmode="numeric" data-hud-input="' + h(user.id) + '" value="' + user.balance + '" aria-label="Số dư mới cho ' + h(user.username) + '">' +
                '<button type="button" class="hud-btn hud-btn-gold" data-hud="save" data-id="' + h(user.id) + '">Lưu</button>' +
                '<button type="button" class="hud-btn" data-hud="add" data-id="' + h(user.id) + '" data-delta="1000000">+1TR</button>' +
                '<button type="button" class="hud-btn" data-hud="add" data-id="' + h(user.id) + '" data-delta="-100000">-100K</button>' +
              '</div>' +
            '</div>';
          }).join('');
        }
        html += '</div>';
      } else {
        html += '<p class="hud-note">Chỉ tài khoản <b>admin</b> mới sửa được số dư. ' +
          '<a href="admin.html" style="color:#f5c451">Đăng nhập admin</a></p>';
      }
    }

    html += '</div>' +
      (message ? '<div class="hud-toast' + (messageError ? ' err' : '') + '">' + h(message) + '</div>' : '') +
      '</div></div>';

    root.innerHTML = html;
    root.classList.toggle('is-collapsed', collapsed);
  }

  function onRootClick(event) {
    var el = event.target.closest('[data-hud]');
    if (!el) return;
    var action = el.getAttribute('data-hud');
    if (action === 'toggle') {
      setCollapsed(!collapsed);
      return;
    }
    if (action === 'save') {
      var userId = el.getAttribute('data-id');
      var input = root.querySelector('input[data-hud-input="' + userId + '"]');
      if (!input) return;
      var value = Store.parseMoneyInput(input.value);
      if (value === null) { showMessage('Số tiền không hợp lệ', true); return; }
      var saved = Store.setBalance(userId, value, { note: 'Sửa nhanh từ HUD trong game' });
      if (!saved.ok) { showMessage(saved.error, true); return; }
      showMessage('Đã đặt ' + saved.user.username + ' = ' + Store.formatMoney(saved.user.balance));
      return;
    }
    if (action === 'add') {
      var targetId = el.getAttribute('data-id');
      var delta = Number(el.getAttribute('data-delta'));
      var result = Store.adjustBalance(targetId, delta, { note: 'Điều chỉnh nhanh từ HUD trong game' });
      if (!result.ok) { showMessage(result.error, true); return; }
      showMessage((delta > 0 ? '+' : '') + Store.formatNumber(delta) + ' ₫ → ' + result.user.username);
    }
  }

  function onRootChange(event) {
    var target = event.target;
    if (!target || target.getAttribute('data-hud') !== 'switch') return;
    Store.setCurrentUser(target.value);
  }

  function mount() {
    root = document.createElement('div');
    root.id = 'sunwin-admin-hud';
    document.body.appendChild(root);
    root.addEventListener('click', onRootClick);
    root.addEventListener('change', onRootChange);
    Store.subscribe(function () { render(); });
    render();
  }

  function syncLoop() {
    var current = Store.getCurrentUser();
    if (current) syncGameAccount(current);
  }

  Store.subscribe(function () {
    render();
    syncLoop();
  });

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
  setTimeout(syncLoop, 2500);
  setInterval(function () { syncLoop(); }, 5000);
})();
