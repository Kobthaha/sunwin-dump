(function () {
  'use strict';

  if (window.__sunwinLandingLoaded) return;
  window.__sunwinLandingLoaded = true;

  function gameUrl(extraQuery) {
    var base = new URL('game.html', window.location.href);
    return base.pathname + '?t=' + Date.now() + (extraQuery || '');
  }

  // "Truy cập web game" always leads straight to game.html?t=<timestamp>
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var btn = target.closest('#btnWeb, .btn-web, [aria-label="Truy cập web game"]');
    if (!btn) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    window.location.href = gameUrl('');
  }, true);

  function fieldError(form, name, message) {
    var node = form.querySelector(name === 'username' ? '.usernameError' : '.passwordError');
    if (node) node.textContent = message;
  }

  function clearFormErrors(form) {
    var nodes = form.querySelectorAll('.usernameError, .passwordError');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = '';
  }

  // Landing register forms (desktop inline form + register modal) create a local account,
  // open a game session and drop the player into game.html?t=<timestamp>.
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || !form.classList || !form.classList.contains('loginForm')) return;
    var Store = window.SunwinAdminStore;
    if (!Store) return;

    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();

    // With the local server running, accounts live on the real Sunwin backend.
    // Send the visitor to the native register flow in the game instead of
    // creating a browser-local account.
    if (window.__SUNWIN_PROXY_ACTIVE) {
      window.location.href = gameUrl('&register=1');
      return;
    }

    clearFormErrors(form);

    var userInput = form.querySelector('input[name="username"]');
    var passInput = form.querySelector('input[name="password"]');
    var username = userInput ? userInput.value.trim() : '';
    var password = passInput ? passInput.value : '';

    if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(username)) {
      fieldError(form, 'username', 'Tên đăng nhập 3–24 ký tự, chỉ a-z, 0-9, dấu . _ -');
      return;
    }
    if (password.length < 6) {
      fieldError(form, 'password', 'Mật khẩu tối thiểu 6 ký tự.');
      return;
    }

    var result = Store.registerUser({ username: username, password: password });
    if (!result.ok) {
      if (/tồn tại/i.test(result.error)) {
        fieldError(form, 'username', 'Tên đăng nhập đã tồn tại. Hãy đăng nhập trong game.');
      } else if (/Mật khẩu/i.test(result.error)) {
        fieldError(form, 'password', result.error);
      } else {
        fieldError(form, 'username', result.error);
      }
      return;
    }

    if (window.SunwinSession) window.SunwinSession.set(result.user.id);
    window.location.href = gameUrl('&registered=1');
  }, true);
})();
