(() => {
  "use strict";

  const STORAGE_KEY = "ksnack_char_counter_v1";

  const state = {
    activeSlot: 0,
    slots: ["", "", ""],
    target: 1000,
    basis: "with", // "with" | "without"
    byteMode: "utf8", // "utf8" (3B) | "euckr" (2B)
    includeNewline: true,
    undoStack: []
  };

  // Elements
  const textInput = document.getElementById("textInput");
  const withSpaceCount = document.getElementById("withSpaceCount");
  const withSpaceByte = document.getElementById("withSpaceByte");
  const withoutSpaceCount = document.getElementById("withoutSpaceCount");
  const withoutSpaceByte = document.getElementById("withoutSpaceByte");
  const wordCount = document.getElementById("wordCount");
  const lineCount = document.getElementById("lineCount");
  const readTime = document.getElementById("readTime");

  const byteModeBtn = document.getElementById("byteModeBtn");
  const byteModeLabel = document.getElementById("byteModeLabel");
  const toggleHint = byteModeBtn.querySelector(".toggle-hint");

  const goalStatusText = document.getElementById("goalStatusText");
  const goalPercentText = document.getElementById("goalPercentText");
  const goalProgressBar = document.getElementById("goalProgressBar");
  const goalProgressFill = document.getElementById("goalProgressFill");

  const witBadge = document.getElementById("witBadge");
  const witText = document.getElementById("witText");
  const saveStatusBadge = document.getElementById("saveStatusBadge");

  const customTargetInput = document.getElementById("customTargetInput");
  const includeNewlineCheck = document.getElementById("includeNewlineCheck");

  const cleanNewlineBtn = document.getElementById("cleanNewlineBtn");
  const cleanSpaceBtn = document.getElementById("cleanSpaceBtn");
  const undoBtn = document.getElementById("undoBtn");
  const copyTextBtn = document.getElementById("copyTextBtn");
  const copySummaryBtn = document.getElementById("copySummaryBtn");
  const clearAllBtn = document.getElementById("clearAllBtn");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2200);
  }

  function calcBytes(str, mode) {
    if (!str) return 0;
    if (mode === "utf8") {
      return new TextEncoder().encode(str).length;
    }
    // EUC-KR / MS949 approximation: ASCII 1 byte, non-ASCII (Korean/CJK/etc.) 2 bytes
    let bytes = 0;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff) {
        // Surrogate pair (emoji)
        bytes += 2;
        i++;
      } else if (code <= 0x7f) {
        bytes += 1;
      } else {
        bytes += 2;
      }
    }
    return bytes;
  }

  function formatNumber(n) {
    return n.toLocaleString("ko-KR");
  }

  function analyzeText(raw) {
    const normalized = raw.replace(/\r\n/g, "\n");
    const baseText = state.includeNewline
      ? normalized
      : normalized.replace(/\n/g, "");

    const withSpaces = baseText.length;
    const withoutSpacesStr = baseText.replace(/\s/g, "");
    const withoutSpaces = withoutSpacesStr.length;

    const withBytes = calcBytes(baseText, state.byteMode);
    const withoutBytes = calcBytes(withoutSpacesStr, state.byteMode);

    const trimmed = normalized.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = normalized.length === 0 ? 0 : normalized.split("\n").length;

    // Average Korean reading speed ~500 chars/min
    const readSec = Math.ceil((withoutSpaces / 500) * 60);
    const readLabel =
      readSec === 0
        ? "0초"
        : readSec < 60
        ? `${readSec}초`
        : `${Math.floor(readSec / 60)}분 ${readSec % 60}초`;

    return {
      withSpaces,
      withoutSpaces,
      withBytes,
      withoutBytes,
      words,
      lines,
      readLabel
    };
  }

  function updateUI() {
    const raw = textInput.value;
    const stats = analyzeText(raw);

    withSpaceCount.textContent = formatNumber(stats.withSpaces);
    withSpaceByte.textContent = `${formatNumber(stats.withBytes)} Byte`;
    withoutSpaceCount.textContent = formatNumber(stats.withoutSpaces);
    withoutSpaceByte.textContent = `${formatNumber(stats.withoutBytes)} Byte`;
    wordCount.textContent = formatNumber(stats.words);
    lineCount.textContent = formatNumber(stats.lines);
    readTime.textContent = stats.readLabel;

    // Goal progress
    const current =
      state.basis === "with" ? stats.withSpaces : stats.withoutSpaces;
    const target = Math.max(1, Number(state.target) || 1000);
    const ratio = current / target;
    const pct = Math.round(ratio * 100);
    const fillPct = Math.min(100, Math.max(0, pct));

    goalProgressFill.style.width = `${fillPct}%`;
    goalProgressBar.setAttribute("aria-valuenow", String(fillPct));
    goalPercentText.textContent = `${pct}%`;

    goalProgressFill.classList.remove("is-success", "is-over");
    goalStatusText.classList.remove("is-success", "is-over");
    witBadge.classList.remove(
      "state-idle",
      "state-progress",
      "state-success",
      "state-over"
    );

    const diff = target - current;

    if (current === 0) {
      goalStatusText.textContent = `목표 ${formatNumber(target)}자까지 ${formatNumber(target)}자 남았습니다`;
      witBadge.classList.add("state-idle");
      witText.textContent = "첫 문장만 쓰면 반은 끝난 겁니다. 화이팅! 💪";
    } else if (current > target) {
      const over = current - target;
      goalStatusText.textContent = `목표(${formatNumber(target)}자)보다 ${formatNumber(over)}자 초과했습니다!`;
      goalStatusText.classList.add("is-over");
      goalProgressFill.classList.add("is-over");
      witBadge.classList.add("state-over");
      witText.textContent = "투머치토커 경보! 인사담당자가 스크롤을 내립니다 🚨";
    } else if (ratio >= 0.9) {
      goalStatusText.textContent =
        diff === 0
          ? `목표 ${formatNumber(target)}자 딱 맞췄습니다!`
          : `${formatNumber(target)}자까지 ${formatNumber(diff)}자 남았습니다!`;
      goalStatusText.classList.add("is-success");
      goalProgressFill.classList.add("is-success");
      witBadge.classList.add("state-success");
      witText.textContent =
        ratio >= 0.95
          ? "완벽한 분량! 서류 광탈은 면했습니다 🎉"
          : "거의 다 왔습니다! 마무리 한 줄로 쐐기를 박으세요 🔥";
    } else if (ratio >= 0.3) {
      goalStatusText.textContent = `${formatNumber(target)}자까지 ${formatNumber(diff)}자 남았습니다`;
      witBadge.classList.add("state-progress");
      witText.textContent = "내용이 차오르고 있어요! 두괄식 잊지 마세요 ✍️";
    } else {
      goalStatusText.textContent = `${formatNumber(target)}자까지 ${formatNumber(diff)}자 남았습니다`;
      witBadge.classList.add("state-progress");
      witText.textContent = "시동 거는 중... 아직 인사담당자가 하품하고 있습니다 🥱";
    }

    undoBtn.disabled = state.undoStack.length === 0;
  }

  function saveState() {
    state.slots[state.activeSlot] = textInput.value;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          activeSlot: state.activeSlot,
          slots: state.slots,
          target: state.target,
          basis: state.basis,
          byteMode: state.byteMode,
          includeNewline: state.includeNewline
        })
      );
      saveStatusBadge.textContent = "💾 자동저장됨";
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.slots) && parsed.slots.length === 3) {
        state.slots = parsed.slots.map((s) => String(s || ""));
      }
      if (typeof parsed.activeSlot === "number" && parsed.activeSlot >= 0 && parsed.activeSlot < 3) {
        state.activeSlot = parsed.activeSlot;
      }
      if (typeof parsed.target === "number" && parsed.target > 0) {
        state.target = parsed.target;
      }
      if (parsed.basis === "with" || parsed.basis === "without") {
        state.basis = parsed.basis;
      }
      if (parsed.byteMode === "utf8" || parsed.byteMode === "euckr") {
        state.byteMode = parsed.byteMode;
      }
      if (typeof parsed.includeNewline === "boolean") {
        state.includeNewline = parsed.includeNewline;
      }
    } catch {
      // Ignore corrupted state
    }
  }

  function syncControlsFromState() {
    textInput.value = state.slots[state.activeSlot] || "";
    includeNewlineCheck.checked = state.includeNewline;

    if (state.byteMode === "utf8") {
      byteModeLabel.textContent = "3Byte";
      toggleHint.textContent = "(UTF-8)";
    } else {
      byteModeLabel.textContent = "2Byte";
      toggleHint.textContent = "(EUC-KR)";
    }

    document.querySelectorAll(".basis-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.basis === state.basis);
    });

    let matchedPreset = false;
    document.querySelectorAll(".preset-btn").forEach((btn) => {
      const isMatch = Number(btn.dataset.target) === state.target;
      btn.classList.toggle("active", isMatch);
      if (isMatch) matchedPreset = true;
    });
    customTargetInput.value = matchedPreset ? "" : String(state.target);

    document.querySelectorAll(".slot-tab").forEach((tab) => {
      const idx = Number(tab.dataset.slot);
      const isActive = idx === state.activeSlot;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });
  }

  function pushUndo() {
    state.undoStack.push(textInput.value);
    if (state.undoStack.length > 20) {
      state.undoStack.shift();
    }
  }

  // Event Listeners
  textInput.addEventListener("input", () => {
    saveStatusBadge.textContent = "✏️ 입력 중...";
    updateUI();
    saveState();
  });

  byteModeBtn.addEventListener("click", () => {
    state.byteMode = state.byteMode === "utf8" ? "euckr" : "utf8";
    syncControlsFromState();
    updateUI();
    saveState();
    showToast(
      state.byteMode === "utf8"
        ? "UTF-8 (한글 3Byte) 기준으로 전환되었습니다"
        : "EUC-KR (한글 2Byte) 기준으로 전환되었습니다"
    );
  });

  includeNewlineCheck.addEventListener("change", () => {
    state.includeNewline = includeNewlineCheck.checked;
    updateUI();
    saveState();
  });

  document.querySelectorAll(".basis-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.basis = btn.dataset.basis;
      syncControlsFromState();
      updateUI();
      saveState();
    });
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.target = Number(btn.dataset.target);
      syncControlsFromState();
      updateUI();
      saveState();
    });
  });

  customTargetInput.addEventListener("input", () => {
    const val = parseInt(customTargetInput.value, 10);
    if (val > 0) {
      state.target = val;
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      updateUI();
      saveState();
    }
  });

  document.querySelectorAll(".slot-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.slots[state.activeSlot] = textInput.value;
      state.activeSlot = Number(tab.dataset.slot);
      state.undoStack = [];
      syncControlsFromState();
      updateUI();
      saveState();
    });
  });

  cleanNewlineBtn.addEventListener("click", () => {
    if (!textInput.value) return showToast("정리할 텍스트가 없습니다");
    pushUndo();
    textInput.value = textInput.value.replace(/\r?\n+/g, " ").replace(/ {2,}/g, " ").trim();
    updateUI();
    saveState();
    showToast("줄바꿈을 깔끔하게 정리했습니다 ✨");
  });

  cleanSpaceBtn.addEventListener("click", () => {
    if (!textInput.value) return showToast("정리할 텍스트가 없습니다");
    pushUndo();
    textInput.value = textInput.value
      .replace(/[^\S\r\n]{2,}/g, " ")
      .replace(/^[^\S\r\n]+|[^\S\r\n]+$/gm, "");
    updateUI();
    saveState();
    showToast("이중 공백을 한 칸으로 정리했습니다 ✨");
  });

  undoBtn.addEventListener("click", () => {
    if (state.undoStack.length === 0) return;
    textInput.value = state.undoStack.pop();
    updateUI();
    saveState();
    showToast("직전 상태로 되돌렸습니다 ↩");
  });

  copyTextBtn.addEventListener("click", async () => {
    if (!textInput.value) return showToast("복사할 텍스트가 없습니다");
    try {
      await navigator.clipboard.writeText(textInput.value);
      const stats = analyzeText(textInput.value);
      showToast(`복사 완료! (공백 포함 ${formatNumber(stats.withSpaces)}자)`);
    } catch {
      textInput.select();
      document.execCommand("copy");
      showToast("텍스트를 복사했습니다 📋");
    }
  });

  copySummaryBtn.addEventListener("click", async () => {
    const stats = analyzeText(textInput.value);
    const modeLabel = state.byteMode === "utf8" ? "UTF-8(3B)" : "EUC-KR(2B)";
    const summary = `[글자수 판독 결과]\n• 공백 포함: ${formatNumber(stats.withSpaces)}자 (${formatNumber(stats.withBytes)} Byte)\n• 공백 제외: ${formatNumber(stats.withoutSpaces)}자 (${formatNumber(stats.withoutBytes)} Byte)\n• 단어 ${formatNumber(stats.words)}개 / ${formatNumber(stats.lines)}줄 (${modeLabel})\n👉 ksnackgames.com/tools/char-counter`;
    try {
      await navigator.clipboard.writeText(summary);
      showToast("글자수 요약 결과를 복사했습니다 📊");
    } catch {
      showToast("복사에 실패했습니다");
    }
  });

  clearAllBtn.addEventListener("click", () => {
    if (!textInput.value) return;
    pushUndo();
    textInput.value = "";
    updateUI();
    saveState();
    showToast("현재 문항을 초기화했습니다 (되돌리기 가능)");
  });

  // Init
  loadState();
  syncControlsFromState();
  updateUI();
})();
