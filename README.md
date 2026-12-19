# SUNWIN web dump — https://web.sunwin.supplies/

Static mirror of the SUNWIN web client + its public landing site (`sunwin.supplies`) + remote game bundles (`staticmt.net`).

## Layout

| Path | What it is |
|---|---|
| `web_root.html` | Raw `https://web.sunwin.supplies/` HTML (Cocos game shell, SystemJS loader, service-worker registration) |
| `index.html`, `faq`, `gioi-thieu`, `chinh-sach-*`, `tin-tuc`, ... | `sunwin.supplies` Nuxt landing site pages |
| `_nuxt/` | Landing site JS chunks (Nuxt build) |
| `images/`, `videos/` | Landing site media |
| `application.20b8c.js` | Cocos client bootstrap: settings path `src/settings.d689b.json`, token decrypt, QR helper, CryptoJS/QRCode bundled |
| `index.2bc38.js` | Entry: loads `application.20b8c.js` and `cc` |
| `src/settings.d689b.json` | Cocos 3.6.3 build settings: engine, design resolution 1280x640, all 97 bundle names + versions, plugin list, script packages |
| `src/chunks/bundle.36b5f.js` | Project script bundle (SystemJS modules: socket.io, msgpack, fingerprintjs, state-machine, game-network, auth-lib, ...) |
| `src/import-map.6f179.json`, `src/system.bundle.692e9.js`, `src/polyfills.bundle.5adbf.js` | SystemJS runtime + import map (`cc`, `wait-for-ammo-instantiation`) |
| `src/assets/bundles/miteks/plugins/*.js` | Loaded from `src/assets/...` due to relative settings path (events, hashmap, lodash, msgpack, socket.io, backup-resolution) |
| `cocos-js/` | Cocos Creator 3.6.3 engine chunks: `cc.5d74c.js`, `instantiated-dc11797e.js`, bullet/ammo wasm |
| `lib/` | `howler.min.js`, `common360_duo_fix_261219-1029.js` |
| `assets/internal`, `assets/resources`, `assets/main` | Local (web-host) Cocos bundles: engine internals, cacert stub, main scenes (`assets/entrypoint/scenes/*`) + main import pack & textures |
| `staticmt/bundles/<name>-<md5>/` | The 97 remote game bundles: `config.<ver>.json`, `index.<ver>.js`, `import/` JSON+data packs, `native/` images/bin/plists/audio |
| `style.e598y.css`, `sw.js`, `fav_icons/`, `manifest.json` | Game page CSS, service worker (calls backup-domain config on failure), icons |
| `_ext/` | Remote control-plane configs: `swebv363.json` (Bitbucket, full game config: domains, game list, livestream URLs), decoded Pastebin config, `bundle_config_*.json` (bundle version manifests) |
| `_analysis/api_commands.txt` | API command list extracted from the client bundle |
| `_meta/` | HTTP headers, crawl logs, manifests |
| `_tools/` | The exact Python mirror scripts used (re-runnable) |

## Architecture / boot chain

1. `index.html` registers `sw.js` scoped to path, loads SystemJS + import map, runs `System.import('./index.2bc38.js')`.
2. `index.2bc38.js` → `application.20b8c.js` → loads `cc` (Cocos 3.6.3) → `src/settings.d689b.json` → `cc.game.init/run` → scene `db://assets/entrypoint/scenes/web.scene` from `assets/main`.
3. `main/index.c1119.js` (obfuscated) reads remote control configs (`swebv363.json`, pastebin), sets localStorage `S_GAME_CONFIG`, fetches `https://staticmt.net/bundles/bundle_config.json`, then loads lazy game bundles from `https://staticmt.net/bundles/<bundle>-<md5>/` (`config.<ver>.json`, `index.<ver>.js`, `import/`, `native/`).
4. `web_root.html` has failover logic: service worker checks `<meta name="sw-valid" content="1">`; on error loads `web_domains` from `swebv363.json` (GitHub/Bitbucket mirror) and redirects to backup domain.

## Token param (application.20b8c.js)

`?token=` → `atob` → AES decrypt with:
- key `URnHkG8qnGetwct9` (Utf8)
- iv `1234567890123412` (Utf8, CryptoJS AES)
- result stored in `localStorage["data_from_lp"]`

## Server-side / control-plane hosts (from `_ext/swebv363.json` & bundle code)

