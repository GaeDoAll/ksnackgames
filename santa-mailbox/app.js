/**
 * 산타의 비밀 우체통 : 내 연말 이미지 & 히든 답장
 * - 생성자 모드 (발신자) & 수신자 모드 (썸녀/지인) 통합 컨트롤러
 */
(function () {
  const KEYWORDS = [
    '#은근다정함',
    '#같이있으면편함',
    '#연락잘됨',
    '#유머감각있음',
    '#센스쟁이',
    '#듬직함',
    '#의외로귀여움',
    '#밥잘사줄것같음',
    '#연애하면잘해줄상',
  ];

  const COURSES = [
    {
      id: 'cafe',
      emoji: '☕',
      title: '맛집 탐방 & 카페 투어',
      sub: '달달한 디저트 먹으면서 폭풍 수다',
      fortuneKeywords: '#달콤한우연 #설레는티타임',
      fortuneDesc: '따뜻한 공간에서 나누는 소소한 대화가 2027년의 기분 좋은 시작을 열어줍니다.',
      fortuneIcon: '🥐',
    },
    {
      id: 'movie',
      emoji: '🎬',
      title: '따뜻한 실내에서 영화·전시회',
      sub: '감성 충전하고 여운 남기기',
      fortuneKeywords: '#감성공명 #예상밖의케미',
      fortuneDesc: '같은 장면을 보고 동시에 웃게 되는 특별한 인연이 아주 가까이 와 있습니다.',
      fortuneIcon: '🎟️',
    },
    {
      id: 'tree',
      emoji: '🎄',
      title: '크리스마스 트리 야경 산책',
      sub: '반짝이는 조명 아래서 나란히 걷기',
      fortuneKeywords: '#뜻밖의설렘 #연말의기적',
      fortuneDesc: '차가운 겨울 공기 속에서 마음만은 유독 따뜻해지는 설레는 만남이 찾아옵니다.',
      fortuneIcon: '🔮',
    },
    {
      id: 'drink',
      emoji: '🍷',
      title: '가볍게 술 한잔하며 수다',
      sub: '진솔한 속마음까지 털어놓는 밤',
      fortuneKeywords: '#진심통하는밤 #기분좋은고백',
      fortuneDesc: '평소엔 꺼내지 못했던 솔직한 한마디가 두 사람 사이를 한 뼘 더 가깝게 만듭니다.',
      fortuneIcon: '🥂',
    },
  ];

  const LEVEL_MESSAGES = {
    '1': '올 한 해 고생 많았어! 연말 지나기 전에 맛있는 거 한 끼 먹자 :)',
    '2': '네가 이거 눌러줄 줄 알았어. 크리스마스 시즌에 시간 되면 잠깐 볼래?',
    '3': '사실 지인들 다 돌리는 거 아니고, 너한테 제일 먼저 보내고 싶었어.',
  };

  const INBOX_STORAGE_KEY = 'santa_mailbox_inbox_v1';

  // DOM References
  const creatorView = document.getElementById('creator-view');
  const receiverView = document.getElementById('receiver-view');
  const switchToCreatorBtn = document.getElementById('switch-to-creator-btn');
  const brandHomeLink = document.getElementById('brand-home-link');

  // Creator DOM
  const senderNameInput = document.getElementById('sender-name');
  const receiverNameInput = document.getElementById('receiver-name');
  const hiddenMessageInput = document.getElementById('hidden-message');
  const charCountEl = document.getElementById('char-count');
  const generateLinkBtn = document.getElementById('generate-link-btn');
  const previewDisguiseBtn = document.getElementById('preview-disguise-btn');
  const inboxCountBadge = document.getElementById('inbox-count-badge');
  const inboxSummaryBox = document.getElementById('inbox-summary-box');
  const generateReceiptBtn = document.getElementById('generate-receipt-btn');

  // Share Modal DOM
  const shareModal = document.getElementById('share-modal');
  const closeShareModal = document.getElementById('close-share-modal');
  const generatedUrlInput = document.getElementById('generated-url-input');
  const copyUrlOnlyBtn = document.getElementById('copy-url-only-btn');
  const excuseListEl = document.getElementById('excuse-list');
  const testAsReceiverBtn = document.getElementById('test-as-receiver-btn');

  // Image Modal DOM
  const imageModal = document.getElementById('image-modal');
  const closeImageModal = document.getElementById('close-image-modal');
  const renderedCardImg = document.getElementById('rendered-card-img');
  const includePsCheckbox = document.getElementById('include-ps-in-img');
  const imgPsToggleRow = document.getElementById('img-ps-toggle-row');
  const directDownloadBtn = document.getElementById('direct-download-btn');

  // Receiver DOM
  const surveyStage = document.getElementById('survey-stage');
  const giftAnimationStage = document.getElementById('gift-animation-stage');
  const resultStage = document.getElementById('result-stage');
  const receiverDisguiseBadge = document.getElementById('receiver-disguise-badge');
  const receiverHeadline = document.getElementById('receiver-headline');
  const surveyProgressFill = document.getElementById('survey-progress-fill');
  const surveyProgressText = document.getElementById('survey-progress-text');

  const qStep1 = document.getElementById('q-step-1');
  const qStep2 = document.getElementById('q-step-2');
  const qStep3 = document.getElementById('q-step-3');
  const keywordGrid = document.getElementById('keyword-grid');
  const kwSelectedCount = document.getElementById('kw-selected-count');
  const q1NextBtn = document.getElementById('q1-next-btn');
  const courseList = document.getElementById('course-list');
  const q2PrevBtn = document.getElementById('q2-prev-btn');
  const q2NextBtn = document.getElementById('q2-next-btn');
  const receiverNoteInput = document.getElementById('receiver-note');
  const noteCharCount = document.getElementById('note-char-count');
  const q3PrevBtn = document.getElementById('q3-prev-btn');
  const completeSurveyBtn = document.getElementById('complete-survey-btn');
  const skipNoteBtn = document.getElementById('skip-note-btn');

  // Result DOM
  const fortuneIconEl = document.getElementById('fortune-icon');
  const fortuneKeywordsEl = document.getElementById('fortune-keywords');
  const fortuneDescEl = document.getElementById('fortune-desc');
  const fortuneMetaChipsEl = document.getElementById('fortune-meta-chips');
  const secretPsCard = document.getElementById('secret-ps-card');
  const psToLabel = document.getElementById('ps-to-label');
  const psSenderLabel = document.getElementById('ps-sender-label');
  const psMessageText = document.getElementById('ps-message-text');
  const captureCardBtn = document.getElementById('capture-card-btn');
  const copyReplySummaryBtn = document.getElementById('copy-reply-summary-btn');
  const viralCreateBtn = document.getElementById('viral-create-btn');

  // State
  let currentTheme = 'A';
  let latestGeneratedUrl = '';
  let activePayload = null;
  let selectedKeywords = [];
  let selectedCourse = null;
  let lastImageMode = 'fortune'; // 'fortune' | 'receipt'

  /* =========================================================
     유틸리티 (토스트 & 클립보드)
     ========================================================= */
  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg || '복사되었습니다!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(successMsg || '복사되었습니다!');
    }
  }

  function getDisguiseCopy(theme, senderName) {
    const name = senderName || '산타';
    if (theme === 'B') {
      return {
        badge: '🥠 크리스마스 포춘쿠키',
        headline: `${name}이가 보낸 크리스마스 포춘쿠키 🥠 내 이미지 골라주면 2027 대박 부적 드림!`,
      };
    }
    if (theme === 'C') {
      return {
        badge: '🧾 2026 연말 영수증 챌린지',
        headline: `2026 ${name} 연말 이미지 영수증 🧾 10초 만에 찍어주고 내년 운세 받아가!`,
      };
    }
    return {
      badge: '🎄 2026 연말 결산 롤링페이퍼',
      headline: `2026 연말 결산! 지인들이 뽑아주는 ${name}이의 첫인상 & 현인상`,
    };
  }

  /* =========================================================
     눈 내리는 배경 애니메이션
     ========================================================= */
  function initSnow() {
    const canvas = document.getElementById('snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const flakes = Array.from({ length: 36 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.5 + 1.2,
      speedY: Math.random() * 0.8 + 0.35,
      speedX: (Math.random() - 0.5) * 0.4,
      alpha: Math.random() * 0.45 + 0.25,
    }));

    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });

    function tick() {
      ctx.clearRect(0, 0, w, h);
      flakes.forEach((f) => {
        f.y += f.speedY;
        f.x += f.speedX;
        if (f.y > h) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w) f.x = 0;
        if (f.x < 0) f.x = w;

        ctx.fillStyle = `rgba(212, 163, 89, ${f.alpha * 0.45})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* =========================================================
     로컬 수신함 (프로토타입 데모 & 영수증 카드 데이터)
     ========================================================= */
  function loadInboxRecords() {
    try {
      const raw = localStorage.getItem(INBOX_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveInboxRecord(record) {
    try {
      const list = loadInboxRecords();
      list.unshift(record);
      localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
    } catch {
      // ignore storage errors
    }
  }

  function getAggregatedInboxData() {
    const records = loadInboxRecords();
    const keywordCounts = {};
    const notes = [];

    if (records.length === 0) {
      // 첫 방문자도 영수증 기능을 체험할 수 있도록 샘플 데이터 제공
      return {
        isSample: true,
        count: 0,
        keywordCounts: {
          '#은근다정함': 5,
          '#센스쟁이': 4,
          '#같이있으면편함': 4,
          '#유머감각있음': 3,
          '#연애하면잘해줄상': 3,
          '#듬직함': 2,
        },
        notes: [
          { course: '크리스마스 트리 야경 산책', note: '올해도 고생 많았어! 연말에 꼭 시간 맞춰서 보자 🎄' },
          { course: '맛집 탐방 & 카페 투어', note: '은근히 챙겨주는 거 다 알고 있음ㅋㅋ 내년에도 잘 부탁해!' },
        ],
      };
    }

    records.forEach((r) => {
      (r.keywords || []).forEach((kw) => {
        keywordCounts[kw] = (keywordCounts[kw] || 0) + 1;
      });
      if (r.note) {
        notes.push({ course: r.course || '연말 코스', note: r.note });
      }
    });

    return { isSample: false, count: records.length, keywordCounts, notes };
  }

  function renderInboxUI() {
    const data = getAggregatedInboxData();
    inboxCountBadge.textContent = data.count;

    const cloudHtml = Object.entries(data.keywordCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([kw, cnt]) => `<span class="cloud-pill">${kw}<span>${cnt}</span></span>`)
      .join('');

    const notesHtml = data.notes
      .slice(0, 4)
      .map(
        (n) => `
      <div class="inbox-note-item">
        <div class="inbox-note-meta">🎄 추천 코스: ${n.course}</div>
        <div>"${n.note}"</div>
      </div>`
      )
      .join('');

    inboxSummaryBox.innerHTML = `
      ${data.isSample ? '<div class="field-hint">아직 이 기기에서 받은 응답이 없어 <strong>예시 영수증</strong>을 보여드려요. 링크를 만들어 직접 테스트하면 실제 응답이 쌓입니다!</div>' : ''}
      <div class="inbox-cloud">${cloudHtml}</div>
      ${notesHtml}
    `;
  }

  /* =========================================================
     생성자 모드 초기화
     ========================================================= */
  function updateThemePreviews() {
    const name = senderNameInput.value.trim() || '산타';
    document.getElementById('preview-theme-A').innerHTML =
      `"2026 연말 결산! 지인들이 뽑아주는 <b>${escapeHtml(name)}</b>의 첫인상 &amp; 현인상"`;
    document.getElementById('preview-theme-B').innerHTML =
      `"<b>${escapeHtml(name)}</b>님이 보낸 크리스마스 포춘쿠키 🥠 내 이미지 골라주면 2027 대박 부적 드림!"`;
    document.getElementById('preview-theme-C').innerHTML =
      `"2026 <b>${escapeHtml(name)}</b> 연말 이미지 영수증 🧾 10초 만에 찍어주고 내년 운세 받아가!"`;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildShareUrl() {
    const sender = senderNameInput.value.trim() || '산타';
    const receiver = receiverNameInput.value.trim();
    const message = hiddenMessageInput.value.trim() || LEVEL_MESSAGES['2'];

    const payload = {
      s: sender,
      t: currentTheme,
      m: message,
    };
    if (receiver) payload.r = receiver;

    const encoded = window.SantaCrypto.encodePayload(payload);
    const base = `${window.location.origin}/santa-mailbox`;
    return `${base}?p=${encodeURIComponent(encoded)}`;
  }

  function initCreatorMode() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById('tab-create').classList.toggle('hidden', tab !== 'create');
        document.getElementById('tab-inbox').classList.toggle('hidden', tab !== 'inbox');
        if (tab === 'inbox') renderInboxUI();
      });
    });

    senderNameInput.addEventListener('input', updateThemePreviews);

    // Theme Selection
    document.querySelectorAll('.option-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.option-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        currentTheme = card.dataset.theme;
      });
    });

    // Level Pills
    document.querySelectorAll('.level-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.level-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        const lvl = pill.dataset.level;
        if (lvl !== 'custom' && LEVEL_MESSAGES[lvl]) {
          hiddenMessageInput.value = LEVEL_MESSAGES[lvl];
          charCountEl.textContent = hiddenMessageInput.value.length;
        } else {
          hiddenMessageInput.focus();
        }
      });
    });

    // Char Counter
    hiddenMessageInput.addEventListener('input', () => {
      charCountEl.textContent = hiddenMessageInput.value.length;
      document.querySelectorAll('.level-pill').forEach((p) => p.classList.remove('active'));
      document.querySelector('.level-pill[data-level="custom"]').classList.add('active');
    });

    // Preset Chips
    document.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        hiddenMessageInput.value = chip.dataset.text.slice(0, 40);
        charCountEl.textContent = hiddenMessageInput.value.length;
        document.querySelectorAll('.level-pill').forEach((p) => p.classList.remove('active'));
        document.querySelector('.level-pill[data-level="custom"]').classList.add('active');
      });
    });

    // Preview Disguise
    previewDisguiseBtn.addEventListener('click', () => {
      const url = buildShareUrl();
      window.history.pushState({}, '', url);
      enterReceiverModeFromUrl();
    });

    // Generate Link
    generateLinkBtn.addEventListener('click', () => {
      if (!senderNameInput.value.trim()) {
        senderNameInput.value = '산타';
        updateThemePreviews();
      }
      if (!hiddenMessageInput.value.trim()) {
        showToast('비밀 추신 메시지를 입력해 주세요!');
        hiddenMessageInput.focus();
        return;
      }

      latestGeneratedUrl = buildShareUrl();
      generatedUrlInput.value = latestGeneratedUrl;
      renderExcuseTemplates(latestGeneratedUrl);
      shareModal.classList.remove('hidden');
    });

    copyUrlOnlyBtn.addEventListener('click', () => {
      copyText(latestGeneratedUrl, '비밀 우체통 링크가 복사되었어요!');
    });

    closeShareModal.addEventListener('click', () => {
      shareModal.classList.add('hidden');
    });

    testAsReceiverBtn.addEventListener('click', () => {
      shareModal.classList.add('hidden');
      window.history.pushState({}, '', latestGeneratedUrl);
      enterReceiverModeFromUrl();
    });

    // Receipt Generator
    generateReceiptBtn.addEventListener('click', () => {
      const data = getAggregatedInboxData();
      const sender = senderNameInput.value.trim() || '산타';
      const dataUrl = window.SantaCardRenderer.renderReceiptCardDataUrl({
        senderName: sender,
        keywordCounts: data.keywordCounts,
        notes: data.notes,
      });
      lastImageMode = 'receipt';
      imgPsToggleRow.classList.add('hidden');
      renderedCardImg.src = dataUrl;
      imageModal.classList.remove('hidden');
    });

    renderInboxUI();
  }

  function renderExcuseTemplates(url) {
    const excuses = [
      {
        tag: '자연스러움 Lv.MAX (인싸 롤링페이퍼 핑계)',
        text: `요즘 다들 연말 결산으로 이거 하길래 나도 만들어봄ㅋㅋ 너가 보는 내 이미지 한 번만 찍어줘!\n${url}`,
      },
      {
        tag: '운세 맞교환 핑계 (부담 Zero)',
        text: `심심해서 만들었는데 10초 컷임ㅋㅋ 해보면 내년 연애운 부적도 준다니까 한 번만 해줘!\n${url}`,
      },
      {
        tag: '1:1 은근슬쩍 핑계 (밤/주말 추천)',
        text: `지인들이 뽑아주는 연말 이미지 테스트인데 너한테는 내가 어떤 느낌인지 궁금해서 보내봐ㅎㅎ\n${url}`,
      },
    ];

    excuseListEl.innerHTML = excuses
      .map(
        (ex, idx) => `
      <button type="button" class="excuse-btn" data-idx="${idx}">
        <div>${escapeHtml(ex.text.split('\n')[0])}</div>
        <span class="excuse-btn-tag">📋 ${ex.tag} · 클릭해서 링크와 함께 복사</span>
      </button>
    `
      )
      .join('');

    excuseListEl.querySelectorAll('.excuse-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        copyText(excuses[idx].text, '카톡 멘트 + 링크가 함께 복사되었어요! 바로 붙여넣기 하세요 💬');
      });
    });
  }

  /* =========================================================
     수신자 모드 초기화 & 설문 플로우
     ========================================================= */
  function renderKeywordChips() {
    keywordGrid.innerHTML = KEYWORDS.map(
      (kw) => `<button type="button" class="kw-chip" data-kw="${kw}">${kw}</button>`
    ).join('');

    keywordGrid.querySelectorAll('.kw-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const kw = chip.dataset.kw;
        if (selectedKeywords.includes(kw)) {
          selectedKeywords = selectedKeywords.filter((k) => k !== kw);
          chip.classList.remove('selected');
        } else {
          if (selectedKeywords.length >= 3) {
            showToast('키워드는 최대 3개까지 고를 수 있어요!');
            return;
          }
          selectedKeywords.push(kw);
          chip.classList.add('selected');
        }
        kwSelectedCount.textContent = selectedKeywords.length;
        q1NextBtn.disabled = selectedKeywords.length !== 3;
      });
    });
  }

  function renderCourses() {
    courseList.innerHTML = COURSES.map(
      (c) => `
      <button type="button" class="course-item" data-id="${c.id}">
        <span class="course-emoji">${c.emoji}</span>
        <div>
          <div class="course-title">${c.title}</div>
          <div class="course-sub">${c.sub}</div>
        </div>
      </button>
    `
    ).join('');

    courseList.querySelectorAll('.course-item').forEach((item) => {
      item.addEventListener('click', () => {
        courseList.querySelectorAll('.course-item').forEach((i) => i.classList.remove('selected'));
        item.classList.add('selected');
        selectedCourse = COURSES.find((c) => c.id === item.dataset.id);
        q2NextBtn.disabled = false;
      });
    });
  }

  function setSurveyStep(step) {
    qStep1.classList.toggle('hidden', step !== 1);
    qStep2.classList.toggle('hidden', step !== 2);
    qStep3.classList.toggle('hidden', step !== 3);
    surveyProgressFill.style.width = `${step * 33.33}%`;
    surveyProgressText.textContent = `${step} / 3`;
  }

  function finishSurveyAndReveal(skipNote) {
    const note = skipNote ? '' : receiverNoteInput.value.trim();

    // 로컬 데모 수신함에도 저장
    saveInboxRecord({
      sender: activePayload.s,
      keywords: [...selectedKeywords],
      course: selectedCourse ? selectedCourse.title : '',
      note,
      createdAt: new Date().toISOString(),
    });
    renderInboxUI();

    // 1.5초 선물 오픈 애니메이션 시작
    surveyStage.classList.add('hidden');
    giftAnimationStage.classList.remove('hidden');

    setTimeout(() => {
      giftAnimationStage.classList.add('hidden');
      populateResultStage();
      resultStage.classList.remove('hidden');

      // 0.45초 후 산타의 비밀 추신(P.S.) 봉인 해제 스르륵 연출
      setTimeout(() => {
        secretPsCard.classList.add('revealed');
      }, 450);
    }, 1500);
  }

  function populateResultStage() {
    const course = selectedCourse || COURSES[2];
    fortuneIconEl.textContent = course.fortuneIcon;
    fortuneKeywordsEl.textContent = course.fortuneKeywords;
    fortuneDescEl.textContent = course.fortuneDesc;

    fortuneMetaChipsEl.innerHTML = [
      `<span class="fortune-meta-chip">${course.emoji} ${course.title}</span>`,
      ...selectedKeywords.map((kw) => `<span class="fortune-meta-chip">${kw}</span>`),
    ].join('');

    psSenderLabel.textContent = `From. ${activePayload.s}님의 비밀 추신`;
    psMessageText.textContent = `"${activePayload.m}"`;
    if (activePayload.r) {
      psToLabel.textContent = `To. ${activePayload.r}님에게`;
      psToLabel.classList.remove('hidden');
    } else {
      psToLabel.classList.add('hidden');
    }
  }

  function renderResultImageToModal() {
    const course = selectedCourse || COURSES[2];
    const dataUrl = window.SantaCardRenderer.renderFortuneCardDataUrl({
      fortuneIcon: course.fortuneIcon,
      fortuneKeywords: course.fortuneKeywords,
      fortuneDesc: course.fortuneDesc,
      selectedCourseLabel: course.title,
      senderName: activePayload.s,
      receiverName: activePayload.r || '',
      hiddenMessage: activePayload.m,
      includePs: includePsCheckbox.checked,
    });
    renderedCardImg.src = dataUrl;
  }

  function initReceiverListeners() {
    q1NextBtn.addEventListener('click', () => setSurveyStep(2));
    q2PrevBtn.addEventListener('click', () => setSurveyStep(1));
    q2NextBtn.addEventListener('click', () => setSurveyStep(3));
    q3PrevBtn.addEventListener('click', () => setSurveyStep(2));

    receiverNoteInput.addEventListener('input', () => {
      noteCharCount.textContent = receiverNoteInput.value.length;
    });

    completeSurveyBtn.addEventListener('click', () => finishSurveyAndReveal(false));
    skipNoteBtn.addEventListener('click', () => finishSurveyAndReveal(true));

    captureCardBtn.addEventListener('click', () => {
      lastImageMode = 'fortune';
      imgPsToggleRow.classList.remove('hidden');
      renderResultImageToModal();
      imageModal.classList.remove('hidden');
    });

    includePsCheckbox.addEventListener('change', () => {
      if (lastImageMode === 'fortune') {
        renderResultImageToModal();
      }
    });

    copyReplySummaryBtn.addEventListener('click', () => {
      const course = selectedCourse ? selectedCourse.title : '연말 코스';
      const note = receiverNoteInput.value.trim();
      const lines = [
        `[${activePayload.s}의 연말 이미지 참여 완료 📮]`,
        `• 내가 뽑은 키워드: ${selectedKeywords.join(' ')}`,
        `• 같이 해보고 싶은 코스: ${course}`,
      ];
      if (note) lines.push(`• 한마디: "${note}"`);
      lines.push(`\n근데 마지막에 비밀 추신 뭐야ㅋㅋㅋ 👀`);
      copyText(lines.join('\n'), '답변 요약이 복사되었어요! 카톡에 붙여넣어 답장해 보세요 💬');
    });

    viralCreateBtn.addEventListener('click', goToCreatorMode);
    switchToCreatorBtn.addEventListener('click', goToCreatorMode);
  }

  function enterReceiverModeFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const pToken = params.get('p');
    const toParam = params.get('to');

    if (!pToken) {
      goToCreatorMode(false);
      return;
    }

    const decoded = window.SantaCrypto.decodePayload(pToken);
    if (!decoded || !decoded.m) {
      showToast('유효하지 않은 우체통 링크예요. 새 우체통을 만들어 보세요!');
      goToCreatorMode(true);
      return;
    }

    activePayload = {
      s: decoded.s || toParam || '산타',
      t: decoded.t || 'A',
      m: decoded.m,
      r: decoded.r || '',
    };

    // Reset survey state
    selectedKeywords = [];
    selectedCourse = null;
    receiverNoteInput.value = '';
    noteCharCount.textContent = '0';
    kwSelectedCount.textContent = '0';
    q1NextBtn.disabled = true;
    q2NextBtn.disabled = true;
    secretPsCard.classList.remove('revealed');
    surveyStage.classList.remove('hidden');
    giftAnimationStage.classList.add('hidden');
    resultStage.classList.add('hidden');
    setSurveyStep(1);
    renderKeywordChips();
    renderCourses();

    const disguise = getDisguiseCopy(activePayload.t, activePayload.s);
    receiverDisguiseBadge.textContent = disguise.badge;
    receiverHeadline.textContent = disguise.headline;
    document.querySelectorAll('.target-name-inline').forEach((el) => {
      el.textContent = activePayload.s;
    });

    creatorView.classList.add('hidden');
    receiverView.classList.remove('hidden');
    switchToCreatorBtn.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goToCreatorMode(pushState = true) {
    if (pushState) {
      window.history.pushState({}, '', '/santa-mailbox');
    }
    receiverView.classList.add('hidden');
    creatorView.classList.remove('hidden');
    switchToCreatorBtn.classList.add('hidden');
    renderInboxUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* =========================================================
     공통 모달 & 부트스트랩
     ========================================================= */
  function initModalsAndLinks() {
    closeImageModal.addEventListener('click', () => {
      imageModal.classList.add('hidden');
    });

    directDownloadBtn.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = renderedCardImg.src;
      a.download = lastImageMode === 'receipt' ? '2026-santa-receipt.png' : '2027-santa-fortune.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('이미지 다운로드를 시작했어요! (안 될 경우 위 이미지를 꾹 눌러 저장하세요)');
    });

    [shareModal, imageModal].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    brandHomeLink.addEventListener('click', (e) => {
      e.preventDefault();
      goToCreatorMode(true);
    });

    document.getElementById('cross-receipt-link').addEventListener('click', (e) => {
      e.preventDefault();
      goToCreatorMode(true);
      document.querySelector('.tab-btn[data-tab="inbox"]').click();
    });

    document.getElementById('cross-survival-link').addEventListener('click', (e) => {
      e.preventDefault();
      showToast('《과몰입 성향 생존기》는 ksnackgames.com 정식 포털에서 연결됩니다!');
    });

    window.addEventListener('popstate', () => {
      enterReceiverModeFromUrl();
    });
  }

  // Boot
  initSnow();
  initCreatorMode();
  initReceiverListeners();
  initModalsAndLinks();
  enterReceiverModeFromUrl();
})();
