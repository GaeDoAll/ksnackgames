(() => {
  "use strict";

  const STORAGE_KEYS = {
    RECENT_MEMBERS: "nbbang_recent_members_v1",
    BANK_ACCOUNT: "nbbang_bank_account_v1",
    SOUND_ENABLED: "nbbang_sound_enabled_v1",
  };

  const DEFAULT_ROUND_TITLES = [
    "1차 삼겹살",
    "2차 호프/맥주",
    "3차 노래방",
    "4차 해장국",
    "5차 편의점",
  ];

  const WHEEL_COLORS = [
    "#2563eb",
    "#f97316",
    "#10b981",
    "#8b5cf6",
    "#ec4899",
    "#06b6d4",
    "#eab308",
    "#ef4444",
  ];

  // Application State
  const state = {
    members: [],
    organizerId: null,
    rounds: [],
    roundingUnit: 100,
    remainderMode: "roulette", // 'roulette' | 'organizer'
    coffeeRoulette: false,
    bankAccount: "",
    soundEnabled: true,
    lastResult: null,
    isSharedView: false,
  };

  // DOM References
  const el = {
    editorView: document.getElementById("editorView"),
    receiptView: document.getElementById("receiptView"),
    sharedModeBanner: document.getElementById("sharedModeBanner"),
    createNewFromSharedBtn: document.getElementById("createNewFromSharedBtn"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    resetAllBtn: document.getElementById("resetAllBtn"),

    memberInput: document.getElementById("memberInput"),
    addMemberBtn: document.getElementById("addMemberBtn"),
    memberChips: document.getElementById("memberChips"),
    memberCountBadge: document.getElementById("memberCountBadge"),
    organizerNameDisplay: document.getElementById("organizerNameDisplay"),
    loadRecentBtn: document.getElementById("loadRecentBtn"),

    roundsContainer: document.getElementById("roundsContainer"),
    addRoundBtn: document.getElementById("addRoundBtn"),
    totalAmountBadge: document.getElementById("totalAmountBadge"),

    coffeeRouletteToggle: document.getElementById("coffeeRouletteToggle"),
    bankAccountInput: document.getElementById("bankAccountInput"),
    liveSummaryLeft: document.getElementById("liveSummaryLeft"),
    liveSummaryRight: document.getElementById("liveSummaryRight"),
    generateReceiptBtn: document.getElementById("generateReceiptBtn"),

    backToEditBtn: document.getElementById("backToEditBtn"),
    rerollRouletteBtn: document.getElementById("rerollRouletteBtn"),
    receiptDate: document.getElementById("receiptDate"),
    receiptTotalAmount: document.getElementById("receiptTotalAmount"),
    receiptAccountBox: document.getElementById("receiptAccountBox"),
    receiptAccountText: document.getElementById("receiptAccountText"),
    receiptRoundsList: document.getElementById("receiptRoundsList"),
    receiptMembersList: document.getElementById("receiptMembersList"),
    receiptWinnersArea: document.getElementById("receiptWinnersArea"),
    copyKakaoBtn: document.getElementById("copyKakaoBtn"),
    copyLinkBtn: document.getElementById("copyLinkBtn"),

    rouletteModal: document.getElementById("rouletteModal"),
    roulettePurposeBadge: document.getElementById("roulettePurposeBadge"),
    rouletteModalTitle: document.getElementById("rouletteModalTitle"),
    rouletteSubText: document.getElementById("rouletteSubText"),
    rouletteCanvas: document.getElementById("rouletteCanvas"),
    rouletteResultBox: document.getElementById("rouletteResultBox"),
    rouletteWinnerName: document.getElementById("rouletteWinnerName"),
    rouletteWinnerDetail: document.getElementById("rouletteWinnerDetail"),
    rouletteActionBtn: document.getElementById("rouletteActionBtn"),

    toast: document.getElementById("toast"),
  };

  let uidCounter = 1;
  const nextId = (prefix) => `${prefix}_${uidCounter++}`;
  const formatWon = (num) => `${Math.round(num).toLocaleString("ko-KR")}원`;

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2400);
  }

  // UTF-8 Safe Base64URL helpers for ?data=...
  function encodeShareData(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeShareData(token) {
    try {
      let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  // Initialize Default Sample Data
  function loadDefaultSample() {
    const names = ["김대리", "박과장", "이주임", "최사원"];
    state.members = names.map((name) => ({ id: nextId("m"), name }));
    state.organizerId = state.members[0].id;

    const r1Att = {};
    const r2Att = {};
    state.members.forEach((m, idx) => {
      r1Att[m.id] = { joined: true, noAlcohol: false };
      r2Att[m.id] = { joined: idx !== 3, noAlcohol: false }; // 최사원 2차 불참 예시
    });

    state.rounds = [
      { id: nextId("r"), title: "1차 삼겹살", amount: 120000, attendees: r1Att },
      { id: nextId("r"), title: "2차 호프/맥주", amount: 65000, attendees: r2Att },
    ];
    state.roundingUnit = 100;
    state.remainderMode = "roulette";
    state.coffeeRoulette = false;
  }

  function resetToEmpty() {
    const names = ["김대리", "박과장", "이주임", "최사원"];
    state.members = names.map((name) => ({ id: nextId("m"), name }));
    state.organizerId = state.members[0].id;
    const att = {};
    state.members.forEach((m) => {
      att[m.id] = { joined: true, noAlcohol: false };
    });
    state.rounds = [{ id: nextId("r"), title: "1차 삼겹살", amount: 0, attendees: att }];
    renderAll();
    showToast("초기화되었습니다");
  }

  function setMembersByNames(names) {
    const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
    if (unique.length === 0) return;

    state.members = unique.map((name) => ({ id: nextId("m"), name }));
    state.organizerId = state.members[0].id;

    state.rounds.forEach((round) => {
      const nextAtt = {};
      state.members.forEach((m) => {
        nextAtt[m.id] = { joined: true, noAlcohol: false };
      });
      round.attendees = nextAtt;
    });

    saveRecentMembers();
    renderAll();
  }

  function addMembersFromInput() {
    const raw = el.memberInput.value.trim();
    if (!raw) return;

    const parts = raw
      .split(/[,/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length === 0) return;

    let added = 0;
    parts.forEach((name) => {
      const exists = state.members.some((m) => m.name === name);
      if (!exists) {
        const newMember = { id: nextId("m"), name };
        state.members.push(newMember);
        if (!state.organizerId) state.organizerId = newMember.id;
        state.rounds.forEach((r) => {
          r.attendees[newMember.id] = { joined: true, noAlcohol: false };
        });
        added++;
      }
    });

    el.memberInput.value = "";
    if (added > 0) {
      saveRecentMembers();
      renderAll();
      showToast(`${added}명 추가되었습니다`);
    } else {
      showToast("이미 등록된 이름입니다");
    }
  }

  function removeMember(memberId) {
    if (state.members.length <= 2) {
      showToast("최소 2명은 있어야 N빵이 가능해요!");
      return;
    }
    state.members = state.members.filter((m) => m.id !== memberId);
    if (state.organizerId === memberId) {
      state.organizerId = state.members[0].id;
    }
    state.rounds.forEach((r) => {
      delete r.attendees[memberId];
    });
    saveRecentMembers();
    renderAll();
  }

  function saveRecentMembers() {
    try {
      const names = state.members.map((m) => m.name);
      localStorage.setItem(STORAGE_KEYS.RECENT_MEMBERS, JSON.stringify(names));
    } catch {}
  }

  function loadRecentMembers() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RECENT_MEMBERS);
      if (!raw) {
        showToast("저장된 최근 멤버가 없습니다");
        return;
      }
      const names = JSON.parse(raw);
      if (Array.isArray(names) && names.length >= 2) {
        setMembersByNames(names);
        showToast("최근 멤버를 불러왔습니다");
      } else {
        showToast("저장된 최근 멤버가 없습니다");
      }
    } catch {
      showToast("불러오기에 실패했습니다");
    }
  }

  function addRound() {
    const idx = state.rounds.length;
    const title = DEFAULT_ROUND_TITLES[idx] || `${idx + 1}차 모임`;
    const att = {};
    state.members.forEach((m) => {
      att[m.id] = { joined: true, noAlcohol: false };
    });
    state.rounds.push({
      id: nextId("r"),
      title,
      amount: 0,
      attendees: att,
    });
    renderRounds();
    updateLiveSummary();
  }

  function removeRound(roundId) {
    if (state.rounds.length <= 1) {
      showToast("최소 1개 차수는 필요합니다");
      return;
    }
    state.rounds = state.rounds.filter((r) => r.id !== roundId);
    renderRounds();
    updateLiveSummary();
  }

  // Core Settlement Calculation
  function calculateSettlement(remainderWinnerId = null, coffeeWinnerId = null) {
    const memberTotalsExact = {};
    const memberRoundTags = {};
    state.members.forEach((m) => {
      memberTotalsExact[m.id] = 0;
      memberRoundTags[m.id] = [];
    });

    let grandTotal = 0;
    const roundSummaries = [];

    state.rounds.forEach((round, rIdx) => {
      const amount = Math.max(0, Number(round.amount) || 0);
      if (amount <= 0) return;

      const joinedMembers = state.members.filter((m) => round.attendees[m.id]?.joined);
      if (joinedMembers.length === 0) return;

      grandTotal += amount;

      let totalWeight = 0;
      joinedMembers.forEach((m) => {
        const isNoAlc = Boolean(round.attendees[m.id]?.noAlcohol);
        totalWeight += isNoAlc ? 0.7 : 1.0;
      });

      joinedMembers.forEach((m) => {
        const isNoAlc = Boolean(round.attendees[m.id]?.noAlcohol);
        const w = isNoAlc ? 0.7 : 1.0;
        const share = amount * (w / totalWeight);
        memberTotalsExact[m.id] += share;
        memberRoundTags[m.id].push(`${rIdx + 1}차${isNoAlc ? "(술X)" : ""}`);
      });

      roundSummaries.push({
        title: round.title || `${rIdx + 1}차`,
        amount,
        attendeeCount: joinedMembers.length,
      });
    });

    const unit = state.roundingUnit;
    const memberResults = state.members.map((m) => {
      const exact = memberTotalsExact[m.id];
      const baseFloored = Math.floor(exact / unit) * unit;
      return {
        id: m.id,
        name: m.name,
        isOrganizer: m.id === state.organizerId,
        exact,
        baseAmount: baseFloored,
        extraAmount: 0,
        finalAmount: baseFloored,
        roundsLabel:
          memberRoundTags[m.id].length > 0 ? memberRoundTags[m.id].join(", ") : "불참",
        isRemainderWinner: false,
        isCoffeeWinner: false,
      };
    });

    const sumFloored = memberResults.reduce((acc, m) => acc + m.baseAmount, 0);
    const remainder = Math.max(0, grandTotal - sumFloored);

    let effectiveRemainderWinnerId = remainderWinnerId;
    if (remainder > 0) {
      if (state.remainderMode === "organizer") {
        effectiveRemainderWinnerId = state.organizerId;
      } else if (!effectiveRemainderWinnerId) {
        effectiveRemainderWinnerId = state.organizerId;
      }

      const target = memberResults.find((m) => m.id === effectiveRemainderWinnerId);
      if (target) {
        target.extraAmount = remainder;
        target.finalAmount += remainder;
        target.isRemainderWinner = state.remainderMode === "roulette";
      }
    }

    if (coffeeWinnerId) {
      const coffeeTarget = memberResults.find((m) => m.id === coffeeWinnerId);
      if (coffeeTarget) {
        coffeeTarget.isCoffeeWinner = true;
      }
    }

    return {
      dateStr: formatKoreanDate(new Date()),
      grandTotal,
      remainder,
      unit,
      remainderMode: state.remainderMode,
      coffeeRoulette: state.coffeeRoulette,
      bankAccount: state.bankAccount.trim(),
      rounds: roundSummaries,
      members: memberResults,
      remainderWinnerName:
        memberResults.find((m) => m.isRemainderWinner)?.name || null,
      coffeeWinnerName:
        memberResults.find((m) => m.isCoffeeWinner)?.name || null,
    };
  }

  function formatKoreanDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${y}.${m}.${d} ${hh}:${mm}`;
  }

  // Rendering Functions
  function renderMembers() {
    el.memberCountBadge.textContent = `${state.members.length}명`;
    const org = state.members.find((m) => m.id === state.organizerId);
    el.organizerNameDisplay.textContent = org ? org.name : "-";

    el.memberChips.innerHTML = "";
    state.members.forEach((m) => {
      const chip = document.createElement("div");
      chip.className = `member-chip ${m.id === state.organizerId ? "is-organizer" : ""}`;
      chip.title = "탭하여 총무 지정";

      const label = document.createElement("span");
      label.textContent = `${m.id === state.organizerId ? "👑 " : ""}${m.name}`;
      chip.appendChild(label);

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "chip-remove";
      rmBtn.textContent = "×";
      rmBtn.setAttribute("aria-label", `${m.name} 삭제`);
      rmBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        removeMember(m.id);
      });
      chip.appendChild(rmBtn);

      chip.addEventListener("click", () => {
        state.organizerId = m.id;
        renderMembers();
        showToast(`👑 ${m.name}님이 총무로 지정되었습니다`);
      });

      el.memberChips.appendChild(chip);
    });
  }

  function renderRounds() {
    el.roundsContainer.innerHTML = "";
    state.rounds.forEach((round, idx) => {
      const card = document.createElement("div");
      card.className = "round-card";

      // Top row
      const top = document.createElement("div");
      top.className = "round-top";

      const labelWrap = document.createElement("div");
      labelWrap.className = "round-label-wrap";

      const badge = document.createElement("span");
      badge.className = "round-badge";
      badge.textContent = `${idx + 1}차`;

      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.className = "round-name-input";
      titleInput.value = round.title;
      titleInput.placeholder = `${idx + 1}차 장소/메뉴`;
      titleInput.addEventListener("input", (e) => {
        round.title = e.target.value;
      });

      labelWrap.appendChild(badge);
      labelWrap.appendChild(titleInput);
      top.appendChild(labelWrap);

      if (state.rounds.length > 1) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "round-delete-btn";
        delBtn.textContent = "삭제";
        delBtn.addEventListener("click", () => removeRound(round.id));
        top.appendChild(delBtn);
      }

      card.appendChild(top);

      // Amount Input
      const amtWrap = document.createElement("div");
      amtWrap.className = "amount-input-wrap";

      const amtInput = document.createElement("input");
      amtInput.type = "text";
      amtInput.inputMode = "numeric";
      amtInput.className = "amount-input";
      amtInput.value = round.amount > 0 ? round.amount.toLocaleString("ko-KR") : "";
      amtInput.placeholder = "0";
      amtInput.addEventListener("input", (e) => {
        const digits = e.target.value.replace(/[^0-9]/g, "");
        const num = digits ? parseInt(digits, 10) : 0;
        round.amount = num;
        e.target.value = num > 0 ? num.toLocaleString("ko-KR") : "";
        updateLiveSummary();
      });

      const unitSpan = document.createElement("span");
      unitSpan.className = "currency-unit";
      unitSpan.textContent = "원";

      amtWrap.appendChild(amtInput);
      amtWrap.appendChild(unitSpan);
      card.appendChild(amtWrap);

      // Quick Add Buttons
      const quickRow = document.createElement("div");
      quickRow.className = "quick-add-row";
      [
        { label: "+1만", add: 10000 },
        { label: "+5만", add: 50000 },
        { label: "+10만", add: 100000 },
        { label: "초기화", add: 0 },
      ].forEach((btnCfg) => {
        const qb = document.createElement("button");
        qb.type = "button";
        qb.className = `quick-btn ${btnCfg.add === 0 ? "clear-btn" : ""}`;
        qb.textContent = btnCfg.label;
        qb.addEventListener("click", () => {
          round.amount = btnCfg.add === 0 ? 0 : (round.amount || 0) + btnCfg.add;
          amtInput.value = round.amount > 0 ? round.amount.toLocaleString("ko-KR") : "";
          updateLiveSummary();
        });
        quickRow.appendChild(qb);
      });
      card.appendChild(quickRow);

      // Attendees
      const attHeader = document.createElement("div");
      attHeader.className = "attendees-header";
      const joinedCount = state.members.filter((m) => round.attendees[m.id]?.joined).length;
      attHeader.innerHTML = `<span>참석자 (${joinedCount}/${state.members.length}명)</span><span>🍺 탭하면 술X(0.7배)</span>`;
      card.appendChild(attHeader);

      const attGrid = document.createElement("div");
      attGrid.className = "attendees-grid";

      state.members.forEach((m) => {
        const st = round.attendees[m.id] || { joined: true, noAlcohol: false };
        round.attendees[m.id] = st;

        const pill = document.createElement("div");
        pill.className = `attendee-pill ${st.joined ? "" : "is-absent"}`;

        const nameBtn = document.createElement("button");
        nameBtn.type = "button";
        nameBtn.className = "attendee-name-btn";
        nameBtn.textContent = `${st.joined ? "✔ " : ""}${m.name}`;
        nameBtn.addEventListener("click", () => {
          st.joined = !st.joined;
          renderRounds();
          updateLiveSummary();
        });
        pill.appendChild(nameBtn);

        if (st.joined) {
          const drinkBtn = document.createElement("button");
          drinkBtn.type = "button";
          drinkBtn.className = `drink-toggle-btn ${st.noAlcohol ? "no-alcohol" : ""}`;
          drinkBtn.textContent = st.noAlcohol ? "술X" : "🍺";
          drinkBtn.title = "비음주자 0.7배 가중치 토글";
          drinkBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            st.noAlcohol = !st.noAlcohol;
            renderRounds();
            updateLiveSummary();
          });
          pill.appendChild(drinkBtn);
        }

        attGrid.appendChild(pill);
      });

      card.appendChild(attGrid);
      el.roundsContainer.appendChild(card);
    });
  }

  function updateLiveSummary() {
    const preview = calculateSettlement();
    el.totalAmountBadge.textContent = `총 ${formatWon(preview.grandTotal)}`;
    el.liveSummaryLeft.textContent = `총 ${formatWon(preview.grandTotal)} · ${state.members.length}명`;
    el.liveSummaryRight.textContent =
      preview.remainder > 0
        ? `자투리 ${formatWon(preview.remainder)} (${
            state.remainderMode === "roulette" ? "🎰 룰렛" : "😎 총무"
          })`
        : "자투리 0원 (딱 떨어짐!)";
  }

  function renderAll() {
    renderMembers();
    renderRounds();
    updateLiveSummary();
  }

  // Roulette Wheel Animation
  let wheelAngle = 0;
  let isSpinning = false;

  function drawWheel(participants, angleRad) {
    const canvas = el.rouletteCanvas;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    const center = size / 2;
    const radius = center - 10;

    ctx.clearRect(0, 0, size, size);

    const n = participants.length;
    const slice = (Math.PI * 2) / n;

    participants.forEach((p, i) => {
      const start = angleRad + i * slice;
      const end = start + slice;

      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Name Text
      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px Pretendard, sans-serif";
      ctx.fillText(p.name, radius - 18, 5);
      ctx.restore();
    });

    // Center Hub
    ctx.beginPath();
    ctx.arc(center, center, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#111827";
    ctx.stroke();

    ctx.fillStyle = "#111827";
    ctx.font = "bold 12px Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N빵", center, center);
  }

  function spinRoulette({ badge, title, detailBuilder, participants }) {
    return new Promise((resolve) => {
      isSpinning = true;
      el.rouletteModal.classList.remove("hidden");
      el.roulettePurposeBadge.textContent = badge;
      el.rouletteModalTitle.textContent = title;
      el.rouletteSubText.textContent = "두구두구... 도파민 충전 중!";
      el.rouletteResultBox.classList.add("hidden");
      el.rouletteActionBtn.disabled = true;
      el.rouletteActionBtn.textContent = "룰렛 돌아가는 중...";

      const n = participants.length;
      const slice = (Math.PI * 2) / n;

      // Pick random winner
      const winnerIdx = Math.floor(Math.random() * n);
      // Pointer is at -Math.PI / 2 (12 o'clock)
      const targetCenterAngle = -Math.PI / 2 - (winnerIdx + 0.5) * slice;
      const jitter = (Math.random() - 0.5) * slice * 0.55;
      const extraSpins = (5 + Math.floor(Math.random() * 3)) * Math.PI * 2;

      const startAngle = wheelAngle;
      // Normalize target forward from startAngle
      let delta = (targetCenterAngle + jitter - startAngle) % (Math.PI * 2);
      if (delta < 0) delta += Math.PI * 2;
      const totalDelta = extraSpins + delta;

      const duration = 2600;
      const startTime = performance.now();
      let lastSliceIndex = -1;

      function frame(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        // Cubic ease-out
        const eased = 1 - Math.pow(1 - t, 3);
        wheelAngle = startAngle + totalDelta * eased;

        drawWheel(participants, wheelAngle);

        // Tick sound on slice crossing at top pointer (-PI/2)
        const pointerRel = ((-Math.PI / 2 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const curSlice = Math.floor(pointerRel / slice);
        if (curSlice !== lastSliceIndex) {
          lastSliceIndex = curSlice;
          window.snackAudio.playTick(1 - t);
        }

        if (t < 1) {
          requestAnimationFrame(frame);
        } else {
          isSpinning = false;
          const winner = participants[winnerIdx];
          window.snackAudio.playFanfare();

          el.rouletteSubText.textContent = "운명의 주인공이 결정되었습니다!";
          el.rouletteWinnerName.textContent = `${winner.name}님 당첨!`;
          el.rouletteWinnerDetail.textContent = detailBuilder(winner);
          el.rouletteResultBox.classList.remove("hidden");

          el.rouletteActionBtn.disabled = false;
          el.rouletteActionBtn.textContent = "영수증 확인하기 →";
          el.rouletteActionBtn.onclick = () => {
            el.rouletteModal.classList.add("hidden");
            resolve(winner);
          };
        }
      }

      requestAnimationFrame(frame);
    });
  }

  // Receipt Rendering
  function renderReceipt(result, isShared = false) {
    state.lastResult = result;
    state.isSharedView = isShared;

    el.editorView.classList.add("hidden");
    el.receiptView.classList.remove("hidden");

    if (isShared) {
      el.sharedModeBanner.classList.remove("hidden");
      el.backToEditBtn.classList.add("hidden");
      el.rerollRouletteBtn.classList.add("hidden");
    } else {
      el.sharedModeBanner.classList.add("hidden");
      el.backToEditBtn.classList.remove("hidden");
      const canReroll =
        (result.remainder > 0 && result.remainderMode === "roulette") ||
        result.coffeeRoulette;
      el.rerollRouletteBtn.classList.toggle("hidden", !canReroll);
    }

    el.receiptDate.textContent = result.dateStr;
    el.receiptTotalAmount.textContent = formatWon(result.grandTotal);

    if (result.bankAccount) {
      el.receiptAccountBox.classList.remove("hidden");
      el.receiptAccountText.textContent = result.bankAccount;
    } else {
      el.receiptAccountBox.classList.add("hidden");
    }

    // Rounds
    el.receiptRoundsList.innerHTML = "";
    result.rounds.forEach((r) => {
      const li = document.createElement("li");
      li.className = "receipt-round-item";
      li.innerHTML = `
        <span>${escapeHtml(r.title)} <span class="receipt-round-meta">(${r.attendeeCount}명)</span></span>
        <strong>${formatWon(r.amount)}</strong>
      `;
      el.receiptRoundsList.appendChild(li);
    });

    // Members
    el.receiptMembersList.innerHTML = "";
    result.members.forEach((m) => {
      const li = document.createElement("li");
      const isWinner = m.isRemainderWinner || m.isCoffeeWinner;
      li.className = `receipt-member-row ${isWinner ? "is-winner" : ""}`;

      const badges = [];
      if (m.isOrganizer) badges.push("👑총무");
      if (m.isRemainderWinner) badges.push(`🎰자투리 +${formatWon(m.extraAmount)}`);
      if (m.isCoffeeWinner) badges.push("☕커피 당첨");
      if (result.remainder > 0 && result.remainderMode === "organizer" && m.isOrganizer) {
        badges.push(`😎자투리 +${formatWon(result.remainder)}`);
      }

      li.innerHTML = `
        <div class="member-row-left">
          <span class="member-row-name">${escapeHtml(m.name)} ${
            badges.length ? `<small>(${badges.join(" · ")})</small>` : ""
          }</span>
          <span class="member-row-sub">${escapeHtml(m.roundsLabel)}</span>
        </div>
        <span class="member-row-amount">${formatWon(m.finalAmount)}</span>
      `;
      el.receiptMembersList.appendChild(li);
    });

    // Winner Badges Area
    el.receiptWinnersArea.innerHTML = "";
    const winnerBanners = [];
    if (result.remainder > 0 && result.remainderWinnerName) {
      winnerBanners.push(
        `🎰 [자투리 몰빵 당첨] ${escapeHtml(result.remainderWinnerName)}님 (${formatWon(
          result.remainder
        )} 추가 부담)`
      );
    }
    if (result.coffeeWinnerName) {
      winnerBanners.push(
        `☕ [내일 아침 커피/숙취해소제 당첨] ${escapeHtml(result.coffeeWinnerName)}님이 쏩니다!`
      );
    }

    if (winnerBanners.length > 0) {
      el.receiptWinnersArea.classList.remove("hidden");
      winnerBanners.forEach((text) => {
        const div = document.createElement("div");
        div.className = "winner-banner";
        div.textContent = text;
        el.receiptWinnersArea.appendChild(div);
      });
    } else {
      el.receiptWinnersArea.classList.add("hidden");
    }

    window.snackAudio.playStamp();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Generate Settlement Flow (with optional Roulette)
  async function runSettlementFlow() {
    const preview = calculateSettlement();
    if (preview.grandTotal <= 0) {
      showToast("차수별 금액을 입력해 주세요!");
      return;
    }

    let remainderWinnerId = null;
    let coffeeWinnerId = null;

    if (preview.remainder > 0 && state.remainderMode === "roulette") {
      const winner = await spinRoulette({
        badge: "🎰 자투리 몰빵 룰렛",
        title: `자투리 ${formatWon(preview.remainder)}의 주인공은?`,
        detailBuilder: () => `자투리 ${formatWon(preview.remainder)} 추가 부담 당첨!`,
        participants: state.members,
      });
      remainderWinnerId = winner.id;
    }

    if (state.coffeeRoulette) {
      const coffeeWinner = await spinRoulette({
        badge: "☕ 보너스 내기 룰렛",
        title: "내일 아침 커피/숙취해소제 쏠 사람은?",
        detailBuilder: () => "내일 아침 커피 한 잔 쏘기 당첨! ☕",
        participants: state.members,
      });
      coffeeWinnerId = coffeeWinner.id;
    }

    const finalResult = calculateSettlement(remainderWinnerId, coffeeWinnerId);
    renderReceipt(finalResult, false);
  }

  // Build KakaoTalk Share Text
  function buildKakaoText(res) {
    const roundsSummary = res.rounds
      .map((r) => `${r.title} ${r.amount.toLocaleString("ko-KR")}원`)
      .join(" / ");

    const lines = [
      "🧾 [오늘의 회식 정산 영수증]",
      "총무가 1초 만에 계산했습니다!",
      "",
      `💰 총 결제액: ${formatWon(res.grandTotal)} (${roundsSummary})`,
    ];

    if (res.bankAccount) {
      lines.push(`🏦 입금 계좌: ${res.bankAccount}`);
    }

    lines.push("", "👤 개인별 입금액");

    res.members.forEach((m) => {
      if (m.finalAmount === 0 && m.roundsLabel === "불참") {
        lines.push(`• ${m.name} (불참): 0원`);
        return;
      }
      let extraDesc = "";
      if (m.isRemainderWinner) {
        extraDesc = ` (${formatWon(m.baseAmount)} + 🎰자투리 ${formatWon(m.extraAmount)})`;
      } else if (res.remainder > 0 && res.remainderMode === "organizer" && m.isOrganizer) {
        extraDesc = ` (😎총무 자투리 ${formatWon(res.remainder)} 포함)`;
      }
      const coffeeTag = m.isCoffeeWinner ? " ☕[커피 당첨]" : "";
      lines.push(`• ${m.name} (${m.roundsLabel}): ${formatWon(m.finalAmount)}${extraDesc}${coffeeTag}`);
    });

    if (res.coffeeWinnerName) {
      lines.push("", `🎉 보너스 내기: ${res.coffeeWinnerName}님 내일 아침 커피 당첨!`);
    }

    lines.push("", "👉 나도 회식 정산 & 커피 내기 돌리기: https://www.ksnackgames.com/nbbang");
    return lines.join("\n");
  }

  async function copyToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(successMsg);
    }
  }

  // Bind UI Events
  function bindEvents() {
    // Sound toggle
    el.soundToggleBtn.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      window.snackAudio.setEnabled(state.soundEnabled);
      el.soundToggleBtn.textContent = state.soundEnabled ? "🔊" : "🔇";
      try {
        localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, String(state.soundEnabled));
      } catch {}
      showToast(state.soundEnabled ? "효과음 켜짐" : "효과음 꺼짐");
    });

    el.resetAllBtn.addEventListener("click", resetToEmpty);

    // Presets
    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.preset;
        if (type === "default4") {
          setMembersByNames(["김대리", "박과장", "이주임", "최사원"]);
          showToast("4인 기본 멤버 적용!");
        } else if (type === "team6") {
          setMembersByNames(["김팀장", "이과장", "박대리", "정주임", "최사원", "한인턴"]);
          showToast("우리 팀 6인 적용!");
        } else if (type === "recent") {
          loadRecentMembers();
        }
      });
    });

    el.addMemberBtn.addEventListener("click", addMembersFromInput);
    el.memberInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addMembersFromInput();
      }
    });

    el.addRoundBtn.addEventListener("click", addRound);

    // Rounding unit segmented control
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.roundingUnit = Number(btn.dataset.unit);
        updateLiveSummary();
      });
    });

    // Remainder mode cards
    document.querySelectorAll(".mode-card").forEach((card) => {
      card.addEventListener("click", () => {
        document.querySelectorAll(".mode-card").forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
        state.remainderMode = card.dataset.remainderMode;
        updateLiveSummary();
      });
    });

    el.coffeeRouletteToggle.addEventListener("change", (e) => {
      state.coffeeRoulette = e.target.checked;
    });

    el.bankAccountInput.addEventListener("input", (e) => {
      state.bankAccount = e.target.value;
      try {
        localStorage.setItem(STORAGE_KEYS.BANK_ACCOUNT, state.bankAccount);
      } catch {}
    });

    el.generateReceiptBtn.addEventListener("click", runSettlementFlow);
    el.rerollRouletteBtn.addEventListener("click", runSettlementFlow);

    el.backToEditBtn.addEventListener("click", () => {
      el.receiptView.classList.add("hidden");
      el.editorView.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    el.createNewFromSharedBtn.addEventListener("click", () => {
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, "", cleanUrl);
      el.receiptView.classList.add("hidden");
      el.sharedModeBanner.classList.add("hidden");
      el.editorView.classList.remove("hidden");
      loadDefaultSample();
      renderAll();
    });

    el.copyKakaoBtn.addEventListener("click", () => {
      if (!state.lastResult) return;
      const text = buildKakaoText(state.lastResult);
      copyToClipboard(text, "📋 단톡방용 영수증이 복사되었습니다!");
    });

    el.copyLinkBtn.addEventListener("click", () => {
      if (!state.lastResult) return;
      const token = encodeShareData(state.lastResult);
      const shareUrl = `${window.location.origin}${window.location.pathname}?data=${token}`;
      copyToClipboard(shareUrl, "🔗 영수증 공유 링크가 복사되었습니다!");
    });
  }

  // Bootstrap
  function init() {
    try {
      const savedBank = localStorage.getItem(STORAGE_KEYS.BANK_ACCOUNT);
      if (savedBank) {
        state.bankAccount = savedBank;
        el.bankAccountInput.value = savedBank;
      }
      const savedSound = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED);
      if (savedSound === "false") {
        state.soundEnabled = false;
        window.snackAudio.setEnabled(false);
        el.soundToggleBtn.textContent = "🔇";
      }
    } catch {}

    bindEvents();

    // Check URL ?data=... for shared receipt
    const params = new URLSearchParams(window.location.search);
    const sharedToken = params.get("data");
    if (sharedToken) {
      const decoded = decodeShareData(sharedToken);
      if (decoded && Array.isArray(decoded.members)) {
        renderReceipt(decoded, true);
        return;
      }
    }

    loadDefaultSample();
    renderAll();
  }

  init();
})();
