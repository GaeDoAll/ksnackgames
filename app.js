(function () {
  const STORAGE_PLAYED = "ksnack_played_games";
  const STORAGE_THEME = "ksnack_theme";
  const STORAGE_IDEAS = "ksnack_ideas";
  const STORAGE_LAST_PLAYED = "ksnack_last_played";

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
      url: "https://korea-life-sim.vercel.app/",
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
      url: "https://mbti-survival-game.vercel.app/",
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
  let activeCategory = "all";
  let activeSort = "popular";
  let searchQuery = "";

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

  function renderPortalAnalytics(data) {
    if (!data || !data.ok) return;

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

  async function sendPortalAnalytics(type, extra = {}) {
    try {
      const visitorId = getOrCreateAnalyticsId(localStorage, "ksnack_vid", "v");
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
        ? `${conquered.length} / ${total}개 정복 완료 🏆`
        : `${conquered.length} / ${total}개 정복`;
    el.dexBarFill.style.width = `${pct}%`;

    // 안 해본 게임을 앞에 보여주고, 도장을 누르면 바로 해당 게임으로 이동
    const ordered = [...liveGames].sort((a, b) => Number(played.includes(a.id)) - Number(played.includes(b.id)));
    el.dexStamps.innerHTML = ordered
      .map((g) => {
        const isDone = played.includes(g.id);
        const label = escapeHtml(g.title.split(/[ :·(]/)[0]);
        return `<a class="dex-stamp ${isDone ? "done" : ""}" href="${escapeHtml(g.url)}" data-dex-id="${escapeHtml(g.id)}" title="${escapeHtml(g.title)}">${isDone ? "✓" : "○"} ${label}</a>`;
      })
      .join("");
    el.dexStamps.querySelectorAll("[data-dex-id]").forEach((a) => {
      a.addEventListener("click", () => {
        recordPlayed(a.dataset.dexId);
        track("portal_play_click", { game_id: a.dataset.dexId, source: "dex" });
      });
    });
  }

  // 애드센스 심사 중 '미완성(공사 중)' 사유를 피하기 위해 출시 예정(soon) 카드는 숨김 처리합니다.
  const HIDE_SOON_GAMES = true;

  function visibleGames() {
    return HIDE_SOON_GAMES ? games.filter((g) => g.status === "live") : games;
  }

  function matchesCategory(g, cat) {
    if (cat === "all") return true;
    if (cat === "game") return g.category !== "ai" && g.category !== "tool";
    return g.category === cat;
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
    const q = searchQuery.trim().toLowerCase();
    let list = visibleGames().filter((g) => {
      const catMatch = matchesCategory(g, activeCategory);
      if (!catMatch) return false;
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
        return (b.popularity || 0) - (a.popularity || 0);
      }
      return String(b.releasedAt).localeCompare(String(a.releasedAt));
    });

    if (list.length === 0) {
      updateFilterStatus(0);
      el.gamesGrid.innerHTML = `<div class="empty-state">🔍 '${searchQuery}'에 맞는 게임이나 AI 앱을 찾지 못했어요.</div>`;
      return;
    }

    updateFilterStatus(list.length);

    el.gamesGrid.innerHTML = list
      .map((g) => {
        const isLive = g.status === "live";
        const isPlayed = played.includes(g.id);
        const badgeClass =
          g.badge === "BEST" ? "badge-best" : g.badge === "NEW" ? "badge-new" : "badge-soon";
        const illusSvg = (window.GAME_ILLUSTRATIONS && window.GAME_ILLUSTRATIONS[g.id]) || "";
        const catClass = g.category === "ai" ? "card-cat card-cat-ai" : "card-cat";

        return `
        <article class="game-card ${isLive ? "" : "is-soon"}">
          <div class="card-thumb thumb-${g.thumbTheme || "amber"}">
            ${
              illusSvg
                ? `<div class="thumb-illus">${illusSvg}</div>`
                : `<span class="thumb-emoji">${g.thumbEmoji || "🎮"}</span><span class="thumb-sub">${g.thumbSub || "K-SNACK"}</span>`
            }
            <div class="thumb-scrim"></div>
            <span class="thumb-badge ${badgeClass}">${g.badge}</span>
            ${isPlayed ? `<span class="thumb-played-mark">✓ 정복 완료</span>` : ""}
          </div>
          <div class="card-body">
            <div class="${catClass}">${g.categoryLabel}</div>
            <h3 class="card-title">${g.title}</h3>
            <p class="card-summary">${g.summary}</p>
            <div class="card-meta">⏱ ${g.playTime} · ${(g.tags || []).join(" ")}</div>
            ${
              isLive
                ? `<div class="card-actions">
                    <a href="${g.url}" class="card-btn card-btn-live" data-play-id="${g.id}">지금 바로 플레이 ▶</a>
                    <button type="button" class="card-share-btn" data-share-id="${g.id}" data-share-title="${g.title}" data-share-url="${g.url}" title="링크 복사 및 공유">🔗</button>
                  </div>`
                : `<button type="button" class="card-btn card-btn-soon" data-soon-title="${g.title}">출시 준비중 (알림 신청)</button>`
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

    el.gamesGrid.querySelectorAll("[data-share-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.shareId;
        const title = btn.dataset.shareTitle;
        const rawUrl = btn.dataset.shareUrl || "";
        const fullUrl = rawUrl.startsWith("http")
          ? rawUrl
          : `${window.location.origin}${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;
        try {
          if (navigator.share) {
            await navigator.share({ title, url: fullUrl });
          } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(fullUrl);
          }
        } catch (_) {}
        track("share", { game_id: id, source: "portal_card" });
        showToast(`🔗 '${title}' 링크가 복사되었습니다!`);
      });
    });

    el.gamesGrid.querySelectorAll("[data-soon-title]").forEach((btn) => {
      btn.addEventListener("click", () => {
        el.ideaInput.value = `[출시 알림 요청] '${btn.dataset.soonTitle}' 오픈되면 알려주세요!`;
        el.modalOverlay.classList.remove("hidden");
      });
    });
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
        return `
      <div class="acc-item ${idx === 0 ? "open" : ""}">
        <button type="button" class="acc-trigger">
          <span>${g.thumbEmoji} ${g.title} — 세계관 &amp; 공략 팁</span>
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

  // 매일(KST 자정 기준) 히어로의 '오늘의 추천 스낵'이 바뀌어 재방문할 이유를 만듭니다.
  function renderDailyHero() {
    const candidates = games
      .filter((g) => g.status === "live" && g.url && g.category !== "tool" && g.category !== "ai")
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));
    if (candidates.length === 0) return;
    const pick = candidates[getKstDayIndex() % candidates.length];

    const badge = document.querySelector(".hero-badge");
    const title = document.getElementById("heroTitle");
    const desc = document.getElementById("heroDesc");
    const meta = document.querySelector(".hero-meta");
    const art = document.getElementById("heroArtContainer");
    const kstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const dateLabel = `${kstNow.getUTCMonth() + 1}/${kstNow.getUTCDate()}`;

    if (badge) badge.textContent = `오늘의 추천 스낵 🔥 ${dateLabel}`;
    if (title) title.textContent = pick.title;
    if (desc) desc.textContent = `"${pick.summary}"`;
    if (meta) {
      meta.innerHTML = `<span>⏱ ${escapeHtml(pick.playTime)}</span><span>·</span><span>${escapeHtml((pick.tags || []).slice(0, 3).join(" "))}</span>`;
    }
    el.heroPlayBtn.href = pick.url;
    el.heroPlayBtn.dataset.gameId = pick.id;
    if (art) {
      const svg = window.GAME_ILLUSTRATIONS && window.GAME_ILLUSTRATIONS[pick.id];
      art.innerHTML = svg
        ? svg
        : `<div class="art-glow"></div><span class="art-emoji">${escapeHtml(pick.thumbEmoji || "🎮")}</span><span class="art-label">${escapeHtml(pick.thumbSub || "K-SNACK")}</span>`;
    }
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
      const res = await fetch("./games.json", { cache: "no-store" });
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

  // 상단 대표 카테고리 '게임' / 'Tool(도구)' 버튼 클릭 시 해당 필터 + 필터 바 위치로 정확히 스크롤
  document.querySelectorAll("[data-nav-cat='game'], [data-nav-cat='tool']").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.navCat;
      const targetPill = el.categoryPills.querySelector(`[data-cat='${cat}']`);
      if (targetPill) targetPill.click();
      document.querySelectorAll(".primary-nav-link").forEach((nav) => {
        nav.classList.toggle("active", nav.dataset.navCat === cat);
      });
      scrollToFilterBar();
    });
  });

  // 이벤트 바인딩
  el.categoryPills.querySelectorAll(".pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCategory = pill.dataset.cat;
      el.categoryPills.querySelectorAll(".pill").forEach((p) => {
        p.classList.remove("active");
        p.setAttribute("aria-selected", "false");
      });
      pill.classList.add("active");
      pill.setAttribute("aria-selected", "true");
      document.querySelectorAll(".primary-nav-link").forEach((nav) => {
        if (activeCategory === "tool") {
          nav.classList.toggle("active", nav.dataset.navCat === "tool");
        } else if (activeCategory === "game" || activeCategory === "all") {
          nav.classList.toggle("active", nav.dataset.navCat === "game");
        }
      });
      renderGames();
      track("portal_category_filter", { category: activeCategory });
    });
  });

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
      const liveGames = games.filter((g) => g.status === "live" && g.url);
      if (liveGames.length === 0) return;
      const pick = liveGames[Math.floor(Math.random() * liveGames.length)];
      recordPlayed(pick.id);
      track("portal_random_pick", { game_id: pick.id });
      showToast(`🎲 오늘의 픽: ${pick.thumbEmoji} ${pick.title}!`);
      setTimeout(() => {
        window.location.href = pick.url;
      }, 700);
    });
  }

  el.heroPlayBtn.addEventListener("click", () => {
    const id = el.heroPlayBtn.dataset.gameId;
    recordPlayed(id);
    track("portal_play_click", { game_id: id, source: "hero" });
  });

  el.btnThemeToggle?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    track("portal_theme_toggle", { theme: next });
  });

  el.btnOpenModal?.addEventListener("click", () => el.modalOverlay?.classList.remove("hidden"));
  el.btnCloseModal?.addEventListener("click", () => el.modalOverlay?.classList.add("hidden"));
  el.modalOverlay?.addEventListener("click", (e) => {
    if (e.target === el.modalOverlay) el.modalOverlay.classList.add("hidden");
  });

  el.ideaForm?.addEventListener("submit", async (e) => {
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

  function renderSnackPassHub() {
    const sdk = window.KSnackPass;
    if (!sdk) return;
    const p = sdk.getProfile();

    const hBadge = document.getElementById("headerSnackBadge");
    const hCoins = document.getElementById("headerSnackCoins");
    if (hBadge) hBadge.textContent = p.badgeEmoji;
    if (hCoins) hCoins.textContent = `${p.coins.toLocaleString()} SC`;

    const avatar = document.getElementById("sphAvatar");
    const nick = document.getElementById("sphNickname");
    const lvLine = document.getElementById("sphLevelLine");
    const xpFill = document.getElementById("sphXpFill");
    const checkBtn = document.getElementById("sphCheckInBtn");
    const mCount = document.getElementById("sphMissionCount");
    const mList = document.getElementById("sphMissionList");
    const rBadge = document.getElementById("sphMyRankBadge");
    const rList = document.getElementById("sphRankList");

    if (avatar) avatar.textContent = p.badgeEmoji;
    if (nick) nick.textContent = p.nickname;
    if (lvLine) lvLine.textContent = `Lv.${p.level} ${p.title} · 🪙 ${p.coins.toLocaleString()} SC · ${p.streak}일 연속`;
    if (xpFill) xpFill.style.width = `${Math.max(6, p.levelProgress)}%`;
    if (checkBtn) {
      checkBtn.disabled = p.checkedInToday;
      checkBtn.textContent = p.checkedInToday ? "출석 완료 ✓" : "📅 출석 +50 SC";
    }
    if (mCount) mCount.textContent = `${p.missionsDoneCount} / 3`;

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
      const board = sdk.getVirtualLeaderboard("portal");
      rBadge.textContent = `${board.myRank}위 / ${board.totalCount}명`;
      const top4 = board.list.slice(0, 4);
      const meRow = board.list[board.myRank - 1];
      const rows = top4.some((r) => r.isMe) ? top4 : [...top4.slice(0, 3), meRow];
      rList.innerHTML = rows
        .filter(Boolean)
        .map(
          (r) => `
          <div class="sph-r-row ${r.isMe ? "me" : ""}">
            <span>#${r.rank} ${escapeHtml(r.emoji)} ${escapeHtml(r.nickname)}${r.isMe ? " (나)" : ""}</span>
            <span style="color:var(--amber-light)">${r.score.toLocaleString()}점</span>
          </div>
        `
        )
        .join("");
    }
  }

  async function loadLiveTicker() {
    const trackEl = document.getElementById("snackTickerTrack");
    if (!trackEl) return;
    const fallback = [
      "🔥 [Lv.5 탕비실 실세] 판교 개발자 #21님이 오늘의 3단 콤보 올클리어! (+300 SC)",
      "⚡ [Lv.3 월급루팡] 여의도 막내 #88님이 《오늘도 한탕주의》 14,200점 신기록 달성!",
      "💸 [Lv.7 야근 브레이커] 성수동 팝업러 #04님이 《대한민국 인생 시뮬레이터》 재벌 엔딩 해금!",
      "🎲 [Lv.4 간식 헌터] 강남역 지박령 #19님이 《단톡방 용병단》 10강 신화 소환 성공!"
    ];
    let items = fallback;
    try {
      const res = await fetch("/api/snack-board", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.ticker) && data.ticker.length > 0) {
          const liveLines = data.ticker.slice(0, 8).map((t) => t.line);
          items = [...liveLines, ...fallback.slice(0, Math.max(0, 4 - liveLines.length))];
        }
      }
    } catch (_) {}
    const html = items.map((line) => `<span>${escapeHtml(line)}</span>`).join("");
    trackEl.innerHTML = html + html;
  }

  function wireSnackPassEvents() {
    const sdk = window.KSnackPass;
    if (!sdk) return;
    const openBtn = document.getElementById("btnOpenSnackRoom");
    const editBtn = document.getElementById("sphEditNickBtn");
    const checkBtn = document.getElementById("sphCheckInBtn");
    const shopBtn = document.getElementById("sphOpenShopBtn");
    const saveBtn = document.getElementById("sphOpenSaveBtn");
    const chBtn = document.getElementById("sphChallengeBtn");

    if (openBtn) openBtn.addEventListener("click", () => sdk.openSnackRoom("missions"));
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
        const board = sdk.getVirtualLeaderboard("portal");
        const url = sdk.createChallengeUrl("portal", board.myScore);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        sdk.addReward({ coins: 50, xp: 20, score: 50, reason: "⚔️ 도전장 링크 복사 완료!" });
      });
    }

    window.addEventListener("ksnack:pass-updated", () => {
      renderSnackPassHub();
      renderSnackDex();
    });
    renderSnackPassHub();
    loadLiveTicker();
  }

  wireSnackPassEvents();
  init();
})();
