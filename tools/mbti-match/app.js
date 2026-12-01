(function () {
  "use strict";

  const {
    MBTI_ORDER,
    MBTI_MEMES,
    SIM_QUESTIONS,
    SOME_QUESTIONS,
    generateCompatibilityReport,
    calculateSomeResult
  } = window.KSnackMbtiData;

  const MODE_LABELS = {
    love: "💕 썸·연애 모드",
    work: "🏢 직장 동료·상사 모드",
    friend: "🍻 찐친·여행 메이트 모드"
  };

  const MODE_HINTS = {
    love: "\"이 사람 나 좋아하나? 사귀면 안 싸울까?\"",
    work: "\"일할 때 환상의 콤비 vs 환장의 대환장 파티\"",
    friend: "\"같이 해외여행 가면 공항에서 손절할 확률\""
  };

  const POPULAR_PAIRS = [
    ["ENFP", "INTP"], ["INFJ", "ENTP"], ["ENFP", "INTJ"], ["INFP", "ENFJ"],
    ["ISFP", "ESFJ"], ["ISTP", "ESFJ"], ["ENTJ", "INTP"], ["ENFP", "ISTJ"],
    ["INFP", "ESTJ"], ["ENTP", "INTJ"], ["ISFJ", "ESFP"], ["INFJ", "ENFP"]
  ];

  const state = {
    activeTab: "match",
    p1: "ENFP",
    p2: "INTP",
    editingSlot: "p1",
    mode: "love",
    nick1: "",
    nick2: "",
    simStep: 0,
    simDelta: 0,
    simTags: [],
    lastMatchReport: null,
    // Some detector
    someStep: 0,
    someAnswers: [0, 0, 0, 0],
    someTargetMbti: "",
    lastSomeResult: null,
    soundOn: true
  };

  const SoundFX = {
    ctx: null,
    play(type) {
      if (!state.soundOn) return;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (!this.ctx) return;
        if (this.ctx.state === "suspended") this.ctx.resume();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        if (type === "tap") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
          osc.start(now);
          osc.stop(now + 0.07);
        } else if (type === "stamp") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(90, now + 0.16);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (type === "win") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.setValueAtTime(659, now + 0.08);
          osc.frequency.setValueAtTime(784, now + 0.16);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now);
          osc.stop(now + 0.3);
        }
      } catch (_) {}
    }
  };

  function launchConfetti(emojis) {
    if (!el.confettiLayer) return;
    const list = emojis || ["💘", "✨", "🔥", "🎉"];
    el.confettiLayer.innerHTML = "";
    for (let i = 0; i < 18; i += 1) {
      const span = document.createElement("span");
      span.className = "confetti-piece";
      span.textContent = list[i % list.length];
      span.style.left = `${5 + Math.random() * 90}%`;
      span.style.animationDelay = `${Math.random() * 0.4}s`;
      el.confettiLayer.appendChild(span);
    }
    setTimeout(() => {
      if (el.confettiLayer) el.confettiLayer.innerHTML = "";
    }, 2400);
  }

  const el = {
    heroTitle: document.getElementById("heroTitle"),
    heroSub: document.getElementById("heroSub"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    confettiLayer: document.getElementById("confettiLayer"),
    resetBtn: document.getElementById("resetBtn"),
    tabBtns: document.querySelectorAll(".tab-btn"),
    tabMatch: document.getElementById("tab-match"),
    tabSome: document.getElementById("tab-some"),

    // Match setup
    matchSetupStage: document.getElementById("matchSetupStage"),
    matchSimStage: document.getElementById("matchSimStage"),
    matchLoadingStage: document.getElementById("matchLoadingStage"),
    matchResultStage: document.getElementById("matchResultStage"),
    focusP1Btn: document.getElementById("focusP1Btn"),
    focusP2Btn: document.getElementById("focusP2Btn"),
    p1Emoji: document.getElementById("p1Emoji"),
    p1Code: document.getElementById("p1Code"),
    p1Alias: document.getElementById("p1Alias"),
    p2Emoji: document.getElementById("p2Emoji"),
    p2Code: document.getElementById("p2Code"),
    p2Alias: document.getElementById("p2Alias"),
    pickerLabel: document.getElementById("pickerLabel"),
    mbtiPickerGrid: document.getElementById("mbtiPickerGrid"),
    toggleNickBtn: document.getElementById("toggleNickBtn"),
    nickRow: document.getElementById("nickRow"),
    nick1Input: document.getElementById("nick1Input"),
    nick2Input: document.getElementById("nick2Input"),
    swapBtn: document.getElementById("swapBtn"),
    randomPairBtn: document.getElementById("randomPairBtn"),
    relModeList: document.getElementById("relModeList"),
    modeHintText: document.getElementById("modeHintText"),
    startSimBtn: document.getElementById("startSimBtn"),
    quickJudgeBtn: document.getElementById("quickJudgeBtn"),

    // Sim
    simModeBadge: document.getElementById("simModeBadge"),
    simStepText: document.getElementById("simStepText"),
    simProgressFill: document.getElementById("simProgressFill"),
    simQuestionText: document.getElementById("simQuestionText"),
    simOptionsList: document.getElementById("simOptionsList"),
    simBackBtn: document.getElementById("simBackBtn"),

    // Loading
    matchLoadingText: document.getElementById("matchLoadingText"),
    matchLoadingBar: document.getElementById("matchLoadingBar"),

    // Match Result
    receiptSerial: document.getElementById("receiptSerial"),
    resP1Badge: document.getElementById("resP1Badge"),
    resP2Badge: document.getElementById("resP2Badge"),
    resModeTag: document.getElementById("resModeTag"),
    resScoreNum: document.getElementById("resScoreNum"),
    resGradeBadge: document.getElementById("resGradeBadge"),
    resGradeTitle: document.getElementById("resGradeTitle"),
    resAxesWrap: document.getElementById("resAxesWrap"),
    resGoodText: document.getElementById("resGoodText"),
    resCrisisText: document.getElementById("resCrisisText"),
    resTipText: document.getElementById("resTipText"),
    resBarcodeText: document.getElementById("resBarcodeText"),
    shareMatchLinkBtn: document.getElementById("shareMatchLinkBtn"),
    copyMatchTextBtn: document.getElementById("copyMatchTextBtn"),
    saveMatchImgBtn: document.getElementById("saveMatchImgBtn"),
    retryMatchBtn: document.getElementById("retryMatchBtn"),
    nextStageSurvivalMatch: document.getElementById("nextStageSurvivalMatch"),
    nextStageTitleMatch: document.getElementById("nextStageTitleMatch"),

    // Some Detector
    someQuizStage: document.getElementById("someQuizStage"),
    someLoadingStage: document.getElementById("someLoadingStage"),
    someResultStage: document.getElementById("someResultStage"),
    someStepText: document.getElementById("someStepText"),
    liveThermoPill: document.getElementById("liveThermoPill"),
    someProgressFill: document.getElementById("someProgressFill"),
    someQBody: document.getElementById("someQBody"),
    someQuestionTitle: document.getElementById("someQuestionTitle"),
    someOptionsList: document.getElementById("someOptionsList"),
    someMbtiStep: document.getElementById("someMbtiStep"),
    someMbtiGrid: document.getElementById("someMbtiGrid"),
    someSkipMbtiBtn: document.getElementById("someSkipMbtiBtn"),
    somePrevBtn: document.getElementById("somePrevBtn"),
    someLoadingText: document.getElementById("someLoadingText"),
    someLoadingBar: document.getElementById("someLoadingBar"),

    // Some Result
    someSerial: document.getElementById("someSerial"),
    someScoreNum: document.getElementById("someScoreNum"),
    someThermoFill: document.getElementById("someThermoFill"),
    someGradeBadge: document.getElementById("someGradeBadge"),
    someGradeTitle: document.getElementById("someGradeTitle"),
    someAnalysisText: document.getElementById("someAnalysisText"),
    someMbtiNoteText: document.getElementById("someMbtiNoteText"),
    someMissionList: document.getElementById("someMissionList"),
    shareSomeLinkBtn: document.getElementById("shareSomeLinkBtn"),
    copySomeTextBtn: document.getElementById("copySomeTextBtn"),
    saveSomeImgBtn: document.getElementById("saveSomeImgBtn"),
    retrySomeBtn: document.getElementById("retrySomeBtn"),
    nextStageSurvivalSome: document.getElementById("nextStageSurvivalSome"),

    popularPairsList: document.getElementById("popularPairsList"),
    allPairsDirectory: document.getElementById("allPairsDirectory"),
    receiptCanvas: document.getElementById("receiptCanvas"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2300);
  }

  function track(name, data = {}) {
    try {
      if (typeof window.va === "function") {
        window.va("event", { name, data });
      }
    } catch (_) {}
  }

  function copyToClipboard(text, successMsg) {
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
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (_) {
      showToast("복사에 실패했습니다. 직접 복사해 주세요.");
    }
    document.body.removeChild(ta);
  }

  // ---------------------------------------------------------------------------
  // Tab Switching
  // ---------------------------------------------------------------------------
  function switchTab(tab) {
    state.activeTab = tab;
    el.tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    el.tabMatch.classList.toggle("hidden", tab !== "match");
    el.tabSome.classList.toggle("hidden", tab !== "some");
    track("mbti_match_tab", { tab });
  }

  // ---------------------------------------------------------------------------
  // Match Setup UI
  // ---------------------------------------------------------------------------
  function renderPickerGrid() {
    const activeCode = state.editingSlot === "p1" ? state.p1 : state.p2;
    el.mbtiPickerGrid.innerHTML = MBTI_ORDER.map((code) => {
      const m = MBTI_MEMES[code];
      const selected = code === activeCode ? "selected" : "";
      return `
        <button type="button" class="mbti-chip ${selected}" data-mbti="${code}">
          <span class="mbti-chip-emoji">${m.emoji}</span>
          <span class="mbti-chip-code">${code}</span>
        </button>`;
    }).join("");

    el.mbtiPickerGrid.querySelectorAll(".mbti-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.mbti;
        if (state.editingSlot === "p1") {
          state.p1 = code;
          // 자동으로 상대방 선택 슬롯으로 이동해 UX 단축
          state.editingSlot = "p2";
        } else {
          state.p2 = code;
        }
        syncVersusUI();
        renderPickerGrid();
      });
    });
  }

  function syncVersusUI() {
    const m1 = MBTI_MEMES[state.p1];
    const m2 = MBTI_MEMES[state.p2];
    el.p1Emoji.textContent = m1.emoji;
    el.p1Code.textContent = state.p1;
    el.p1Alias.textContent = m1.alias;

    el.p2Emoji.textContent = m2.emoji;
    el.p2Code.textContent = state.p2;
    el.p2Alias.textContent = m2.alias;

    el.focusP1Btn.classList.toggle("active", state.editingSlot === "p1");
    el.focusP2Btn.classList.toggle("active", state.editingSlot === "p2");

    el.pickerLabel.innerHTML = state.editingSlot === "p1"
      ? "👇 <strong>나 (Player 1)</strong>의 MBTI를 선택하세요"
      : "👇 <strong>상대방 (Player 2)</strong>의 MBTI를 선택하세요";
  }

  function setMatchStage(stage) {
    el.matchSetupStage.classList.toggle("hidden", stage !== "setup");
    el.matchSimStage.classList.toggle("hidden", stage !== "sim");
    el.matchLoadingStage.classList.toggle("hidden", stage !== "loading");
    el.matchResultStage.classList.toggle("hidden", stage !== "result");
  }

  // ---------------------------------------------------------------------------
  // Simulation Mini-Game (3 questions)
  // ---------------------------------------------------------------------------
  function startSimulation() {
    state.nick1 = el.nick1Input.value.trim();
    state.nick2 = el.nick2Input.value.trim();
    state.simStep = 0;
    state.simDelta = 0;
    state.simTags = [];
    setMatchStage("sim");
    renderSimStep();
    track("mbti_sim_start", { p1: state.p1, p2: state.p2, mode: state.mode });
  }

  function renderSimStep() {
    const questions = SIM_QUESTIONS[state.mode];
    const q = questions[state.simStep];
    el.simModeBadge.textContent = `${MODE_LABELS[state.mode]} 시뮬레이션`;
    el.simStepText.textContent = `${state.simStep + 1} / ${questions.length}`;
    el.simProgressFill.style.width = `${((state.simStep + 1) / questions.length) * 100}%`;
    el.simQuestionText.textContent = q.q;

    el.simOptionsList.innerHTML = q.options.map((opt, idx) => `
      <button type="button" class="sim-opt-btn" data-idx="${idx}">${opt.label}</button>
    `).join("");

    el.simOptionsList.querySelectorAll(".sim-opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const opt = q.options[Number(btn.dataset.idx)];
        state.simDelta += opt.delta;
        state.simTags.push(opt.tag);
        if (state.simStep < questions.length - 1) {
          state.simStep += 1;
          renderSimStep();
        } else {
          runMatchLoadingAndShowResult();
        }
      });
    });
  }

  function runMatchLoadingAndShowResult() {
    setMatchStage("loading");
    const msgs = [
      "두 사람의 뇌파 동기화 중...",
      "손절 각도 및 읽씹 확률 계산 중...",
      "256조합 팩폭 영수증 인쇄 중..."
    ];
    let step = 0;
    el.matchLoadingBar.style.width = "15%";
    el.matchLoadingText.textContent = msgs[0];

    const interval = setInterval(() => {
      step += 1;
      if (step === 1) {
        el.matchLoadingBar.style.width = "58%";
        el.matchLoadingText.textContent = msgs[1];
      } else if (step === 2) {
        el.matchLoadingBar.style.width = "100%";
        el.matchLoadingText.textContent = msgs[2];
      } else {
        clearInterval(interval);
        showMatchResult(true);
      }
    }, 380);
  }

  function updateSeoMetaForPair(p1, p2) {
    const slug = `${p1.toLowerCase()}-${p2.toLowerCase()}`;
    const title = `${p1} ${p2} 궁합 총정리 - 연애·직장·친구 팩폭 판독기 | K-스낵게임즈`;
    const desc = `${p1}와 ${p2}의 썸·연애, 직장, 찐친 궁합 점수와 3줄 팩폭 영수증! 현실 고증 시뮬레이션과 생존 공략법을 지금 확인하세요.`;
    document.title = title;
    const ogTitle = document.getElementById("ogTitle");
    const ogDesc = document.getElementById("ogDesc");
    const ogUrl = document.getElementById("ogUrl");
    const canonical = document.getElementById("canonicalLink");
    if (ogTitle) ogTitle.content = title;
    if (ogDesc) ogDesc.content = desc;
    if (ogUrl) ogUrl.content = `https://ksnackgames.com/tools/mbti-match/${slug}`;
    if (canonical) canonical.href = `https://ksnackgames.com/tools/mbti-match/${slug}`;
    el.heroTitle.textContent = `${p1} × ${p2} 팩폭 궁합 판독기`;
    el.heroSub.textContent = `${MBTI_MEMES[p1].emoji} ${p1}와 ${MBTI_MEMES[p2].emoji} ${p2}의 연애·직장·찐친 케미 영수증`;
  }

  function showMatchResult(updateUrl = true) {
    state.nick1 = el.nick1Input.value.trim();
    state.nick2 = el.nick2Input.value.trim();
    const report = generateCompatibilityReport(
      state.p1,
      state.p2,
      state.mode,
      state.simDelta,
      state.simTags
    );
    state.lastMatchReport = report;

    const n1Label = state.nick1 ? `${state.nick1}(${report.p1})` : report.p1;
    const n2Label = state.nick2 ? `${state.nick2}(${report.p2})` : report.p2;

    el.receiptSerial.textContent = `#${report.p1}-${report.p2}`;
    el.resP1Badge.textContent = `${report.m1.emoji} ${n1Label}`;
    el.resP2Badge.textContent = `${report.m2.emoji} ${n2Label}`;
    el.resModeTag.textContent = `${MODE_LABELS[report.mode]} 판독 영수증`;

    el.resGradeBadge.textContent = report.grade.badge;
    el.resGradeBadge.className = `grade-badge ${report.grade.color}`;
    el.resGradeTitle.textContent = report.grade.title;

    el.resAxesWrap.innerHTML = report.axes.map((ax) => `
      <div class="axis-row">
        <div class="axis-top">
          <strong>${ax.label} · ${ax.matchPct}%</strong>
          <span>${ax.desc}</span>
        </div>
        <div class="axis-bar-bg">
          <div class="axis-bar-fill ${ax.matchPct < 60 ? "low" : ""}" style="width:${ax.matchPct}%"></div>
        </div>
      </div>
    `).join("");

    el.resGoodText.textContent = report.goodPoint;
    el.resCrisisText.textContent = report.crisisPoint;
    el.resTipText.textContent = report.survivalTip;
    el.resBarcodeText.textContent = `KSNACK-${report.p1}X${report.p2}-${report.finalScore}PT`;

    // Next Stage link with ?mbti= param
    el.nextStageSurvivalMatch.href = `https://ksnackgames.com/mbti?mbti=${report.p1}`;
    el.nextStageTitleMatch.textContent = `내 MBTI(${report.p1})로 현실에서 살아남을 수 있을까?`;

    setMatchStage("result");
    animateCounter(el.resScoreNum, report.finalScore);
    updateSeoMetaForPair(report.p1, report.p2);
    if (report.finalScore >= 80) {
      SoundFX.play("win");
      launchConfetti(["💘", "✨", "🔥", "🎉"]);
    } else {
      SoundFX.play("stamp");
    }

    if (updateUrl) {
      const slug = `${report.p1.toLowerCase()}-${report.p2.toLowerCase()}`;
      const params = new URLSearchParams();
      if (report.mode !== "love") params.set("mode", report.mode);
      if (state.nick1) params.set("n1", state.nick1);
      if (state.nick2) params.set("n2", state.nick2);
      if (state.simDelta !== 0) params.set("d", String(state.simDelta));
      const qs = params.toString();
      const nextUrl = `/tools/mbti-match/${slug}${qs ? "?" + qs : ""}`;
      try {
        history.replaceState(null, "", nextUrl);
      } catch (_) {}
    }

    track("mbti_match_result", {
      p1: report.p1,
      p2: report.p2,
      mode: report.mode,
      score: report.finalScore
    });
  }

  function animateCounter(node, target) {
    let cur = 0;
    const step = Math.max(1, Math.ceil(target / 18));
    const timer = setInterval(() => {
      cur += step;
      if (cur >= target) {
        node.textContent = String(target);
        clearInterval(timer);
      } else {
        node.textContent = String(cur);
      }
    }, 22);
  }

  function buildMatchShareUrl() {
    const r = state.lastMatchReport;
    const slug = `${r.p1.toLowerCase()}-${r.p2.toLowerCase()}`;
    const params = new URLSearchParams();
    params.set("mode", r.mode);
    if (state.nick1) params.set("n1", state.nick1);
    if (state.nick2) params.set("n2", state.nick2);
    if (r.simDelta !== 0) params.set("d", String(r.simDelta));
    return `https://ksnackgames.com/tools/mbti-match/${slug}?${params.toString()}`;
  }

  function buildMatchShareText() {
    const r = state.lastMatchReport;
    const url = buildMatchShareUrl();
    return [
      `🧾 [K-스낵 심리연구소] ${r.p1} × ${r.p2} 판독 영수증`,
      `모드: ${MODE_LABELS[r.mode]}`,
      `점수: ${r.finalScore}점 [${r.grade.title}]`,
      ``,
      `✅ 잘 맞는 점: ${r.goodPoint}`,
      `🚨 위기 경보: ${r.crisisPoint}`,
      `💡 생존 공략: ${r.survivalTip}`,
      ``,
      `👉 영수증 확인 & 맞받아치기: ${url}`
    ].join("\n");
  }

  // ---------------------------------------------------------------------------
  // Tab 2: 카톡 썸 & 관심도 판독기
  // ---------------------------------------------------------------------------
  function setSomeStage(stage) {
    el.someQuizStage.classList.toggle("hidden", stage !== "quiz");
    el.someLoadingStage.classList.toggle("hidden", stage !== "loading");
    el.someResultStage.classList.toggle("hidden", stage !== "result");
  }

  function updateLiveThermo() {
    if (!el.liveThermoPill) return;
    if (state.someStep === 0) {
      el.liveThermoPill.textContent = "🌡️ 썸 온도 대기중";
      return;
    }
    let partial = 0;
    for (let i = 0; i < state.someStep; i += 1) {
      const q = SOME_QUESTIONS[i];
      if (q) partial += q.options[state.someAnswers[i] ?? 0].score;
    }
    const maxSoFar = state.someStep * 26;
    const pct = Math.round((partial / maxSoFar) * 100);
    if (pct >= 75) el.liveThermoPill.textContent = `🔥 현재 온도 ${pct}° (후끈)`;
    else if (pct >= 45) el.liveThermoPill.textContent = `🟡 현재 온도 ${pct}° (미지근)`;
    else el.liveThermoPill.textContent = `🧊 현재 온도 ${pct}° (냉각 주의)`;
  }

  function renderSomeQuizStep() {
    const total = 5;
    el.someStepText.textContent = `Q${state.someStep + 1} / ${total}`;
    el.someProgressFill.style.width = `${((state.someStep + 1) / total) * 100}%`;
    el.somePrevBtn.classList.toggle("hidden", state.someStep === 0);
    updateLiveThermo();

    if (state.someStep < 4) {
      el.someQBody.classList.remove("hidden");
      el.someMbtiStep.classList.add("hidden");
      const q = SOME_QUESTIONS[state.someStep];
      el.someQuestionTitle.textContent = q.title;
      el.someOptionsList.innerHTML = q.options.map((opt, idx) => `
        <button type="button" class="sim-opt-btn" data-idx="${idx}">${opt.label}</button>
      `).join("");

      el.someOptionsList.querySelectorAll(".sim-opt-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.someAnswers[state.someStep] = Number(btn.dataset.idx);
          state.someStep += 1;
          renderSomeQuizStep();
        });
      });
    } else {
      el.someQBody.classList.add("hidden");
      el.someMbtiStep.classList.remove("hidden");
      el.someMbtiGrid.innerHTML = MBTI_ORDER.map((code) => {
        const m = MBTI_MEMES[code];
        return `
          <button type="button" class="mbti-chip" data-mbti="${code}">
            <span class="mbti-chip-emoji">${m.emoji}</span>
            <span class="mbti-chip-code">${code}</span>
          </button>`;
      }).join("");

      el.someMbtiGrid.querySelectorAll(".mbti-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.someTargetMbti = btn.dataset.mbti;
          runSomeLoadingAndShowResult();
        });
      });
    }
  }

  function runSomeLoadingAndShowResult() {
    setSomeStage("loading");
    el.someLoadingBar.style.width = "20%";
    el.someLoadingText.textContent = "카톡 답장 패턴 해독 중...";
    setTimeout(() => {
      el.someLoadingBar.style.width = "72%";
      el.someLoadingText.textContent = state.someTargetMbti
        ? `${state.someTargetMbti} 성향 가중치 보정 중...`
        : "그린라이트 vs 어장 확률 계산 중...";
    }, 320);
    setTimeout(() => {
      el.someLoadingBar.style.width = "100%";
      showSomeResult(true);
    }, 850);
  }

  function showSomeResult(updateUrl = true) {
    const res = calculateSomeResult(state.someAnswers, state.someTargetMbti);
    state.lastSomeResult = res;

    el.someSerial.textContent = res.targetMbti ? `#SOME-${res.targetMbti}` : "#SOME-RADAR";
    el.someThermoFill.style.width = `${res.finalScore}%`;
    el.someGradeBadge.textContent = res.badge;
    el.someGradeBadge.className = `grade-badge ${
      res.finalScore >= 85 ? "emerald" : res.finalScore >= 65 ? "" : res.finalScore >= 42 ? "amber" : "danger"
    }`;
    el.someGradeTitle.textContent = res.grade;
    el.someAnalysisText.textContent = res.analysis;
    el.someMbtiNoteText.textContent = res.mbtiNote;

    el.someMissionList.innerHTML = res.missions.map((m) => `
      <button type="button" class="mission-item" data-text="${m.replace(/"/g, "&quot;")}">
        <span>${m}</span>
        <span class="mission-copy-tag">복사</span>
      </button>
    `).join("");

    el.someMissionList.querySelectorAll(".mission-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyToClipboard(btn.dataset.text, "💌 선톡 멘트가 복사되었습니다!");
      });
    });

    el.nextStageSurvivalSome.href = res.targetMbti
      ? `https://ksnackgames.com/mbti?mbti=${res.targetMbti}`
      : "https://ksnackgames.com/mbti";

    setSomeStage("result");
    animateCounter(el.someScoreNum, res.finalScore);
    if (res.finalScore >= 75) {
      SoundFX.play("win");
      launchConfetti(["💓", "💘", "🟢", "✨"]);
    } else {
      SoundFX.play("stamp");
    }

    if (updateUrl) {
      const params = new URLSearchParams();
      params.set("tab", "some");
      params.set("a", state.someAnswers.join(","));
      if (state.someTargetMbti) params.set("tm", state.someTargetMbti);
      try {
        history.replaceState(null, "", `/tools/mbti-match?${params.toString()}`);
      } catch (_) {}
    }

    track("some_radar_result", {
      score: res.finalScore,
      targetMbti: res.targetMbti || "none"
    });
  }

  function buildSomeShareUrl() {
    const params = new URLSearchParams();
    params.set("tab", "some");
    params.set("a", state.someAnswers.join(","));
    if (state.someTargetMbti) params.set("tm", state.someTargetMbti);
    return `https://ksnackgames.com/tools/mbti-match?${params.toString()}`;
  }

  function buildSomeShareText() {
    const r = state.lastSomeResult;
    return [
      `💓 [K-스낵 카톡 썸 판독기 결과]`,
      `썸 지수: ${r.finalScore}% (${r.badge})`,
      `판정: ${r.grade}`,
      ``,
      `🧠 분석: ${r.analysis}`,
      `👉 내 썸 판독도 해보기: ${buildSomeShareUrl()}`
    ].join("\n");
  }

  // ---------------------------------------------------------------------------
  // Canvas PNG Export (Thermal Receipt Card)
  // ---------------------------------------------------------------------------
  function wrapTextLines(ctx, text, maxWidth) {
    const chars = Array.from(text);
    const lines = [];
    let current = "";
    for (let i = 0; i < chars.length; i += 1) {
      const test = current + chars[i];
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = chars[i];
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function exportReceiptPng(type) {
    const canvas = el.receiptCanvas;
    const ctx = canvas.getContext("2d");
    const W = 760;
    const H = 1040;
    canvas.width = W;
    canvas.height = H;

    // Background
    ctx.fillStyle = "#f3f1f9";
    ctx.fillRect(0, 0, W, H);

    // Receipt sheet
    const pad = 44;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);

    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    // Header
    ctx.fillStyle = "#6b7280";
    ctx.font = "700 20px Pretendard, sans-serif";
    ctx.fillText("K-SNACK PSYCHO LAB", 76, 98);
    ctx.textAlign = "right";
    ctx.fillText(type === "match" ? `#${state.p1}-${state.p2}` : "#SOME-RADAR", W - 76, 98);
    ctx.textAlign = "left";

    if (type === "match" && state.lastMatchReport) {
      const r = state.lastMatchReport;
      ctx.textAlign = "center";
      ctx.fillStyle = "#111827";
      ctx.font = "900 34px Pretendard, sans-serif";
      ctx.fillText(`${r.m1.emoji} ${r.p1}  ×  ${r.m2.emoji} ${r.p2}`, W / 2, 170);

      ctx.fillStyle = "#6b7280";
      ctx.font = "700 22px Pretendard, sans-serif";
      ctx.fillText(MODE_LABELS[r.mode], W / 2, 208);

      // Score box
      ctx.fillStyle = "#f8f7fc";
      ctx.fillRect(76, 234, W - 152, 180);

      ctx.fillStyle = "#7c3aed";
      ctx.font = "900 84px Pretendard, sans-serif";
      ctx.fillText(`${r.finalScore}점`, W / 2, 330);

      ctx.fillStyle = "#111827";
      ctx.font = "800 26px Pretendard, sans-serif";
      ctx.fillText(`${r.grade.badge} · ${r.grade.title}`, W / 2, 386);

      ctx.textAlign = "left";
      let y = 468;
      const sections = [
        { title: "✅ 잘 맞는 포인트", body: r.goodPoint, bg: "#ecfdf5" },
        { title: "🚨 위기 경보 (싸우는 이유)", body: r.crisisPoint, bg: "#fef2f2" },
        { title: "💡 생존 공략법", body: r.survivalTip, bg: "#f3e8ff" }
      ];

      sections.forEach((sec) => {
        const lines = wrapTextLines(ctx, sec.body, W - 196).slice(0, 3);
        const boxH = 44 + lines.length * 30 + 18;
        ctx.fillStyle = sec.bg;
        ctx.fillRect(76, y, W - 152, boxH);

        ctx.fillStyle = "#111827";
        ctx.font = "800 20px Pretendard, sans-serif";
        ctx.fillText(sec.title, 96, y + 32);

        ctx.font = "500 19px Pretendard, sans-serif";
        ctx.fillStyle = "#1f2937";
        lines.forEach((line, idx) => {
          ctx.fillText(line, 96, y + 66 + idx * 28);
        });
        y += boxH + 16;
      });
    } else if (type === "some" && state.lastSomeResult) {
      const r = state.lastSomeResult;
      ctx.textAlign = "center";
      ctx.fillStyle = "#111827";
      ctx.font = "900 32px Pretendard, sans-serif";
      ctx.fillText("💬 카톡 썸 & 관심도 판독 영수증", W / 2, 174);

      ctx.fillStyle = "#fdf2f8";
      ctx.fillRect(76, 210, W - 152, 190);

      ctx.fillStyle = "#ec4899";
      ctx.font = "900 84px Pretendard, sans-serif";
      ctx.fillText(`${r.finalScore}%`, W / 2, 310);

      ctx.fillStyle = "#111827";
      ctx.font = "800 24px Pretendard, sans-serif";
      ctx.fillText(`${r.badge} · ${r.grade}`, W / 2, 366);

      ctx.textAlign = "left";
      let y = 440;
      const sections = [
        { title: "🧠 AI 심리 분석 팩폭", body: r.analysis, bg: "#ecfdf5" },
        { title: "🧬 MBTI 성향 보정", body: r.mbtiNote, bg: "#f3e8ff" },
        { title: "💌 추천 선톡 멘트", body: r.missions[0], bg: "#fdf2f8" }
      ];

      sections.forEach((sec) => {
        const lines = wrapTextLines(ctx, sec.body, W - 196).slice(0, 4);
        const boxH = 44 + lines.length * 30 + 18;
        ctx.fillStyle = sec.bg;
        ctx.fillRect(76, y, W - 152, boxH);

        ctx.fillStyle = "#111827";
        ctx.font = "800 20px Pretendard, sans-serif";
        ctx.fillText(sec.title, 96, y + 32);

        ctx.font = "500 19px Pretendard, sans-serif";
        ctx.fillStyle = "#1f2937";
        lines.forEach((line, idx) => {
          ctx.fillText(line, 96, y + 66 + idx * 28);
        });
        y += boxH + 16;
      });
    }

    // Watermark Footer
    ctx.textAlign = "center";
    ctx.fillStyle = "#9ca3af";
    ctx.font = "700 18px Pretendard, sans-serif";
    ctx.fillText("ksnackgames.com/tools/mbti-match", W / 2, H - 72);

    const link = document.createElement("a");
    link.download = type === "match"
      ? `ksnack-mbti-${state.p1}-${state.p2}.png`
      : "ksnack-some-radar.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("📸 영수증 이미지가 저장되었습니다!");
    track("mbti_receipt_save", { type });
  }

  // ---------------------------------------------------------------------------
  // Popular Pairs SEO Chips & URL Bootstrapping
  // ---------------------------------------------------------------------------
  function renderPopularPairs() {
    el.popularPairsList.innerHTML = POPULAR_PAIRS.map(([a, b]) => {
      const slug = `${a.toLowerCase()}-${b.toLowerCase()}`;
      return `
        <a href="/tools/mbti-match/${slug}" class="pair-seo-chip" data-p1="${a}" data-p2="${b}">
          ${MBTI_MEMES[a].emoji} ${a} × ${b}
        </a>`;
    }).join("");

    el.popularPairsList.querySelectorAll(".pair-seo-chip").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        SoundFX.play("tap");
        state.p1 = link.dataset.p1;
        state.p2 = link.dataset.p2;
        state.simDelta = 0;
        state.simTags = [];
        switchTab("match");
        syncVersusUI();
        renderPickerGrid();
        showMatchResult(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    if (el.allPairsDirectory) {
      el.allPairsDirectory.innerHTML = MBTI_ORDER.map((a) => `
        <div class="dir-group">
          <div class="dir-group-title">${MBTI_MEMES[a].emoji} ${a} 전체 궁합 (16종)</div>
          <div class="dir-links">
            ${MBTI_ORDER.map((b) => {
              const slug = `${a.toLowerCase()}-${b.toLowerCase()}`;
              return `<a href="/tools/mbti-match/${slug}" class="dir-link" data-p1="${a}" data-p2="${b}">${a}×${b}</a>`;
            }).join("")}
          </div>
        </div>
      `).join("");

      el.allPairsDirectory.querySelectorAll(".dir-link").forEach((link) => {
        link.addEventListener("click", (e) => {
          e.preventDefault();
          SoundFX.play("tap");
          state.p1 = link.dataset.p1;
          state.p2 = link.dataset.p2;
          state.simDelta = 0;
          state.simTags = [];
          switchTab("match");
          syncVersusUI();
          renderPickerGrid();
          showMatchResult(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
    }
  }

  function bootstrapFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");

    if (tab === "some") {
      switchTab("some");
      const aStr = params.get("a");
      if (aStr) {
        const parsed = aStr.split(",").map((n) => Math.max(0, Math.min(3, Number(n) || 0)));
        if (parsed.length === 4) {
          state.someAnswers = parsed;
          state.someTargetMbti = (params.get("tm") || "").toUpperCase();
          showSomeResult(false);
          return;
        }
      }
      renderSomeQuizStep();
      return;
    }

    // Check /tools/mbti-match/enfp-intp path
    const pathMatch = window.location.pathname.match(/\/tools\/mbti-match\/([a-z]{4})-([a-z]{4})/i);
    const p1Param = (pathMatch ? pathMatch[1] : params.get("p1") || "").toUpperCase();
    const p2Param = (pathMatch ? pathMatch[2] : params.get("p2") || "").toUpperCase();

    if (MBTI_MEMES[p1Param] && MBTI_MEMES[p2Param]) {
      state.p1 = p1Param;
      state.p2 = p2Param;
      const modeParam = params.get("mode");
      if (modeParam && MODE_LABELS[modeParam]) {
        state.mode = modeParam;
        el.relModeList.querySelectorAll(".mode-pill").forEach((c) => {
          c.classList.toggle("active", c.dataset.mode === state.mode);
        });
        if (el.modeHintText) el.modeHintText.textContent = MODE_HINTS[state.mode];
      }
      state.nick1 = params.get("n1") || "";
      state.nick2 = params.get("n2") || "";
      el.nick1Input.value = state.nick1;
      el.nick2Input.value = state.nick2;
      state.simDelta = Number(params.get("d") || 0) || 0;

      syncVersusUI();
      renderPickerGrid();
      showMatchResult(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Event Binding & Init
  // ---------------------------------------------------------------------------
  function init() {
    el.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundFX.play("tap");
        switchTab(btn.dataset.tab);
      });
    });

    if (el.soundToggleBtn) {
      el.soundToggleBtn.addEventListener("click", () => {
        state.soundOn = !state.soundOn;
        el.soundToggleBtn.textContent = state.soundOn ? "🔊" : "🔇";
        if (state.soundOn) SoundFX.play("tap");
      });
    }

    if (el.toggleNickBtn && el.nickRow) {
      el.toggleNickBtn.addEventListener("click", () => {
        SoundFX.play("tap");
        el.nickRow.classList.toggle("hidden");
      });
    }

    el.focusP1Btn.addEventListener("click", () => {
      state.editingSlot = "p1";
      syncVersusUI();
      renderPickerGrid();
    });

    el.focusP2Btn.addEventListener("click", () => {
      state.editingSlot = "p2";
      syncVersusUI();
      renderPickerGrid();
    });

    el.swapBtn.addEventListener("click", () => {
      const tmp = state.p1;
      state.p1 = state.p2;
      state.p2 = tmp;
      syncVersusUI();
      renderPickerGrid();
      showToast("🔄 나와 상대방 MBTI를 바꿨습니다.");
    });

    el.randomPairBtn.addEventListener("click", () => {
      state.p1 = MBTI_ORDER[Math.floor(Math.random() * MBTI_ORDER.length)];
      state.p2 = MBTI_ORDER[Math.floor(Math.random() * MBTI_ORDER.length)];
      syncVersusUI();
      renderPickerGrid();
    });

    el.relModeList.querySelectorAll(".mode-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        SoundFX.play("tap");
        state.mode = pill.dataset.mode;
        el.relModeList.querySelectorAll(".mode-pill").forEach((c) => c.classList.remove("active"));
        pill.classList.add("active");
        if (el.modeHintText) el.modeHintText.textContent = MODE_HINTS[state.mode];
      });
    });

    el.startSimBtn.addEventListener("click", startSimulation);
    el.quickJudgeBtn.addEventListener("click", () => {
      state.simDelta = 0;
      state.simTags = [];
      runMatchLoadingAndShowResult();
    });

    el.simBackBtn.addEventListener("click", () => setMatchStage("setup"));
    el.retryMatchBtn.addEventListener("click", () => {
      setMatchStage("setup");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    el.shareMatchLinkBtn.addEventListener("click", () => {
      copyToClipboard(buildMatchShareUrl(), "💌 영수증 링크 복사 완료! 카톡에 바로 붙여넣으세요.");
      track("mbti_share_link");
    });

    el.copyMatchTextBtn.addEventListener("click", () => {
      copyToClipboard(buildMatchShareText(), "📋 단톡방용 팩폭 영수증이 복사되었습니다!");
      track("mbti_copy_text");
    });

    el.saveMatchImgBtn.addEventListener("click", () => exportReceiptPng("match"));

    // Some Detector
    el.somePrevBtn.addEventListener("click", () => {
      if (state.someStep > 0) {
        state.someStep -= 1;
        renderSomeQuizStep();
      }
    });

    el.someSkipMbtiBtn.addEventListener("click", () => {
      state.someTargetMbti = "";
      runSomeLoadingAndShowResult();
    });

    el.retrySomeBtn.addEventListener("click", () => {
      state.someStep = 0;
      state.someTargetMbti = "";
      setSomeStage("quiz");
      renderSomeQuizStep();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    el.shareSomeLinkBtn.addEventListener("click", () => {
      copyToClipboard(buildSomeShareUrl(), "💌 썸 판독 링크 복사 완료!");
    });
    el.copySomeTextBtn.addEventListener("click", () => {
      copyToClipboard(buildSomeShareText(), "📋 단톡방용 썸 판독 텍스트가 복사되었습니다!");
    });
    el.saveSomeImgBtn.addEventListener("click", () => exportReceiptPng("some"));

    el.resetBtn.addEventListener("click", () => {
      state.p1 = "ENFP";
      state.p2 = "INTP";
      state.editingSlot = "p1";
      state.mode = "love";
      state.nick1 = "";
      state.nick2 = "";
      el.nick1Input.value = "";
      el.nick2Input.value = "";
      state.simDelta = 0;
      state.simTags = [];
      state.someStep = 0;
      state.someTargetMbti = "";
      setMatchStage("setup");
      setSomeStage("quiz");
      syncVersusUI();
      renderPickerGrid();
      renderSomeQuizStep();
      try {
        history.replaceState(null, "", "/tools/mbti-match");
      } catch (_) {}
      showToast("초기화되었습니다.");
    });

    syncVersusUI();
    renderPickerGrid();
    renderSomeQuizStep();
    renderPopularPairs();
    bootstrapFromUrl();
  }

  init();
})();
