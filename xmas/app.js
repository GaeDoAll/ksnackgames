(() => {
  const { TYPES, QUESTIONS, resolveTypeKey, computeResult, getCompatibility } = window.XMAS_DATA;

  const appRoot = document.getElementById('appRoot');
  const toastEl = document.getElementById('toast');
  const timerTextEl = document.getElementById('timerText');

  const state = {
    view: 'landing', // 'landing' | 'quiz' | 'loading' | 'result'
    qIndex: 0,
    answers: {},
    resultType: null,
    senderRefKey: null,
    senderName: '',
    nickname: '',
    excuseTone: 'killer', // 'killer' | 'probe' | 'tmi'
    compatData: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function initSnow() {
    const snowLayer = document.getElementById('snowLayer');
    const flakes = ['❄', '•', '❅', '·'];
    for (let i = 0; i < 22; i++) {
      const el = document.createElement('span');
      el.className = 'snowflake';
      el.textContent = flakes[i % flakes.length];
      el.style.left = `${Math.random() * 100}%`;
      el.style.fontSize = `${8 + Math.random() * 10}px`;
      el.style.animationDuration = `${7 + Math.random() * 9}s`;
      el.style.animationDelay = `${Math.random() * 6}s`;
      snowLayer.appendChild(el);
    }
  }

  function updateSeasonTimer() {
    const target = new Date('2026-12-31T23:59:59+09:00').getTime();
    const now = Date.now();
    const diff = Math.max(0, target - now);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, '0');
    const mins = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, '0');
    const secs = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
    timerTextEl.textContent = `2026.12.31 자정 종료 (D-${days} · ${hours}:${mins}:${secs})`;
  }

  function parseUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const refRaw = params.get('ref');
    const nameRaw = params.get('n');
    const resolved = resolveTypeKey(refRaw);
    state.senderRefKey = resolved;
    state.senderName = nameRaw ? nameRaw.trim().slice(0, 12) : '';
  }

  function getSenderDisplayName() {
    return state.senderName || '링크 보낸 사람';
  }

  function buildShareUrl(typeKey, nick) {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('ref', typeKey);
    if (nick && nick.trim()) {
      url.searchParams.set('n', nick.trim().slice(0, 12));
    }
    return url.toString();
  }

  function buildExcuseMessage(typeObj, nick, tone) {
    const link = buildShareUrl(typeObj.key, nick);
    if (tone === 'probe') {
      return `연말에 나랑 잘 맞는 유형 테스트인데 너 뭐 나오는지 궁금함ㅋㅋ 해보고 결과 알려줘 👉 ${link}`;
    }
    if (tone === 'tmi') {
      return `나 연말 생존 유형 '${typeObj.name}' 나왔는데 너랑 연말 궁합 몇 점 나오나 해봐ㅋㅋ 👉 ${link}`;
    }
    return `야 이거 3번 문항 완전 너 아니냐ㅋㅋㅋ 해보고 결과 알려줘 👉 ${link}`;
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch {
      showToast('복사에 실패했어요. 링크를 직접 복사해 주세요!');
    }
    document.body.removeChild(ta);
  }

  function renderLanding() {
    const hasRef = Boolean(state.senderRefKey);
    const senderType = hasRef ? TYPES[state.senderRefKey] : null;
    const senderLabel = escapeHtml(getSenderDisplayName());

    const inviteHtml = hasRef
      ? `
        <div class="invite-banner">
          <span class="invite-badge">💌 실시간 궁합 초대장 도착</span>
          <div class="invite-title">
            <strong>[${senderLabel}]</strong>님(${senderType.emoji} ${senderType.shortName})이 보낸 연말 생존 테스트!
          </div>
          <p class="invite-sub">7문항(45초)만 완료하면 두 분의 <strong>연말 궁합 성적표</strong>가 바로 열립니다 🔥</p>
        </div>
        <div class="blurred-preview">
          <div class="blurred-score">96점</div>
          <div class="blurred-lock-label">🔒 테스트 완료 시 ${senderLabel}님과의 연말 궁합 &amp; 데이트 점괘 공개</div>
        </div>
      `
      : `
        <div class="hero-chip-row">
          <span class="hero-chip">⏱️ 총 소요시간 45초 · 7문항</span>
          <span class="hero-chip warm">🎄 2026 연말 시즌 한정</span>
        </div>
      `;

    const allPills = Object.values(TYPES)
      .map((t) => `<span class="type-pill">${t.emoji} ${t.shortName}</span>`)
      .join('');

    appRoot.innerHTML = `
      <div class="glass-card">
        ${inviteHtml}
        <h1 class="hero-title">
          ${hasRef
            ? `${senderLabel}님과 나는 <span class="highlight">연말에 몇 점짜리 케미</span>일까?`
            : `썸남·썸녀에게 카톡 보낼 명분,<br/><span class="highlight">여기서 챙겨가세요</span> 🎄`}
        </h1>
        <p class="hero-desc">
          ${hasRef
            ? `2030 연말 현실 고증 7문항을 풀면 내 생존 유형과 함께 <strong>${senderLabel}님과의 데이트 확률 점괘</strong>까지 즉시 확인할 수 있어요.`
            : `내가 먼저 테스트를 풀고 전용 미끼 링크를 보내면, 상대방이 끝내는 순간 <strong>둘만의 연말 궁합 성적표</strong>가 자동으로 열립니다.`}
        </p>

        <div class="type-marquee">${allPills}</div>

        <button type="button" class="btn-primary" id="startBtn">
          <span>${hasRef ? '내 유형 풀고 궁합 성적표 열기' : '내 연말 생존 유형 확인하기'}</span>
          <span>👉</span>
        </button>

        <div class="social-proof">
          <span>🔥</span>
          <span>카톡으로 링크를 보내면 둘만의 연말 궁합 성적표가 열려요</span>
        </div>
      </div>
    `;

    document.getElementById('startBtn').addEventListener('click', () => {
      state.view = 'quiz';
      state.qIndex = 0;
      state.answers = {};
      render();
    });
  }

  function renderQuiz() {
    const q = QUESTIONS[state.qIndex];
    const total = QUESTIONS.length;
    const pct = Math.round(((state.qIndex + 1) / total) * 100);
    const remainSec = Math.max(6, (total - state.qIndex) * 6);

    const optionsHtml = q.options
      .map((opt) => {
        const isSel = state.answers[q.id] === opt.id;
        return `
          <button type="button" class="option-btn ${isSel ? 'selected' : ''}" data-opt="${opt.id}">
            <span class="opt-badge">${opt.label}</span>
            <span>${opt.text}</span>
          </button>
        `;
      })
      .join('');

    appRoot.innerHTML = `
      <div class="glass-card">
        <div class="quiz-top">
          <button type="button" class="btn-back" id="backBtn">← ${state.qIndex === 0 ? '처음으로' : '이전 문항'}</button>
          <span class="quiz-eta">${q.num} / ${total} · 약 ${remainSec}초 남음</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>

        <span class="q-tag ${q.isKiller ? 'killer' : ''}">${q.tag}</span>
        <h2 class="q-title">Q${q.num}. ${q.question}</h2>

        <div class="option-list">${optionsHtml}</div>
      </div>
    `;

    document.getElementById('backBtn').addEventListener('click', () => {
      if (state.qIndex === 0) {
        state.view = 'landing';
      } else {
        state.qIndex -= 1;
      }
      render();
    });

    appRoot.querySelectorAll('.option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.answers[q.id] = btn.getAttribute('data-opt');
        if (state.qIndex < total - 1) {
          state.qIndex += 1;
          render();
        } else {
          state.view = 'loading';
          render();
          setTimeout(() => {
            state.resultType = computeResult(state.answers);
            state.compatData = state.senderRefKey
              ? getCompatibility(state.senderRefKey, state.resultType.key, getSenderDisplayName())
              : null;
            state.view = 'result';
            render();
          }, 850);
        }
      });
    });
  }

  function renderLoading() {
    appRoot.innerHTML = `
      <div class="glass-card loading-box">
        <div class="loading-spinner">🎄</div>
        <h2 class="q-title" style="margin-bottom:8px;">2026 연말 생존 유형 분석 중...</h2>
        <p class="hero-desc" style="margin-bottom:0;">
          ${state.senderRefKey
            ? `${escapeHtml(getSenderDisplayName())}님과의 연말 궁합 점수 &amp; 데이트 점괘 계산 중 💘`
            : '당신의 붕어빵·연말 텐션 지수를 정리하고 있어요 ✨'}
        </p>
      </div>
    `;
  }

  function renderResult() {
    const t = state.resultType;
    const partner = TYPES[t.partnerKey];
    const q3Opt = QUESTIONS[2].options.find((o) => o.id === state.answers.q3);
    const peeveNote = q3Opt ? q3Opt.peeveText : null;

    // Compatibility Section (if B arrived via ?ref=...)
    let compatHtml = '';
    if (state.compatData) {
      const c = state.compatData;
      const senderDisplay = escapeHtml(getSenderDisplayName());
      const replyMsg = `야 나 '${t.shortName}' 나왔는데 우리 연말 궁합 ${c.score}점이래ㅋㅋㅋ ${c.specificCourse}`;

      compatHtml = `
        <div class="glass-card compat-card" id="compatCard">
          <div class="compat-top">
            <span class="compat-badge">${c.badge}</span>
            <span style="font-size:12px; color:#cbd5e1; font-weight:700;">실시간 궁합 성적표</span>
          </div>

          <div class="compat-score-row">
            <span class="compat-score-num" id="compatScoreNum">${c.score}</span>
            <span class="compat-score-unit">점</span>
          </div>

          <div class="compat-pair-pills">
            <span>${c.sender.emoji} ${senderDisplay} (${c.sender.shortName})</span>
            <span>×</span>
            <span>${c.receiver.emoji} 당신 (${c.receiver.shortName})</span>
          </div>

          <p style="font-size:14px; font-weight:700; text-align:center; margin-bottom:6px;">${c.headline}</p>
          <p style="font-size:13px; color:#cbd5e1; text-align:center; line-height:1.5;">${c.detail}</p>

          <div class="course-oracle">
            <div class="oracle-label">🔮 AI 연말 데이트 점괘</div>
            <div class="oracle-text">"${c.specificCourse}"</div>
            <div style="font-size:11.5px; color:#94a3b8; margin-top:6px;">추천 코스: ${c.recommendedSpot}</div>
          </div>

          <button type="button" class="btn-kakao" id="replyCopyBtn">
            <span>💬 ${senderDisplay}님에게 보낼 답장 멘트 복사하기</span>
          </button>
          <p style="font-size:11.5px; color:#94a3b8; text-align:center; margin-top:6px;" id="replyPreviewText">
            "${escapeHtml(replyMsg)}"
          </p>
        </div>
      `;
    }

    const ogSenderName = state.nickname.trim() ? escapeHtml(state.nickname.trim()) : '누군가';

    appRoot.innerHTML = `
      <div class="result-stack">
        <!-- 1. Personal Result Card -->
        <div class="glass-card result-header">
          <div class="result-emoji-wrap" style="background: ${t.accentSoft}; border-color: ${t.accent}55;">
            <span>${t.emoji}</span>
          </div>
          <div class="result-code">${t.code} · ${t.badge}</div>
          <h1 class="result-name">${t.name}</h1>
          <p class="result-oneliner">"${t.oneLiner}"</p>
          <div class="result-desc">${t.description}</div>

          ${peeveNote
            ? `<div class="peeve-callout">🚫 <strong>3번 문항 체크:</strong> "${peeveNote}"는 절대 사절하는 타입!</div>`
            : ''}

          <div class="hashtag-row">
            ${t.hashtags.map((h) => `<span class="hashtag">${h}</span>`).join('')}
          </div>

          <div class="partner-box">
            <div class="partner-label">💘 환상의 연말 파트너</div>
            <div class="partner-name">${partner.emoji} ${partner.name}</div>
            <div class="partner-synergy">"${t.partnerSynergy}"</div>
          </div>
        </div>

        <!-- 2. Compatibility Report (B mode) -->
        ${compatHtml}

        <!-- 3. Viral Excuse Engine (A's Step 2) -->
        <div class="glass-card">
          <h2 class="section-title">💌 썸남·썸녀에게 핑계 대고 보내기</h2>
          <p class="section-sub">링크를 보내면 상대방 결과 화면에 나와 실시간 궁합 성적표가 열려요!</p>

          <input
            type="text"
            class="nick-input"
            id="nickInput"
            maxlength="12"
            placeholder="내 이름/닉네임 입력 (선택 · 비우면 '링크 보낸 사람')"
            value="${escapeHtml(state.nickname)}"
          />

          <div class="tone-tabs">
            <button type="button" class="tone-tab ${state.excuseTone === 'killer' ? 'active' : ''}" data-tone="killer">🔥 3번 문항 저격</button>
            <button type="button" class="tone-tab ${state.excuseTone === 'probe' ? 'active' : ''}" data-tone="probe">😏 슬쩍 떠보기</button>
            <button type="button" class="tone-tab ${state.excuseTone === 'tmi' ? 'active' : ''}" data-tone="tmi">🎄 결과 자랑형</button>
          </div>

          <!-- Live KakaoTalk + Dynamic OG Preview -->
          <div class="kakao-preview">
            <div class="kakao-bubble" id="kakaoBubblePreview"></div>
            <div class="og-card-preview">
              <div class="og-thumb">
                <span>[${ogSenderName}]님이 보낸 2026 연말 생존 유형 테스트 도착! 🎄</span>
                <span style="font-size:20px;">${t.emoji}</span>
              </div>
              <div class="og-meta">
                <div class="og-meta-title">ksnackgames.com/xmas · 나도 45초 만에 테스트하기</div>
                <div class="og-meta-desc">완료 즉시 두 분의 연말 궁합 점수 &amp; 데이트 점괘가 공개됩니다.</div>
              </div>
            </div>
          </div>

          <button type="button" class="btn-primary" id="copyExcuseBtn">
            <span>👉 썸남·썸녀에게 핑계 대고 보내기 (멘트+링크 복사)</span>
          </button>

          <div class="action-row">
            <button type="button" class="btn-secondary" id="saveCardBtn">📸 결과 카드 저장</button>
            <button type="button" class="btn-secondary" id="retryBtn">🔄 테스트 다시하기</button>
          </div>
        </div>

        <!-- 4. K-Snack Games Ecosystem 3-Step Next Action -->
        <div class="glass-card">
          <h2 class="section-title">🎮 이 사람과 연말 약속 잡았다면?</h2>
          <p class="section-sub">K-스낵게임즈에서 연말 모임 필수 툴 &amp; 미니게임도 이어서 즐겨보세요</p>

          <div class="eco-list">
            <a class="eco-item" href="https://ksnackgames.com/nbbang" target="_blank" rel="noopener">
              <div>
                <div class="eco-title">💸 어색하게 계산기 두드리지 말고 — 더치페이·정산기</div>
                <div class="eco-sub">1원 단위까지 깔끔하게 1/N 정산 끝내기</div>
              </div>
              <span class="eco-arrow">바로가기 →</span>
            </a>

            <a class="eco-item" href="https://ksnackgames.com/walletdefense" target="_blank" rel="noopener">
              <div>
                <div class="eco-title">🛡️ 연말에 돈 쓸 일 많은데 — 내 지갑을 지켜라!</div>
                <div class="eco-sub">충동구매 유혹을 막아내는 연말 생존 디펜스</div>
              </div>
              <span class="eco-arrow">플레이 →</span>
            </a>

            <a class="eco-item" href="https://ksnackgames.com/mbti" target="_blank" rel="noopener">
              <div>
                <div class="eco-title">🧠 과몰입 성향 테스트 — MBTI 생존 게임</div>
                <div class="eco-sub">우리 둘 성향 차이로 시뮬레이션 돌려보기</div>
              </div>
              <span class="eco-arrow">해보기 →</span>
            </a>
          </div>
        </div>
      </div>
    `;

    // Bind interactive controls
    const bubbleEl = document.getElementById('kakaoBubblePreview');
    const nickInput = document.getElementById('nickInput');
    const ogThumbSpan = appRoot.querySelector('.og-thumb span');

    function syncExcusePreview() {
      bubbleEl.textContent = buildExcuseMessage(t, state.nickname, state.excuseTone);
      const disp = state.nickname.trim() ? state.nickname.trim() : '누군가';
      ogThumbSpan.textContent = `[${disp}]님이 보낸 2026 연말 생존 유형 테스트 도착! 🎄`;
    }
    syncExcusePreview();

    nickInput.addEventListener('input', (e) => {
      state.nickname = e.target.value;
      syncExcusePreview();
    });

    appRoot.querySelectorAll('.tone-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.excuseTone = tab.getAttribute('data-tone');
        appRoot.querySelectorAll('.tone-tab').forEach((el) => el.classList.remove('active'));
        tab.classList.add('active');
        syncExcusePreview();
      });
    });

    document.getElementById('copyExcuseBtn').addEventListener('click', async () => {
      const msg = buildExcuseMessage(t, state.nickname, state.excuseTone);
      if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
        try {
          await navigator.share({
            title: '2026 연말 생존 유형 테스트 🎄',
            text: msg
          });
          return;
        } catch {
          // fallback to clipboard
        }
      }
      copyText(msg, '✅ 카톡 핑계 멘트 + 전용 링크가 복사되었어요!');
    });

    const replyCopyBtn = document.getElementById('replyCopyBtn');
    if (replyCopyBtn && state.compatData) {
      replyCopyBtn.addEventListener('click', () => {
        const c = state.compatData;
        const replyMsg = `야 나 '${t.shortName}' 나왔는데 우리 연말 궁합 ${c.score}점이래ㅋㅋㅋ ${c.specificCourse}`;
        copyText(replyMsg, '💬 답장 멘트가 복사되었어요! 바로 카톡에 붙여넣으세요');
      });
    }

    document.getElementById('saveCardBtn').addEventListener('click', () => {
      downloadResultCardPng(t, state.compatData);
    });

    document.getElementById('retryBtn').addEventListener('click', () => {
      state.view = 'landing';
      state.qIndex = 0;
      state.answers = {};
      state.resultType = null;
      state.compatData = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function downloadResultCardPng(t, compat) {
    const canvas = document.getElementById('shareCanvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0b131e');
    grad.addColorStop(0.55, '#17253a');
    grad.addColorStop(1, '#2d1222');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, w - 88, h - 88);

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 32px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ksnackgames.com/xmas · 2026 연말 생존 유형', w / 2, 130);

    ctx.font = '140px sans-serif';
    ctx.fillText(t.emoji, w / 2, 330);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px Pretendard, sans-serif';
    ctx.fillText(t.name, w / 2, 440);

    ctx.fillStyle = '#fda4af';
    ctx.font = '700 32px Pretendard, sans-serif';
    ctx.fillText(`"${t.oneLiner}"`, w / 2, 520);

    if (compat) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(100, 620, w - 200, 320);
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 34px Pretendard, sans-serif';
      ctx.fillText(`${getSenderDisplayName()}님과의 연말 궁합`, w / 2, 695);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 96px Pretendard, sans-serif';
      ctx.fillText(`${compat.score}점`, w / 2, 815);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 28px Pretendard, sans-serif';
      ctx.fillText(compat.specificCourse.slice(0, 34), w / 2, 895);
    } else {
      const partner = TYPES[t.partnerKey];
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fillRect(100, 620, w - 200, 260);
      ctx.fillStyle = '#6ee7b7';
      ctx.font = '800 30px Pretendard, sans-serif';
      ctx.fillText('💘 환상의 연말 파트너', w / 2, 695);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 44px Pretendard, sans-serif';
      ctx.fillText(`${partner.emoji} ${partner.name}`, w / 2, 775);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 28px Pretendard, sans-serif';
    ctx.fillText('나도 45초 만에 테스트하고 궁합 보기 → ksnackgames.com/xmas', w / 2, h - 105);

    const link = document.createElement('a');
    link.download = `xmas-result-${t.key}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('📸 결과 카드 이미지가 저장되었어요!');
  }

  function render() {
    if (state.view === 'landing') renderLanding();
    else if (state.view === 'quiz') renderQuiz();
    else if (state.view === 'loading') renderLoading();
    else if (state.view === 'result') renderResult();
  }

  initSnow();
  updateSeasonTimer();
  setInterval(updateSeasonTimer, 1000);
  parseUrlParams();
  render();
})();
