(function (global) {
  'use strict';

  var KEY = 'sunwin_game_session_v1';

  function read() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.userId ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function set(userId) {
    var payload = { userId: String(userId), at: Date.now() };
    try { global.localStorage.setItem(KEY, JSON.stringify(payload)); } catch (err) { /* storage blocked */ }
    notify(payload);
    return payload;
  }

  function clear() {
    try { global.localStorage.removeItem(KEY); } catch (err) { /* storage blocked */ }
    notify(null);
  }

  function notify(detail) {
    try { global.dispatchEvent(new CustomEvent('sunwin-session-change', { detail: detail })); } catch (err) { /* CustomEvent unavailable */ }
  }

  global.addEventListener('storage', function (event) {
    if (event.key === KEY) notify(read());
  });

  global.SunwinSession = {
    KEY: KEY,
    get: read,
    set: set,
    clear: clear,
    userId: function () { var current = read(); return current ? current.userId : null; }
  };
})(window);
