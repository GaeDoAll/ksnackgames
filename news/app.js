(() => {
  const LS_KEYS = {
    KEYWORDS: 'ksnack_news_keywords_v1',
    BOOKMARKS: 'ksnack_news_bookmarks_v1',
    READ: 'ksnack_news_read_v1',
    THEME: 'ksnack_news_theme_v1',
  };

  const CAT_LABELS = {
    breaking: '🔥 종합 속보',
    economy: '📈 경제·금융',
    tech: '💻 IT·AI·테크',
    society: '🏢 사회·정책',
    global: '🌍 글로벌',
  };

  const NATIVE_AD_SLOTS = [
    {
      text: '자소서·보도자료 작성 중이라면? 공백 포함/제외 글자수와 2Byte·3Byte를 0.1초 만에 확인하세요.',
      cta: '글자수 판독기 →',
      href: '/tools/char-counter',
    },
    {
      text: '금리·환율·수익률 계산이 복잡할 땐 K-스낵 금융·퍼센트 계산기로 바로 계산해보세요.',
      cta: '금융 계산기 →',
      href: '/tools/calculator',
    },
  ];

  const state = {
    data: null,
    category: 'all',
    search: '',
    activeKeyword: '',
    onlyBreaking: false,
    hideClickbait: true,
    onlyMyKeywords: false,
    briefingSlot: getDefaultSlot(),
    myKeywords: loadJson(LS_KEYS.KEYWORDS, ['삼성전자', '엔비디아']),
    bookmarks: loadJson(LS_KEYS.BOOKMARKS, []),
    readIds: new Set(loadJson(LS_KEYS.READ, [])),
  };

  function getDefaultSlot() {
    const kstHour = new Date(Date.now() + 9 * 3600 * 1000).getUTCHours();
    if (kstHour < 11) return 'morning';
    if (kstHour < 16) return 'lunch';
    return 'evening';
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRelativeTime(iso) {
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return '방금 전';
    const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (diffMin < 1) return '방금 전';
    if (diffMin < 60) return `${diffMin}분 전`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}시간 전`;
    return `${Math.floor(diffHour / 24)}일 전`;
  }

  function formatKstTime(iso) {
    const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function matchMyKeywords(title) {
    const lower = title.toLowerCase();
    return state.myKeywords.filter((kw) => kw && lower.includes(kw.toLowerCase()));
  }

  function highlightTitle(title, matchedKws) {
    let html = escapeHtml(title);
    for (const kw of matchedKws) {
      const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(${escapedKw})`, 'gi');
      html = html.replace(re, '<mark class="kw-mark">$1</mark>');
    }
    return html;
  }

  function markAsRead(id) {
    if (!id) return;
    state.readIds.add(id);
    saveJson(LS_KEYS.READ, [...state.readIds].slice(-200));
    updateProgressUI();
    renderClusters();
    renderFeed();
  }

  function updateProgressUI() {
    const goal = 10;
    const count = Math.min(goal, state.readIds.size);
    const pct = Math.round((count / goal) * 100);
    const fill = document.getElementById('snack-progress-fill');
    const label = document.getElementById('snack-progress-label');
    if (fill) fill.style.width = `${pct}%`;
    if (label) label.textContent = `${pct}% (${count}/${goal})`;
  }

  function applyThemeUI(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.innerHTML =
        theme === 'dark'
          ? '☀️ <span class="btn-label">라이트</span>'
          : '🌙 <span class="btn-label">다크</span>';
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b0d14' : '#edf0f5');
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(LS_KEYS.THEME) || 'light';
    applyThemeUI(saved);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    localStorage.setItem(LS_KEYS.THEME, next);
    applyThemeUI(next);
  }

  async function loadNews() {
    const statusEl = document.getElementById('api-status-text');
    if (statusEl) statusEl.textContent = '정제 중...';

    try {
      const res = await fetch('/api/news');
      if (!res.ok) throw new Error('API Error');
      const json = await res.json();
      if (!json || !Array.isArray(json.articles)) throw new Error('Invalid payload');
      state.data = json;
      const modeText = json.mode === 'live-rss-api' ? '실시간 RSS/API 연동' : '오늘의 큐레이션 모드';
      if (statusEl) statusEl.textContent = `${modeText} · ${formatKstTime(json.updatedAt)} 갱신`;
    } catch {
      if (statusEl) statusEl.textContent = '오프라인 큐레이션 모드';
      state.data = {
        ok: true,
        mode: 'offline-fallback',
        dateKst: '2026-12-03',
        updatedAt: new Date().toISOString(),
        clickbaitCount: 1,
        topKeywords: [
          { keyword: '기준금리', count: 4 },
          { keyword: 'AI', count: 3 },
          { keyword: '엔비디아', count: 3 },
          { keyword: '연말정산', count: 3 },
          { keyword: '삼성전자', count: 3 },
        ],
        clusters: [],
        briefings: { morning: [], lunch: [], evening: [] },
        articles: [
          {
            id: 'offline-1',
            title: '[속보] 한은, 기준금리 연 3.00% 동결 결정…환율 변동성 주시',
            press: '연합뉴스',
            pubDate: new Date().toISOString(),
            link: 'https://www.yna.co.kr/',
            category: 'breaking',
            isBreaking: true,
            isClickbait: false,
          },
        ],
      };
    }

    renderAll();
  }

  function renderAll() {
    updateCategoryCounts();
    renderTopKeywords();
    renderClusters();
    renderFeed();
    renderBriefings();
    renderMyKeywords();
    updateBookmarkBadge();
    updateProgressUI();
  }

  function updateCategoryCounts() {
    const articles = state.data?.articles || [];
    const visible = state.hideClickbait ? articles.filter((a) => !a.isClickbait) : articles;
    const setCnt = (id, n) => {
      const el = document.getElementById(id);
      if (el) el.textContent = n;
    };
    setCnt('cnt-all', visible.length);
    setCnt('cnt-economy', visible.filter((a) => a.category === 'economy').length);
    setCnt('cnt-tech', visible.filter((a) => a.category === 'tech').length);
    setCnt('cnt-society', visible.filter((a) => a.category === 'society').length);
    setCnt('cnt-global', visible.filter((a) => a.category === 'global').length);

    const hiddenCount = articles.filter((a) => a.isClickbait).length;
    const cbEl = document.getElementById('clickbait-hidden-count');
    if (cbEl) cbEl.textContent = state.hideClickbait ? `(${hiddenCount}건 숨김)` : '(해제됨)';
  }

  function renderTopKeywords() {
    const container = document.getElementById('top-keywords-list');
    const clearBtn = document.getElementById('clear-kw-filter');
    if (!container) return;

    const kws = state.data?.topKeywords || [];
    if (clearBtn) clearBtn.style.display = state.activeKeyword ? 'inline-block' : 'none';

    container.innerHTML = kws
      .map((item, idx) => {
        const isActive = state.activeKeyword === item.keyword;
        return `
          <button type="button" class="kw-chip ${isActive ? 'active' : ''}" data-kw="${escapeHtml(item.keyword)}">
            <span class="kw-rank">#${idx + 1}</span>
            <span>${escapeHtml(item.keyword)}</span>
            <span class="kw-count">${item.count}</span>
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('.kw-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kw = btn.getAttribute('data-kw');
        state.activeKeyword = state.activeKeyword === kw ? '' : kw;
        renderTopKeywords();
        renderFeed();
      });
    });
  }

  function renderClusters() {
    const grid = document.getElementById('cluster-grid');
    if (!grid) return;
    const clusters = state.data?.clusters || [];

    if (!clusters.length) {
      grid.innerHTML = '<div class="empty-state">현재 표시할 이슈 클러스터가 없습니다.</div>';
      return;
    }

    grid.innerHTML = clusters
      .map((c) => {
        const main = c.mainArticle;
        const isRead = state.readIds.has(main.id);
        const relatedHtml = (c.relatedArticles || [])
          .slice(0, 3)
          .map(
            (rel) => `
            <a href="${escapeHtml(rel.link)}" target="_blank" rel="noopener noreferrer" class="cluster-sub-item" data-read-id="${escapeHtml(rel.id)}">
              <span class="press-tag">${escapeHtml(rel.press)}</span>
              <span class="sub-title">${escapeHtml(rel.title)}</span>
            </a>
          `
          )
          .join('');

        return `
          <article class="cluster-card">
            <div class="cluster-top">
              <span class="cluster-badge">📌 ${escapeHtml(c.keyword)}</span>
              <span class="cluster-count">${c.count}개 언론사 비교</span>
            </div>
            <a href="${escapeHtml(main.link)}" target="_blank" rel="noopener noreferrer" class="cluster-main-link ${isRead ? 'is-read' : ''}" data-read-id="${escapeHtml(main.id)}">
              ${escapeHtml(main.title)}
            </a>
            <div class="cluster-meta">
              <span class="press-tag">${escapeHtml(main.press)}</span>
              <span>${formatRelativeTime(main.pubDate)}</span>
            </div>
            <div class="cluster-related">
              ${relatedHtml}
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-read-id]').forEach((a) => {
      a.addEventListener('click', () => markAsRead(a.getAttribute('data-read-id')));
    });
  }

  function getFilteredArticles() {
    const raw = state.data?.articles || [];
    const q = state.search.trim().toLowerCase();
    const activeKw = state.activeKeyword.toLowerCase();

    const filtered = raw.filter((a) => {
      if (state.hideClickbait && a.isClickbait) return false;
      if (state.category !== 'all' && a.category !== state.category) return false;
      if (state.onlyBreaking && !a.isBreaking) return false;
      if (activeKw && !a.title.toLowerCase().includes(activeKw)) return false;
      if (q && !a.title.toLowerCase().includes(q) && !a.press.toLowerCase().includes(q)) return false;
      if (state.onlyMyKeywords && matchMyKeywords(a.title).length === 0) return false;
      return true;
    });

    // 관심 키워드 매칭 기사 상단 고정 정렬
    return filtered.sort((a, b) => {
      const aMatch = matchMyKeywords(a.title).length > 0 ? 1 : 0;
      const bMatch = matchMyKeywords(b.title).length > 0 ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime();
    });
  }

  function renderFeed() {
    const listEl = document.getElementById('news-list');
    if (!listEl) return;

    const articles = getFilteredArticles();
    if (!articles.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div>조건에 맞는 헤드라인이 없습니다. 필터나 검색어를 조정해보세요.</div>
          <button type="button" class="empty-reset-btn" id="empty-reset-filters-btn">필터·검색 초기화</button>
        </div>
      `;
      document.getElementById('empty-reset-filters-btn')?.addEventListener('click', () => {
        state.category = 'all';
        state.search = '';
        state.activeKeyword = '';
        state.onlyBreaking = false;
        state.onlyMyKeywords = false;
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.value = '';
        document.querySelectorAll('.cat-tab').forEach((t) => {
          const isAll = t.getAttribute('data-cat') === 'all';
          t.classList.toggle('active', isAll);
          t.setAttribute('aria-selected', String(isAll));
        });
        const brkBtn = document.getElementById('toggle-breaking');
        if (brkBtn) {
          brkBtn.classList.remove('on-accent');
          brkBtn.setAttribute('aria-pressed', 'false');
        }
        const kwBtn = document.getElementById('toggle-my-kw');
        if (kwBtn) {
          kwBtn.classList.remove('on-accent');
          kwBtn.setAttribute('aria-pressed', 'false');
        }
        renderTopKeywords();
        renderFeed();
      });
      return;
    }

    const bookmarkedIds = new Set(state.bookmarks.map((b) => b.id));
    const rows = [];

    articles.forEach((a, idx) => {
      const matchedKws = matchMyKeywords(a.title);
      const isHighlighted = matchedKws.length > 0;
      const isRead = state.readIds.has(a.id);
      const isSaved = bookmarkedIds.has(a.id);

      rows.push(`
        <article class="news-row ${isHighlighted ? 'kw-highlighted' : ''} ${isRead ? 'is-read' : ''}">
          <div class="news-main">
            <div class="news-badges">
              ${a.isBreaking ? '<span class="badge-breaking">⚡ 속보·단독</span>' : ''}
              ${isHighlighted ? `<span class="badge-kw">⭐ ${escapeHtml(matchedKws.join(', '))}</span>` : ''}
              <span class="badge-cat">${CAT_LABELS[a.category] || '뉴스'}</span>
            </div>
            <a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer" class="news-title-link" data-read-id="${escapeHtml(a.id)}">
              ${highlightTitle(a.title, matchedKws)}
            </a>
            <div class="news-meta-line">
              <span class="press-tag">${escapeHtml(a.press)}</span>
              <span>${formatRelativeTime(a.pubDate)} (${formatKstTime(a.pubDate)})</span>
              <span>· 원문 보기 ↗</span>
            </div>
          </div>
          <div class="news-actions">
            <button type="button" class="row-btn ${isSaved ? 'saved' : ''}" data-bookmark-id="${escapeHtml(a.id)}" title="기사 북마크">
              ${isSaved ? '★' : '☆'}
            </button>
          </div>
        </article>
      `);

      // 5개마다 가독성을 해치지 않는 한 줄 네이티브 텍스트 슬롯 삽입
      if ((idx + 1) % 5 === 0 && idx + 1 < articles.length) {
        const ad = NATIVE_AD_SLOTS[Math.floor(idx / 5) % NATIVE_AD_SLOTS.length];
        rows.push(`
          <div class="native-ad-row" aria-label="네이티브 스폰서 슬롯">
            <div>
              <span class="ad-pill">AD · 네이티브</span>
              <span class="native-ad-text">${escapeHtml(ad.text)}</span>
            </div>
            <a href="${escapeHtml(ad.href)}" class="native-ad-cta">${escapeHtml(ad.cta)}</a>
          </div>
        `);
      }
    });

    listEl.innerHTML = rows.join('');

    listEl.querySelectorAll('[data-read-id]').forEach((el) => {
      el.addEventListener('click', () => markAsRead(el.getAttribute('data-read-id')));
    });

    listEl.querySelectorAll('[data-bookmark-id]').forEach((btn) => {
      btn.addEventListener('click', () => toggleBookmark(btn.getAttribute('data-bookmark-id')));
    });
  }

  function renderBriefings() {
    const tabsEl = document.getElementById('slot-tabs');
    const listEl = document.getElementById('briefing-list');
    if (!tabsEl || !listEl) return;

    tabsEl.querySelectorAll('.slot-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.getAttribute('data-slot') === state.briefingSlot);
    });

    const items = state.data?.briefings?.[state.briefingSlot] || [];
    if (!items.length) {
      listEl.innerHTML = '<div class="empty-state" style="padding:16px;">해당 시간대 브리핑을 준비 중입니다.</div>';
      return;
    }

    listEl.innerHTML = items
      .map(
        (item, idx) => `
        <div class="briefing-item">
          <span class="briefing-num">${idx + 1}</span>
          <div>
            <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer" class="briefing-link" data-read-id="${escapeHtml(item.id)}">
              ${escapeHtml(item.title)}
            </a>
            <span class="briefing-press">${escapeHtml(item.press)} · ${formatKstTime(item.pubDate)}</span>
          </div>
        </div>
      `
      )
      .join('');

    listEl.querySelectorAll('[data-read-id]').forEach((el) => {
      el.addEventListener('click', () => markAsRead(el.getAttribute('data-read-id')));
    });
  }

  function renderMyKeywords() {
    const container = document.getElementById('my-kw-tags');
    if (!container) return;

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      const kw = btn.getAttribute('data-preset');
      btn.style.display = state.myKeywords.includes(kw) ? 'none' : 'inline-block';
    });

    if (!state.myKeywords.length) {
      container.innerHTML = '<span style="font-size:13.5px;color:var(--text-muted);">등록된 관심 키워드가 없습니다.</span>';
      return;
    }

    container.innerHTML = state.myKeywords
      .map(
        (kw) => `
        <span class="my-kw-tag">
          <span>${escapeHtml(kw)}</span>
          <button type="button" data-del-kw="${escapeHtml(kw)}" aria-label="${escapeHtml(kw)} 삭제">✕</button>
        </span>
      `
      )
      .join('');

    container.querySelectorAll('[data-del-kw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kw = btn.getAttribute('data-del-kw');
        state.myKeywords = state.myKeywords.filter((k) => k !== kw);
        saveJson(LS_KEYS.KEYWORDS, state.myKeywords);
        renderMyKeywords();
        renderFeed();
      });
    });
  }

  function addMyKeyword(raw) {
    const kw = String(raw || '').trim();
    if (!kw || state.myKeywords.includes(kw)) return;
    state.myKeywords = [kw, ...state.myKeywords].slice(0, 12);
    saveJson(LS_KEYS.KEYWORDS, state.myKeywords);
    renderMyKeywords();
    renderFeed();
  }

  function toggleBookmark(id) {
    const articles = state.data?.articles || [];
    const target = articles.find((a) => a.id === id);
    const exists = state.bookmarks.some((b) => b.id === id);

    if (exists) {
      state.bookmarks = state.bookmarks.filter((b) => b.id !== id);
    } else if (target) {
      // 저작권 준수: 제목, 언론사, 발행시각, 아웃링크만 저장
      state.bookmarks.unshift({
        id: target.id,
        title: target.title,
        press: target.press,
        pubDate: target.pubDate,
        link: target.link,
        category: target.category,
      });
    }

    saveJson(LS_KEYS.BOOKMARKS, state.bookmarks);
    updateBookmarkBadge();
    renderFeed();
  }

  function updateBookmarkBadge() {
    const el = document.getElementById('bookmark-count');
    if (el) el.textContent = state.bookmarks.length;
  }

  function openModal(title, htmlContent) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = htmlContent;
    document.getElementById('modal-backdrop').classList.add('open');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.remove('open');
  }

  function bindEvents() {
    document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);
    document.getElementById('refresh-btn')?.addEventListener('click', loadNews);
    document.getElementById('clear-kw-filter')?.addEventListener('click', () => {
      state.activeKeyword = '';
      renderTopKeywords();
      renderFeed();
    });

    document.getElementById('cat-tabs')?.querySelectorAll('.cat-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.category = tab.getAttribute('data-cat');
        document.querySelectorAll('.cat-tab').forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        renderFeed();
      });
    });

    const searchInput = document.getElementById('search-input');
    searchInput?.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderFeed();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        searchInput?.focus();
      } else if (e.key === 'Escape') {
        closeModal();
      }
    });

    document.getElementById('toggle-breaking')?.addEventListener('click', (e) => {
      state.onlyBreaking = !state.onlyBreaking;
      e.currentTarget.classList.toggle('on-accent', state.onlyBreaking);
      e.currentTarget.setAttribute('aria-pressed', String(state.onlyBreaking));
      renderFeed();
    });

    document.getElementById('toggle-no-clickbait')?.addEventListener('click', (e) => {
      state.hideClickbait = !state.hideClickbait;
      e.currentTarget.classList.toggle('on', state.hideClickbait);
      e.currentTarget.setAttribute('aria-pressed', String(state.hideClickbait));
      updateCategoryCounts();
      renderFeed();
    });

    document.getElementById('toggle-my-kw')?.addEventListener('click', (e) => {
      state.onlyMyKeywords = !state.onlyMyKeywords;
      e.currentTarget.classList.toggle('on-accent', state.onlyMyKeywords);
      e.currentTarget.setAttribute('aria-pressed', String(state.onlyMyKeywords));
      renderFeed();
    });

    document.getElementById('slot-tabs')?.querySelectorAll('.slot-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.briefingSlot = tab.getAttribute('data-slot');
        renderBriefings();
      });
    });

    document.getElementById('my-kw-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('my-kw-input');
      if (input) {
        addMyKeyword(input.value);
        input.value = '';
      }
    });

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => addMyKeyword(btn.getAttribute('data-preset')));
    });

    document.getElementById('open-bookmarks-btn')?.addEventListener('click', () => {
      if (!state.bookmarks.length) {
        openModal('🔖 저장한 기사 (0)', '<div class="empty-state">아직 북마크한 기사가 없습니다. 기사 우측의 ☆ 버튼을 눌러 저장해보세요.</div>');
        return;
      }
      const html = state.bookmarks
        .map(
          (b) => `
          <div class="briefing-item" style="justify-content:space-between;">
            <div>
              <a href="${escapeHtml(b.link)}" target="_blank" rel="noopener noreferrer" class="briefing-link">${escapeHtml(b.title)}</a>
              <span class="briefing-press">${escapeHtml(b.press)} · ${formatRelativeTime(b.pubDate)}</span>
            </div>
            <button type="button" class="row-btn saved" data-remove-bm="${escapeHtml(b.id)}" title="북마크 삭제">✕</button>
          </div>
        `
        )
        .join('');
      openModal(`🔖 저장한 기사 (${state.bookmarks.length})`, html);
      document.querySelectorAll('[data-remove-bm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          toggleBookmark(btn.getAttribute('data-remove-bm'));
          document.getElementById('open-bookmarks-btn')?.click();
        });
      });
    });

    document.getElementById('open-archive-preview')?.addEventListener('click', () => {
      const kws = (state.data?.topKeywords || []).slice(0, 10);
      const dateKst = state.data?.dateKst || '2026-12-03';
      const html = `
        <p style="font-size:14.5px;color:var(--text-sub);margin-bottom:8px;">
          매일 자정 KST 기준으로 당일 최다 보도 키워드 Top 10과 대표 헤드라인을 정적 SEO 페이지(<code>/news/${escapeHtml(dateKst)}</code>)로 아카이브합니다.
        </p>
        ${kws
          .map(
            (k, i) => `
            <div class="briefing-item">
              <span class="briefing-num">#${i + 1}</span>
              <div><strong>${escapeHtml(k.keyword)}</strong> <span class="press-tag">${k.count}건</span></div>
            </div>
          `
          )
          .join('')}
        <a href="/news/2026-12-03" class="kw-add-btn" style="text-align:center;margin-top:8px;">정적 아카이브 페이지 열기 →</a>
      `;
      openModal(`📅 ${dateKst} 일간 키워드 아카이브`, html);
    });

    document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
  }

  initTheme();
  bindEvents();
  loadNews();
})();
