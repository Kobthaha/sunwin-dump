System.register("chunks:///_virtual/appConfig-debug.ts",["cc"],(function(s){"use strict";var t;return{setters:[function(s){t=s.cclegacy}],execute:function(){t._RF.push({},"9d3edZk2hBPY5oEII46ZI4t","appConfig-debug",void 0);s("urlConstant",{API_URL:"https://api.staging.gmstd.dev/",SOCKET_URL:"wss://sock.staging.gmstd.dev",USER_TOKEN:"user_token",LOBBY_SCENE_NAME:"LobbyKTEK",LOGIN_SCENE_NAME:"LoginKTEK",IPMaster1:"wss://dev.fish.gmstd.dev/lobby-1999-santa/",IPMaster2:"wss://staging.fish.gmstd.dev/lobby-1998/",IPMaster3:"wss://staging.fish.gmstd.dev/lobby-1997/",IPMaster5:"wss://staging.fish.gmstd.dev/lobby-1995/",IPMaster6:"wss://staging.fish.gmstd.dev/lobby-1992/",IPMaster7:"wss://staging.fish.gmstd.dev/lobby-1990/",IPMaster8:"wss://staging.fish.gmstd.dev/lobby-1988/",IPMaster88:"wss://staging.fish.gmstd.dev/lobby-1993/",IS_SHOW_STATS:!0});t._RF.pop()}}}));

System.register("chunks:///_virtual/appConfig.ts",["cc"],(function(s){"use strict";var e;return{setters:[function(s){e=s.cclegacy}],execute:function(){e._RF.push({},"650e3JfT9RA5IR1piMVkU5L","appConfig",void 0);s("urlConstant",{API_URL:"aHV2c3c/KShpeWMle35le35kYSs6e3NjN28oNA==",SOCKET_URL:"d3JxOSsqcXRvOTsle35le35kYSs6e3Nj",IPMaster88:"d3JxOSsqa2Z7fW95Inp9ZGR/Z2AsO3hybDZsKTM=",IPMaster88NY:"d3JxOSsqa2Z7fW95Inp9ZGR/Z2AsO3hybDZufmgyMTA3Kw==",USER_TOKEN:"user_token",IS_DECODE:!0,IS_PRODUCTION:!0,FISH_CLIENT_TYPE:2,REMOTE_CONFIG_URL_FULL:"https://raw.githubusercontent.com/jamesgreenmango/configs/master/appConfig_sls_s_v2.json"});e._RF.pop()}}}));

System.register("chunks:///_virtual/mock",["./appConfig-debug.ts","./appConfig.ts","./mock.ts"],(function(){"use strict";return{setters:[null,null,null],execute:function(){}}}));

System.register("chunks:///_virtual/mock.ts",["cc"],(function(e){"use strict";var s;return{setters:[function(e){s=e.cclegacy}],execute:function(){s._RF.push({},"2c0c4scUH9Jea3wuRXHY40U","mock",void 0);e("mock",{isTurnOnBGMusic:!1,9999:"spinMiniGame",9998:"spinTotalWin",9996:"spinResultFreeSpin",9993:"spinWin",5999:"spinWin4",9989:"spinWin",userText:"user53",pwText:"pwduser53",userId:"aea847a9-9b40-4f27-8f04-b821152d9d95"});s._RF.pop()}}}));

(function(r) {
  r('virtual:///prerequisite-imports/mock', 'chunks:///_virtual/mock'); 
})(function(mid, cid) {
    System.register(mid, [cid], function (_export, _context) {
    return {
        setters: [function(_m) {
            var _exportObj = {};

            for (var _key in _m) {
              if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _m[_key];
            }
      
            _export(_exportObj);
        }],
        execute: function () { }
    };
    });
});