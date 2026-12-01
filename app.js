(function () {
  const STORAGE_PLAYED = "ksnack_played_games";
  const STORAGE_THEME = "ksnack_theme";
  const STORAGE_IDEAS = "ksnack_ideas";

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
    categoryPills: document.getElementById("categoryPills"),
    searchInput: document.getElementById("searchInput"),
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
    } catch (_) {}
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

  function markPlayed(gameId) {
    const played = getPlayedIds();
    if (!played.includes(gameId)) {
      played.push(gameId);
      try {
        localStorage.setItem(STORAGE_PLAYED, JSON.stringify(played));
      } catch (_) {}
    }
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

    el.dexStamps.innerHTML = liveGames
      .map((g) => {
        const isDone = played.includes(g.id);
        return `<span class="dex-stamp ${isDone ? "done" : ""}">${isDone ? "✓" : "○"} ${g.title.split(" ")[0]}</span>`;
      })
      .join("");
  }

  function matchesCategory(g, cat) {
    if (cat === "all") return true;
    if (cat === "game") return g.category !== "ai" && g.category !== "tool";
    return g.category === cat;
  }

  function renderCategoryCounts() {
    el.categoryPills.querySelectorAll(".pill").forEach((pill) => {
      const cat = pill.dataset.cat;
      const count = games.filter((g) => matchesCategory(g, cat)).length;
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
    let list = games.filter((g) => {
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
      el.gamesGrid.innerHTML = `<div class="empty-state">🔍 '${searchQuery}'에 맞는 게임이나 AI 앱을 찾지 못했어요.</div>`;
      return;
    }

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
                    <a href="${g.url}" target="_blank" rel="noopener noreferrer" class="card-btn card-btn-live" data-play-id="${g.id}">지금 바로 플레이 ▶</a>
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
        markPlayed(id);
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
    const guided = games.filter((g) => g.guide);
    el.guideAccordion.innerHTML = guided
      .map(
        (g, idx) => `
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
        </div>
      </div>`
      )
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

  async function init() {
    const savedTheme = localStorage.getItem(STORAGE_THEME) || "dark";
    applyTheme(savedTheme);

    try {
      const res = await fetch("./games.json");
      if (!res.ok) throw new Error("fetch failed");
      games = await res.json();
    } catch (_) {
      games = FALLBACK_GAMES;
    }

    const heroArt = document.getElementById("heroArtContainer");
    if (heroArt && window.GAME_ILLUSTRATIONS && window.GAME_ILLUSTRATIONS["korea-life-sim"]) {
      heroArt.innerHTML = window.GAME_ILLUSTRATIONS["korea-life-sim"];
    }

    renderSnackDex();
    renderCategoryCounts();
    renderGames();
    renderGuides();
  }

  // 상단 대표 카테고리 '게임' 버튼 클릭 시 게임 필터 + 그리드 스크롤
  document.querySelectorAll("[data-nav-cat='game']").forEach((btn) => {
    btn.addEventListener("click", () => {
      const gamePill = el.categoryPills.querySelector("[data-cat='game']");
      if (gamePill) gamePill.click();
      el.categoryPills.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // 이벤트 바인딩
  el.categoryPills.querySelectorAll(".pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCategory = pill.dataset.cat;
      el.categoryPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      renderGames();
      track("portal_category_filter", { category: activeCategory });
    });
  });

  if (el.searchInput) {
    el.searchInput.addEventListener("input", () => {
      searchQuery = el.searchInput.value;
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
      markPlayed(pick.id);
      track("portal_random_pick", { game_id: pick.id });
      showToast(`🎲 오늘의 픽: ${pick.thumbEmoji} ${pick.title}!`);
      window.open(pick.url, "_blank", "noopener,noreferrer");
    });
  }

  el.heroPlayBtn.addEventListener("click", () => {
    const id = el.heroPlayBtn.dataset.gameId;
    markPlayed(id);
    track("portal_play_click", { game_id: id, source: "hero" });
  });

  el.btnThemeToggle.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    track("portal_theme_toggle", { theme: next });
  });

  el.btnOpenModal.addEventListener("click", () => el.modalOverlay.classList.remove("hidden"));
  el.btnCloseModal.addEventListener("click", () => el.modalOverlay.classList.add("hidden"));
  el.modalOverlay.addEventListener("click", (e) => {
    if (e.target === el.modalOverlay) el.modalOverlay.classList.add("hidden");
  });

  el.ideaForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const idea = el.ideaInput.value.trim();
    const contact = el.contactInput.value.trim();
    if (!idea) return;

    try {
      const prev = JSON.parse(localStorage.getItem(STORAGE_IDEAS) || "[]");
      prev.push({ idea, contact, at: new Date().toISOString() });
      localStorage.setItem(STORAGE_IDEAS, JSON.stringify(prev));
    } catch (_) {}

    track("portal_idea_submit", { has_contact: Boolean(contact) });
    el.ideaForm.reset();
    el.modalOverlay.classList.add("hidden");
    showToast("🍿 제보 및 신작 알림 신청이 완료되었습니다!");
  });

  init();
})();
