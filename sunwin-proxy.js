(function () {
  'use strict';

  // The local companion server only runs on loopback. On GitHub Pages this file is
  // inert and the previous offline auth widget keeps handling the page.
  var isLoopback = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(location.host);
  if (!isLoopback) return;

  if (window.__sunwinProxyLoaded) return;
  window.__sunwinProxyLoaded = true;
  window.__SUNWIN_PROXY_ACTIVE = true;

  var PROXY_PATH = '/__sunwin_proxy?url=';
  var WS_PATH = '/__sunwin_ws?url=';

  function shouldProxyHttp(input) {
    if (typeof input !== 'string') return false;
    if (!/^https?:\/\//i.test(input)) return false;
    try {
      var u = new URL(input, location.href);
      if (u.origin === location.origin) return false;
      // staticmt bundles are mirrored locally (game.html rewrites them and the
      // server falls back to staticmt.net for anything not mirrored).
      if (/(^|\.)staticmt\.net$/i.test(u.hostname)) return false;
      return true;
    } catch (err) {
      return false;
    }
  }

  function proxyHttpUrl(input) {
    return PROXY_PATH + encodeURIComponent(input);
  }

  function proxyWsUrl(input) {
    if (typeof input !== 'string') return input;
    if (!/^wss?:\/\//i.test(input)) return input;
    return WS_PATH + encodeURIComponent(input);
  }

  function rewriteFetchInput(input) {
    if (typeof input === 'string') {
      return shouldProxyHttp(input) ? proxyHttpUrl(input) : input;
    }
    if (input && typeof input.url === 'string' && shouldProxyHttp(input.url)) {
      return proxyHttpUrl(input.url);
    }
    return input;
  }

  /* ---- XMLHttpRequest ---- */
  var nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var next = url;
    if (typeof url === 'string' && shouldProxyHttp(url)) next = proxyHttpUrl(url);
    var args = Array.prototype.slice.call(arguments);
    args[1] = next;
    return nativeOpen.apply(this, args);
  };

  /* ---- fetch ---- */
  if (window.fetch) {
    var nativeFetch = window.fetch;
    window.fetch = function (input, init) {
      return nativeFetch.call(this, rewriteFetchInput(input), init);
    };
  }

  /* ---- sendBeacon ---- */
  if (navigator.sendBeacon) {
    var nativeBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) {
      if (typeof url === 'string' && shouldProxyHttp(url)) {
        try {
          window.fetch(proxyHttpUrl(url), { method: 'POST', body: data, keepalive: true }).catch(function () {});
          return true;
        } catch (err) {
          return nativeBeacon(url, data);
        }
      }
      return nativeBeacon(url, data);
    };
  }

  /* ---- WebSocket ---- */
  var NativeWebSocket = window.WebSocket;
  function ProxiedWebSocket(url, protocols) {
    var target = proxyWsUrl(url);
    if (arguments.length > 1) return new NativeWebSocket(target, protocols);
    return new NativeWebSocket(target);
  }
  ProxiedWebSocket.prototype = NativeWebSocket.prototype;
  ProxiedWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
  ProxiedWebSocket.OPEN = NativeWebSocket.OPEN;
  ProxiedWebSocket.CLOSING = NativeWebSocket.CLOSING;
  ProxiedWebSocket.CLOSED = NativeWebSocket.CLOSED;
  window.WebSocket = ProxiedWebSocket;

  /* ---- EventSource ---- */
  if (window.EventSource) {
    var NativeEventSource = window.EventSource;
    function ProxiedEventSource(url, config) {
      var target = (typeof url === 'string' && shouldProxyHttp(url)) ? proxyHttpUrl(url) : url;
      return config === undefined ? new NativeEventSource(target) : new NativeEventSource(target, config);
    }
    ProxiedEventSource.prototype = NativeEventSource.prototype;
    ProxiedEventSource.CONNECTING = NativeEventSource.CONNECTING;
    ProxiedEventSource.OPEN = NativeEventSource.OPEN;
    ProxiedEventSource.CLOSED = NativeEventSource.CLOSED;
    window.EventSource = ProxiedEventSource;
  }

  // Small diagnostic surface for the console.
  window.SunwinProxy = {
    active: true,
    http: proxyHttpUrl,
    ws: proxyWsUrl
  };

  // Landing register forms redirect to game.html?t=...&register=1. Once the
  // native lobby is up, open the source's own RegisterPopup instead of a
  // separate DOM form.
  if (/[?&]register=1(?:&|$)/.test(location.search)) {
    var tries = 0;
    var openNativeRegister = function () {
      tries += 1;
      try {
        if (typeof cc === 'undefined' || !cc.director || !cc.director.getScene) {
          if (tries > 120) clearInterval(timer);
          return;
        }
        var pc = null;
        (function walk(node, depth) {
          if (!node || depth > 22 || pc) return;
          var comp = node.getComponent && node.getComponent('PopupController');
          if (comp) { pc = comp; return; }
          var children = node.children || [];
          for (var i = 0; i < children.length; i++) walk(children[i], depth + 1);
        })(cc.director.getScene(), 0);
        if (pc && pc.showRegisterPopup) {
          clearInterval(timer);
          pc.showRegisterPopup();
        } else if (tries > 120) {
          clearInterval(timer);
        }
      } catch (err) {
        if (tries > 120) clearInterval(timer);
      }
    };
    var timer = setInterval(openNativeRegister, 400);
  }
})();
