(function () {
  const STORAGE_PLAYED = "ksnack_played_games";
  const STORAGE_THEME = "ksnack_theme";
  const STORAGE_IDEAS = "ksnack_ideas";
  const STORAGE_LAST_PLAYED = "ksnack_last_played";
  const STORAGE_FAVORITES = "ksnack_favorite_games";

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const FALLBACK_GAMES = [
    {
      id: "korea-life-sim",
      title: "대한민국 인생 시뮬레이터",
      category: "k-reality",
      categoryLabel: "K-현실고증",
      status: "live",
      badge: "BEST",
      featured: true,
      popularity: 99,
      releasedAt: "2026-11-22",
      playTime: "3~5분",
      tags: ["#현실고증", "#엔딩수집", "#인생역전"],
      summary: "흙수저부터 재벌까지, 당신의 선택으로 결정되는 한국형 인생 역전 드라마",
      url: "/life",
      thumbTheme: "amber",
      thumbEmoji: "🏢",
      thumbSub: "K-LIFE SIMULATOR",
      guide: {
        worldview: "대한민국에서 태어나 학업, 취업, 연애, 부동산, 투자까지 매 순간 선택의 기로에 서는 리얼 한국형 인생 시뮬레이션입니다.",
        tips: [
          "초반 스탯(건강·멘탈·자산) 밸런스를 무너뜨리지 않는 것이 0.1% 재벌 엔딩의 핵심입니다.",
          "단기 고수익 유혹에 빠지면 한 번에 파산 엔딩을 맞을 수 있으니 리스크 관리가 중요합니다.",
          "다양한 직업군과 히든 이벤트를 조합해 숨겨진 멀티 엔딩을 모두 수집해 보세요."
        ]
      }
    },
    {
      id: "mbti-survival-game",
      title: "과몰입 성향 생존기 (MBTI 서바이벌)",
      category: "mbti",
      categoryLabel: "심리·MBTI",
      status: "live",
      badge: "NEW",
      featured: false,
      popularity: 95,
      releasedAt: "2026-11-22",
      playTime: "3~5분",
      tags: ["#MBTI과몰입", "#가면vs본능", "#48종시나리오"],
      summary: "내 MBTI 본능대로 살 것인가, 생존을 위해 사회화 가면을 쓸 것인가? 7턴 극한 딜레마!",
      url: "/mbti",
      thumbTheme: "purple",
      thumbEmoji: "🧠",
      thumbSub: "MBTI SURVIVAL",
      guide: {
        worldview: "직장 생존기, 연애와 썸, 좀비 아포칼립스, 판타지 환생 등 4가지 테마 속 총 48개의 극한 딜레마가 펼쳐집니다.",
        tips: [
          "본인의 원래 MBTI와 반대되는 선택(사회화 가면)을 하면 현실 위기는 피하지만 멘탈 HP가 20~25 깎입니다.",
          "본능대로만 행동하면 멘탈은 회복되지만 '현실 위기' 게이지가 100%에 도달해 해고/손절/감염 엔딩을 맞을 수 있습니다.",
          "가면 착용률에 따라 [완벽한 사회화 가면러], [순도 100% 야생의 ENTP] 등 유머러스한 MZ 칭호가 발급됩니다."
        ]
      }
    }
  ];

  let games = [];
  let gamePlayCounts = {};
  let activeCategory = "all";
  let activeSort = "popular";
  let searchQuery = "";
  let activeMood = "";
  let heroSlides = [];
  let heroSlideIdx = 0;
  let heroAutoTimer = null;

  const el = {
    gamesGrid: document.getElementById("gamesGrid"),
    filterBar: document.getElementById("filterBar"),
    filterStatus: document.getElementById("filterStatus"),
    categoryPills: document.getElementById("categoryPills"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    sortSelect: document.getElementById("sortSelect"),
    heroPlayBtn: document.getElementById("heroPlayBtn"),
    heroRandomBtn: document.getElementById("heroRandomBtn"),
    dexProgressText: document.getElementById("dexProgressText"),
    dexBarFill: document.getElementById("dexBarFill"),
    dexStamps: document.getElementById("dexStamps"),
    guideAccordion: document.getElementById("guideAccordion"),
    btnThemeToggle: document.getElementById("btnThemeToggle"),
    btnOpenModal: document.getElementById("btnOpenModal"),
    btnCloseModal: document.getElementById("btnCloseModal"),
    modalOverlay: document.getElementById("modalOverlay"),
    ideaForm: document.getElementById("ideaForm"),
    ideaInput: document.getElementById("ideaInput"),
    contactInput: document.getElementById("contactInput"),
    toast: document.getElementById("toast")
  };

  function track(name, data = {}) {
    try {
      if (typeof window.va === "function") {
        window.va("event", { name, data });
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", name, data);
      }
      if (
        (name === "portal_play_click" || name === "portal_random_pick") &&
        data &&
        data.game_id
      ) {
        sendPortalAnalytics("play", { gameId: data.game_id });
      }
    } catch (_) {}
  }

  const ANALYTICS_ENDPOINT = "/api/portal-analytics";
  const FEEDBACK_ENDPOINT = "/api/feedback";
  const STORAGE_COUNTED = "ksnack_counted_v1";
  const PUBLIC_STATS_MIN_TODAY_VISITORS = 100; // 오늘 방문자가 이 수 이상일 때만 실시간 통계 위젯 공개
  const PUBLIC_LIVE_MIN = 3; // 동시 접속자가 이 수 이상일 때만 LIVE 배지 공개

  function getOrCreateAnalyticsId(storage, key, prefix) {
    try {
      const existing = storage.getItem(key);
      if (existing) return existing;
      const created = `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      storage.setItem(key, created);
      return created;
    } catch (_) {
      return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  function animateNumber(node, target, suffix = "") {
    if (!node) return;
    const end = Number(target || 0);
    const start = Number(node.dataset.val || 0);
    node.dataset.val = String(end);
    if (start === end && node.textContent !== "-") {
      node.textContent = `${end.toLocaleString("ko-KR")}${suffix}`;
      return;
    }
    const duration = 450;
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(start + (end - start) * eased);
      node.textContent = `${cur.toLocaleString("ko-KR")}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function syncGamePlayCounts(data) {
    if (!data || typeof data !== "object") return;
    const next = {};
    if (data.gamePlayCounts && typeof data.gamePlayCounts === "object") {
      for (const [id, count] of Object.entries(data.gamePlayCounts)) {
        const n = Number(count || 0);
        if (n > 0) next[id] = n;
      }
    } else if (Array.isArray(data.topGames)) {
      for (const item of data.topGames) {
        if (item && item.gameId) {
          const n = Number(item.totalPlays || 0);
          if (n > 0) next[item.gameId] = n;
        }
      }
    }
    if (JSON.stringify(gamePlayCounts) !== JSON.stringify(next)) {
      gamePlayCounts = next;
      if (activeSort === "popular") {
        renderGames();
      }
    }
  }

  let latestPortalStatsData = null;
  let latestGa4AllData = null;
  let latestGa4TodayData = null;
  let footerStatsMode = "visitors"; // "visitors" | "events" | "views"

  function cycleFooterStatsMode() {
    footerStatsMode =
      footerStatsMode === "visitors"
        ? "events"
        : footerStatsMode === "events"
          ? "views"
          : "visitors";
    if (latestPortalStatsData) renderFooterStats(latestPortalStatsData);
  }

  function fetchGa4FooterSummary() {
    if (latestGa4AllData && latestGa4TodayData) return;
    fetch("/analytics/api/analytics?range=all")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && json.overview) {
          latestGa4AllData = json.overview;
          if (latestPortalStatsData) renderFooterStats(latestPortalStatsData);
        }
      })
      .catch(() => {});

    fetch("/analytics/api/analytics?range=today")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && json.overview) {
          latestGa4TodayData = json.overview;
          if (latestPortalStatsData) renderFooterStats(latestPortalStatsData);
        }
      })
      .catch(() => {});
  }

  function renderFooterStats(data) {
    if (!data || !data.ok) return;
    latestPortalStatsData = data;
    fetchGa4FooterSummary();

    ["fsModeToggle", "fsTodayBtn", "fsTotalBtn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.dataset.bound) {
        el.dataset.bound = "1";
        el.addEventListener("click", cycleFooterStatsMode);
      }
    });

    const liveEl = document.getElementById("fsLiveText");
    const modeBtn = document.getElementById("fsModeToggle");
    const todayValEl = document.getElementById("fsTodayVal");
    const todaySubEl = document.getElementById("fsTodaySub");
    const totalValEl = document.getElementById("fsTotalVal");
    const totalSubEl = document.getElementById("fsTotalSub");

    if (liveEl) {
      liveEl.textContent = `LIVE ${Number(data.activeUsers ?? data.liveNow ?? 1).toLocaleString("ko-KR")}명 접속 중`;
    }

    const todayVisitors = Math.max(
      Number(data.today?.visitors || 0),
      Number(latestGa4TodayData?.activeUsers || 0)
    );
    const totalVisitors = Math.max(
      Number(data.total?.visitors || 0),
      Number(latestGa4AllData?.activeUsers || 0)
    );
    const todayViews = Math.max(
      Number(data.today?.views || 0),
      Number(latestGa4TodayData?.screenPageViews || 0)
    );
    const totalViews = Math.max(
      Number(data.total?.views || 0),
      Number(latestGa4AllData?.screenPageViews || 0)
    );
    const todayEvents = Math.max(
      todayViews + Number(data.today?.plays || 0),
      Number(latestGa4TodayData?.totalEvents || 0)
    );
    const totalEvents = Math.max(
      totalViews + Number(data.total?.plays || 0),
      Number(latestGa4AllData?.totalEvents || 0)
    );

    if (footerStatsMode === "events") {
      if (modeBtn) modeBtn.textContent = "이벤트";
      animateNumber(todayValEl, todayEvents, "건");
      animateNumber(totalValEl, totalEvents, "건");
      if (todaySubEl) todaySubEl.textContent = `페이지뷰 ${todayViews.toLocaleString("ko-KR")}회`;
      if (totalSubEl) totalSubEl.textContent = `누적 뷰 ${totalViews.toLocaleString("ko-KR")}회`;
    } else if (footerStatsMode === "views") {
      if (modeBtn) modeBtn.textContent = "페이지뷰";
      animateNumber(todayValEl, todayViews, "회");
      animateNumber(totalValEl, totalViews, "회");
      if (todaySubEl) todaySubEl.textContent = `이벤트 ${todayEvents.toLocaleString("ko-KR")}건`;
      if (totalSubEl) totalSubEl.textContent = `누적 이벤트 ${totalEvents.toLocaleString("ko-KR")}건`;
    } else {
      if (modeBtn) modeBtn.textContent = "방문자";
      animateNumber(todayValEl, todayVisitors, "명");
      animateNumber(totalValEl, totalVisitors, "명");
      if (todaySubEl) todaySubEl.textContent = `이벤트 ${todayEvents.toLocaleString("ko-KR")}건`;
      if (totalSubEl) totalSubEl.textContent = `누적 이벤트 ${totalEvents.toLocaleString("ko-KR")}건`;
    }
  }

  function renderPortalAnalytics(data) {
    if (!data || !data.ok) return;
    renderFooterStats(data);
    syncGamePlayCounts(data);

    // 방문자가 적을 때 공개 통계는 오히려 신뢰도를 떨어뜨리므로, 일정 규모 이상일 때만 노출합니다.
    const section = document.getElementById("portalAnalyticsSection");
    if (section) {
      const todayVisitorsCount = Number(data.today?.visitors || 0);
      section.hidden = todayVisitorsCount < PUBLIC_STATS_MIN_TODAY_VISITORS;
      if (section.hidden) return;
    }

    const liveBadge = document.getElementById("paLiveBadge");
    if (liveBadge) liveBadge.hidden = Number(data.liveNow || 0) < PUBLIC_LIVE_MIN;

    const liveText = document.getElementById("paLiveText");
    const updatedText = document.getElementById("paUpdatedText");
    const todayVisitors = document.getElementById("paTodayVisitors");
    const todayViews = document.getElementById("paTodayViews");
    const todayDelta = document.getElementById("paTodayDelta");
    const totalVisitors = document.getElementById("paTotalVisitors");
    const totalViews = document.getElementById("paTotalViews");
    const todayPlays = document.getElementById("paTodayPlays");
    const totalPlays = document.getElementById("paTotalPlays");
    const deviceRatio = document.getElementById("paDeviceRatio");
    const topSourceBadge = document.getElementById("paTopSourceBadge");
    const topSourceText = document.getElementById("paTopSourceText");
    const chartEl = document.getElementById("pa7DayChart");
    const topGamesEl = document.getElementById("paTopGamesList");

    if (liveText) liveText.textContent = `LIVE ${Number(data.liveNow || 1).toLocaleString("ko-KR")}명 접속 중`;
    if (updatedText && data.updatedAt) {
      const d = new Date(data.updatedAt);
      const timeStr = d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
      updatedText.textContent = `KST(한국시간) ${data.today?.date || ""} · ${timeStr} 업데이트`;
    }

    animateNumber(todayVisitors, data.today?.visitors || 0, "명");
    if (todayViews) todayViews.textContent = `오늘 조회수 ${Number(data.today?.views || 0).toLocaleString("ko-KR")}회`;

    if (todayDelta) {
      todayDelta.className = "pa-delta-badge";
      const g = data.today?.growthPct;
      if (typeof g === "number") {
        if (g > 0) {
          todayDelta.classList.add("is-up");
          todayDelta.textContent = `▲ +${g}%`;
        } else if (g < 0) {
          todayDelta.classList.add("is-down");
          todayDelta.textContent = `▼ ${g}%`;
        } else {
          todayDelta.textContent = "전일 동일";
        }
      } else {
        const yv = Number(data.yesterday?.visitors || 0);
        todayDelta.textContent = yv > 0 ? `어제 ${yv}명` : "TODAY";
      }
    }

    animateNumber(totalVisitors, data.total?.visitors || 0, "명");
    if (totalViews) totalViews.textContent = `누적 조회수 ${Number(data.total?.views || 0).toLocaleString("ko-KR")}회`;

    animateNumber(todayPlays, data.today?.plays || 0, "회");
    if (totalPlays) totalPlays.textContent = `오늘 기준 · 누적 ${Number(data.total?.plays || 0).toLocaleString("ko-KR")}회`;

    const dev = data.devices || {};
    const m = Number(dev.mobile || 0);
    const pc = Number(dev.desktop || 0) + Number(dev.tablet || 0);
    const devSum = m + pc;
    const mPct = devSum > 0 ? Math.round((m / devSum) * 100) : 0;
    const pcPct = devSum > 0 ? 100 - mPct : 0;
    if (deviceRatio) deviceRatio.textContent = devSum > 0 ? `모바일 ${mPct}% · PC ${pcPct}%` : "집계 중";

    const topSrc = Array.isArray(data.sources) && data.sources[0] ? data.sources[0] : null;
    if (topSourceBadge) topSourceBadge.textContent = topSrc ? topSrc.name : "DIRECT";
    if (topSourceText) {
      topSourceText.textContent =
        Array.isArray(data.sources) && data.sources.length > 0
          ? data.sources
              .slice(0, 3)
              .map((s) => `${s.name} ${s.count}`)
              .join(" · ")
          : "유입 경로 집계 중";
    }

    if (chartEl && Array.isArray(data.last7Days)) {
      const maxVal = Math.max(
        1,
        ...data.last7Days.map((d) => Math.max(Number(d.visitors || 0), Number(d.plays || 0)))
      );
      chartEl.innerHTML = data.last7Days
        .map((d, idx) => {
          const v = Number(d.visitors || 0);
          const p = Number(d.plays || 0);
          const vH = Math.max(4, Math.round((v / maxVal) * 92));
          const pH = Math.max(4, Math.round((p / maxVal) * 92));
          const isToday = idx === data.last7Days.length - 1;
          return `
            <div class="pa-bar-col ${isToday ? "is-today" : ""}" title="${d.date} | 방문자 ${v}명 · 조회 ${d.views}회 · 실행 ${p}회">
              <span class="pa-bar-val">${v}</span>
              <div class="pa-bar-pair">
                <div class="pa-bar pa-bar-visitor" style="height:${vH}%"></div>
                <div class="pa-bar pa-bar-play" style="height:${pH}%"></div>
              </div>
              <span class="pa-bar-label">${isToday ? "오늘" : d.label}</span>
            </div>`;
        })
        .join("");
    }

    if (topGamesEl) {
      const items = Array.isArray(data.topGames) ? data.topGames : [];
      if (items.length === 0) {
        topGamesEl.innerHTML = `<div class="pa-skeleton">게임을 플레이하면 실시간 인기 순위가 집계됩니다!</div>`;
      } else {
        const maxPlays = Math.max(1, ...items.map((g) => Number(g.totalPlays || 0)));
        const gameMap = new Map(games.map((g) => [g.id, g]));
        topGamesEl.innerHTML = items
          .map((item, i) => {
            const meta = gameMap.get(item.gameId);
            const title = meta ? meta.title : item.gameId;
            const emoji = meta ? meta.thumbEmoji : "🎮";
            const pct = Math.max(8, Math.round((item.totalPlays / maxPlays) * 100));
            return `
              <div class="pa-top-item">
                <div class="pa-top-row">
                  <span class="pa-top-name">
                    <span class="pa-rank ${i === 0 ? "top-1" : ""}">${i + 1}</span>
                    <span>${emoji} ${title}</span>
                  </span>
                  <span class="pa-top-count">오늘 ${item.todayPlays} · 누적 ${item.totalPlays}</span>
                </div>
                <div class="pa-top-track">
                  <div class="pa-top-fill" style="width:${pct}%"></div>
                </div>
              </div>`;
          })
          .join("");
      }
    }
  }

  function getSharedVisitorId() {
    let fromCookie = "";
    try {
      const m = document.cookie.match(/(?:^|; )ksnack_vid=([^;]*)/);
      if (m) fromCookie = decodeURIComponent(m[1]);
    } catch (_) {}
    let fromStorage = "";
    try {
      fromStorage = localStorage.getItem("ksnack_vid") || "";
    } catch (_) {}
    const vid =
      fromCookie ||
      fromStorage ||
      `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      if (fromStorage !== vid) localStorage.setItem("ksnack_vid", vid);
    } catch (_) {}
    try {
      if (fromCookie !== vid) {
        const domainAttr = location.hostname.endsWith("ksnackgames.com")
          ? "; domain=.ksnackgames.com"
          : "";
        document.cookie = `ksnack_vid=${encodeURIComponent(vid)}${domainAttr}; path=/; max-age=31536000; SameSite=Lax`;
      }
    } catch (_) {}
    return vid;
  }

  async function sendPortalAnalytics(type, extra = {}) {
    try {
      const visitorId = getSharedVisitorId();
      const sessionId = getOrCreateAnalyticsId(sessionStorage, "ksnack_sid", "s");
      let isNewVisitor = false;
      if (type === "visit") {
        isNewVisitor = !localStorage.getItem(STORAGE_COUNTED);
      }

      const payload = {
        type,
        visitorId,
        sessionId,
        isNewVisitor,
        referrer: document.referrer || "",
        ...extra,
      };

      const res = await fetch(ANALYTICS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: type === "play",
      });

      if (!res.ok) {
        if (type === "visit" || type === "heartbeat") {
          const fallbackRes = await fetch(ANALYTICS_ENDPOINT, { cache: "no-store" });
          if (fallbackRes.ok) {
            const fallbackData = await fallbackRes.json();
            renderPortalAnalytics(fallbackData);
            return fallbackData;
          }
        }
        return null;
      }
      if (type === "visit" && isNewVisitor) {
        try {
          localStorage.setItem(STORAGE_COUNTED, "1");
        } catch (_) {}
      }
      const data = await res.json();
      renderPortalAnalytics(data);
      return data;
    } catch (_) {
      return null;
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.add("hidden"), 2500);
  }

  function getPlayedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_PLAYED);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  // 같은 탭에서 게임으로 이동하므로, 클릭 순간에는 저장만 하고 화면은 다시 그리지 않습니다.
  // (클릭 중인 링크를 다시 그리면 이동이 취소될 수 있음)
  function recordPlayed(gameId) {
    const played = getPlayedIds();
    if (!played.includes(gameId)) {
      played.push(gameId);
      try {
        localStorage.setItem(STORAGE_PLAYED, JSON.stringify(played));
      } catch (_) {}
    }
    try {
      localStorage.setItem(STORAGE_LAST_PLAYED, JSON.stringify({ id: gameId, at: Date.now() }));
    } catch (_) {}
    if (window.KSnackPass) {
      window.KSnackPass.recordGamePlay(gameId, { silent: true });
    }
  }

  function markPlayed(gameId) {
    recordPlayed(gameId);
    renderSnackDex();
    renderGames();
  }

  function renderSnackDex() {
    const liveGames = games.filter((g) => g.status === "live");
    const played = getPlayedIds();
    const conquered = liveGames.filter((g) => played.includes(g.id));
    const total = liveGames.length;
    const pct = total === 0 ? 0 : Math.round((conquered.length / total) * 100);

    el.dexProgressText.textContent =
      conquered.length === total && total > 0
        ? `${conquered.length} / ${total} 완료`
        : `${conquered.length} / ${total} (${pct}%)`;
    el.dexBarFill.style.width = `${pct}%`;

    const dexRingFill = document.getElementById("dexRingFill");
    if (dexRingFill) {
      const circumference = 94.25;
      dexRingFill.style.strokeDashoffset = String(circumference * (1 - pct / 100));
    }

    const dexMiniPreview = document.getElementById("dexMiniPreview");
    if (dexMiniPreview) {
      const previewSource = conquered.length > 0 ? conquered.slice(-3) : liveGames.slice(0, 3);
      dexMiniPreview.innerHTML = previewSource
        .map((g) => `<span class="dex-mini-dot">${escapeHtml(g.thumbEmoji || "🎮")}</span>`)
        .join("");
    }

    const dexCard = document.getElementById("snackDexCard");
    const dexToggleBtn = document.getElementById("dexToggleBtn");
    const dexExpandPanel = document.getElementById("dexExpandPanel");
    const dexCloseBtn = document.getElementById("dexCloseBtn");
    if (dexCard && dexToggleBtn && dexExpandPanel && !dexToggleBtn.dataset.wired) {
      dexToggleBtn.dataset.wired = "1";
      const setDexOpen = (open) => {
        dexCard.classList.toggle("is-open", open);
        dexExpandPanel.hidden = !open;
        dexToggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      };
      dexToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setDexOpen(dexExpandPanel.hidden);
      });
      if (dexCloseBtn) {
        dexCloseBtn.addEventListener("click", () => setDexOpen(false));
      }
      document.addEventListener("click", (e) => {
        if (!dexExpandPanel.hidden && !dexCard.contains(e.target)) {
          setDexOpen(false);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !dexExpandPanel.hidden) {
          setDexOpen(false);
        }
      });
    }

    const ordered = [...liveGames].sort((a, b) => Number(played.includes(a.id)) - Number(played.includes(b.id)));
    el.dexStamps.innerHTML = ordered
      .map((g) => {
        const isDone = played.includes(g.id);
        return `<a class="dex-tile ${isDone ? "done" : ""}" href="${escapeHtml(g.url)}" data-dex-id="${escapeHtml(g.id)}" data-dex-title="${escapeHtml(g.title)}" data-dex-done="${isDone ? "1" : "0"}" title="${escapeHtml(g.title)}" aria-label="${escapeHtml(g.title)}">${escapeHtml(g.thumbEmoji || "🎮")}</a>`;
      })
      .join("");

    let hoverInfo = document.getElementById("dexHoverInfo");
    if (!hoverInfo && el.dexStamps.parentElement) {
      hoverInfo = document.createElement("div");
      hoverInfo.id = "dexHoverInfo";
      hoverInfo.className = "dex-hover-info";
      el.dexStamps.parentElement.appendChild(hoverInfo);
    }
    const defaultHint = "아이콘에 마우스를 올리면 게임 이름을, 클릭하면 바로 플레이할 수 있어요";
    if (hoverInfo) hoverInfo.textContent = defaultHint;

    el.dexStamps.querySelectorAll("[data-dex-id]").forEach((a) => {
      a.addEventListener("mouseenter", () => {
        if (!hoverInfo) return;
        const done = a.dataset.dexDone === "1";
        hoverInfo.textContent = `${done ? "✅ 정복 완료" : "⚪ 미정복"} · ${a.dataset.dexTitle}`;
      });
      a.addEventListener("mouseleave", () => {
        if (hoverInfo) hoverInfo.textContent = defaultHint;
      });
      a.addEventListener("click", () => {
        recordPlayed(a.dataset.dexId);
        track("portal_play_click", { game_id: a.dataset.dexId, source: "dex" });
      });
    });
  }

  // 애드센스 심사 중 '미완성(공사 중)' 사유를 피하기 위해 출시 예정(soon) 카드는 숨김 처리합니다.
  const HIDE_SOON_GAMES = true;

  function getFavoriteIds() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_FAVORITES) || "[]");
    } catch (_) {
      return [];
    }
  }

  function updateFavBadge() {
    const countStr = String(getFavoriteIds().length);
    const badge = document.getElementById("favCountBadge");
    if (badge) badge.textContent = countStr;
    const menuBadge = document.getElementById("menuFavCount");
    if (menuBadge) menuBadge.textContent = countStr;
  }

  function toggleFavorite(gameId) {
    const favs = getFavoriteIds();
    const idx = favs.indexOf(gameId);
    let added = false;
    if (idx >= 0) {
      favs.splice(idx, 1);
    } else {
      favs.push(gameId);
      added = true;
    }
    try {
      localStorage.setItem(STORAGE_FAVORITES, JSON.stringify(favs));
    } catch (_) {}
    updateFavBadge();
    renderGames();
    const g = games.find((x) => x.id === gameId);
    showToast(added ? `⭐ '${g ? g.title.split(/[:(]/)[0].trim() : "스낵"}' 즐겨찾기 추가!` : "즐겨찾기에서 해제했습니다.");
    track("portal_favorite_toggle", { game_id: gameId, added });
  }

  function matchesMood(g, mood) {
    if (!mood) return true;
    if (mood === "favorites") return getFavoriteIds().includes(g.id);
    if (mood === "commute") {
      return /1~2분|1~3분|3~5분|0\.1초|1초|실시간/.test(g.playTime || "") && g.category !== "tool";
    }
    if (mood === "office") {
      return g.category === "life" || g.category === "k-reality" || /직장|연차|개발자|마케터|퇴근/.test((g.title || "") + (g.summary || ""));
    }
    if (mood === "brain") {
      return g.category === "mbti" || g.category === "strategy" || g.category === "tool" || /심리|MBTI|계산|글자수/.test(g.title || "");
    }
    if (mood === "party") {
      return /밸런스|N빵|점심|궁합|카오스|금고/.test(g.title || "") || (g.tags || []).some((t) => /단톡방|회식|친구|팩폭/.test(t));
    }
    return true;
  }

  function visibleGames() {
    return HIDE_SOON_GAMES ? games.filter((g) => g.status === "live") : games;
  }

  function matchesCategory(g, cat) {
    if (cat === "all") return true;
    if (cat === "game") return g.category !== "ai" && g.category !== "tool";
    if (g.category === cat) return true;
    if (Array.isArray(g.categories) && g.categories.includes(cat)) return true;
    if (
      cat === "sim" &&
      g.id !== "xmas-pinggye" &&
      g.id !== "six-oclock-survivors" &&
      g.category !== "ai" &&
      g.category !== "tool" &&
      /시뮬|생존|살아남기/.test((g.title || "") + " " + (g.summary || ""))
    ) {
      return true;
    }
    return false;
  }

  function renderCategoryCounts() {
    const pool = visibleGames();
    el.categoryPills.querySelectorAll(".pill").forEach((pill) => {
      const cat = pill.dataset.cat;
      const count = pool.filter((g) => matchesCategory(g, cat)).length;
      let countEl = pill.querySelector(".pill-count");
      if (!countEl) {
        countEl = document.createElement("span");
        countEl.className = "pill-count";
        pill.appendChild(countEl);
      }
      countEl.textContent = `(${count})`;
    });
  }

  function renderGames() {
    const played = getPlayedIds();
    const favs = getFavoriteIds();
    const q = searchQuery.trim().toLowerCase();
    let list = visibleGames().filter((g) => {
      const catMatch = matchesCategory(g, activeCategory);
      if (!catMatch) return false;
      if (activeMood && !matchesMood(g, activeMood)) return false;
      if (!q) return true;
      return (
        (g.title || "").toLowerCase().includes(q) ||
        (g.summary || "").toLowerCase().includes(q) ||
        (g.categoryLabel || "").toLowerCase().includes(q) ||
        (g.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      const aLive = a.status === "live" ? 1 : 0;
      const bLive = b.status === "live" ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;
      if (activeSort === "popular") {
        const aPlays = gamePlayCounts[a.id] || 0;
        const bPlays = gamePlayCounts[b.id] || 0;
        if (bPlays !== aPlays) return bPlays - aPlays;
        return (b.popularity || 0) - (a.popularity || 0);
      }
      return String(b.releasedAt).localeCompare(String(a.releasedAt));
    });

    if (list.length === 0) {
      updateFilterStatus(0);
      const emptyMsg =
        activeMood === "favorites"
          ? "⭐ 아직 즐겨찾기한 스낵이 없어요. 마음에 드는 카드의 별(★)을 눌러 담아보세요!"
          : `🔍 '${searchQuery || activeMood}'에 맞는 게임이나 AI 앱을 찾지 못했어요.`;
      el.gamesGrid.innerHTML = `<div class="empty-state">${escapeHtml(emptyMsg)}</div>`;
      return;
    }

    updateFilterStatus(list.length);

    el.gamesGrid.innerHTML = list
      .map((g) => {
        const isLive = g.status === "live";
        const isPlayed = played.includes(g.id);
        const isFav = favs.includes(g.id);
        const badgeClass =
          g.badge === "BEST" ? "badge-best" : g.badge === "NEW" ? "badge-new" : "badge-soon";
        const illusSvg = (window.GAME_ILLUSTRATIONS && window.GAME_ILLUSTRATIONS[g.id]) || "";
        const catClass = g.category === "ai" ? "card-cat card-cat-ai" : "card-cat";
        const kindClass = g.category === "tool" ? "is-tool" : g.category === "ai" ? "is-ai" : "is-game";
        const ctaLabel = g.category === "tool" ? "바로 사용하기 ▶" : "지금 바로 플레이 ▶";
        const tagsHtml = (g.tags || [])
          .map((t) => `<button type="button" class="card-tag-btn" data-tag-filter="${escapeHtml(t)}">${escapeHtml(t)}</button>`)
          .join(" ");

        return `
        <article class="game-card ${kindClass} ${isLive ? "" : "is-soon"}">
          <div class="card-thumb thumb-${g.thumbTheme || "amber"}">
            ${
              illusSvg
                ? `<div class="thumb-illus">${illusSvg}</div>`
                : `<span class="thumb-emoji">${g.thumbEmoji || "🎮"}</span><span class="thumb-sub">${g.thumbSub || "K-SNACK"}</span>`
            }
            <div class="thumb-scrim"></div>
            <span class="thumb-badge ${badgeClass}">${g.badge}</span>
            ${isPlayed ? `<span class="thumb-played-mark">✓ 정복 완료</span>` : ""}
            <button type="button" class="card-fav-btn ${isFav ? "is-fav" : ""}" data-fav-id="${escapeHtml(g.id)}" title="${isFav ? "즐겨찾기 해제" : "즐겨찾기 추가"}" aria-label="${escapeHtml(g.title)} 즐겨찾기">${isFav ? "★" : "☆"}</button>
          </div>
          <div class="card-body">
            <div class="${catClass}">${g.categoryLabel}</div>
            <h3 class="card-title">${g.title}</h3>
            <p class="card-summary">${g.summary}</p>
            <div class="card-meta">⏱ ${g.playTime} · ${tagsHtml}</div>
            ${
              isLive
                ? `<div class="card-actions">
                    <a href="${g.url}" class="card-btn card-btn-live" data-play-id="${g.id}">${ctaLabel}</a>
                    <button type="button" class="card-info-btn" data-preview-id="${escapeHtml(g.id)}" title="세계관·공략 팁 미리보기" aria-label="${escapeHtml(g.title)} 공략 미리보기">ℹ️</button>
                    <button type="button" class="card-share-btn" data-share-id="${g.id}" data-share-title="${escapeHtml(g.title)}" data-share-url="${g.url}" title="링크 복사 및 공유" aria-label="${escapeHtml(g.title)} 공유하기">🔗</button>
                  </div>`
                : `<button type="button" class="card-btn card-btn-soon" data-soon-title="${escapeHtml(g.title)}">출시 준비중 (알림 신청)</button>`
            }
          </div>
        </article>`;
      })
      .join("");

    el.gamesGrid.querySelectorAll("[data-play-id]").forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.dataset.playId;
        recordPlayed(id);
        track("portal_play_click", { game_id: id, source: "grid" });
      });
    });

    el.gamesGrid.querySelectorAll("[data-fav-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(btn.dataset.favId);
      });
    });

    el.gamesGrid.querySelectorAll("[data-preview-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openQuickPreview(btn.dataset.previewId);
      });
    });

    el.gamesGrid.querySelectorAll("[data-tag-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = btn.dataset.tagFilter || "";
        if (!el.searchInput) return;
        el.searchInput.value = tag;
        searchQuery = tag;
        if (el.searchClearBtn) el.searchClearBtn.hidden = false;
        renderGames();
        scrollToFilterBar();
      });
    });

    el.gamesGrid.querySelectorAll("[data-share-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.shareId;
        const title = btn.dataset.shareTitle;
        const rawUrl = btn.dataset.shareUrl || "";
        const baseOrigin =
          window.location.hostname === "www.ksnackgames.com" ||
          window.location.hostname.endsWith(".vercel.app")
            ? "https://ksnackgames.com"
            : window.location.origin;
        const fullUrl = rawUrl.startsWith("http")
          ? rawUrl
          : `${baseOrigin}${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;
        const isKakaoInApp = /KAKAOTALK/i.test(navigator.userAgent || "");
        if (isKakaoInApp && window.KSnackKakao && typeof window.KSnackKakao.share === "function") {
          track("share", { game_id: id, source: "portal_card_kakao" });
          window.KSnackKakao.share({
            gameId: id,
            title: title,
            url: fullUrl,
            imageUrl: `https://ksnackgames.com/analytics/api/og?game=${encodeURIComponent(id)}`
          });
          return;
        }
        try {
          if (navigator.share) {
            await navigator.share({ title, url: fullUrl });
          } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(fullUrl);
          }
        } catch (_) {
          try {
            const ta = document.createElement("textarea");
            ta.value = fullUrl;
            ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          } catch (__) {}
        }
        track("share", { game_id: id, source: "portal_card" });
        if (window.KSnackPass && typeof window.KSnackPass.awardSnsShareCard === "function") {
          window.KSnackPass.awardSnsShareCard(id, title);
        } else {
          showToast(`🔗 '${title}' 링크가 복사되었습니다!`);
        }
      });
    });

    el.gamesGrid.querySelectorAll("[data-soon-title]").forEach((btn) => {
      btn.addEventListener("click", () => {
        el.ideaInput.value = `[출시 알림 요청] '${btn.dataset.soonTitle}' 오픈되면 알려주세요!`;
        el.modalOverlay.classList.remove("hidden");
      });
    });

    // 데스크톱 3D 틸트 & 커서 스포트라이트 글로우
    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (!prefersReduced && isFinePointer) {
      el.gamesGrid.querySelectorAll(".game-card").forEach((card) => {
        card.addEventListener("pointermove", (e) => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const rx = ((y / rect.height) - 0.5) * -5;
          const ry = ((x / rect.width) - 0.5) * 5;
          card.style.setProperty("--mx", `${x}px`);
          card.style.setProperty("--my", `${y}px`);
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
        });
        card.addEventListener("pointerleave", () => {
          card.style.transform = "";
        });
      });
    }
  }

  function renderGuides() {
    const GUIDE_URL_MAP = {
      "korea-life-sim": "/guides/korea-life-sim",
      "kakao-luck-defense": "/guides/kakao-luck-defense",
      "mbti-survival-game": "/guides/mbti-survival",
      "trade-game": "/guides/trade-game",
      "battery-run-game": "/guides/exit-stamp",
      "lunch-battle-game": "/guides/lunch-battle",
      "balance-game": "/guides/balance-game",
      "vault-king": "/guides/vault-king",
      "mbti-match": "/guides/mbti-match"
    };
    const guided = games.filter((g) => g.guide);
    el.guideAccordion.innerHTML = guided
      .map((g, idx) => {
        const guideUrl = GUIDE_URL_MAP[g.id];
        const tipHeading =
          g.category === "tool"
            ? "기능 소개 &amp; 사용 팁"
            : g.category === "ai"
            ? "서비스 소개 &amp; 활용 팁"
            : "세계관 &amp; 공략 팁";
        return `
      <div class="acc-item ${idx === 0 ? "open" : ""}">
        <button type="button" class="acc-trigger">
          <span>${g.thumbEmoji} ${g.title} — ${tipHeading}</span>
          <span>${idx === 0 ? "▲" : "▼"}</span>
        </button>
        <div class="acc-panel">
          <p>${g.guide.worldview}</p>
          <ul>
            ${g.guide.tips.map((t) => `<li>${t}</li>`).join("")}
          </ul>
          ${guideUrl ? `<p style="margin-top:10px;"><a href="${guideUrl}" style="color:var(--amber-light);font-weight:700;text-decoration:underline;">📖 상세 공략 · 확률 · 엔딩 가이드 전체 보기 →</a></p>` : ""}
        </div>
      </div>`;
      })
      .join("");

    el.guideAccordion.querySelectorAll(".acc-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.parentElement;
        const isOpen = item.classList.toggle("open");
        btn.lastElementChild.textContent = isOpen ? "▲" : "▼";
      });
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    el.btnThemeToggle.textContent = theme === "dark" ? "🌙" : "☀️";
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch (_) {}
  }

  function getKstDayIndex() {
    return Math.floor((Date.now() + 9 * 60 * 60 * 1000) / 86400000);
  }

  function renderHeroSlide(idx) {
    if (heroSlides.length === 0) return;
    heroSlideIdx = ((idx % heroSlides.length) + heroSlides.length) % heroSlides.length;
    const pick = heroSlides[heroSlideIdx];

    const badge = document.getElementById("heroBadge") || document.querySelector(".hero-badge");
    const title = document.getElementById("heroTitle");
    const desc = document.getElementById("heroDesc");
    const meta = document.getElementById("heroMeta") || document.querySelector(".hero-meta");
    const art = document.getElementById("heroArtContainer");
    const previewBtn = document.getElementById("heroPreviewBtn");
    const kstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const dateLabel = `${kstNow.getUTCMonth() + 1}/${kstNow.getUTCDate()}`;

    if (badge) {
      badge.textContent =
        heroSlideIdx === 0
          ? `오늘의 추천 스낵 🔥 ${dateLabel}`
          : `인기 추천 #${heroSlideIdx + 1} · ${pick.categoryLabel || "스낵"}`;
    }
    if (title) title.textContent = pick.title;
    if (desc) desc.textContent = `"${pick.summary}"`;
    if (meta) {
      meta.innerHTML = `<span>⏱ ${escapeHtml(pick.playTime)}</span><span>·</span><span>${escapeHtml((pick.tags || []).slice(0, 3).join(" "))}</span>`;
    }
    el.heroPlayBtn.href = pick.url;
    el.heroPlayBtn.dataset.gameId = pick.id;
    if (previewBtn) previewBtn.dataset.gameId = pick.id;
    if (art) {
      const svg = window.GAME_ILLUSTRATIONS && window.GAME_ILLUSTRATIONS[pick.id];
      art.innerHTML = svg
        ? svg
        : `<div class="art-glow"></div><span class="art-emoji">${escapeHtml(pick.thumbEmoji || "🎮")}</span><span class="art-label">${escapeHtml(pick.thumbSub || "K-SNACK")}</span>`;
    }

    const dotsWrap = document.getElementById("heroDots");
    if (dotsWrap) {
      dotsWrap.querySelectorAll(".hero-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === heroSlideIdx);
      });
    }
  }

  // 매일(KST 자정 기준) 히어로의 '오늘의 추천 스낵'이 바뀌고, 4종 캐러셀로 탐색할 수 있습니다.
  function renderDailyHero() {
    const candidates = games
      .filter((g) => g.status === "live" && g.url && g.category !== "tool" && g.category !== "ai")
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    if (candidates.length === 0) return;

    const dailyIdx = getKstDayIndex() % candidates.length;
    const dailyPick = candidates[dailyIdx];
    const rest = candidates.filter((g) => g.id !== dailyPick.id).slice(0, 3);
    heroSlides = [dailyPick, ...rest];

    const dotsWrap = document.getElementById("heroDots");
    if (dotsWrap) {
      dotsWrap.innerHTML = heroSlides
        .map((_, i) => `<button type="button" class="hero-dot ${i === 0 ? "active" : ""}" data-hero-dot="${i}" aria-label="추천 ${i + 1}번 보기"></button>`)
        .join("");
      dotsWrap.querySelectorAll("[data-hero-dot]").forEach((dot) => {
        dot.addEventListener("click", () => {
          renderHeroSlide(Number(dot.dataset.heroDot || 0));
        });
      });
    }

    const prevBtn = document.getElementById("heroPrevBtn");
    const nextBtn = document.getElementById("heroNextBtn");
    if (prevBtn) prevBtn.addEventListener("click", () => renderHeroSlide(heroSlideIdx - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => renderHeroSlide(heroSlideIdx + 1));

    const previewBtn = document.getElementById("heroPreviewBtn");
    if (previewBtn) {
      previewBtn.addEventListener("click", () => {
        const id = previewBtn.dataset.gameId || (heroSlides[heroSlideIdx] && heroSlides[heroSlideIdx].id);
        if (id) openQuickPreview(id);
      });
    }

    const heroSection = document.getElementById("heroSection");
    if (heroAutoTimer) clearInterval(heroAutoTimer);
    if (heroSlides.length > 1) {
      heroAutoTimer = setInterval(() => {
        if (document.visibilityState === "visible") renderHeroSlide(heroSlideIdx + 1);
      }, 6500);
      if (heroSection) {
        heroSection.addEventListener("mouseenter", () => {
          if (heroAutoTimer) { clearInterval(heroAutoTimer); heroAutoTimer = null; }
        });
        heroSection.addEventListener("mouseleave", () => {
          if (!heroAutoTimer) {
            heroAutoTimer = setInterval(() => {
              if (document.visibilityState === "visible") renderHeroSlide(heroSlideIdx + 1);
            }, 6500);
          }
        });
      }
    }

    renderHeroSlide(0);
  }

  // 최근 3일 안에 하던 게임이 있으면 '이어하기' 바로가기를 보여줍니다.
  function renderContinueChip() {
    let last = null;
    try {
      last = JSON.parse(localStorage.getItem(STORAGE_LAST_PLAYED) || "null");
    } catch (_) {}
    if (!last || !last.id || Date.now() - Number(last.at || 0) > 3 * 86400000) return;
    const g = games.find((x) => x.id === last.id && x.status === "live" && x.url);
    const actions = document.querySelector(".hero-actions");
    if (!g || !actions || document.getElementById("heroContinue")) return;
    const a = document.createElement("a");
    a.id = "heroContinue";
    a.className = "hero-continue";
    a.href = g.url;
    a.textContent = `↩ 이어하기: ${g.thumbEmoji || "🎮"} ${g.title.split(/[:(]/)[0].trim()}`;
    a.addEventListener("click", () => {
      recordPlayed(g.id);
      track("portal_play_click", { game_id: g.id, source: "continue" });
    });
    actions.insertAdjacentElement("afterend", a);
  }

  // PWA '홈 화면에 추가' 버튼 (지원 브라우저에서만 노출)
  let deferredInstallPrompt = null;
  const installBtn = document.getElementById("btnInstallApp");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });
  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try {
        const choice = await deferredInstallPrompt.userChoice;
        track("pwa_install_prompt", { outcome: choice && choice.outcome });
      } catch (_) {}
      deferredInstallPrompt = null;
      installBtn.hidden = true;
    });
  }
  window.addEventListener("appinstalled", () => {
    track("pwa_installed", {});
    if (installBtn) installBtn.hidden = true;
  });

  async function init() {
    const savedTheme = localStorage.getItem(STORAGE_THEME) || "dark";
    applyTheme(savedTheme);

    try {
      const res = await fetch("./games.json?v=20261208-1", { cache: "no-store" });
      if (!res.ok) throw new Error("fetch failed");
      games = await res.json();
    } catch (_) {
      games = FALLBACK_GAMES;
    }

    const heroArt = document.getElementById("heroArtContainer");
    if (heroArt && window.GAME_ILLUSTRATIONS && window.GAME_ILLUSTRATIONS["korea-life-sim"]) {
      heroArt.innerHTML = window.GAME_ILLUSTRATIONS["korea-life-sim"];
    }

    renderDailyHero();
    renderContinueChip();
    renderSnackDex();
    renderCategoryCounts();
    renderGames();
    renderGuides();

    // 포털 애널리틱스 집계 & 대시보드 위젯 초기화
    sendPortalAnalytics("visit");
    const refreshBtn = document.getElementById("paRefreshBtn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        sendPortalAnalytics("heartbeat");
        showToast("📊 실시간 통계를 새로고침했습니다.");
      });
    }
    setInterval(() => {
      if (document.visibilityState === "visible") {
        sendPortalAnalytics("heartbeat");
      }
    }, 60000);
  }

  function updateFilterStatus(count) {
    if (!el.filterStatus) return;
    const activePill = el.categoryPills.querySelector(".pill.active");
    const rawLabel = activePill
      ? activePill.textContent.replace(/\(\d+\)\s*$/, "").trim()
      : "전체";
    const q = searchQuery.trim();
    if (q) {
      el.filterStatus.innerHTML = `${rawLabel} · '<strong>${q.replace(/</g, "&lt;")}</strong>' 검색 결과 <strong>${count}</strong>개`;
    } else {
      el.filterStatus.innerHTML = `${rawLabel} · 총 <strong>${count}</strong>개`;
    }
  }

  function scrollToFilterBar() {
    const target = el.filterBar || el.categoryPills;
    if (!target) return;
    const header = document.querySelector(".sticky-header");
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 12;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function setActiveCategory(cat) {
    activeCategory = cat || "all";
    el.categoryPills.querySelectorAll(".pill").forEach((p) => {
      const isMatch = p.dataset.cat === activeCategory;
      p.classList.toggle("active", isMatch);
      p.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    document.querySelectorAll(".primary-nav-link").forEach((nav) => {
      if (activeCategory === "tool") {
        nav.classList.toggle("active", nav.dataset.navCat === "tool");
      } else if (activeCategory === "ai") {
        nav.classList.toggle("active", nav.dataset.navCat === "ai");
      } else {
        nav.classList.toggle("active", nav.dataset.navCat === "game");
      }
    });
    renderGames();
    track("portal_category_filter", { category: activeCategory });
  }

  // 상단 대표 카테고리 '게임' / '서비스' / 'Tool(도구)' 버튼 클릭 시 해당 필터 + 필터 바 위치로 정확히 스크롤
  document.querySelectorAll("[data-nav-cat='game'], [data-nav-cat='ai'], [data-nav-cat='tool']").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.navCat;
      setActiveCategory(cat);
      scrollToFilterBar();
    });
  });

  // 이벤트 바인딩
  el.categoryPills.querySelectorAll(".pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      setActiveCategory(pill.dataset.cat);
    });
  });

  // URL 쿼리(?cat=tool 등)로 진입 시 해당 카테고리 자동 활성화
  const urlCat = new URLSearchParams(window.location.search).get("cat");
  if (urlCat) {
    setActiveCategory(urlCat);
  }

  if (el.searchInput) {
    el.searchInput.addEventListener("input", () => {
      searchQuery = el.searchInput.value;
      if (el.searchClearBtn) {
        el.searchClearBtn.hidden = searchQuery.length === 0;
      }
      renderGames();
    });
  }

  if (el.searchClearBtn && el.searchInput) {
    el.searchClearBtn.addEventListener("click", () => {
      el.searchInput.value = "";
      searchQuery = "";
      el.searchClearBtn.hidden = true;
      el.searchInput.focus();
      renderGames();
    });
  }

  el.sortSelect.addEventListener("change", () => {
    activeSort = el.sortSelect.value;
    renderGames();
  });

  if (el.heroRandomBtn) {
    el.heroRandomBtn.addEventListener("click", () => {
      openRouletteAndSpin();
    });
  }

  el.heroPlayBtn.addEventListener("click", () => {
    const id = el.heroPlayBtn.dataset.gameId;
    recordPlayed(id);
    track("portal_play_click", { game_id: id, source: "hero" });
  });

  el.btnThemeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    track("portal_theme_toggle", { theme: next });
  });

  if (el.btnOpenModal && el.modalOverlay) {
    el.btnOpenModal.addEventListener("click", () => el.modalOverlay.classList.remove("hidden"));
  }
  if (el.btnCloseModal && el.modalOverlay) {
    el.btnCloseModal.addEventListener("click", () => el.modalOverlay.classList.add("hidden"));
  }
  if (el.modalOverlay) {
    el.modalOverlay.addEventListener("click", (e) => {
      if (e.target === el.modalOverlay) el.modalOverlay.classList.add("hidden");
    });
  }

  el.ideaForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idea = el.ideaInput.value.trim();
    const contact = el.contactInput.value.trim();
    const honeypot = el.ideaForm.querySelector("[name='website']");
    if (!idea) return;

    const submitBtn = el.ideaForm.querySelector("[type='submit']");
    if (submitBtn) submitBtn.disabled = true;

    let saved = false;
    try {
      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea,
          contact,
          website: honeypot ? honeypot.value : "",
          page: location.pathname,
        }),
      });
      saved = res.ok;
    } catch (_) {}

    // 서버 저장 실패 시에도 내용이 사라지지 않도록 브라우저에 보관
    if (!saved) {
      try {
        const prev = JSON.parse(localStorage.getItem(STORAGE_IDEAS) || "[]");
        prev.push({ idea, contact, at: new Date().toISOString() });
        localStorage.setItem(STORAGE_IDEAS, JSON.stringify(prev));
      } catch (_) {}
    }

    if (submitBtn) submitBtn.disabled = false;
    track("portal_idea_submit", { has_contact: Boolean(contact), saved });
    if (saved) {
      el.ideaForm.reset();
      el.modalOverlay.classList.add("hidden");
      showToast("🍿 제보 및 신작 알림 신청이 완료되었습니다!");
    } else {
      showToast("⚠️ 전송에 실패했어요. 잠시 후 다시 시도하거나 contact@ksnackgames.com 으로 보내주세요.");
    }
  });

  let currentHubRankScope = "daily";

  function medalForRank(rank) {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  }

  function renderSnackPassHub() {
    const sdk = window.KSnackPass;
    if (!sdk) return;
    const p = sdk.getProfile();

    const hBadge = document.getElementById("headerSnackBadge");
    const hCoins = document.getElementById("headerSnackCoins");
    if (hBadge) hBadge.textContent = p.badgeEmoji;
    if (hCoins) hCoins.textContent = `${p.coins.toLocaleString()} SC`;

    const avatar = document.getElementById("sphAvatar");
    const titleBadge = document.getElementById("sphTitleBadge");
    const nick = document.getElementById("sphNickname");
    const lvLine = document.getElementById("sphLevelLine");
    const loadoutLine = document.getElementById("sphLoadoutLine");
    const xpFill = document.getElementById("sphXpFill");
    const checkBtn = document.getElementById("sphCheckInBtn");
    const mCount = document.getElementById("sphMissionCount");
    const mList = document.getElementById("sphMissionList");
    const rBadge = document.getElementById("sphMyRankBadge");
    const rList = document.getElementById("sphRankList");

    if (avatar) avatar.textContent = p.badgeEmoji;
    if (titleBadge) {
      const rarity = (sdk.RARITY_META && p.equippedTitle && sdk.RARITY_META[p.equippedTitle.rarity]) || {
        color: "#fbbf24",
        bg: "rgba(245,158,11,0.14)",
        border: "rgba(245,158,11,0.4)"
      };
      titleBadge.textContent = `${p.badgeEmoji} ${p.title}`;
      titleBadge.style.color = rarity.color;
      titleBadge.style.background = rarity.bg;
      titleBadge.style.borderColor = rarity.border;
    }
    if (nick) nick.textContent = p.nickname;
    const myTier = p.skillTier || (sdk.getSkillTier ? sdk.getSkillTier(p.totalScore || 0) : { name: "언랭크", color: "#94a3b8" });
    if (lvLine) lvLine.textContent = `${myTier.name} · Lv.${p.level} · 🪙 ${p.coins.toLocaleString()} SC · ✨ ${p.fragments || 0} 가루 · ${p.streak}일 연속`;
    if (loadoutLine) {
      const eqNames = (p.equippedItems || []).map((id) => {
        const it = (sdk.SHOP_ITEMS || []).find((x) => x.id === id);
        if (!it) return id;
        const lv = (p.itemLevels && p.itemLevels[id]) || 0;
        return `${it.emoji}${lv > 0 ? "+" + lv : ""}`;
      });
      const b = p.activeBonuses || { scPct: 0, xpPct: 0 };
      const eqPreview = eqNames.length > 5
        ? `${eqNames.slice(0, 5).join(" ")} 외 ${eqNames.length - 5}개`
        : eqNames.join(" ");
      const eqText = eqNames.length > 0 ? `장착 ${eqNames.length}/10 (${eqPreview})` : "장착 슬롯 비어있음 (0/10)";
      const unlockedLen = (p.unlockedTitles || []).length;
      const totalTitles = (p.titleCatalog || []).length;
      loadoutLine.textContent = `🏷️ 칭호 ${unlockedLen}/${totalTitles} · 🎒 ${eqText} · 버프 SC+${b.scPct}% XP+${b.xpPct}%`;
    }
    if (xpFill) xpFill.style.width = `${Math.max(6, p.levelProgress)}%`;
    if (checkBtn) {
      checkBtn.disabled = p.checkedInToday;
      checkBtn.textContent = p.checkedInToday ? "출석 완료 ✓" : "📅 출석 +50 SC";
    }
    if (mCount) mCount.textContent = `${p.missionsDoneCount} / 3`;

    const dockAvatar = document.getElementById("sphDockAvatar");
    const dockLevel = document.getElementById("sphDockLevel");
    const dockXpFill = document.getElementById("sphDockXpFill");
    const dockCheckBtn = document.getElementById("sphDockCheckBtn");
    const dockCheckBadge = document.getElementById("sphDockCheckBadge");
    const dockMissionBadge = document.getElementById("sphDockMissionBadge");
    if (dockAvatar) dockAvatar.textContent = p.badgeEmoji;
    if (dockLevel) dockLevel.textContent = myTier.name;
    if (dockXpFill) dockXpFill.style.width = `${Math.max(8, p.levelProgress)}%`;
    if (dockCheckBtn) {
      dockCheckBtn.disabled = p.checkedInToday;
      dockCheckBtn.setAttribute("data-tooltip", p.checkedInToday ? "오늘 출석 완료!" : "오늘 출석 (+50 SC)");
    }
    if (dockCheckBadge) {
      dockCheckBadge.textContent = p.checkedInToday ? "✓" : "+50";
      dockCheckBadge.classList.toggle("is-pulse", !p.checkedInToday);
      dockCheckBadge.classList.toggle("is-done", p.checkedInToday);
    }
    if (dockMissionBadge) {
      dockMissionBadge.textContent = `${p.missionsDoneCount}/3`;
      dockMissionBadge.classList.toggle("is-done", p.missionsDoneCount >= 3);
    }

    if (mList) {
      mList.innerHTML = p.dailyMissions
        .map((m, idx) => {
          const done = !!p.missionsDone[idx];
          return `
            <a class="sph-m-item ${done ? "done" : ""}" href="${escapeHtml(m.url)}" data-sph-stage="${m.stage}">
              <span class="sph-m-left">
                <span class="sph-m-tier">${escapeHtml(m.tierLabel)}</span>
                <span class="sph-m-title">${escapeHtml(m.emoji)} ${escapeHtml(m.title)}</span>
              </span>
              <span class="sph-m-reward">${done ? "✅ 완료" : `+${m.rewardCoins} SC`}</span>
            </a>
          `;
        })
        .join("");

      mList.querySelectorAll("[data-sph-stage='1']").forEach((a) => {
        a.addEventListener("click", (e) => {
          if (!p.missionsDone[0]) {
            e.preventDefault();
            sdk.openSnackRoom("missions");
          }
        });
      });
    }

    if (rList && rBadge) {
      const board = sdk.getLeaderboard ? sdk.getLeaderboard(currentHubRankScope, "portal") : sdk.getVirtualLeaderboard("portal");
      const tiers = Array.isArray(sdk.LOL_TIERS) ? sdk.LOL_TIERS : [];
      const myTierScore = typeof board.myTierScore === "number" ? board.myTierScore : Math.max(p.totalScore || 0, board.myScore || 0);
      const boardTier = sdk.getSkillTier ? sdk.getSkillTier(myTierScore) : { id: "unranked", name: "언랭크", minScore: 0, color: "#94a3b8", bg: "rgba(148,163,184,0.16)", border: "rgba(148,163,184,0.35)" };
      const getNextTier = (score) => {
        const cur = sdk.getSkillTier ? sdk.getSkillTier(score) : boardTier;
        const idx = tiers.findIndex((t) => t.id === cur.id);
        return idx >= 0 && idx + 1 < tiers.length ? tiers[idx + 1] : null;
      };
      const formatRankAge = (ts) => {
        if (!ts) return "";
        const diff = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
        if (diff < 60) return "방금 전";
        if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
        return `${Math.floor(diff / 86400)}일 전`;
      };

      rBadge.textContent = `${boardTier.name} · ${board.myRank}위 / ${board.totalCount}명`;
      const dockRankBadge = document.getElementById("sphDockRankBadge");
      if (dockRankBadge) {
        dockRankBadge.textContent = `${board.myRank}위`;
      }
      const mRankText = document.getElementById("sphMobileRankText");
      if (mRankText) {
        mRankText.textContent = `${boardTier.name} · ${board.myRank}위 / ${board.totalCount}명 (${board.myScore.toLocaleString()}점)`;
      }

      const rSummary = document.getElementById("sphRankSummary");
      if (rSummary) {
        const myNextTier = getNextTier(myTierScore);
        const pct = board.totalCount > 1 ? Math.max(1, Math.round((board.myRank / board.totalCount) * 100)) : 100;
        const topScore = board.list[0] ? board.list[0].score : board.myScore;
        const gapFirst = Math.max(0, topScore - board.myScore);
        const tierSpan = myNextTier ? Math.max(1, myNextTier.minScore - (boardTier.minScore || 0)) : 1;
        const tierProg = myNextTier
          ? Math.max(4, Math.min(100, Math.round(((myTierScore - (boardTier.minScore || 0)) / tierSpan) * 100)))
          : 100;
        const nextTierMsg = myNextTier
          ? `다음 <strong style="color:${myNextTier.color}">${escapeHtml(myNextTier.name)}</strong>까지 <strong>+${Math.max(0, myNextTier.minScore - myTierScore).toLocaleString()}점</strong>`
          : `<strong style="color:${boardTier.color}">🏆 최고 티어 달성!</strong>`;
        const gapMsg = board.myRank === 1
          ? "👑 현재 1위!"
          : `1위까지 +${gapFirst.toLocaleString()}점 · 앞 순위 +${board.nextGap.toLocaleString()}점`;

        rSummary.innerHTML = `
          <div class="sph-rank-summary-left">
            <span class="sph-r-tier-pill" style="color:${boardTier.color};background:${boardTier.bg};border-color:${boardTier.border}">${escapeHtml(boardTier.name)}</span>
            <div class="sph-rank-tier-prog">
              <div class="sph-rank-tier-meta">${nextTierMsg} <span class="sph-rank-tier-pct">(${tierProg}%)</span></div>
              <div class="sph-rank-tier-bar"><div class="sph-rank-tier-fill" style="width:${tierProg}%;background:${boardTier.color}"></div></div>
            </div>
          </div>
          <div class="sph-rank-summary-right">
            <span class="sph-r-stat-pill">상위 ${pct}%</span>
            <span class="sph-r-stat-text">${gapMsg}</span>
          </div>
        `;
      }

      const top4 = board.list.slice(0, 4);
      const meRow = board.list[board.myRank - 1];
      const rows = top4.some((r) => r.isMe) ? top4 : [...top4.slice(0, 3), meRow];
      const firstScore = board.list[0] ? board.list[0].score : 0;

      rList.innerHTML = rows
        .filter(Boolean)
        .map(
          (r) => {
            const rTierScore = typeof r.tierScore === "number" ? r.tierScore : r.score;
            const rTier = sdk.getSkillTier ? sdk.getSkillTier(rTierScore) : { name: `Lv.${r.level}`, color: "#94a3b8", bg: "rgba(148,163,184,0.16)", border: "rgba(148,163,184,0.35)" };
            const rNextTier = getNextTier(rTierScore);
            const nextText = rNextTier
              ? `${escapeHtml(rNextTier.name)}까지 -${Math.max(0, rNextTier.minScore - rTierScore).toLocaleString()}점`
              : "최고 티어";
            const ageText = formatRankAge(r.at);
            const gapFromFirst = r.rank === 1
              ? "👑 1위"
              : (firstScore > r.score ? `1위 -${(firstScore - r.score).toLocaleString()}점` : "동점");
            return `
          <div class="sph-r-row ${r.isMe ? "me" : ""}">
            <div class="sph-r-left">
              <span class="sph-r-rank">${medalForRank(r.rank)}</span>
              <span class="sph-r-emoji">${escapeHtml(r.emoji)}</span>
              <span class="sph-r-name">${escapeHtml(r.nickname)}${r.isMe ? " <em>(나)</em>" : ""}</span>
            </div>
            <div class="sph-r-mid">
              <span class="sph-r-tier-pill" style="color:${rTier.color};background:${rTier.bg};border-color:${rTier.border}">${escapeHtml(rTier.name)}</span>
              <span class="sph-r-meta-chip">Lv.${r.level} · ${escapeHtml(r.title)}</span>
              ${r.playedCount > 0 ? `<span class="sph-r-meta-chip">🎮 ${r.playedCount}종</span>` : ""}
              <span class="sph-r-meta-sub">${nextText}${ageText ? ` · ${ageText}` : ""}</span>
            </div>
            <div class="sph-r-right">
              <strong class="sph-r-score">${r.score.toLocaleString()}점</strong>
              <span class="sph-r-gap">${gapFromFirst}</span>
            </div>
          </div>
        `;
          }
        )
        .join("");
    }
  }

  function renderTickerFromBoard(data) {
    const trackEl = document.getElementById("snackTickerTrack");
    if (!trackEl) return;
    const rawTicker = (data && Array.isArray(data.ticker) ? data.ticker : []).filter((t) => {
      if (!t) return false;
      if (/^life_/i.test(String(t.playerId || ""))) return false;
      if (/만원\s*\(챌린저 티어\)\s*달성/.test(String(t.text || t.line || ""))) return false;
      return true;
    });
    if (rawTicker.length === 0) {
      const emptyMsg = "📡 아직 오늘의 첫 기록이 없습니다. 게임을 플레이하고 실시간 전광판의 첫 주인공이 되어보세요!";
      trackEl.innerHTML = `<span>${emptyMsg}</span><span>${emptyMsg}</span>`;
      return;
    }

    const sdk = window.KSnackPass;
    const scoreMap = new Map();
    const addScores = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const r of arr) {
        if (!r) continue;
        const s = Number(r.score) || 0;
        if (r.playerId) scoreMap.set(r.playerId, Math.max(scoreMap.get(r.playerId) || 0, s));
        if (r.nickname) scoreMap.set(`nick:${r.nickname}`, Math.max(scoreMap.get(`nick:${r.nickname}`) || 0, s));
      }
    };
    addScores(data.allTimeRankers);
    addScores(data.dailyRankers);

    const formatAge = (ts) => {
      if (!ts) return "";
      const diff = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
      if (diff < 60) return "방금 전";
      if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
      if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
      return `${Math.floor(diff / 86400)}일 전`;
    };

    const resolveGameTitles = (txt) => {
      let out = String(txt || "");
      if (games.length > 0) {
        out = out.replace(/《([a-z0-9-]+)》/gi, (m, slug) => {
          const found = games.find((g) => g.id === slug);
          return found ? `《${found.title.split(/[:(]/)[0].trim()}》` : m;
        });
      }
      return out;
    };

    const html = rawTicker
      .slice(0, 15)
      .map((t) => {
        const age = formatAge(t.at);
        const pid = String(t.playerId || "");
        const rawNick = String(t.nickname || "익명 스낵러");
        const tierScore = Math.max(
          scoreMap.get(pid) || 0,
          scoreMap.get(`nick:${rawNick}`) || 0,
          Number(t.tierScore) || 0
        );
        const computedTier = sdk && typeof sdk.getSkillTier === "function"
          ? sdk.getSkillTier(tierScore)
          : null;
        const tier = t.tier && t.tier.name
          ? (computedTier && tierScore > 0 ? computedTier : t.tier)
          : (computedTier || { name: "언랭크", color: "#64748b", bg: "rgba(100,116,139,.16)", border: "rgba(100,116,139,.4)" });

        let displayNick = t.displayNick || rawNick;
        let displayId = t.displayId || "";
        if (!t.displayNick) {
          const tagMatch = rawNick.match(/^(.*?)\s*(#\d{4})$/);
          if (tagMatch && tagMatch[1].trim()) {
            displayNick = tagMatch[1].trim();
            displayId = tagMatch[2];
          } else if (pid) {
            displayId = `#${pid.slice(-6)}`;
          }
        }

        const evIcon = t.prefix || "🎮";
        let msg = t.text ? resolveGameTitles(t.text) : resolveGameTitles(String(t.line || ""));
        if (!t.text && msg) {
          msg = msg.replace(/^[^\[]*\[[^\]]+\]\s*/, "").replace(/^.*?님이\s*/, "");
        }

        return `<span class="ticker-item">`
          + `<span class="ticker-ev" aria-hidden="true">${escapeHtml(evIcon)}</span>`
          + `<span class="ticker-tier" style="color:${escapeHtml(tier.color)};background:${escapeHtml(tier.bg)};border-color:${escapeHtml(tier.border)}">${escapeHtml(tier.name)}</span>`
          + `<span class="ticker-user"><strong class="ticker-nick">${escapeHtml(displayNick)}</strong>${displayId ? `<span class="ticker-id">${escapeHtml(displayId)}</span>` : ""}</span>`
          + `<span class="ticker-sep" aria-hidden="true">·</span>`
          + `<span class="ticker-msg">${escapeHtml(msg)}</span>`
          + `${age ? `<em class="ticker-time">${escapeHtml(age)}</em>` : ""}`
          + `</span>`;
      })
      .join("");
    trackEl.innerHTML = html + html;
  }

  async function loadLiveTicker(force = false) {
    const sdk = window.KSnackPass;
    if (sdk && typeof sdk.fetchLiveBoard === "function") {
      const data = await sdk.fetchLiveBoard(force);
      if (data) {
        renderTickerFromBoard(data);
        return;
      }
    }
    try {
      const res = await fetch("/api/snack-board", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        renderTickerFromBoard(data);
      }
    } catch (_) {}
  }

  function wireSnackPassEvents() {
    const sdk = window.KSnackPass;
    if (!sdk) return;
    const openBtn = document.getElementById("btnOpenSnackRoom");
    const editBtn = document.getElementById("sphEditNickBtn");
    const checkBtn = document.getElementById("sphCheckInBtn");
    const titleBadgeBtn = document.getElementById("sphTitleBadge");
    const titlesBtn = document.getElementById("sphOpenTitlesBtn");
    const bagBtn = document.getElementById("sphOpenBagBtn");
    const shopBtn = document.getElementById("sphOpenShopBtn");
    const saveBtn = document.getElementById("sphOpenSaveBtn");
    const chBtn = document.getElementById("sphChallengeBtn");

    if (openBtn) openBtn.addEventListener("click", () => sdk.openSnackRoom("missions"));
    if (titleBadgeBtn) titleBadgeBtn.addEventListener("click", () => sdk.openSnackRoom("titles"));
    if (titlesBtn) titlesBtn.addEventListener("click", () => sdk.openSnackRoom("titles"));
    if (bagBtn) bagBtn.addEventListener("click", () => sdk.openSnackRoom("inventory"));
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        const cur = sdk.getProfile().nickname;
        const next = prompt("새 닉네임을 입력하세요 (최대 18자)", cur);
        if (next) sdk.setNickname(next);
      });
    }
    if (checkBtn) checkBtn.addEventListener("click", () => sdk.checkInDaily());
    if (shopBtn) shopBtn.addEventListener("click", () => sdk.openSnackRoom("shop"));
    if (saveBtn) saveBtn.addEventListener("click", () => sdk.openSnackRoom("save"));
    if (chBtn) {
      chBtn.addEventListener("click", () => {
        const board = sdk.getLeaderboard ? sdk.getLeaderboard(currentHubRankScope, "portal") : sdk.getVirtualLeaderboard("portal");
        const url = sdk.createChallengeUrl("portal", board.myScore);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        sdk.addReward({ coins: 50, xp: 20, score: 50, reason: "⚔️ 도전장 링크 복사 완료!" });
      });
    }

    const fullRankBtn = document.getElementById("sphOpenFullRankBtn");
    if (fullRankBtn) {
      fullRankBtn.addEventListener("click", () => sdk.openSnackRoom("ranking"));
    }
    const mobileRankBtn = document.getElementById("sphMobileRankBtn");
    if (mobileRankBtn) {
      mobileRankBtn.addEventListener("click", () => sdk.openSnackRoom("ranking"));
    }

    // 미니멀 아이콘 독 퀵 액션 바인딩
    const dockCheckBtn = document.getElementById("sphDockCheckBtn");
    const dockTitlesBtn = document.getElementById("sphDockTitlesBtn");
    const dockBagBtn = document.getElementById("sphDockBagBtn");
    const dockShopBtn = document.getElementById("sphDockShopBtn");
    const dockSaveBtn = document.getElementById("sphDockSaveBtn");
    const dockChallengeBtn = document.getElementById("sphDockChallengeBtn");
    if (dockCheckBtn) dockCheckBtn.addEventListener("click", () => sdk.checkInDaily());
    if (dockTitlesBtn) dockTitlesBtn.addEventListener("click", () => sdk.openSnackRoom("titles"));
    if (dockBagBtn) dockBagBtn.addEventListener("click", () => sdk.openSnackRoom("inventory"));
    if (dockShopBtn) dockShopBtn.addEventListener("click", () => sdk.openSnackRoom("shop"));
    if (dockSaveBtn) dockSaveBtn.addEventListener("click", () => sdk.openSnackRoom("save"));
    if (dockChallengeBtn && chBtn) dockChallengeBtn.addEventListener("click", () => chBtn.click());

    // 확장 패널 토글 (프로필 / 오늘의 챌린지 / 실시간 랭킹)
    const expandDrawer = document.getElementById("sphExpandDrawer");
    const toggleBtns = document.querySelectorAll("[data-sph-toggle]");
    const panelCards = document.querySelectorAll("[data-sph-card]");
    let activePanel = null;

    const setActivePanel = (nextName) => {
      activePanel = nextName || null;
      if (expandDrawer) expandDrawer.hidden = !activePanel;
      panelCards.forEach((card) => {
        card.hidden = card.getAttribute("data-sph-card") !== activePanel;
      });
      toggleBtns.forEach((btn) => {
        const isOn = btn.getAttribute("data-sph-toggle") === activePanel;
        btn.classList.toggle("is-active", isOn);
        btn.setAttribute("aria-expanded", isOn ? "true" : "false");
      });
    };

    toggleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-sph-toggle");
        setActivePanel(activePanel === target ? null : target);
      });
    });

    document.querySelectorAll("[data-sph-close]").forEach((btn) => {
      btn.addEventListener("click", () => setActivePanel(null));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activePanel) {
        setActivePanel(null);
      }
    });

    document.querySelectorAll("[data-hub-rank-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentHubRankScope = btn.getAttribute("data-hub-rank-scope") || "daily";
        document.querySelectorAll("[data-hub-rank-scope]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        renderSnackPassHub();
      });
    });

    window.addEventListener("ksnack:pass-updated", () => {
      renderSnackPassHub();
      renderSnackDex();
    });

    window.addEventListener("ksnack:board-updated", (e) => {
      if (e && e.detail) renderTickerFromBoard(e.detail);
      renderSnackPassHub();
    });

    renderSnackPassHub();
    loadLiveTicker(true);

    setInterval(() => {
      if (document.visibilityState === "visible") {
        loadLiveTicker(true);
      }
    }, 20000);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        loadLiveTicker(false);
      }
    });
  }

  // ===== 1. 퀵 프리뷰 & 공략 모달 =====
  const GUIDE_URL_MAP_QP = {
    "korea-life-sim": "/guides/korea-life-sim",
    "kakao-luck-defense": "/guides/kakao-luck-defense",
    "mbti-survival-game": "/guides/mbti-survival",
    "trade-game": "/guides/trade-game",
    "battery-run-game": "/guides/exit-stamp",
    "lunch-battle-game": "/guides/lunch-battle",
    "balance-game": "/guides/balance-game",
    "vault-king": "/guides/vault-king",
    "mbti-match": "/guides/mbti-match",
  };

  function openQuickPreview(gameId) {
    const g = games.find((x) => x.id === gameId);
    const overlay = document.getElementById("quickPreviewOverlay");
    if (!g || !overlay) return;

    const emojiEl = document.getElementById("qpEmoji");
    const catEl = document.getElementById("qpCatBadge");
    const titleEl = document.getElementById("qpTitle");
    const sumEl = document.getElementById("qpSummary");
    const worldEl = document.getElementById("qpWorldview");
    const tipsWrap = document.getElementById("qpTipsWrap");
    const tipsList = document.getElementById("qpTipsList");
    const tagsEl = document.getElementById("qpTags");
    const playBtn = document.getElementById("qpPlayBtn");
    const guideBtn = document.getElementById("qpGuideBtn");
    const favBtn = document.getElementById("qpFavBtn");

    if (emojiEl) emojiEl.textContent = g.thumbEmoji || "🎮";
    if (catEl) catEl.textContent = `${g.categoryLabel || "스낵"} · ⏱ ${g.playTime || "5분"}`;
    if (titleEl) titleEl.textContent = g.title;
    if (sumEl) sumEl.textContent = g.summary || "";

    const guide = g.guide || {};
    if (worldEl) {
      worldEl.textContent = guide.worldview || g.summary || "";
      worldEl.classList.toggle("hidden", !guide.worldview);
    }
    if (tipsWrap && tipsList) {
      const tips = Array.isArray(guide.tips) ? guide.tips : [];
      tipsWrap.classList.toggle("hidden", tips.length === 0);
      tipsList.innerHTML = tips.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
    }
    if (tagsEl) {
      tagsEl.innerHTML = (g.tags || []).map((t) => `<span class="qp-tag">${escapeHtml(t)}</span>`).join("");
    }
    if (playBtn) {
      playBtn.href = g.url || "#";
      playBtn.textContent = g.category === "tool" ? "바로 사용하기 ▶" : "지금 바로 플레이 ▶";
      playBtn.onclick = () => {
        recordPlayed(g.id);
        track("portal_play_click", { game_id: g.id, source: "quick_preview" });
      };
    }
    if (guideBtn) {
      const gUrl = GUIDE_URL_MAP_QP[g.id];
      guideBtn.classList.toggle("hidden", !gUrl);
      if (gUrl) guideBtn.href = gUrl;
    }
    if (favBtn) {
      const syncFavLabel = () => {
        const isFav = getFavoriteIds().includes(g.id);
        favBtn.textContent = isFav ? "★ 즐겨찾기됨" : "☆ 즐겨찾기";
      };
      syncFavLabel();
      favBtn.onclick = () => {
        toggleFavorite(g.id);
        syncFavLabel();
      };
    }

    overlay.classList.remove("hidden");
    track("portal_quick_preview", { game_id: g.id });
  }

  function wireQuickPreview() {
    const overlay = document.getElementById("quickPreviewOverlay");
    const closeBtn = document.getElementById("btnCloseQuickPreview");
    if (!overlay) return;
    if (closeBtn) closeBtn.addEventListener("click", () => overlay.classList.add("hidden"));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.classList.add("hidden");
    });
  }

  // ===== 2. 도파민 랜덤 룰렛 =====
  let rouletteTimer = null;
  function openRouletteAndSpin() {
    const overlay = document.getElementById("rouletteOverlay");
    const stage = document.getElementById("rouletteStage");
    const emojiEl = document.getElementById("rouletteEmoji");
    const titleEl = document.getElementById("rouletteTitle");
    const subEl = document.getElementById("rouletteSub");
    const playBtn = document.getElementById("roulettePlayBtn");
    const spinBtn = document.getElementById("rouletteSpinBtn");
    const pool = games.filter((g) => g.status === "live" && g.url);
    if (!overlay || pool.length === 0) return;

    overlay.classList.remove("hidden");
    if (rouletteTimer) clearInterval(rouletteTimer);
    if (stage) stage.classList.add("spinning");
    if (playBtn) playBtn.classList.add("hidden");
    if (spinBtn) spinBtn.disabled = true;

    let ticks = 0;
    const maxTicks = 12;
    rouletteTimer = setInterval(() => {
      const sample = pool[Math.floor(Math.random() * pool.length)];
      if (emojiEl) emojiEl.textContent = sample.thumbEmoji || "🎮";
      if (titleEl) titleEl.textContent = sample.title.split(/[:(]/)[0].trim();
      if (subEl) subEl.textContent = `${sample.categoryLabel || "스낵"} · ${sample.playTime || "5분"}`;
      ticks += 1;

      if (ticks >= maxTicks) {
        clearInterval(rouletteTimer);
        rouletteTimer = null;
        const winner = pool[Math.floor(Math.random() * pool.length)];
        if (stage) stage.classList.remove("spinning");
        if (emojiEl) emojiEl.textContent = winner.thumbEmoji || "🎉";
        if (titleEl) titleEl.textContent = `🎉 ${winner.title}`;
        if (subEl) subEl.textContent = winner.summary || "";
        if (playBtn) {
          playBtn.href = winner.url;
          playBtn.classList.remove("hidden");
          playBtn.onclick = () => {
            recordPlayed(winner.id);
            track("portal_random_pick", { game_id: winner.id });
          };
        }
        if (spinBtn) spinBtn.disabled = false;
      }
    }, 65);
  }

  function wireRouletteModal() {
    const overlay = document.getElementById("rouletteOverlay");
    const closeBtn = document.getElementById("btnCloseRoulette");
    const spinBtn = document.getElementById("rouletteSpinBtn");
    if (!overlay) return;
    if (closeBtn) closeBtn.addEventListener("click", () => overlay.classList.add("hidden"));
    if (spinBtn) spinBtn.addEventListener("click", openRouletteAndSpin);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.classList.add("hidden");
    });
  }

  // ===== 3. 상황별 무드 피커 =====
  function wireMoodPicker() {
    const strip = document.getElementById("moodPickerStrip");
    const toggleBtn = document.getElementById("moodToggleBtn");
    const chipsWrap = document.getElementById("moodChips");
    const hintEl = document.getElementById("moodPickerHint");
    if (!chipsWrap) return;
    updateFavBadge();

    if (toggleBtn && strip) {
      toggleBtn.addEventListener("click", () => {
        const isOpen = chipsWrap.hasAttribute("hidden");
        if (isOpen) {
          chipsWrap.removeAttribute("hidden");
          strip.classList.remove("is-collapsed");
          toggleBtn.setAttribute("aria-expanded", "true");
          if (hintEl && !activeMood) hintEl.textContent = "버튼을 누르면 맞춤 스낵만 골라드려요 ▴";
        } else {
          chipsWrap.setAttribute("hidden", "");
          strip.classList.add("is-collapsed");
          toggleBtn.setAttribute("aria-expanded", "false");
          if (hintEl && !activeMood) hintEl.textContent = "눌러서 상황별 추천 보기 ▾";
        }
      });
    }

    const dockMoreBtn = document.getElementById("sphDockMoreBtn");
    const dockMoreWrap = document.getElementById("sphDockMoreWrap");
    if (dockMoreBtn && dockMoreWrap) {
      dockMoreBtn.addEventListener("click", () => {
        const isOpen = dockMoreWrap.hasAttribute("hidden");
        if (isOpen) {
          dockMoreWrap.removeAttribute("hidden");
          dockMoreBtn.classList.add("is-active");
          dockMoreBtn.setAttribute("aria-expanded", "true");
        } else {
          dockMoreWrap.setAttribute("hidden", "");
          dockMoreBtn.classList.remove("is-active");
          dockMoreBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    const tickerBar = document.getElementById("snackTickerBar");
    const tickerHideBtn = document.getElementById("tickerHideBtn");
    const lprHideBtn = document.getElementById("lprHideBtn");

    function applyLivePrefs() {
      try {
        const hideTicker = localStorage.getItem("ksnack_hide_ticker") === "1";
        const hideLpr = localStorage.getItem("ksnack_hide_lpr") === "1";
        if (tickerBar) {
          if (hideTicker) tickerBar.setAttribute("hidden", "");
          else tickerBar.removeAttribute("hidden");
        }
        document.body.classList.toggle("lpr-hidden", hideLpr);
      } catch (_) {}
    }
    applyLivePrefs();

    if (tickerHideBtn) {
      tickerHideBtn.addEventListener("click", () => {
        try { localStorage.setItem("ksnack_hide_ticker", "1"); } catch (_) {}
        applyLivePrefs();
      });
    }
    if (lprHideBtn) {
      lprHideBtn.addEventListener("click", () => {
        try { localStorage.setItem("ksnack_hide_lpr", "1"); } catch (_) {}
        applyLivePrefs();
      });
    }

    const MOOD_HINTS = {
      commute: "🚇 지하철·버스에서 가볍게 한 판! 초고속 스낵만 모았어요.",
      office: "💼 K-직장인 현실 공감! 유쾌한 생존 게임 모음",
      brain: "🧠 심리·MBTI·두뇌 자극 & 스마트 생활 툴 모음",
      party: "😂 친구·동료와 단톡방에 공유하기 좋은 팩폭·내기 게임",
      favorites: "⭐ 내가 별표(★)로 찜해둔 나만의 스낵 모음",
    };

    chipsWrap.querySelectorAll("[data-mood]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mood = btn.dataset.mood || "";
        activeMood = activeMood === mood ? "" : mood;
        chipsWrap.querySelectorAll("[data-mood]").forEach((b) => {
          b.classList.toggle("active", b.dataset.mood === activeMood);
        });
        if (hintEl) {
          hintEl.textContent = activeMood ? MOOD_HINTS[activeMood] : "버튼을 누르면 맞춤 스낵만 골라드려요";
        }
        renderGames();
        track("portal_mood_filter", { mood: activeMood || "reset" });
      });
    });
  }

  // ===== 4. 커맨드 팔레트 (Ctrl+K / Cmd+K 빠른 검색) =====
  let liveTrendsCache = null;
  function wireCommandPalette() {
    const overlay = document.getElementById("cmdPaletteOverlay");
    const openBtn = document.getElementById("btnOpenCmdPalette");
    const closeBtn = document.getElementById("btnCloseCmdPalette");
    const input = document.getElementById("cmdPaletteInput");
    const resultsEl = document.getElementById("cmdPaletteResults");
    if (!overlay || !input || !resultsEl) return;

    let selectedIdx = 0;
    let currentItems = [];

    const renderResults = (query) => {
      const q = String(query || "").trim().toLowerCase();
      const items = [];

      games
        .filter((g) => g.status === "live" && g.url)
        .forEach((g) => {
          const hay = `${g.title} ${g.summary} ${g.categoryLabel} ${(g.tags || []).join(" ")}`.toLowerCase();
          if (!q || hay.includes(q)) {
            items.push({
              emoji: g.thumbEmoji || "🎮",
              title: g.title,
              sub: `${g.categoryLabel} · ⏱ ${g.playTime}`,
              badge: g.category === "tool" ? "툴" : "플레이",
              href: g.url,
              id: g.id,
            });
          }
        });

      if (liveTrendsCache && Array.isArray(liveTrendsCache.integratedTop10)) {
        liveTrendsCache.integratedTop10.forEach((t) => {
          if (!q || (t.keyword || "").toLowerCase().includes(q)) {
            items.push({
              emoji: "🔥",
              title: `실검 #${t.integratedRank} ${t.keyword}`,
              sub: t.whyNow || "실시간 검색어 Top 10",
              badge: "실검",
              href: "/trends",
            });
          }
        });
      }

      currentItems = items.slice(0, 12);
      selectedIdx = 0;

      if (currentItems.length === 0) {
        resultsEl.innerHTML = `<div class="lpr-skeleton">검색 결과가 없습니다. 다른 키워드를 입력해 보세요.</div>`;
        return;
      }

      resultsEl.innerHTML = currentItems
        .map(
          (item, idx) => `
          <a href="${escapeHtml(item.href)}" class="cmd-item ${idx === 0 ? "active" : ""}" data-cmd-idx="${idx}">
            <div class="cmd-item-left">
              <span class="cmd-item-emoji">${escapeHtml(item.emoji)}</span>
              <div style="min-width:0">
                <span class="cmd-item-title">${escapeHtml(item.title)}</span>
                <span class="cmd-item-sub">${escapeHtml(item.sub)}</span>
              </div>
            </div>
            <span class="cmd-item-badge">${escapeHtml(item.badge)}</span>
          </a>`
        )
        .join("");
    };

    const openPalette = () => {
      overlay.classList.remove("hidden");
      input.value = "";
      renderResults("");
      setTimeout(() => input.focus(), 20);
      track("portal_cmd_palette_open", {});
    };

    const closePalette = () => overlay.classList.add("hidden");

    if (openBtn) openBtn.addEventListener("click", openPalette);
    if (closeBtn) closeBtn.addEventListener("click", closePalette);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePalette();
    });

    input.addEventListener("input", () => renderResults(input.value));
    input.addEventListener("keydown", (e) => {
      if (currentItems.length === 0) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        selectedIdx = (selectedIdx + 1) % currentItems.length;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + currentItems.length) % currentItems.length;
      } else if (e.key === "Enter") {
        e.preventDefault();
        const picked = currentItems[selectedIdx];
        if (picked && picked.href) {
          if (picked.id) recordPlayed(picked.id);
          window.location.href = picked.href;
        }
        return;
      } else {
        return;
      }
      resultsEl.querySelectorAll(".cmd-item").forEach((node, i) => {
        node.classList.toggle("active", i === selectedIdx);
        if (i === selectedIdx) node.scrollIntoView({ block: "nearest" });
      });
    });

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (overlay.classList.contains("hidden")) openPalette();
        else closePalette();
      } else if (e.key === "Escape") {
        ["modalOverlay", "cmdPaletteOverlay", "quickPreviewOverlay", "rouletteOverlay"].forEach((id) => {
          const m = document.getElementById(id);
          if (m && !m.classList.contains("hidden")) m.classList.add("hidden");
        });
      }
    });

    const dockCmd = document.getElementById("dockCmdBtn");
    if (dockCmd) dockCmd.addEventListener("click", openPalette);
  }

  // ===== 5. 스크롤 진행도 바 & 플로팅 퀵 독 =====
  function wireScrollAndDock() {
    const bar = document.getElementById("scrollProgressBar");
    const topBtn = document.getElementById("dockTopBtn");
    const rouletteBtn = document.getElementById("dockRouletteBtn");

    if (rouletteBtn) rouletteBtn.addEventListener("click", openRouletteAndSpin);
    if (topBtn) {
      topBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;
      if (topBtn) topBtn.classList.toggle("hidden", window.scrollY < 380);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ===== 6. PC 전용 우측 실시간 검색어 · 뉴스 사이드바 (Live Pulse Rail) =====
  function initLivePulseRail() {
    const rail = document.getElementById("livePulseRail");
    if (!rail) return;

    const updatedEl = document.getElementById("lprUpdatedText");
    const refreshBtn = document.getElementById("lprRefreshBtn");
    const trendsPanel = document.getElementById("lprTrendsPanel");
    const newsPanel = document.getElementById("lprNewsPanel");
    const trendsListEl = document.getElementById("lprTrendsList");
    const trendDetailEl = document.getElementById("lprTrendDetail");
    const newsListEl = document.getElementById("lprNewsList");
    const newsKwEl = document.getElementById("lprNewsKeywords");

    let activeTab = "trends";
    let activeGen = "all";
    let activeNewsCat = "all";
    let activeNewsKw = "";
    let selectedTrendKw = "";
    let newsDataCache = null;

    const formatRelTime = (iso) => {
      const ts = new Date(iso).getTime();
      if (Number.isNaN(ts)) return "방금 전";
      const min = Math.max(0, Math.floor((Date.now() - ts) / 60000));
      if (min < 1) return "방금 전";
      if (min < 60) return `${min}분 전`;
      const hr = Math.floor(min / 60);
      return hr < 24 ? `${hr}시간 전` : `${Math.floor(hr / 24)}일 전`;
    };

    const renderTrends = () => {
      if (!trendsListEl) return;
      if (!liveTrendsCache) {
        trendsListEl.innerHTML = `<div class="lpr-skeleton">실시간 검색어를 불러오지 못했습니다. <a href="/trends" style="color:var(--amber-light);text-decoration:underline;">/trends에서 보기</a></div>`;
        return;
      }
      const list =
        activeGen === "all"
          ? liveTrendsCache.integratedTop10 || []
          : (liveTrendsCache.byGeneration && liveTrendsCache.byGeneration[activeGen]) || [];

      if (list.length === 0) {
        trendsListEl.innerHTML = `<div class="lpr-skeleton">해당 세대의 검색어 데이터가 없습니다.</div>`;
        return;
      }

      trendsListEl.innerHTML = list
        .slice(0, 10)
        .map((item, idx) => {
          const rank = activeGen === "all" ? item.integratedRank || idx + 1 : idx + 1;
          const status = item.status || "steady";
          const deltaClass =
            status === "surge"
              ? "lpr-delta-surge"
              : status === "up"
              ? "lpr-delta-up"
              : status === "new"
              ? "lpr-delta-new"
              : status === "down"
              ? "lpr-delta-down"
              : "";
          const bars = Array.isArray(item.velocityBars) ? item.velocityBars.slice(0, 6) : [30, 45, 60, 75, 85, 95];
          const sparkHtml = bars
            .map((v) => `<i style="height:${Math.max(20, Math.min(100, Number(v) || 40))}%"></i>`)
            .join("");
          const isActive = selectedTrendKw === item.keyword;

          return `
            <button type="button" class="lpr-trend-item ${isActive ? "active" : ""}" data-trend-kw="${escapeHtml(item.keyword)}">
              <span class="lpr-rank-num ${rank <= 3 ? "top3" : ""}">${rank}</span>
              <span class="lpr-trend-main">
                <span class="lpr-trend-kw">${escapeHtml(item.keyword)}</span>
                <span class="lpr-trend-meta">
                  <span class="${deltaClass}">${escapeHtml(item.rankDeltaLabel || "― 유지")}</span>
                  <span>· ${escapeHtml(item.category || "이슈")}</span>
                </span>
              </span>
              <span class="lpr-spark" aria-hidden="true">${sparkHtml}</span>
            </button>`;
        })
        .join("");

      trendsListEl.querySelectorAll("[data-trend-kw]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const kw = btn.dataset.trendKw || "";
          if (selectedTrendKw === kw) {
            selectedTrendKw = "";
            if (trendDetailEl) trendDetailEl.classList.add("hidden");
            renderTrends();
            return;
          }
          selectedTrendKw = kw;
          renderTrends();
          const found = list.find((x) => x.keyword === kw);
          if (found && trendDetailEl) {
            const lines = Array.isArray(found.summary3Lines) ? found.summary3Lines.slice(0, 3) : [found.whyNow || ""];
            const firstNews = Array.isArray(found.newsItems) && found.newsItems[0];
            trendDetailEl.innerHTML = `
              <div class="lpr-briefing-head">
                <strong>⚡ ${escapeHtml(found.keyword)} 10초 브리핑</strong>
                <button type="button" class="lpr-briefing-close" id="lprBriefingClose" aria-label="브리핑 닫기">✕</button>
              </div>
              <ul class="lpr-briefing-list">
                ${lines.filter(Boolean).map((l) => `<li>${escapeHtml(l)}</li>`).join("")}
              </ul>
              ${
                firstNews && firstNews.url
                  ? `<a href="${escapeHtml(firstNews.url)}" target="_blank" rel="noopener noreferrer" class="lpr-briefing-news">📰 ${escapeHtml(firstNews.title)} ↗</a>`
                  : ""
              }`;
            trendDetailEl.classList.remove("hidden");
            const closeBtn = document.getElementById("lprBriefingClose");
            if (closeBtn) {
              closeBtn.addEventListener("click", () => {
                selectedTrendKw = "";
                trendDetailEl.classList.add("hidden");
                renderTrends();
              });
            }
          }
        });
      });
    };

    const renderNews = () => {
      if (!newsListEl) return;
      if (!newsDataCache || !Array.isArray(newsDataCache.articles)) {
        newsListEl.innerHTML = `<div class="lpr-skeleton">실시간 뉴스를 불러오지 못했습니다. <a href="/news" style="color:var(--amber-light);text-decoration:underline;">/news에서 보기</a></div>`;
        return;
      }

      if (newsKwEl && Array.isArray(newsDataCache.topKeywords)) {
        newsKwEl.innerHTML = newsDataCache.topKeywords
          .slice(0, 6)
          .map((k) => {
            const word = typeof k === "string" ? k : k.keyword || k.word || "";
            if (!word) return "";
            const active = activeNewsKw === word;
            return `<button type="button" class="lpr-kw-pill ${active ? "active" : ""}" data-news-kw="${escapeHtml(word)}">#${escapeHtml(word)}</button>`;
          })
          .join("");
        newsKwEl.querySelectorAll("[data-news-kw]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const w = btn.dataset.newsKw || "";
            activeNewsKw = activeNewsKw === w ? "" : w;
            renderNews();
          });
        });
      }

      let articles = newsDataCache.articles.filter((a) => !a.isClickbait);
      if (activeNewsCat === "breaking") {
        articles = articles.filter((a) => a.isBreaking || a.category === "breaking");
      } else if (activeNewsCat !== "all") {
        articles = articles.filter((a) => a.category === activeNewsCat);
      }
      if (activeNewsKw) {
        const kwLower = activeNewsKw.toLowerCase();
        articles = articles.filter((a) => (a.title || "").toLowerCase().includes(kwLower));
      }

      if (articles.length === 0) {
        newsListEl.innerHTML = `<div class="lpr-skeleton">조건에 맞는 기사가 없습니다.</div>`;
        return;
      }

      newsListEl.innerHTML = articles
        .slice(0, 14)
        .map(
          (a) => `
          <a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer" class="lpr-news-item">
            <div class="lpr-news-top">
              <span class="lpr-news-press">${escapeHtml(a.press || "주요언론")}</span>
              <span>${a.isBreaking ? `<em class="lpr-breaking-tag">속보</em> ` : ""}${escapeHtml(formatRelTime(a.pubDate))}</span>
            </div>
            <div class="lpr-news-title">${escapeHtml(a.title)}</div>
          </a>`
        )
        .join("");
    };

    const fetchLivePulse = async () => {
      if (refreshBtn) refreshBtn.classList.add("spinning");
      const [trendsRes, newsRes] = await Promise.allSettled([
        fetch("/trends/api/trends", { cache: "no-store" }),
        fetch("/api/news", { cache: "no-store" }),
      ]);

      if (trendsRes.status === "fulfilled" && trendsRes.value.ok) {
        try {
          liveTrendsCache = await trendsRes.value.json();
        } catch (_) {}
      }
      if (newsRes.status === "fulfilled" && newsRes.value.ok) {
        try {
          newsDataCache = await newsRes.value.json();
        } catch (_) {}
      }

      if (updatedEl) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        updatedEl.textContent = `${hh}:${mm} 기준`;
      }
      if (refreshBtn) refreshBtn.classList.remove("spinning");
      renderTrends();
      renderNews();
    };

    rail.querySelectorAll("[data-lpr-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.lprTab || "trends";
        rail.querySelectorAll("[data-lpr-tab]").forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("active", isAct);
          b.setAttribute("aria-selected", String(isAct));
        });
        if (trendsPanel) trendsPanel.classList.toggle("hidden", activeTab !== "trends");
        if (newsPanel) newsPanel.classList.toggle("hidden", activeTab !== "news");
        track("portal_lpr_tab", { tab: activeTab });
      });
    });

    rail.querySelectorAll("[data-lpr-gen]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeGen = btn.dataset.lprGen || "all";
        selectedTrendKw = "";
        if (trendDetailEl) trendDetailEl.classList.add("hidden");
        rail.querySelectorAll("[data-lpr-gen]").forEach((b) => b.classList.toggle("active", b === btn));
        renderTrends();
      });
    });

    rail.querySelectorAll("[data-lpr-newscat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeNewsCat = btn.dataset.lprNewscat || "all";
        rail.querySelectorAll("[data-lpr-newscat]").forEach((b) => b.classList.toggle("active", b === btn));
        renderNews();
      });
    });

    if (refreshBtn) refreshBtn.addEventListener("click", fetchLivePulse);

    // PC 뷰포트에서만 초기 로드 (모바일 데이터 절약)
    const loadIfDesktop = () => {
      if (window.innerWidth >= 1220 && !liveTrendsCache && !newsDataCache) {
        fetchLivePulse();
      }
    };
    loadIfDesktop();
    window.addEventListener("resize", loadIfDesktop, { passive: true });
    setInterval(() => {
      if (window.innerWidth >= 1220 && document.visibilityState === "visible") {
        fetchLivePulse();
      }
    }, 180000);
  }

  // ===== 7. 상단 저장 · 다시오기 메뉴 & 북마크 가이드 =====
  function wireSaveMenu() {
    const wrap = document.getElementById("headerSaveWrap");
    const trigger = document.getElementById("btnSaveMenu");
    const dropdown = document.getElementById("saveMenuDropdown");
    const guideOverlay = document.getElementById("bookmarkGuideOverlay");
    const guideCloseBtn = document.getElementById("btnCloseBookmarkGuide");
    const guideInstallBtn = document.getElementById("bookmarkInstallBtn");
    const guideCopyBtn = document.getElementById("bookmarkCopyBtn");
    const guideUrlInput = document.getElementById("bookmarkUrlInput");
    if (!wrap || !trigger || !dropdown) return;

    const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || "");
    const shortcutLabel = isMac ? "⌘+D" : "Ctrl+D";
    const menuKbd = document.getElementById("menuBookmarkKbd");
    const guideKbd = document.getElementById("bookmarkGuideKbd");
    const guideShortcutText = document.getElementById("bookmarkGuideShortcutText");
    if (menuKbd) menuKbd.textContent = shortcutLabel;
    if (guideKbd) guideKbd.textContent = isMac ? "⌘ + D" : "Ctrl + D";
    if (guideShortcutText) guideShortcutText.textContent = isMac ? "⌘ + D" : "Ctrl + D";

    const siteUrl = "https://www.ksnackgames.com";
    if (guideUrlInput) guideUrlInput.value = siteUrl;

    const setMenuOpen = (open) => {
      wrap.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", String(open));
    };

    const openGuideModal = () => {
      if (!guideOverlay) return;
      if (guideInstallBtn) {
        guideInstallBtn.classList.toggle("hidden", !deferredInstallPrompt);
      }
      guideOverlay.classList.remove("hidden");
    };

    const closeGuideModal = () => {
      if (guideOverlay) guideOverlay.classList.add("hidden");
    };

    const copySiteUrl = async () => {
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(siteUrl);
          ok = true;
        }
      } catch (_) {}
      if (!ok && guideUrlInput) {
        try {
          guideUrlInput.select();
          ok = document.execCommand("copy");
        } catch (_) {}
      }
      showToast(
        ok
          ? "🔗 주소가 복사되었어요! 카톡 '나에게 보내기'나 메모장에 저장해두세요."
          : `🔗 주소: ${siteUrl} (직접 복사해 저장해 주세요!)`
      );
      track("portal_save_copy_url", { ok });
    };

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = !wrap.classList.contains("is-open");
      setMenuOpen(next);
      if (next) track("portal_save_menu_open", {});
    });

    document.addEventListener("click", (e) => {
      if (!wrap.contains(e.target)) setMenuOpen(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        closeGuideModal();
      }
    });

    const bookmarkBtn = document.getElementById("menuBookmarkBtn");
    if (bookmarkBtn) {
      bookmarkBtn.addEventListener("click", () => {
        setMenuOpen(false);
        openGuideModal();
        showToast(`🔖 ${isMac ? "⌘ + D" : "Ctrl + D"} 를 누르면 바로 북마크에 추가됩니다!`);
        track("portal_save_bookmark_guide", {});
      });
    }

    const installMenuBtn = document.getElementById("menuInstallAppBtn");
    if (installMenuBtn) {
      installMenuBtn.addEventListener("click", async () => {
        setMenuOpen(false);
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          try {
            const choice = await deferredInstallPrompt.userChoice;
            track("pwa_install_prompt", { outcome: choice && choice.outcome, source: "save_menu" });
          } catch (_) {}
          deferredInstallPrompt = null;
          if (installBtn) installBtn.hidden = true;
        } else {
          openGuideModal();
          track("portal_save_install_guide", {});
        }
      });
    }

    const copyMenuBtn = document.getElementById("menuCopyUrlBtn");
    if (copyMenuBtn) {
      copyMenuBtn.addEventListener("click", () => {
        setMenuOpen(false);
        copySiteUrl();
      });
    }

    const shareMenuBtn = document.getElementById("menuShareBtn");
    if (shareMenuBtn) {
      shareMenuBtn.addEventListener("click", async () => {
        setMenuOpen(false);
        if (navigator.share) {
          try {
            await navigator.share({
              title: "K-스낵게임즈 | 무료 웹게임 & 유용한 웹 도구 놀이터",
              text: "설치 없는 무료 웹게임, 시뮬레이터, 유용한 생활 웹 도구를 한곳에서 즐겨보세요! 🍿",
              url: siteUrl,
            });
            track("portal_save_share", { method: "web_share" });
            return;
          } catch (err) {
            if (err && err.name === "AbortError") return;
          }
        }
        await copySiteUrl();
        track("portal_save_share", { method: "clipboard_fallback" });
      });
    }

    const favMenuBtn = document.getElementById("menuFavoritesBtn");
    if (favMenuBtn) {
      favMenuBtn.addEventListener("click", () => {
        setMenuOpen(false);
        const favChip = document.querySelector('#moodChips [data-mood="favorites"]');
        if (favChip) {
          if (activeMood !== "favorites") favChip.click();
          favChip.scrollIntoView({ behavior: "smooth", block: "center" });
        } else if (el.gamesGrid) {
          el.gamesGrid.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        track("portal_save_open_favorites", { count: getFavoriteIds().length });
      });
    }

    const rouletteMenuBtn = document.getElementById("menuRouletteBtn");
    if (rouletteMenuBtn) {
      rouletteMenuBtn.addEventListener("click", () => {
        setMenuOpen(false);
        openRouletteAndSpin();
        track("portal_save_open_roulette", {});
      });
    }

    if (guideCloseBtn) guideCloseBtn.addEventListener("click", closeGuideModal);
    if (guideOverlay) {
      guideOverlay.addEventListener("click", (e) => {
        if (e.target === guideOverlay) closeGuideModal();
      });
    }
    if (guideCopyBtn) {
      guideCopyBtn.addEventListener("click", copySiteUrl);
    }
    if (guideInstallBtn) {
      guideInstallBtn.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        try {
          const choice = await deferredInstallPrompt.userChoice;
          track("pwa_install_prompt", { outcome: choice && choice.outcome, source: "guide_modal" });
        } catch (_) {}
        deferredInstallPrompt = null;
        if (installBtn) installBtn.hidden = true;
        closeGuideModal();
      });
    }
  }

  function wireLeftActionRail() {
    const rouletteBtn = document.getElementById("leftRouletteBtn");
    const kakaoBtn = document.getElementById("leftKakaoShareBtn");
    const badgeEl = document.getElementById("leftKakaoShareBadge");
    const openChatBtn = document.getElementById("leftOpenChatBtn");
    const openChatOverlay = document.getElementById("openChatModalOverlay");
    const openChatCloseBtn = document.getElementById("btnCloseOpenChatModal");
    const openChatCancelBtn = document.getElementById("btnCancelOpenChat");
    const openChatAcceptBtn = document.getElementById("btnAcceptOpenChat");

    const KAKAO_OPEN_CHAT_URL = "https://open.kakao.com/o/gWQM5t0i";

    const syncShareBadge = () => {
      if (!badgeEl) return;
      try {
        if (window.KSnackPass && typeof window.KSnackPass.getShareStatus === "function") {
          const st = window.KSnackPass.getShareStatus();
          badgeEl.textContent = `2 · 공유 보상 (${st.todayCount}/${st.maxCount})`;
        }
      } catch (_) {}
    };

    if (rouletteBtn) {
      rouletteBtn.addEventListener("click", () => {
        openRouletteAndSpin();
        track("portal_left_rail_roulette", {});
      });
    }

    if (kakaoBtn) {
      kakaoBtn.addEventListener("click", () => {
        if (window.KSnackKakao && typeof window.KSnackKakao.share === "function") {
          window.KSnackKakao.share({ roomLabel: "좌측사이드카톡공유" });
        } else {
          copySiteUrl();
        }
        track("portal_left_rail_kakao_share", {});
        setTimeout(syncShareBadge, 400);
      });
    }

    const openOpenChatModal = () => {
      if (!openChatOverlay) return;
      openChatOverlay.classList.remove("hidden");
    };

    const closeOpenChatModal = () => {
      if (!openChatOverlay) return;
      openChatOverlay.classList.add("hidden");
    };

    if (openChatBtn) {
      openChatBtn.addEventListener("click", () => {
        openOpenChatModal();
        track("portal_left_rail_open_chat_click", {});
      });
    }

    if (openChatCloseBtn) openChatCloseBtn.addEventListener("click", closeOpenChatModal);
    if (openChatCancelBtn) openChatCancelBtn.addEventListener("click", closeOpenChatModal);
    if (openChatOverlay) {
      openChatOverlay.addEventListener("click", (e) => {
        if (e.target === openChatOverlay) closeOpenChatModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !openChatOverlay.classList.contains("hidden")) {
          closeOpenChatModal();
        }
      });
    }

    if (openChatAcceptBtn) {
      openChatAcceptBtn.addEventListener("click", () => {
        closeOpenChatModal();
        if (KAKAO_OPEN_CHAT_URL) {
          window.open(KAKAO_OPEN_CHAT_URL, "_blank", "noopener,noreferrer");
          track("portal_left_rail_open_chat_accept", {});
        } else {
          alert("오픈채팅방 링크가 아직 설정되지 않았습니다.\napp.js의 KAKAO_OPEN_CHAT_URL에 오픈채팅방 링크를 입력해 주세요!");
        }
      });
    }

    syncShareBadge();
    window.addEventListener("ksnack-pass-updated", syncShareBadge);
  }

  wireQuickPreview();
  wireRouletteModal();
  wireLeftActionRail();
  wireMoodPicker();
  wireSaveMenu();
  wireCommandPalette();
  wireScrollAndDock();
  initLivePulseRail();
  wireSnackPassEvents();
  init();
})();
