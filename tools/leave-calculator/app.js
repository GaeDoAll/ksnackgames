(() => {
  "use strict";

  const STORAGE_KEY = "ksnack_leave_calc_v1";
  const DAY_MS = 24 * 60 * 60 * 1000;
  const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

  // South Korea Public Holidays (2026-12 ~ 2028-12)
  const KR_HOLIDAYS = [
    { date: "2026-12-25", name: "성탄절", tip: "🔥 금요일! 토·일 포함 3일 연휴" },
    { date: "2027-01-01", name: "신정", tip: "🔥 금요일! 3일 새해 연휴" },
    { date: "2027-02-06", name: "설날 연휴", tip: "🎊 토~화(대체공휴일) 4일 연휴!" },
    { date: "2027-02-07", name: "설날", tip: "" },
    { date: "2027-02-08", name: "설날 연휴", tip: "" },
    { date: "2027-02-09", name: "설날 대체공휴일", tip: "✨ 수·목·금 연차 3개면 9일 대연휴!" },
    { date: "2027-03-01", name: "삼일절", tip: "🔥 월요일! 토·일·월 3일 연휴" },
    { date: "2027-05-05", name: "어린이날", tip: "✨ 수요일! 앞뒤 연차 2개면 5일 연휴" },
    { date: "2027-05-13", name: "부처님오신날", tip: "🔥 금(5/14) 연차 1개 쓰면 4일 황금연휴!" },
    { date: "2027-06-06", name: "현충일", tip: "일요일 (대체공휴일 미적용)" },
    { date: "2027-08-15", name: "광복절", tip: "일요일 (월요일 대체공휴일 적용)" },
    { date: "2027-08-16", name: "광복절 대체공휴일", tip: "🔥 월요일! 3일 연휴" },
    { date: "2027-09-14", name: "추석 연휴", tip: "🔥 월(9/13) 또는 금(9/17) 연차 1개면 5일 연휴!" },
    { date: "2027-09-15", name: "추석", tip: "✨ 앞뒤 연차 2개면 무려 9일 황금연휴!" },
    { date: "2027-09-16", name: "추석 연휴", tip: "" },
    { date: "2027-10-03", name: "개천절", tip: "일요일 (월요일 대체공휴일 적용)" },
    { date: "2027-10-04", name: "개천절 대체공휴일", tip: "🔥 월요일! 3일 연휴" },
    { date: "2027-10-09", name: "한글날", tip: "토요일 (월요일 대체공휴일 적용)" },
    { date: "2027-10-11", name: "한글날 대체공휴일", tip: "🔥 월요일! 3일 연휴" },
    { date: "2027-12-25", name: "성탄절", tip: "토요일 (월요일 대체공휴일 적용)" },
    { date: "2027-12-27", name: "성탄절 대체공휴일", tip: "🔥 월요일! 연말 3일 연휴" },
    { date: "2028-01-01", name: "신정", tip: "토요일" },
    { date: "2028-01-26", name: "설날 연휴", tip: "🔥 월·화(1/24~25) 연차 2개면 8일 연휴!" },
    { date: "2028-01-27", name: "설날", tip: "" },
    { date: "2028-01-28", name: "설날 연휴", tip: "" },
    { date: "2028-03-01", name: "삼일절", tip: "✨ 수요일! 연차 2개로 5일 연휴" },
    { date: "2028-05-02", name: "부처님오신날", tip: "🔥 월(5/1) 연차 1개면 4일 황금연휴!" },
    { date: "2028-05-05", name: "어린이날", tip: "🔥 금요일! 3일 연휴" }
  ];

  const ZODIAC_LIST = [
    { name: "원숭이띠", emoji: "🐵" },
    { name: "닭띠", emoji: "🐔" },
    { name: "개띠", emoji: "🐶" },
    { name: "돼지띠", emoji: "🐷" },
    { name: "쥐띠", emoji: "🐭" },
    { name: "소띠", emoji: "🐮" },
    { name: "호랑이띠", emoji: "🐯" },
    { name: "토끼띠", emoji: "🐰" },
    { name: "용띠", emoji: "🐲" },
    { name: "뱀띠", emoji: "🐍" },
    { name: "말띠", emoji: "🐴" },
    { name: "양띠", emoji: "🐑" }
  ];

  const state = {
    activeTab: "leave",
    basis: "join", // "join" | "fiscal"
    joinDate: "",
    usedLeave: 0,
    exitDate: "",
    salaryManwon: "",
    birthDate: "1995-05-15"
  };

  // Elements
  const joinDateInput = document.getElementById("joinDateInput");
  const usedLeaveInput = document.getElementById("usedLeaveInput");
  const exitDateInput = document.getElementById("exitDateInput");
  const salaryInput = document.getElementById("salaryInput");
  const birthDateInput = document.getElementById("birthDateInput");

  const remainLeaveVal = document.getElementById("remainLeaveVal");
  const totalLeaveVal = document.getElementById("totalLeaveVal");
  const tenureDaysVal = document.getElementById("tenureDaysVal");
  const burnRateText = document.getElementById("burnRateText");
  const burnRateFill = document.getElementById("burnRateFill");
  const nextLeaveInfo = document.getElementById("nextLeaveInfo");
  const exitInfoRow = document.getElementById("exitInfoRow");
  const exitInfoVal = document.getElementById("exitInfoVal");
  const allowanceInfoRow = document.getElementById("allowanceInfoRow");
  const allowanceInfoVal = document.getElementById("allowanceInfoVal");

  const receiptDateLine = document.getElementById("receiptDateLine");
  const rTenure = document.getElementById("rTenure");
  const rLeaveSummary = document.getElementById("rLeaveSummary");
  const rRemain = document.getElementById("rRemain");
  const rNextHoliday = document.getElementById("rNextHoliday");
  const diagnosisText = document.getElementById("diagnosisText");

  const topNextHolidayName = document.getElementById("topNextHolidayName");
  const topNextHolidayDate = document.getElementById("topNextHolidayDate");
  const topNextHolidayDday = document.getElementById("topNextHolidayDday");
  const heroHolidayDday = document.getElementById("heroHolidayDday");
  const heroHolidayName = document.getElementById("heroHolidayName");
  const heroHolidayMeta = document.getElementById("heroHolidayMeta");
  const holidayList = document.getElementById("holidayList");
  const holidayCountBadge = document.getElementById("holidayCountBadge");

  const manAgeVal = document.getElementById("manAgeVal");
  const yearAgeVal = document.getElementById("yearAgeVal");
  const koreanAgeVal = document.getElementById("koreanAgeVal");
  const zodiacVal = document.getElementById("zodiacVal");
  const starSignVal = document.getElementById("starSignVal");
  const livedDaysVal = document.getElementById("livedDaysVal");
  const nextBirthdayVal = document.getElementById("nextBirthdayVal");

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2200);
  }

  function parseLocalDate(str) {
    if (!str) return null;
    const parts = str.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatDateYMD(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getTodayLocal() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function diffDays(a, b) {
    return Math.round((b.getTime() - a.getTime()) / DAY_MS);
  }

  function getUpcomingHolidays() {
    const today = getTodayLocal();
    return KR_HOLIDAYS.map((h) => {
      const d = parseLocalDate(h.date);
      const dday = diffDays(today, d);
      return {
        ...h,
        dateObj: d,
        dday,
        weekday: WEEKDAYS[d.getDay()]
      };
    }).filter((h) => h.dday >= 0);
  }

  function renderHolidays() {
    const upcoming = getUpcomingHolidays();
    holidayCountBadge.textContent = `${upcoming.length}개`;

    if (upcoming.length > 0) {
      const first = upcoming[0];
      const ddayStr = first.dday === 0 ? "D-DAY!" : `D-${first.dday}`;
      const m = first.dateObj.getMonth() + 1;
      const day = first.dateObj.getDate();

      topNextHolidayName.textContent = first.name;
      topNextHolidayDate.textContent = `${m}월 ${day}일 (${first.weekday})`;
      topNextHolidayDday.textContent = ddayStr;

      heroHolidayDday.textContent = ddayStr;
      heroHolidayName.textContent = first.name;
      heroHolidayMeta.textContent = `${first.dateObj.getFullYear()}년 ${m}월 ${day}일 (${first.weekday})${
        first.tip ? " · " + first.tip : ""
      }`;
      rNextHoliday.textContent = `${first.name} (${ddayStr})`;
    }

    holidayList.innerHTML = "";
    upcoming.slice(0, 16).forEach((h) => {
      const li = document.createElement("li");
      li.className = "holiday-item";
      const m = h.dateObj.getMonth() + 1;
      const day = h.dateObj.getDate();
      const ddayLabel = h.dday === 0 ? "오늘!" : `D-${h.dday}`;

      li.innerHTML = `
        <div class="holiday-item-main">
          <div class="holiday-item-title">
            <span>${h.name}</span>
            ${h.tip ? `<span class="golden-badge">${h.tip}</span>` : ""}
          </div>
          <span class="holiday-item-date">${h.dateObj.getFullYear()}년 ${m}월 ${day}일 (${h.weekday})</span>
        </div>
        <span class="holiday-dday-pill">${ddayLabel}</span>
      `;
      holidayList.appendChild(li);
    });
  }

  function computeLeaveData() {
    const today = getTodayLocal();
    const join = parseLocalDate(state.joinDate);
    if (!join || join > today) {
      return {
        valid: false,
        tenureDays: 0,
        years: 0,
        months: 0,
        totalLeave: 0,
        usedLeave: state.usedLeave,
        remainLeave: 0,
        nextLeaveDesc: "올바른 입사일을 선택해 주세요"
      };
    }

    const tenureDays = diffDays(join, today) + 1;

    // Full years & remaining months
    let years = today.getFullYear() - join.getFullYear();
    let months = today.getMonth() - join.getMonth();
    if (today.getDate() < join.getDate()) {
      months--;
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    let totalLeave = 0;
    let nextLeaveDesc = "";

    if (state.basis === "join") {
      if (years < 1) {
        // Under 1 year: 1 day per completed month (max 11)
        totalLeave = Math.min(11, Math.max(0, months));
        const nextMonthDate = new Date(
          join.getFullYear(),
          join.getMonth() + months + 1,
          join.getDate()
        );
        const daysToNext = Math.max(0, diffDays(today, nextMonthDate));
        const oneYearDate = new Date(
          join.getFullYear() + 1,
          join.getMonth(),
          join.getDate()
        );
        const daysToYear = Math.max(0, diffDays(today, oneYearDate));
        nextLeaveDesc =
          months < 11
            ? `월차 +1일 (${daysToNext}일 후) · 15일 발생 (${daysToYear}일 후)`
            : `1년 만근 연차 15일 (${daysToYear}일 후)`;
      } else {
        totalLeave = Math.min(25, 15 + Math.floor((years - 1) / 2));
        let nextAnniv = new Date(
          today.getFullYear(),
          join.getMonth(),
          join.getDate()
        );
        if (nextAnniv <= today) {
          nextAnniv = new Date(
            today.getFullYear() + 1,
            join.getMonth(),
            join.getDate()
          );
        }
        const daysToAnniv = diffDays(today, nextAnniv);
        const nextCount = Math.min(25, 15 + Math.floor(years / 2));
        nextLeaveDesc = `D-${daysToAnniv} (${nextAnniv.getMonth() + 1}/${nextAnniv.getDate()}, ${nextCount}일 발생)`;
      }
    } else {
      // Fiscal year (Jan 1)
      const currentYearStart = new Date(today.getFullYear(), 0, 1);
      if (join >= currentYearStart) {
        // Joined this year: monthly leaves
        totalLeave = Math.min(11, Math.max(0, months));
        const nextJan = new Date(today.getFullYear() + 1, 0, 1);
        nextLeaveDesc = `D-${diffDays(today, nextJan)} (내년 1/1 비례연차 발생)`;
      } else if (join.getFullYear() === today.getFullYear() - 1) {
        // Joined last year: proportional + remaining monthly
        const lastYearEnd = new Date(today.getFullYear() - 1, 11, 31);
        const workedLastYear = diffDays(join, lastYearEnd) + 1;
        const prop = Math.round(((workedLastYear / 365) * 15) * 10) / 10;
        totalLeave = prop;
        const nextJan = new Date(today.getFullYear() + 1, 0, 1);
        nextLeaveDesc = `D-${diffDays(today, nextJan)} (내년 1/1 15일 발생)`;
      } else {
        const fiscalYears = today.getFullYear() - join.getFullYear();
        totalLeave = Math.min(25, 15 + Math.floor(Math.max(0, fiscalYears - 1) / 2));
        const nextJan = new Date(today.getFullYear() + 1, 0, 1);
        nextLeaveDesc = `D-${diffDays(today, nextJan)} (내년 1/1 일괄 발생)`;
      }
    }

    const used = Math.max(0, Number(state.usedLeave) || 0);
    const remain = Math.round((totalLeave - used) * 10) / 10;

    return {
      valid: true,
      tenureDays,
      years,
      months,
      totalLeave,
      usedLeave: used,
      remainLeave: remain,
      nextLeaveDesc
    };
  }

  function renderLeave() {
    const data = computeLeaveData();
    const today = getTodayLocal();
    receiptDateLine.textContent = `${today.getFullYear()}.${String(
      today.getMonth() + 1
    ).padStart(2, "0")}.${String(today.getDate()).padStart(2, "0")} 발급`;

    totalLeaveVal.textContent = `${data.totalLeave}일`;
    remainLeaveVal.textContent = `${data.remainLeave}일`;
    tenureDaysVal.textContent = `D+${data.tenureDays.toLocaleString("ko-KR")}`;
    nextLeaveInfo.textContent = data.nextLeaveDesc;

    const burnPct =
      data.totalLeave > 0
        ? Math.min(100, Math.max(0, Math.round((data.usedLeave / data.totalLeave) * 100)))
        : 0;
    burnRateText.textContent = `${burnPct}% (${data.usedLeave}일 사용)`;
    burnRateFill.style.width = `${burnPct}%`;
    burnRateFill.classList.remove("is-warn", "is-danger");
    if (burnPct >= 90) burnRateFill.classList.add("is-danger");
    else if (burnPct >= 65) burnRateFill.classList.add("is-warn");

    // Exit date info
    const exitD = parseLocalDate(state.exitDate);
    if (exitD) {
      exitInfoRow.classList.remove("hidden");
      const left = diffDays(today, exitD);
      if (left > 0) {
        exitInfoVal.textContent = `D-${left}일 남음 (잔여 연차 ${data.remainLeave}일 차감 시 실출근 약 ${Math.max(0, left - Math.max(0, data.remainLeave))}일)`;
      } else if (left === 0) {
        exitInfoVal.textContent = "🎉 오늘이 바로 D-DAY! 탈출 축하합니다!";
      } else {
        exitInfoVal.textContent = `목표일로부터 ${Math.abs(left)}일 지났습니다`;
      }
    } else {
      exitInfoRow.classList.add("hidden");
    }

    // Unused leave allowance estimate (monthly salary / 209h * 8h * remaining days)
    const salaryNum = parseFloat(state.salaryManwon);
    if (allowanceInfoRow && allowanceInfoVal) {
      if (!isNaN(salaryNum) && salaryNum > 0 && data.remainLeave > 0) {
        const dailyWage = (salaryNum * 10000 / 209) * 8;
        const estimated = Math.round(dailyWage * data.remainLeave);
        allowanceInfoRow.classList.remove("hidden");
        allowanceInfoVal.textContent = `약 ${estimated.toLocaleString("ko-KR")}원 (${data.remainLeave}일 기준)`;
      } else {
        allowanceInfoRow.classList.add("hidden");
      }
    }

    // Receipt update
    rTenure.textContent = `D+${data.tenureDays.toLocaleString("ko-KR")}일 (${data.years}년 ${data.months}개월)`;
    rLeaveSummary.textContent = `${data.totalLeave}일 / ${data.usedLeave}일`;
    rRemain.textContent = `${data.remainLeave}일`;

    let diag = "[진단: 아직 버틸 만합니다 ☕]";
    if (!data.valid) {
      diag = "[진단: 입사일을 입력하면 생존 판정이 시작됩니다 📋]";
    } else if (data.remainLeave <= 0) {
      diag = "[진단: 연차 완전 고갈! 빨간날만 바라보는 중 🚨]";
    } else if (data.remainLeave <= 2) {
      diag = "[진단: 연차 간당간당 경보! 반차 쪼개기 필수 ⚠️]";
    } else if (data.years < 1) {
      diag = "[진단: 병아리 직장인 🐣 매달 생기는 월차를 아껴 쓰세요!]";
    } else if (data.remainLeave >= 10) {
      diag = "[진단: 연차 부자! 눈치 보지 말고 항공권 검색하세요 ✈️]";
    }
    diagnosisText.textContent = diag;
  }

  function getStarSign(month, day) {
    const signs = [
      { name: "염소자리 ♑", end: [1, 19] },
      { name: "물병자리 ♒", end: [2, 18] },
      { name: "물고기자리 ♓", end: [3, 20] },
      { name: "양자리 ♈", end: [4, 19] },
      { name: "황소자리 ♉", end: [5, 20] },
      { name: "쌍둥이자리 ♊", end: [6, 21] },
      { name: "게자리 ♋", end: [7, 22] },
      { name: "사자자리 ♌", end: [8, 22] },
      { name: "처녀자리 ♍", end: [9, 22] },
      { name: "천칭자리 ♎", end: [10, 22] },
      { name: "전갈자리 ♏", end: [11, 22] },
      { name: "사수자리 ♐", end: [12, 24] },
      { name: "염소자리 ♑", end: [12, 31] }
    ];
    for (const s of signs) {
      if (month < s.end[0] || (month === s.end[0] && day <= s.end[1])) {
        return s.name;
      }
    }
    return "염소자리 ♑";
  }

  function renderAge() {
    const birth = parseLocalDate(state.birthDate);
    const today = getTodayLocal();
    if (!birth || birth > today) {
      manAgeVal.textContent = "-";
      yearAgeVal.textContent = "-";
      koreanAgeVal.textContent = "-";
      zodiacVal.textContent = "-";
      starSignVal.textContent = "-";
      livedDaysVal.textContent = "-";
      nextBirthdayVal.textContent = "-";
      return;
    }

    const yearAge = today.getFullYear() - birth.getFullYear();
    const hasBirthdayPassed =
      today.getMonth() > birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
    const manAge = hasBirthdayPassed ? yearAge : yearAge - 1;
    const koreanAge = yearAge + 1;

    manAgeVal.textContent = `만 ${manAge}세`;
    yearAgeVal.textContent = `${yearAge}세`;
    koreanAgeVal.textContent = `${koreanAge}세`;

    const z = ZODIAC_LIST[birth.getFullYear() % 12];
    zodiacVal.textContent = `${z.emoji} ${z.name}`;
    starSignVal.textContent = getStarSign(birth.getMonth() + 1, birth.getDate());

    const lived = diffDays(birth, today) + 1;
    livedDaysVal.textContent = `D+${lived.toLocaleString("ko-KR")}일`;

    let nextBday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBday < today) {
      nextBday = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
    }
    const toBday = diffDays(today, nextBday);
    nextBirthdayVal.textContent = toBday === 0 ? "🎂 오늘 생일입니다!" : `D-${toBday}일`;
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
    });
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore
    }
  }

  function loadState() {
    const params = new URLSearchParams(location.search);
    if (params.has("join")) {
      state.joinDate = params.get("join") || "";
      state.usedLeave = parseFloat(params.get("used") || "0") || 0;
      if (params.get("basis") === "fiscal") state.basis = "fiscal";
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.assign(state, parsed);
      }
    } catch {
      // Ignore
    }

    if (!state.joinDate) {
      const d = getTodayLocal();
      d.setFullYear(d.getFullYear() - 2);
      state.joinDate = formatDateYMD(d);
    }
  }

  function syncInputs() {
    joinDateInput.value = state.joinDate;
    usedLeaveInput.value = String(state.usedLeave);
    exitDateInput.value = state.exitDate;
    if (salaryInput) salaryInput.value = state.salaryManwon || "";
    birthDateInput.value = state.birthDate;
    document.querySelectorAll(".basis-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.basis === state.basis);
    });
  }

  // Event Listeners
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("holidayTopBanner").addEventListener("click", () => {
    switchTab("holiday");
  });

  document.querySelectorAll(".basis-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.basis = btn.dataset.basis;
      syncInputs();
      renderLeave();
      saveState();
    });
  });

  joinDateInput.addEventListener("change", () => {
    state.joinDate = joinDateInput.value;
    renderLeave();
    saveState();
  });

  usedLeaveInput.addEventListener("input", () => {
    state.usedLeave = Math.max(0, parseFloat(usedLeaveInput.value) || 0);
    renderLeave();
    saveState();
  });

  exitDateInput.addEventListener("change", () => {
    state.exitDate = exitDateInput.value;
    renderLeave();
    saveState();
  });

  if (salaryInput) {
    salaryInput.addEventListener("input", () => {
      state.salaryManwon = salaryInput.value;
      renderLeave();
      saveState();
    });
  }

  document.querySelectorAll("[data-apply-leave]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const days = Number(btn.dataset.applyLeave) || 0;
      const label = btn.dataset.applyLabel || "황금연휴";
      state.usedLeave = Math.max(0, Math.round((state.usedLeave + days) * 10) / 10);
      switchTab("leave");
      syncInputs();
      renderLeave();
      saveState();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast(`${label} (+${days}일 사용) 시뮬레이션 적용!`);
    });
  });

  birthDateInput.addEventListener("change", () => {
    state.birthDate = birthDateInput.value;
    renderAge();
    saveState();
  });

  document.querySelectorAll("[data-join-offset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const days = Number(btn.dataset.joinOffset);
      const d = getTodayLocal();
      d.setDate(d.getDate() - days);
      state.joinDate = formatDateYMD(d);
      syncInputs();
      renderLeave();
      saveState();
    });
  });

  document.querySelectorAll("[data-used-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.dataset.usedDelta);
      state.usedLeave = Math.max(0, Math.round((state.usedLeave + delta) * 10) / 10);
      syncInputs();
      renderLeave();
      saveState();
    });
  });

  document.querySelectorAll("[data-birth]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.birthDate = btn.dataset.birth;
      syncInputs();
      renderAge();
      saveState();
    });
  });

  document.getElementById("copyReceiptBtn").addEventListener("click", async () => {
    const text = `[K-직장인 생존 진단 영수증]\n• 입사 경과: ${rTenure.textContent}\n• 발생/사용: ${rLeaveSummary.textContent}\n• 잔여 연차: ${rRemain.textContent}\n• 다음 빨간날: ${rNextHoliday.textContent}\n${diagnosisText.textContent}\n👉 ksnackgames.com/tools/leave-calculator`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("단톡방용 생존 영수증을 복사했습니다 📋");
    } catch {
      showToast("복사에 실패했습니다");
    }
  });

  document.getElementById("copyShareLinkBtn").addEventListener("click", async () => {
    const url = `https://ksnackgames.com/tools/leave-calculator?join=${encodeURIComponent(
      state.joinDate
    )}&used=${encodeURIComponent(state.usedLeave)}&basis=${state.basis}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("내 결과 공유 링크를 복사했습니다 🔗");
    } catch {
      showToast("링크 복사에 실패했습니다");
    }
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    const d = getTodayLocal();
    d.setFullYear(d.getFullYear() - 2);
    state.joinDate = formatDateYMD(d);
    state.usedLeave = 0;
    state.exitDate = "";
    state.salaryManwon = "";
    state.basis = "join";
    syncInputs();
    renderLeave();
    showToast("입력값을 초기화했습니다");
  });

  // Init
  loadState();
  syncInputs();
  renderHolidays();
  renderLeave();
  renderAge();
})();
