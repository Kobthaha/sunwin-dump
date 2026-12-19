(function () {
  'use strict';

  var Store = window.SunwinAdminStore;
  if (!Store) {
    document.body.textContent = 'Thiếu admin-store.js';
    return;
  }

  var $ = function (id) { return document.getElementById(id); };

  var els = {
    whoami: $('whoami'),
    logout: $('btn-logout'),
    loginView: $('login-view'),
    dashboard: $('dashboard-view'),
    loginForm: $('login-form'),
    loginUser: $('login-username'),
    loginPass: $('login-password'),
    loginError: $('login-error'),
    statAdminBalance: $('stat-admin-balance'),
    statAdminName: $('stat-admin-name'),
    statUsers: $('stat-users'),
    statUsersDetail: $('stat-users-detail'),
    statTotal: $('stat-total'),
    statOther: $('stat-other'),
    search: $('search-users'),
    toggleCreate: $('btn-toggle-create'),
    createForm: $('create-form'),
    cancelCreate: $('btn-cancel-create'),
    usersBody: $('users-body'),
    logList: $('log-list'),
    exportBtn: $('btn-export'),
    importFile: $('import-file'),
    resetBtn: $('btn-reset'),
    jsonBox: $('json-box'),
    copyJson: $('btn-copy-json'),
    accountSwitch: $('account-switch'),
    editModal: $('edit-modal'),
    editClose: $('edit-close'),
    editTitle: $('edit-title'),
    editSub: $('edit-sub'),
    editCurrent: $('edit-current'),
    editForm: $('edit-form'),
    editAmount: $('edit-amount'),
    editNote: $('edit-note'),
    editError: $('edit-error'),
    editCancel: $('edit-cancel'),
    quickAmounts: $('quick-amounts'),
    toast: $('toast'),
    botEnabled: $('bot-enabled'),
    botSpeed: $('bot-speed'),
    botOnlineBase: $('bot-online-base'),
    botBigWin: $('bot-bigwin'),
    botReset: $('bot-reset'),
    botOnlineSave: $('bot-online-save'),
    botAdd: $('bot-add'),
    botStatOnline: $('bot-stat-online'),
    botStatBots: $('bot-stat-bots'),
    botStatBalance: $('bot-stat-balance'),
    botStatRounds: $('bot-stat-rounds'),
    botStatJackpot: $('bot-stat-jackpot'),
    botUpdated: $('bot-updated'),
    botList: $('bot-list'),
    botFeed: $('bot-feed'),
    botChat: $('bot-chat')
  };

  var Bots = window.SunwinBots || null;

  var editingUserId = null;
  var searchTerm = '';
  var toastTimer = null;

  function h(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(message, isError) {
    els.toast.textContent = message;
    els.toast.classList.toggle('err', !!isError);
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 2600);
  }

  function timeText(ts) {
    try {
      var d = new Date(ts);
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    } catch (err) { return ''; }
  }

  function actionLabel(log) {
    if (log.action === 'set_balance') return 'Đặt số dư';
    if (log.action === 'add_balance') return 'Cộng tiền';
    if (log.action === 'sub_balance') return 'Trừ tiền';
    if (log.action === 'create_user') return 'Tạo tài khoản';
    if (log.action === 'register_user') return 'Đăng ký mới';
    if (log.action === 'delete_user') return 'Xoá tài khoản';
    if (log.action === 'seed') return 'Khởi tạo';
    if (log.action === 'import') return 'Nhập dữ liệu';
    return log.action;
  }

  function actionAmountText(log) {
    if (log.action === 'add_balance') return '+' + Store.formatNumber(log.after - log.before) + ' ₫';
    if (log.action === 'sub_balance') return '-' + Store.formatNumber(log.before - log.after) + ' ₫';
    if (log.action === 'set_balance' || log.action === 'seed') return (log.after == null ? '—' : Store.formatNumber(log.after) + ' ₫');
    if (log.action === 'create_user' || log.action === 'register_user') return (log.after == null ? '—' : Store.formatNumber(log.after) + ' ₫');
    if (log.action === 'delete_user') return '—';
    return '';
  }

  function renderLoginView(current) {
    els.loginView.hidden = false;
    els.dashboard.hidden = true;
    els.logout.hidden = !current;
    if (current) {
      els.whoami.innerHTML = 'Đang đăng nhập: <b>' + h(current.username) + '</b> (' + h(current.displayName) + ') — không phải admin';
    } else {
      els.whoami.textContent = '';
    }
  }

  function renderDashboard(current) {
    var state = Store.getState();
    var users = state.users;
    var total = users.reduce(function (sum, user) { return sum + user.balance; }, 0);
    var others = users.filter(function (user) { return user.id !== current.id; });
    var otherTotal = others.reduce(function (sum, user) { return sum + user.balance; }, 0);
    var admins = users.filter(function (user) { return user.role === 'admin'; }).length;
    var players = users.filter(function (user) { return user.role !== 'admin'; }).length;

    els.loginView.hidden = true;
    els.dashboard.hidden = false;
    els.logout.hidden = false;
    els.whoami.innerHTML = 'Xin chào, <b>' + h(current.displayName) + '</b> <span class="badge badge-admin">ADMIN</span>';

    els.statAdminBalance.textContent = Store.formatMoney(current.balance);
    els.statAdminName.textContent = '@' + current.username;
    els.statUsers.textContent = Store.formatNumber(users.length);
    els.statUsersDetail.textContent = admins + ' admin · ' + players + ' người chơi';
    els.statTotal.textContent = Store.formatMoney(total);
    els.statOther.textContent = Store.formatMoney(otherTotal);

    renderUsers(current);
    renderLogs();
    renderAccountSwitch(current, users);
    if (editingUserId && !users.some(function (user) { return user.id === editingUserId; })) {
      closeEdit();
    }
  }

  function renderUsers(current) {
    var users = Store.listUsers();
    var q = searchTerm.trim().toLowerCase();
    if (q) {
      users = users.filter(function (user) {
        return user.username.toLowerCase().indexOf(q) >= 0 || user.displayName.toLowerCase().indexOf(q) >= 0;
      });
    }
    if (!users.length) {
      els.usersBody.innerHTML = '<tr><td colspan="6" class="sub" style="padding:22px;text-align:center">Không có tài khoản phù hợp.</td></tr>';
      return;
    }
    els.usersBody.innerHTML = users.map(function (user) {
      var isSelf = user.id === current.id;
      var isAdmin = user.role === 'admin';
      var roleBadge = '<span class="badge ' + (isAdmin ? 'badge-admin' : '') + '">' + (isAdmin ? 'ADMIN' : 'NGƯỜI CHƠI') + '</span>';
      var youBadge = isSelf ? '<span class="badge badge-you">BẠN</span>' : '';
      var quick;
      if (isSelf) {
        quick = '<span class="sub">tài khoản của bạn</span>';
      } else {
        quick = '<span class="actions">' +
          '<button type="button" class="btn btn-sm" data-action="adjust" data-id="' + h(user.id) + '" data-delta="100000">+100K</button>' +
          '<button type="button" class="btn btn-sm" data-action="adjust" data-id="' + h(user.id) + '" data-delta="1000000">+1TR</button>' +
          '<button type="button" class="btn btn-sm btn-out" data-action="adjust" data-id="' + h(user.id) + '" data-delta="-100000">-100K</button>' +
          '</span>';
      }
      var buttons = '<span class="actions">' +
        '<button type="button" class="btn btn-sm btn-gold" data-action="edit" data-id="' + h(user.id) + '">Sửa tiền</button>' +
        (isSelf ? '' : '<button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="' + h(user.id) + '">Xoá</button>') +
        '</span>';
      return '<tr class="' + (isSelf ? 'is-self ' : '') + 'is-current">' +
        '<td><div class="uname">' + h(user.username) + youBadge + '</div><div class="sub">' + h(user.displayName) + '</div></td>' +
        '<td>' + h(user.displayName) + '</td>' +
        '<td>' + roleBadge + '</td>' +
        '<td class="right"><span class="balance">' + Store.formatMoney(user.balance) + '</span></td>' +
        '<td class="right">' + quick + '</td>' +
        '<td class="right">' + buttons + '</td>' +
        '</tr>';
    }).join('');
  }

  function renderLogs() {
    var logs = Store.getLogs(50);
    if (!logs.length) {
      els.logList.innerHTML = '<li><span class="sub">Chưa có thao tác nào.</span></li>';
      return;
    }
    els.logList.innerHTML = logs.map(function (log) {
      var amount = actionAmountText(log);
      var down = log.action === 'sub_balance';
      return '<li>' +
        '<span class="log-time">' + h(timeText(log.at)) + '</span>' +
        '<span class="log-main"><b>' + h(log.actor) + '</b> · ' + h(actionLabel(log)) + ' → <b>' + h(log.target) + '</b>' +
        (log.note ? ' <span class="sub">(' + h(log.note) + ')</span>' : '') + '</span>' +
        '<span class="log-amt' + (down ? ' down' : '') + '">' + h(amount) + '</span>' +
        '</li>';
    }).join('');
  }

  function renderAccountSwitch(current, users) {
    var html = '<h3>Chuyển tài khoản đang dùng (đồng bộ với HUD trong game)</h3><div class="switch-row">';
    html += users.map(function (user) {
      var active = user.id === current.id ? ' btn-gold' : '';
      return '<button type="button" class="btn btn-sm' + active + '" data-switch="' + h(user.id) + '">' +
        h(user.username) + ' — ' + h(Store.formatMoney(user.balance)) + '</button>';
    }).join('');
    html += '</div>';
    els.accountSwitch.innerHTML = html;
  }

  function renderBots() {
    if (!Bots) return;
    var state = Bots.getState();
    var bots = state.bots || [];
    var totalBalance = bots.reduce(function (sum, bot) { return sum + (Number(bot.balance) || 0); }, 0);

    els.botEnabled.checked = !!state.enabled;
    els.botSpeed.value = String(state.speed || 1);
    if (document.activeElement !== els.botOnlineBase) els.botOnlineBase.value = state.onlineBase;
    els.botStatOnline.textContent = Bots.formatNumber(state.online);
    els.botStatBots.textContent = Bots.formatNumber(bots.length);
    els.botStatBalance.textContent = Bots.formatMoney(totalBalance);
    els.botStatRounds.textContent = Bots.formatNumber(state.stats ? state.stats.rounds : 0);
    els.botStatJackpot.textContent = Bots.formatMoney(state.jackpot ? state.jackpot.amount : 0);
    els.botUpdated.textContent = 'Cập nhật: ' + Bots.formatTime(state.updatedAt);

    if (!bots.length) {
      els.botList.innerHTML = '<p class="muted">Chưa có bot.</p>';
    } else {
      els.botList.innerHTML = bots.map(function (bot) {
        return '<div class="bot-row">' +
          '<span class="bot-row-name">' + h(bot.name) + '</span>' +
          '<span class="bot-row-bal">' + Bots.formatMoney(bot.balance) + '</span>' +
          '<span class="bot-row-meta">' + h(bot.game) + ' · ' + h(bot.status || 'Đang chơi') + '</span>' +
          '<span class="bot-row-meta" style="text-align:right">' + Bots.formatNumber(bot.wins) + ' thắng / ' + Bots.formatNumber(bot.losses) + ' thua</span>' +
          '<span class="bot-row-actions">' +
            '<button type="button" class="btn btn-sm" data-bot-action="adjust" data-id="' + h(bot.id) + '" data-delta="10000000">+10TR</button>' +
            '<button type="button" class="btn btn-sm btn-out" data-bot-action="adjust" data-id="' + h(bot.id) + '" data-delta="-1000000">-1TR</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-bot-action="remove" data-id="' + h(bot.id) + '">Xoá</button>' +
          '</span>' +
          '</div>';
      }).join('');
    }

    var feed = state.feed || [];
    els.botFeed.innerHTML = feed.length ? feed.slice(0, 12).map(function (item) {
      return '<li><span class="feed-time">' + h(Bots.formatTime(item.at)) + '</span>' +
        '<b>' + h(item.name) + '</b> vừa ' + (item.kind === 'jackpot' ? 'nổ jackpot' : 'thắng') +
        ' <span class="win-amt' + (item.kind === 'jackpot' ? ' jackpot' : '') + '">' + h(Bots.formatMoney(item.amount)) + '</span>' +
        ' · ' + h(item.game) + '</li>';
    }).join('') : '<li class="muted">Chưa có bảng thắng.</li>';

    var chat = state.chat || [];
    els.botChat.innerHTML = chat.length ? chat.slice(0, 10).map(function (item) {
      return '<li><span class="feed-time">' + h(Bots.formatTime(item.at)) + '</span><b>' + h(item.name) + ':</b> ' + h(item.text) + '</li>';
    }).join('') : '<li class="muted">Chưa có chat.</li>';
  }

  function render() {
    var current = Store.getCurrentUser();
    if (!current || current.role !== 'admin') {
      renderLoginView(current);
      return;
    }
    renderDashboard(current);
    renderBots();
  }

  function openEdit(userId) {
    var user = Store.findUser(userId);
    if (!user) return;
    editingUserId = userId;
    els.editTitle.textContent = 'Sửa số dư — ' + user.username;
    els.editSub.textContent = 'Tài khoản: ' + user.displayName + ' (' + (user.role === 'admin' ? 'admin' : 'người chơi') + ')';
    els.editCurrent.textContent = Store.formatMoney(user.balance);
    els.editAmount.value = String(user.balance);
    els.editNote.value = '';
    els.editError.hidden = true;
    els.editModal.hidden = false;
    setTimeout(function () { els.editAmount.focus(); els.editAmount.select(); }, 20);
  }

  function refreshEditLabels() {
    if (!editingUserId) return;
    var user = Store.findUser(editingUserId);
    if (!user) { closeEdit(); return; }
    els.editCurrent.textContent = Store.formatMoney(user.balance);
  }

  function closeEdit() {
    editingUserId = null;
    els.editModal.hidden = true;
  }

  els.loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    els.loginError.hidden = true;
    var user = Store.authenticate(els.loginUser.value, els.loginPass.value);
    if (!user) {
      els.loginError.textContent = 'Sai tên đăng nhập hoặc mật khẩu.';
      els.loginError.hidden = false;
      return;
    }
    if (user.role !== 'admin') {
      els.loginError.textContent = 'Tài khoản "' + user.username + '" là người chơi, không có quyền admin.';
      els.loginError.hidden = false;
      return;
    }
    Store.setCurrentUser(user.id);
    els.loginPass.value = '';
    toast('Đã đăng nhập bằng ' + user.username);
    render();
  });

  els.logout.addEventListener('click', function () {
    Store.logout();
    toast('Đã đăng xuất');
    render();
  });

  els.search.addEventListener('input', function () {
    searchTerm = els.search.value || '';
    var current = Store.getCurrentUser();
    if (current && current.role === 'admin') renderUsers(current);
  });

  els.toggleCreate.addEventListener('click', function () {
    els.createForm.hidden = !els.createForm.hidden;
    if (!els.createForm.hidden) els.createForm.querySelector('input[name="username"]').focus();
  });

  els.cancelCreate.addEventListener('click', function () {
    els.createForm.reset();
    els.createForm.hidden = true;
  });

  els.createForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var data = new FormData(els.createForm);
    var balanceInput = String(data.get('balance') || '').trim();
    var result = Store.createUser({
      username: data.get('username'),
      password: data.get('password'),
      displayName: data.get('displayName'),
      role: data.get('role'),
      balance: balanceInput === '' ? 0 : Store.parseMoneyInput(balanceInput)
    });
    if (!result.ok) {
      toast(result.error, true);
      return;
    }
    els.createForm.reset();
    els.createForm.hidden = true;
    toast('Đã tạo tài khoản ' + result.user.username);
    render();
  });

  els.usersBody.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-action]');
    if (!button) return;
    var action = button.getAttribute('data-action');
    var userId = button.getAttribute('data-id');
    if (action === 'edit') {
      openEdit(userId);
    } else if (action === 'adjust') {
      var delta = Number(button.getAttribute('data-delta'));
      var result = Store.adjustBalance(userId, delta);
      if (!result.ok) { toast(result.error, true); return; }
      toast((delta > 0 ? '+' : '') + Store.formatNumber(delta) + ' ₫ → ' + result.user.username + ' (' + Store.formatMoney(result.user.balance) + ')');
      render();
    } else if (action === 'delete') {
      var user = Store.findUser(userId);
      if (!user) return;
      if (!window.confirm('Xoá tài khoản "' + user.username + '" (số dư ' + Store.formatMoney(user.balance) + ') ?')) return;
      var deleted = Store.deleteUser(userId);
      if (!deleted.ok) { toast(deleted.error, true); return; }
      toast('Đã xoá ' + user.username);
      render();
    }
  });

  els.quickAmounts.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-adjust]');
    if (!button || !editingUserId) return;
    var delta = Number(button.getAttribute('data-adjust'));
    var result = Store.adjustBalance(editingUserId, delta);
    if (!result.ok) { toast(result.error, true); return; }
    els.editAmount.value = String(result.user.balance);
    refreshEditLabels();
    toast((delta > 0 ? '+' : '') + Store.formatNumber(delta) + ' ₫');
    render();
  });

  els.editForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!editingUserId) return;
    var value = Store.parseMoneyInput(els.editAmount.value);
    if (value === null) {
      els.editError.textContent = 'Số tiền không hợp lệ. Nhập số từ 0 đến 999.999.999.999.';
      els.editError.hidden = false;
      return;
    }
    var result = Store.setBalance(editingUserId, value, { note: els.editNote.value.trim() });
    if (!result.ok) {
      els.editError.textContent = result.error;
      els.editError.hidden = false;
      return;
    }
    toast('Đã đặt số dư ' + result.user.username + ' = ' + Store.formatMoney(result.user.balance));
    closeEdit();
    render();
  });

  els.editClose.addEventListener('click', closeEdit);
  els.editCancel.addEventListener('click', closeEdit);
  els.editModal.addEventListener('click', function (event) {
    if (event.target === els.editModal) closeEdit();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !els.editModal.hidden) closeEdit();
  });

  els.accountSwitch.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-switch]');
    if (!button) return;
    Store.setCurrentUser(button.getAttribute('data-switch'));
    render();
  });

  els.exportBtn.addEventListener('click', function () {
    els.jsonBox.value = Store.exportStore();
    els.jsonBox.hidden = false;
    els.copyJson.hidden = false;
    els.jsonBox.focus();
    els.jsonBox.select();
    toast('Đã tạo JSON — bấm Sao chép JSON để lấy');
  });

  els.copyJson.addEventListener('click', function () {
    var done = function () { toast('Đã sao chép JSON vào clipboard'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(els.jsonBox.value).then(done, function () { els.jsonBox.select(); document.execCommand('copy'); done(); });
    } else {
      els.jsonBox.select();
      document.execCommand('copy');
      done();
    }
  });

  els.importFile.addEventListener('change', function () {
    var file = els.importFile.files && els.importFile.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var result = Store.importStore(String(reader.result || ''));
      els.importFile.value = '';
      if (!result.ok) { toast(result.error, true); return; }
      toast('Đã nhập dữ liệu tài khoản');
      render();
    };
    reader.onerror = function () {
      els.importFile.value = '';
      toast('Không đọc được file', true);
    };
    reader.readAsText(file);
  });

  els.resetBtn.addEventListener('click', function () {
    if (!window.confirm('Khôi phục dữ liệu mặc định? Toàn bộ thay đổi số dư sẽ mất.')) return;
    Store.resetStore();
    toast('Đã khôi phục dữ liệu mặc định');
    render();
  });

  Store.subscribe(function () { render(); });

  if (Bots) {
    els.botEnabled.addEventListener('change', function () {
      Bots.setEnabled(els.botEnabled.checked);
      toast(els.botEnabled.checked ? 'Đã bật bot & dữ liệu giả' : 'Đã tắt bot & dữ liệu giả');
      renderBots();
    });
    els.botSpeed.addEventListener('change', function () {
      Bots.setSpeed(Number(els.botSpeed.value));
      toast('Tốc độ bot: ' + els.botSpeed.options[els.botSpeed.selectedIndex].text);
      renderBots();
    });
    els.botBigWin.addEventListener('click', function () {
      var next = Bots.pushWinEvent();
      var latest = next.feed && next.feed[0];
      toast(latest ? latest.name + ' vừa thắng ' + Bots.formatMoney(latest.amount) : 'Đã bắn tin thắng lớn');
      renderBots();
    });
    els.botReset.addEventListener('click', function () {
      if (!window.confirm('Reset toàn bộ đội bot và bảng thắng về mặc định?')) return;
      Bots.reset();
      toast('Đã reset đội bot');
      renderBots();
    });
    els.botOnlineSave.addEventListener('click', function () {
      var value = Number(els.botOnlineBase.value);
      if (!isFinite(value) || value < 10) {
        toast('Số người online tối thiểu là 10.', true);
        return;
      }
      Bots.setOnlineBase(value);
      toast('Đã đặt online cơ bản: ' + Bots.formatNumber(value));
      renderBots();
    });
    els.botAdd.addEventListener('click', function () {
      var next = Bots.addBot();
      var newest = next.bots[next.bots.length - 1];
      toast(newest ? 'Đã thêm bot ' + newest.name : 'Đã thêm bot');
      renderBots();
    });
    els.botList.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-bot-action]');
      if (!button) return;
      var action = button.getAttribute('data-bot-action');
      var botId = button.getAttribute('data-id');
      if (action === 'adjust') {
        var delta = Number(button.getAttribute('data-delta'));
        var next = Bots.adjustBotBalance(botId, delta);
        var bot = next.bots.find(function (item) { return item.id === botId; });
        if (bot) toast(bot.name + ' → ' + Bots.formatMoney(bot.balance));
      } else if (action === 'remove') {
        var target = Bots.getState().bots.find(function (item) { return item.id === botId; });
        if (!target) return;
        if (!window.confirm('Xoá bot "' + target.name + '"?')) return;
        Bots.removeBot(botId);
        toast('Đã xoá bot ' + target.name);
      }
      renderBots();
    });
    Bots.subscribe(function () {
      var current = Store.getCurrentUser();
      if (current && current.role === 'admin') renderBots();
    });
  }

  render();
})();
