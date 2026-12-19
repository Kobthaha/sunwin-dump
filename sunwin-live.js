(function (global) {
  'use strict';

  var Bots = global.SunwinBots;
  if (!Bots) return;
  if (global.__sunwinLiveMounted) return;
  global.__sunwinLiveMounted = true;

  var state = Bots.getState();
  var feedIndex = 0;
  var currentFeedId = null;
  var root = null;
  var els = {};
  var rotateTimer = null;

  var STYLE = [
    '#sunwin-live-root{position:fixed;left:14px;bottom:14px;z-index:2147481500;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none;font:13px/1.35 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;color:#f6ead9;max-width:min(420px,calc(100vw - 28px));text-align:left}',
    '#sunwin-live-root[hidden]{display:none}',
    '#sunwin-live-root .sl-pill{display:inline-flex;align-items:center;gap:7px;background:linear-gradient(180deg,rgba(35,20,16,.95),rgba(16,9,7,.95));border:1px solid rgba(215,154,44,.55);border-radius:999px;padding:6px 12px;box-shadow:0 8px 22px rgba(0,0,0,.45);backdrop-filter:blur(5px);white-space:nowrap;max-width:100%}',
    '#sunwin-live-root .sl-dot{width:8px;height:8px;border-radius:50%;background:#59d68b;flex:none;box-shadow:0 0 0 0 rgba(89,214,139,.55);animation:sl-pulse 1.6s infinite}',
    '@keyframes sl-pulse{0%{box-shadow:0 0 0 0 rgba(89,214,139,.55)}70%{box-shadow:0 0 0 7px rgba(89,214,139,0)}100%{box-shadow:0 0 0 0 rgba(89,214,139,0)}}',
    '#sunwin-live-root #sunwin-live-online b{color:#59d68b;font-weight:700;font-variant-numeric:tabular-nums}',
    '#sunwin-live-root #sunwin-live-jackpot{border-color:rgba(245,196,81,.7);color:#f5c451;font-weight:700;letter-spacing:.2px;font-variant-numeric:tabular-nums}',
    '#sunwin-live-root #sunwin-live-jackpot span.sl-cap{color:#b79d86;font-weight:700;font-size:10px;letter-spacing:.7px;text-transform:uppercase}',
    '#sunwin-live-root #sunwin-live-ticker{border-radius:12px;max-width:100%}',
    '#sunwin-live-root .sl-tag{color:#2a1206;background:linear-gradient(135deg,#ffe08a,#d79a2c);font-weight:800;font-size:10px;padding:1px 7px;border-radius:999px;letter-spacing:.4px;flex:none;text-transform:uppercase}',
    '#sunwin-live-root .sl-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:#f6ead9}',
    '#sunwin-live-root .sl-text b{color:#f5c451;font-weight:700}',
    '#sunwin-live-root .sl-text i{font-style:normal;color:#b79d86}',
    '@media (max-width:640px){#sunwin-live-root{left:8px;bottom:8px;gap:4px;max-width:calc(100vw - 16px)}#sunwin-live-root .sl-pill{padding:5px 9px;font-size:11.5px}#sunwin-live-root #sunwin-live-jackpot{display:none}#sunwin-live-root .sl-text{font-size:11.5px}}'
  ].join('\n');

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function mount() {
    if (root) return;
    var style = make('style');
    style.id = 'sunwin-live-style';
    style.textContent = STYLE;
    document.head.appendChild(style);

    root = make('div');
    root.id = 'sunwin-live-root';
    root.setAttribute('aria-live', 'off');

    var online = make('div', 'sl-pill');
    online.id = 'sunwin-live-online';
    online.appendChild(make('span', 'sl-dot'));
    var onlineText = make('span');
    var onlineStrong = make('b', null, '0');
    var onlineRest = make('span', null, ' người đang online');
    onlineText.appendChild(onlineStrong);
    onlineText.appendChild(onlineRest);
    online.appendChild(onlineText);
    els.onlineStrong = onlineStrong;

    var jackpot = make('div', 'sl-pill');
    jackpot.id = 'sunwin-live-jackpot';
    jackpot.appendChild(make('span', 'sl-cap', 'Jackpot'));
    els.jackpotValue = make('span', null, '0 ₫');
    jackpot.appendChild(els.jackpotValue);

    var ticker = make('div', 'sl-pill');
    ticker.id = 'sunwin-live-ticker';
    els.tickerTag = make('span', 'sl-tag', 'Thắng lớn');
    els.tickerText = make('span', 'sl-text');
    ticker.appendChild(els.tickerTag);
    ticker.appendChild(els.tickerText);

    root.appendChild(online);
    root.appendChild(jackpot);
    root.appendChild(ticker);
    document.body.appendChild(root);
  }

  function appendWinText(item) {
    var text = els.tickerText;
    text.textContent = '';
    text.appendChild(make('b', null, item.name));
    text.appendChild(document.createTextNode(item.kind === 'jackpot' ? ' vừa nổ ' : ' vừa thắng '));
    text.appendChild(make('b', null, Bots.formatMoney(item.amount)));
    text.appendChild(make('i', null, ' · ' + item.game));
    els.tickerTag.textContent = item.kind === 'jackpot' ? 'Jackpot' : 'Thắng lớn';
  }

  function renderTicker() {
    var feed = state.feed || [];
    if (!feed.length) {
      els.tickerTag.textContent = 'Sunwin';
      els.tickerText.textContent = 'Chào mừng bạn đến với Sunwin';
      return;
    }
    var item = feed[feedIndex % feed.length];
    appendWinText(item);
  }

  function rotateTicker() {
    var feed = state.feed || [];
    if (feed.length <= 1) return;
    feedIndex = (feedIndex + 1) % feed.length;
    renderTicker();
  }

  function render(nextState) {
    if (!root) return;
    if (nextState) state = nextState;
    if (!state.enabled) {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    els.onlineStrong.textContent = Bots.formatNumber(state.online);
    els.jackpotValue.textContent = Bots.formatMoney(state.jackpot ? state.jackpot.amount : 0);

    var feed = state.feed || [];
    var newestId = feed.length ? feed[0].id : null;
    if (newestId && newestId !== currentFeedId) {
      currentFeedId = newestId;
      feedIndex = 0;
      renderTicker();
    } else if (!feed.length) {
      renderTicker();
    }
  }

  function start() {
    mount();
    state = Bots.getState();
    render(state);
    if (!rotateTimer) rotateTimer = setInterval(rotateTicker, 4200);
    Bots.subscribe(function (nextState) { render(nextState); });
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})(window);