- `rs_domain`: `https://staticmt.net/` (bundles, `bundles/bundle_config.json`)
- `rs_domain_88`: `https://bundle.sungame.net/`
- `standAloneRsDomain`: `https://minigame.sungame.net/`
- `api_domain`: `https://api.azhkthg1.com/`, `api100.azhkthg1.net` (`/gameapi/public/server-time`, `/gameapi/public/jackpot/all`, `/gameapi/public/user/vip`, `/gameapi/public/livestream/auth-stream`, `/gameapi/public/event/tasks`, `/gameapi/public/history/cleanup`)
- `host_domain` (cfg): `https://cfg.azhkthg1.com/` (`?command=regdis&bundle=com.gamebai.sunclub&appName=sunprod`, `?command=get-bid...`)
- tracking: `https://api.azhkthg1.net/et/v1/event-tracking`
- `sport_domain`: `https://sport.azhkthg1.com/`; sportbook bundle also uses `be.sb21.net`, `sportb2.com`, `tourfo.sb21.net`, ...
- `lp_domain`: `https://sunwin.accountant/`; `web_domains.sun.win`: `https://web.sunwin.accountant/`
- WebSockets in base bundle: `wss://websocket.swinshop.net/websocket3`, `wss://xgame.azhkthg1.net/sunphung`, `wss://shakedisk.sandboxg1.win/websocket`, `wss://livecasino.sandboxg1.win/{bcr,bcr8,chat}`
- Auth: `loginWebHash` POST to `IDdomainURL` with `{username, password, platformId, deviceId, advId, hash, brand, sessionId, timestamp}` where `hash = encrypt(username+password+platformId+deviceId+timestamp+HSK)`; `HSK` = base64 secret from persistent node (`getHSK()` = `atob(hw)` web / `ha` native). `refreshToken` command renews access token. `loginAccessToken` returns `{info, signature, accessToken, refreshToken, wsToken}`.
- Game bundles register SystemJS modules (`index.<ver>.js`) and per-bundle config maps `uuids[]`, `paths{}`, `types[]`, `packs{}` (`<packUuid>` → uuid indices), `versions.import` / `versions.native` (pairs of `uuidIndex, hash`).
- Import file naming: `import/<uuid[0:2]>/<uuid>.<hash>.json` (packs merged into one JSON array); native: `native/<expandedUuid[0:2]>/<expandedUuid>.<hash>.<ext>` (`.ttf` fonts use `native/<2>/<uuid>.<hash>/<name>.ttf`).
- `base` bundle contains the whole gameplay backend client: `GameHTTPNetwork` (`sendGET/sendPOST` with `Authorization: serverAccessToken`), `AuthenHandler`, `GameConfigManager` (all `?command=` URL builders), `GlobalVariables` constants.
- 97 remote bundles: card/mahjong, live casino (sicbo, baccarat, xocdia, taixiu, roulette), slots (cc30-*, slot_*), fish, keno, lode, sportbook, aviator, rongho, baucua, etc.

## Collected API command names (`_analysis/api_commands.txt`)

Finance/wallet: `fetchBankAccounts`, `fetchUSDTInfo`, `withdraw`, `cashout`, `createTransactionSlip`, `initWithdrawalSlip`, `confirmWithdrawalSlip`, `createTransactionSlipOTP`, `createUSDTTransactionSlip`, `fetchCardHistory`, `fetchTransactionSlipHistory`, `generateQRCode`, `fetchDepositComplains`, `createDepositComplain`, `submitDepositComplain`, `fetchBankLookup`, `fetchActiveCodePay`, `chargeCa`, `fetchInbox`, `fetchBanner`, `getAvatars`, `fetchTopSlotMachine`, `fetchSlotJackpotHistory`, `fetchSlotMachineHistory`, `refreshToken`, `loginAccessToken`, `checkLoginSmartpaySessionV2`, `verifyLoginSmartPayOTP`, `transferSmartPayOTP`, `getOTPCode`, `checkUserTransfer`, `deactivePhone`, `activePhone`, `getIP`, `regdis`, `get-bid`.

## Local server (native login/register + real game relay)

`server.py` serves this mirror and relays the live Sunwin HTTP/WebSocket API
through the same origin, so the client's **native** login popup, register popup
and all game bundles talk to the real backend without CORS failures or empty
domain configs.

```
python server.py            # http://127.0.0.1:8090/sunwin-dump/
python server.py 8090       # explicit port
start_server.bat            # Windows double-click
```

- Landing page: `http://127.0.0.1:8090/sunwin-dump/`
- Game page: `http://127.0.0.1:8090/sunwin-dump/game.html?t=<timestamp>`
- Admin page: `http://127.0.0.1:8090/sunwin-dump/admin.html`
- Relays: `/__sunwin_proxy?url=<https url>` (HTTP) and `/__sunwin_ws?url=<wss url>` (raw WebSocket tunnel, binary-safe, TLS upstream).
- `sunwin-proxy.js` only activates on loopback hosts. It rewrites cross-origin XHR/fetch/sendBeacon/EventSource/WebSocket calls to the relay; `staticmt.net` stays local and missing bundle files fall back to `staticmt.net`, missing web files fall back to `web.sunwin.supplies`.
- Native `LoginPopup` (`loginWebHash`) and `RegisterPopup` (`registerWebHash`) go through the proxy untouched; the old browser-local auth widget is skipped while `__SUNWIN_PROXY_ACTIVE` is set. On GitHub Pages (no server) the proxy script is inert.
- `live_game_catalog.json` holds the dumped ACS catalog: 49 `creatorGames`, 4 `slotGames`, server/livestream config and the 97-bundle manifest. Re-run `python tools/dump_live_catalog.py` from the workspace root to refresh.

## Credentials note

The account credentials supplied with the ticket are not required for the source dump; no authenticated session was created. To interact with the logged-in backend, POST `loginWebHash` to the API domain using the client's hash routine (see `base-.../index.70499.js`, `AuthenHandler` / `loginWebHash`).

## Native assets status

`import/` data (prefabs, scenes, animation, spine atlas payloads, etc.) and all `config`/`index` scripts are complete for all 97 bundles. `native/` binaries (png/bin/plist/mp3) are partially mirrored; staticmt.net rate-limits (HTTP 429 + Retry-After) bulk pulls. Resume the remaining native assets any time with:

```
python _tools/fetch_native_resume.py
```

(the script skips already-downloaded files, honours `Retry-After`, adapts pacing). It was left running in the background; check `_meta/native_resume_log.txt` or the count under `staticmt/bundles/*/native/`.
