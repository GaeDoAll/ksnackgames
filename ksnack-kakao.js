/*!
 * K-스낵게임즈 통합 카카오톡 로그인 · Vercel Blob 데이터 동기화 · 카카오톡 공유 SDK (ksnack-kakao.js)
 */
(function () {
  if (window.KSnackKakao) return;

  var PORTAL_ORIGIN = "https://ksnackgames.com";
  var KAKAO_JS_KEY = "1c5953f45e2e20998d672f37d03e9bec";
  var KAKAO_SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js";
  var STORAGE_PASS = "ksnack_pass_v1";
  var STORAGE_PLAYED = "ksnack_played_games";
  var isPortalHost =
    location.hostname === "ksnackgames.com" ||
    location.hostname === "www.ksnackgames.com";
  var API_BASE = (isPortalHost ? "" : PORTAL_ORIGIN) + "/api/auth/kakao";

  var state = {
    loaded: false,
    authenticated: false,
    user: null,
    data: null,
    menuOpen: false,
    syncing: false
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getMetaContent(selector, fallback) {
    var el = document.querySelector(selector);
    return (el && el.getAttribute("content")) || fallback || "";
  }

  function showToast(msg) {
    var id = "ksnackKakaoToast";
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.style.cssText =
        "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:100001;" +
        "background:#18181b;color:#fff;border:1px solid rgba(254,229,0,.45);border-radius:999px;" +
        "padding:10px 18px;font-size:13px;font-weight:600;box-shadow:0 12px 30px rgba(0,0,0,.45);" +
        "font-family:Pretendard,-apple-system,BlinkMacSystemFont,sans-serif;pointer-events:none;transition:opacity .2s;";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.style.opacity = "0";
    }, 2600);
  }

  function injectStyles() {
    if (document.getElementById("ksnackKakaoStyles")) return;
    var style = document.createElement("style");
    style.id = "ksnackKakaoStyles";
    style.textContent = [
      ".ksk-bar{display:inline-flex;align-items:center;gap:6px;position:relative;font-family:Pretendard,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}",
      ".ksk-bar.ksk-floating{position:fixed;top:auto;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));left:auto;z-index:9998;background:rgba(20,20,25,.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:5px 7px;border-radius:14px;border:1px solid rgba(255,255,255,.14);box-shadow:0 8px 24px rgba(0,0,0,.36);}",
      ".ksk-bar.ksk-floating .ksk-dropdown{top:auto;bottom:calc(100% + 8px);right:0;left:auto;}",
      ".ksk-btn{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:10px;font-size:12.5px;font-weight:700;cursor:pointer;border:1px solid transparent;white-space:nowrap;transition:transform .15s ease,filter .15s ease,border-color .15s ease;text-decoration:none;line-height:1;}",
      ".ksk-btn:hover{transform:translateY(-1px);filter:brightness(1.04);}",
      ".ksk-btn-login{background:#FEE500;color:#191919;border-color:#F5DC00;}",
      ".ksk-btn-share{background:rgba(255,255,255,.08);color:#f4f4f5;border-color:rgba(255,255,255,.16);}",
      "html[data-theme='light'] .ksk-btn-share{background:#f3f4f6;color:#18181b;border-color:#d4d4d8;}",
      ".ksk-btn-profile{background:rgba(254,229,0,.14);color:#FEE500;border-color:rgba(254,229,0,.42);padding:0 10px 0 6px;max-width:168px;}",
      "html[data-theme='light'] .ksk-btn-profile{background:#fff8cc;color:#5c4500;border-color:#e6c800;}",
      ".ksk-avatar{width:24px;height:24px;border-radius:50%;object-fit:cover;background:#FEE500;color:#191919;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex-shrink:0;}",
      ".ksk-nick{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:96px;}",
      ".ksk-dropdown{position:absolute;top:calc(100% + 8px);right:0;width:250px;background:#1e1e24;color:#f4f4f5;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:10px;box-shadow:0 16px 36px rgba(0,0,0,.5);z-index:100000;display:none;}",
      ".ksk-dropdown.open{display:block;}",
      ".ksk-dd-head{display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,.1);margin-bottom:8px;}",
      ".ksk-dd-name{font-size:13.5px;font-weight:700;}",
      ".ksk-dd-sub{font-size:11.5px;color:#a1a1aa;margin-top:2px;}",
      ".ksk-dd-stats{font-size:12px;color:#d4d4d8;background:rgba(255,255,255,.05);border-radius:8px;padding:8px 10px;margin-bottom:8px;line-height:1.5;}",
      ".ksk-dd-btn{width:100%;display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:8px;border:none;background:transparent;color:#e4e4e7;font-size:12.5px;font-weight:600;cursor:pointer;text-align:left;}",
      ".ksk-dd-btn:hover{background:rgba(255,255,255,.08);}",
      ".ksk-dd-btn.danger{color:#fca5a5;}",
      ".ksk-mobile-share{display:none;position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9990;align-items:center;gap:7px;height:42px;padding:0 15px;border-radius:999px;background:#FEE500;color:#191919;border:1px solid #F5DC00;font-family:Pretendard,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 10px 26px rgba(0,0,0,.42),0 4px 14px rgba(254,229,0,.28);transition:transform .15s ease,filter .15s ease;white-space:nowrap;}",
      ".ksk-mobile-share:active{transform:scale(.96);filter:brightness(.96);}",
      "@media (max-width:768px){.ksk-mobile-share{display:inline-flex;}}",
      "@media (max-width:640px){.ksk-btn{height:34px;padding:0 10px;font-size:11.5px;}.ksk-bar.ksk-floating{top:auto;right:auto;bottom:calc(64px + env(safe-area-inset-bottom,0px));left:10px;padding:4px 5px;}.ksk-bar.ksk-floating .ksk-dropdown{right:auto;left:0;}}"
    ].join("");
    document.head.appendChild(style);
  }

  function kakaoIconSvg() {
    return (
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<path d="M12 3C6.48 3 2 6.48 2 10.76c0 2.77 1.84 5.2 4.62 6.57-.2.74-.74 2.68-.85 3.1-.14.52.19.51.4.37.17-.11 2.62-1.78 3.68-2.5.7.1 1.42.15 2.15.15 5.52 0 10-3.48 10-7.69C22 6.48 17.52 3 12 3z"/>' +
      "</svg>"
    );
  }

  function getMountTarget() {
    var mount = document.getElementById("ksnackKakaoMount");
    if (mount) return { el: mount, floating: false };
    var headerActions = document.querySelector(".sticky-header .header-actions");
    if (headerActions) {
      mount = document.createElement("div");
      mount.id = "ksnackKakaoMount";
      headerActions.appendChild(mount);
      return { el: mount, floating: false };
    }
    var floating = document.getElementById("ksnackKakaoFloating");
    if (!floating) {
      floating = document.createElement("div");
      floating.id = "ksnackKakaoFloating";
      document.body.appendChild(floating);
    }
    return { el: floating, floating: true };
  }

  function readLocalPass() {
    try {
      var raw = localStorage.getItem(STORAGE_PASS);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function readLocalPlayed() {
    try {
      var raw = localStorage.getItem(STORAGE_PLAYED);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function mergeServerDataToLocal(serverData) {
    if (!serverData) return;
    try {
      if (Array.isArray(serverData.playedGames) && serverData.playedGames.length) {
        var localPlayed = readLocalPlayed();
        var merged = Array.from(new Set(localPlayed.concat(serverData.playedGames)));
        localStorage.setItem(STORAGE_PLAYED, JSON.stringify(merged));
      }
      if (serverData.snackPass && typeof serverData.snackPass === "object") {
        var localPass = readLocalPass();
        var sXp = Number(serverData.snackPass.xp) || 0;
        var lXp = Number(localPass && localPass.xp) || 0;
        if (!localPass || sXp > lXp) {
          localStorage.setItem(STORAGE_PASS, JSON.stringify(serverData.snackPass));
          if (window.KSnackPass && typeof window.KSnackPass.refreshUI === "function") {
            window.KSnackPass.refreshUI();
          }
        }
      }
    } catch (_) {}
  }

  function render() {
    if (!document.body) return;
    injectStyles();
    var target = getMountTarget();
    var bar = target.el.querySelector(".ksk-bar");
    if (!bar) {
      bar = document.createElement("div");
      target.el.appendChild(bar);
    }
    bar.className = "ksk-bar" + (target.floating ? " ksk-floating" : "");

    var shareBadge = "";
    if (window.KSnackPass && typeof window.KSnackPass.getShareStatus === "function") {
      var stShare = window.KSnackPass.getShareStatus();
      shareBadge = " (" + stShare.todayCount + "/" + stShare.maxCount + ")";
    }
    var shareBtnHtml =
      '<button type="button" class="ksk-btn ksk-btn-share" id="kskShareBtn" title="카카오톡 공유하고 랭킹점수·황금티켓 받기 (하루 최대 10회)">' +
      kakaoIconSvg() +
      '<span class="ksk-label">카톡 공유' + shareBadge + '</span>' +
      "</button>";

    if (!state.authenticated || !state.user) {
      bar.innerHTML =
        '<button type="button" class="ksk-btn ksk-btn-login" id="kskLoginBtn">' +
        kakaoIconSvg() +
        "<span>카카오 로그인</span>" +
        "</button>" +
        shareBtnHtml;
    } else {
      var u = state.user;
      var avatarHtml = u.profileImage
        ? '<img class="ksk-avatar" src="' + esc(u.profileImage) + '" alt="" />'
        : '<span class="ksk-avatar">' + esc((u.nickname || "K").slice(0, 1)) + "</span>";
      var playedCount = (state.data && Array.isArray(state.data.playedGames) ? state.data.playedGames.length : readLocalPlayed().length) || 0;
      var passData = (state.data && state.data.snackPass) || readLocalPass();
      var sc = passData && typeof passData.sc === "number" ? passData.sc : 0;

      bar.innerHTML =
        '<button type="button" class="ksk-btn ksk-btn-profile" id="kskProfileBtn" aria-expanded="' +
        (state.menuOpen ? "true" : "false") +
        '">' +
        avatarHtml +
        '<span class="ksk-nick">' +
        esc(u.nickname || "스낵러") +
        "</span>" +
        "</button>" +
        shareBtnHtml +
        '<div class="ksk-dropdown' +
        (state.menuOpen ? " open" : "") +
        '" id="kskDropdown">' +
        '<div class="ksk-dd-head">' +
        avatarHtml +
        '<div><div class="ksk-dd-name">' +
        esc(u.nickname || "스낵러") +
        '</div><div class="ksk-dd-sub">카카오 연동 완료 (전체 서브도메인 공유)</div></div>' +
        "</div>" +
        '<div class="ksk-dd-stats">' +
        "플레이한 게임: <strong>" + playedCount + "개</strong><br/>" +
        "보유 스낵코인: <strong>" + sc + " SC</strong>" +
        "</div>" +
        '<button type="button" class="ksk-dd-btn" id="kskSyncBtn"><span>☁️ 내 데이터 지금 저장</span><span>' +
        (state.syncing ? "저장중..." : "동기화") +
        "</span></button>" +
        '<button type="button" class="ksk-dd-btn danger" id="kskLogoutBtn"><span>🚪 로그아웃</span></button>' +
        "</div>";
    }

    var loginBtn = document.getElementById("kskLoginBtn");
    if (loginBtn) loginBtn.onclick = login;
    var shareBtn = document.getElementById("kskShareBtn");
    if (shareBtn) shareBtn.onclick = function () { share(); };
    var profileBtn = document.getElementById("kskProfileBtn");
    if (profileBtn) {
      profileBtn.onclick = function (e) {
        e.stopPropagation();
        state.menuOpen = !state.menuOpen;
        render();
      };
    }
    var syncBtn = document.getElementById("kskSyncBtn");
    if (syncBtn) {
      syncBtn.onclick = function () {
        syncNow({ forceSnackPass: true }).then(function (ok) {
          showToast(ok ? "카카오 계정에 데이터가 저장되었습니다!" : "저장에 실패했습니다.");
        });
      };
    }
    var logoutBtn = document.getElementById("kskLogoutBtn");
    if (logoutBtn) logoutBtn.onclick = logout;
  }

  function login() {
    var returnTo = encodeURIComponent(location.href);
    location.href = PORTAL_ORIGIN + "/api/auth/kakao/login?returnTo=" + returnTo;
  }

  function logout() {
    fetch(API_BASE + "/logout", {
      method: "POST",
      credentials: "include"
    })
      .catch(function () {})
      .finally(function () {
        state.authenticated = false;
        state.user = null;
        state.data = null;
        state.menuOpen = false;
        render();
        showToast("로그아웃되었습니다.");
      });
  }

  function syncNow(extra) {
    if (!state.authenticated) return Promise.resolve(false);
    state.syncing = true;
    render();
    var payload = {
      snackPass: readLocalPass(),
      playedGames: readLocalPlayed()
    };
    if (extra && typeof extra === "object") {
      Object.keys(extra).forEach(function (k) {
        payload[k] = extra[k];
      });
    }
    return fetch(API_BASE + "/data", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        state.syncing = false;
        if (res && res.ok && res.data) {
          state.data = res.data;
          render();
          return true;
        }
        render();
        return false;
      })
      .catch(function () {
        state.syncing = false;
        render();
        return false;
      });
  }

  function ensureKakaoSdk() {
    if (window.Kakao) {
      if (!window.Kakao.isInitialized()) {
        window.Kakao.init(KAKAO_JS_KEY);
      }
      return Promise.resolve(window.Kakao);
    }
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = KAKAO_SDK_URL;
      s.async = true;
      s.onload = function () {
        try {
          if (window.Kakao && !window.Kakao.isInitialized()) {
            window.Kakao.init(KAKAO_JS_KEY);
          }
          resolve(window.Kakao);
        } catch (err) {
          reject(err);
        }
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function share(opts) {
    opts = opts || {};
    var title = opts.title || getMetaContent('meta[property="og:title"]', document.title || "K-스낵게임즈");
    var desc =
      opts.description ||
      getMetaContent('meta[property="og:description"]', "설치 없이 바로 즐기는 5분 순삭 웹게임 놀이터!");
    var imageUrl =
      opts.imageUrl ||
      getMetaContent('meta[property="og:image"]', PORTAL_ORIGIN + "/og-portal.png?v=20261208");
    var url = opts.url || location.href;
    if (window.KSnackPass && typeof window.KSnackPass.getProfile === "function") {
      try {
        var prof = window.KSnackPass.getProfile();
        if (prof && prof.playerId && url.indexOf("ref=") < 0) {
          url += (url.indexOf("?") >= 0 ? "&" : "?") + "ref=" + encodeURIComponent(prof.playerId);
        }
      } catch (_) {}
    }

    function grantShareReward() {
      if (window.KSnackPass && typeof window.KSnackPass.claimKakaoShareReward === "function") {
        window.KSnackPass.claimKakaoShareReward(opts.roomLabel || "카톡공유");
        render();
      }
    }

    ensureKakaoSdk()
      .then(function (Kakao) {
        if (!Kakao || !Kakao.Share) throw new Error("Kakao.Share unavailable");
        Kakao.Share.sendDefault({
          objectType: "feed",
          content: {
            title: title,
            description: desc,
            imageUrl: imageUrl,
            link: {
              mobileWebUrl: url,
              webUrl: url
            }
          },
          buttons: [
            {
              title: "바로 플레이하기",
              link: {
                mobileWebUrl: url,
                webUrl: url
              }
            }
          ]
        });
        grantShareReward();
      })
      .catch(function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(function () {});
        }
        grantShareReward();
        showToast("카카오 공유 창을 열 수 없어 초대 링크를 복사했습니다.");
      });
  }

  function fetchMe() {
    return fetch(API_BASE + "/me", { credentials: "include", cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        state.loaded = true;
        if (res && res.ok && res.authenticated && res.user) {
          state.authenticated = true;
          state.user = res.user;
          state.data = res.data || null;
          mergeServerDataToLocal(state.data);
          // 로컬에 이미 진행된 데이터가 있고 서버가 비어있거나 구버전이면 자동 백업
          var localPass = readLocalPass();
          var localPlayed = readLocalPlayed();
          if (
            (localPass && (!state.data || !state.data.snackPass || (Number(localPass.xp) || 0) > (Number(state.data.snackPass.xp) || 0))) ||
            (localPlayed.length > ((state.data && state.data.playedGames && state.data.playedGames.length) || 0))
          ) {
            syncNow();
          }
        } else {
          state.authenticated = false;
          state.user = null;
          state.data = null;
        }
        render();
      })
      .catch(function () {
        state.loaded = true;
        render();
      });
  }

  var KAKAO_OPEN_CHAT_URL = "https://open.kakao.com/o/gWQM5t0i";

  function renderMobileShareButton() {
    if (!document.body) return;
    injectStyles();
    if (document.getElementById("kskMobileShareBtn")) return;
    var btn = document.createElement("button");
    btn.id = "kskMobileShareBtn";
    btn.type = "button";
    btn.className = "ksk-mobile-share";
    btn.setAttribute("aria-label", "카카오톡 오픈채팅방 참여하기");
    btn.innerHTML = kakaoIconSvg() + "<span>오픈채팅방</span>";
    btn.onclick = function () {
      var overlay = document.getElementById("openChatModalOverlay");
      if (overlay) {
        overlay.classList.remove("hidden");
      } else {
        window.open(KAKAO_OPEN_CHAT_URL, "_blank", "noopener,noreferrer");
      }
    };
    document.body.appendChild(btn);
  }

  function init() {
    render();
    renderMobileShareButton();
    fetchMe();
    document.addEventListener("click", function () {
      if (state.menuOpen) {
        state.menuOpen = false;
        render();
      }
    });
    // 주기적으로 로그인 유저 데이터 자동 저장 (15초마다 변경 시)
    var lastDigest = "";
    setInterval(function () {
      if (!state.authenticated) return;
      var digest = (localStorage.getItem(STORAGE_PASS) || "") + "|" + (localStorage.getItem(STORAGE_PLAYED) || "");
      if (digest !== lastDigest) {
        lastDigest = digest;
        syncNow();
      }
    }, 15000);
  }

  window.KSnackKakao = {
    login: login,
    logout: logout,
    share: share,
    syncNow: syncNow,
    recordGameScore: function (gameId, score, meta) {
      return syncNow({
        gameId: gameId,
        score: score,
        incrementPlay: true,
        meta: meta || {}
      });
    },
    getUser: function () {
      return state.authenticated ? state.user : null;
    },
    refresh: fetchMe
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
