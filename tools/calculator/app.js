(() => {
  "use strict";

  const STORAGE_HISTORY_KEY = "ksnack_calc_history_v1";
  const STORAGE_MEM_KEY = "ksnack_calc_mem_v1";
  const STORAGE_SOUND_KEY = "ksnack_calc_sound_v1";
  const MAX_HISTORY = 40;

  // --- State ---
  let expression = "0";
  let lastFormula = "";
  let justEvaluated = false;
  let memoryVal = loadNumber(STORAGE_MEM_KEY, 0);
  let soundEnabled = localStorage.getItem(STORAGE_SOUND_KEY) === "1";
  let historyItems = loadHistory();
  let selectedIds = new Set();
  let vatMode = "fromTotal"; // "fromTotal" | "fromSupply"
  let unitCategory = "area"; // "area" | "length" | "weight" | "temp"
  let audioCtx = null;

  // --- DOM Elements ---
  const modeTabs = document.querySelectorAll(".mode-tab");
  const panels = {
    basic: document.getElementById("panel-basic"),
    salary: document.getElementById("panel-salary"),
    loan: document.getElementById("panel-loan"),
    percent: document.getElementById("panel-percent"),
    tax: document.getElementById("panel-tax"),
    unit: document.getElementById("panel-unit"),
  };

  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const memoryIndicator = document.getElementById("memoryIndicator");
  const copyResultTrigger = document.getElementById("copyResultTrigger");
  const copyHintBadge = document.getElementById("copyHintBadge");
  const lastFormulaLabel = document.getElementById("lastFormulaLabel");
  const expressionDisplay = document.getElementById("expressionDisplay");
  const liveResultDisplay = document.getElementById("liveResultDisplay");
  const koreanUnitDisplay = document.getElementById("koreanUnitDisplay");

  const historyList = document.getElementById("historyList");
  const copyHistoryBtn = document.getElementById("copyHistoryBtn");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const selectedSumBar = document.getElementById("selectedSumBar");
  const selectedCountEl = document.getElementById("selectedCount");
  const selectedSumValueEl = document.getElementById("selectedSumValue");
  const copySelectedSumBtn = document.getElementById("copySelectedSumBtn");
  const toastEl = document.getElementById("toast");

  // --- Utilities ---
  function loadNumber(key, fallback) {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(historyItems.slice(0, MAX_HISTORY)));
    } catch {
      // Ignore storage quota errors
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 1800);
  }

  function triggerHaptic() {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(8);
    }
  }

  function playClickSound(isEq = false) {
    triggerHaptic();
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isEq ? 740 : 520, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    } catch {
      // Audio playback not critical
    }
  }

  function cleanFloat(num) {
    if (!Number.isFinite(num)) return NaN;
    if (Math.abs(num) < 1e-12) return 0;
    return Number(num.toPrecision(12));
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) return "오류";
    const cleaned = cleanFloat(num);
    const str = String(cleaned);
    if (str.includes("e") || str.includes("E")) {
      return str;
    }
    const [intPart, decPart] = str.split(".");
    const formattedInt = Number(intPart).toLocaleString("ko-KR");
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  }

  function formatKoreanUnit(num) {
    if (!Number.isFinite(num)) return "계산 불가";
    const cleaned = cleanFloat(num);
    if (cleaned === 0) return "영";
    const sign = cleaned < 0 ? "마이너스 " : "";
    const abs = Math.abs(cleaned);
    const intVal = Math.floor(abs);
    if (intVal === 0) return `${sign}0.${String(abs).split(".")[1] || "0"}`;

    const units = [
      { v: 1e12, label: "조" },
      { v: 1e8, label: "억" },
      { v: 1e4, label: "만" },
    ];

    let rem = intVal;
    const parts = [];
    for (const u of units) {
      if (rem >= u.v) {
        const q = Math.floor(rem / u.v);
        parts.push(`${q.toLocaleString("ko-KR")}${u.label}`);
        rem %= u.v;
      }
    }
    if (rem > 0 || parts.length === 0) {
      parts.push(rem.toLocaleString("ko-KR"));
    }
    return sign + parts.join(" ");
  }

  // --- Safe Expression Parser (Recursive Descent) ---
  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    const s = expr.replace(/\s+/g, "");
    while (i < s.length) {
      const ch = s[i];
      if ((ch >= "0" && ch <= "9") || ch === ".") {
        let numStr = "";
        let dotCount = 0;
        while (i < s.length && ((s[i] >= "0" && s[i] <= "9") || s[i] === ".")) {
          if (s[i] === ".") dotCount++;
          if (dotCount > 1) throw new Error("Invalid number");
          numStr += s[i];
          i++;
        }
        const val = Number(numStr);
        if (!Number.isFinite(val)) throw new Error("Invalid number");
        tokens.push({ type: "NUM", value: val });
      } else if ("+-*/×÷()%".includes(ch)) {
        const norm = ch === "×" ? "*" : ch === "÷" ? "/" : ch;
        tokens.push({ type: "OP", value: norm });
        i++;
      } else {
        throw new Error("Unexpected char");
      }
    }
    return tokens;
  }

  function evaluateExpression(expr) {
    if (!expr || expr === "-") return 0;
    let trimmed = expr.replace(/[+\-*/×÷.(]+$/, "");
    if (!trimmed) return 0;

    const openCount = (trimmed.match(/\(/g) || []).length;
    const closeCount = (trimmed.match(/\)/g) || []).length;
    if (openCount > closeCount) {
      trimmed += ")".repeat(openCount - closeCount);
    }

    const tokens = tokenize(trimmed);
    if (tokens.length === 0) return 0;

    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseAddSub() {
      let left = parseMulDiv();
      while (peek() && peek().type === "OP" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseMulDiv() {
      let left = parseUnary();
      while (peek() && peek().type === "OP" && (peek().value === "*" || peek().value === "/")) {
        const op = consume().value;
        const right = parseUnary();
        if (op === "/") {
          if (right === 0) throw new Error("Division by zero");
          left = left / right;
        } else {
          left = left * right;
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === "OP" && (peek().value === "+" || peek().value === "-")) {
        const op = consume().value;
        const val = parseUnary();
        return op === "-" ? -val : val;
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && peek().type === "OP" && peek().value === "%") {
        consume();
        val = val * 0.01;
      }
      return val;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error("Unexpected end");
      if (tok.type === "NUM") {
        consume();
        return tok.value;
      }
      if (tok.type === "OP" && tok.value === "(") {
        consume();
        const val = parseAddSub();
        if (!peek() || peek().value !== ")") throw new Error("Missing )");
        consume();
        return val;
      }
      throw new Error("Syntax error");
    }

    const result = parseAddSub();
    if (pos < tokens.length) throw new Error("Trailing tokens");
    return cleanFloat(result);
  }

  function formatExpressionForDisplay(expr) {
    return expr.replace(/\*/g, "×").replace(/\//g, "÷");
  }

  // --- Calculator Actions ---
  function updateDisplay() {
    expressionDisplay.textContent = formatExpressionForDisplay(expression);
    lastFormulaLabel.textContent = lastFormula;
    liveResultDisplay.classList.remove("is-error");

    try {
      const val = evaluateExpression(expression);
      liveResultDisplay.textContent = formatNumber(val);
      koreanUnitDisplay.textContent = formatKoreanUnit(val);
    } catch (err) {
      liveResultDisplay.classList.add("is-error");
      liveResultDisplay.textContent = err.message === "Division by zero" ? "0으로 나눌 수 없음" : "수식 확인";
      koreanUnitDisplay.textContent = "";
    }
  }

  function appendDigit(d) {
    if (justEvaluated) {
      expression = d === "." ? "0." : d === "00" ? "0" : d;
      justEvaluated = false;
      updateDisplay();
      return;
    }
    if (expression === "0" && d !== ".") {
      expression = d === "00" ? "0" : d;
    } else {
      if (d === ".") {
        const lastSegment = expression.split(/[+\-×÷*/()%]/).pop() || "";
        if (lastSegment.includes(".")) return;
        if (lastSegment === "") {
          expression += "0.";
          updateDisplay();
          return;
        }
      }
      const lastChar = expression.slice(-1);
      if (lastChar === ")" || lastChar === "%") {
        expression += "×" + (d === "00" ? "0" : d);
      } else {
        expression += d;
      }
    }
    updateDisplay();
  }

  function appendOperator(op) {
    justEvaluated = false;
    const lastChar = expression.slice(-1);
    if ("+-×÷*/".includes(lastChar)) {
      expression = expression.slice(0, -1) + op;
    } else if (lastChar === "(") {
      if (op === "-") expression += "-";
    } else {
      expression += op;
    }
    updateDisplay();
  }

  function toggleParenthesis() {
    justEvaluated = false;
    const openCount = (expression.match(/\(/g) || []).length;
    const closeCount = (expression.match(/\)/g) || []).length;
    const lastChar = expression.slice(-1);

    if (expression === "0") {
      expression = "(";
    } else if (openCount > closeCount && (/\d/.test(lastChar) || lastChar === ")" || lastChar === "%")) {
      expression += ")";
    } else if (/\d/.test(lastChar) || lastChar === ")" || lastChar === "%") {
      expression += "×(";
    } else {
      expression += "(";
    }
    updateDisplay();
  }

  function appendPercent() {
    justEvaluated = false;
    const lastChar = expression.slice(-1);
    if (/\d/.test(lastChar) || lastChar === ")") {
      expression += "%";
      updateDisplay();
    }
  }

  function handleBackspace() {
    if (justEvaluated) {
      justEvaluated = false;
    }
    if (expression.length <= 1) {
      expression = "0";
    } else {
      expression = expression.slice(0, -1);
    }
    updateDisplay();
  }

  function handleClear() {
    expression = "0";
    lastFormula = "";
    justEvaluated = false;
    updateDisplay();
  }

  function commitEvaluation() {
    try {
      const val = evaluateExpression(expression);
      if (!Number.isFinite(val)) {
        showToast("계산할 수 없는 수식입니다.");
        return;
      }
      const prettyExpr = formatExpressionForDisplay(expression);
      lastFormula = `${prettyExpr} =`;

      const hasOperator = /[+\-×÷*/%()]/.test(expression);
      const top = historyItems[0];
      if (hasOperator && (!top || top.expr !== prettyExpr || top.result !== val)) {
        historyItems.unshift({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          expr: prettyExpr,
          result: val,
          memo: "",
        });
        if (historyItems.length > MAX_HISTORY) {
          historyItems = historyItems.slice(0, MAX_HISTORY);
        }
        saveHistory();
        renderHistory();
      }

      expression = String(val);
      justEvaluated = true;
      updateDisplay();
    } catch {
      showToast("수식을 다시 확인해 주세요.");
    }
  }

  function applyQuickOp(type) {
    try {
      const current = evaluateExpression(expression);
      let next = current;
      let label = "";
      if (type === "vat-add") {
        next = Math.round(current * 1.1);
        label = `${formatNumber(current)} + 부가세 10%`;
      } else if (type === "vat-sub") {
        next = Math.round(current / 1.1);
        label = `${formatNumber(current)} ÷ 1.1 (공급가)`;
      } else if (type === "tax-33") {
        next = Math.round(current * 0.967);
        label = `${formatNumber(current)} - 3.3% 실수령`;
      } else if (type === "round-100") {
        next = Math.floor(current / 100) * 100;
        label = `${formatNumber(current)} (100원 절사)`;
      } else if (type.startsWith("div-")) {
        const n = Number(type.split("-")[1]);
        if (!Number.isFinite(n) || n <= 0) return;
        next = cleanFloat(current / n);
        label = `${formatNumber(current)} ÷ ${n}명 (N빵)`;
      } else if (type.startsWith("disc-")) {
        const rate = Number(type.split("-")[1]);
        if (!Number.isFinite(rate)) return;
        next = cleanFloat(current * (1 - rate / 100));
        label = `${formatNumber(current)} - ${rate}% 할인`;
      } else {
        return;
      }

      historyItems.unshift({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        expr: label,
        result: next,
        memo: "",
      });
      saveHistory();
      renderHistory();

      lastFormula = `${label} =`;
      expression = String(next);
      justEvaluated = true;
      updateDisplay();
      playClickSound(true);
    } catch {
      showToast("먼저 숫자를 입력해 주세요.");
    }
  }

  // --- Memory Functions ---
  function updateMemoryUI() {
    if (memoryVal !== 0) {
      memoryIndicator.textContent = `M ${formatNumber(memoryVal)}`;
      memoryIndicator.classList.remove("hidden");
    } else {
      memoryIndicator.classList.add("hidden");
    }
    localStorage.setItem(STORAGE_MEM_KEY, String(memoryVal));
  }

  function handleMemory(action) {
    playClickSound();
    if (action === "MC") {
      memoryVal = 0;
      updateMemoryUI();
      showToast("메모리를 비웠습니다.");
      return;
    }
    if (action === "MR") {
      expression = String(memoryVal);
      justEvaluated = false;
      updateDisplay();
      return;
    }
    try {
      const current = evaluateExpression(expression);
      memoryVal = cleanFloat(memoryVal + current);
      updateMemoryUI();
      showToast(`메모리 저장: ${formatNumber(memoryVal)}`);
    } catch {
      showToast("유효한 숫자가 아닙니다.");
    }
  }

  // --- History Rendering ---
  function renderHistory() {
    if (historyItems.length === 0) {
      historyList.innerHTML = `<li class="history-empty"><code>=</code> 또는 <code>Enter</code>를 누르면 계산 기록이 자동 저장됩니다.</li>`;
      selectedIds.clear();
      updateSelectedSum();
      return;
    }

    historyList.innerHTML = "";
    const validIds = new Set(historyItems.map((h) => h.id));
    for (const id of [...selectedIds]) {
      if (!validIds.has(id)) selectedIds.delete(id);
    }

    historyItems.forEach((item) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "history-check";
      cb.checked = selectedIds.has(item.id);
      cb.setAttribute("aria-label", "합계 선택");
      cb.addEventListener("change", () => {
        if (cb.checked) selectedIds.add(item.id);
        else selectedIds.delete(item.id);
        updateSelectedSum();
      });

      const body = document.createElement("div");
      body.className = "history-body";
      body.title = "클릭하면 수식창에 불러옵니다";
      body.innerHTML = `
        <div class="history-expr">${escapeHtml(item.expr)} =</div>
        <div class="history-res">${formatNumber(item.result)}</div>
      `;
      body.addEventListener("click", () => {
        expression = String(item.result);
        lastFormula = `${item.expr} =`;
        justEvaluated = false;
        updateDisplay();
        switchMode("basic");
        showToast("결과값을 불러왔습니다.");
      });

      const memoInput = document.createElement("input");
      memoInput.type = "text";
      memoInput.className = "history-memo-input";
      memoInput.placeholder = "메모";
      memoInput.maxLength = 20;
      memoInput.value = item.memo || "";
      memoInput.setAttribute("aria-label", "계산 항목 메모");
      memoInput.addEventListener("input", () => {
        item.memo = memoInput.value;
        saveHistory();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "history-del-btn";
      delBtn.textContent = "×";
      delBtn.title = "이 항목 삭제";
      delBtn.setAttribute("aria-label", "기록 삭제");
      delBtn.addEventListener("click", () => {
        historyItems = historyItems.filter((h) => h.id !== item.id);
        selectedIds.delete(item.id);
        saveHistory();
        renderHistory();
      });

      li.appendChild(cb);
      li.appendChild(body);
      li.appendChild(memoInput);
      li.appendChild(delBtn);
      historyList.appendChild(li);
    });

    updateSelectedSum();
  }

  function updateSelectedSum() {
    if (selectedIds.size === 0) {
      selectedSumBar.classList.add("hidden");
      return;
    }
    let sum = 0;
    for (const item of historyItems) {
      if (selectedIds.has(item.id)) {
        sum += Number(item.result) || 0;
      }
    }
    selectedCountEl.textContent = String(selectedIds.size);
    selectedSumValueEl.textContent = formatNumber(cleanFloat(sum));
    selectedSumBar.classList.remove("hidden");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --- Mode Switching + Deep Link Sync ---
  function switchMode(mode, syncUrl = true) {
    if (!panels[mode]) mode = "basic";
    modeTabs.forEach((tab) => {
      const isTarget = tab.dataset.mode === mode;
      tab.classList.toggle("active", isTarget);
      tab.setAttribute("aria-selected", String(isTarget));
    });
    Object.entries(panels).forEach(([key, panel]) => {
      if (panel) panel.classList.toggle("hidden", key !== mode);
    });
    const isHub = document.documentElement.dataset.calcHub === "true";
    if (syncUrl && isHub && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      if (mode === "basic") url.searchParams.delete("mode");
      else url.searchParams.set("mode", mode);
      window.history.replaceState(null, "", url.toString());
    }
  }

  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      playClickSound();
      switchMode(tab.dataset.mode);
    });
  });

  // --- Keypad & Quick Buttons ---
  document.querySelectorAll(".key-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.key;
      playClickSound(key === "=");
      handleKeyInput(key);
    });
  });

  document.querySelectorAll(".mem-mini-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleMemory(btn.dataset.mem));
  });

  document.querySelectorAll(".quick-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.key) {
        playClickSound();
        handleKeyInput(btn.dataset.key);
      } else if (btn.dataset.quick) {
        applyQuickOp(btn.dataset.quick);
      }
    });
  });

  document.querySelectorAll(".sub-tool-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.subOp) {
        applyQuickOp(btn.dataset.subOp);
      }
    });
  });

  function handleKeyInput(key) {
    if (key === "AC") handleClear();
    else if (key === "()") toggleParenthesis();
    else if (key === "%") appendPercent();
    else if (key === "=") commitEvaluation();
    else if (key === "BACKSPACE") handleBackspace();
    else if (["+", "-", "×", "÷", "*", "/"].includes(key)) {
      appendOperator(key === "*" ? "×" : key === "/" ? "÷" : key);
    } else {
      appendDigit(key);
    }
  }

  // --- Keyboard & Paste Support ---
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (panels.basic.classList.contains("hidden")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let mappedKey = null;
    if (/^[0-9.]$/.test(e.key)) mappedKey = e.key;
    else if (e.key === "+") mappedKey = "+";
    else if (e.key === "-") mappedKey = "-";
    else if (e.key === "*") mappedKey = "×";
    else if (e.key === "/") {
      e.preventDefault();
      mappedKey = "÷";
    } else if (e.key === "%") mappedKey = "%";
    else if (e.key === "(" || e.key === ")") mappedKey = "()";
    else if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      mappedKey = "=";
    } else if (e.key === "Backspace") {
      e.preventDefault();
      mappedKey = "BACKSPACE";
    } else if (e.key === "Escape" || e.key === "Delete") {
      mappedKey = "AC";
    }

    if (mappedKey) {
      playClickSound(mappedKey === "=");
      handleKeyInput(mappedKey);
      const visualBtn = document.querySelector(`.key-btn[data-key="${CSS.escape(mappedKey)}"]`);
      if (visualBtn) {
        visualBtn.classList.add("kbd-active");
        setTimeout(() => visualBtn.classList.remove("kbd-active"), 110);
      }
    }
  });

  function applyPastedText(raw) {
    const cleaned = String(raw || "")
      .replace(/[,원₩\s]/g, "")
      .replace(/[xX*]/g, "×")
      .replace(/\//g, "÷")
      .replace(/[^0-9.+\-×÷()%]/g, "");
    if (!cleaned) {
      showToast("붙여넣을 수식이 없습니다.");
      return false;
    }
    try {
      evaluateExpression(cleaned);
      expression = cleaned;
      justEvaluated = false;
      updateDisplay();
      playClickSound();
      showToast("붙여넣은 수식을 입력했습니다.");
      return true;
    } catch {
      showToast("수식으로 인식할 수 없는 텍스트입니다.");
      return false;
    }
  }

  document.addEventListener("paste", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (panels.basic.classList.contains("hidden")) return;
    const raw = (e.clipboardData && e.clipboardData.getData("text")) || "";
    if (!raw.trim()) return;
    e.preventDefault();
    applyPastedText(raw);
  });

  const pasteExprBtn = document.getElementById("pasteExprBtn");
  if (pasteExprBtn) {
    pasteExprBtn.addEventListener("click", async () => {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
        showToast("Ctrl+V로 수식을 붙여넣어 주세요.");
        return;
      }
      try {
        const text = await navigator.clipboard.readText();
        applyPastedText(text);
      } catch {
        showToast("클립보드 권한이 없어요. Ctrl+V를 이용해 주세요.");
      }
    });
  }

  // --- Sound Toggle ---
  function updateSoundUI() {
    soundToggleBtn.textContent = soundEnabled ? "🔊 효과음" : "🔇 무음";
    soundToggleBtn.classList.toggle("active", soundEnabled);
    soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
  }
  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem(STORAGE_SOUND_KEY, soundEnabled ? "1" : "0");
    updateSoundUI();
    if (soundEnabled) playClickSound(true);
  });

  // --- Copy Actions ---
  async function copyToClipboard(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
      return true;
    } catch {
      showToast("복사에 실패했습니다.");
      return false;
    }
  }

  let copyBadgeTimer = null;
  copyResultTrigger.addEventListener("click", async () => {
    const ok = await copyToClipboard(
      liveResultDisplay.textContent.replace(/,/g, ""),
      "결과값을 복사했습니다!"
    );
    if (ok) {
      copyHintBadge.textContent = "복사됨 ✓";
      copyHintBadge.classList.add("copied");
      clearTimeout(copyBadgeTimer);
      copyBadgeTimer = setTimeout(() => {
        copyHintBadge.textContent = "클릭 복사";
        copyHintBadge.classList.remove("copied");
      }, 1500);
    }
  });

  document.querySelectorAll(".mini-copy-btn[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (target) copyToClipboard(target.textContent, "계산 결과를 복사했습니다!");
    });
  });

  copySelectedSumBtn.addEventListener("click", () => {
    copyToClipboard(selectedSumValueEl.textContent.replace(/,/g, ""), "선택 합계를 복사했습니다!");
  });

  copyHistoryBtn.addEventListener("click", () => {
    if (historyItems.length === 0) {
      showToast("복사할 기록이 없습니다.");
      return;
    }
    const text = historyItems
      .map((it) => `${it.memo ? `[${it.memo}] ` : ""}${it.expr} = ${formatNumber(it.result)}`)
      .join("\n");
    copyToClipboard(text, "계산 기록 전체를 복사했습니다!");
  });

  clearHistoryBtn.addEventListener("click", () => {
    if (historyItems.length === 0) return;
    historyItems = [];
    selectedIds.clear();
    saveHistory();
    renderHistory();
    showToast("계산 기록을 비웠습니다.");
  });

  // --- PANEL 2: Percent Calculator ---
  const pct1Base = document.getElementById("pct1Base");
  const pct1Rate = document.getElementById("pct1Rate");
  const pct1Out = document.getElementById("pct1Out");

  const pct2Base = document.getElementById("pct2Base");
  const pct2Rate = document.getElementById("pct2Rate");
  const pct2Dir = document.getElementById("pct2Dir");
  const pct2DiffLabel = document.getElementById("pct2DiffLabel");
  const pct2Out = document.getElementById("pct2Out");

  const pct3A = document.getElementById("pct3A");
  const pct3B = document.getElementById("pct3B");
  const pct3ChangeOut = document.getElementById("pct3ChangeOut");
  const pct3ShareOut = document.getElementById("pct3ShareOut");

  function updatePercentCalculators() {
    const b1 = Number(pct1Base.value) || 0;
    const r1 = Number(pct1Rate.value) || 0;
    pct1Out.textContent = formatNumber(cleanFloat((b1 * r1) / 100));

    const b2 = Number(pct2Base.value) || 0;
    const r2 = Number(pct2Rate.value) || 0;
    const diff = cleanFloat((b2 * r2) / 100);
    const isUp = pct2Dir.value === "up";
    const final2 = cleanFloat(isUp ? b2 + diff : b2 - diff);
    pct2DiffLabel.textContent = `차액: ${isUp ? "+" : "-"}${formatNumber(diff)}`;
    pct2Out.textContent = formatNumber(final2);

    const a3 = Number(pct3A.value);
    const b3 = Number(pct3B.value);
    if (!a3) {
      pct3ChangeOut.textContent = "—";
      pct3ShareOut.textContent = "—";
    } else {
      const chg = cleanFloat(((b3 - a3) / a3) * 100);
      const share = cleanFloat((b3 / a3) * 100);
      pct3ChangeOut.textContent = `${chg > 0 ? "+" : ""}${formatNumber(chg)}%`;
      pct3ShareOut.textContent = `${formatNumber(share)}%`;
    }
  }

  [pct1Base, pct1Rate, pct2Base, pct2Rate, pct2Dir, pct3A, pct3B].forEach((el) => {
    el.addEventListener("input", updatePercentCalculators);
  });

  // --- PANEL 3: VAT & 3.3% Tax Calculator ---
  const vatModeBtns = document.querySelectorAll(".seg-btn[data-vat-mode]");
  const vatInputLabel = document.getElementById("vatInputLabel");
  const vatAmountInput = document.getElementById("vatAmountInput");
  const vatSupplyOut = document.getElementById("vatSupplyOut");
  const vatTaxOut = document.getElementById("vatTaxOut");
  const vatTotalOut = document.getElementById("vatTotalOut");
  const copyVatSummaryBtn = document.getElementById("copyVatSummaryBtn");

  const freelanceInput = document.getElementById("freelanceInput");
  const freeIncomeTaxOut = document.getElementById("freeIncomeTaxOut");
  const freeLocalTaxOut = document.getElementById("freeLocalTaxOut");
  const freeNetOut = document.getElementById("freeNetOut");

  function updateTaxCalculators() {
    const rawVat = Math.max(0, Number(vatAmountInput.value) || 0);
    let supply = 0;
    let vat = 0;
    let total = 0;
    if (vatMode === "fromTotal") {
      total = Math.round(rawVat);
      supply = Math.round(total / 1.1);
      vat = total - supply;
    } else {
      supply = Math.round(rawVat);
      vat = Math.round(supply * 0.1);
      total = supply + vat;
    }
    vatSupplyOut.textContent = `${formatNumber(supply)}원`;
    vatTaxOut.textContent = `${formatNumber(vat)}원`;
    vatTotalOut.textContent = `${formatNumber(total)}원`;

    const gross = Math.max(0, Number(freelanceInput.value) || 0);
    const incomeTax = Math.floor((gross * 0.03) / 10) * 10;
    const localTax = Math.floor((gross * 0.003) / 10) * 10;
    const net = gross - incomeTax - localTax;
    freeIncomeTaxOut.textContent = `${formatNumber(incomeTax)}원`;
    freeLocalTaxOut.textContent = `${formatNumber(localTax)}원`;
    freeNetOut.textContent = `${formatNumber(net)}원`;
  }

  vatModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      vatMode = btn.dataset.vatMode;
      vatModeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      vatInputLabel.textContent =
        vatMode === "fromTotal" ? "부가세 포함 합계금액 (원)" : "공급가액 (부가세 별도, 원)";
      updateTaxCalculators();
    });
  });

  document.querySelectorAll(".preset-chip[data-vat-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      vatAmountInput.value = chip.dataset.vatPreset;
      updateTaxCalculators();
    });
  });

  vatAmountInput.addEventListener("input", updateTaxCalculators);
  freelanceInput.addEventListener("input", updateTaxCalculators);

  copyVatSummaryBtn.addEventListener("click", () => {
    const text = `[부가세 계산 결과]\n- 공급가액: ${vatSupplyOut.textContent}\n- 부가세(10%): ${vatTaxOut.textContent}\n- 총 합계: ${vatTotalOut.textContent}`;
    copyToClipboard(text, "부가세 내역을 복사했습니다!");
  });

  // --- PANEL 4: Unit Converter ---
  const unitCatBtns = document.querySelectorAll(".seg-btn[data-unit-cat]");
  const unitLeftLabel = document.getElementById("unitLeftLabel");
  const unitRightLabel = document.getElementById("unitRightLabel");
  const unitLeftInput = document.getElementById("unitLeftInput");
  const unitRightInput = document.getElementById("unitRightInput");
  const unitQuickRef = document.getElementById("unitQuickRef");

  const UNIT_CONFIG = {
    area: {
      leftLabel: "평 (pyeong)",
      rightLabel: "제곱미터 (㎡)",
      defaultLeft: 32,
      toRight: (v) => v * 3.305785,
      toLeft: (v) => v / 3.305785,
      ref: "참고: 국민평형 84㎡ ≈ 25.4평 / 전용 59㎡ ≈ 17.8평 (1평 = 3.305785㎡)",
    },
    length: {
      leftLabel: "센티미터 (cm)",
      rightLabel: "인치 (inch)",
      defaultLeft: 100,
      toRight: (v) => v / 2.54,
      toLeft: (v) => v * 2.54,
      ref: "참고: 1인치 = 2.54cm / 27인치 모니터 대각선 ≈ 68.6cm",
    },
    weight: {
      leftLabel: "킬로그램 (kg)",
      rightLabel: "파운드 (lb)",
      defaultLeft: 70,
      toRight: (v) => v * 2.2046226,
      toLeft: (v) => v / 2.2046226,
      ref: "참고: 1lb ≈ 0.4536kg / 헬스 원판 45lb ≈ 20.4kg",
    },
    temp: {
      leftLabel: "섭씨 (℃)",
      rightLabel: "화씨 (℉)",
      defaultLeft: 25,
      toRight: (v) => (v * 9) / 5 + 32,
      toLeft: (v) => ((v - 32) * 5) / 9,
      ref: "참고: 0℃ = 32℉ / 체온 36.5℃ ≈ 97.7℉ / 100℃ = 212℉",
    },
  };

  function syncUnitFromLeft() {
    const cfg = UNIT_CONFIG[unitCategory];
    const v = Number(unitLeftInput.value);
    if (!Number.isFinite(v)) return;
    unitRightInput.value = String(Number(cfg.toRight(v).toFixed(2)));
  }

  function syncUnitFromRight() {
    const cfg = UNIT_CONFIG[unitCategory];
    const v = Number(unitRightInput.value);
    if (!Number.isFinite(v)) return;
    unitLeftInput.value = String(Number(cfg.toLeft(v).toFixed(2)));
  }

  unitCatBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      unitCategory = btn.dataset.unitCat;
      unitCatBtns.forEach((b) => b.classList.toggle("active", b === btn));
      const cfg = UNIT_CONFIG[unitCategory];
      unitLeftLabel.textContent = cfg.leftLabel;
      unitRightLabel.textContent = cfg.rightLabel;
      unitQuickRef.textContent = cfg.ref;
      unitLeftInput.value = String(cfg.defaultLeft);
      syncUnitFromLeft();
    });
  });

  unitLeftInput.addEventListener("input", syncUnitFromLeft);
  unitRightInput.addEventListener("input", syncUnitFromRight);

  // --- PANEL 5: Salary & Take-Home Pay Calculator (2026 Korean 4대보험 & 간이세액 근사) ---
  let salaryBasis = "annual"; // "annual" | "monthly"
  let severanceMode = "excluded"; // "excluded" | "included"
  const salaryBasisBtns = document.querySelectorAll(".seg-btn[data-salary-basis]");
  const salarySeveranceBtns = document.querySelectorAll(".seg-btn[data-salary-sev]");
  const salaryAmountInput = document.getElementById("salaryAmountInput");
  const salaryInputLabel = document.getElementById("salaryInputLabel");
  const salaryNonTaxInput = document.getElementById("salaryNonTaxInput");
  const salaryDepSelect = document.getElementById("salaryDepSelect");
  const salaryPresetBtns = document.querySelectorAll(".preset-chip[data-salary-preset]");

  const salNetMonthOut = document.getElementById("salNetMonthOut");
  const salNetYearOut = document.getElementById("salNetYearOut");
  const salGrossMonthOut = document.getElementById("salGrossMonthOut");
  const salPensionOut = document.getElementById("salPensionOut");
  const salHealthOut = document.getElementById("salHealthOut");
  const salCareOut = document.getElementById("salCareOut");
  const salEmpOut = document.getElementById("salEmpOut");
  const salIncomeTaxOut = document.getElementById("salIncomeTaxOut");
  const salLocalTaxOut = document.getElementById("salLocalTaxOut");
  const salTotalDedOut = document.getElementById("salTotalDedOut");
  const copySalarySummaryBtn = document.getElementById("copySalarySummaryBtn");

  function estimateMonthlyIncomeTax(taxableMonthly, dependents) {
    if (taxableMonthly <= 1060000) return 0;
    const annualTaxable = taxableMonthly * 12;
    let earnedDeduction = 0;
    if (annualTaxable <= 5000000) earnedDeduction = annualTaxable * 0.7;
    else if (annualTaxable <= 15000000) earnedDeduction = 3500000 + (annualTaxable - 5000000) * 0.4;
    else if (annualTaxable <= 45000000) earnedDeduction = 7500000 + (annualTaxable - 15000000) * 0.15;
    else if (annualTaxable <= 100000000) earnedDeduction = 12000000 + (annualTaxable - 45000000) * 0.05;
    else earnedDeduction = 14750000 + (annualTaxable - 100000000) * 0.02;

    const personalDeduction = Math.max(1, dependents) * 1500000;
    const pensionAndSpecial = Math.min(annualTaxable * 0.09, 4500000) + 1800000;
    const taxBase = Math.max(0, annualTaxable - earnedDeduction - personalDeduction - pensionAndSpecial);

    let calcTax = 0;
    if (taxBase <= 14000000) calcTax = taxBase * 0.06;
    else if (taxBase <= 50000000) calcTax = 840000 + (taxBase - 14000000) * 0.15;
    else if (taxBase <= 88000000) calcTax = 6240000 + (taxBase - 50000000) * 0.24;
    else if (taxBase <= 150000000) calcTax = 15360000 + (taxBase - 88000000) * 0.35;
    else if (taxBase <= 300000000) calcTax = 37060000 + (taxBase - 150000000) * 0.38;
    else calcTax = 94060000 + (taxBase - 300000000) * 0.4;

    const taxCredit = calcTax <= 1300000 ? calcTax * 0.55 : 715000 + (calcTax - 1300000) * 0.3;
    const cappedCredit = Math.min(taxCredit, annualTaxable <= 33000000 ? 740000 : annualTaxable <= 70000000 ? 660000 : 500000);
    const finalAnnualTax = Math.max(0, calcTax - cappedCredit);
    return Math.floor(finalAnnualTax / 12 / 10) * 10;
  }

  function updateSalaryCalculator() {
    if (!salaryAmountInput || !salNetMonthOut) return;
    const rawAmt = Math.max(0, Number(salaryAmountInput.value) || 0);
    const nonTax = Math.max(0, Number(salaryNonTaxInput?.value) || 0);
    const deps = Math.max(1, Number(salaryDepSelect?.value) || 1);

    const divisor = salaryBasis === "annual" ? (severanceMode === "included" ? 13 : 12) : 1;
    const grossMonth = Math.round(rawAmt / divisor);
    const taxableMonth = Math.max(0, grossMonth - nonTax);

    // 2026 4대보험 요율 (근로자 부담분)
    const pensionBase = Math.min(taxableMonth, 6170000);
    const pension = Math.floor((pensionBase * 0.045) / 10) * 10;
    const health = Math.floor((taxableMonth * 0.03545) / 10) * 10;
    const care = Math.floor((health * 0.1295) / 10) * 10;
    const employment = Math.floor((taxableMonth * 0.009) / 10) * 10;
    const incomeTax = estimateMonthlyIncomeTax(taxableMonth, deps);
    const localTax = Math.floor((incomeTax * 0.1) / 10) * 10;

    const totalDed = pension + health + care + employment + incomeTax + localTax;
    const netMonth = Math.max(0, grossMonth - totalDed);

    salGrossMonthOut.textContent = `${formatNumber(grossMonth)}원`;
    salPensionOut.textContent = `${formatNumber(pension)}원`;
    salHealthOut.textContent = `${formatNumber(health)}원`;
    salCareOut.textContent = `${formatNumber(care)}원`;
    salEmpOut.textContent = `${formatNumber(employment)}원`;
    salIncomeTaxOut.textContent = `${formatNumber(incomeTax)}원`;
    salLocalTaxOut.textContent = `${formatNumber(localTax)}원`;
    salTotalDedOut.textContent = `${formatNumber(totalDed)}원`;
    salNetMonthOut.textContent = `${formatNumber(netMonth)}원`;
    salNetYearOut.textContent = `${formatNumber(netMonth * 12)}원`;
  }

  salaryBasisBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      salaryBasis = btn.dataset.salaryBasis;
      salaryBasisBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (salaryInputLabel) {
        salaryInputLabel.textContent = salaryBasis === "annual" ? "세전 연봉 (원)" : "세전 월급 (원)";
      }
      if (salaryAmountInput) {
        salaryAmountInput.value = salaryBasis === "annual" ? "40000000" : "3500000";
      }
      updateSalaryCalculator();
    });
  });

  salarySeveranceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      severanceMode = btn.dataset.salarySev;
      salarySeveranceBtns.forEach((b) => b.classList.toggle("active", b === btn));
      updateSalaryCalculator();
    });
  });

  salaryPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!salaryAmountInput) return;
      salaryAmountInput.value = btn.dataset.salaryPreset;
      updateSalaryCalculator();
    });
  });

  if (salaryAmountInput) salaryAmountInput.addEventListener("input", updateSalaryCalculator);
  if (salaryNonTaxInput) salaryNonTaxInput.addEventListener("input", updateSalaryCalculator);
  if (salaryDepSelect) salaryDepSelect.addEventListener("change", updateSalaryCalculator);

  if (copySalarySummaryBtn) {
    copySalarySummaryBtn.addEventListener("click", () => {
      const text = `[2026 연봉·월급 실수령액]\n- 세전 월급: ${salGrossMonthOut.textContent}\n- 공제 합계: ${salTotalDedOut.textContent}\n- 월 예상 실수령액: ${salNetMonthOut.textContent}\n- 연 환산 실수령액: ${salNetYearOut.textContent}`;
      copyToClipboard(text, "실수령액 내역을 복사했습니다!");
    });
  }

  // --- PANEL 6: Loan & Savings Interest Calculator ---
  let loanProductType = "loan"; // "loan" | "savings" | "deposit"
  let loanRepayMethod = "equalPI"; // "equalPI" | "equalP" | "bullet"
  let savingsTaxType = "normal"; // "normal" | "prefer" | "exempt"

  const loanTypeBtns = document.querySelectorAll(".seg-btn[data-loan-type]");
  const loanMethodBtns = document.querySelectorAll(".seg-btn[data-loan-method]");
  const savingsTaxBtns = document.querySelectorAll(".seg-btn[data-savings-tax]");
  const loanMethodRow = document.getElementById("loanMethodRow");
  const savingsTaxRow = document.getElementById("savingsTaxRow");
  const loanPrincipalLabel = document.getElementById("loanPrincipalLabel");
  const loanPrincipalInput = document.getElementById("loanPrincipalInput");
  const loanRateInput = document.getElementById("loanRateInput");
  const loanMonthsInput = document.getElementById("loanMonthsInput");
  const loanPresetBtns = document.querySelectorAll(".preset-chip[data-loan-preset]");

  const loanMonthlyLabel = document.getElementById("loanMonthlyLabel");
  const loanMonthlyOut = document.getElementById("loanMonthlyOut");
  const loanInterestLabel = document.getElementById("loanInterestLabel");
  const loanInterestOut = document.getElementById("loanInterestOut");
  const loanTotalLabel = document.getElementById("loanTotalLabel");
  const loanTotalOut = document.getElementById("loanTotalOut");
  const copyLoanSummaryBtn = document.getElementById("copyLoanSummaryBtn");

  function updateLoanCalculator() {
    if (!loanPrincipalInput || !loanMonthlyOut) return;
    const principal = Math.max(0, Number(loanPrincipalInput.value) || 0);
    const annualRate = Math.max(0, Number(loanRateInput?.value) || 0) / 100;
    const months = Math.max(1, Math.round(Number(loanMonthsInput?.value) || 1));
    const r = annualRate / 12;

    if (loanProductType === "loan") {
      if (loanMethodRow) loanMethodRow.classList.remove("hidden");
      if (savingsTaxRow) savingsTaxRow.classList.add("hidden");
      if (loanInterestLabel) loanInterestLabel.textContent = "총 대출이자";
      if (loanTotalLabel) loanTotalLabel.textContent = "총 상환금액";

      if (loanRepayMethod === "equalPI") {
        let monthly = 0;
        if (r === 0) monthly = principal / months;
        else {
          const factor = Math.pow(1 + r, months);
          monthly = (principal * r * factor) / (factor - 1);
        }
        const total = Math.round(monthly * months);
        const totalInterest = Math.max(0, total - principal);
        if (loanMonthlyLabel) loanMonthlyLabel.textContent = "매월 상환액 (원리금균등)";
        loanMonthlyOut.textContent = `${formatNumber(Math.round(monthly))}원`;
        loanInterestOut.textContent = `${formatNumber(totalInterest)}원`;
        loanTotalOut.textContent = `${formatNumber(total)}원`;
      } else if (loanRepayMethod === "equalP") {
        const monthlyPrincipal = principal / months;
        const firstMonth = monthlyPrincipal + principal * r;
        const lastMonth = monthlyPrincipal + monthlyPrincipal * r;
        const totalInterest = principal * r * ((months + 1) / 2);
        const total = Math.round(principal + totalInterest);
        if (loanMonthlyLabel) loanMonthlyLabel.textContent = "첫달 → 마지막달 상환액";
        loanMonthlyOut.textContent = `${formatNumber(Math.round(firstMonth))}원 → ${formatNumber(Math.round(lastMonth))}원`;
        loanInterestOut.textContent = `${formatNumber(Math.round(totalInterest))}원`;
        loanTotalOut.textContent = `${formatNumber(total)}원`;
      } else {
        const monthlyInterest = principal * r;
        const totalInterest = Math.round(monthlyInterest * months);
        const total = Math.round(principal + totalInterest);
        if (loanMonthlyLabel) loanMonthlyLabel.textContent = "매월 납입 이자 (만기일시)";
        loanMonthlyOut.textContent = `${formatNumber(Math.round(monthlyInterest))}원`;
        loanInterestOut.textContent = `${formatNumber(totalInterest)}원`;
        loanTotalOut.textContent = `${formatNumber(total)}원`;
      }
    } else {
      if (loanMethodRow) loanMethodRow.classList.add("hidden");
      if (savingsTaxRow) savingsTaxRow.classList.remove("hidden");
      const taxRate = savingsTaxType === "normal" ? 0.154 : savingsTaxType === "prefer" ? 0.095 : 0;

      if (loanProductType === "savings") {
        const totalPrincipal = principal * months;
        const grossInterest = principal * r * ((months * (months + 1)) / 2);
        const netInterest = Math.round(grossInterest * (1 - taxRate));
        const maturity = Math.round(totalPrincipal + netInterest);
        if (loanMonthlyLabel) loanMonthlyLabel.textContent = "총 납입 원금";
        if (loanInterestLabel) loanInterestLabel.textContent = "세후 이자";
        if (loanTotalLabel) loanTotalLabel.textContent = "만기 예상 수령액";
        loanMonthlyOut.textContent = `${formatNumber(totalPrincipal)}원`;
        loanInterestOut.textContent = `${formatNumber(netInterest)}원`;
        loanTotalOut.textContent = `${formatNumber(maturity)}원`;
      } else {
        const grossInterest = principal * annualRate * (months / 12);
        const netInterest = Math.round(grossInterest * (1 - taxRate));
        const maturity = Math.round(principal + netInterest);
        if (loanMonthlyLabel) loanMonthlyLabel.textContent = "예치 원금";
        if (loanInterestLabel) loanInterestLabel.textContent = "세후 이자";
        if (loanTotalLabel) loanTotalLabel.textContent = "만기 예상 수령액";
        loanMonthlyOut.textContent = `${formatNumber(principal)}원`;
        loanInterestOut.textContent = `${formatNumber(netInterest)}원`;
        loanTotalOut.textContent = `${formatNumber(maturity)}원`;
      }
    }
  }

  loanTypeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      loanProductType = btn.dataset.loanType;
      loanTypeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (loanPrincipalLabel) {
        loanPrincipalLabel.textContent =
          loanProductType === "loan"
            ? "대출 원금 (원)"
            : loanProductType === "savings"
              ? "월 적립금 (원)"
              : "예금 예치금 (원)";
      }
      if (loanPrincipalInput) {
        loanPrincipalInput.value =
          loanProductType === "loan" ? "100000000" : loanProductType === "savings" ? "500000" : "30000000";
      }
      if (loanRateInput) {
        loanRateInput.value = loanProductType === "loan" ? "4.2" : "3.5";
      }
      if (loanMonthsInput) {
        loanMonthsInput.value = loanProductType === "loan" ? "360" : "12";
      }
      updateLoanCalculator();
    });
  });

  loanMethodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      loanRepayMethod = btn.dataset.loanMethod;
      loanMethodBtns.forEach((b) => b.classList.toggle("active", b === btn));
      updateLoanCalculator();
    });
  });

  savingsTaxBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      savingsTaxType = btn.dataset.savingsTax;
      savingsTaxBtns.forEach((b) => b.classList.toggle("active", b === btn));
      updateLoanCalculator();
    });
  });

  loanPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!loanPrincipalInput) return;
      loanPrincipalInput.value = btn.dataset.loanPreset;
      updateLoanCalculator();
    });
  });

  if (loanPrincipalInput) loanPrincipalInput.addEventListener("input", updateLoanCalculator);
  if (loanRateInput) loanRateInput.addEventListener("input", updateLoanCalculator);
  if (loanMonthsInput) loanMonthsInput.addEventListener("input", updateLoanCalculator);

  if (copyLoanSummaryBtn) {
    copyLoanSummaryBtn.addEventListener("click", () => {
      const text = `[이자 계산 결과]\n- ${loanMonthlyLabel.textContent}: ${loanMonthlyOut.textContent}\n- ${loanInterestLabel.textContent}: ${loanInterestOut.textContent}\n- ${loanTotalLabel.textContent}: ${loanTotalOut.textContent}`;
      copyToClipboard(text, "이자 계산 결과를 복사했습니다!");
    });
  }

  // --- Initial Boot ---
  const urlMode = new URLSearchParams(window.location.search).get("mode");
  const defaultMode = document.documentElement.dataset.calcMode || "basic";
  const initialMode = urlMode && panels[urlMode] ? urlMode : defaultMode;
  if (initialMode && panels[initialMode]) {
    switchMode(initialMode, false);
  }
  updateSoundUI();
  updateMemoryUI();
  updateDisplay();
  renderHistory();
  updatePercentCalculators();
  updateTaxCalculators();
  syncUnitFromLeft();
  updateSalaryCalculator();
  updateLoanCalculator();
})();
