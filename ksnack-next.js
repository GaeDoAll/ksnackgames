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
    var src = (location.hostname === "ksnackgames.com" ? "" : PORTAL) + "/ksnack-pass.js";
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
  function loadGames() {
    if (gamesCache) return Promise.resolve(gamesCache);
    var src = (location.hostname === "ksnackgames.com" ? "" : PORTAL) + "/games.json";
    return fetch(src, { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("games.json " + r.status);
        return r.json();
      })
      .then(function (list) {
        gamesCache = (list || []).filter(function (g) {
          return g.status === "live" && g.url && g.category !== "tool";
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
    ".ksn-wrap{margin:14px 0 4px;padding:14px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,194,77,.28);font-family:Pretendard,-apple-system,'Segoe UI',sans-serif;text-align:left}" +
    ".ksn-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px}" +
    ".ksn-title{font-size:14px;font-weight:800;color:#ffc24d;margin:0}" +
    ".ksn-all{font-size:12px;color:#c9cfdb;text-decoration:underline;white-space:nowrap}" +
    ".ksn-list{display:grid;gap:8px}" +
    ".ksn-item{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.08);color:#f3f4f6;text-decoration:none;transition:transform .15s,border-color .15s}" +
    ".ksn-item:hover{transform:translateY(-1px);border-color:#ffc24d}" +
    ".ksn-emoji{font-size:24px;line-height:1;flex:none}" +
    ".ksn-body{min-width:0;flex:1}" +
    ".ksn-name{display:block;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".ksn-sum{display:block;font-size:11px;color:#aab2c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}" +
    ".ksn-new{flex:none;font-size:10px;font-weight:800;color:#0b0e14;background:#ffc24d;border-radius:999px;padding:2px 7px}" +
    ".ksn-go{flex:none;font-size:13px;color:#ffc24d;font-weight:800}";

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

  function refresh() {
    var targets = document.querySelectorAll("[data-ksnack-next]");
    if (!targets.length) return Promise.resolve();
    injectCss();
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

  function init() {
    ensurePassSdk();
    var cur = document.querySelector("[data-ksnack-next][data-current]");
    var currentId = (cur && cur.getAttribute("data-current")) || document.documentElement.getAttribute("data-ksnack-game");
    markPlayed(currentId);
    normalizeLinks();
    refresh();
  }

  window.KSnackNext = { refresh: refresh, markPlayed: markPlayed, normalizeLinks: normalizeLinks };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
