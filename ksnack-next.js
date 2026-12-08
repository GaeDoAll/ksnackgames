/*!
 * K-스낵게임즈 공통 '다음 스낵 추천' 위젯 (ksnack-next.js)
 * 게임 결과 화면 등에 아래 한 줄만 넣으면, 아직 안 해본 게임 3개를 추천합니다.
 *   <div data-ksnack-next data-current="kakao-luck-defense"></div>
 *   <script defer src="https://ksnackgames.com/ksnack-next.js"></script>
 * - 포털(ksnackgames.com)의 스낵 도감 기록(localStorage)과 연동되어 현재 게임을 '정복'으로 기록합니다.
 * - 모든 링크는 같은 탭에서 ksnackgames.com/경로 로 이동합니다.
 * - 게임 코드에서 window.KSnackNext.refresh() 를 호출하면 추천을 다시 뽑습니다.
 */
(function () {
  if (window.KSnackNext) return;
  var PORTAL = "https://ksnackgames.com";
  var STORAGE_PLAYED = "ksnack_played_games";
  var STORAGE_LAST = "ksnack_last_played";
  var gamesCache = null;
  var allLiveCache = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function getPlayed() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_PLAYED) || "[]");
    } catch (_) {
      return [];
    }
  }
  function ensurePassSdk(cb) {
    if (window.KSnackPass) {
      if (cb) cb(window.KSnackPass);
      return;
    }
    var src = (location.hostname === "ksnackgames.com" ? "" : PORTAL) + "/ksnack-pass.js?v=20261208b";
    var existing = document.querySelector('script[src*="ksnack-pass.js"]');
    if (!existing) {
      var sc = document.createElement("script");
      sc.src = src;
      sc.async = true;
      sc.onload = function () {
        if (window.KSnackPass && cb) cb(window.KSnackPass);
      };
      document.head.appendChild(sc);
    } else if (cb) {
      existing.addEventListener("load", function () {
        if (window.KSnackPass) cb(window.KSnackPass);
      });
    }
  }

  function sendGameView(gameId) {
    if (!gameId || typeof fetch !== "function") return;
    try {
      var vid = localStorage.getItem("ksnack_vid");
      if (!vid) {
        vid = "v_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        localStorage.setItem("ksnack_vid", vid);
      }
      var sid = sessionStorage.getItem("ksnack_sid");
      if (!sid) {
        sid = "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem("ksnack_sid", sid);
      }
      var ua = navigator.userAgent || "";
      var dev = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone|ipod/i.test(ua) ? "mobile" : "desktop";
      var isSameHost =
        location.hostname === "ksnackgames.com" ||
        location.hostname === "www.ksnackgames.com";
      var endpoint = (isSameHost ? "" : PORTAL) + "/api/portal-analytics";
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          type: "game_view",
          gameId: gameId,
          visitorId: vid,
          sessionId: sid,
          host: location.hostname,
          device: dev,
          referrer: document.referrer || ""
        })
      }).catch(function () {});
    } catch (_) {}
  }

  function markPlayed(id) {
    if (!id) return;
    try {
      var p = getPlayed();
      if (p.indexOf(id) < 0) {
        p.push(id);
        localStorage.setItem(STORAGE_PLAYED, JSON.stringify(p));
      }
      localStorage.setItem(STORAGE_LAST, JSON.stringify({ id: id, at: Date.now() }));
    } catch (_) {}
    sendGameView(id);
    ensurePassSdk(function (pass) {
      pass.recordGamePlay(id);
    });
  }
  function absUrl(url) {
    if (!url) return PORTAL + "/";
    if (/^https?:\/\//.test(url)) return url;
    return (location.hostname === "ksnackgames.com" ? "" : PORTAL) + url;
  }
  function track(name, data) {
    try {
      if (typeof window.gtag === "function") window.gtag("event", name, data);
      if (typeof window.va === "function") window.va("event", { name: name, data: data });
    } catch (_) {}
  }
  function loadAllLive() {
    if (allLiveCache) return Promise.resolve(allLiveCache);
    var src = (location.hostname === "ksnackgames.com" ? "" : PORTAL) + "/games.json";
    return fetch(src, { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("games.json " + r.status);
        return r.json();
      })
      .then(function (list) {
        allLiveCache = (list || []).filter(function (g) {
          return g.status === "live" && g.url;
        });
        return allLiveCache;
      });
  }
  function loadGames() {
    if (gamesCache) return Promise.resolve(gamesCache);
    return loadAllLive().then(function (list) {
      gamesCache = list.filter(function (g) {
        return g.category !== "tool";
      });
      return gamesCache;
    });
  }
  function pick(games, currentId, n) {
    var played = getPlayed();
    var pool = games.filter(function (g) {
      return g.id !== currentId;
    });
    // 안 해본 게임 우선 → 그 안에서는 매번 다르게 섞기
    pool.sort(function (a, b) {
      var pa = played.indexOf(a.id) >= 0 ? 1 : 0;
      var pb = played.indexOf(b.id) >= 0 ? 1 : 0;
      if (pa !== pb) return pa - pb;
      return Math.random() - 0.5;
    });
    return pool.slice(0, n);
  }

  var CSS =
    "[data-ksnack-next]{display:block;width:100%;max-width:100% !important;min-width:0 !important;box-sizing:border-box;overflow:hidden !important}" +
    ".ksn-wrap{margin:14px 0 4px;padding:14px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,194,77,.28);font-family:Pretendard,-apple-system,'Segoe UI',sans-serif;text-align:left;width:100%;max-width:100% !important;min-width:0 !important;box-sizing:border-box;overflow:hidden !important}" +
    ".ksn-wrap *,.ksn-wrap *::before,.ksn-wrap *::after{box-sizing:border-box}" +
    ".ksn-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;min-width:0;flex-wrap:wrap}" +
    ".ksn-title{font-size:14px;font-weight:800;color:#ffc24d;margin:0;min-width:0}" +
    ".ksn-all{font-size:12px;color:#c9cfdb;text-decoration:underline;white-space:nowrap;flex-shrink:0}" +
    ".ksn-list{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0 !important;width:100%;max-width:100% !important}" +
    ".ksn-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.08);color:#f3f4f6;text-decoration:none;transition:transform .15s,border-color .15s;min-width:0 !important;width:100%;max-width:100% !important;box-sizing:border-box;overflow:hidden !important}" +
    ".ksn-item:hover{transform:translateY(-1px);border-color:#ffc24d}" +
    ".ksn-emoji{font-size:24px;line-height:1;flex:none}" +
    ".ksn-body{min-width:0 !important;flex:1 1 0%;overflow:hidden !important}" +
    ".ksn-name{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;font-size:13px;font-weight:800;line-height:1.35;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;overflow:hidden;max-width:100%}" +
    ".ksn-sum{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:11px;color:#aab2c0;line-height:1.35;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;overflow:hidden;margin-top:2px;max-width:100%}" +
    ".ksn-new{flex:none;font-size:10px;font-weight:800;color:#0b0e14;background:#ffc24d;border-radius:999px;padding:2px 7px}" +
    ".ksn-go{flex:none;font-size:13px;color:#ffc24d;font-weight:800}" +
    ".ksn-dock{position:fixed;left:calc(16px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9990;font-family:Pretendard,-apple-system,'Segoe UI',sans-serif;line-height:1.2}" +
    ".ksn-dock-pill{display:inline-flex;align-items:center;border-radius:999px;background:rgba(15,19,30,.92);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);border:1px solid rgba(255,194,77,.42);box-shadow:0 10px 28px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.08);overflow:hidden;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}" +
    ".ksn-dock-pill:hover{transform:translateY(-2px);border-color:#ffc24d;box-shadow:0 14px 34px rgba(0,0,0,.58),0 0 18px rgba(255,194,77,.18)}" +
    ".ksn-dock-home{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 13px 0 14px;color:#f8fafc;font-size:12.5px;font-weight:800;text-decoration:none;white-space:nowrap;transition:color .14s,background .14s,transform .1s}" +
    ".ksn-dock-home:hover{color:#ffc24d;background:rgba(255,194,77,.08)}" +
    ".ksn-dock-home:active,.ksn-dock-menu-btn:active{transform:scale(.97)}" +
    ".ksn-dock-home:focus-visible,.ksn-dock-menu-btn:focus-visible,.ksn-dock-close:focus-visible,.ksn-dock-main:focus-visible,.ksn-dock-link:focus-visible{outline:2px solid #ffc24d;outline-offset:-2px}" +
    ".ksn-dock-ico{width:15px;height:15px;flex:none;display:block}" +
    ".ksn-dock-div{width:1px;height:18px;background:rgba(255,255,255,.14);flex:none}" +
    ".ksn-dock-menu-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:40px;padding:0 14px 0 11px;background:transparent;border:none;color:#ffc24d;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;transition:background .14s,transform .1s}" +
    ".ksn-dock-menu-btn:hover{background:rgba(255,194,77,.12)}" +
    ".ksn-dock-pop{position:absolute;left:0;bottom:calc(100% + 10px);width:min(320px,calc(100vw - 24px));max-height:64vh;display:none;flex-direction:column;border-radius:16px;background:rgba(15,19,30,.97);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(255,194,77,.45);box-shadow:0 18px 48px rgba(0,0,0,.68);color:#f8fafc;overflow:hidden;transform-origin:bottom left}" +
    ".ksn-dock-pop.open{display:flex;animation:ksnPopIn .16s ease-out}" +
    "@keyframes ksnPopIn{from{opacity:0;transform:translateY(6px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}" +
    ".ksn-dock-pop-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);font-size:13px;font-weight:800;color:#ffc24d}" +
    ".ksn-dock-close{background:rgba(255,255,255,.08);border:none;color:#cbd5e1;width:28px;height:28px;border-radius:8px;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:background .12s,color .12s}" +
    ".ksn-dock-close:hover{background:rgba(255,255,255,.16);color:#fff}" +
    ".ksn-dock-pop-body{padding:8px;overflow-y:auto;display:flex;flex-direction:column;gap:4px}" +
    ".ksn-dock-main{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:11px;background:linear-gradient(135deg,rgba(255,194,77,.2),rgba(255,107,0,.16));border:1px solid rgba(255,194,77,.45);color:#fff;text-decoration:none;font-size:12px;font-weight:800;margin-bottom:4px;transition:border-color .12s,transform .12s}" +
    ".ksn-dock-main:hover{border-color:#ffc24d;transform:translateY(-1px)}" +
    ".ksn-dock-sec{padding:6px 6px 2px;font-size:10px;font-weight:800;color:#94a3b8;letter-spacing:.04em}" +
    ".ksn-dock-link{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;color:#e2e8f0;text-decoration:none;font-size:12px;font-weight:700;transition:background .12s}" +
    ".ksn-dock-link:hover{background:rgba(255,255,255,.08);color:#fff}" +
    ".ksn-dock-link.is-cur{background:rgba(255,194,77,.14);border:1px solid rgba(255,194,77,.35);color:#ffc24d}" +
    ".ksn-dock-link-t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".ksn-dock-badge{flex:none;font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(255,194,77,.2);color:#ffc24d}" +
    "@media (max-width:768px){html,body{overflow-x:hidden !important;overflow-x:clip !important;max-width:100% !important;overscroll-behavior-x:none}}" +
    "@media (max-width:480px){.ksn-dock{left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px))}.ksn-dock-home{min-height:38px;padding:0 11px 0 12px;font-size:12px}.ksn-dock-menu-btn{min-height:38px;padding:0 11px 0 9px;font-size:12px}}" +
    "@media (prefers-reduced-motion:reduce){.ksn-dock-pill,.ksn-dock-home,.ksn-dock-menu-btn,.ksn-dock-pop.open{transition:none;animation:none}}";

  function injectCss() {
    if (document.getElementById("ksn-style")) return;
    var s = document.createElement("style");
    s.id = "ksn-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function render(el, games) {
    var current = el.getAttribute("data-current") || "";
    var count = parseInt(el.getAttribute("data-count") || "3", 10);
    var picks = pick(games, current, count);
    if (!picks.length) return;
    var played = getPlayed();
    el.innerHTML =
      '<div class="ksn-wrap"><div class="ksn-head"><p class="ksn-title">🍿 다음 스낵 한 판 더?</p>' +
      '<a class="ksn-all" href="' + esc(absUrl("/")) + '" data-ksn-id="portal">전체 게임 보기</a></div><div class="ksn-list">' +
      picks
        .map(function (g) {
          var isNew = played.indexOf(g.id) < 0;
          return (
            '<a class="ksn-item" href="' + esc(absUrl(g.url)) + '" data-ksn-id="' + esc(g.id) + '">' +
            '<span class="ksn-emoji">' + esc(g.thumbEmoji || "🎮") + "</span>" +
            '<span class="ksn-body"><span class="ksn-name">' + esc(g.title) + '</span><span class="ksn-sum">' + esc(g.summary) + "</span></span>" +
            (isNew ? '<span class="ksn-new">안 해봄</span>' : "") +
            '<span class="ksn-go">▶</span></a>'
          );
        })
        .join("") +
      "</div></div>";
    Array.prototype.forEach.call(el.querySelectorAll("[data-ksn-id]"), function (a) {
      a.addEventListener("click", function () {
        var id = a.getAttribute("data-ksn-id");
        if (id !== "portal") markPlayed(id);
        track("cross_promo_click", { from_game: current, to_game: id });
      });
    });
  }

  var lastRefreshReportAt = 0;

  function refresh() {
    var targets = document.querySelectorAll("[data-ksnack-next]");
    if (!targets.length) return Promise.resolve();
    injectCss();
    var firstCur = targets[0].getAttribute("data-current") || document.documentElement.getAttribute("data-ksnack-game") || "";
    var now = Date.now();
    if (firstCur && now - lastRefreshReportAt > 15000) {
      lastRefreshReportAt = now;
      ensurePassSdk(function (pass) {
        if (pass && typeof pass.reportSession === "function") {
          pass.reportSession({ gameId: firstCur, completed: true, auto: false });
        }
      });
    }
    return loadGames()
      .then(function (games) {
        Array.prototype.forEach.call(targets, function (el) {
          render(el, games);
        });
      })
      .catch(function () {});
  }

  // 게임 안의 포털/다른 게임 링크가 새 탭으로 열리지 않도록 정리 (*.ksnackgames.com 서브도메인 → 메인 도메인 경로)
  var SUB_TO_PATH = { defense: "/defense", life: "/life", mbti: "/mbti", trade: "/trade", exit: "/exit", lunch: "/lunch" };
  function normalizeLinks() {
    Array.prototype.forEach.call(document.querySelectorAll('a[href*="ksnackgames.com"]'), function (a) {
      try {
        var u = new URL(a.href);
        var sub = u.hostname.replace(/\.ksnackgames\.com$/, "");
        if (u.hostname !== "ksnackgames.com" && u.hostname !== "www.ksnackgames.com" && SUB_TO_PATH[sub]) {
          a.href = PORTAL + SUB_TO_PATH[sub] + (u.pathname === "/" ? "" : u.pathname) + u.search + u.hash;
        } else if (u.hostname === "www.ksnackgames.com") {
          a.href = PORTAL + u.pathname + u.search + u.hash;
        } else if (u.hostname !== "ksnackgames.com") {
          return;
        }
        if (a.target === "_blank") a.removeAttribute("target");
      } catch (_) {}
    });
  }

  function isPortalHome() {
    var h = location.hostname;
    var p = location.pathname;
    return (h === "ksnackgames.com" || h === "www.ksnackgames.com") && (p === "/" || p === "/index.html");
  }

  function matchCurrent(g, currentId) {
    if (currentId && g.id === currentId) return true;
    var p = location.pathname.replace(/\/+$/, "");
    if (g.url && p && (p === g.url || p.indexOf(g.url + "/") === 0)) return true;
    return false;
  }

  function renderPortalDock(currentId) {
    if (isPortalHome() || document.getElementById("ksn-dock")) return;
    injectCss();
    var homeUrl = absUrl("/");
    var dock = document.createElement("div");
    dock.id = "ksn-dock";
    dock.className = "ksn-dock";
    var HOME_SVG = '<svg class="ksn-dock-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-5.5h3V21H18a1 1 0 0 0 1-1V9.5"/></svg>';
    var MENU_SVG = '<svg class="ksn-dock-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
    dock.innerHTML =
      '<div class="ksn-dock-pop" id="ksnDockPop" role="dialog" aria-label="K-스낵게임즈 메뉴">' +
        '<div class="ksn-dock-pop-head">' +
          '<span>🍿 K-스낵게임즈</span>' +
          '<button type="button" class="ksn-dock-close" id="ksnDockClose" aria-label="메뉴 닫기">✕</button>' +
        "</div>" +
        '<div class="ksn-dock-pop-body" id="ksnDockBody">' +
          '<a class="ksn-dock-main" href="' + esc(homeUrl) + '" data-ksn-dock="portal">' +
            '<span>🏠 메인 포털로 돌아가기</span><span>→</span>' +
          "</a>" +
          '<div class="ksn-dock-sec">전체 게임 · 도구 목록 불러오는 중...</div>' +
        "</div>" +
      "</div>" +
      '<div class="ksn-dock-pill">' +
        '<a class="ksn-dock-home" href="' + esc(homeUrl) + '" data-ksn-dock="home" aria-label="K-스낵게임즈 메인으로 돌아가기">' + HOME_SVG + '<span>홈으로</span></a>' +
        '<span class="ksn-dock-div" aria-hidden="true"></span>' +
        '<button type="button" class="ksn-dock-menu-btn" id="ksnDockBtn" aria-expanded="false" aria-controls="ksnDockPop" aria-label="전체 게임 및 도구 메뉴 열기">' + MENU_SVG + '<span>메뉴</span></button>' +
      "</div>";
    document.body.appendChild(dock);

    var pop = document.getElementById("ksnDockPop");
    var btn = document.getElementById("ksnDockBtn");
    var closeBtn = document.getElementById("ksnDockClose");
    var body = document.getElementById("ksnDockBody");
    var loaded = false;

    function setOpen(open) {
      pop.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && !loaded) {
        loaded = true;
        loadAllLive()
          .then(function (list) {
            var games = list.filter(function (g) { return g.category !== "tool"; });
            var tools = list.filter(function (g) { return g.category === "tool"; });
            function renderRows(items) {
              return items
                .map(function (g) {
                  var cur = matchCurrent(g, currentId);
                  return (
                    '<a class="ksn-dock-link' + (cur ? " is-cur" : "") + '" href="' + esc(absUrl(g.url)) + '" data-ksn-dock="' + esc(g.id) + '">' +
                      '<span>' + esc(g.thumbEmoji || "🎮") + "</span>" +
                      '<span class="ksn-dock-link-t">' + esc(g.title) + "</span>" +
                      (cur ? '<span class="ksn-dock-badge">현재</span>' : "") +
                    "</a>"
                  );
                })
                .join("");
            }
            body.innerHTML =
              '<a class="ksn-dock-main" href="' + esc(homeUrl) + '" data-ksn-dock="portal">' +
                '<span>🏠 K-스낵게임즈 메인 (전체 보기)</span><span>→</span>' +
              "</a>" +
              '<button type="button" class="ksn-dock-main" id="ksnDockRankBtn" style="width:100%;cursor:pointer;text-align:left;background:linear-gradient(135deg,rgba(56,189,248,.18),rgba(139,92,246,.16));border-color:rgba(56,189,248,.45)">' +
                '<span>🏆 실시간 통합·종목별 랭킹 보기</span><span>→</span>' +
              "</button>" +
              (games.length ? '<div class="ksn-dock-sec">🎮 스낵게임 · AI 아케이드</div>' + renderRows(games) : "") +
              (tools.length ? '<div class="ksn-dock-sec">🛠️ K-스낵툴즈</div>' + renderRows(tools) : "");
            var dockRankBtn = document.getElementById("ksnDockRankBtn");
            if (dockRankBtn) {
              dockRankBtn.addEventListener("click", function () {
                setOpen(false);
                ensurePassSdk(function (pass) {
                  if (pass && pass.openSnackRoom) pass.openSnackRoom("ranking");
                });
              });
            }
          })
          .catch(function () {
            body.innerHTML =
              '<a class="ksn-dock-main" href="' + esc(homeUrl) + '" data-ksn-dock="portal">' +
                '<span>🏠 K-스낵게임즈 메인으로 돌아가기</span><span>→</span>' +
              "</a>";
          });
      }
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var next = !pop.classList.contains("open");
      setOpen(next);
      if (next) track("portal_menu_open", { from_game: currentId || location.pathname });
    });
    closeBtn.addEventListener("click", function () {
      setOpen(false);
    });
    dock.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[data-ksn-dock]") : null;
      if (a) {
        track("portal_dock_click", { from_game: currentId || location.pathname, target: a.getAttribute("data-ksn-dock") });
      }
    });
    document.addEventListener("click", function (e) {
      if (pop.classList.contains("open") && !dock.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && pop.classList.contains("open")) setOpen(false);
    });
  }

  function inferCurrentIdFromPath() {
    var p = (location.pathname || "/").replace(/\/+$/, "") || "/";
    if (p === "/" || p === "/index.html") return "";
    var map = [
      ["/imageresizer/tools/mp3-to-mp4", "mp3tomp4"],
      ["/imageresizer/tools/video-compressor", "videoeditor"],
      ["/imageresizer", "imageresizer"],
      ["/tools/calculator", "calculator"],
      ["/tools/char-counter", "char-counter"],
      ["/tools/leave-calculator", "leave-calculator"],
      ["/tools/mbti-match", "mbti-match"],
      ["/sixoclocksurvivors", "six-oclock-survivors"],
      ["/office", "office"],
      ["/dev-survival", "dev-survival"],
      ["/marketer-survival", "marketer-survival"],
      ["/chaos", "chaos-battle"],
      ["/vault", "vault-king"],
      ["/balance", "balance-game"],
      ["/nbbang", "nbbang"],
      ["/passforge", "passforge"],
      ["/aiarcade", "vibe-arcade"],
      ["/news", "k-snack-news"],
      ["/trends", "realtime-trends"],
      ["/defense", "kakao-luck-defense"],
      ["/life", "korea-life-sim"],
      ["/mbti", "mbti-survival-game"],
      ["/trade", "trade-game"],
      ["/exit", "battery-run-game"],
      ["/lunch", "lunch-battle-game"],
      ["/sajang", "self-employed-survival"],
      ["/bridge", "bridge-commander"],
      ["/santa-mailbox", "santa-mailbox"],
      ["/xmas", "xmas-pinggye"],
      ["/walletdefense", "walletdefense"],
      ["/cafe", "cafe-survival"],
      ["/designer", "designer-survival"],
      ["/count", "count-gacha-masters"]
    ];
    for (var i = 0; i < map.length; i++) {
      if (p === map[i][0] || p.indexOf(map[i][0] + "/") === 0 || p.indexOf(map[i][0] + ".") === 0) {
        return map[i][1];
      }
    }
    return "";
  }

  function ensureKakaoWidget() {
    if (window.KSnackKakao) return;
    var src = (location.hostname === "ksnackgames.com" ? "" : PORTAL) + "/ksnack-kakao.js?v=20261207a";
    if (!document.querySelector('script[src*="ksnack-kakao.js"]')) {
      var sc = document.createElement("script");
      sc.src = src;
      sc.async = true;
      document.head.appendChild(sc);
    }
  }

  function init() {
    injectCss();
    ensurePassSdk();
    ensureKakaoWidget();
    var cur = document.querySelector("[data-ksnack-next][data-current]");
    var currentId = (cur && cur.getAttribute("data-current")) || document.documentElement.getAttribute("data-ksnack-game") || inferCurrentIdFromPath();
    markPlayed(currentId);
    normalizeLinks();
    renderPortalDock(currentId);
    refresh();
  }

  window.KSnackNext = { refresh: refresh, markPlayed: markPlayed, normalizeLinks: normalizeLinks };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
