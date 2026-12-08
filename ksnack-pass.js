/*!
 * K-스낵게임즈 통합 스낵 패스 & 챌린지 SDK (ksnack-pass.js)
 * - 로그인 없이 localStorage + KSN1 세이브코드 기반 통합 프로필/칭호/아이템/상점/강화
 * - KST 자정 기준 '오늘의 스낵 챌린지' 3단 콤보 + 10초 워밍업 미니게임
 * - KST 시드 50인 가상 라이벌 + URL 도전장 대전 + 초경량 실시간 전광판 연동
 */
(function () {
  if (window.KSnackPass) return;

  var PORTAL = "https://ksnackgames.com";
  var STORAGE_PASS = "ksnack_pass_v1";
  var STORAGE_PLAYED = "ksnack_played_games";
  var SESSION_CHALLENGE = "ksnack_active_challenge_v1";
  var isPortalOrigin =
    location.hostname === "ksnackgames.com" ||
    location.hostname === "www.ksnackgames.com" ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1" ||
    location.hostname.endsWith(".vercel.app");
  var BOARD_ENDPOINT = (isPortalOrigin ? "" : PORTAL) + "/api/snack-board";

  var RARITY_META = {
    normal: { label: "노멀", rank: 1, color: "#4E5968", bg: "#F2F4F6", border: "#E5E8EB" },
    rare: { label: "레어", rank: 2, color: "#1B64DA", bg: "#E8F3FF", border: "#BFDBFE" },
    epic: { label: "에픽", rank: 3, color: "#7E22CE", bg: "#F3E8FF", border: "#DDD6FE" },
    unique: { label: "유니크", rank: 4, color: "#047857", bg: "#E6F8F0", border: "#A7F3D0" },
    legendary: { label: "레전더리", rank: 5, color: "#B45309", bg: "#FEF3C7", border: "#FDE68A" },
    hyper: { label: "하이퍼", rank: 6, color: "#BE123C", bg: "#FFE4E6", border: "#FECDD3" }
  };
  RARITY_META.common = RARITY_META.normal;
  RARITY_META.legend = RARITY_META.legendary;
  var RARITY_ORDER = ["normal", "rare", "epic", "unique", "legendary", "hyper"];

  var TIER_GROUP_DEFS = [
    { id: "iron", name: "아이언", start: 2000, next: 25000, color: "#4E5968", bg: "#F2F4F6", border: "#D1D6DB" },
    { id: "bronze", name: "브론즈", start: 25000, next: 80000, color: "#B45309", bg: "#FEF3C7", border: "#FDE68A" },
    { id: "silver", name: "실버", start: 80000, next: 200000, color: "#334155", bg: "#E2E8F0", border: "#4E5968" },
    { id: "gold", name: "골드", start: 200000, next: 450000, color: "#A16207", bg: "#FEF9C3", border: "#FDE047" },
    { id: "platinum", name: "플레티넘", start: 450000, next: 950000, color: "#0F766E", bg: "#CCFBF1", border: "#99F6E4" },
    { id: "emerald", name: "에메랄드", start: 950000, next: 1750000, color: "#047857", bg: "#D1FAE5", border: "#A7F3D0" },
    { id: "diamond", name: "다이아", start: 1750000, next: 3000000, color: "#1D4ED8", bg: "#DBEAFE", border: "#BFDBFE" }
  ];

  // 단계별 차등 비율: 5단계(12%) -> 4단계(16%) -> 3단계(20%) -> 2단계(24%) -> 1단계(28%) -> 상위 티어 승급
  var DIVISION_CUMULATIVE_RATIOS = [
    { div: 5, ratio: 0 },
    { div: 4, ratio: 0.12 },
    { div: 3, ratio: 0.28 },
    { div: 2, ratio: 0.48 },
    { div: 1, ratio: 0.72 }
  ];

  var LOL_TIERS = (function () {
    var tiers = [
      { id: "unranked", group: "unranked", groupName: "언랭크", division: 0, name: "언랭크", minScore: 0, color: "#64748b", bg: "rgba(100,116,139,.16)", border: "rgba(100,116,139,.4)" }
    ];
    for (var gi = 0; gi < TIER_GROUP_DEFS.length; gi++) {
      var g = TIER_GROUP_DEFS[gi];
      var span = g.next - g.start;
      for (var di = 0; di < DIVISION_CUMULATIVE_RATIOS.length; di++) {
        var d = DIVISION_CUMULATIVE_RATIOS[di];
        var minScore = Math.round((g.start + span * d.ratio) / 100) * 100;
        tiers.push({
          id: g.id + "_" + d.div,
          group: g.id,
          groupName: g.name,
          division: d.div,
          name: g.name + " " + d.div,
          minScore: minScore,
          color: g.color,
          bg: g.bg,
          border: g.border
        });
      }
    }
    tiers.push(
      { id: "master", group: "master", groupName: "마스터", division: 0, name: "마스터", minScore: 3000000, color: "#c084fc", bg: "rgba(192,132,252,.18)", border: "rgba(192,132,252,.58)" },
      { id: "grandmaster", group: "grandmaster", groupName: "그랜드마스터", division: 0, name: "그랜드마스터", minScore: 4200000, color: "#f87171", bg: "rgba(248,113,113,.18)", border: "rgba(248,113,113,.6)" },
      { id: "challenger", group: "challenger", groupName: "챌린저", division: 0, name: "챌린저", minScore: 5500000, color: "#38bdf8", bg: "rgba(56,189,248,.22)", border: "rgba(250,204,21,.75)" }
    );
    return tiers;
  })();

  var TIER_FILTER_GROUPS = [
    { id: "unranked", name: "언랭크", minScore: 0, color: "#64748b", bg: "rgba(100,116,139,.16)", border: "rgba(100,116,139,.4)", hasDivisions: false },
    { id: "iron", name: "아이언", minScore: 2000, color: "#a8a29e", bg: "rgba(120,113,108,.18)", border: "rgba(120,113,108,.45)", hasDivisions: true },
    { id: "bronze", name: "브론즈", minScore: 25000, color: "#d97706", bg: "rgba(217,119,6,.16)", border: "rgba(217,119,6,.45)", hasDivisions: true },
    { id: "silver", name: "실버", minScore: 80000, color: "#4E5968", bg: "rgba(203,213,225,.16)", border: "rgba(203,213,225,.45)", hasDivisions: true },
    { id: "gold", name: "골드", minScore: 200000, color: "#facc15", bg: "rgba(250,204,21,.16)", border: "rgba(250,204,21,.5)", hasDivisions: true },
    { id: "platinum", name: "플레티넘", minScore: 450000, color: "#2dd4bf", bg: "rgba(45,212,191,.16)", border: "rgba(45,212,191,.5)", hasDivisions: true },
    { id: "emerald", name: "에메랄드", minScore: 950000, color: "#10b981", bg: "rgba(16,185,129,.16)", border: "rgba(16,185,129,.5)", hasDivisions: true },
    { id: "diamond", name: "다이아", minScore: 1750000, color: "#60a5fa", bg: "rgba(96,165,250,.18)", border: "rgba(96,165,250,.55)", hasDivisions: true },
    { id: "master", name: "마스터", minScore: 3000000, color: "#c084fc", bg: "rgba(192,132,252,.18)", border: "rgba(192,132,252,.58)", hasDivisions: false },
    { id: "grandmaster", name: "그랜드마스터", minScore: 4200000, color: "#f87171", bg: "rgba(248,113,113,.18)", border: "rgba(248,113,113,.6)", hasDivisions: false },
    { id: "challenger", name: "챌린저", minScore: 5500000, color: "#38bdf8", bg: "rgba(56,189,248,.22)", border: "rgba(250,204,21,.75)", hasDivisions: false }
  ];

  function getSkillTier(score) {
    var s = Number(score || 0);
    var cur = LOL_TIERS[0];
    for (var i = 0; i < LOL_TIERS.length; i++) {
      if (s >= LOL_TIERS[i].minScore) cur = LOL_TIERS[i];
    }
    return cur;
  }

  function renderTierBadge(score) {
    var t = getSkillTier(score);
    return '<span class="ksp-pill-tag" style="color:' + t.color + ";background:" + t.bg + ";border-color:" + t.border + '">' + esc(t.name) + "</span>";
  }

  var LEVEL_TIERS = [
    { lv: 1, xp: 0, title: "뽀시래기", emoji: "🐣" },
    { lv: 2, xp: 100, title: "팝콘 입문자", emoji: "🍿" },
    { lv: 3, xp: 250, title: "월급루팡", emoji: "💸" },
    { lv: 4, xp: 450, title: "간식 헌터", emoji: "🥨" },
    { lv: 5, xp: 700, title: "탕비실 실세", emoji: "☕" },
    { lv: 6, xp: 1050, title: "칼퇴 요정", emoji: "🏃" },
    { lv: 7, xp: 1500, title: "야근 브레이커", emoji: "🔥" },
    { lv: 8, xp: 2050, title: "단톡방 인싸", emoji: "💬" },
    { lv: 9, xp: 2700, title: "도파민 장인", emoji: "⚡" },
    { lv: 10, xp: 3500, title: "K-스낵 고인물", emoji: "👑" },
    { lv: 12, xp: 5200, title: "여의도 승부사", emoji: "📈" },
    { lv: 15, xp: 8000, title: "챌린저 스낵 마스터", emoji: "🏆" },
    { lv: 18, xp: 11500, title: "판교 전설의 임원", emoji: "🛸" },
    { lv: 20, xp: 15500, title: "스낵 그랜드마스터", emoji: "💠" },
    { lv: 25, xp: 24000, title: "K-아케이드 총괄이사", emoji: "🌌" },
    { lv: 30, xp: 35000, title: "스낵 유니버스 창조주", emoji: "🌠" }
  ];

  var TITLE_COLLECTION_MILESTONES = [
    { count: 25, bonus: { scPct: 0, xpPct: 0, checkInFlat: 5, extraShare: 0 }, text: "출석 +5 SC" },
    { count: 50, bonus: { scPct: 2, xpPct: 0, checkInFlat: 5, extraShare: 0 }, text: "SC +2% · 출석 +5 SC" },
    { count: 100, bonus: { scPct: 2, xpPct: 3, checkInFlat: 10, extraShare: 0 }, text: "SC +2% · XP +3% · 출석 +10 SC" },
    { count: 150, bonus: { scPct: 4, xpPct: 3, checkInFlat: 10, extraShare: 1 }, text: "SC +4% · XP +3% · 출석 +10 SC · 카톡 공유 티켓 한도 +1" },
    { count: 200, bonus: { scPct: 5, xpPct: 5, checkInFlat: 15, extraShare: 1 }, text: "SC +5% · XP +5% · 출석 +15 SC · 공유 한도 +1" },
    { count: 300, bonus: { scPct: 8, xpPct: 6, checkInFlat: 20, extraShare: 1 }, text: "SC +8% · XP +6% · 출석 +20 SC · 공유 한도 +1" },
    { count: 400, bonus: { scPct: 10, xpPct: 10, checkInFlat: 30, extraShare: 2 }, text: "SC +10% · XP +10% · 출석 +30 SC · 공유 한도 +2" }
  ];

  function rarityBonus(rarity, idx) {
    var i = idx || 0;
    if (rarity === "normal" || rarity === "common") {
      return { scPct: i % 3, xpPct: (i + 1) % 3, checkInFlat: i % 2 === 0 ? 5 : 0 };
    }
    if (rarity === "rare") {
      return { scPct: 4 + (i % 4), xpPct: 4 + ((i + 1) % 4), checkInFlat: 10 + (i % 2) * 5 };
    }
    if (rarity === "epic") {
      return { scPct: 8 + (i % 4), xpPct: 8 + ((i + 1) % 4), checkInFlat: 15 + (i % 3) * 5 };
    }
    if (rarity === "unique") {
      return { scPct: 12 + (i % 3), xpPct: 10 + ((i + 1) % 4), checkInFlat: 20 + (i % 3) * 5 };
    }
    if (rarity === "legendary") {
      return { scPct: 15 + (i % 3), xpPct: 12 + ((i + 1) % 5), checkInFlat: 25 + (i % 3) * 5 };
    }
    return { scPct: 18 + (i % 3), xpPct: 15 + ((i + 1) % 6), checkInFlat: 35 + (i % 4) * 5 };
  }

  function formatBonusText(b) {
    var parts = [];
    if (b.scPct) parts.push("SC +" + b.scPct + "%");
    if (b.xpPct) parts.push("XP +" + b.xpPct + "%");
    if (b.checkInFlat) parts.push("출석 +" + b.checkInFlat + " SC");
    return parts.length > 0 ? parts.join(" · ") : "기본 칭호";
  }

  function buildTitleCatalog() {
    var list = [];
    function add(t) {
      if (!t.bonus) t.bonus = rarityBonus(t.rarity, list.length);
      if (!t.bonusText) t.bonusText = formatBonusText(t.bonus);
      list.push(t);
    }

    // =========================================================
    // 1. 전체 게임 공통 · 성장 & 숙련도 (60종)
    // =========================================================
    var lvSpecs = [
      { id: "lv_1", lv: 1, name: "뽀시래기", emoji: "🐣", rarity: "normal", bonus: { scPct: 0, xpPct: 0, checkInFlat: 0 }, bonusText: "기본 칭호", cond: "기본 지급 칭호" },
      { id: "lv_2", lv: 2, name: "팝콘 입문자", emoji: "🍿", rarity: "normal" },
      { id: "lv_3", lv: 3, name: "월급루팡", emoji: "💸", rarity: "normal", bonus: { scPct: 3, xpPct: 0, checkInFlat: 0 } },
      { id: "lv_4", lv: 4, name: "간식 헌터", emoji: "🥨", rarity: "normal" },
      { id: "lv_5", lv: 5, name: "탕비실 실세", emoji: "☕", rarity: "rare", bonus: { scPct: 5, xpPct: 0, checkInFlat: 10 } },
      { id: "lv_6", lv: 6, name: "칼퇴 요정", emoji: "🏃", rarity: "rare" },
      { id: "lv_7", lv: 7, name: "야근 브레이커", emoji: "🔥", rarity: "rare", bonus: { scPct: 5, xpPct: 8, checkInFlat: 10 } },
      { id: "lv_8", lv: 8, name: "단톡방 인싸", emoji: "💬", rarity: "epic" },
      { id: "lv_9", lv: 9, name: "도파민 장인", emoji: "⚡", rarity: "epic" },
      { id: "lv_10", lv: 10, name: "K-스낵 고인물", emoji: "👑", rarity: "epic", bonus: { scPct: 10, xpPct: 10, checkInFlat: 20 } },
      { id: "lv_12", lv: 12, name: "여의도 승부사", emoji: "📈", rarity: "unique" },
      { id: "lv_15", lv: 15, name: "챌린저 스낵 마스터", emoji: "🏆", rarity: "legendary", bonus: { scPct: 15, xpPct: 15, checkInFlat: 30 } },
      { id: "lv_18", lv: 18, name: "판교 전설의 임원", emoji: "🛸", rarity: "legendary" },
      { id: "lv_20", lv: 20, name: "스낵 그랜드마스터", emoji: "💠", rarity: "legendary" },
      { id: "lv_30", lv: 30, name: "스낵 유니버스 창조주", emoji: "🌠", rarity: "hyper" }
    ];
    lvSpecs.forEach(function (s) {
      add({
        id: s.id,
        name: s.name,
        emoji: s.emoji,
        rarity: s.rarity,
        category: "common",
        subCategory: "level",
        conditionText: s.cond || ("스낵 패스 Lv." + s.lv + " 달성"),
        bonus: s.bonus,
        bonusText: s.bonusText,
        progress: function (_, lv) { return { cur: Math.min(lv.level, s.lv), max: s.lv }; },
        check: function (_, lv) { return lv.level >= s.lv; }
      });
    });

    // 통합 랭크 티어 (11종)
    var tierEmojis = ["🪨", "🔩", "🥉", "🥈", "🥇", "💎", "💚", "🔷", "🔮", "🔥", "⚡"];
    var tierRarities = ["normal", "normal", "normal", "rare", "rare", "epic", "epic", "unique", "unique", "legendary", "hyper"];
    TIER_FILTER_GROUPS.forEach(function (tier, idx) {
      add({
        id: "tier_" + tier.id,
        name: tier.name + " 스내커",
        emoji: tierEmojis[idx] || "🏅",
        rarity: tierRarities[idx] || "normal",
        category: "common",
        subCategory: "tier",
        conditionText: tier.minScore === 0 ? "통합 랭킹 진입 (0점 이상)" : ("통합 랭킹 점수 " + tier.minScore.toLocaleString() + "점 달성"),
        progress: function (st) {
          var m = Math.max(1, tier.minScore);
          return { cur: Math.min(st.totalScore || 0, m), max: m };
        },
        check: function (st) { return (st.totalScore || 0) >= tier.minScore; }
      });
    });

    // 도감 수집 & 누적 플레이 판수 (14종)
    var dexSpecs = [
      { id: "ach_first_play", count: 1, name: "첫 봉지 뜯은 뉴비", emoji: "🎮", rarity: "normal", bonus: { scPct: 0, xpPct: 5, checkInFlat: 0 } },
      { id: "ach_explorer_3", count: 3, name: "스낵 맛보기", emoji: "🍪", rarity: "normal" },
      { id: "ach_explorer_5", count: 5, name: "스낵 탐험가", emoji: "🥨", rarity: "rare", bonus: { scPct: 6, xpPct: 4, checkInFlat: 0 } },
      { id: "ach_dex_10", count: 10, name: "스낵 도감 정복자", emoji: "📚", rarity: "epic", bonus: { scPct: 10, xpPct: 10, checkInFlat: 15 } },
      { id: "ach_dex_15", count: 15, name: "장르 불문 올라운더", emoji: "🧭", rarity: "epic" },
      { id: "ach_dex_20", count: 20, name: "스낵 백과사전", emoji: "📖", rarity: "unique" },
      { id: "ach_dex_25", count: 25, name: "아케이드 마스터", emoji: "🕹️", rarity: "legendary" },
      { id: "ach_dex_30", count: 30, name: "30종 전 게임 정복신", emoji: "👑", rarity: "hyper" }
    ];
    dexSpecs.forEach(function (d) {
      add({
        id: d.id,
        name: d.name,
        emoji: d.emoji,
        rarity: d.rarity,
        category: "common",
        subCategory: "achievement",
        conditionText: "서로 다른 스낵 게임 " + d.count + "종 이상 플레이",
        bonus: d.bonus,
        progress: function (st) { return { cur: Math.min((st.playedGames || []).length, d.count), max: d.count }; },
        check: function (st) { return (st.playedGames || []).length >= d.count; }
      });
    });

    var playCountSpecs = [
      { id: "plays_10", count: 10, name: "열 판째 중독", emoji: "🎲", rarity: "normal" },
      { id: "plays_30", count: 30, name: "서른 판 단골손님", emoji: "🥤", rarity: "rare" },
      { id: "plays_75", count: 75, name: "스낵바 상주인", emoji: "🪑", rarity: "epic" },
      { id: "plays_150", count: 150, name: "백오십 판의 베테랑", emoji: "⚔️", rarity: "unique" },
      { id: "plays_300", count: 300, name: "삼백 판 스파르타", emoji: "🛡️", rarity: "legendary" },
      { id: "plays_600", count: 600, name: "인간 오락실", emoji: "👾", rarity: "hyper" }
    ];
    playCountSpecs.forEach(function (p) {
      add({
        id: p.id,
        name: p.name,
        emoji: p.emoji,
        rarity: p.rarity,
        category: "common",
        subCategory: "achievement",
        conditionText: "누적 게임 플레이 " + p.count + "회 달성",
        progress: function (st) { return { cur: Math.min((st.stats && st.stats.totalPlays) || 0, p.count), max: p.count }; },
        check: function (st) { return ((st.stats && st.stats.totalPlays) || 0) >= p.count; }
      });
    });

    // 경제 · 아이템 · 챌린지 (20종)
    var ecoSpecs = [
      { id: "ach_allclear", name: "3단 콤보 마스터", emoji: "🎯", rarity: "epic", cond: "오늘의 스낵 챌린지 3단 올클리어 1회", bonus: { scPct: 8, xpPct: 8, checkInFlat: 10 }, max: 1, val: function (st) { return Math.max((st.stats && st.stats.allClearCount) || 0, st.missions && st.missions.allClearClaimed ? 1 : 0); } },
      { id: "ach_allclear_5", name: "챌린지 주간 제패", emoji: "🏅", rarity: "epic", cond: "3단 콤보 올클리어 누적 5회", max: 5, val: function (st) { return (st.stats && st.stats.allClearCount) || 0; } },
      { id: "ach_allclear_15", name: "미션 클리어 기계", emoji: "🤖", rarity: "unique", cond: "3단 콤보 올클리어 누적 15회", max: 15, val: function (st) { return (st.stats && st.stats.allClearCount) || 0; } },
      { id: "ach_allclear_30", name: "월간 챌린지 절대자", emoji: "🌞", rarity: "legendary", cond: "3단 콤보 올클리어 누적 30회", max: 30, val: function (st) { return (st.stats && st.stats.allClearCount) || 0; } },
      { id: "ach_allclear_60", name: "스낵 퀘스트 정복신", emoji: "🔱", rarity: "hyper", cond: "3단 콤보 올클리어 누적 60회", max: 60, val: function (st) { return (st.stats && st.stats.allClearCount) || 0; } },
      { id: "ach_collector", name: "아이템 컬렉터", emoji: "🎒", rarity: "rare", cond: "서로 다른 아이템 4종 이상 보유", bonus: { scPct: 7, xpPct: 0, checkInFlat: 10 }, max: 4, val: function (st) { return Object.keys(st.inventory || {}).length; } },
      { id: "ach_collector_10", name: "보부상 10종 세트", emoji: "🧳", rarity: "rare", cond: "서로 다른 아이템 10종 이상 보유", max: 10, val: function (st) { return Object.keys(st.inventory || {}).length; } },
      { id: "ach_collector_25", name: "만물상 콜렉터", emoji: "🏪", rarity: "epic", cond: "서로 다른 아이템 25종 이상 보유", max: 25, val: function (st) { return Object.keys(st.inventory || {}).length; } },
      { id: "ach_collector_50", name: "박물관 관장", emoji: "🏛️", rarity: "unique", cond: "서로 다른 아이템 50종 이상 보유", max: 50, val: function (st) { return Object.keys(st.inventory || {}).length; } },
      { id: "ach_collector_100", name: "백종 장비 마스터", emoji: "👑", rarity: "legendary", cond: "서로 다른 아이템 100종 이상 보유", max: 100, val: function (st) { return Object.keys(st.inventory || {}).length; } },
      { id: "ach_alchemist", name: "스낵 연금술사", emoji: "✨", rarity: "epic", cond: "아이템 강화 또는 분해 1회 이상 실행", bonus: { scPct: 5, xpPct: 12, checkInFlat: 0 }, max: 1, val: function (st) { return ((st.stats && (st.stats.upgradeCount + st.stats.salvageCount)) || 0); } },
      { id: "ach_upgrade_10", name: "강화의 달인", emoji: "🔨", rarity: "unique", cond: "아이템 강화 누적 10회 실행", max: 10, val: function (st) { return (st.stats && st.stats.upgradeCount) || 0; } },
      { id: "ach_upgrade_30", name: "전설의 대장장이", emoji: "⚒️", rarity: "legendary", cond: "아이템 강화 누적 30회 실행", max: 30, val: function (st) { return (st.stats && st.stats.upgradeCount) || 0; } },
      { id: "ach_salvage_10", name: "미니멀리스트 분해가", emoji: "♻️", rarity: "rare", cond: "아이템 분해 누적 10회 실행", max: 10, val: function (st) { return (st.stats && st.stats.salvageCount) || 0; } },
      { id: "ach_box_10", name: "랜덤박스 손맛", emoji: "🎁", rarity: "rare", cond: "럭키 스낵박스 10회 개봉", max: 10, val: function (st) { return (st.stats && st.stats.boxesOpened) || 0; } },
      { id: "ach_box_50", name: "가챠 중독자", emoji: "🎰", rarity: "epic", cond: "럭키 스낵박스 50회 개봉", max: 50, val: function (st) { return (st.stats && st.stats.boxesOpened) || 0; } },
      { id: "ach_rich", name: "만수르 꿈나무", emoji: "💎", rarity: "hyper", cond: "보유 코인 1,500 SC 이상 또는 상점 5회 구매", bonus: { scPct: 15, xpPct: 5, checkInFlat: 25 }, max: 1500, val: function (st) { return (st.stats && st.stats.totalPurchases >= 5) ? 1500 : (st.coins || 0); } },
      { id: "ach_earned_5k", name: "오천 코인 자산가", emoji: "💰", rarity: "rare", cond: "누적 SC 코인 5,000 SC 획득", max: 5000, val: function (st) { return (st.stats && st.stats.totalEarnedCoins) || st.coins || 0; } },
      { id: "ach_earned_25k", name: "이만오천 부자", emoji: "🏦", rarity: "epic", cond: "누적 SC 코인 25,000 SC 획득", max: 25000, val: function (st) { return (st.stats && st.stats.totalEarnedCoins) || st.coins || 0; } },
      { id: "ach_earned_100k", name: "십만 코인 재벌", emoji: "🤑", rarity: "legendary", cond: "누적 SC 코인 100,000 SC 획득", max: 100000, val: function (st) { return (st.stats && st.stats.totalEarnedCoins) || st.coins || 0; } }
    ];
    ecoSpecs.forEach(function (e) {
      add({
        id: e.id,
        name: e.name,
        emoji: e.emoji,
        rarity: e.rarity,
        category: "common",
        subCategory: "achievement",
        conditionText: e.cond,
        bonus: e.bonus,
        progress: function (st) { return { cur: Math.min(e.val(st), e.max), max: e.max }; },
        check: function (st) { return e.val(st) >= e.max; }
      });
    });

    // =========================================================
    // 2. 리텐션 & 출석 · 접속 습관 (45종)
    // =========================================================
    var streakSpecs = [
      { id: "streak_1", days: 1, name: "첫 출근 도장", emoji: "🚪", rarity: "normal" },
      { id: "ach_streak_3", days: 3, name: "작심삼일 돌파", emoji: "🔥", rarity: "rare", bonus: { scPct: 3, xpPct: 3, checkInFlat: 15 } },
      { id: "streak_5", days: 5, name: "평일 풀근무", emoji: "💼", rarity: "rare" },
      { id: "ach_streak_7", days: 7, name: "탕비실 출근장인", emoji: "📅", rarity: "epic", bonus: { scPct: 8, xpPct: 5, checkInFlat: 30 } },
      { id: "streak_10", days: 10, name: "열흘의 습관", emoji: "🏅", rarity: "rare" },
      { id: "streak_14", days: 14, name: "2주 연속 개근왕", emoji: "📆", rarity: "epic" },
      { id: "streak_21", days: 21, name: "21일 뇌과학 각인", emoji: "🧠", rarity: "epic" },
      { id: "streak_30", days: 30, name: "한 달의 지배자", emoji: "👑", rarity: "epic" },
      { id: "streak_40", days: 40, name: "마흔 밤의 승부사", emoji: "⚡", rarity: "unique" },
      { id: "streak_50", days: 50, name: "반백일 살아남은 자", emoji: "💎", rarity: "unique" },
      { id: "streak_77", days: 77, name: "럭키 세븐티세븐", emoji: "🎰", rarity: "legendary" },
      { id: "streak_100", days: 100, name: "백일장 장원급제", emoji: "💯", rarity: "legendary" },
      { id: "streak_150", days: 150, name: "스낵게임즈 명예이사", emoji: "🏛️", rarity: "legendary" },
      { id: "streak_200", days: 200, name: "이백일의 전설", emoji: "🐉", rarity: "hyper" },
      { id: "streak_365", days: 365, name: "1년 365일 개근신", emoji: "🌌", rarity: "hyper" }
    ];
    streakSpecs.forEach(function (s) {
      add({
        id: s.id,
        name: s.name,
        emoji: s.emoji,
        rarity: s.rarity,
        category: "retention",
        subCategory: "streak",
        conditionText: s.days + "일 연속 출석 체크 달성 (최고 기록 기준)",
        bonus: s.bonus,
        progress: function (st) {
          var best = Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0);
          return { cur: Math.min(best, s.days), max: s.days };
        },
        check: function (st) {
          var best = Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0);
          return best >= s.days;
        }
      });
    });

    // 누적 출석 (15종)
    var totalCheckInSpecs = [
      { days: 2, name: "이틀째 재방문", emoji: "👋", rarity: "normal" },
      { days: 4, name: "출석 부지런러", emoji: "⏰", rarity: "normal" },
      { days: 6, name: "여섯 번의 만남", emoji: "🌱", rarity: "normal" },
      { days: 10, name: "누적 열 번 출도장", emoji: "📍", rarity: "rare" },
      { days: 15, name: "보름달 출석러", emoji: "🌕", rarity: "rare" },
      { days: 20, name: "스무 번의 인연", emoji: "🤝", rarity: "rare" },
      { days: 30, name: "누적 한 달 출근", emoji: "🗓️", rarity: "epic" },
      { days: 45, name: "사십오일 단골", emoji: "☕", rarity: "epic" },
      { days: 60, name: "두 달치 탕비실 지분", emoji: "🍪", rarity: "epic" },
      { days: 80, name: "팔십 일의 기록", emoji: "📜", rarity: "unique" },
      { days: 100, name: "누적 백일 클럽", emoji: "🎖️", rarity: "unique" },
      { days: 125, name: "백이십오일 성실왕", emoji: "🌟", rarity: "legendary" },
      { days: 150, name: "오개월 터줏대감", emoji: "🏠", rarity: "legendary" },
      { days: 200, name: "이백일 고인물", emoji: "🗿", rarity: "legendary" },
      { days: 300, name: "삼백일 명예시민", emoji: "🏙️", rarity: "hyper" }
    ];
    totalCheckInSpecs.forEach(function (c) {
      add({
        id: "total_ci_" + c.days,
        name: c.name,
        emoji: c.emoji,
        rarity: c.rarity,
        category: "retention",
        subCategory: "total_checkin",
        conditionText: "누적 출석 체크 " + c.days + "회 달성",
        progress: function (st) {
          var cur = Math.max((st.stats && st.stats.totalCheckIns) || 0, st.lastCheckIn ? 1 : 0);
          return { cur: Math.min(cur, c.days), max: c.days };
        },
        check: function (st) {
          var cur = Math.max((st.stats && st.stats.totalCheckIns) || 0, st.lastCheckIn ? 1 : 0);
          return cur >= c.days;
        }
      });
    });

    // 시간대 · 플레이 패턴 리텐션 (15종)
    var timeSlotSpecs = [
      { id: "time_morning_1", slot: "morning", count: 1, name: "모닝 커피 스내커", emoji: "🌅", rarity: "normal", cond: "오전(06~10시) 출근길 플레이 1회" },
      { id: "time_morning_5", slot: "morning", count: 5, name: "지옥철 생존러", emoji: "🚇", rarity: "rare", cond: "오전(06~10시) 출근길 플레이 5회" },
      { id: "time_morning_15", slot: "morning", count: 15, name: "미라클 모닝러", emoji: "☀️", rarity: "epic", cond: "오전(06~10시) 출근길 플레이 15회" },
      { id: "time_lunch_1", slot: "lunch", count: 1, name: "식곤증 퇴치자", emoji: "🍱", rarity: "normal", cond: "점심시간(11~14시) 플레이 1회" },
      { id: "time_lunch_5", slot: "lunch", count: 5, name: "점심 10분 순삭러", emoji: "🍜", rarity: "rare", cond: "점심시간(11~14시) 플레이 5회" },
      { id: "time_lunch_15", slot: "lunch", count: 15, name: "탕비실 점심 황제", emoji: "👑", rarity: "epic", cond: "점심시간(11~14시) 플레이 15회" },
      { id: "time_evening_1", slot: "evening", count: 1, name: "6시 땡! 퇴근러", emoji: "🌆", rarity: "normal", cond: "저녁(18~21시) 칼퇴 시간대 플레이 1회" },
      { id: "time_evening_5", slot: "evening", count: 5, name: "저녁 있는 스낵", emoji: "🍻", rarity: "rare", cond: "저녁(18~21시) 칼퇴 시간대 플레이 5회" },
      { id: "time_evening_15", slot: "evening", count: 15, name: "칼퇴 워라밸 마스터", emoji: "🏃", rarity: "epic", cond: "저녁(18~21시) 칼퇴 시간대 플레이 15회" },
      { id: "time_night_1", slot: "night", count: 1, name: "야근 중 딴짓", emoji: "🌙", rarity: "normal", cond: "심야(22~05시) 플레이 1회" },
      { id: "time_night_5", slot: "night", count: 5, name: "새벽 도파민 사냥꾼", emoji: "🦉", rarity: "rare", cond: "심야(22~05시) 플레이 5회" },
      { id: "time_night_15", slot: "night", count: 15, name: "불면증 밤의 제왕", emoji: "🦇", rarity: "unique", cond: "심야(22~05시) 플레이 15회" }
    ];
    timeSlotSpecs.forEach(function (ts) {
      add({
        id: ts.id,
        name: ts.name,
        emoji: ts.emoji,
        rarity: ts.rarity,
        category: "retention",
        subCategory: "timeslot",
        conditionText: ts.cond,
        progress: function (st) {
          var v = (st.stats && st.stats.timeSlots && st.stats.timeSlots[ts.slot]) || 0;
          return { cur: Math.min(v, ts.count), max: ts.count };
        },
        check: function (st) {
          var v = (st.stats && st.stats.timeSlots && st.stats.timeSlots[ts.slot]) || 0;
          return v >= ts.count;
        }
      });
    });

    // 올타임 & 주말·집중 패턴 (3종)
    add({
      id: "time_all_rounder",
      name: "24시간 스낵 풀가동",
      emoji: "🕰️",
      rarity: "unique",
      category: "retention",
      subCategory: "timeslot",
      conditionText: "아침·점심·저녁·심야 4개 시간대 모두 플레이",
      progress: function (st) {
        var s = (st.stats && st.stats.timeSlots) || {};
        var c = (s.morning > 0 ? 1 : 0) + (s.lunch > 0 ? 1 : 0) + (s.evening > 0 ? 1 : 0) + (s.night > 0 ? 1 : 0);
        return { cur: c, max: 4 };
      },
      check: function (st) {
        var s = (st.stats && st.stats.timeSlots) || {};
        return s.morning > 0 && s.lunch > 0 && s.evening > 0 && s.night > 0;
      }
    });
    add({
      id: "ret_daily_rp_1000",
      name: "오늘 하루 불태웠다",
      emoji: "🔥",
      rarity: "rare",
      category: "retention",
      subCategory: "timeslot",
      conditionText: "하루 랭킹 점수(dailyScore) 1,000점 이상 달성",
      progress: function (st) { return { cur: Math.min(st.dailyScore || 0, 1000), max: 1000 }; },
      check: function (st) { return (st.dailyScore || 0) >= 1000; }
    });
    add({
      id: "ret_daily_rp_5000",
      name: "일간 하드캐리 전설",
      emoji: "☄️",
      rarity: "legendary",
      category: "retention",
      subCategory: "timeslot",
      conditionText: "하루 랭킹 점수(dailyScore) 5,000점 이상 달성",
      progress: function (st) { return { cur: Math.min(st.dailyScore || 0, 5000), max: 5000 }; },
      check: function (st) { return (st.dailyScore || 0) >= 5000; }
    });

    // =========================================================
    // 3. 카톡 공유 & 소셜 · 라이벌 (35종)
    // =========================================================
    var shareSpecs = [
      { count: 1, name: "첫 카톡 삐삐", emoji: "💌", rarity: "normal" },
      { count: 3, name: "단톡방 소식통", emoji: "📢", rarity: "normal" },
      { count: 5, name: "링크 배달부", emoji: "📬", rarity: "normal" },
      { count: 10, name: "단톡방 분위기 메이커", emoji: "📣", rarity: "rare" },
      { count: 15, name: "카톡 밈 전도사", emoji: "💬", rarity: "rare" },
      { count: 25, name: "바이럴 마케터", emoji: "📈", rarity: "epic" },
      { count: 40, name: "단톡방 인플루언서", emoji: "✨", rarity: "epic" },
      { count: 60, name: "카톡방 실세", emoji: "🕶️", rarity: "unique" },
      { count: 100, name: "인간 확성기", emoji: "📡", rarity: "unique" },
      { count: 150, name: "K-스낵 홍보대사", emoji: "🌐", rarity: "legendary" },
      { count: 250, name: "바이럴 폭풍의 눈", emoji: "🌪️", rarity: "legendary" },
      { count: 500, name: "밈의 발원지", emoji: "⚡", rarity: "hyper" }
    ];
    shareSpecs.forEach(function (sh) {
      add({
        id: "share_" + sh.count,
        name: sh.name,
        emoji: sh.emoji,
        rarity: sh.rarity,
        category: "social",
        subCategory: "share",
        conditionText: "카톡/SNS 공유 누적 " + sh.count + "회 달성",
        progress: function (st) { return { cur: Math.min((st.stats && st.stats.snsShares) || 0, sh.count), max: sh.count }; },
        check: function (st) { return ((st.stats && st.stats.snsShares) || 0) >= sh.count; }
      });
    });

    // 일일 공유 한도(5장) 채우기 (5종)
    var fullShareSpecs = [
      { days: 1, name: "오늘의 티켓 풀수급", emoji: "🎫", rarity: "rare" },
      { days: 3, name: "사흘 연속 풀공유", emoji: "🎟️", rarity: "epic" },
      { days: 7, name: "주간 티켓 농장주", emoji: "🌾", rarity: "epic" },
      { days: 15, name: "황금 티켓 채굴왕", emoji: "⛏️", rarity: "unique" },
      { days: 30, name: "카톡 공유 종결자", emoji: "👑", rarity: "legendary" }
    ];
    fullShareSpecs.forEach(function (fs) {
      add({
        id: "share_full_" + fs.days,
        name: fs.name,
        emoji: fs.emoji,
        rarity: fs.rarity,
        category: "social",
        subCategory: "share_full",
        conditionText: "일일 카톡 공유 티켓 한도 채우기 " + fs.days + "일 달성",
        progress: function (st) { return { cur: Math.min((st.stats && st.stats.snsFullDays) || 0, fs.days), max: fs.days }; },
        check: function (st) { return ((st.stats && st.stats.snsFullDays) || 0) >= fs.days; }
      });
    });

    // 황금 티켓 뽑기 마일스톤 (8종)
    var drawSpecs = [
      { count: 1, name: "첫 황금 티켓 개봉", emoji: "🃏", rarity: "normal" },
      { count: 3, name: "티켓 3연차", emoji: "🎴", rarity: "rare" },
      { count: 5, name: "유니크 맛 좀 본 자", emoji: "💚", rarity: "rare" },
      { count: 10, name: "황금 티켓 10연차", emoji: "✨", rarity: "epic" },
      { count: 20, name: "티켓 가챠 장인", emoji: "🎰", rarity: "epic" },
      { count: 35, name: "레전더리 수집광", emoji: "🌟", rarity: "unique" },
      { count: 50, name: "오십 장의 축복", emoji: "🏆", rarity: "legendary" },
      { count: 100, name: "황금 티켓 백만장자", emoji: "👑", rarity: "hyper" }
    ];
    drawSpecs.forEach(function (dr) {
      add({
        id: "sns_draw_" + dr.count,
        name: dr.name,
        emoji: dr.emoji,
        rarity: dr.rarity,
        category: "social",
        subCategory: "ticket_draw",
        conditionText: "황금 티켓(SNS 카드) 뽑기 " + dr.count + "회 실행",
        progress: function (st) { return { cur: Math.min((st.stats && st.stats.snsDraws) || 0, dr.count), max: dr.count }; },
        check: function (st) { return ((st.stats && st.stats.snsDraws) || 0) >= dr.count; }
      });
    });

    // 도전장 · 라이벌 대전 (10종)
    var chalSpecs = [
      { id: "ach_challenger", count: 1, name: "단톡방 승부사", emoji: "⚔️", rarity: "rare", bonus: { scPct: 5, xpPct: 8, checkInFlat: 0 } },
      { id: "chal_3", count: 3, name: "도전장 3연타", emoji: "🥊", rarity: "rare" },
      { id: "chal_5", count: 5, name: "동네 쌈닭", emoji: "🐓", rarity: "rare" },
      { id: "chal_10", count: 10, name: "결투 신청 마니아", emoji: "🤺", rarity: "epic" },
      { id: "chal_20", count: 20, name: "랭킹 저격수", emoji: "🎯", rarity: "epic" },
      { id: "chal_35", count: 35, name: "라이벌 학살자", emoji: "💥", rarity: "unique" },
      { id: "chal_50", count: 50, name: "무패의 도전자", emoji: "🛡️", rarity: "unique" },
      { id: "chal_75", count: 75, name: "아레나 챔피언", emoji: "🏟️", rarity: "legendary" },
      { id: "chal_100", count: 100, name: "백전백승 검투사", emoji: "⚔️", rarity: "legendary" },
      { id: "chal_150", count: 150, name: "단톡방 무림고수", emoji: "🐉", rarity: "hyper" }
    ];
    chalSpecs.forEach(function (ch) {
      add({
        id: ch.id,
        name: ch.name,
        emoji: ch.emoji,
        rarity: ch.rarity,
        category: "social",
        subCategory: "challenge",
        conditionText: "도전장 공유 또는 도전 참여 " + ch.count + "회",
        bonus: ch.bonus,
        progress: function (st) { return { cur: Math.min((st.stats && st.stats.challengeCount) || 0, ch.count), max: ch.count }; },
        check: function (st) { return ((st.stats && st.stats.challengeCount) || 0) >= ch.count; }
      });
    });

    // =========================================================
    // 4. 개별 게임 마스터리 (30종 × 7개 = 210종)
    // =========================================================
    var GAME_TITLE_THEMES = [
      { id: "bridge-commander", label: "브릿지 커맨더", emoji: "🎖️", isGame: true, t: ["신병 사수", "스쿼드 분대장", "화력 지원관", "전술 지휘관", "다리의 지배자", "무결점 전술 사령관", "브릿지 폭격왕"] },
      { id: "count-gacha-masters", label: "COUNT GACHA MASTERS", emoji: "🏃", isGame: true, t: ["1인 군단", "배수 계산가", "레어 군단장", "에픽 지휘관", "하이퍼 군단 소환사", "확률의 신", "가챠 천장 파괴자"] },
      { id: "santa-mailbox", label: "산타의 비밀 우체통", emoji: "📮", isGame: false, t: ["첫 비밀 편지", "산타 조수", "루돌프 집배원", "비밀 추신 해독가", "크리스마스 요정", "2027 행운 배달부", "트로이 목마 장인"] },
      { id: "xmas-pinggye", label: "2026 연말 생존 유형", emoji: "🎄", isGame: false, t: ["연말 핑계 입문자", "카톡 명분 제조기", "썸 판독기", "궁합 점수 수집가", "연말 플러팅 장인", "크리스마스 약속왕", "붕어빵형 솔로 탈출"] },
      { id: "walletdefense", label: "내 지갑을 지켜라!", emoji: "👛", isGame: true, t: ["짠테크 새내기", "볼펜 방어병", "형광펜 바운서", "당근존 역관광러", "매직펜 철벽수비", "월급 300만 수호신", "배달앱 유혹 절단기"] },
      { id: "six-oclock-survivors", label: "퇴근길 서바이버즈", emoji: "⚔️", isGame: true, t: ["야근 피해자", "대시 생존자", "스킬 시너지러", "6시 땡! 칼퇴 학살자", "상사 몹 브레이커", "야근 몹 멸망자", "뱀서라이크 퇴근신"] },
      { id: "office", label: "대한민국 직장인 생존기", emoji: "🏢", isGame: true, t: ["수습 사원", "눈치 55단", "여의도 파벌원", "황금비율 성과급러", "가면 균열 억제자", "판교 임원 등극자", "대기업 회장님"] },
      { id: "dev-survival", label: "개발자로 살아남기", emoji: "💻", isGame: true, t: ["코딩 뉴비", "try-catch 장인", "기술부채 청산러", "가동률 99.99% 수호자", "장애 QTE 킬러", "레전더리 CTO", "해피해킹의 현자"] },
      { id: "realtime-trends", label: "실시간 검색어 Top 10", emoji: "📡", isGame: false, t: ["이슈 구경꾼", "세대별 분석가", "궤적선 추적자", "빈집 키워드 사냥꾼", "트렌드 영수증러", "실검 예언자", "알고리즘 마스터"] },
      { id: "marketer-survival", label: "마케터로 살아남기", emoji: "📈", isGame: true, t: ["AE 인턴", "ROAS 방어병", "소재 A/B 테스터", "대표님 밈 해독가", "품절 대란 수습반장", "전설의 CMO", "퍼포먼스 괴물"] },
      { id: "chaos-battle", label: "오늘도 한탕주의", emoji: "⚡", isGame: true, t: ["소매치기 입문", "카오스 약탈자", "기습 도발러", "한탕주의 억만장자", "서리 마스터", "약탈의 제왕", "전설의 한탕 신"] },
      { id: "calculator", label: "스낵 만능 계산기", emoji: "🧮", isGame: false, t: ["1+1 계산러", "퍼센트 암산가", "부가세 마스터", "인간 엑셀", "메모 히스토리 장인", "0.1원 단위 정산가", "공대생의 뇌"] },
      { id: "mbti-match", label: "K-스낵 심리연구소", emoji: "💘", isGame: false, t: ["과몰입 입문자", "썸/손절 감별사", "카톡 말투 분석가", "팩폭 궁합 마스터", "플러팅 판독기", "인간 MBTI 사전", "연애 심리 박사"] },
      { id: "char-counter", label: "합격의 글자수 판독기", emoji: "✍️", isGame: false, t: ["자소서 첫 줄", "공백 포함 장인", "바이트 계산가", "서류 광탈 종결자", "블로그 원고 장인", "1000자 완벽주의자", "합격 부적 보유자"] },
      { id: "leave-calculator", label: "K-직장인 생존 달력", emoji: "📅", isGame: false, t: ["연차 계산러", "공휴일 헌터", "대체휴일 감별사", "샌드위치 연휴 설계자", "디데이 카운터", "연차 소진 마스터", "황금연휴 연금술사"] },
      { id: "nbbang", label: "N빵의 신", emoji: "💸", isGame: false, t: ["1/N 입문자", "총무 대행", "영수증 스캐너", "10원 단위 회식 총무", "카톡 송금 독촉왕", "정산의 신", "회식비 수호천사"] },
      { id: "imageresizer", label: "이미지 변환·압축", emoji: "🖼️", isGame: false, t: ["픽셀 입문자", "용량 다이어터", "WebP 변환가", "무손실 압축 장인", "배치 리사이저", "썸네일 연금술사", "초고속 이미지 공방"] },
      { id: "mp3tomp4", label: "MP3 to MP4 영상화", emoji: "🎵", isGame: false, t: ["오디오 변환러", "파형 아티스트", "커버 아트 장인", "유튜브 업로드 장인", "고음질 인코더", "사운드 비주얼리스트", "1인 미디어 프로"] },
      { id: "videoeditor", label: "영상 조정·압축", emoji: "🎬", isGame: false, t: ["컷 편집 뉴비", "10MB 통과러", "해상도 조율사", "카톡 전송 최적화 장인", "프레임 다이어터", "모바일 편집왕", "영상 압축 마법사"] },
      { id: "vibe-arcade", label: "바이브아케이드", emoji: "🕹️", isGame: false, t: ["팝업 구경꾼", "AI 앱 탐험가", "프롬프트 수집가", "바이브 코딩 큐레이터", "트렌드 얼리어답터", "아케이드 VIP", "AI 창작 후원자"] },
      { id: "k-snack-news", label: "K-스낵 뉴스", emoji: "📰", isGame: false, t: ["3분 독자", "헤드라인 스캐너", "팩트 체크러", "낚시 기사 감별사", "아침 브리핑러", "여의도 정보통", "걸어다니는 시사상식"] },
      { id: "passforge", label: "PassForge 보안 워크스테이션", emoji: "🔐", isGame: false, t: ["암호 입문자", "특수문자 조합가", "엔트로피 수호자", "해킹 불가 철벽", "패스워드 금고지기", "화이트 해커", "사이버 보안 사령관"] },
      { id: "balance-game", label: "극한 밸런스 게임", emoji: "⚖️", isGame: false, t: ["짬뽕파 입문", "탕수육 부먹파", "단톡방 토론가", "극한 논쟁 종결자", "소수 의견 수호자", "황금 밸런스 심판", "500제 토론왕"] },
      { id: "vault-king", label: "방치하면 털린다!", emoji: "🏦", isGame: true, t: ["금고 문지기", "자물쇠 장인", "빈집털이 경계병", "철벽 금고 제왕", "알람 트랩 마스터", "방치불가 억만장자", "금고 요새 사령관"] },
      { id: "kakao-luck-defense", label: "단톡방 용병단", emoji: "🎲", isGame: true, t: ["1성 용병 소환사", "합성 운빨러", "웨이브 방어병", "신화 용병 지휘관", "황금 주사위 보유자", "단톡방 운빨의 신", "5분 순삭 디펜스왕"] },
      { id: "korea-life-sim", label: "대한민국 인생 시뮬", emoji: "🧬", isGame: true, t: ["흙수저 출발", "학자금 완납러", "내 집 마련 도전자", "강남 자가 달성자", "패시브 인컴 부자", "K-인생 만렙자", "인생 회차 고인물"] },
      { id: "mbti-survival-game", label: "과몰입 성향 생존기", emoji: "🧠", isGame: true, t: ["E/I 판별자", "T/F 밸런서", "기력 관리 장인", "성향 생존 마스터", "사회성 풀충전자", "16유형 완전체", "MBTI 생존의 신"] },
      { id: "battery-run-game", label: "5시 50분의 결재 도장", emoji: "🔋", isGame: true, t: ["결재 서류 뉴비", "초고속 분류기", "콤보 도장러", "5시 59분 결재 신", "야근 서류 파쇄기", "도장의 제왕", "빛의 결재 라인"] },
      { id: "lunch-battle-game", label: "점심의 제왕", emoji: "🍱", isGame: true, t: ["메뉴 결정장애", "웨이팅 승리자", "줄서기 달인", "점메추 1티어", "맛집 오픈런 1등", "여의도 미식 제왕", "점심시간 지배자"] },
      { id: "trade-game", label: "인간 지표 판독기", emoji: "📊", isGame: true, t: ["주린이 입문", "떡상 탑승자", "손절 타이밍 장인", "인간 지표 역매매 신", "레버리지 생존자", "월스트리트 한국지부장", "여의도 워렌버핏"] }
    ];

    GAME_TITLE_THEMES.forEach(function (gm) {
      var stages = [
        { suffix: "1", rarity: "normal", cond: gm.label + " 첫 플레이(이용) 1회", max: 1, get: function (st) { return Math.max((st.stats && st.stats.gamePlayCounts && st.stats.gamePlayCounts[gm.id]) || 0, (st.playedGames || []).indexOf(gm.id) >= 0 ? 1 : 0); } },
        { suffix: "2", rarity: "rare", cond: gm.label + " 누적 3회 플레이(이용)", max: 3, get: function (st) { return (st.stats && st.stats.gamePlayCounts && st.stats.gamePlayCounts[gm.id]) || ((st.playedGames || []).indexOf(gm.id) >= 0 ? 1 : 0); } },
        { suffix: "3", rarity: "rare", cond: gm.label + " 누적 RP 300점 이상 달성", max: 300, get: function (st) { return (st.gameRp && st.gameRp[gm.id]) || 0; } },
        { suffix: "4", rarity: "epic", cond: gm.label + " 누적 10회 플레이(이용)", max: 10, get: function (st) { return (st.stats && st.stats.gamePlayCounts && st.stats.gamePlayCounts[gm.id]) || 0; } },
        { suffix: "5", rarity: "unique", cond: gm.label + " 누적 RP 1,500점 이상 달성", max: 1500, get: function (st) { return (st.gameRp && st.gameRp[gm.id]) || 0; } },
        { suffix: "6", rarity: "legendary", cond: gm.label + " 누적 RP 5,000점 이상 달성", max: 5000, get: function (st) { return (st.gameRp && st.gameRp[gm.id]) || 0; } },
        { suffix: "7", rarity: gm.isGame ? "epic" : "rare", cond: gm.label + " 누적 플레이 타임 5분(300초) 달성", max: 300, get: function (st) { return (st.playTimeSec && st.playTimeSec[gm.id]) || 0; } }
      ];
      stages.forEach(function (sg, idx) {
        add({
          id: "gm_" + gm.id.replace(/-/g, "_") + "_" + sg.suffix,
          name: gm.t[idx],
          emoji: gm.emoji,
          rarity: sg.rarity,
          category: "game",
          subCategory: gm.id,
          gameId: gm.id,
          gameLabel: gm.label,
          conditionText: sg.cond,
          progress: function (st) { return { cur: Math.min(sg.get(st), sg.max), max: sg.max }; },
          check: function (st) { return sg.get(st) >= sg.max; }
        });
      });
    });

    // =========================================================
    // 5. 칭호 상점: SC 코인 · 황금 티켓 · 리텐션 조건부 구매 (50종)
    // =========================================================
    var scShopSpecs = [
      // 노멀 5개 (300 ~ 500 SC)
      { id: "shop_sc_1", name: "동전 줍는 다람쥐", emoji: "🐿️", rarity: "normal", coins: 300 },
      { id: "shop_sc_2", name: "바삭한 소금빵", emoji: "🥐", rarity: "normal", coins: 350 },
      { id: "shop_sc_3", name: "자판기 VIP", emoji: "🥫", rarity: "normal", coins: 400 },
      { id: "shop_sc_4", name: "편의점 1+1 헌터", emoji: "🏪", rarity: "normal", coins: 450 },
      { id: "shop_sc_5", name: "소확행 플렉서", emoji: "🪙", rarity: "normal", coins: 500 },
      // 레어 7개 (1,000 ~ 2,000 SC)
      { id: "shop_sc_6", name: "아아 수혈자", emoji: "🧋", rarity: "rare", coins: 1000 },
      { id: "shop_sc_7", name: "법카 플렉서", emoji: "💳", rarity: "rare", coins: 1200 },
      { id: "shop_sc_8", name: "탕비실 마카롱 수집가", emoji: "🧁", rarity: "rare", coins: 1400 },
      { id: "shop_sc_9", name: "치킨 무제한 주문러", emoji: "🍗", rarity: "rare", coins: 1600 },
      { id: "shop_sc_10", name: "택시 할증 무시자", emoji: "🚕", rarity: "rare", coins: 1800 },
      { id: "shop_sc_11", name: "배달비 무료 클럽", emoji: "🛵", rarity: "rare", coins: 1900 },
      { id: "shop_sc_12", name: "스낵코인 저축왕", emoji: "🐷", rarity: "rare", coins: 2000 },
      // 에픽 6개 (3,500 ~ 6,000 SC)
      { id: "shop_sc_13", name: "샴페인 터뜨리는 밤", emoji: "🥂", rarity: "epic", coins: 3500 },
      { id: "shop_sc_14", name: "칼퇴 스포츠카", emoji: "🏎️", rarity: "epic", coins: 4000 },
      { id: "shop_sc_15", name: "오마카세 단골", emoji: "🍣", rarity: "epic", coins: 4500 },
      { id: "shop_sc_16", name: "성수동 팝업 VIP", emoji: "🛍️", rarity: "epic", coins: 5000 },
      { id: "shop_sc_17", name: "호캉스 스위트룸", emoji: "🏨", rarity: "epic", coins: 5500 },
      { id: "shop_sc_18", name: "코인 부자 1티어", emoji: "💰", rarity: "epic", coins: 6000 },
      // 유니크 4개 (8,000 ~ 12,000 SC)
      { id: "shop_sc_19", name: "다이아몬드 수저", emoji: "💎", rarity: "unique", coins: 8000 },
      { id: "shop_sc_20", name: "여의도 펀드매니저", emoji: "🦊", rarity: "unique", coins: 9500 },
      { id: "shop_sc_21", name: "한강뷰 펜트하우스", emoji: "🏙️", rarity: "unique", coins: 11000 },
      { id: "shop_sc_22", name: "스낵 캐피탈 대표", emoji: "🎩", rarity: "unique", coins: 12000 },
      // 레전더리 2개 (18,000 ~ 22,000 SC)
      { id: "shop_sc_23", name: "황금 왕관의 주인", emoji: "👑", rarity: "legendary", coins: 18000 },
      { id: "shop_sc_24", name: "화성 갈끄니까", emoji: "🚀", rarity: "legendary", coins: 22000 },
      // 하이퍼 1개 (30,000 SC)
      { id: "shop_sc_25", name: "K-스낵 억만장자", emoji: "🌟", rarity: "hyper", coins: 30000 }
    ];
    scShopSpecs.forEach(function (sp) {
      add({
        id: sp.id,
        name: sp.name,
        emoji: sp.emoji,
        rarity: sp.rarity,
        category: "shop",
        subCategory: "shop_sc",
        cost: { coins: sp.coins, snsCards: 0 },
        conditionText: "칭호 상점에서 " + sp.coins.toLocaleString() + " SC 코인으로 구매",
        check: function () { return false; }
      });
    });

    // 황금 티켓 전용 상점 (15종)
    var ticketShopSpecs = [
      { id: "shop_tk_1", name: "황금 티켓 입문자", emoji: "🎫", rarity: "rare", tickets: 3 },
      { id: "shop_tk_2", name: "단톡방 첫 공지", emoji: "💬", rarity: "rare", tickets: 3 },
      { id: "shop_tk_3", name: "공유 요정", emoji: "🧚", rarity: "rare", tickets: 3 },
      { id: "shop_tk_4", name: "카톡 알림 폭격기", emoji: "🔔", rarity: "epic", tickets: 8 },
      { id: "shop_tk_5", name: "골든 패스 소지자", emoji: "✨", rarity: "epic", tickets: 8 },
      { id: "shop_tk_6", name: "단톡방 꿀팁 마스터", emoji: "🍯", rarity: "epic", tickets: 8 },
      { id: "shop_tk_7", name: "황금 비둘기", emoji: "🕊️", rarity: "epic", tickets: 15 },
      { id: "shop_tk_8", name: "선물 뿌리는 산타", emoji: "🎅", rarity: "epic", tickets: 15 },
      { id: "shop_tk_9", name: "티켓 수집가", emoji: "🗂️", rarity: "epic", tickets: 15 },
      { id: "shop_tk_10", name: "황금 공작새", emoji: "🦚", rarity: "unique", tickets: 30 },
      { id: "shop_tk_11", name: "K-바이럴 앰배서더", emoji: "📣", rarity: "unique", tickets: 30 },
      { id: "shop_tk_12", name: "골든 앰배서더", emoji: "🏵️", rarity: "unique", tickets: 30 },
      { id: "shop_tk_13", name: "50티켓 골든 VIP", emoji: "🏆", rarity: "legendary", tickets: 50 },
      { id: "shop_tk_14", name: "단톡방 절대권력", emoji: "⚡", rarity: "legendary", tickets: 50 },
      { id: "shop_tk_15", name: "황금 티켓의 제왕", emoji: "👑", rarity: "hyper", tickets: 100 }
    ];
    ticketShopSpecs.forEach(function (tk) {
      add({
        id: tk.id,
        name: tk.name,
        emoji: tk.emoji,
        rarity: tk.rarity,
        category: "shop",
        subCategory: "shop_ticket",
        cost: { coins: 0, snsCards: tk.tickets },
        conditionText: "카톡 공유 황금 티켓 " + tk.tickets + "장으로 구매",
        check: function () { return false; }
      });
    });

    // 리텐션 조건부 구매 상점 (10종)
    var gatedShopSpecs = [
      { id: "shop_gate_10d_sc", name: "10일 개근 스페셜 배지", emoji: "🎖️", rarity: "rare", coins: 1200, tickets: 0, gateText: "10일 연속 출석 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 10; } },
      { id: "shop_gate_10d_tk", name: "열흘의 황금 초대장", emoji: "🎫", rarity: "epic", coins: 0, tickets: 5, gateText: "10일 연속 출석 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 10; } },
      { id: "shop_gate_30d_sc", name: "월간 출석 VIP 블랙카드", emoji: "🖤", rarity: "epic", coins: 3500, tickets: 0, gateText: "30일 연속 출석 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 30; } },
      { id: "shop_gate_30d_tk", name: "30일 단톡방 수호자", emoji: "🌟", rarity: "unique", coins: 0, tickets: 12, gateText: "30일 연속 출석 + 카톡 공유 15회 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 30 && ((st.stats && st.stats.snsShares) || 0) >= 15; } },
      { id: "shop_gate_30d_mix", name: "판교 정직원 사원증", emoji: "💼", rarity: "unique", coins: 5000, tickets: 0, gateText: "30일 연속 출석 + 게임 15종 플레이 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 30 && (st.playedGames || []).length >= 15; } },
      { id: "shop_gate_50d_sc", name: "반백일 플래티넘 인장", emoji: "💎", rarity: "legendary", coins: 8000, tickets: 0, gateText: "50일 연속 출석 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 50; } },
      { id: "shop_gate_50d_tk", name: "50일 황금 대제", emoji: "👑", rarity: "legendary", coins: 0, tickets: 25, gateText: "50일 연속 출석 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 50; } },
      { id: "shop_gate_50d_mix", name: "불멸의 스낵 레전드", emoji: "🔥", rarity: "hyper", coins: 10000, tickets: 15, gateText: "50일 연속 출석 + 3단 올클리어 10회 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 50 && ((st.stats && st.stats.allClearCount) || 0) >= 10; } },
      { id: "shop_gate_100d_sc", name: "100일 명예의 전당 각인", emoji: "🏛️", rarity: "hyper", coins: 15000, tickets: 0, gateText: "100일 연속 출석 달성 시 구매 가능", gateCheck: function (st) { return Math.max(st.streak || 0, (st.stats && st.stats.maxStreak) || 0) >= 100; } },
      { id: "shop_gate_dex30_tk", name: "도감 30종 정복자 왕관", emoji: "🐉", rarity: "hyper", coins: 0, tickets: 30, gateText: "30종 전 게임 플레이 달성 시 구매 가능", gateCheck: function (st) { return (st.playedGames || []).length >= 30; } }
    ];
    gatedShopSpecs.forEach(function (gs) {
      var priceParts = [];
      if (gs.coins > 0) priceParts.push(gs.coins.toLocaleString() + " SC");
      if (gs.tickets > 0) priceParts.push("황금 티켓 " + gs.tickets + "장");
      add({
        id: gs.id,
        name: gs.name,
        emoji: gs.emoji,
        rarity: gs.rarity,
        category: "shop",
        subCategory: "shop_gated",
        cost: { coins: gs.coins, snsCards: gs.tickets },
        gateCheck: gs.gateCheck,
        conditionText: gs.gateText + " · 가격: " + priceParts.join(" + "),
        check: function () { return false; }
      });
    });

    return list;
  }

  var TITLE_CATALOG = buildTitleCatalog();

  var SHOP_ITEMS = [
    {
      id: "profile_frame_gold",
      gameId: "portal",
      gameTitle: "포털 공통 · 장착형",
      category: "equip",
      rarity: "legendary",
      name: "황금 스낵 VIP 테두리",
      desc: "HUD·프로필에 황금 테두리 적용 + 보상 코인 보너스",
      price: 600,
      emoji: "👑",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 10, xpPct: 0 },
      perLevel: { scPct: 4, xpPct: 0 }
    },
    {
      id: "frame_neon_cyber",
      gameId: "portal",
      gameTitle: "포털 공통 · 장착형",
      category: "equip",
      rarity: "rare",
      name: "네온 아케이드 테두리",
      desc: "HUD·프로필에 사이버 네온 글로우 + 보상 XP 보너스",
      price: 350,
      emoji: "💠",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 0, xpPct: 10 },
      perLevel: { scPct: 0, xpPct: 4 }
    },
    {
      id: "charm_lucky_cat",
      gameId: "portal",
      gameTitle: "포털 공통 · 부적",
      category: "equip",
      rarity: "rare",
      name: "탕비실 마네키네코 부적",
      desc: "장착 시 모든 게임·미션 코인 보상 증가",
      price: 320,
      emoji: "🐱",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 12, xpPct: 0 },
      perLevel: { scPct: 5, xpPct: 0 }
    },
    {
      id: "charm_overtime_shield",
      gameId: "portal",
      gameTitle: "포털 공통 · 부적",
      category: "equip",
      rarity: "epic",
      name: "칼퇴 수호 부적",
      desc: "장착 시 모든 경험치(XP) 획득량 대폭 증가",
      price: 480,
      emoji: "🧿",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 3, xpPct: 14 },
      perLevel: { scPct: 2, xpPct: 5 }
    },
    {
      id: "snack_box",
      gameId: "portal",
      gameTitle: "포털 공통 · 럭키박스",
      category: "consumable",
      rarity: "legendary",
      name: "미스터리 스낵 럭키박스",
      desc: "인벤토리에서 개봉! 랜덤 SC, XP, 스낵 가루, 부스터 획득",
      price: 220,
      emoji: "🎁",
      consumable: true
    },
    {
      id: "xp_booster",
      gameId: "portal",
      gameTitle: "포털 공통 · 부스터",
      category: "consumable",
      rarity: "common",
      name: "스낵 XP 2배 부스터",
      desc: "구매/사용 시 다음 5회 보상에서 스낵 경험치 2배 획득",
      price: 150,
      emoji: "🚀",
      consumable: true
    },
    {
      id: "coin_booster",
      gameId: "portal",
      gameTitle: "포털 공통 · 부스터",
      category: "consumable",
      rarity: "rare",
      name: "스낵 코인 1.5배 티켓",
      desc: "사용 시 다음 5회 보상에서 스낵 코인 1.5배 획득",
      price: 180,
      emoji: "🎫",
      consumable: true
    },
    {
      id: "life_chaebol",
      gameId: "korea-life-sim",
      gameTitle: "대한민국 인생 시뮬레이터",
      category: "game",
      rarity: "hyper",
      name: "재벌가 숨겨진 막내아들 스타트 카드",
      desc: "인생 시뮬레이터 금수저 특전 버프 + 장착 시 SC 보너스",
      price: 500,
      emoji: "💎",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 8, xpPct: 4 },
      perLevel: { scPct: 4, xpPct: 2 }
    },
    {
      id: "life_lotto",
      gameId: "korea-life-sim",
      gameTitle: "대한민국 인생 시뮬레이터",
      category: "game",
      rarity: "rare",
      name: "로또 2등 당첨금 보유 스타트",
      desc: "초기 자금 부스트 + 장착 시 소소한 SC 보너스",
      price: 300,
      emoji: "🎟️",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 6, xpPct: 2 },
      perLevel: { scPct: 3, xpPct: 2 }
    },
    {
      id: "mbti_shield",
      gameId: "mbti-survival-game",
      gameTitle: "과몰입 성향 생존기",
      category: "game",
      rarity: "rare",
      name: "사회화 가면 멘탈 방어권",
      desc: "MBTI 생존기 멘탈 소모 완화 특전 + 장착 시 XP 보너스",
      price: 200,
      emoji: "🎭",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 0, xpPct: 7 },
      perLevel: { scPct: 2, xpPct: 3 }
    },
    {
      id: "vault_shield",
      gameId: "vault-king",
      gameTitle: "방치하면 털린다!",
      category: "game",
      rarity: "common",
      name: "금고 절대 방어막 1회 충전",
      desc: "약탈 방어용 특수 보안막 (인벤토리에서 사용 시 보너스 전환 가능)",
      price: 250,
      emoji: "🛡️",
      consumable: true
    },
    {
      id: "chaos_fever",
      gameId: "chaos-battle",
      gameTitle: "오늘도 한탕주의",
      category: "game",
      rarity: "common",
      name: "30초 속보 피버 부스터",
      desc: "카오스 배틀 채굴 행운 부스트 (인벤토리에서 사용 가능)",
      price: 200,
      emoji: "⚡",
      consumable: true
    },
    {"id":"item_portal_normal_a","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"normal","name":"바삭한 기본 과자","desc":"탕비실 입문자용 기본 스낵 보급품 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🍪","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_portal_normal_b","gameId":"portal","gameTitle":"포털 공통","category":"consumable","rarity":"normal","name":"미지근한 캔커피","desc":"잠깐 졸음을 쫓아주는 소모형 스낵 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🥤","consumable":true},
    {"id":"item_portal_rare_a","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"rare","name":"아케이드 이어폰","desc":"집중력을 높여주는 블루 네온 사운드 부적 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🎧","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_portal_rare_b","gameId":"portal","gameTitle":"포털 공통","category":"consumable","rarity":"rare","name":"얼음동동 식혜 팩","desc":"즉시 스낵 코인과 가루를 충전하는 보급 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🧃","consumable":true},
    {"id":"item_portal_epic_a","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"epic","name":"레트로 조이스틱 키캡","desc":"고인물 감성이 담긴 에픽 아케이드 장신구 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🕹️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_portal_epic_b","gameId":"portal","gameTitle":"포털 공통","category":"consumable","rarity":"epic","name":"도파민 에너지 캔","desc":"단번에 경험치와 부스트를 채우는 에픽 보급품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"⚡","consumable":true},
    {"id":"item_portal_unique_a","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"unique","name":"유니크 스낵 VIP 배지","desc":"스낵 포털 상위 유저를 상징하는 에메랄드 성물 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🌟","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_portal_unique_b","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"unique","name":"스낵 마스터 인장","desc":"포털 전역에서 보상 배율을 끌어올리는 유니크 인장 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_portal_legendary_a","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"legendary","name":"전설의 황금 식권","desc":"모든 스낵 게임 보상을 증폭시키는 레전더리 유물 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_portal_legendary_b","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"legendary","name":"불멸의 탕비실 열쇠","desc":"전설 등급 스낵 장인의 특권 아티팩트 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🔥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_portal_hyper_a","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"hyper","name":"하이퍼 코스믹 스낵코어","desc":"K-스낵게임즈 최상위 하이퍼 등급 초월 코어 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_portal_hyper_b","gameId":"portal","gameTitle":"포털 공통","category":"equip","rarity":"hyper","name":"하이퍼 올스타 트로피","desc":"모든 게임과 미션을 지배하는 궁극의 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_count_gacha_masters_normal_a","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"normal","name":"스틱맨 훈련화","desc":"군단 병력의 기본 이동 속도를 다지는 훈련화 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🏃","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_count_gacha_masters_normal_b","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"consumable","rarity":"normal","name":"덧셈(+) 게이트 조각","desc":"사용 시 소량의 SC와 군단 보급을 받는 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🔢","consumable":true},
    {"id":"item_count_gacha_masters_rare_a","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"rare","name":"레어 정예병 투구","desc":"레어 등급 영웅의 지휘력을 담은 전투 투구 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"⚔️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_count_gacha_masters_rare_b","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"consumable","rarity":"rare","name":"미스터리 가챠 토큰","desc":"가챠 게이트 행운을 부르는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🎰","consumable":true},
    {"id":"item_count_gacha_masters_epic_a","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"epic","name":"곱셈(×2) 증폭 방패","desc":"군단 화력을 배로 키우는 에픽 등급 증폭 방패 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_count_gacha_masters_epic_b","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"consumable","rarity":"epic","name":"10연차 천장 주문서","desc":"행운의 가루와 부스트를 즉시 얻는 에픽 주문서 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"📜","consumable":true},
    {"id":"item_count_gacha_masters_unique_a","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"unique","name":"유니크 군단장 망토","desc":"유니크 영웅 덱 편성 시 위엄을 더하는 망토 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🦁","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_count_gacha_masters_unique_b","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"unique","name":"유니크 4인 덱 성배","desc":"출격 덱 시너지를 극대화하는 유니크 성배 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🔱","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_count_gacha_masters_legendary_a","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"legendary","name":"레전더리 드래곤 군기","desc":"적 군단과 보스를 압도하는 전설의 군단 깃발 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🐉","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_count_gacha_masters_legendary_b","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"legendary","name":"레전더리 신화 소환석","desc":"신화 영웅의 기운이 응축된 레전더리 유물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"💫","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_count_gacha_masters_hyper_a","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"hyper","name":"하이퍼 크라우드 제왕관","desc":"무한 증식 군단을 통솔하는 하이퍼 왕관 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_count_gacha_masters_hyper_b","gameId":"count-gacha-masters","gameTitle":"COUNT GACHA MASTERS","category":"game","rarity":"hyper","name":"하이퍼 레인보우 게이트","desc":"모든 게이트를 황금·무지개로 물들이는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🌈","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_santa_mailbox_normal_a","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"normal","name":"하얀 눈꽃 봉투","desc":"따뜻한 연말 인사를 담는 기본 편지 봉투 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"✉️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_santa_mailbox_normal_b","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"consumable","rarity":"normal","name":"작은 트리 촛불","desc":"우체통에 온기를 더하는 노멀 소모 캔들 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🕯️","consumable":true},
    {"id":"item_santa_mailbox_rare_a","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"rare","name":"비밀 추신 인장","desc":"숨겨진 1:1 답장을 여는 레어 밀랍 인장 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"📮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_santa_mailbox_rare_b","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"consumable","rarity":"rare","name":"루돌프 빨간 목도리","desc":"겨울 감성을 채워주는 레어 시즌 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🧣","consumable":true},
    {"id":"item_santa_mailbox_epic_a","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"epic","name":"크리스마스 오르골","desc":"연말 롤링페이퍼의 여운을 남기는 에픽 오르골 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🎄","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_santa_mailbox_epic_b","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"consumable","rarity":"epic","name":"산타의 비밀 소포","desc":"열면 SC와 스낵 가루가 쏟아지는 에픽 소포 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🎁","consumable":true},
    {"id":"item_santa_mailbox_unique_a","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"unique","name":"2027 행운 부적 수정","desc":"새해 행운 점괘를 밝혀주는 유니크 수정구 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🔮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_santa_mailbox_unique_b","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"unique","name":"유니크 황금 썰매 방울","desc":"산타의 특급 배달 버프를 받는 유니크 방울 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🦌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_santa_mailbox_legendary_a","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"legendary","name":"레전더리 북극성 우표","desc":"연말 기적을 부르는 레전더리 한정판 우표 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🌟","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_santa_mailbox_legendary_b","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"legendary","name":"산타클로스 친필 사인","desc":"단 1%만 소장하는 전설의 크리스마스 성물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🎅","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_santa_mailbox_hyper_a","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"hyper","name":"하이퍼 영원한 첫눈","desc":"2027년 대박 운세를 봉인한 하이퍼 크리스탈 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"❄️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_santa_mailbox_hyper_b","gameId":"santa-mailbox","gameTitle":"산타의 비밀 우체통","category":"game","rarity":"hyper","name":"하이퍼 미라클 메일박스","desc":"모든 비밀 추신에 축복을 내리는 하이퍼 우체통 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🌠","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_xmas_pinggye_normal_a","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"normal","name":"따뜻한 붕어빵 봉투","desc":"슈크림·팥 취향을 가르는 기본 생존 간식 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🧁","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_xmas_pinggye_normal_b","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"consumable","rarity":"normal","name":"카톡 안읽씹 방어권","desc":"자연스럽게 연락 명분을 만드는 노멀 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"💬","consumable":true},
    {"id":"item_xmas_pinggye_rare_a","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"rare","name":"겨울 라떼 쿠폰","desc":"데이트 핑계로 딱 좋은 레어 카페 부적 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"☕","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_xmas_pinggye_rare_b","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"consumable","rarity":"rare","name":"썸 궁합 성적표 클립","desc":"상대방 점수를 끌어올리는 레어 소모 스크롤 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🧣","consumable":true},
    {"id":"item_xmas_pinggye_epic_a","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"epic","name":"연말 데이트 패스","desc":"추천 코스 성공률을 높이는 에픽 데이트 패스 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🎟️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_xmas_pinggye_epic_b","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"consumable","rarity":"epic","name":"스파클링 샴페인 잔","desc":"분위기를 단숨에 달구는 에픽 소모 아이템 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🥂","consumable":true},
    {"id":"item_xmas_pinggye_unique_a","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"unique","name":"유니크 큐피드 화살","desc":"썸남·썸녀와의 연말 궁합 100% 유니크 부적 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💘","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_xmas_pinggye_unique_b","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"unique","name":"유니크 핑계 마스터북","desc":"어떤 거절도 약속으로 바꾸는 유니크 비급 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"💝","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_xmas_pinggye_legendary_a","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"legendary","name":"레전더리 미슬토 반지","desc":"크리스마스 이브 기적을 부르는 레전더리 반지 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"💍","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_xmas_pinggye_legendary_b","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"legendary","name":"레전더리 카운트다운 폭죽","desc":"새해 첫 순간을 장식하는 레전더리 성물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🎆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_xmas_pinggye_hyper_a","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"hyper","name":"하이퍼 소울메이트 오라","desc":"썸에서 연인으로 직행하는 하이퍼 초월 오라 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💞","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_xmas_pinggye_hyper_b","gameId":"xmas-pinggye","gameTitle":"2026 연말 생존 유형","category":"game","rarity":"hyper","name":"하이퍼 윈터 원더랜드","desc":"2026 연말을 완벽하게 지배하는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_walletdefense_normal_a","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"normal","name":"가성비 모나미 볼펜","desc":"지출 몬스터를 막아내는 기본 방어선 볼펜 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🖊️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_walletdefense_normal_b","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"consumable","rarity":"normal","name":"짠테크 동전 저금통","desc":"소소한 SC를 모아주는 노멀 소모 저금통 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🪙","consumable":true},
    {"id":"item_walletdefense_rare_a","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"rare","name":"초고탄성 형광펜","desc":"충동구매 몬스터를 튕겨내는 레어 형광펜 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🖍️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_walletdefense_rare_b","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"consumable","rarity":"rare","name":"새벽배송 차단 스티커","desc":"지출 유혹을 1회 방어하는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🛒","consumable":true},
    {"id":"item_walletdefense_epic_a","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"epic","name":"초고중량 매직펜","desc":"구독료 폭격을 버텨내는 에픽 방어 마커 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🖍️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_walletdefense_epic_b","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"consumable","rarity":"epic","name":"적금통 역관광 부스터","desc":"몬스터를 적금으로 흡수하는 에픽 부스터 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🏦","consumable":true},
    {"id":"item_walletdefense_unique_a","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"unique","name":"유니크 철벽 가죽지갑","desc":"월급 300만 원을 사수하는 유니크 철벽 지갑 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"👛","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_walletdefense_unique_b","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"unique","name":"유니크 당근존 수호패","desc":"중고거래 역관광 보너스를 주는 유니크 패스 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🥕","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_walletdefense_legendary_a","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"legendary","name":"레전더리 한도제한 블랙카드","desc":"모든 지출을 무효화하는 레전더리 블랙카드 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"💳","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_walletdefense_legendary_b","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"legendary","name":"레전더리 금고 방패","desc":"배달앱 유혹을 완벽 차단하는 전설의 방패 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_walletdefense_hyper_a","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"hyper","name":"하이퍼 파이어족 통장","desc":"월급날부터 경제적 자유를 여는 하이퍼 통장 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_walletdefense_hyper_b","gameId":"walletdefense","gameTitle":"내 지갑을 지켜라!","category":"game","rarity":"hyper","name":"하이퍼 짠테크 제왕의 펜","desc":"한 획으로 모든 몬스터를 제압하는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_six_oclock_survivors_normal_a","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"normal","name":"지하철 막차 승차권","desc":"퇴근길 생존을 위한 기본 교통카드 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🚇","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_six_oclock_survivors_normal_b","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"consumable","rarity":"normal","name":"파쇄된 야근 결재서류","desc":"사용 시 보너스 SC를 얻는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📄","consumable":true},
    {"id":"item_six_oclock_survivors_rare_a","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"rare","name":"6시 정각 알람 시계","desc":"칼퇴 본능을 깨우는 레어 손목시계 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"⏰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_six_oclock_survivors_rare_b","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"consumable","rarity":"rare","name":"아이스 아메리카노 샷추가","desc":"웨이브 돌파용 에너지를 채우는 레어 음료 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"☕","consumable":true},
    {"id":"item_six_oclock_survivors_epic_a","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"epic","name":"칼퇴 특전 사원증","desc":"사내 엘리트를 상징하는 에픽 보안 사원증 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🪪","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_six_oclock_survivors_epic_b","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"consumable","rarity":"epic","name":"스킬 각성 쿨타임 칩","desc":"서바이버즈 전투 리듬을 가속하는 에픽 칩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"⚡","consumable":true},
    {"id":"item_six_oclock_survivors_unique_a","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"unique","name":"유니크 정시퇴근 블레이드","desc":"몰려오는 업무 몬스터를 베는 유니크 검 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"⚔️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_six_oclock_survivors_unique_b","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"unique","name":"유니크 워라밸 방어막","desc":"상사의 추가 호출을 막아내는 유니크 방패 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_six_oclock_survivors_legendary_a","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"legendary","name":"레전더리 여의도 타임워치","desc":"시간을 6시 정각에 고정하는 레전더리 시계 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"⌚","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_six_oclock_survivors_legendary_b","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"legendary","name":"레전더리 총알택시 호출권","desc":"최단 시간 귀가를 보장하는 레전더리 유물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🚀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_six_oclock_survivors_hyper_a","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"hyper","name":"하이퍼 절대 칼퇴 아우라","desc":"모든 야근을 소멸시키는 하이퍼 초월 오라 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌟","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_six_oclock_survivors_hyper_b","gameId":"six-oclock-survivors","gameTitle":"퇴근길 서바이버즈","category":"game","rarity":"hyper","name":"하이퍼 6시 땡! 제왕검","desc":"퇴근길 서바이버즈 최강 하이퍼 병기 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_kakao_luck_defense_normal_a","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"normal","name":"플라스틱 6면 주사위","desc":"운빨 디펜스 기본 소환 주사위 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🎲","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_kakao_luck_defense_normal_b","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"consumable","rarity":"normal","name":"단톡방 이모티콘 팩","desc":"용병단 사기를 올려주는 노멀 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"💬","consumable":true},
    {"id":"item_kakao_luck_defense_rare_a","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"rare","name":"네잎클로버 행운 패치","desc":"신화 조합 확률의 기운을 담은 레어 부적 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🍀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_kakao_luck_defense_rare_b","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"consumable","rarity":"rare","name":"도박성 소환 구슬","desc":"사용 시 가루와 부스트를 얻는 레어 구슬 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🔮","consumable":true},
    {"id":"item_kakao_luck_defense_epic_a","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"epic","name":"에픽 용병단 지휘봉","desc":"5분 웨이브를 지휘하는 에픽 등급 지휘봉 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"⚔️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_kakao_luck_defense_epic_b","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"consumable","rarity":"epic","name":"에픽 합성 비법서","desc":"고등급 용병 합성을 돕는 에픽 소모 비법서 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"📜","consumable":true},
    {"id":"item_kakao_luck_defense_unique_a","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"unique","name":"유니크 황금 주사위","desc":"매 턴 기적을 부르는 유니크 순금 주사위 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_kakao_luck_defense_unique_b","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"unique","name":"유니크 신화 용병 계약서","desc":"전설급 용병을 소환하는 유니크 계약서 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🦄","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_kakao_luck_defense_legendary_a","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"legendary","name":"레전더리 단톡방 방장 왕관","desc":"모두를 강퇴할 권능의 레전더리 왕관 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_kakao_luck_defense_legendary_b","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"legendary","name":"레전더리 잭팟 룰렛 코어","desc":"운빨 디펜스 최고 배율의 레전더리 코어 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_kakao_luck_defense_hyper_a","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"hyper","name":"하이퍼 절대 확률 조작기","desc":"운빨을 실력으로 바꾸는 하이퍼 초월 장치 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_kakao_luck_defense_hyper_b","gameId":"kakao-luck-defense","gameTitle":"단톡방 용병단","category":"game","rarity":"hyper","name":"하이퍼 태초의 신화 용병","desc":"5분 디펜스를 혼자 정리하는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🐉","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_office_normal_a","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"normal","name":"여의도 클립 뭉치","desc":"책상 서랍에서 나온 기본 사무용품 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"📎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_office_normal_b","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"consumable","rarity":"normal","name":"편의점 삼각김밥","desc":"점심시간을 버티게 해주는 노멀 간식 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🍙","consumable":true},
    {"id":"item_office_rare_a","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"rare","name":"판교 출근 서류가방","desc":"환승 지옥을 견디는 레어 직장인 가방 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"💼","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_office_rare_b","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"consumable","rarity":"rare","name":"광역버스 좌석 예약권","desc":"출퇴근 피로를 덜어주는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🚌","consumable":true},
    {"id":"item_office_epic_a","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"epic","name":"에픽 듀얼 모니터 암","desc":"업무 효율을 극대화하는 에픽 장비 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"💻","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_office_epic_b","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"consumable","rarity":"epic","name":"부장님 몰래 마시는 홍삼","desc":"멘탈과 체력을 회복하는 에픽 보양식 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🍵","consumable":true},
    {"id":"item_office_unique_a","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"unique","name":"유니크 임원실 마스터키","desc":"사내 모든 층을 프리패스하는 유니크 열쇠 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🏢","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_office_unique_b","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"unique","name":"유니크 연봉협상 비기","desc":"인사고과 S등급을 부르는 유니크 비밀문서 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"📈","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_office_legendary_a","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"legendary","name":"레전더리 스톡옵션 증서","desc":"판교 신화를 완성하는 레전더리 증서 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_office_legendary_b","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"legendary","name":"레전더리 법인카드 블랙","desc":"회식과 출장을 지배하는 레전더리 카드 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🚗","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_office_hyper_a","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"hyper","name":"하이퍼 종신 대표이사 명패","desc":"여의도에서 판교까지 제패한 하이퍼 명패 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_office_hyper_b","gameId":"office","gameTitle":"대한민국 직장인 생존기","category":"game","rarity":"hyper","name":"하이퍼 조기은퇴 황금열쇠","desc":"직장인 생존기 최종 목표 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_marketer_survival_normal_a","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"normal","name":"기초 CTR 분석표","desc":"광고 성과를 체크하는 노멀 분석 시트 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"📊","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_marketer_survival_normal_b","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"consumable","rarity":"normal","name":"에이전시 야근 믹스커피","desc":"피곤한 마케터를 깨우는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"☕","consumable":true},
    {"id":"item_marketer_survival_rare_a","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"rare","name":"타겟팅 정밀 조준경","desc":"ROAS 100%를 노리는 레어 타겟 렌즈 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🎯","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_marketer_survival_rare_b","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"consumable","rarity":"rare","name":"바이럴 후킹 카피집","desc":"클릭률을 끌어올리는 레어 소모 스크롤 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"📣","consumable":true},
    {"id":"item_marketer_survival_epic_a","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"epic","name":"에픽 퍼포먼스 대시보드","desc":"실시간 전환율을 극대화하는 에픽 장비 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"📈","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_marketer_survival_epic_b","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"consumable","rarity":"epic","name":"에픽 100만 조회수 릴스","desc":"알고리즘의 선택을 받은 에픽 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"💡","consumable":true},
    {"id":"item_marketer_survival_unique_a","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"unique","name":"유니크 ROAS 500% 부적","desc":"광고비 대비 폭발적 매출을 부르는 부적 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🔥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_marketer_survival_unique_b","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"unique","name":"유니크 크리에이티브 붓","desc":"클라이언트 컨펌 한 방 통과 유니크 붓 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🎨","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_marketer_survival_legendary_a","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"legendary","name":"레전더리 칸 라이언즈 트로피","desc":"마케터의 꿈이 담긴 레전더리 트로피 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_marketer_survival_legendary_b","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"legendary","name":"레전더리 무제한 광고 예산","desc":"스케일업의 끝판왕 레전더리 유물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"💰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_marketer_survival_hyper_a","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"hyper","name":"하이퍼 전 국민 밈 생성기","desc":"대한민국 트렌드를 장악하는 하이퍼 엔진 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🚀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_marketer_survival_hyper_b","gameId":"marketer-survival","gameTitle":"마케터로 살아남기","category":"game","rarity":"hyper","name":"하이퍼 그로스 해킹 제왕인장","desc":"모든 캠페인을 대박 내는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_dev_survival_normal_a","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"normal","name":"기본 멤브레인 키보드","desc":"코드를 한 줄씩 쳐내는 노멀 키보드 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"⌨️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_dev_survival_normal_b","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"consumable","rarity":"normal","name":"핫식스 에너지 드링크","desc":"새벽 배포를 버티는 노멀 소모 음료 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🥤","consumable":true},
    {"id":"item_dev_survival_rare_a","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"rare","name":"디버깅 돋보기","desc":"프로덕션 버그를 찾아내는 레어 도구 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🐛","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_dev_survival_rare_b","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"consumable","rarity":"rare","name":"긴급 핫픽스 패치권","desc":"서버 장애를 즉시 수습하는 레어 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🔧","consumable":true},
    {"id":"item_dev_survival_epic_a","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"epic","name":"에픽 커스텀 기계식 키보드","desc":"타건감과 코딩 속도가 오르는 에픽 장비 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🖥️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_dev_survival_epic_b","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"consumable","rarity":"epic","name":"에픽 무중단 배포 컨테이너","desc":"가동률 99.9%를 지키는 에픽 소모 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🐳","consumable":true},
    {"id":"item_dev_survival_unique_a","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"unique","name":"유니크 가동률 99.99% 부적","desc":"서버 다운을 막아주는 유니크 수호 부적 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_dev_survival_unique_b","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"unique","name":"유니크 AI 페어 프로그래머","desc":"코드 리뷰와 리팩토링을 돕는 유니크 칩 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🤖","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_dev_survival_legendary_a","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"legendary","name":"레전더리 금요일 배포 방패","desc":"금요일 오후 배포도 무사통과하는 방패 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_dev_survival_legendary_b","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"legendary","name":"레전더리 O(1) 알고리즘 코어","desc":"모든 연산을 즉시 처리하는 레전더리 코어 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🚀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_dev_survival_hyper_a","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"hyper","name":"하이퍼 무결점 아키텍처","desc":"버그가 존재할 수 없는 하이퍼 초월 설계도 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_dev_survival_hyper_b","gameId":"dev-survival","gameTitle":"개발자로 살아남기","category":"game","rarity":"hyper","name":"하이퍼 10x 엔지니어 왕관","desc":"개발자 생존기 정점에 선 하이퍼 왕관 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_chaos_battle_normal_a","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"normal","name":"녹슨 구리 곡괭이","desc":"카오스 배틀 기본 채굴 도구 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"⛏️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_chaos_battle_normal_b","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"consumable","rarity":"normal","name":"찌라시 속보 호외","desc":"단기 변동성을 노리는 노멀 소모 전단 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📰","consumable":true},
    {"id":"item_chaos_battle_rare_a","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"rare","name":"네온 번개 장갑","desc":"클리커 타격감을 높이는 레어 장갑 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_chaos_battle_rare_b","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"consumable","rarity":"rare","name":"한탕 럭키 스크래치","desc":"즉시 SC와 가루를 긁는 레어 복권 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🎰","consumable":true},
    {"id":"item_chaos_battle_epic_a","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"epic","name":"에픽 피버 타임 증폭기","desc":"30초 속보 피버를 강화하는 에픽 장비 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"💥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_chaos_battle_epic_b","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"consumable","rarity":"epic","name":"에픽 다이너마이트 팩","desc":"대량 채굴 보상을 터트리는 에픽 폭약 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🧨","consumable":true},
    {"id":"item_chaos_battle_unique_a","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"unique","name":"유니크 카오스 다이아몬드","desc":"한탕의 손맛을 극대화하는 유니크 보석 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_chaos_battle_unique_b","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"unique","name":"유니크 황금 불장 뿔피리","desc":"대세 상승장을 부르는 유니크 나팔 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🐂","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_chaos_battle_legendary_a","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"legendary","name":"레전더리 한탕주의 금관","desc":"모든 리스크를 수익으로 바꾸는 전설 왕관 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_chaos_battle_legendary_b","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"legendary","name":"레전더리 운석 채굴 드릴","desc":"초당 채굴량을 폭증시키는 레전더리 드릴 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"☄️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_chaos_battle_hyper_a","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"hyper","name":"하이퍼 빅뱅 카오스 코어","desc":"시장을 뒤흔드는 하이퍼 등급 절대 코어 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌋","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_chaos_battle_hyper_b","gameId":"chaos-battle","gameTitle":"오늘도 한탕주의","category":"game","rarity":"hyper","name":"하이퍼 만수르 한탕 트로피","desc":"오늘도 한탕주의 종결 하이퍼 트로피 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_trade_game_normal_a","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"normal","name":"개미의 눈물 손수건","desc":"물렸을 때 닦는 노멀 등급 손수건 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"📉","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_trade_game_normal_b","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"consumable","rarity":"normal","name":"1분봉 캔들 메모지","desc":"단타 타이밍을 기록하는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📊","consumable":true},
    {"id":"item_trade_game_rare_a","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"rare","name":"장대양봉 기원 양초","desc":"반등을 기원하는 레어 행운 부적 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🕯️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_trade_game_rare_b","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"consumable","rarity":"rare","name":"급등주 알림 벨","desc":"매수 타점을 알려주는 레어 소모 벨 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🔔","consumable":true},
    {"id":"item_trade_game_epic_a","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"epic","name":"에픽 호가창 매의 눈","desc":"세력의 움직임을 읽는 에픽 고글 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🦅","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_trade_game_epic_b","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"consumable","rarity":"epic","name":"에픽 물타기 긴급 자금","desc":"평단가를 낮춰주는 에픽 소모 지원금 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"💸","consumable":true},
    {"id":"item_trade_game_unique_a","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"unique","name":"유니크 역발상 인간지표","desc":"공포에 사고 탐욕에 파는 유니크 두뇌칩 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🧠","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_trade_game_unique_b","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"unique","name":"유니크 상한가 직행 티켓","desc":"수익률 그래프를 수직 상승시키는 부적 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"📈","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_trade_game_legendary_a","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"legendary","name":"레전더리 월가 퀀트 엔진","desc":"승률 99%를 자랑하는 레전더리 알고리즘 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏦","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_trade_game_legendary_b","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"legendary","name":"레전더리 다이아몬드 핸즈","desc":"어떤 폭락에도 흔들리지 않는 전설의 손 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_trade_game_hyper_a","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"hyper","name":"하이퍼 K-모의거래소 총재","desc":"시장을 창조하고 지배하는 하이퍼 왕관 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_trade_game_hyper_b","gameId":"trade-game","gameTitle":"인간 지표 판독기","category":"game","rarity":"hyper","name":"하이퍼 미래 시세 예언서","desc":"내일의 차트를 미리 보는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_korea_life_sim_normal_a","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"normal","name":"동네 흙수저 요람","desc":"평범하게 시작하는 노멀 인생 부적 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🍼","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_korea_life_sim_normal_b","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"consumable","rarity":"normal","name":"수능 기출문제집","desc":"학업 스탯을 다지는 노멀 소모 책자 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📚","consumable":true},
    {"id":"item_korea_life_sim_rare_a","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"rare","name":"수도권 전세 계약서","desc":"주거 안정을 돕는 레어 인생 문서 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🏠","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_korea_life_sim_rare_b","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"consumable","rarity":"rare","name":"첫 국산 준중형차 키","desc":"기동력을 높여주는 레어 소모 차키 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🚗","consumable":true},
    {"id":"item_korea_life_sim_epic_a","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"epic","name":"에픽 명문대 졸업장","desc":"초기 평판과 커리어를 여는 에픽 증서 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🎓","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_korea_life_sim_epic_b","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"consumable","rarity":"epic","name":"에픽 청약 당첨 통장","desc":"자산 증식의 발판이 되는 에픽 통장 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"📈","consumable":true},
    {"id":"item_korea_life_sim_unique_a","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"unique","name":"유니크 강남 꼬마빌딩 등기","desc":"월세 수익이 들어오는 유니크 등기권리증 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🏢","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_korea_life_sim_unique_b","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"unique","name":"유니크 육각형 능력치 DNA","desc":"모든 스탯이 고르게 높은 유니크 유전자 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🧬","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_korea_life_sim_legendary_a","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"legendary","name":"레전더리 대한민국 1% 가문","desc":"남다른 출발선을 보장하는 레전더리 유물 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_korea_life_sim_legendary_b","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"legendary","name":"레전더리 글로벌 CEO 임명장","desc":"인생 역전의 정점 레전더리 임명장 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"💼","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_korea_life_sim_hyper_a","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"hyper","name":"하이퍼 재벌 3세 황금수저","desc":"태어날 때부터 완성된 하이퍼 황금수저 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_korea_life_sim_hyper_b","gameId":"korea-life-sim","gameTitle":"대한민국 인생 시뮬레이터","category":"game","rarity":"hyper","name":"하이퍼 불로장생 신선 부적","desc":"백년 인생을 초월하는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_battery_run_game_normal_a","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"normal","name":"낡은 나무 결재 도장","desc":"서류를 빠르게 찍어내는 기본 도장 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"💮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_battery_run_game_normal_b","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"consumable","rarity":"normal","name":"보조배터리 10% 팩","desc":"방전 직전 에너지를 채우는 노멀 배터리 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🔋","consumable":true},
    {"id":"item_battery_run_game_rare_a","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"rare","name":"초고속 서류 분류 트레이","desc":"업무 분류 속도를 높이는 레어 트레이 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"📑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_battery_run_game_rare_b","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"consumable","rarity":"rare","name":"5시 55분 스퍼트 부츠","desc":"마감 직전 속도를 높이는 레어 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"⚡","consumable":true},
    {"id":"item_battery_run_game_epic_a","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"epic","name":"에픽 고속 결재 인주","desc":"번짐 없이 0.1초 만에 찍히는 에픽 인주 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🟥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_battery_run_game_epic_b","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"consumable","rarity":"epic","name":"에픽 급속충전 PD 어댑터","desc":"배터리와 부스트를 채우는 에픽 충전기 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🔋","consumable":true},
    {"id":"item_battery_run_game_unique_a","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"unique","name":"유니크 전광석화 도장","desc":"초고속 콤보를 이어가는 유니크 도장 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🔥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_battery_run_game_unique_b","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"unique","name":"유니크 5시 50분 타임스톱","desc":"마감 시계를 늦추는 유니크 회중시계 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"⏱️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_battery_run_game_legendary_a","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"legendary","name":"레전더리 대표이사 직인","desc":"모든 결재를 한 번에 끝내는 전설의 직인 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_battery_run_game_legendary_b","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"legendary","name":"레전더리 무한 배터리 코어","desc":"절대 방전되지 않는 레전더리 코어 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_battery_run_game_hyper_a","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"hyper","name":"하이퍼 초음속 결재 머신","desc":"서류가 닿기도 전에 완료되는 하이퍼 머신 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌟","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_battery_run_game_hyper_b","gameId":"battery-run-game","gameTitle":"5시 50분의 결재 도장","category":"game","rarity":"hyper","name":"하이퍼 완벽주의 금도장","desc":"100% 정확도와 속도를 겸비한 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_lunch_battle_game_normal_a","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"normal","name":"구내식당 스테인리스 수저","desc":"점심 전쟁에 뛰어드는 기본 수저 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🥄","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_lunch_battle_game_normal_b","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"consumable","rarity":"normal","name":"편의점 나무젓가락","desc":"가볍게 한 끼를 해결하는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🥢","consumable":true},
    {"id":"item_lunch_battle_game_rare_a","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"rare","name":"특선 제육볶음 도시락","desc":"직장인의 소울푸드 레어 도시락 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🍱","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_lunch_battle_game_rare_b","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"consumable","rarity":"rare","name":"식권 대장 2배 쿠폰","desc":"점심 보상을 늘려주는 레어 식권 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🎫","consumable":true},
    {"id":"item_lunch_battle_game_epic_a","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"epic","name":"에픽 맛집 웨이팅 프리패스","desc":"줄 서지 않고 입장하는 에픽 프리패스 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🍲","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_lunch_battle_game_epic_b","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"consumable","rarity":"epic","name":"에픽 한우 오마카세 식사권","desc":"기력을 폭발시키는 에픽 소모 식권 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🥩","consumable":true},
    {"id":"item_lunch_battle_game_unique_a","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"unique","name":"유니크 황금 카레 수저","desc":"모든 점심 배틀에서 우위를 점하는 수저 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🍛","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_lunch_battle_game_unique_b","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"unique","name":"유니크 점심 메뉴 결정권","desc":"팀원 모두가 따르는 유니크 결정권 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_lunch_battle_game_legendary_a","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"legendary","name":"레전더리 미슐랭 3스타 접시","desc":"미식의 정점에 오른 레전더리 식기 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🍽️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_lunch_battle_game_legendary_b","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"legendary","name":"레전더리 법카 무제한 회식권","desc":"점심의 제왕을 넘어선 전설의 식권 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🔥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_lunch_battle_game_hyper_a","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"hyper","name":"하이퍼 미식가 황금 혀","desc":"한 입으로 승부를 가르는 하이퍼 축복 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_lunch_battle_game_hyper_b","gameId":"lunch-battle-game","gameTitle":"점심의 제왕","category":"game","rarity":"hyper","name":"하이퍼 런치 아레나 챔피언 벨트","desc":"점심 배틀 무패의 하이퍼 챔피언 벨트 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_vault_king_normal_a","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"normal","name":"자전거 4자리 자물쇠","desc":"금고를 지키는 기본 보급형 자물쇠 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🔒","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_vault_king_normal_b","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"consumable","rarity":"normal","name":"문열림 경고 스티커","desc":"도둑에게 경고를 보내는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🚨","consumable":true},
    {"id":"item_vault_king_rare_a","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"rare","name":"가짜 CCTV 모형","desc":"침입자를 주춤하게 만드는 레어 보안장치 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"📹","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_vault_king_rare_b","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"consumable","rarity":"rare","name":"금고 예비 마스터키","desc":"보너스 수익을 여는 레어 소모 열쇠 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🔑","consumable":true},
    {"id":"item_vault_king_epic_a","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"epic","name":"에픽 티타늄 금고문","desc":"웬만한 약탈을 버텨내는 에픽 금고문 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_vault_king_epic_b","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"consumable","rarity":"epic","name":"에픽 고압 전기 경보기","desc":"침입 시도를 차단하는 에픽 보안 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"⚡","consumable":true},
    {"id":"item_vault_king_unique_a","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"unique","name":"유니크 스위스 비밀금고","desc":"절대 위치를 들키지 않는 유니크 금고 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🏦","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_vault_king_unique_b","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"unique","name":"유니크 역추적 탐정 배지","desc":"털어간 자를 역관광하는 유니크 배지 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🕵️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_vault_king_legendary_a","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"legendary","name":"레전더리 다이아몬드 볼트","desc":"보석으로 채워진 레전더리 황금 금고 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_vault_king_legendary_b","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"legendary","name":"레전더리 위성 감시망","desc":"24시간 금고를 지키는 레전더리 시스템 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🛰️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_vault_king_hyper_a","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"hyper","name":"하이퍼 양자 암호 금고","desc":"우주에서도 해킹 불가한 하이퍼 금고 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_vault_king_hyper_b","gameId":"vault-king","gameTitle":"방치하면 털린다!","category":"game","rarity":"hyper","name":"하이퍼 금고의 제왕 왕관","desc":"모든 부를 독점한 하이퍼 등급 왕관 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_mbti_survival_game_normal_a","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"normal","name":"얇은 사회화 종이 가면","desc":"낯선 자리에서 버티는 기본 가면 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🎭","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_mbti_survival_game_normal_b","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"consumable","rarity":"normal","name":"내향인 사회적 배터리","desc":"기력을 조금 회복하는 노멀 소모 배터리 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🔋","consumable":true},
    {"id":"item_mbti_survival_game_rare_a","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"rare","name":"상황별 눈치 매뉴얼","desc":"MBTI 갈등을 피하는 레어 가이드북 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🧠","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_mbti_survival_game_rare_b","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"consumable","rarity":"rare","name":"만능 리액션 모음집","desc":"어색한 침묵을 깨는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"💬","consumable":true},
    {"id":"item_mbti_survival_game_epic_a","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"epic","name":"에픽 이불 밖 방어막","desc":"주말 약속을 취소해도 죄책감 없는 방패 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🛋️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_mbti_survival_game_epic_b","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"consumable","rarity":"epic","name":"에픽 16유형 통합 프리즘","desc":"E와 I를 자유롭게 오가는 에픽 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"✨","consumable":true},
    {"id":"item_mbti_survival_game_unique_a","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"unique","name":"유니크 과몰입 텔레파시","desc":"상대 성향을 단번에 간파하는 유니크 렌즈 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🦄","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_mbti_survival_game_unique_b","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"unique","name":"유니크 완벽한 페르소나","desc":"어떤 모임에서도 살아남는 유니크 가면 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_mbti_survival_game_legendary_a","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"legendary","name":"레전더리 심리학 박사 학위","desc":"16가지 성향을 모두 조종하는 전설 유물 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🔮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_mbti_survival_game_legendary_b","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"legendary","name":"레전더리 무한 외향 에너지","desc":"밤새 놀아도 지치지 않는 레전더리 코어 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_mbti_survival_game_hyper_a","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"hyper","name":"하이퍼 제17의 히든 유형","desc":"규칙을 초월한 하이퍼 등급 미스터리 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_mbti_survival_game_hyper_b","gameId":"mbti-survival-game","gameTitle":"과몰입 성향 생존기","category":"game","rarity":"hyper","name":"하이퍼 멘탈 마스터 크라운","desc":"과몰입 생존기 절대 지배자 왕관 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_balance_game_normal_a","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"normal","name":"플라스틱 양팔 저울","desc":"짬뽕과 짜장면 사이에서 고민하는 저울 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"⚖️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_balance_game_normal_b","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"consumable","rarity":"normal","name":"단무지 추가 쿠폰","desc":"선택 장애를 달래주는 노멀 소모 쿠폰 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🥢","consumable":true},
    {"id":"item_balance_game_rare_a","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"rare","name":"황금 동전 토스 코인","desc":"결정이 어려울 때 던지는 레어 코인 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🤔","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_balance_game_rare_b","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"consumable","rarity":"rare","name":"탕수육 찍먹·부먹 중재권","desc":"논쟁을 종결짓는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🌶️","consumable":true},
    {"id":"item_balance_game_epic_a","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"epic","name":"에픽 절대 균형의 저울","desc":"극한 질문에서도 흔들리지 않는 에픽 저울 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"⚖️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_balance_game_epic_b","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"consumable","rarity":"epic","name":"에픽 50:50 황금비율 카드","desc":"모두의 공감을 얻는 에픽 소모 카드 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🔥","consumable":true},
    {"id":"item_balance_game_unique_a","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"unique","name":"유니크 솔로몬의 지혜서","desc":"어떤 극한 선택도 정답으로 만드는 책 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_balance_game_unique_b","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"unique","name":"유니크 프로 토론러 마이크","desc":"논리력으로 상대를 설득하는 유니크 마이크 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🎭","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_balance_game_legendary_a","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"legendary","name":"레전더리 선택의 신 왕관","desc":"모든 밸런스 게임의 종결자 레전더리 왕관 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_balance_game_legendary_b","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"legendary","name":"레전더리 제3의 선택지","desc":"둘 다 가질 수 있는 전설의 특권 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_balance_game_hyper_a","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"hyper","name":"하이퍼 평행우주 양자저울","desc":"모든 선택을 동시에 실현하는 하이퍼 저울 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_balance_game_hyper_b","gameId":"balance-game","gameTitle":"극한 밸런스 게임","category":"game","rarity":"hyper","name":"하이퍼 극한밸런스 마스터","desc":"500+ 문항을 통달한 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_mbti_match_normal_a","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"normal","name":"초보 연애 신호등","desc":"썸인지 어장인지 구분하는 기본 신호등 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"💘","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_mbti_match_normal_b","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"consumable","rarity":"normal","name":"카톡 답장 시간 측정기","desc":"상대의 진심을 재는 노멀 소모 도구 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📱","consumable":true},
    {"id":"item_mbti_match_rare_a","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"rare","name":"팩폭 궁합 돋보기","desc":"숨겨진 성향 차이를 보는 레어 돋보기 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🔍","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_mbti_match_rare_b","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"consumable","rarity":"rare","name":"밀당 1회 면제권","desc":"답장 타이밍 실수를 덮는 레어 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"💌","consumable":true},
    {"id":"item_mbti_match_epic_a","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"epic","name":"에픽 천생연분 나침반","desc":"최고의 궁합 상대를 가리키는 에픽 나침반 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"💖","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_mbti_match_epic_b","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"consumable","rarity":"epic","name":"에픽 손절 레이더망","desc":"위험한 인연을 미리 걸러내는 에픽 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🛡️","consumable":true},
    {"id":"item_mbti_match_unique_a","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"unique","name":"유니크 100% 썸 성사 부적","desc":"카톡에서 실제 만남으로 이어주는 부적 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💍","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_mbti_match_unique_b","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"unique","name":"유니크 속마음 투시경","desc":"상대의 본심을 꿰뚫어 보는 유니크 안경 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🔮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_mbti_match_legendary_a","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"legendary","name":"레전더리 연애 고수 인증서","desc":"모든 MBTI 궁합을 정복한 레전더리 증서 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_mbti_match_legendary_b","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"legendary","name":"레전더리 에로스 황금화살","desc":"단 한 번에 마음을 사로잡는 전설의 화살 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🏹","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_mbti_match_hyper_a","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"hyper","name":"하이퍼 운명의 붉은 실","desc":"우주가 이어주는 하이퍼 등급 인연 성물 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💞","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_mbti_match_hyper_b","gameId":"mbti-match","gameTitle":"MBTI 썸/손절 판독기","category":"game","rarity":"hyper","name":"하이퍼 궁합 마스터 크리스탈","desc":"썸과 손절을 완벽히 판독하는 하이퍼 결정 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_passforge_normal_a","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"normal","name":"기본 8자리 자물쇠","desc":"보안 입문자를 위한 노멀 패스워드 락 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🔐","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_passforge_normal_b","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"consumable","rarity":"normal","name":"일회용 OTP 토큰","desc":"간단히 보안을 점검하는 노멀 소모 토큰 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🔑","consumable":true},
    {"id":"item_passforge_rare_a","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"rare","name":"특수문자 강화 실드","desc":"무차별 대입 공격을 막는 레어 방어막 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🛡️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_passforge_rare_b","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"consumable","rarity":"rare","name":"암호화 백업 디스크","desc":"비밀키를 안전하게 보관하는 레어 디스크 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"💾","consumable":true},
    {"id":"item_passforge_epic_a","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"epic","name":"에픽 256비트 암호화 키","desc":"해독 불가능한 에픽 등급 보안 키 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_passforge_epic_b","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"consumable","rarity":"epic","name":"에픽 엔트로피 측정기","desc":"비밀번호 강도를 극한까지 높이는 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🧪","consumable":true},
    {"id":"item_passforge_unique_a","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"unique","name":"유니크 제로트러스트 인장","desc":"모든 침입을 원천 봉쇄하는 유니크 인장 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_passforge_unique_b","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"unique","name":"유니크 생체인증 코어","desc":"오직 본인만 열 수 있는 유니크 보안 코어 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🧬","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_passforge_legendary_a","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"legendary","name":"레전더리 화이트해커 훈장","desc":"최상위 보안 전문가의 레전더리 훈장 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_passforge_legendary_b","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"legendary","name":"레전더리 퀀텀 방화벽","desc":"미래 해킹까지 막아내는 레전더리 방벽 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🛰️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_passforge_hyper_a","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"hyper","name":"하이퍼 절대 무결성 볼트","desc":"우주 최강의 보안 등급을 지닌 하이퍼 성물 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_passforge_hyper_b","gameId":"passforge","gameTitle":"PassForge 보안 워크스테이션","category":"game","rarity":"hyper","name":"하이퍼 패스포지 마스터키","desc":"모든 암호 시스템을 통괄하는 하이퍼 키 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_vibe_arcade_normal_a","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"normal","name":"오락실 100원 동전","desc":"바이브아케이드 입문용 기본 코인 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🕹️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_vibe_arcade_normal_b","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"consumable","rarity":"normal","name":"팝업스토어 입장 팔찌","desc":"AI 앱 체험을 돕는 노멀 소모 팔찌 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🎫","consumable":true},
    {"id":"item_vibe_arcade_rare_a","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"rare","name":"AI 프롬프트 카드","desc":"창의적인 결과를 뽑아내는 레어 카드 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🤖","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_vibe_arcade_rare_b","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"consumable","rarity":"rare","name":"네온 아케이드 토큰","desc":"플레이 보상을 높이는 레어 소모 토큰 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"⚡","consumable":true},
    {"id":"item_vibe_arcade_epic_a","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"epic","name":"에픽 레트로 컨트롤러","desc":"바이브 코딩 감성이 담긴 에픽 패드 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🎮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_vibe_arcade_epic_b","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"consumable","rarity":"epic","name":"에픽 AI 아트 부스터","desc":"아이디어를 즉시 구현하는 에픽 소모 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🎨","consumable":true},
    {"id":"item_vibe_arcade_unique_a","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"unique","name":"유니크 바이브 크리에이터 배지","desc":"인기 AI 앱 제작자의 유니크 배지 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🌟","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_vibe_arcade_unique_b","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"unique","name":"유니크 팝업스토어 VIP 패스","desc":"모든 신작을 먼저 즐기는 유니크 패스 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🚀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_vibe_arcade_legendary_a","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"legendary","name":"레전더리 AI 아케이드 골드칩","desc":"최고의 바이브를 구현하는 레전더리 칩 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_vibe_arcade_legendary_b","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"legendary","name":"레전더리 프롬프트 마법봉","desc":"상상을 현실로 바꾸는 레전더리 유물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"💥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_vibe_arcade_hyper_a","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"hyper","name":"하이퍼 싱귤래리티 코어","desc":"AI 아케이드의 한계를 넘는 하이퍼 코어 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_vibe_arcade_hyper_b","gameId":"vibe-arcade","gameTitle":"바이브아케이드","category":"game","rarity":"hyper","name":"하이퍼 바이브 마스터 트로피","desc":"창작과 놀이의 정점 하이퍼 트로피 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_realtime_trends_normal_a","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"normal","name":"소형 라디오 안테나","desc":"실시간 이슈를 수신하는 기본 안테나 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"📡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_realtime_trends_normal_b","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"consumable","rarity":"normal","name":"오늘의 키워드 메모","desc":"트렌드를 빠르게 훑는 노멀 소모 메모 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📰","consumable":true},
    {"id":"item_realtime_trends_rare_a","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"rare","name":"세대별 궤적선 돋보기","desc":"10대~60대 트렌드를 읽는 레어 돋보기 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"📈","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_realtime_trends_rare_b","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"consumable","rarity":"rare","name":"급상승 실검 알리미","desc":"이슈 발생을 즉시 알리는 레어 소모 벨 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🔔","consumable":true},
    {"id":"item_realtime_trends_epic_a","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"epic","name":"에픽 데이터 레이더","desc":"대한민국 여론을 한눈에 보는 에픽 레이더 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🌐","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_realtime_trends_epic_b","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"consumable","rarity":"epic","name":"에픽 바이럴 속도계","desc":"트렌드 파급력을 측정하는 에픽 소모 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"⚡","consumable":true},
    {"id":"item_realtime_trends_unique_a","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"unique","name":"유니크 1위 키워드 예측기","desc":"다음 실검 1위를 맞히는 유니크 예측기 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🎯","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_realtime_trends_unique_b","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"unique","name":"유니크 세대 통합 망원경","desc":"전 세대 관심을 관통하는 유니크 망원경 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🔭","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_realtime_trends_legendary_a","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"legendary","name":"레전더리 트렌드세터 왕관","desc":"유행을 선도하는 자의 레전더리 왕관 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_realtime_trends_legendary_b","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"legendary","name":"레전더리 글로벌 빅데이터 위성","desc":"초단위로 이슈를 포착하는 전설의 위성 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🛰️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_realtime_trends_hyper_a","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"hyper","name":"하이퍼 아카식 트렌드 보드","desc":"과거와 미래의 모든 이슈를 담은 하이퍼 성물 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_realtime_trends_hyper_b","gameId":"realtime-trends","gameTitle":"실시간 검색어 Top 10","category":"game","rarity":"hyper","name":"하이퍼 여론의 제왕 홀","desc":"대한민국 실검을 꿰뚫는 하이퍼 홀 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_k_snack_news_normal_a","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"normal","name":"깔끔한 3분 조간신문","desc":"광고와 낚시 없는 기본 뉴스 브리핑 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"📰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_k_snack_news_normal_b","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"consumable","rarity":"normal","name":"모닝 뉴스 에스프레소","desc":"아침 헤드라인과 함께하는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"☕","consumable":true},
    {"id":"item_k_snack_news_rare_a","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"rare","name":"팩트체크 형광펜","desc":"핵심 3줄 요약을 짚어주는 레어 형광펜 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🔍","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_k_snack_news_rare_b","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"consumable","rarity":"rare","name":"속보 스크랩 북마크","desc":"중요 기사를 저장하는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"📑","consumable":true},
    {"id":"item_k_snack_news_epic_a","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"epic","name":"에픽 앵커의 황금 마이크","desc":"신뢰도 100% 보도를 상징하는 에픽 마이크 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🎙️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_k_snack_news_epic_b","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"consumable","rarity":"epic","name":"에픽 무광고 클린 필터","desc":"쾌적한 뉴스 소비를 돕는 에픽 소모 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"📡","consumable":true},
    {"id":"item_k_snack_news_unique_a","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"unique","name":"유니크 특종 기자의 만년필","desc":"세상을 바꾸는 기사를 쓰는 유니크 펜 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🖋️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_k_snack_news_unique_b","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"unique","name":"유니크 시사 상식 백과","desc":"모든 이슈의 맥락을 꿰뚫는 유니크 백과 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"📚","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_k_snack_news_legendary_a","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"legendary","name":"레전더리 퓰리처 스낵상","desc":"최고의 저널리즘에 수여되는 전설의 상 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_k_snack_news_legendary_b","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"legendary","name":"레전더리 실시간 특종 통신망","desc":"누구보다 빠르게 소식을 접하는 유물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🌐","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_k_snack_news_hyper_a","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"hyper","name":"하이퍼 진실의 수정구","desc":"세상의 모든 팩트를 비추는 하이퍼 수정구 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_k_snack_news_hyper_b","gameId":"k-snack-news","gameTitle":"K-스낵 뉴스","category":"game","rarity":"hyper","name":"하이퍼 미디어 마스터 크라운","desc":"지식과 정보의 정점에 선 하이퍼 왕관 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_mp3tomp4_normal_a","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"normal","name":"기본 4분음표 브로치","desc":"오디오 변환을 시작하는 노멀 브로치 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🎵","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_mp3tomp4_normal_b","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"consumable","rarity":"normal","name":"공CD 오디오 라벨","desc":"음원을 깔끔히 정리하는 노멀 소모 라벨 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📀","consumable":true},
    {"id":"item_mp3tomp4_rare_a","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"rare","name":"스테레오 파형 스킨","desc":"사운드 비주얼을 살리는 레어 스킨 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🎧","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_mp3tomp4_rare_b","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"consumable","rarity":"rare","name":"고음질 인코딩 티켓","desc":"선명한 변환을 돕는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🎞️","consumable":true},
    {"id":"item_mp3tomp4_epic_a","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"epic","name":"에픽 스튜디오 마스터 덱","desc":"프로 음향 감성이 담긴 에픽 덱 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🎹","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_mp3tomp4_epic_b","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"consumable","rarity":"epic","name":"에픽 오디오 스펙트럼 팩","desc":"화려한 파형 효과를 더하는 에픽 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"✨","consumable":true},
    {"id":"item_mp3tomp4_unique_a","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"unique","name":"유니크 플래티넘 골든디스크","desc":"밀리언셀러 감성의 유니크 디스크 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💿","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_mp3tomp4_unique_b","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"unique","name":"유니크 무손실 하이파이 코어","desc":"원음 그대로 영상화하는 유니크 코어 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🔊","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_mp3tomp4_legendary_a","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"legendary","name":"레전더리 그래미 사운드 트로피","desc":"최고의 음향 아티스트를 위한 전설 유물 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_mp3tomp4_legendary_b","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"legendary","name":"레전더리 뮤직비디오 디렉터 컷","desc":"음원을 명작 영상으로 빚는 전설의 컷 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🎬","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_mp3tomp4_hyper_a","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"hyper","name":"하이퍼 심포니 코스모스","desc":"소리와 빛이 하나 되는 하이퍼 초월 장치 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_mp3tomp4_hyper_b","gameId":"mp3tomp4","gameTitle":"MP3 to MP4 영상화","category":"game","rarity":"hyper","name":"하이퍼 사운드 마에스트로 지휘봉","desc":"오디오 영상화의 정점 하이퍼 지휘봉 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_videoeditor_normal_a","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"normal","name":"나무 슬레이트 클래퍼","desc":"영상 편집을 시작하는 기본 클래퍼 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🎬","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_videoeditor_normal_b","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"consumable","rarity":"normal","name":"기본 720p 필름 롤","desc":"가볍게 용량을 줄여주는 노멀 소모 롤 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🎞️","consumable":true},
    {"id":"item_videoeditor_rare_a","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"rare","name":"정밀 컷편집 가위","desc":"불필요한 프레임을 자르는 레어 가위 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"✂️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_videoeditor_rare_b","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"consumable","rarity":"rare","name":"초경량 압축 코덱 팩","desc":"화질은 지키고 용량을 줄이는 레어 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"📦","consumable":true},
    {"id":"item_videoeditor_epic_a","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"epic","name":"에픽 시네마 프로젝터","desc":"극장판 퀄리티를 구현하는 에픽 영사기 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"📽️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_videoeditor_epic_b","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"consumable","rarity":"epic","name":"에픽 GPU 가속 렌더링 칩","desc":"순식간에 인코딩을 끝내는 에픽 칩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"⚡","consumable":true},
    {"id":"item_videoeditor_unique_a","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"unique","name":"유니크 4K 무손실 렌즈","desc":"어떤 리사이징도 선명한 유니크 렌즈 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🎥","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_videoeditor_unique_b","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"unique","name":"유니크 HDR 색보정 프리즘","desc":"영상미를 극대화하는 유니크 프리즘 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🌈","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_videoeditor_legendary_a","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"legendary","name":"레전더리 아카데미 황금 필름","desc":"명작의 품격을 담은 레전더리 필름 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_videoeditor_legendary_b","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"legendary","name":"레전더리 무손실 초압축 엔진","desc":"용량을 90% 줄여도 원본 같은 전설 엔진 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🚀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_videoeditor_hyper_a","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"hyper","name":"하이퍼 8K 타임라인 아티팩트","desc":"시간과 프레임을 초월한 하이퍼 아티팩트 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_videoeditor_hyper_b","gameId":"videoeditor","gameTitle":"영상 리사이징·압축","category":"game","rarity":"hyper","name":"하이퍼 거장 감독의 메가폰","desc":"영상 편집의 신이 된 하이퍼 메가폰 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_imageresizer_normal_a","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"normal","name":"기본 픽셀 액자","desc":"이미지를 깔끔하게 담아내는 노멀 액자 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🖼️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_imageresizer_normal_b","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"consumable","rarity":"normal","name":"비율 맞춤 삼각자","desc":"리사이징 규격을 맞추는 노멀 소모 자 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📐","consumable":true},
    {"id":"item_imageresizer_rare_a","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"rare","name":"WebP 초고속 변환 팔레트","desc":"웹 최적화 이미지를 만드는 레어 팔레트 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🎨","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_imageresizer_rare_b","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"consumable","rarity":"rare","name":"무손실 압축 스탬프","desc":"용량을 다이어트시키는 레어 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🗜️","consumable":true},
    {"id":"item_imageresizer_epic_a","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"epic","name":"에픽 풀프레임 셔터","desc":"고화질 디테일을 살리는 에픽 카메라 셔터 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"📷","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_imageresizer_epic_b","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"consumable","rarity":"epic","name":"에픽 일괄 배치 프로세서","desc":"수십 장을 한 번에 처리하는 에픽 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"✨","consumable":true},
    {"id":"item_imageresizer_unique_a","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"unique","name":"유니크 레티나 초선명 루페","desc":"픽셀 하나까지 살려내는 유니크 돋보기 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_imageresizer_unique_b","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"unique","name":"유니크 벡터 변환 마법붓","desc":"아무리 확대해도 깨지지 않는 유니크 붓 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🖌️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_imageresizer_legendary_a","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"legendary","name":"레전더리 루브르 황금 액자","desc":"모든 이미지를 예술로 만드는 전설 액자 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_imageresizer_legendary_b","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"legendary","name":"레전더리 나노 압축 코어","desc":"화질 저하 0%를 실현하는 레전더리 코어 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_imageresizer_hyper_a","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"hyper","name":"하이퍼 무한 해상도 프리즘","desc":"해상도의 한계를 부수는 하이퍼 프리즘 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_imageresizer_hyper_b","gameId":"imageresizer","gameTitle":"이미지 변환·압축","category":"game","rarity":"hyper","name":"하이퍼 비주얼 아티스트 왕관","desc":"이미지 마스터를 위한 하이퍼 왕관 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_leave_calculator_normal_a","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"normal","name":"책상 위 일력 달력","desc":"남은 공휴일을 세어보는 기본 달력 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"📅","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_leave_calculator_normal_b","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"consumable","rarity":"normal","name":"반차 사용 메모지","desc":"소중한 반차를 계획하는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📝","consumable":true},
    {"id":"item_leave_calculator_rare_a","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"rare","name":"황금연휴 연차 조합표","desc":"최대 휴가를 뽑아내는 레어 조합표 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"✈️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_leave_calculator_rare_b","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"consumable","rarity":"rare","name":"징검다리 연휴 부스터","desc":"연차 효율을 2배로 높이는 레어 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🏖️","consumable":true},
    {"id":"item_leave_calculator_epic_a","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"epic","name":"에픽 1년 완벽 연차 플래너","desc":"단 하루도 허투루 쓰지 않는 에픽 플래너 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🗓️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_leave_calculator_epic_b","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"consumable","rarity":"epic","name":"에픽 유급 휴가 추가권","desc":"마음의 여유를 선물하는 에픽 소모 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"🎟️","consumable":true},
    {"id":"item_leave_calculator_unique_a","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"unique","name":"유니크 몰디브 워케이션 패스","desc":"휴양과 보상을 동시에 잡는 유니크 패스 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"🌴","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_leave_calculator_unique_b","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"unique","name":"유니크 빨간날 증폭 시계","desc":"공휴일이 주말과 겹치지 않는 유니크 시계 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"⏰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_leave_calculator_legendary_a","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"legendary","name":"레전더리 무제한 안식월 증서","desc":"직장인 꿈의 휴가를 담은 레전더리 증서 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_leave_calculator_legendary_b","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"legendary","name":"레전더리 D-Day 축지법","desc":"휴가일까지 시간을 단축하는 전설 유물 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🌟","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_leave_calculator_hyper_a","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"hyper","name":"하이퍼 매일매일 공휴일 달력","desc":"365일이 빨간날 같은 하이퍼 기적 달력 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_leave_calculator_hyper_b","gameId":"leave-calculator","gameTitle":"K-직장인 생존 달력","category":"game","rarity":"hyper","name":"하이퍼 워라밸 천국의 열쇠","desc":"직장인 생존 달력 종결 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"🏰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_nbbang_normal_a","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"normal","name":"회식 영수증 클립","desc":"총무의 기본 소양을 지키는 노멀 클립 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"💸","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_nbbang_normal_b","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"consumable","rarity":"normal","name":"10원 단위 잔돈 주머니","desc":"짜투리 금액을 정리하는 노멀 소모품 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🪙","consumable":true},
    {"id":"item_nbbang_rare_a","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"rare","name":"1차·2차·3차 자동 계산기","desc":"복잡한 회식도 한 방에 정리하는 레어 도구 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"🧾","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_nbbang_rare_b","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"consumable","rarity":"rare","name":"술 안 마신 사람 배려권","desc":"완벽한 공정 정산을 돕는 레어 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🍺","consumable":true},
    {"id":"item_nbbang_epic_a","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"epic","name":"에픽 총무의 황금 계좌번호","desc":"입금 속도를 높여주는 에픽 계좌 부적 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"💳","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_nbbang_epic_b","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"consumable","rarity":"epic","name":"에픽 정산 독촉 알림 팩","desc":"미입금자를 자동 추적하는 에픽 소모 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"⚡","consumable":true},
    {"id":"item_nbbang_unique_a","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"unique","name":"유니크 1원 오차 없는 저울","desc":"완벽한 N빵을 구현하는 유니크 저울 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_nbbang_unique_b","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"unique","name":"유니크 총무 면제 특권패","desc":"총무 수고비를 보너스로 받는 유니크 패 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_nbbang_legendary_a","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"legendary","name":"레전더리 회식비 전액 면제권","desc":"오늘 회식은 공짜! 레전더리 특권 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_nbbang_legendary_b","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"legendary","name":"레전더리 캐시백 무한 카드","desc":"정산할 때마다 SC가 쌓이는 전설의 카드 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"💰","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_nbbang_hyper_a","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"hyper","name":"하이퍼 공정분배의 여신상","desc":"모든 모임 정산의 신이 된 하이퍼 성물 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_nbbang_hyper_b","gameId":"nbbang","gameTitle":"N빵의 신 정산기","category":"game","rarity":"hyper","name":"하이퍼 N빵 황금 주판","desc":"우주의 재화를 나누는 하이퍼 등급 주판 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_char_counter_normal_a","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"normal","name":"컴퓨터용 사인펜","desc":"자소서와 시험을 준비하는 기본 필기구 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"✍️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_char_counter_normal_b","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"consumable","rarity":"normal","name":"원고지 200자 메모","desc":"글자수 감각을 익히는 노멀 소모 원고지 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"📄","consumable":true},
    {"id":"item_char_counter_rare_a","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"rare","name":"공백 포함·제외 자","desc":"정확한 분량을 재는 레어 측정 자 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"📏","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_char_counter_rare_b","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"consumable","rarity":"rare","name":"문단 요약 형광펜","desc":"핵심 문장을 살려주는 레어 소모 펜 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"💡","consumable":true},
    {"id":"item_char_counter_epic_a","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"epic","name":"에픽 서류합격 만년필","desc":"인사담당자의 시선을 끄는 에픽 만년필 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"🖋️","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_char_counter_epic_b","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"consumable","rarity":"epic","name":"에픽 합격 자소서 템플릿","desc":"문장력을 단숨에 끌어올리는 에픽 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"📚","consumable":true},
    {"id":"item_char_counter_unique_a","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"unique","name":"유니크 1000자 완벽 맞춤 인장","desc":"단 1자 오차도 없는 유니크 문장 인장 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_char_counter_unique_b","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"unique","name":"유니크 필력 각성 깃털펜","desc":"술술 써지는 기적의 유니크 깃털펜 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🧠","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_char_counter_legendary_a","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"legendary","name":"레전더리 최종합격 통지서","desc":"모든 서류를 뚫어내는 레전더리 통지서 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_char_counter_legendary_b","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"legendary","name":"레전더리 베스트셀러 원고","desc":"읽는 이를 매료시키는 전설의 원고 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"📜","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_char_counter_hyper_a","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"hyper","name":"하이퍼 문학의 신 붓","desc":"한 획에 만 단어를 담는 하이퍼 신필 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_char_counter_hyper_b","gameId":"char-counter","gameTitle":"합격의 글자수 판독기","category":"game","rarity":"hyper","name":"하이퍼 프리패스 황금 펜","desc":"어디든 합격으로 이끄는 하이퍼 성물 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_calculator_normal_a","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"normal","name":"초등학생 주판","desc":"사칙연산의 기본기를 다지는 노멀 주판 (장착 시 SC +2% · XP +2%)","price":100,"emoji":"🧮","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":2,"xpPct":2},"perLevel":{"scPct":1,"xpPct":1}},
    {"id":"item_calculator_normal_b","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"consumable","rarity":"normal","name":"부가세 10% 메모장","desc":"세금 계산을 돕는 노멀 소모 메모지 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":80,"emoji":"🧾","consumable":true},
    {"id":"item_calculator_rare_a","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"rare","name":"퍼센트 할인 계산 칩","desc":"쇼핑 가성비를 따지는 레어 계산 칩 (장착 시 SC +5% · XP +4%)","price":220,"emoji":"📊","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":5,"xpPct":4},"perLevel":{"scPct":2,"xpPct":1}},
    {"id":"item_calculator_rare_b","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"consumable","rarity":"rare","name":"메모 히스토리 복원권","desc":"지워진 계산식을 살리는 레어 티켓 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":180,"emoji":"🔢","consumable":true},
    {"id":"item_calculator_epic_a","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"epic","name":"에픽 공학용 계산기","desc":"복잡한 수식도 즉시 푸는 에픽 계산기 (장착 시 SC +8% · XP +7%)","price":420,"emoji":"⚡","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":8,"xpPct":7},"perLevel":{"scPct":3,"xpPct":2}},
    {"id":"item_calculator_epic_b","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"consumable","rarity":"epic","name":"에픽 복리 이자 시뮬레이터","desc":"자산 증식을 계산하는 에픽 소모 팩 (가방에서 사용 시 SC·XP·가루 획득 / 분해 가능)","price":320,"emoji":"💰","consumable":true},
    {"id":"item_calculator_unique_a","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"unique","name":"유니크 황금 비율 컴퍼스","desc":"완벽한 수치를 찾아내는 유니크 컴퍼스 (장착 시 SC +12% · XP +10%)","price":750,"emoji":"💎","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":12,"xpPct":10},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_calculator_unique_b","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"unique","name":"유니크 암산 마스터 칩","desc":"0.01초 만에 답을 내는 유니크 두뇌칩 (장착 시 SC +10% · XP +13%)","price":850,"emoji":"🧠","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":10,"xpPct":13},"perLevel":{"scPct":4,"xpPct":3}},
    {"id":"item_calculator_legendary_a","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"legendary","name":"레전더리 피타고라스 석판","desc":"수학의 진리가 새겨진 레전더리 석판 (장착 시 SC +17% · XP +14%)","price":1250,"emoji":"🏆","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":17,"xpPct":14},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_calculator_legendary_b","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"legendary","name":"레전더리 양자 연산 코어","desc":"무한 연산을 처리하는 레전더리 코어 (장착 시 SC +14% · XP +18%)","price":1450,"emoji":"🚀","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":14,"xpPct":18},"perLevel":{"scPct":5,"xpPct":4}},
    {"id":"item_calculator_hyper_a","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"hyper","name":"하이퍼 우주 방정식 해독기","desc":"세상의 모든 숫자를 푸는 하이퍼 해독기 (장착 시 SC +24% · XP +20%)","price":2200,"emoji":"🌌","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":24,"xpPct":20},"perLevel":{"scPct":7,"xpPct":5}},
    {"id":"item_calculator_hyper_b","gameId":"calculator","gameTitle":"스낵 만능 계산기","category":"game","rarity":"hyper","name":"하이퍼 만능 계산 왕관","desc":"숫자의 절대자가 착용하는 하이퍼 왕관 (장착 시 SC +20% · XP +25%)","price":2600,"emoji":"👑","consumable":false,"equippable":true,"maxLevel":3,"effect":{"scPct":20,"xpPct":25},"perLevel":{"scPct":7,"xpPct":5}}
  ];

  var GAME_CATALOG = {
    "bridge-commander": { title: "브릿지 커맨더 : 전술 스쿼드 슈팅 러너", url: "/bridge-commander", emoji: "🎖️", cat: "hardcore", difficulty: 2.0, diffLabel: "어려움", parTimeSec: 150, parScore: 5000, timeRatePerMin: 50, dailyRpCap: 1300 },
    "count-gacha-masters": { title: "COUNT GACHA MASTERS : 레어리티 군단 러너", url: "/gacha", emoji: "🏃", cat: "hardcore", difficulty: 2.0, diffLabel: "어려움", parTimeSec: 150, parScore: 5000, timeRatePerMin: 50, dailyRpCap: 1300 },
    "santa-mailbox": { title: "산타의 비밀 우체통 : 내 연말 이미지 & 히든 답장", url: "/santa-mailbox", emoji: "📮", cat: "story", difficulty: 1.25, diffLabel: "가벼움", parTimeSec: 60, parScore: 100, timeRatePerMin: 38, dailyRpCap: 700 },
    "xmas-pinggye": { title: "2026 연말 생존 유형 테스트 : 썸남·썸녀 카톡 핑계 엔진", url: "/xmas", emoji: "🎄", cat: "story", difficulty: 1.25, diffLabel: "가벼움", parTimeSec: 60, parScore: 100, timeRatePerMin: 38, dailyRpCap: 700 },
    "walletdefense": { title: "내 지갑을 지켜라! : 월급날 유혹 방어전", url: "/walletdefense/", emoji: "👛", cat: "hardcore", difficulty: 1.8, diffLabel: "도전", parTimeSec: 120, parScore: 3000, timeRatePerMin: 48, dailyRpCap: 1100 },
    "six-oclock-survivors": { title: "퇴근길 서바이버즈 : 6시 땡!", url: "/sixoclocksurvivors", emoji: "⚔️", cat: "hardcore", difficulty: 2.15, diffLabel: "매우 어려움", parTimeSec: 240, parScore: 5000, timeRatePerMin: 55, dailyRpCap: 1450 },
    "kakao-luck-defense": { title: "단톡방 용병단: 5분 운빨 디펜스", url: "/defense", emoji: "🎲", cat: "hardcore", difficulty: 2.2, diffLabel: "매우 어려움", parTimeSec: 240, parScore: 5000, timeRatePerMin: 55, dailyRpCap: 1500 },
    "office": { title: "대한민국 직장인 생존기 : 여의도에서 판교까지", url: "/office", emoji: "🏢", cat: "hardcore", difficulty: 2.1, diffLabel: "어려움", parTimeSec: 240, parScore: 12000, timeRatePerMin: 52, dailyRpCap: 1400 },
    "marketer-survival": { title: "마케터로 살아남기 : ROAS 100%의 사투", url: "/marketer-survival", emoji: "📈", cat: "hardcore", difficulty: 2.1, diffLabel: "어려움", parTimeSec: 300, parScore: 10000, timeRatePerMin: 50, dailyRpCap: 1400 },
    "dev-survival": { title: "개발자로 살아남기 : 가동률 99.9%의 사투", url: "/dev-survival", emoji: "💻", cat: "hardcore", difficulty: 2.0, diffLabel: "어려움", parTimeSec: 120, parScore: 15000, timeRatePerMin: 55, dailyRpCap: 1300 },
    "chaos-battle": { title: "오늘도 한탕주의 : 리얼타임 카오스 배틀", url: "/chaos", emoji: "⚡", cat: "hardcore", difficulty: 2.0, diffLabel: "어려움", parTimeSec: 210, parScore: 10000, timeRatePerMin: 50, dailyRpCap: 1300 },
    "trade-game": { title: "인간 지표 판독기 : K-모의 거래소", url: "/trade", emoji: "📊", cat: "hardcore", difficulty: 1.9, diffLabel: "도전", parTimeSec: 180, parScore: 50000000, timeRatePerMin: 48, dailyRpCap: 1200 },
    "korea-life-sim": { title: "대한민국 인생 시뮬레이터", url: "/life", emoji: "🧬", cat: "hardcore", difficulty: 1.9, diffLabel: "도전", parTimeSec: 210, parScore: 10000, timeRatePerMin: 48, dailyRpCap: 1200 },
    "battery-run-game": { title: "5시 50분의 결재 도장 : 초고속 업무 분류", url: "/exit", emoji: "🏃", cat: "hardcore", difficulty: 1.8, diffLabel: "도전", parTimeSec: 120, parScore: 5000, timeRatePerMin: 50, dailyRpCap: 1100 },
    "lunch-battle-game": { title: "점심의 제왕 : 런치 배틀", url: "/lunch", emoji: "🍱", cat: "hardcore", difficulty: 1.7, diffLabel: "보통+", parTimeSec: 90, parScore: 3000, timeRatePerMin: 48, dailyRpCap: 1050 },
    "vault-king": { title: "방치하면 털린다! (금고의 제왕)", url: "/vault", emoji: "🏦", cat: "hardcore", difficulty: 1.7, diffLabel: "보통+", parTimeSec: 150, parScore: 10000000, timeRatePerMin: 45, dailyRpCap: 1050 },
    "mbti-survival-game": { title: "과몰입 성향 생존기", url: "/mbti", emoji: "🧠", cat: "story", difficulty: 1.6, diffLabel: "보통+", parTimeSec: 180, parScore: 5000, timeRatePerMin: 44, dailyRpCap: 950 },
    "balance-game": { title: "극한 밸런스 게임 500+", url: "/balance", emoji: "⚖️", cat: "story", difficulty: 1.25, diffLabel: "가벼움", parTimeSec: 120, parScore: 30, timeRatePerMin: 38, dailyRpCap: 700 },
    "mbti-match": { title: "MBTI 썸/손절 판독기", url: "/tools/mbti-match", emoji: "💘", cat: "story", difficulty: 1.25, diffLabel: "가벼움", parTimeSec: 90, parScore: 100, timeRatePerMin: 38, dailyRpCap: 700 },
    "passforge": { title: "PassForge : 보안 암호 워크스테이션", url: "/passforge", emoji: "🔐", cat: "service", difficulty: 1.2, diffLabel: "서비스", parTimeSec: 90, parScore: 100, timeRatePerMin: 35, dailyRpCap: 500 },
    "vibe-arcade": { title: "바이브아케이드 : AI 앱 팝업스토어", url: "/aiarcade", emoji: "🕹️", cat: "service", difficulty: 1.2, diffLabel: "서비스", parTimeSec: 120, parScore: 100, timeRatePerMin: 35, dailyRpCap: 500 },
    "realtime-trends": { title: "실시간 검색어 Top 10 보드", url: "/trends", emoji: "📡", cat: "service", difficulty: 1.1, diffLabel: "서비스", parTimeSec: 90, parScore: 100, timeRatePerMin: 32, dailyRpCap: 450 },
    "k-snack-news": { title: "K-스낵 뉴스 : 3분 헤드라인", url: "/news", emoji: "📰", cat: "service", difficulty: 1.1, diffLabel: "서비스", parTimeSec: 120, parScore: 100, timeRatePerMin: 32, dailyRpCap: 450 },
    "mp3tomp4": { title: "MP3 to MP4 오디오 영상화", url: "/imageresizer/tools/mp3-to-mp4", emoji: "🎵", cat: "tool", difficulty: 1.2, diffLabel: "도구", parTimeSec: 60, parScore: 50, timeRatePerMin: 35, dailyRpCap: 450 },
    "videoeditor": { title: "영상 리사이징·용량 압축", url: "/imageresizer/tools/video-compressor", emoji: "🎬", cat: "tool", difficulty: 1.2, diffLabel: "도구", parTimeSec: 60, parScore: 50, timeRatePerMin: 35, dailyRpCap: 450 },
    "imageresizer": { title: "이미지 변환·압축·리사이징", url: "/imageresizer", emoji: "🖼️", cat: "tool", difficulty: 1.15, diffLabel: "도구", parTimeSec: 60, parScore: 50, timeRatePerMin: 34, dailyRpCap: 450 },
    "leave-calculator": { title: "K-직장인 생존 달력", url: "/tools/leave-calculator", emoji: "📅", cat: "tool", difficulty: 1.05, diffLabel: "도구", parTimeSec: 45, parScore: 50, timeRatePerMin: 30, dailyRpCap: 380 },
    "nbbang": { title: "N빵의 신 정산기", url: "/nbbang", emoji: "💸", cat: "tool", difficulty: 1.05, diffLabel: "도구", parTimeSec: 45, parScore: 50, timeRatePerMin: 30, dailyRpCap: 380 },
    "char-counter": { title: "합격의 글자수 판독기", url: "/tools/char-counter", emoji: "✍️", cat: "tool", difficulty: 1.0, diffLabel: "도구", parTimeSec: 45, parScore: 50, timeRatePerMin: 28, dailyRpCap: 350 },
    "calculator": { title: "스낵 만능 계산기", url: "/tools/calculator", emoji: "🧮", cat: "tool", difficulty: 1.0, diffLabel: "도구", parTimeSec: 45, parScore: 50, timeRatePerMin: 28, dailyRpCap: 350 }
  };

  function resolveGameId(hintId) {
    if (hintId && GAME_CATALOG[hintId]) return hintId;
    var path = (location.pathname || "/").replace(/\/+$/, "") || "/";
    if (path === "/" || path === "/index.html") return "portal";
    var bestId = null;
    var bestLen = 0;
    Object.keys(GAME_CATALOG).forEach(function (id) {
      var u = GAME_CATALOG[id].url;
      if (!u) return;
      if (path === u || path.indexOf(u + "/") === 0 || path.indexOf(u + ".") === 0) {
        if (u.length > bestLen) {
          bestLen = u.length;
          bestId = id;
        }
      }
    });
    return bestId || hintId || "portal";
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getKstDateObj(now) {
    var d = now || new Date();
    return new Date(d.getTime() + 9 * 60 * 60 * 1000);
  }

  function getKstDateKey(now) {
    return getKstDateObj(now).toISOString().slice(0, 10);
  }

  function getKstSeedInt(now) {
    return parseInt(getKstDateKey(now).replace(/-/g, ""), 10);
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomNickname() {
    var adj = ["배고픈", "칼퇴하는", "야근중인", "금손인", "운빨좋은", "탕비실", "월급루팡", "과몰입", "바삭한", "눈치빠른", "행복한", "졸린"];
    var noun = ["수달", "쿼카", "햄스터", "고양이", "호랑이", "판다", "시바견", "부엉이", "알파카", "카피바라", "너구리", "미어캣"];
    var num = Math.floor(1000 + Math.random() * 9000);
    return adj[Math.floor(Math.random() * adj.length)] + " " + noun[Math.floor(Math.random() * noun.length)] + " #" + num;
  }

  function calcLevelInfo(xp) {
    var cur = LEVEL_TIERS[0];
    var next = LEVEL_TIERS[1];
    for (var i = 0; i < LEVEL_TIERS.length; i++) {
      if (xp >= LEVEL_TIERS[i].xp) {
        cur = LEVEL_TIERS[i];
        next = LEVEL_TIERS[i + 1] || null;
      }
    }
    var progress = 100;
    if (next) {
      progress = Math.max(0, Math.min(100, Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100)));
    }
    return {
      level: cur.lv,
      title: cur.title,
      emoji: cur.emoji,
      xp: xp,
      nextXp: next ? next.xp : cur.xp,
      progress: progress
    };
  }

  function getPlayedLegacy() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_PLAYED) || "[]");
    } catch (_) {
      return [];
    }
  }

  function syncPlayedLegacy(list) {
    try {
      localStorage.setItem(STORAGE_PLAYED, JSON.stringify(list || []));
    } catch (_) {}
  }

  function findItem(itemId) {
    for (var i = 0; i < SHOP_ITEMS.length; i++) {
      if (SHOP_ITEMS[i].id === itemId) return SHOP_ITEMS[i];
    }
    return null;
  }

  function findTitle(titleId) {
    for (var i = 0; i < TITLE_CATALOG.length; i++) {
      if (TITLE_CATALOG[i].id === titleId) return TITLE_CATALOG[i];
    }
    return null;
  }

  function generatePlayerId() {
    return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function createDefaultState() {
    var legacyPlayed = getPlayedLegacy();
    var today = getKstDateKey();
    return {
      v: 2,
      playerId: generatePlayerId(),
      nickname: randomNickname(),
      xp: legacyPlayed.length * 25,
      coins: 150 + legacyPlayed.length * 30,
      fragments: 15,
      streak: 1,
      lastCheckIn: "",
      totalScore: legacyPlayed.length * 350,
      dailyScore: legacyPlayed.length * 350,
      dailyScoreDate: today,
      playedGames: legacyPlayed,
      dailyPlayRewarded: {},
      inventory: {},
      equippedItems: [],
      itemLevels: {},
      xpBoostCharges: 0,
      coinBoostCharges: 0,
      snsCards: 0,
      snsShareDaily: { date: today, count: 0 },
      equippedTitleId: "",
      unlockedTitles: ["lv_1"],
      purchasedTitles: [],
      stats: {
        totalPurchases: 0,
        allClearCount: 0,
        upgradeCount: 0,
        salvageCount: 0,
        challengeCount: 0,
        boxesOpened: 0,
        snsShares: 0,
        snsDraws: 0,
        snsFullDays: 0,
        snsFullDayDate: "",
        totalCheckIns: 0,
        maxStreak: 1,
        totalPlays: 0,
        totalEarnedCoins: 150 + legacyPlayed.length * 30,
        gamePlayCounts: {},
        timeSlots: { morning: 0, lunch: 0, evening: 0, night: 0 },
        totalShares: 0,
        shareFullClearCount: 0,
        shareGachaCount: 0,
        shareGachaSsr: 0,
        totalReferrals: 0,
        hotTimeShares: 0
      },
      shareTickets: 0,
      guaranteedSrTickets: 0,
      shareBoostUntil: 0,
      welcomedByRef: "",
      shareDaily: {
        date: today,
        count: 0,
        lastShareAt: 0,
        roomLabels: [],
        refCount: 0
      },
      highScores: {},
      gameRp: {},
      dailyGameRp: {},
      playTimeSec: {},
      missions: {
        date: "",
        done: [false, false, false],
        allClearClaimed: false
      },
      createdAt: Date.now()
    };
  }

  function ensureStateShape(state) {
    var today = getKstDateKey();
    if (!state || typeof state !== "object") {
      state = createDefaultState();
    }
    if (!state.playerId) state.playerId = generatePlayerId();
    if (!state.nickname) state.nickname = randomNickname();
    if (typeof state.xp !== "number") state.xp = 0;
    if (typeof state.coins !== "number") state.coins = 0;
    if (typeof state.fragments !== "number") state.fragments = 15;
    if (typeof state.totalScore !== "number") state.totalScore = 0;
    if (state.dailyScoreDate !== today) {
      state.dailyScoreDate = today;
      state.dailyScore = 0;
    }
    if (typeof state.dailyScore !== "number") state.dailyScore = 0;
    if (typeof state.xpBoostCharges !== "number") state.xpBoostCharges = 0;
    if (typeof state.coinBoostCharges !== "number") state.coinBoostCharges = 0;
    if (typeof state.snsCards !== "number") state.snsCards = 0;
    if (!state.snsShareDaily || state.snsShareDaily.date !== today) {
      state.snsShareDaily = { date: today, count: 0 };
    }
    if (typeof state.snsShareDaily.count !== "number") state.snsShareDaily.count = 0;
    if (!Array.isArray(state.playedGames)) state.playedGames = getPlayedLegacy();
    if (!state.inventory || typeof state.inventory !== "object") state.inventory = {};
    if (!Array.isArray(state.equippedItems)) {
      state.equippedItems = [];
      if (state.inventory.profile_frame_gold) state.equippedItems.push("profile_frame_gold");
    }
    var MAX_EQUIP_SLOTS = 10;
    state.equippedItems = state.equippedItems.filter(function (id) {
      var it = findItem(id);
      return it && it.equippable && state.inventory[id] > 0;
    }).slice(0, MAX_EQUIP_SLOTS);

    if (!state.itemLevels || typeof state.itemLevels !== "object") state.itemLevels = {};
    if (!Array.isArray(state.unlockedTitles)) state.unlockedTitles = ["lv_1"];
    if (!Array.isArray(state.purchasedTitles)) state.purchasedTitles = [];
    if (typeof state.equippedTitleId !== "string") state.equippedTitleId = "";
    if (!state.stats || typeof state.stats !== "object") {
      state.stats = { totalPurchases: 0, allClearCount: 0, upgradeCount: 0, salvageCount: 0, challengeCount: 0, boxesOpened: 0 };
    }
    if (typeof state.stats.totalCheckIns !== "number") state.stats.totalCheckIns = state.lastCheckIn ? 1 : 0;
    if (typeof state.stats.maxStreak !== "number") state.stats.maxStreak = state.streak || 1;
    state.stats.maxStreak = Math.max(state.stats.maxStreak, state.streak || 1);
    if (typeof state.stats.totalPlays !== "number") state.stats.totalPlays = (state.playedGames || []).length;
    if (typeof state.stats.totalEarnedCoins !== "number") state.stats.totalEarnedCoins = state.coins || 0;
    if (typeof state.stats.snsFullDays !== "number") state.stats.snsFullDays = 0;
    if (typeof state.stats.snsFullDayDate !== "string") state.stats.snsFullDayDate = "";
    if (!state.stats.gamePlayCounts || typeof state.stats.gamePlayCounts !== "object") {
      state.stats.gamePlayCounts = {};
    }
    (state.playedGames || []).forEach(function (gid) {
      if (!state.stats.gamePlayCounts[gid]) state.stats.gamePlayCounts[gid] = 1;
    });
    if (!state.stats.timeSlots || typeof state.stats.timeSlots !== "object") {
      state.stats.timeSlots = { morning: 0, lunch: 0, evening: 0, night: 0 };
    }
    if (!state.highScores || typeof state.highScores !== "object") state.highScores = {};
    if (!state.gameRp || typeof state.gameRp !== "object") state.gameRp = {};
    if (!state.dailyGameRp || typeof state.dailyGameRp !== "object") state.dailyGameRp = {};
    if (!state.playTimeSec || typeof state.playTimeSec !== "object") state.playTimeSec = {};
    if (!state.dailyPlayRewarded || typeof state.dailyPlayRewarded !== "object") state.dailyPlayRewarded = {};
    if (!state.missions || state.missions.date !== today) {
      state.missions = { date: today, done: [false, false, false], allClearClaimed: false };
      state.dailyPlayRewarded = {};
      state.dailyGameRp = {};
    }
    if (typeof state.shareTickets !== "number" || state.shareTickets < 0) state.shareTickets = 0;
    if (typeof state.guaranteedSrTickets !== "number" || state.guaranteedSrTickets < 0) state.guaranteedSrTickets = 0;
    if (typeof state.shareBoostUntil !== "number") state.shareBoostUntil = 0;
    if (typeof state.welcomedByRef !== "string") state.welcomedByRef = "";
    if (!state.shareDaily || state.shareDaily.date !== today) {
      state.shareDaily = { date: today, count: 0, lastShareAt: 0, roomLabels: [], refCount: 0 };
    }
    if (!Array.isArray(state.shareDaily.roomLabels)) state.shareDaily.roomLabels = [];
    if (typeof state.shareDaily.refCount !== "number") state.shareDaily.refCount = 0;
    if (typeof state.stats.totalShares !== "number") state.stats.totalShares = 0;
    if (typeof state.stats.shareFullClearCount !== "number") state.stats.shareFullClearCount = 0;
    if (typeof state.stats.shareGachaCount !== "number") state.stats.shareGachaCount = 0;
    if (typeof state.stats.shareGachaSsr !== "number") state.stats.shareGachaSsr = 0;
    if (typeof state.stats.totalReferrals !== "number") state.stats.totalReferrals = 0;
    if (typeof state.stats.hotTimeShares !== "number") state.stats.hotTimeShares = 0;
    if (!Array.isArray(state.missions.done) || state.missions.done.length !== 3) {
      state.missions.done = [false, false, false];
    }
    return state;
  }

  function loadState() {
    var state;
    try {
      var raw = localStorage.getItem(STORAGE_PASS);
      state = raw ? JSON.parse(raw) : null;
    } catch (_) {
      state = null;
    }
    return ensureStateShape(state);
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_PASS, JSON.stringify(state));
      syncPlayedLegacy(state.playedGames);
    } catch (_) {}
    emitUpdate();
  }

  function syncTitles(state, notifyNew) {
    var lv = calcLevelInfo(state.xp || 0);
    var newlyUnlocked = [];
    (state.purchasedTitles || []).forEach(function (pid) {
      if (state.unlockedTitles.indexOf(pid) < 0) state.unlockedTitles.push(pid);
    });
    for (var i = 0; i < TITLE_CATALOG.length; i++) {
      var t = TITLE_CATALOG[i];
      if (t.category === "shop") continue;
      if (state.unlockedTitles.indexOf(t.id) < 0 && t.check(state, lv)) {
        state.unlockedTitles.push(t.id);
        newlyUnlocked.push(t);
      }
    }
    if (notifyNew && newlyUnlocked.length > 0) {
      newlyUnlocked.slice(0, 5).forEach(function (t, idx) {
        setTimeout(function () {
          showToast("🏷️ 새 칭호 해금! [" + t.emoji + " " + t.name + "] (" + (RARITY_META[t.rarity] || RARITY_META.normal).label + ")");
        }, 450 + idx * 900);
      });
      if (newlyUnlocked.length > 5) {
        setTimeout(function () {
          showToast("🎉 외 " + (newlyUnlocked.length - 5) + "종의 칭호가 추가 해금되었습니다!");
        }, 450 + 5 * 900);
      }
    }
    return newlyUnlocked;
  }

  function calcTitleCollectionBonus(unlockedCount) {
    var cur = { scPct: 0, xpPct: 0, checkInFlat: 0, extraShare: 0 };
    var nextMilestone = null;
    for (var i = 0; i < TITLE_COLLECTION_MILESTONES.length; i++) {
      var m = TITLE_COLLECTION_MILESTONES[i];
      if (unlockedCount >= m.count) {
        cur = m.bonus;
      } else if (!nextMilestone) {
        nextMilestone = m;
      }
    }
    return {
      scPct: cur.scPct || 0,
      xpPct: cur.xpPct || 0,
      checkInFlat: cur.checkInFlat || 0,
      extraShare: cur.extraShare || 0,
      nextMilestone: nextMilestone
    };
  }

  function getEquippedTitleObj(state, lvInfo) {
    var lv = lvInfo || calcLevelInfo(state.xp || 0);
    if (state.equippedTitleId && state.unlockedTitles.indexOf(state.equippedTitleId) >= 0) {
      var found = findTitle(state.equippedTitleId);
      if (found) return found;
    }
    var fallback = findTitle("lv_1");
    for (var i = 0; i < TITLE_CATALOG.length; i++) {
      var t = TITLE_CATALOG[i];
      if ((t.subCategory === "level" || t.category === "level") && state.unlockedTitles.indexOf(t.id) >= 0) {
        fallback = t;
      }
    }
    if (!fallback) {
      return { id: "lv_1", name: lv.title, emoji: lv.emoji, rarity: "normal", bonus: { scPct: 0, xpPct: 0, checkInFlat: 0 }, bonusText: "기본 칭호" };
    }
    return fallback;
  }

  function getItemEffectiveBonus(item, level) {
    if (!item || !item.effect) return { scPct: 0, xpPct: 0 };
    var lv = Math.max(0, level || 0);
    var per = item.perLevel || { scPct: 0, xpPct: 0 };
    return {
      scPct: (item.effect.scPct || 0) + (per.scPct || 0) * lv,
      xpPct: (item.effect.xpPct || 0) + (per.xpPct || 0) * lv
    };
  }

  function calcActiveBonuses(state, lvInfo) {
    var titleObj = getEquippedTitleObj(state, lvInfo);
    var colBonus = calcTitleCollectionBonus((state.unlockedTitles || []).length);
    var scPct = ((titleObj.bonus && titleObj.bonus.scPct) || 0) + colBonus.scPct;
    var xpPct = ((titleObj.bonus && titleObj.bonus.xpPct) || 0) + colBonus.xpPct;
    var checkInFlat = ((titleObj.bonus && titleObj.bonus.checkInFlat) || 0) + colBonus.checkInFlat;

    var equippedCount = 0;
    (state.equippedItems || []).forEach(function (itemId) {
      var item = findItem(itemId);
      if (!item || !(state.inventory[itemId] > 0)) return;
      equippedCount++;
      var eff = getItemEffectiveBonus(item, state.itemLevels[itemId] || 0);
      scPct += eff.scPct;
      xpPct += eff.xpPct;
    });

    var synergyPct = equippedCount >= 10 ? 15 : (equippedCount >= 5 ? 5 : 0);
    scPct += synergyPct;
    xpPct += synergyPct;

    return {
      scPct: scPct,
      xpPct: xpPct,
      checkInFlat: checkInFlat,
      synergyPct: synergyPct,
      equippedCount: equippedCount
    };
  }

  function emitUpdate() {
    renderHud();
    try {
      window.dispatchEvent(new CustomEvent("ksnack:pass-updated", { detail: getProfile() }));
    } catch (_) {}
  }

  function getDailyMissions() {
    var seed = getKstSeedInt();
    var rng = mulberry32(seed);
    var stage1Tools = ["calculator", "char-counter", "leave-calculator", "nbbang", "imageresizer", "passforge", "realtime-trends", "k-snack-news"];
    var stage2Stories = ["mbti-survival-game", "korea-life-sim", "mbti-match", "balance-game", "vibe-arcade"];
    var stage3Hardcore = ["six-oclock-survivors", "office", "dev-survival", "marketer-survival", "kakao-luck-defense", "vault-king", "chaos-battle", "trade-game", "battery-run-game", "lunch-battle-game"];

    var s1Type = rng() < 0.5 ? "reaction" : "stopwatch";
    var s1ToolId = stage1Tools[Math.floor(rng() * stage1Tools.length)];
    var s2Id = stage2Stories[Math.floor(rng() * stage2Stories.length)];
    var s3Id = stage3Hardcore[Math.floor(rng() * stage3Hardcore.length)];

    var s1Tool = GAME_CATALOG[s1ToolId];
    var s2Game = GAME_CATALOG[s2Id];
    var s3Game = GAME_CATALOG[s3Id];

    return [
      {
        stage: 1,
        rarity: "normal",
        tierLabel: "노멀 · 워밍업 (10초 컷)",
        title: s1Type === "reaction"
          ? "반응속도 280ms 이하 기록 OR " + s1Tool.title + " 사용"
          : "7.77초 스톱워치 (±0.25초) OR " + s1Tool.title + " 사용",
        rewardCoins: 100,
        rewardXp: 50,
        gameId: s1ToolId,
        miniMode: s1Type,
        url: s1Tool.url,
        emoji: s1Tool.emoji
      },
      {
        stage: 2,
        rarity: "epic",
        tierLabel: "에픽 · 탐험 (스토리·심리)",
        title: "《" + s2Game.title + "》 플레이하고 결과 확인하기",
        rewardCoins: 100,
        rewardXp: 70,
        gameId: s2Id,
        url: s2Game.url,
        emoji: s2Game.emoji
      },
      {
        stage: 3,
        rarity: "legendary",
        tierLabel: "레전더리 · 하드코어 (액션·약탈·투자)",
        title: "《" + s3Game.title + "》 한 판 도전하기",
        rewardCoins: 150,
        rewardXp: 100,
        gameId: s3Id,
        url: s3Game.url,
        emoji: s3Game.emoji
      }
    ];
  }

  function getProfile() {
    var st = loadState();
    syncTitles(st, false);
    var lv = calcLevelInfo(st.xp || 0);
    var eqTitle = getEquippedTitleObj(st, lv);
    var bonuses = calcActiveBonuses(st, lv);
    var missions = getDailyMissions();
    var doneCount = st.missions.done.filter(Boolean).length;
    var hasVip = st.equippedItems.indexOf("profile_frame_gold") >= 0 || !!(st.inventory && st.inventory.profile_frame_gold);
    var hasNeon = st.equippedItems.indexOf("frame_neon_cyber") >= 0;

    return {
      playerId: st.playerId,
      nickname: st.nickname,
      shareTickets: st.shareTickets || 0,
      shareDaily: st.shareDaily || { date: getKstDateKey(), count: 0, lastShareAt: 0, roomLabels: [], refCount: 0 },
      xp: st.xp || 0,
      level: lv.level,
      levelTitle: lv.title,
      skillTier: getSkillTier(st.totalScore || 0),
      title: eqTitle.name,
      badgeEmoji: eqTitle.emoji,
      equippedTitle: eqTitle,
      unlockedTitles: st.unlockedTitles.slice(),
      titleCatalog: TITLE_CATALOG.map(function (t) {
        var prog = t.progress ? t.progress(st, lv) : null;
        var gateOk = t.gateCheck ? t.gateCheck(st, lv) : true;
        return {
          id: t.id,
          name: t.name,
          emoji: t.emoji,
          rarity: t.rarity,
          category: t.category,
          subCategory: t.subCategory || "",
          gameId: t.gameId || "",
          gameLabel: t.gameLabel || "",
          cost: t.cost || null,
          gateUnlocked: gateOk,
          progressCur: prog ? prog.cur : 0,
          progressMax: prog ? prog.max : 0,
          conditionText: t.conditionText,
          bonusText: t.bonusText,
          unlocked: st.unlockedTitles.indexOf(t.id) >= 0,
          equipped: eqTitle.id === t.id
        };
      }),
      titleCollectionBonus: calcTitleCollectionBonus((st.unlockedTitles || []).length),
      levelProgress: lv.progress,
      nextXp: lv.nextXp,
      coins: st.coins || 0,
      fragments: st.fragments || 0,
      streak: st.streak || 1,
      lastCheckIn: st.lastCheckIn || "",
      checkedInToday: st.lastCheckIn === getKstDateKey(),
      totalScore: st.totalScore || 0,
      playedGames: st.playedGames || [],
      inventory: st.inventory || {},
      equippedItems: st.equippedItems.slice(),
      itemLevels: st.itemLevels || {},
      xpBoostCharges: st.xpBoostCharges || 0,
      coinBoostCharges: st.coinBoostCharges || 0,
      snsCards: st.snsCards || 0,
      snsShareDailyCount: (st.snsShareDaily && st.snsShareDaily.date === getKstDateKey()) ? (st.snsShareDaily.count || 0) : 0,
      snsShareDailyMax: 5,
      activeBonuses: bonuses,
      stats: st.stats || {},
      highScores: st.highScores || {},
      gameRp: st.gameRp || {},
      dailyGameRp: st.dailyGameRp || {},
      playTimeSec: st.playTimeSec || {},
      totalScore: st.totalScore || 0,
      dailyScore: st.dailyScore || 0,
      missionsDone: st.missions.done,
      missionsDoneCount: doneCount,
      allClearClaimed: !!st.missions.allClearClaimed,
      dailyMissions: missions,
      todayKst: getKstDateKey(),
      hasVipFrame: hasVip,
      hasNeonFrame: hasNeon
    };
  }

  var liveBoardCache = null;
  var liveBoardFetchedAt = 0;
  var lastProfileSyncAt = 0;

  function postBoardEvent(payload) {
    try {
      var st = loadState();
      var lv = calcLevelInfo(st.xp || 0);
      var eqTitle = getEquippedTitleObj(st, lv);
      var body = Object.assign(
        {
          playerId: st.playerId,
          nickname: st.nickname,
          level: lv.level,
          title: eqTitle.name,
          emoji: eqTitle.emoji,
          totalScore: st.totalScore || 0,
          dailyScore: st.dailyScore || 0,
          playedCount: (st.playedGames || []).length
        },
        payload || {}
      );
      return fetch(BOARD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true
      })
        .then(function (res) {
          if (res && res.ok && (body.eventType !== "sync" || body.gameScore > 0 || body.forceRefresh)) {
            setTimeout(function () {
              fetchLiveBoard(true);
            }, 350);
          }
          return res && res.ok;
        })
        .catch(function () { return false; });
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function syncBoardProfile(force) {
    var now = Date.now();
    if (!force && now - lastProfileSyncAt < 30000) return Promise.resolve(false);
    var st = loadState();
    if ((st.totalScore || 0) <= 0) return Promise.resolve(false);
    lastProfileSyncAt = now;
    return postBoardEvent({ eventType: "sync", gameId: "portal", forceRefresh: !!force });
  }

  function fetchLiveBoard(force) {
    var now = Date.now();
    if (!force && liveBoardCache && now - liveBoardFetchedAt < 8000) {
      return Promise.resolve(liveBoardCache);
    }
    var st = loadState();
    var url = BOARD_ENDPOINT + "?playerId=" + encodeURIComponent(st.playerId || "") + "&limit=1000";
    return fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("board fetch failed");
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok) {
          liveBoardCache = data;
          liveBoardFetchedAt = Date.now();
          try {
            var curSt = loadState();
            var todayKey = getKstDateKey();
            var changed = false;
            if (data.dateKst === todayKey && Array.isArray(data.dailyRankers)) {
              for (var di = 0; di < data.dailyRankers.length; di++) {
                var dr = data.dailyRankers[di];
                if (dr && dr.playerId === curSt.playerId && Number(dr.score) > (curSt.dailyScore || 0)) {
                  curSt.dailyScore = Number(dr.score);
                  curSt.dailyScoreDate = todayKey;
                  changed = true;
                  break;
                }
              }
            }
            if (Array.isArray(data.allTimeRankers)) {
              for (var ai = 0; ai < data.allTimeRankers.length; ai++) {
                var ar = data.allTimeRankers[ai];
                if (ar && ar.playerId === curSt.playerId && Number(ar.score) > (curSt.totalScore || 0)) {
                  curSt.totalScore = Number(ar.score);
                  changed = true;
                  break;
                }
              }
            }
            if (changed) saveState(curSt);
          } catch (_) {}
          try {
            window.dispatchEvent(new CustomEvent("ksnack:board-updated", { detail: data }));
          } catch (_) {}
        }
        return liveBoardCache;
      })
      .catch(function () {
        return liveBoardCache;
      });
  }

  var snapshotCache = {};
  var rankingHistoryDate = "";

  function fetchSnapshotBoard(dateKst) {
    if (!dateKst) return Promise.resolve(null);
    if (snapshotCache[dateKst]) return Promise.resolve(snapshotCache[dateKst]);
    var st = loadState();
    var url = BOARD_ENDPOINT + "?playerId=" + encodeURIComponent(st.playerId || "") + "&date=" + encodeURIComponent(dateKst);
    return fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("snapshot fetch failed");
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok && data.snapshot) {
          snapshotCache[dateKst] = data.snapshot;
        }
        return (data && data.snapshot) || null;
      })
      .catch(function () {
        return null;
      });
  }

  function getLiveBoardCache() {
    return liveBoardCache;
  }

  function addReward(opts) {
    opts = opts || {};
    var st = loadState();
    var prevLv = calcLevelInfo(st.xp || 0).level;
    var bonuses = calcActiveBonuses(st);

    var baseCoins = Math.max(0, Math.round(opts.coins || 0));
    var baseXp = Math.max(0, Math.round(opts.xp || 0));
    var score = Math.max(0, Math.round(opts.score || 0));
    var fragments = Math.max(0, Math.round(opts.fragments || 0));

    var coins = baseCoins > 0 ? Math.round(baseCoins * (1 + bonuses.scPct / 100)) : 0;
    var xp = baseXp > 0 ? Math.round(baseXp * (1 + bonuses.xpPct / 100)) : 0;

    if (coins > 0 && st.coinBoostCharges > 0) {
      coins = Math.round(coins * 1.5);
      st.coinBoostCharges -= 1;
    }
    if (xp > 0 && st.xpBoostCharges > 0) {
      xp = xp * 2;
      st.xpBoostCharges -= 1;
    }

    var deltaScore = score + coins + xp;
    if (deltaScore > 0 && !opts.noShareBoost && st.shareBoostUntil && st.shareBoostUntil > Date.now()) {
      deltaScore = Math.round(deltaScore * 1.3);
    }
    st.coins = (st.coins || 0) + coins;
    st.stats.totalEarnedCoins = (st.stats.totalEarnedCoins || 0) + coins;
    st.xp = (st.xp || 0) + xp;
    st.fragments = (st.fragments || 0) + fragments;
    st.totalScore = (st.totalScore || 0) + deltaScore;
    st.dailyScore = (st.dailyScore || 0) + deltaScore;

    var nextLv = calcLevelInfo(st.xp);
    syncTitles(st, !opts.silent);
    saveState(st);

    if (!opts.silent && (coins > 0 || xp > 0 || fragments > 0)) {
      var parts = [];
      if (coins > 0) parts.push("+" + coins + " SC");
      if (xp > 0) parts.push("+" + xp + " XP");
      if (fragments > 0) parts.push("+" + fragments + " ✨가루");
      var msg = (opts.reason ? opts.reason + " " : "") + parts.join(" · ");
      showToast(msg, opts.nextUrl || null, opts.nextLabel || null);
    }

    if (nextLv.level > prevLv) {
      setTimeout(function () {
        showToast("🎉 레벨 업! Lv." + nextLv.level + " [" + nextLv.emoji + " " + nextLv.title + "] 승급!");
      }, 650);
      var eqTitle = getEquippedTitleObj(st, nextLv);
      postBoardEvent({
        nickname: st.nickname,
        level: nextLv.level,
        title: eqTitle.name,
        emoji: eqTitle.emoji,
        gameId: opts.gameId || "portal",
        score: st.totalScore,
        eventType: "levelup",
        text: "Lv." + nextLv.level + " 승급 달성!"
      });
    } else if (deltaScore > 0) {
      syncBoardProfile(false);
    }
    return getProfile();
  }

  var SHARE_DAILY_MAX = 10;
  var SHARE_BASE_SCORE = 1500;
  var SHARE_BASE_COINS = 50;
  var SHARE_BASE_TICKETS = 1;
  var SHARE_REF_ENDPOINT = "/api/share-referral";
  var lastShareResults = [];

  function isHotTimeNow() {
    var kst = getKstDateObj();
    var day = kst.getUTCDay();
    if (day === 0 || day === 6) return false;
    var mins = kst.getUTCHours() * 60 + kst.getUTCMinutes();
    return (mins >= 12 * 60 && mins <= 13 * 60 + 30) || (mins >= 18 * 60 && mins <= 20 * 60);
  }

  function getShareStatus() {
    var st = loadState();
    var today = getKstDateKey();
    var sd = (st.shareDaily && st.shareDaily.date === today)
      ? st.shareDaily
      : { date: today, count: 0, lastShareAt: 0, roomLabels: [], refCount: 0 };
    var count = Math.min(SHARE_DAILY_MAX, Number(sd.count) || 0);
    var boostRemainMs = Math.max(0, (st.shareBoostUntil || 0) - Date.now());
    return {
      date: today,
      todayCount: count,
      maxCount: SHARE_DAILY_MAX,
      remaining: Math.max(0, SHARE_DAILY_MAX - count),
      tickets: Number(st.shareTickets) || 0,
      guaranteedSrTickets: Number(st.guaranteedSrTickets) || 0,
      shareBoostRemainMin: Math.ceil(boostRemainMs / 60000),
      isHotTime: isHotTimeNow(),
      totalShares: (st.stats && st.stats.totalShares) || 0,
      fullClearCount: (st.stats && st.stats.shareFullClearCount) || 0,
      gachaCount: (st.stats && st.stats.shareGachaCount) || 0,
      totalReferrals: (st.stats && st.stats.totalReferrals) || 0,
      todayReferrals: Number(sd.refCount) || 0,
      roomLabels: Array.isArray(sd.roomLabels) ? sd.roomLabels.slice() : []
    };
  }

  function claimKakaoShareReward(roomLabel) {
    var st = loadState();
    var today = getKstDateKey();
    if (!st.shareDaily || st.shareDaily.date !== today) {
      st.shareDaily = { date: today, count: 0, lastShareAt: 0, roomLabels: [], refCount: 0 };
    }
    var now = Date.now();
    if (st.shareDaily.lastShareAt && now - st.shareDaily.lastShareAt < 2000) {
      return { ok: false, cooldown: true, status: getShareStatus() };
    }
    if ((st.shareDaily.count || 0) >= SHARE_DAILY_MAX) {
      showToast("오늘 카톡방 공유 보상(10/10)을 모두 받았어요! 내일 자정에 초기화됩니다.");
      return { ok: false, limitReached: true, status: getShareStatus() };
    }

    var hotTime = isHotTimeNow();
    var mult = hotTime ? 2 : 1;

    st.shareDaily.count = (st.shareDaily.count || 0) + 1;
    st.shareDaily.lastShareAt = now;
    st.shareBoostUntil = now + 60 * 60 * 1000;
    if (roomLabel && typeof roomLabel === "string") {
      st.shareDaily.roomLabels.push(roomLabel.slice(0, 20));
    }
    st.stats.totalShares = (st.stats.totalShares || 0) + 1;
    if (hotTime) st.stats.hotTimeShares = (st.stats.hotTimeShares || 0) + 1;

    var count = st.shareDaily.count;
    var bonusScore = SHARE_BASE_SCORE * mult;
    var bonusCoins = SHARE_BASE_COINS;
    var bonusTickets = SHARE_BASE_TICKETS * mult;
    var bonusFragments = 0;
    var milestoneLabel = "";

    if (count === 3) {
      bonusScore += 1500;
      bonusFragments += 15;
      milestoneLabel = "3회 달성 보너스!";
    } else if (count === 5) {
      bonusScore += 3000;
      bonusTickets += 1;
      milestoneLabel = "5회 달성 보너스! (티켓 +1)";
    } else if (count === 10) {
      bonusScore += 10000;
      bonusTickets += 2;
      st.stats.shareFullClearCount = (st.stats.shareFullClearCount || 0) + 1;
      milestoneLabel = "10개 방 완주 대박 보너스! (티켓 +2)";
    }

    st.shareTickets = (st.shareTickets || 0) + bonusTickets;
    saveState(st);

    addReward({
      coins: bonusCoins,
      score: bonusScore,
      fragments: bonusFragments,
      xp: 20,
      silent: true,
      noShareBoost: true,
      gameId: "portal"
    });

    if (count === 5 || count === 10) {
      var pNow = getProfile();
      postBoardEvent({
        nickname: pNow.nickname,
        level: pNow.level,
        title: pNow.title,
        emoji: pNow.badgeEmoji,
        gameId: "portal",
        score: pNow.totalScore,
        eventType: "share",
        text: count === 10
          ? "카톡방 10/10 공유 완주! (+" + bonusScore.toLocaleString() + "점 · 티켓 +" + bonusTickets + ")"
          : "카톡방 5회 공유 달성! (+" + bonusScore.toLocaleString() + "점 · 티켓 +" + bonusTickets + ")"
      });
    }

    if (window.KSnackKakao && typeof window.KSnackKakao.syncNow === "function") {
      try { window.KSnackKakao.syncNow(); } catch (_) {}
    }

    var hotPrefix = hotTime ? "[핫타임 2배] " : "";
    var toastMsg = hotPrefix + "카톡 공유 (" + count + "/" + SHARE_DAILY_MAX + ") +" + bonusScore.toLocaleString() + "점 · 티켓 +" + bonusTickets + " · +" + bonusCoins + " SC";
    if (milestoneLabel) toastMsg = milestoneLabel + " " + toastMsg;
    showToast(toastMsg);

    var bg = document.getElementById("ksp-modal-bg");
    if (bg && bg.classList.contains("open")) {
      renderModalContent();
    }

    return {
      ok: true,
      count: count,
      remaining: Math.max(0, SHARE_DAILY_MAX - count),
      deltaScore: bonusScore,
      deltaCoins: bonusCoins,
      deltaTickets: bonusTickets,
      hotTime: hotTime,
      milestoneLabel: milestoneLabel,
      status: getShareStatus()
    };
  }

  function rollShareGachaOnce(st, forceSrOrAbove) {
    var r = Math.random() * 100;
    var tier = "N";
    if (forceSrOrAbove) {
      tier = r < 20 ? "SSR" : "SR";
    } else {
      if (r < 4) tier = "SSR";
      else if (r < 20) tier = "SR";
      else if (r < 55) tier = "R";
      else tier = "N";
    }

    if (tier === "SSR") {
      st.stats.shareGachaSsr = (st.stats.shareGachaSsr || 0) + 1;
      return {
        tier: "SSR",
        emoji: "👑",
        name: "황금 잭팟 대박!",
        desc: "랭킹 점수 +30,000점 · +800 SC · 가루 +30",
        score: 30000,
        coins: 800,
        fragments: 30
      };
    }
    if (tier === "SR") {
      st.coinBoostCharges = (st.coinBoostCharges || 0) + 3;
      st.xpBoostCharges = (st.xpBoostCharges || 0) + 3;
      return {
        tier: "SR",
        emoji: "🔥",
        name: "핫타임 부스터 팩",
        desc: "코인/XP 부스트 각 3회 + 5,000점",
        score: 5000,
        coins: 200,
        fragments: 15
      };
    }
    if (tier === "R") {
      return {
        tier: "R",
        emoji: "🎁",
        name: "황금 스낵박스",
        desc: "+300 SC · +3,000점 · 가루 +25",
        score: 3000,
        coins: 300,
        fragments: 25
      };
    }
    return {
      tier: "N",
      emoji: "🍿",
      name: "바삭한 응원 패키지",
      desc: "+120 SC · +2,000점 · 가루 +10",
      score: 2000,
      coins: 120,
      fragments: 10
    };
  }

  function drawShareGacha(times, useGuaranteedSr) {
    var count = useGuaranteedSr ? 1 : (times === 5 ? 5 : 1);
    var st = loadState();
    if (useGuaranteedSr) {
      if ((st.guaranteedSrTickets || 0) < 1) {
        showToast("SR 이상 확정권이 없습니다. 친구 5명 유입 시 지급됩니다!");
        return { ok: false, error: "NO_GUARANTEED_TICKET" };
      }
      st.guaranteedSrTickets -= 1;
    } else {
      if ((st.shareTickets || 0) < count) {
        showToast("황금 티켓이 부족해요! 카톡방에 공유해서 티켓을 모아보세요.");
        return { ok: false, error: "NOT_ENOUGH_TICKETS" };
      }
      st.shareTickets -= count;
    }
    st.stats.shareGachaCount = (st.stats.shareGachaCount || 0) + count;

    var results = [];
    var totalScore = 0;
    var totalCoins = 0;
    var totalFragments = 0;
    var hasSrPlus = false;
    var ssrWinner = null;

    for (var i = 0; i < count; i++) {
      var forceSr = useGuaranteedSr || (count === 5 && i === count - 1 && !hasSrPlus);
      var res = rollShareGachaOnce(st, forceSr);
      if (res.tier === "SSR" || res.tier === "SR") hasSrPlus = true;
      if (res.tier === "SSR" && !ssrWinner) ssrWinner = res;
      totalScore += res.score || 0;
      totalCoins += res.coins || 0;
      totalFragments += res.fragments || 0;
      results.push(res);
    }

    lastShareResults = results;
    saveState(st);
    addReward({
      coins: totalCoins,
      score: totalScore,
      fragments: totalFragments,
      xp: count * 15,
      silent: true,
      noShareBoost: true,
      gameId: "portal"
    });

    if (ssrWinner) {
      var pNow = getProfile();
      postBoardEvent({
        nickname: pNow.nickname,
        level: pNow.level,
        title: pNow.title,
        emoji: pNow.badgeEmoji,
        gameId: "portal",
        score: pNow.totalScore,
        eventType: "gacha_ssr",
        text: "황금 티켓에서 [" + ssrWinner.name + "] SSR 뽑기 대성공!"
      });
    }

    if (window.KSnackKakao && typeof window.KSnackKakao.syncNow === "function") {
      try { window.KSnackKakao.syncNow(); } catch (_) {}
    }

    var best = ssrWinner ? "SSR 대박!" : (hasSrPlus ? "SR 당첨!" : "뽑기 완료!");
    showToast("황금 티켓 " + count + "회 " + best + " (+" + totalScore.toLocaleString() + "점 · +" + totalCoins + " SC)");

    return { ok: true, results: results, remainingTickets: getProfile().shareTickets };
  }

  function exchangeFragmentsForTicket() {
    var st = loadState();
    if ((st.fragments || 0) < 50) {
      showToast("가루가 부족합니다! (필요: 50 가루)");
      return { ok: false, error: "NOT_ENOUGH_FRAGMENTS" };
    }
    st.fragments -= 50;
    st.shareTickets = (st.shareTickets || 0) + 1;
    saveState(st);
    if (window.KSnackKakao && typeof window.KSnackKakao.syncNow === "function") {
      try { window.KSnackKakao.syncNow(); } catch (_) {}
    }
    showToast("가루 50개 → 황금 티켓 1장 교환 완료!");
    return { ok: true, tickets: st.shareTickets, fragments: st.fragments };
  }

  function handleIncomingReferral() {
    try {
      var params = new URLSearchParams(location.search || "");
      var refId = (params.get("ref") || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
      var st = loadState();
      if (!refId || refId === st.playerId) return;

      if (!st.welcomedByRef) {
        st.welcomedByRef = refId;
        saveState(st);
        addReward({
          coins: 200,
          score: 1000,
          fragments: 20,
          xp: 30,
          silent: true,
          noShareBoost: true,
          gameId: "portal"
        });
        showToast("친구 초대로 오셨군요! 웰컴 +200 SC · +1,000점 지급!");
      }

      var trackedKey = "ksnack_ref_tracked_v1";
      if (localStorage.getItem(trackedKey) === refId) return;
      setTimeout(function () {
        fetch(SHARE_REF_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "track_visit",
            refId: refId,
            visitorId: st.playerId
          })
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok) {
              try { localStorage.setItem(trackedKey, refId); } catch (_) {}
            }
          })
          .catch(function () {});
      }, 12000);
    } catch (_) {}
  }

  function claimPendingReferrals() {
    var st = loadState();
    if (!st.playerId) return;
    fetch(SHARE_REF_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "claim_pending", playerId: st.playerId })
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) return;
        var cur = loadState();
        var prevTotal = (cur.stats && cur.stats.totalReferrals) || 0;
        var nextTotal = Math.max(prevTotal, Number(res.totalReferrals) || 0);
        cur.stats.totalReferrals = nextTotal;
        if (cur.shareDaily && cur.shareDaily.date === getKstDateKey()) {
          cur.shareDaily.refCount = Math.max(cur.shareDaily.refCount || 0, Number(res.todayReferrals) || 0);
        }

        var pend = res.pending || {};
        if ((pend.count || 0) > 0) {
          cur.shareTickets = (cur.shareTickets || 0) + (Number(pend.tickets) || 0);
          var bonusMilestoneScore = 0;
          if (prevTotal < 5 && nextTotal >= 5) {
            cur.guaranteedSrTickets = (cur.guaranteedSrTickets || 0) + 1;
            bonusMilestoneScore += 15000;
          }
          saveState(cur);
          addReward({
            score: (Number(pend.score) || 0) + bonusMilestoneScore,
            xp: pend.count * 40,
            silent: true,
            noShareBoost: true,
            gameId: "portal"
          });
          showToast("초대 링크로 친구 " + pend.count + "명 유입 확정! +" + ((pend.score || 0) + bonusMilestoneScore).toLocaleString() + "점 · 티켓 +" + (pend.tickets || 0));
          if (window.KSnackKakao && typeof window.KSnackKakao.syncNow === "function") {
            try { window.KSnackKakao.syncNow(); } catch (_) {}
          }
        } else {
          syncTitles(cur, true);
          saveState(cur);
        }
      })
      .catch(function () {});
  }

  function checkInDaily() {
    var st = loadState();
    var today = getKstDateKey();
    if (st.lastCheckIn === today) {
      showToast("오늘 출석 체크를 이미 완료했어요! 내일 또 만나요 🍿");
      return false;
    }
    var yesterday = getKstDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
    st.streak = st.lastCheckIn === yesterday ? (st.streak || 1) + 1 : 1;
    st.lastCheckIn = today;
    st.stats.totalCheckIns = (st.stats.totalCheckIns || 0) + 1;
    st.stats.maxStreak = Math.max(st.stats.maxStreak || 0, st.streak);
    var bonuses = calcActiveBonuses(st);
    saveState(st);
    var bonus = 50 + Math.min(50, (st.streak - 1) * 10) + (bonuses.checkInFlat || 0);
    addReward({
      coins: bonus,
      xp: 40,
      fragments: 5,
      score: 120,
      reason: "📅 " + st.streak + "일 연속 출석 완료!",
      gameId: "portal"
    });
    postBoardEvent({
      gameId: "portal",
      eventType: "checkin",
      text: st.streak + "일 연속 출석 체크 완료! (+" + bonus + " SC)"
    });
    return true;
  }

  function completeMissionStage(stageIndex) {
    var st = loadState();
    var missions = getDailyMissions();
    var idx = stageIndex - 1;
    if (idx < 0 || idx > 2 || st.missions.done[idx]) return false;

    st.missions.done[idx] = true;
    saveState(st);

    var m = missions[idx];
    var nextM = missions.find(function (_, i) { return !st.missions.done[i]; });
    addReward({
      coins: m.rewardCoins,
      xp: m.rewardXp,
      fragments: 6,
      score: 300,
      reason: "🏆 " + (idx + 1) + "단계 미션 달성!",
      gameId: m.gameId,
      nextUrl: nextM ? absUrl(nextM.url) : null,
      nextLabel: nextM ? (nextM.stage + "단계 이동 👉") : null
    });

    if (st.missions.done.every(Boolean) && !st.missions.allClearClaimed) {
      st.missions.allClearClaimed = true;
      st.stats.allClearCount = (st.stats.allClearCount || 0) + 1;
      saveState(st);
      setTimeout(function () {
        addReward({
          coins: 300,
          xp: 180,
          fragments: 20,
          score: 1000,
          reason: "🔥 오늘의 3단 콤보 올클리어 보너스!",
          gameId: "portal"
        });
        var prof = getProfile();
        postBoardEvent({
          nickname: prof.nickname,
          level: prof.level,
          title: prof.title,
          emoji: prof.badgeEmoji,
          gameId: "portal",
          score: prof.totalScore,
          eventType: "allclear",
          text: "오늘의 스낵 챌린지 3단 콤보 올클리어! (+300 SC)"
        });
      }, 800);
    }
    return true;
  }

  function getSessionDiffScale(diff) {
    if (typeof diff === "number" && isFinite(diff)) {
      return Math.max(0.7, Math.min(1.8, diff));
    }
    var key = String(diff || "normal").toLowerCase();
    if (key === "easy" || key === "쉬움") return 0.85;
    if (key === "hard" || key === "어려움") return 1.25;
    if (key === "hell" || key === "지옥" || key === "extreme") return 1.45;
    return 1.0;
  }

  function calcFairSessionRp(gameId, opts) {
    opts = opts || {};
    var g = GAME_CATALOG[gameId] || {
      title: gameId,
      cat: "game",
      difficulty: 1.3,
      diffLabel: "보통",
      parTimeSec: 120,
      parScore: 1000,
      timeRatePerMin: 40,
      dailyRpCap: 800
    };
    var baseDiff = Number(g.difficulty) || 1.2;
    var diffScale = getSessionDiffScale(opts.difficulty);
    var diffMult = baseDiff * diffScale;

    var sec = Math.max(0, Math.min(3600, Math.round(Number(opts.durationSec) || 0)));
    var parTime = Math.max(20, Number(g.parTimeSec) || 120);
    var firstSec = Math.min(sec, parTime);
    var extraSec = Math.max(0, Math.min(sec - parTime, parTime * 2));
    var timeRate = Number(g.timeRatePerMin) || 35;
    var timeRp = ((firstSec + extraSec * 0.5) / 60) * timeRate * diffScale;

    var rawScore = Math.max(0, Number(opts.score) || 0);
    var parScore = Math.max(1, Number(g.parScore) || 1000);
    var perfRp = 0;
    if (rawScore > 0) {
      var norm = Math.min(2.0, Math.pow(rawScore / parScore, 0.55));
      perfRp = 160 * norm * diffMult;
    }

    var completionRp = opts.completed ? 55 * diffMult : 0;
    var actions = Math.max(0, Math.min(20, Math.round(Number(opts.actions) || 0)));
    var actionRp = actions > 0 ? Math.min(90, actions * 12) * diffMult : 0;

    var rawTotal = Math.round(timeRp + perfRp + completionRp + actionRp);
    return {
      rawRp: Math.max(0, rawTotal),
      diffMult: Math.round(diffMult * 100) / 100,
      dailyCap: Number(g.dailyRpCap) || 800,
      catalog: g
    };
  }

  var lastSessionPostAt = 0;

  function reportSession(opts) {
    opts = opts || {};
    var gameId = resolveGameId(opts.gameId);
    if (!gameId || gameId === "portal") return { ok: false, rp: 0 };

    var st = loadState();
    var isFirstEver = st.playedGames.indexOf(gameId) < 0;
    if (isFirstEver) {
      st.playedGames.push(gameId);
    }
    if (!opts.auto) {
      st.stats.totalPlays = (st.stats.totalPlays || 0) + 1;
      st.stats.gamePlayCounts[gameId] = (st.stats.gamePlayCounts[gameId] || 0) + 1;
      var kstHour = new Date(Date.now() + 9 * 3600 * 1000).getUTCHours();
      var slotKey = (kstHour >= 6 && kstHour < 11) ? "morning" : ((kstHour >= 11 && kstHour < 14) ? "lunch" : ((kstHour >= 18 && kstHour < 22) ? "evening" : "night"));
      st.stats.timeSlots[slotKey] = (st.stats.timeSlots[slotKey] || 0) + 1;
    }

    var calc = calcFairSessionRp(gameId, opts);
    var usedToday = st.dailyGameRp[gameId] || 0;
    var remaining = Math.max(0, calc.dailyCap - usedToday);
    var earnedRp = Math.min(remaining, calc.rawRp);

    var sec = Math.max(0, Math.min(3600, Math.round(Number(opts.durationSec) || 0)));
    if (sec > 0) {
      st.playTimeSec[gameId] = (st.playTimeSec[gameId] || 0) + sec;
    }

    var rawScore = Math.max(0, Math.round(Number(opts.score) || 0));
    var isNewHighScore = false;
    if (rawScore > 0 && rawScore > (st.highScores[gameId] || 0)) {
      st.highScores[gameId] = rawScore;
      isNewHighScore = true;
    }

    if (earnedRp > 0) {
      st.dailyGameRp[gameId] = usedToday + earnedRp;
      st.gameRp[gameId] = (st.gameRp[gameId] || 0) + earnedRp;
    }

    var coins = earnedRp > 0 ? Math.max(1, Math.round(earnedRp * 0.25)) : 0;
    var xp = earnedRp > 0 ? Math.max(1, Math.round(earnedRp * 0.2)) : 0;
    var prevLv = calcLevelInfo(st.xp || 0).level;

    if (earnedRp > 0) {
      var bonuses = calcActiveBonuses(st);
      if (coins > 0) coins = Math.round(coins * (1 + bonuses.scPct / 100));
      if (xp > 0) xp = Math.round(xp * (1 + bonuses.xpPct / 100));
      st.coins = (st.coins || 0) + coins;
      st.stats.totalEarnedCoins = (st.stats.totalEarnedCoins || 0) + coins;
      st.xp = (st.xp || 0) + xp;
      st.totalScore = (st.totalScore || 0) + earnedRp;
      st.dailyScore = (st.dailyScore || 0) + earnedRp;
    }

    syncTitles(st, !opts.auto && !opts.silent);
    saveState(st);

    var nextLv = calcLevelInfo(st.xp || 0);
    if (!opts.silent && !opts.auto && earnedRp >= 15) {
      showToast(
        calc.catalog.emoji + " 랭킹 +" + earnedRp + "점 (난이도 ×" + calc.diffMult + ")" +
        (coins > 0 ? " · +" + coins + " SC" : "")
      );
    }

    var now = Date.now();
    var gameBoardScore = Math.max(st.highScores[gameId] || 0, st.gameRp[gameId] || 0);
    if (isNewHighScore || (!opts.auto && earnedRp > 0) || (earnedRp >= 12 && now - lastSessionPostAt > 20000)) {
      lastSessionPostAt = now;
      var lv = nextLv;
      var eqTitle = getEquippedTitleObj(st, lv);
      var evType = isNewHighScore ? "highscore" : (opts.auto ? "sync" : "session");
      var msgText = isNewHighScore
        ? "《" + calc.catalog.title + "》 " + rawScore.toLocaleString() + "점 신기록! (+" + earnedRp + " RP)"
        : (earnedRp > 0 && !opts.auto ? "《" + calc.catalog.title + "》 플레이로 랭킹 +" + earnedRp + "점 획득!" : "");
      postBoardEvent({
        nickname: st.nickname,
        level: lv.level,
        title: eqTitle.name,
        emoji: eqTitle.emoji,
        gameId: gameId,
        gameTitle: calc.catalog.title,
        gameScore: gameBoardScore,
        score: gameBoardScore,
        totalScore: st.totalScore,
        dailyScore: st.dailyScore,
        forceRefresh: true,
        eventType: evType,
        text: msgText
      });
    }

    return {
      ok: true,
      gameId: gameId,
      rp: earnedRp,
      coins: coins,
      xp: xp,
      dailyUsed: st.dailyGameRp[gameId] || 0,
      dailyCap: calc.dailyCap,
      diffMult: calc.diffMult
    };
  }

  function recordGamePlay(gameId, opts) {
    if (!gameId) return;
    gameId = resolveGameId(gameId);
    opts = opts || {};
    var st = loadState();
    var isFirstEver = st.playedGames.indexOf(gameId) < 0;
    if (isFirstEver) {
      st.playedGames.push(gameId);
    }
    if (!opts.auto) {
      st.stats.totalPlays = (st.stats.totalPlays || 0) + 1;
      st.stats.gamePlayCounts[gameId] = (st.stats.gamePlayCounts[gameId] || 0) + 1;
      var kstHour = new Date(Date.now() + 9 * 3600 * 1000).getUTCHours();
      var slotKey = (kstHour >= 6 && kstHour < 11) ? "morning" : ((kstHour >= 11 && kstHour < 14) ? "lunch" : ((kstHour >= 18 && kstHour < 22) ? "evening" : "night"));
      st.stats.timeSlots[slotKey] = (st.stats.timeSlots[slotKey] || 0) + 1;
    }

    var rewardedToday = !!st.dailyPlayRewarded[gameId];
    if (!rewardedToday) {
      st.dailyPlayRewarded[gameId] = true;
    }

    var gInfo = GAME_CATALOG[gameId] || { title: gameId };
    syncTitles(st, !opts.silent);
    saveState(st);

    if (typeof opts.score === "number" || typeof opts.durationSec === "number" || opts.completed || opts.actions) {
      reportSession({
        gameId: gameId,
        score: opts.score,
        durationSec: opts.durationSec,
        difficulty: opts.difficulty,
        completed: !!opts.completed,
        actions: opts.actions,
        silent: !!opts.silent
      });
    } else if (isFirstEver || !rewardedToday) {
      postBoardEvent({
        gameId: gameId,
        gameTitle: gInfo.title,
        eventType: "play",
        text: "《" + gInfo.title + "》 플레이 시작!"
      });
    }

    if (isFirstEver) {
      addReward({
        coins: 80,
        xp: 50,
        fragments: 8,
        score: 250,
        reason: "🆕 첫 플레이 도감 해금!",
        gameId: gameId
      });
    } else if (!rewardedToday) {
      addReward({
        coins: 30,
        xp: 25,
        fragments: 3,
        score: 100,
        reason: "🍿 오늘의 첫 플레이!",
        gameId: gameId,
        silent: !!opts.silent
      });
    }

    var missions = getDailyMissions();
    for (var i = 0; i < missions.length; i++) {
      if (missions[i].gameId === gameId && !st.missions.done[i]) {
        completeMissionStage(i + 1);
      }
    }
  }

  function equipTitle(titleId) {
    var st = loadState();
    syncTitles(st, false);
    var t = findTitle(titleId);
    if (!t) return { ok: false, error: "존재하지 않는 칭호입니다." };
    if (st.unlockedTitles.indexOf(titleId) < 0) {
      return { ok: false, error: "아직 해금되지 않은 칭호입니다." };
    }
    st.equippedTitleId = titleId;
    saveState(st);
    showToast("🏷️ [" + t.emoji + " " + t.name + "] 칭호를 장착했습니다!");
    return { ok: true };
  }

  function buyTitle(titleId) {
    var st = loadState();
    syncTitles(st, false);
    var t = findTitle(titleId);
    if (!t) return { ok: false, error: "존재하지 않는 칭호입니다." };
    if (st.unlockedTitles.indexOf(titleId) >= 0) {
      return { ok: false, error: "이미 보유 중인 칭호입니다." };
    }
    if (t.category !== "shop" || !t.cost) {
      return { ok: false, error: "상점에서 구매할 수 없는 칭호입니다." };
    }
    var lv = calcLevelInfo(st.xp || 0);
    if (t.gateCheck && !t.gateCheck(st, lv)) {
      return { ok: false, error: "구매 해금 조건을 아직 달성하지 못했습니다!" };
    }
    var needCoins = Number(t.cost.coins || 0);
    var needTickets = Number(t.cost.snsCards || 0);
    if ((st.coins || 0) < needCoins) {
      return { ok: false, error: "스낵 코인이 부족합니다! (필요: " + needCoins.toLocaleString() + " SC)" };
    }
    if ((st.snsCards || 0) < needTickets) {
      return { ok: false, error: "황금 티켓이 부족합니다! (필요: " + needTickets + "장 · 카톡 공유로 획득)" };
    }
    if (needCoins > 0) st.coins -= needCoins;
    if (needTickets > 0) st.snsCards -= needTickets;
    if (st.purchasedTitles.indexOf(titleId) < 0) st.purchasedTitles.push(titleId);
    if (st.unlockedTitles.indexOf(titleId) < 0) st.unlockedTitles.push(titleId);
    st.stats.totalPurchases = (st.stats.totalPurchases || 0) + 1;
    syncTitles(st, true);
    saveState(st);
    showToast("🏷️ [" + t.emoji + " " + t.name + "] 칭호 구매 완료!");
    return { ok: true, title: t };
  }

  function buyItem(itemId) {
    var item = findItem(itemId);
    if (!item) return { ok: false, error: "존재하지 않는 아이템입니다." };
    var st = loadState();
    if (!item.consumable && st.inventory[itemId]) {
      return { ok: false, error: "이미 보유 중인 아이템입니다." };
    }
    if ((st.coins || 0) < item.price) {
      return { ok: false, error: "스낵 코인이 부족합니다! (필요: " + item.price + " SC)" };
    }
    st.coins -= item.price;
    st.stats.totalPurchases = (st.stats.totalPurchases || 0) + 1;

    if (itemId === "xp_booster") {
      st.xpBoostCharges = (st.xpBoostCharges || 0) + 5;
    } else if (itemId === "coin_booster") {
      st.coinBoostCharges = (st.coinBoostCharges || 0) + 5;
    } else {
      st.inventory[itemId] = (st.inventory[itemId] || 0) + 1;
      if (item.equippable && st.equippedItems.length < 10 && st.equippedItems.indexOf(itemId) < 0) {
        st.equippedItems.push(itemId);
      }
    }
    syncTitles(st, true);
    saveState(st);
    showToast("🛒 [" + item.name + "] 구매 완료!");
    return { ok: true };
  }

  function toggleEquipItem(itemId) {
    var item = findItem(itemId);
    if (!item || !item.equippable) return { ok: false, error: "장착할 수 없는 아이템입니다." };
    var st = loadState();
    if (!(st.inventory[itemId] > 0)) return { ok: false, error: "보유하지 않은 아이템입니다." };
    var idx = st.equippedItems.indexOf(itemId);
    if (idx >= 0) {
      st.equippedItems.splice(idx, 1);
      saveState(st);
      showToast("🎒 [" + item.name + "] 장착을 해제했습니다.");
      return { ok: true, equipped: false };
    }
    if (st.equippedItems.length >= 10) {
      return { ok: false, error: "장착 슬롯(최대 10개)이 가득 찼습니다. 슬롯을 클릭해 먼저 해제하세요." };
    }
    st.equippedItems.push(itemId);
    saveState(st);
    showToast("✨ [" + item.name + "] 장착 완료! (" + st.equippedItems.length + "/10)");
    return { ok: true, equipped: true };
  }

  function autoEquipBestItems() {
    var st = loadState();
    var candidates = SHOP_ITEMS.filter(function (it) {
      return it.equippable && st.inventory[it.id] > 0;
    });
    if (candidates.length === 0) {
      return { ok: false, error: "장착 가능한 보유 아이템이 없습니다." };
    }
    candidates.sort(function (a, b) {
      var effA = getItemEffectiveBonus(a, st.itemLevels[a.id] || 0);
      var effB = getItemEffectiveBonus(b, st.itemLevels[b.id] || 0);
      var scoreA = effA.scPct + effA.xpPct;
      var scoreB = effB.scPct + effB.xpPct;
      if (scoreB !== scoreA) return scoreB - scoreA;
      var lvDiff = (st.itemLevels[b.id] || 0) - (st.itemLevels[a.id] || 0);
      if (lvDiff !== 0) return lvDiff;
      return (b.price || 0) - (a.price || 0);
    });
    st.equippedItems = candidates.slice(0, 10).map(function (it) { return it.id; });
    saveState(st);
    showToast("⚡ 최고 효율 아이템 " + st.equippedItems.length + "개를 자동 장착했습니다!");
    return { ok: true, count: st.equippedItems.length };
  }

  function unequipAllItems() {
    var st = loadState();
    if (!st.equippedItems || st.equippedItems.length === 0) {
      return { ok: false, error: "이미 모든 슬롯이 비어 있습니다." };
    }
    st.equippedItems = [];
    saveState(st);
    showToast("🧹 장착 슬롯 10칸을 모두 비웠습니다.");
    return { ok: true };
  }

  function getUpgradeCost(itemId, currentLevel) {
    var lv = currentLevel || 0;
    return {
      coins: 120 + lv * 110,
      fragments: 10 + lv * 12
    };
  }

  function upgradeItem(itemId) {
    var item = findItem(itemId);
    if (!item || !item.maxLevel) return { ok: false, error: "강화할 수 없는 아이템입니다." };
    var st = loadState();
    if (!(st.inventory[itemId] > 0)) return { ok: false, error: "보유하지 않은 아이템입니다." };
    var curLv = st.itemLevels[itemId] || 0;
    if (curLv >= item.maxLevel) return { ok: false, error: "이미 최대 강화(+3)에 도달했습니다!" };
    var cost = getUpgradeCost(itemId, curLv);
    if ((st.coins || 0) < cost.coins) {
      return { ok: false, error: "코인이 부족합니다! (필요: " + cost.coins + " SC)" };
    }
    if ((st.fragments || 0) < cost.fragments) {
      return { ok: false, error: "스낵 가루가 부족합니다! (필요: " + cost.fragments + "✨)" };
    }
    st.coins -= cost.coins;
    st.fragments -= cost.fragments;
    st.itemLevels[itemId] = curLv + 1;
    st.stats.upgradeCount = (st.stats.upgradeCount || 0) + 1;
    syncTitles(st, true);
    saveState(st);
    showToast("⚒️ [" + item.name + "] +" + (curLv + 1) + " 강화 성공!");
    return { ok: true, level: curLv + 1 };
  }

  function useInventoryItem(itemId) {
    var item = findItem(itemId);
    if (!item) return { ok: false, error: "존재하지 않는 아이템입니다." };
    var st = loadState();
    if (!(st.inventory[itemId] > 0)) return { ok: false, error: "보유 수량이 부족합니다." };

    if (itemId === "snack_box") {
      st.inventory[itemId] -= 1;
      if (st.inventory[itemId] <= 0) delete st.inventory[itemId];
      st.stats.boxesOpened = (st.stats.boxesOpened || 0) + 1;

      var roll = Math.random();
      var rewardMsg = "";
      if (roll < 0.35) {
        var c = 120 + Math.floor(Math.random() * 240);
        st.coins += c;
        st.fragments += 12;
        rewardMsg = "🎁 럭키박스 대박! +" + c + " SC · +12 ✨가루";
      } else if (roll < 0.65) {
        st.xpBoostCharges += 3;
        st.coinBoostCharges += 3;
        st.fragments += 10;
        rewardMsg = "🎁 부스터 패키지! XP 2배 3회 · 코인 1.5배 3회 · +10 ✨가루";
      } else if (roll < 0.88) {
        st.xp += 180;
        st.coins += 100;
        st.fragments += 18;
        rewardMsg = "🎁 스낵 보따리! +180 XP · +100 SC · +18 ✨가루";
      } else {
        var rarePool = ["frame_neon_cyber", "charm_lucky_cat", "charm_overtime_shield", "mbti_shield"];
        var unowned = rarePool.filter(function (id) { return !st.inventory[id]; });
        if (unowned.length > 0) {
          var wonId = unowned[Math.floor(Math.random() * unowned.length)];
          var wonItem = findItem(wonId);
          st.inventory[wonId] = 1;
          rewardMsg = "🎉 잭팟! " + (RARITY_META[wonItem.rarity] ? RARITY_META[wonItem.rarity].label : "레어") + " 유물 [" + wonItem.emoji + " " + wonItem.name + "] 획득!";
        } else {
          st.coins += 420;
          st.fragments += 25;
          rewardMsg = "🎉 슈퍼 잭팟! +420 SC · +25 ✨가루";
        }
      }
      syncTitles(st, true);
      saveState(st);
      showToast(rewardMsg);
      return { ok: true, message: rewardMsg };
    }

    if (itemId === "vault_shield" || itemId === "chaos_fever") {
      st.inventory[itemId] -= 1;
      if (st.inventory[itemId] <= 0) delete st.inventory[itemId];
      st.coinBoostCharges += 2;
      st.fragments += 10;
      saveState(st);
      showToast("⚡ [" + item.name + "] 활성화! 코인 1.5배 2회 + 10 ✨가루 획득");
      return { ok: true };
    }

    if (item.consumable) {
      st.inventory[itemId] -= 1;
      if (st.inventory[itemId] <= 0) delete st.inventory[itemId];
      var r = item.rarity || "normal";
      var gainSc = r === "epic" ? 180 : (r === "rare" ? 95 : 45);
      var gainXp = r === "epic" ? 110 : (r === "rare" ? 55 : 25);
      var gainFrag = r === "epic" ? 24 : (r === "rare" ? 14 : 8);
      st.coins = (st.coins || 0) + gainSc;
      st.xp = (st.xp || 0) + gainXp;
      st.fragments = (st.fragments || 0) + gainFrag;
      if (r === "rare") st.coinBoostCharges = (st.coinBoostCharges || 0) + 1;
      if (r === "epic") st.xpBoostCharges = (st.xpBoostCharges || 0) + 2;
      syncTitles(st, true);
      saveState(st);
      var useMsg = "✨ [" + item.name + "] 사용! +" + gainSc + " SC · +" + gainXp + " XP · +" + gainFrag + " ✨가루";
      showToast(useMsg);
      return { ok: true, message: useMsg };
    }

    return { ok: false, error: "이 아이템은 장착 또는 게임 내에서 자동 적용됩니다." };
  }

  var lastSnsDrawResult = null;

  function awardSnsShareCard(sourceGameId, title) {
    var st = loadState();
    var today = getKstDateKey();
    if (!st.snsShareDaily || st.snsShareDaily.date !== today) {
      st.snsShareDaily = { date: today, count: 0 };
    }
    st.stats.snsShares = (st.stats.snsShares || 0) + 1;
    var colBonus = calcTitleCollectionBonus((st.unlockedTitles || []).length);
    var dailyMax = 5 + (colBonus.extraShare || 0);
    if (st.snsShareDaily.count >= dailyMax) {
      saveState(st);
      showToast("🔗 공유 완료! (오늘의 황금 티켓 지급 한도 " + dailyMax + "/" + dailyMax + "장 달성)");
      return { ok: true, awarded: false, snsCards: st.snsCards || 0, dailyCount: st.snsShareDaily.count, dailyMax: dailyMax };
    }
    st.snsCards = (st.snsCards || 0) + 1;
    st.snsShareDaily.count += 1;
    if (st.snsShareDaily.count >= dailyMax && st.stats.snsFullDayDate !== today) {
      st.stats.snsFullDayDate = today;
      st.stats.snsFullDays = (st.stats.snsFullDays || 0) + 1;
    }
    syncTitles(st, true);
    saveState(st);
    showToast("🎫 카톡 공유 황금 티켓 +1장 획득! (" + st.snsShareDaily.count + "/" + dailyMax + ") · 상점 칭호 구매/뽑기 가능!");
    return { ok: true, awarded: true, snsCards: st.snsCards, dailyCount: st.snsShareDaily.count, dailyMax: dailyMax };
  }

  function drawSnsCard() {
    var st = loadState();
    if ((st.snsCards || 0) < 1) {
      return { ok: false, error: "보유한 SNS 공유 카드가 없습니다! SNS 공유로 카드를 획득하세요." };
    }
    st.snsCards -= 1;
    st.stats.snsDraws = (st.stats.snsDraws || 0) + 1;

    // 최소 유니크 이상 확정 (유니크 65% · 레전더리 27% · 하이퍼 8%)
    var roll = Math.random();
    var pickedRarity = roll < 0.65 ? "unique" : (roll < 0.92 ? "legendary" : "hyper");
    var pool = SHOP_ITEMS.filter(function (it) { return it.rarity === pickedRarity; });
    if (pool.length === 0) {
      pool = SHOP_ITEMS.filter(function (it) {
        return it.rarity === "unique" || it.rarity === "legendary" || it.rarity === "hyper";
      });
    }
    var unownedPool = pool.filter(function (it) { return !it.consumable && !st.inventory[it.id]; });
    var targetPool = unownedPool.length > 0 ? unownedPool : pool;
    var wonItem = targetPool[Math.floor(Math.random() * targetPool.length)];

    var isDuplicate = false;
    var refundCoins = 0;
    var refundFragments = 0;
    if (!wonItem.consumable && st.inventory[wonItem.id] > 0) {
      isDuplicate = true;
      refundCoins = Math.max(120, Math.round(wonItem.price * 0.45));
      refundFragments = 25;
      st.coins = (st.coins || 0) + refundCoins;
      st.fragments = (st.fragments || 0) + refundFragments;
    } else {
      st.inventory[wonItem.id] = (st.inventory[wonItem.id] || 0) + 1;
    }

    syncTitles(st, true);
    saveState(st);

    var rMeta = RARITY_META[wonItem.rarity] || RARITY_META.unique;
    lastSnsDrawResult = {
      item: wonItem,
      rarity: wonItem.rarity,
      rarityLabel: rMeta.label,
      isDuplicate: isDuplicate,
      refundCoins: refundCoins,
      refundFragments: refundFragments,
      at: Date.now()
    };

    var msg = isDuplicate
      ? "🃏 [" + rMeta.label + "] " + wonItem.emoji + " " + wonItem.name + " 중복 → +" + refundCoins + " SC · +" + refundFragments + " ✨가루 환급!"
      : "🎉 SNS 카드 대박! [" + rMeta.label + "] " + wonItem.emoji + " " + wonItem.name + " 획득!";
    showToast(msg);
    return {
      ok: true,
      item: wonItem,
      rarity: wonItem.rarity,
      isDuplicate: isDuplicate,
      refundCoins: refundCoins,
      refundFragments: refundFragments,
      snsCards: st.snsCards
    };
  }

  function triggerSnsShare(gameId) {
    var g = gameId && GAME_CATALOG[gameId] ? GAME_CATALOG[gameId] : null;
    var title = g ? g.title + " - K-스낵게임즈" : "K-스낵게임즈 · 설치 없이 5분 순삭 웹게임 포털!";
    var url = g ? absUrl(g.url) : PORTAL + "/";
    try {
      if (navigator.share) {
        navigator.share({ title: title, text: "이 게임 같이 하자! SNS 공유하고 유니크↑ 카드 받기 🃏", url: url }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).catch(function () {});
      }
    } catch (_) {}
    return awardSnsShareCard(gameId || "portal", title);
  }

  function salvageItem(itemId) {
    var item = findItem(itemId);
    if (!item || !item.consumable) return { ok: false, error: "소모품만 가루로 분해할 수 있습니다." };
    var st = loadState();
    if (!(st.inventory[itemId] > 0)) return { ok: false, error: "보유 수량이 부족합니다." };
    st.inventory[itemId] -= 1;
    if (st.inventory[itemId] <= 0) delete st.inventory[itemId];
    var gained = Math.max(8, Math.round(item.price / 15));
    st.fragments = (st.fragments || 0) + gained;
    st.stats.salvageCount = (st.stats.salvageCount || 0) + 1;
    syncTitles(st, true);
    saveState(st);
    showToast("✨ [" + item.name + "] 분해 완료! +" + gained + " 스낵 가루");
    return { ok: true, fragments: gained };
  }

  function hasItem(itemId) {
    var st = loadState();
    return !!(st.inventory && st.inventory[itemId] > 0);
  }

  function consumeItem(itemId) {
    var st = loadState();
    if (!st.inventory || !st.inventory[itemId]) return false;
    st.inventory[itemId] -= 1;
    if (st.inventory[itemId] <= 0) delete st.inventory[itemId];
    saveState(st);
    return true;
  }

  function setNickname(name) {
    var cleaned = String(name || "").trim().slice(0, 18);
    if (!cleaned) return false;
    var st = loadState();
    st.nickname = cleaned;
    saveState(st);
    showToast("✏️ 닉네임이 [" + cleaned + "]로 변경되었습니다.");
    return true;
  }

  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  }

  function toBase64Url(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromBase64Url(b64) {
    var pad = b64.replace(/-/g, "+").replace(/_/g, "/");
    while (pad.length % 4) pad += "=";
    var bin = atob(pad);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function exportSaveCode() {
    var st = loadState();
    var json = JSON.stringify(st);
    var payload = toBase64Url(json);
    var sig = fnv1a(payload);
    return "KSN1." + payload + "." + sig;
  }

  function importSaveCode(code) {
    try {
      var trimmed = String(code || "").trim();
      var parts = trimmed.split(".");
      if (parts.length !== 3 || parts[0] !== "KSN1") {
        return { ok: false, error: "올바른 K-스낵 세이브 코드(KSN1...)가 아닙니다." };
      }
      if (fnv1a(parts[1]) !== parts[2]) {
        return { ok: false, error: "세이브 코드가 손상되었거나 오타가 있습니다." };
      }
      var parsed = ensureStateShape(JSON.parse(fromBase64Url(parts[1])));
      if (!parsed || typeof parsed !== "object" || typeof parsed.coins !== "number") {
        return { ok: false, error: "세이브 데이터 형식이 올바르지 않습니다." };
      }
      syncTitles(parsed, false);
      saveState(parsed);
      showToast("💾 세이브 데이터 복구 완료! (" + parsed.nickname + ")");
      return { ok: true, profile: getProfile() };
    } catch (_) {
      return { ok: false, error: "코드를 해독하지 못했습니다." };
    }
  }

  function getLeaderboard(scope, gameId) {
    var activeScope = scope || (gameId && gameId !== "portal" ? "game" : "daily");
    var targetGameId = gameId || "portal";
    var st = loadState();
    var myLv = calcLevelInfo(st.xp || 0);
    var eqTitle = getEquippedTitleObj(st, myLv);

    var myScore = 0;
    if (activeScope === "game" && targetGameId !== "portal") {
      myScore = Math.max(st.highScores[targetGameId] || 0, st.gameRp[targetGameId] || 0);
    } else if (activeScope === "alltime") {
      myScore = st.totalScore || 0;
    } else {
      myScore = st.dailyScore || 0;
    }

    var cache = liveBoardCache;
    var rawList = [];
    var isLive = false;
    if (cache && cache.ok) {
      isLive = true;
      if (activeScope === "alltime") {
        rawList = Array.isArray(cache.allTimeRankers) ? cache.allTimeRankers : [];
      } else if (activeScope === "game") {
        rawList = (cache.gameRankers && Array.isArray(cache.gameRankers[targetGameId])) ? cache.gameRankers[targetGameId] : [];
      } else {
        rawList = Array.isArray(cache.dailyRankers) ? cache.dailyRankers : (Array.isArray(cache.topRankers) ? cache.topRankers : []);
      }
    }

    var allTimeScoreMap = {};
    if (activeScope !== "alltime" && cache && Array.isArray(cache.allTimeRankers)) {
      for (var ai = 0; ai < cache.allTimeRankers.length; ai++) {
        var ar = cache.allTimeRankers[ai];
        if (!ar) continue;
        var aKey = ar.playerId || ar.nickname;
        if (aKey) {
          allTimeScoreMap[aKey] = Math.max(allTimeScoreMap[aKey] || 0, Number(ar.score) || 0);
        }
      }
    }
    var myTierScore = activeScope === "alltime"
      ? myScore
      : Math.max(st.totalScore || 0, allTimeScoreMap[st.playerId] || 0, myScore);

    var list = [];
    var foundMe = false;
    for (var i = 0; i < rawList.length; i++) {
      var r = rawList[i];
      if (!r) continue;
      var isMe = (r.playerId && st.playerId && r.playerId === st.playerId) || (!r.playerId && r.nickname === st.nickname);
      if (isMe) {
        foundMe = true;
        var mergedScore = Math.max(Number(r.score) || 0, myScore);
        if (activeScope === "alltime") myTierScore = Math.max(myTierScore, mergedScore);
        list.push({
          isMe: true,
          playerId: st.playerId,
          nickname: st.nickname,
          level: myLv.level,
          title: eqTitle.name,
          emoji: eqTitle.emoji,
          score: mergedScore,
          tierScore: activeScope === "alltime" ? mergedScore : myTierScore,
          playedCount: Math.max(Number(r.playedCount) || 0, (st.playedGames || []).length),
          at: Date.now()
        });
      } else {
        var rKey = r.playerId || r.nickname;
        var rScore = Number(r.score) || 0;
        var rTierScore = activeScope === "alltime"
          ? rScore
          : Math.max(allTimeScoreMap[rKey] || 0, Number(r.totalScore) || 0, rScore);
        list.push({
          isMe: false,
          playerId: r.playerId || "",
          nickname: r.nickname || "익명 스낵러",
          level: Number(r.level) || 1,
          title: r.title || "뽀시래기",
          emoji: r.emoji || "🐣",
          score: rScore,
          tierScore: rTierScore,
          playedCount: Number(r.playedCount) || 0,
          at: Number(r.at) || 0
        });
      }
    }

    if (!foundMe) {
      list.push({
        isMe: true,
        playerId: st.playerId,
        nickname: st.nickname,
        level: myLv.level,
        title: eqTitle.name,
        emoji: eqTitle.emoji,
        score: myScore,
        tierScore: myTierScore,
        playedCount: (st.playedGames || []).length,
        at: Date.now()
      });
    }

    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
      return (a.at || 0) - (b.at || 0);
    });

    var myRank = 1;
    for (var j = 0; j < list.length; j++) {
      list[j].rank = j + 1;
      if (list[j].isMe) myRank = j + 1;
    }

    var nextAbove = myRank > 1 ? list[myRank - 2] : null;
    var nextGap = nextAbove ? Math.max(1, nextAbove.score - myScore + 1) : 0;

    return {
      list: list,
      myRank: myRank,
      totalCount: list.length,
      myScore: myScore,
      myTierScore: myTierScore,
      nextGap: nextGap,
      isLive: isLive,
      scope: activeScope,
      gameId: targetGameId,
      serverTime: cache ? cache.serverTime : Date.now(),
      stats: cache ? cache.stats : null
    };
  }

  function getVirtualLeaderboard(gameId) {
    return getLeaderboard(gameId && gameId !== "portal" ? "game" : "daily", gameId || "portal");
  }

  function absUrl(path) {
    if (!path) return PORTAL + "/";
    if (/^https?:\/\//.test(path)) return path;
    return (location.hostname === "ksnackgames.com" ? "" : PORTAL) + path;
  }

  function createChallengeUrl(gameId, score) {
    var st = loadState();
    st.stats.challengeCount = (st.stats.challengeCount || 0) + 1;
    syncTitles(st, true);
    saveState(st);
    var targetGame = gameId && GAME_CATALOG[gameId] ? gameId : "portal";
    var targetPath = targetGame === "portal" ? "/" : GAME_CATALOG[targetGame].url;
    var s = typeof score === "number" ? score : (targetGame === "portal" ? st.totalScore : (st.highScores[targetGame] || st.totalScore || 1200));
    return PORTAL + targetPath + "?challenger=" + encodeURIComponent(st.nickname) + "&score=" + encodeURIComponent(s) + "&game=" + encodeURIComponent(targetGame);
  }

  function getActiveChallenge() {
    try {
      var params = new URLSearchParams(location.search);
      var challenger = params.get("challenger");
      var score = parseInt(params.get("score") || "0", 10);
      var game = params.get("game") || "portal";
      if (challenger && score > 0) {
        var data = { challenger: challenger.slice(0, 20), score: score, game: game, at: Date.now() };
        sessionStorage.setItem(SESSION_CHALLENGE, JSON.stringify(data));
        var st = loadState();
        if (!st.stats.challengeCount) {
          st.stats.challengeCount = 1;
          syncTitles(st, false);
          saveState(st);
        }
        return data;
      }
      var saved = sessionStorage.getItem(SESSION_CHALLENGE);
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  }

  function clearChallenge() {
    try {
      sessionStorage.removeItem(SESSION_CHALLENGE);
    } catch (_) {}
    var b = document.getElementById("ksp-challenge-banner");
    if (b) b.remove();
  }

  // ==================== UI & HUD ====================
  var CSS =
    ".ksp-hud-pill{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9990;display:inline-flex;align-items:center;border-radius:999px;background:rgba(255,255,255,.96);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid #E5E8EB;color:#191F28;font-family:Pretendard,-apple-system,sans-serif;font-size:12px;font-weight:700;box-shadow:0 8px 24px rgba(15,23,42,.12);overflow:hidden;transition:transform .16s,border-color .16s}" +
    ".ksp-hud-pill:hover{transform:translateY(-2px);border-color:#3182F6}" +
    ".ksp-hud-pill.is-vip{border-color:#F59F00}" +
    ".ksp-hud-pill.is-neon{border-color:#3182F6}" +
    ".ksp-hud-seg{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 12px;background:transparent;border:none;color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:background .14s}" +
    ".ksp-hud-seg:hover{background:#F2F4F6}" +
    ".ksp-hud-rank{background:#E8F3FF;color:#3182F6;font-weight:800;border-left:1px solid #E5E8EB}" +
    ".ksp-hud-rank:hover{background:#DBEAFE}" +
    ".ksp-coin{color:#3182F6;font-weight:800}" +
    ".ksp-sep{opacity:.35}" +
    "@media (max-width:520px){.ksp-hud-pill{right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));font-size:12.5px}.ksp-hud-seg{min-height:38px;padding:0 10px;gap:6px}.ksp-hud-hide-sm{display:none}.ksp-modal-bg{padding:0;align-items:flex-end}.ksp-modal{max-width:100%;max-height:92vh;border-radius:20px 20px 0 0;border-bottom:none}.ksp-m-head{padding:14px 16px}.ksp-m-body{padding:14px 16px}.ksp-tab{padding:10px 12px;font-size:13.5px}.ksp-rank-row{padding:10px 10px;font-size:13.5px}}" +
    ".ksp-toast{position:fixed;top:18px;left:50%;transform:translateX(-50%) translateY(-120%);z-index:10020;display:flex;align-items:center;gap:10px;padding:11px 16px;border-radius:12px;background:#191F28;color:#FFFFFF;font-family:Pretendard,-apple-system,sans-serif;font-size:13.5px;font-weight:700;box-shadow:0 10px 28px rgba(15,23,42,.22);transition:transform .28s cubic-bezier(.2,.9,.3,1);max-width:92vw}" +
    ".ksp-toast.show{transform:translateX(-50%) translateY(0)}" +
    ".ksp-toast-btn{background:#3182F6;color:#FFFFFF;border:none;border-radius:8px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;text-decoration:none}" +
    ".ksp-banner{position:sticky;top:0;z-index:9980;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 14px;background:#E8F3FF;color:#191F28;font-family:Pretendard,-apple-system,sans-serif;font-size:13px;font-weight:700;border-bottom:1px solid #BFDBFE}" +
    ".ksp-banner-btn{background:#3182F6;color:#FFFFFF;border:none;border-radius:8px;padding:4px 12px;font-size:12px;font-weight:700;cursor:pointer}" +
    ".ksp-banner-close{background:transparent;border:none;color:#4E5968;font-size:16px;cursor:pointer;padding:0 4px}" +
    ".ksp-modal-bg{position:fixed;inset:0;z-index:10010;background:rgba(15,23,42,.42);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:14px;font-family:Pretendard,-apple-system,sans-serif}" +
    ".ksp-modal-bg.open{display:flex}" +
    ".ksp-modal{width:100%;max-width:640px;max-height:88vh;overflow:hidden;display:flex;flex-direction:column;border-radius:20px;background:#FFFFFF;border:1px solid #E5E8EB;color:#191F28;box-shadow:0 20px 50px rgba(15,23,42,.18)}" +
    ".ksp-m-head{padding:16px 20px;border-bottom:1px solid #E5E8EB;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-shrink:0;background:#FFFFFF}" +
    ".ksp-m-profile{display:flex;align-items:center;gap:12px;min-width:0}" +
    ".ksp-m-badge{width:46px;height:46px;border-radius:13px;background:#E8F3FF;border:1px solid #BFDBFE;display:flex;align-items:center;justify-content:center;font-size:24px;flex:none}" +
    ".ksp-m-nick{font-size:17px;font-weight:800;color:#191F28;display:flex;align-items:center;gap:7px;flex-wrap:wrap}" +
    ".ksp-m-sub{font-size:13px;color:#4E5968;margin-top:4px;line-height:1.4}" +
    ".ksp-m-close{background:#F2F4F6;border:none;color:#4E5968;width:34px;height:34px;border-radius:10px;font-size:16px;cursor:pointer;flex:none}" +
    ".ksp-m-close:hover{background:#E5E8EB;color:#191F28}" +
    ".ksp-tabs{display:flex;align-items:center;gap:5px;padding:9px 14px;background:#F9FAFB;border-bottom:1px solid #E5E8EB;overflow-x:auto;flex-shrink:0}" +
    ".ksp-tab{flex:1;padding:8px 10px;border-radius:8px;border:none;background:transparent;color:#4E5968;font-size:13px;line-height:1.3;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0;transition:background .14s,color .14s}" +
    ".ksp-tab:hover{background:#EBEEF2;color:#191F28}" +
    ".ksp-tab.active{background:#E8F3FF;color:#3182F6;font-weight:700}" +
    ".ksp-m-body{padding:16px 20px;overflow-y:auto;flex:1 1 auto;min-height:0;font-size:13.5px;background:#FFFFFF;color:#191F28}" +
    ".ksp-card{padding:14px 16px;border-radius:14px;background:#F9FAFB;border:1px solid #E5E8EB;margin-bottom:10px;color:#191F28}" +
    ".ksp-card.done{border-color:#A7F3D0;background:#E6F8F0}" +
    ".ksp-card.locked{opacity:.58}" +
    ".ksp-btn{padding:8px 13px;border-radius:9px;border:none;background:#3182F6;color:#FFFFFF;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}" +
    ".ksp-btn:hover{background:#1B64DA}" +
    ".ksp-btn.sec{background:#F2F4F6;color:#4E5968;border:1px solid #E5E8EB}" +
    ".ksp-btn.sec:hover{background:#E5E8EB;color:#191F28}" +
    ".ksp-btn.gold{background:#FEF3C7;color:#92400E;border:1px solid #FDE68A}" +
    ".ksp-btn.gold:hover{background:#FDE68A}" +
    ".ksp-btn.purple{background:#F3E8FF;color:#6B21A8;border:1px solid #DDD6FE}" +
    ".ksp-btn:disabled{opacity:.45;cursor:not-allowed}" +
    ".ksp-pill-tag{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:6px;font-size:12px;font-weight:700;border:1px solid transparent}" +
    ".ksp-filter-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}" +
    ".ksp-fbtn{padding:6px 11px;border-radius:8px;border:1px solid #E5E8EB;background:#FFFFFF;color:#4E5968;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0}" +
    ".ksp-fbtn.active{background:#E8F3FF;border-color:#BFDBFE;color:#3182F6;font-weight:700}" +
    ".ksp-slot-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:14px}" +
    "@media(max-width:600px){.ksp-slot-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}}" +
    ".ksp-slot{padding:9px 8px;border-radius:11px;border:1px dashed #D1D6DB;background:#FFFFFF;font-size:12px;min-height:74px;display:flex;flex-direction:column;justify-content:space-between;position:relative;transition:transform .12s,border-color .12s,background .12s}" +
    ".ksp-slot.filled{border-style:solid;border-color:#93C5FD;background:#E8F3FF;cursor:pointer}" +
    ".ksp-slot.filled:hover{border-color:#3182F6;transform:translateY(-1px)}" +
    ".ksp-slot-name{font-size:12.5px;font-weight:700;margin:3px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#191F28}" +
    ".ksp-slot-x{position:absolute;top:5px;right:7px;font-size:11px;color:#8B95A1;font-weight:700}" +
    ".ksp-mini-box{margin-top:10px;padding:12px;border-radius:12px;background:#F2F4F6;border:1px dashed #93C5FD;text-align:center}" +
    ".ksp-mini-pad{padding:18px;border-radius:12px;background:#FFFFFF;border:1px solid #E5E8EB;color:#191F28;font-weight:800;font-size:16px;cursor:pointer;user-select:none;margin:8px 0;transition:background .12s}" +
    ".ksp-mini-pad.ready{background:#E6F8F0;color:#047857;border-color:#A7F3D0}" +
    ".ksp-mini-pad.wait{background:#FFE4E6;color:#BE123C;border-color:#FECDD3}" +
    ".ksp-rank-row{display:grid;grid-template-columns:minmax(140px,1.05fr) minmax(0,1.4fr) auto;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;font-size:13px;border-bottom:1px solid #E5E8EB}" +
    ".ksp-rank-row.me{background:#E8F3FF;border:1px solid #93C5FD;font-weight:700}" +
    ".ksp-rank-left{display:flex;align-items:center;gap:6px;min-width:0}" +
    ".ksp-rank-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#191F28}" +
    ".ksp-rank-mid{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}" +
    ".ksp-rank-chip{display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;background:#F2F4F6;color:#4E5968;font-size:11.5px;font-weight:600;white-space:nowrap}" +
    ".ksp-rank-right{display:flex;flex-direction:column;align-items:flex-end;gap:1px;flex:none}" +
    "@media(max-width:640px){.ksp-rank-row{grid-template-columns:minmax(0,1fr) auto;gap:6px 8px}.ksp-rank-mid{grid-column:1 / -1;order:3}.ksp-rank-right{order:2}}" +
    ".ksp-input{width:100%;padding:10px 12px;border-radius:10px;background:#FFFFFF;border:1px solid #D1D6DB;color:#191F28;font-size:13.5px;font-family:monospace}";

  function injectCss() {
    if (document.getElementById("ksp-style")) return;
    var s = document.createElement("style");
    s.id = "ksp-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var toastTimer = null;
  function showToast(text, nextUrl, nextLabel) {
    if (!document.body) return;
    injectCss();
    var t = document.getElementById("ksp-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "ksp-toast";
      t.className = "ksp-toast";
      document.body.appendChild(t);
    }
    t.innerHTML =
      '<span>' + esc(text) + "</span>" +
      (nextUrl ? '<a class="ksp-toast-btn" href="' + esc(nextUrl) + '">' + esc(nextLabel || "이동 👉") + "</a>" : "");
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove("show");
    }, 3600);
  }

  function renderChallengeBanner() {
    var ch = getActiveChallenge();
    if (!ch) return;
    injectCss();
    if (document.getElementById("ksp-challenge-banner")) return;
    var b = document.createElement("div");
    b.id = "ksp-challenge-banner";
    b.className = "ksp-banner";
    var gName = (GAME_CATALOG[ch.game] && GAME_CATALOG[ch.game].title) || "K-스낵 챌린지";
    b.innerHTML =
      "<span>⚔️ <strong>[" + esc(ch.challenger) + "]</strong>님의 기록(<strong>" + ch.score.toLocaleString() + "점</strong> · " + esc(gName) + ")에 도전 중!</span>" +
      '<button type="button" class="ksp-banner-btn" id="kspBannerMyBtn">내 도전장 만들기</button>' +
      '<button type="button" class="ksp-banner-close" id="kspBannerClose" aria-label="배너 닫기">✕</button>';
    document.body.insertBefore(b, document.body.firstChild);
    document.getElementById("kspBannerClose").addEventListener("click", clearChallenge);
    document.getElementById("kspBannerMyBtn").addEventListener("click", function () {
      openSnackRoom("ranking");
    });
  }

  function renderHud() {
    var pill = document.getElementById("ksp-hud-pill");
    if (pill) pill.remove();
  }

  var activeTab = "missions";
  var shopFilter = "all";
  var shopRarityFilter = "all";
  var shopGameFilter = "all";
  var shopSearch = "";
  var shopPage = 1;
  var SHOP_PAGE_SIZE = 24;
  var titleFilter = "all";
  var titleRarityFilter = "all";
  var titleGameFilter = "all";
  var titleSearch = "";
  var titlePage = 1;
  var TITLE_PAGE_SIZE = 30;
  var inventoryFilter = "all";

  function openSnackRoom(tab) {
    if (tab) activeTab = tab;
    injectCss();
    var bg = document.getElementById("ksp-modal-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "ksp-modal-bg";
      bg.className = "ksp-modal-bg";
      bg.addEventListener("click", function (e) {
        if (e.target === bg) closeSnackRoom();
      });
      document.body.appendChild(bg);
    }
    renderModalContent();
    bg.classList.add("open");
  }

  function closeSnackRoom() {
    var bg = document.getElementById("ksp-modal-bg");
    if (bg) bg.classList.remove("open");
  }

  function renderRarityBadge(rarity) {
    var r = RARITY_META[rarity] || RARITY_META.common;
    return '<span class="ksp-pill-tag" style="color:' + r.color + ";background:" + r.bg + ";border-color:" + r.border + '">' + esc(r.label) + "</span>";
  }

  function renderModalContent() {
    var bg = document.getElementById("ksp-modal-bg");
    if (!bg) return;
    var p = getProfile();
    var eqR = RARITY_META[p.equippedTitle.rarity] || RARITY_META.common;
    bg.innerHTML =
      '<div class="ksp-modal">' +
      '  <div class="ksp-m-head">' +
      '    <div class="ksp-m-profile">' +
      '      <div class="ksp-m-badge">' + esc(p.badgeEmoji) + '</div>' +
      '      <div>' +
      '        <div class="ksp-m-nick">' +
      '          ' + renderTierBadge(p.totalScore || 0) +
      '          <span class="ksp-pill-tag" style="color:' + eqR.color + ';background:' + eqR.bg + ';border-color:' + eqR.border + '">' + esc(p.badgeEmoji) + ' ' + esc(p.title) + '</span>' +
      '          <span>' + esc(p.nickname) + '</span>' +
      '          <button type="button" class="ksp-btn sec" id="kspEditNickBtn" style="padding:2px 7px;font-size:10px">수정</button>' +
      '        </div>' +
      '        <div class="ksp-m-sub">' + esc(p.skillTier.name) + ' · Lv.' + p.level + ' · ' + p.coins.toLocaleString() + ' SC · 티켓 ' + (p.shareTickets || 0) + '장 · 가루 ' + p.fragments + ' · XP ' + p.xp + '/' + p.nextXp + '</div>' +
      '      </div>' +
      '    </div>' +
      '    <button type="button" class="ksp-m-close" id="kspModalClose">✕</button>' +
      '  </div>' +
      '  <div class="ksp-tabs">' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "missions" ? "active" : "") + '" data-ksp-tab="missions">미션</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "share" ? "active" : "") + '" data-ksp-tab="share">카톡공유</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "titles" ? "active" : "") + '" data-ksp-tab="titles">칭호</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "inventory" ? "active" : "") + '" data-ksp-tab="inventory">가방</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "shop" ? "active" : "") + '" data-ksp-tab="shop">상점</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "ranking" ? "active" : "") + '" data-ksp-tab="ranking">랭킹</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "save" ? "active" : "") + '" data-ksp-tab="save">백업</button>' +
      '  </div>' +
      '  <div class="ksp-m-body" id="kspModalBody"></div>' +
      '</div>';

    document.getElementById("kspModalClose").addEventListener("click", closeSnackRoom);
    document.getElementById("kspEditNickBtn").addEventListener("click", function () {
      var next = prompt("새 닉네임을 입력하세요 (최대 18자)", p.nickname);
      if (next && setNickname(next)) renderModalContent();
    });
    Array.prototype.forEach.call(bg.querySelectorAll("[data-ksp-tab]"), function (btn) {
      btn.addEventListener("click", function () {
        activeTab = btn.getAttribute("data-ksp-tab");
        renderModalContent();
      });
    });

    var body = document.getElementById("kspModalBody");
    if (activeTab === "missions") renderMissionsTab(body, p);
    else if (activeTab === "share") renderShareTab(body, p);
    else if (activeTab === "titles") renderTitlesTab(body, p);
    else if (activeTab === "inventory") renderInventoryTab(body, p);
    else if (activeTab === "shop") renderShopTab(body, p);
    else if (activeTab === "ranking") renderRankingTab(body, p);
    else renderSaveTab(body, p);
  }

  function renderMissionsTab(body, p) {
    var html =
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
      '  <div><div style="font-size:15px;font-weight:800">📅 오늘의 출석 체크 (' + p.streak + '일 연속)</div>' +
      '  <div style="font-size:13px;color:#4E5968">매일 자정(KST) 초기화 · 출석 시 코인+가루 지급!</div></div>' +
      '  <button type="button" class="ksp-btn gold" id="kspCheckInBtn" ' + (p.checkedInToday ? "disabled" : "") + ">" + (p.checkedInToday ? "출석 완료 ✓" : "+50 SC 받기") + "</button>" +
      "</div>";

    p.dailyMissions.forEach(function (m, idx) {
      var done = !!p.missionsDone[idx];
      html +=
        '<div class="ksp-card ' + (done ? "done" : "") + '">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '    <span style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:' + (done ? "#047857" : "#B45309") + '">' + renderRarityBadge(m.rarity || "normal") + " " + esc(m.tierLabel) + "</span>" +
        '    <span style="font-size:13px;font-weight:800;color:#B45309">+' + m.rewardCoins + " SC · +6 ✨</span>" +
        "  </div>" +
        '  <div style="font-size:15px;font-weight:700;margin:6px 0">' + esc(m.emoji) + " " + esc(m.title) + "</div>" +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (done
          ? '<span style="font-size:14px;color:#047857;font-weight:800">✅ 미션 달성 완료!</span>'
          : '<a class="ksp-btn" href="' + esc(absUrl(m.url)) + '">바로 도전하기 👉</a>' +
            (m.stage === 1 ? '<button type="button" class="ksp-btn gold" id="kspToggleMiniBtn">⚡ 10초 미니게임으로 바로 깨기</button>' : "")) +
        "  </div>" +
        (m.stage === 1 && !done ? '<div id="kspMiniSlot"></div>' : "") +
        "</div>";
    });

    html +=
      '<div class="ksp-card" style="text-align:center;border-style:dashed">' +
      '  <div style="font-size:14px;font-weight:800">🎁 3단 콤보 올클리어 보너스: +300 SC · +180 XP · +20 ✨가루</div>' +
      '  <div style="font-size:13px;color:#4E5968;margin-top:3px">' +
      (p.allClearClaimed ? "🏆 오늘의 올클리어 보너스를 수령했습니다!" : "현재 진행도: " + p.missionsDoneCount + " / 3 완료") +
      "</div></div>";

    body.innerHTML = html;

    var checkBtn = document.getElementById("kspCheckInBtn");
    if (checkBtn) {
      checkBtn.addEventListener("click", function () {
        if (checkInDaily()) renderModalContent();
      });
    }
    var miniBtn = document.getElementById("kspToggleMiniBtn");
    if (miniBtn) {
      miniBtn.addEventListener("click", function () {
        mountWarmupMiniGame(document.getElementById("kspMiniSlot"), p.dailyMissions[0].miniMode);
      });
    }
  }

  var selectedShareRoom = "친구방";

  function renderShareTab(body, p) {
    var s = getShareStatus();
    var pct = Math.min(100, Math.round((s.todayCount / s.maxCount) * 100));
    var roomPresets = [
      { label: "친구방", desc: "나 방금 " + p.skillTier.name + " 티어 찍었는데 너 이길 수 있음? ㅋㅋ" },
      { label: "직장단톡", desc: "점심·퇴근길 5분 순삭 웹게임 추천! 설치 없이 바로 ㄱㄱ" },
      { label: "가족방", desc: "머리 식히기 좋은 무료 웹게임 모음집 공유해요" },
      { label: "게임방", desc: "K-스낵게임즈 랭킹전 같이 뛰실 분! 보너스 코인 받고 시작" },
      { label: "동아리", desc: "단톡방 내기하기 딱 좋은 5분 컷 미니게임 천국" }
    ];
    var currentPreset = roomPresets[0];
    for (var ri = 0; ri < roomPresets.length; ri++) {
      if (roomPresets[ri].label === selectedShareRoom) {
        currentPreset = roomPresets[ri];
        break;
      }
    }

    var resultsHtml = "";
    if (lastShareResults && lastShareResults.length > 0) {
      resultsHtml = '<div class="ksp-card" style="border-color:#BFDBFE;background:#E8F3FF">' +
        '<div style="font-size:13px;font-weight:800;color:#1B64DA;margin-bottom:8px">최근 황금 티켓 뽑기 결과</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">';
      lastShareResults.forEach(function (r) {
        var tierBg = r.tier === "SSR" ? "#FFE4E6" : r.tier === "SR" ? "#F3E8FF" : r.tier === "R" ? "#E8F3FF" : "#F2F4F6";
        var tierColor = r.tier === "SSR" ? "#BE123C" : r.tier === "SR" ? "#7E22CE" : r.tier === "R" ? "#1B64DA" : "#4E5968";
        resultsHtml +=
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:8px;background:#FFFFFF;border:1px solid #E5E8EB">' +
          '  <div style="display:flex;align-items:center;gap:8px;min-width:0">' +
          '    <span style="font-size:11px;font-weight:800;padding:2px 6px;border-radius:5px;color:' + tierColor + ';background:' + tierBg + '">' + esc(r.tier) + '</span>' +
          '    <span style="font-size:13.5px;font-weight:700;color:#191F28">' + esc(r.name) + '</span>' +
          '  </div>' +
          '  <span style="font-size:12px;color:#4E5968;white-space:nowrap">' + esc(r.desc) + '</span>' +
          '</div>';
      });
      resultsHtml += "</div></div>";
    }

    var html =
      '<div class="ksp-card" style="background:#FFFFFF;border-color:#E5E8EB">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '    <div>' +
      '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
      '        <span style="font-size:15.5px;font-weight:800;color:#191F28">1단계 · 카톡방 공유 보상 (최대 10방/일)</span>' +
      (s.isHotTime
        ? '<span class="ksp-pill-tag" style="color:#BE123C;background:#FFE4E6;border-color:#FECDD3">핫타임 2배 적용 중</span>'
        : '<span class="ksp-pill-tag" style="color:#4E5968;background:#F2F4F6;border-color:#E5E8EB">평일 12:00~13:30 · 18:00~20:00 2배</span>') +
      '      </div>' +
      '      <div style="font-size:12.5px;color:#4E5968;margin-top:3px">1회 공유마다 <strong style="color:#3182F6">+1,500점 · 티켓 +1 · +50 SC</strong> + 1시간 점수 +30% 부스터</div>' +
      (s.shareBoostRemainMin > 0
        ? '<div style="font-size:12px;color:#047857;font-weight:700;margin-top:3px">랭킹 점수 +30% 부스터 활성 중 (' + s.shareBoostRemainMin + '분 남음)</div>'
        : '') +
      '    </div>' +
      '    <span class="ksp-pill-tag" style="color:#1B64DA;background:#E8F3FF;border-color:#BFDBFE;font-size:13px">오늘 ' + s.todayCount + ' / ' + s.maxCount + '회</span>' +
      '  </div>' +
      '  <div style="height:8px;border-radius:999px;background:#EBEEF2;overflow:hidden;margin:10px 0 8px">' +
      '    <div style="height:100%;width:' + pct + '%;background:#3182F6;transition:width .25s ease"></div>' +
      '  </div>' +
      '  <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;margin-bottom:10px">' +
      '    <span class="ksp-pill-tag" style="color:' + (s.todayCount >= 3 ? "#047857" : "#4E5968") + ';background:' + (s.todayCount >= 3 ? "#E6F8F0" : "#F2F4F6") + ';border-color:' + (s.todayCount >= 3 ? "#A7F3D0" : "#E5E8EB") + '">' + (s.todayCount >= 3 ? "✓ " : "") + '3회: +1,500점·가루15</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.todayCount >= 5 ? "#047857" : "#4E5968") + ';background:' + (s.todayCount >= 5 ? "#E6F8F0" : "#F2F4F6") + ';border-color:' + (s.todayCount >= 5 ? "#A7F3D0" : "#E5E8EB") + '">' + (s.todayCount >= 5 ? "✓ " : "") + '5회: +3,000점·티켓+1</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.todayCount >= 10 ? "#047857" : "#4E5968") + ';background:' + (s.todayCount >= 10 ? "#E6F8F0" : "#F2F4F6") + ';border-color:' + (s.todayCount >= 10 ? "#A7F3D0" : "#E5E8EB") + '">' + (s.todayCount >= 10 ? "✓ " : "") + '10회 완주: +10,000점·티켓+2</span>' +
      '  </div>' +
      '  <div style="font-size:12px;color:#4E5968;margin-bottom:6px">보낼 카톡방 분위기 선택 (멘트 자동 맞춤)</div>' +
      '  <div class="ksp-filter-row" style="margin-bottom:10px">' +
      roomPresets.map(function (rp) {
        return '<button type="button" class="ksp-fbtn ' + (selectedShareRoom === rp.label ? "active" : "") + '" data-ksp-room="' + esc(rp.label) + '">#' + esc(rp.label) + "</button>";
      }).join("") +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" class="ksp-btn" id="kspDoKakaoShareBtn" style="background:#FEE500;color:#191919;font-weight:800" ' + (s.remaining <= 0 ? "disabled" : "") + '>' + (s.remaining > 0 ? "카톡방에 공유하기 (남은 " + s.remaining + "회)" : "오늘 10/10 완주 완료 ✓") + "</button>" +
      '    <button type="button" class="ksp-btn sec" id="kspCopyRefLinkBtn">내 초대 링크 복사</button>' +
      '  </div>' +
      '</div>' +
      '<div class="ksp-card" style="background:#FFFFFF;border-color:#E5E8EB">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
      '    <div>' +
      '      <div style="font-size:15px;font-weight:800;color:#191F28">2단계 · 친구 유입 확정 보상 (일일 최대 10명)</div>' +
      '      <div style="font-size:12px;color:#4E5968">내 링크로 친구가 접속해 12초 이상 머물면 <strong style="color:#3182F6">+5,000점 · 티켓 +1</strong> (친구도 +200 SC)</div>' +
      '    </div>' +
      '    <span class="ksp-pill-tag" style="color:#1B64DA;background:#E8F3FF;border-color:#BFDBFE">누적 유입 ' + s.totalReferrals + '명</span>' +
      '  </div>' +
      '  <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">' +
      '    <span class="ksp-pill-tag" style="color:' + (s.totalReferrals >= 3 ? "#047857" : "#4E5968") + ';background:' + (s.totalReferrals >= 3 ? "#E6F8F0" : "#F2F4F6") + '">' + (s.totalReferrals >= 3 ? "✓ " : "") + '3명: 칭호 [단톡방 영업왕]</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.totalReferrals >= 5 ? "#047857" : "#4E5968") + ';background:' + (s.totalReferrals >= 5 ? "#E6F8F0" : "#F2F4F6") + '">' + (s.totalReferrals >= 5 ? "✓ " : "") + '5명: SR확정권 +15,000점</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.totalReferrals >= 10 ? "#047857" : "#4E5968") + ';background:' + (s.totalReferrals >= 10 ? "#E6F8F0" : "#F2F4F6") + '">' + (s.totalReferrals >= 10 ? "✓ " : "") + '10명: 칭호 [K-스낵 앰배서더]</span>' +
      '  </div>' +
      '</div>' +
      '<div class="ksp-card" style="background:#FFFFFF;border-color:#E5E8EB">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      '    <div>' +
      '      <div style="font-size:15.5px;font-weight:800;color:#191F28">황금 티켓 특별 뽑기</div>' +
      '      <div style="font-size:12.5px;color:#4E5968">공유·가루 교환으로 얻은 티켓으로 대박 랭킹점수와 부스터를 뽑아보세요</div>' +
      '    </div>' +
      '    <span class="ksp-pill-tag" style="color:#B45309;background:#FEF3C7;border-color:#FDE68A;font-size:13px">보유 ' + s.tickets + '장</span>' +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      '    <button type="button" class="ksp-btn gold" id="kspGacha1Btn" ' + (s.tickets < 1 ? "disabled" : "") + '>1회 뽑기 (1장)</button>' +
      '    <button type="button" class="ksp-btn" id="kspGacha5Btn" ' + (s.tickets < 5 ? "disabled" : "") + '>5연차 뽑기 · SR이상 1개 확정! (5장)</button>' +
      (s.guaranteedSrTickets > 0
        ? '<button type="button" class="ksp-btn purple" id="kspGachaSrBtn">SR이상 확정 무료 뽑기 (' + s.guaranteedSrTickets + '장)</button>'
        : '') +
      '  </div>' +
      '  <div style="font-size:11.5px;color:#8B95A1">확률: SSR 4% (+30,000점·800 SC) · SR 16% (부스터팩) · R 35% (스낵박스) · N 45% (응원 패키지)</div>' +
      '</div>' +
      resultsHtml;

    body.innerHTML = html;

    Array.prototype.forEach.call(body.querySelectorAll("[data-ksp-room]"), function (btn) {
      btn.addEventListener("click", function () {
        selectedShareRoom = btn.getAttribute("data-ksp-room") || "친구방";
        renderModalContent();
      });
    });

    var shareBtn = document.getElementById("kspDoKakaoShareBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        var refUrl = location.origin + "/?ref=" + encodeURIComponent(p.playerId || "");
        if (window.KSnackKakao && typeof window.KSnackKakao.share === "function") {
          window.KSnackKakao.share({
            title: "K-스낵게임즈 · " + currentPreset.label + " 초대장",
            description: currentPreset.desc,
            url: refUrl,
            roomLabel: currentPreset.label
          });
        } else {
          claimKakaoShareReward(currentPreset.label);
        }
      });
    }

    var copyBtn = document.getElementById("kspCopyRefLinkBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var refUrl = location.origin + "/?ref=" + encodeURIComponent(p.playerId || "");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(refUrl).then(function () {
            showToast("내 초대 링크가 복사되었습니다! 카톡방에 붙여넣기 해보세요.");
          }).catch(function () {
            showToast("링크: " + refUrl);
          });
        } else {
          showToast("링크: " + refUrl);
        }
      });
    }

    var g1 = document.getElementById("kspGacha1Btn");
    if (g1) {
      g1.addEventListener("click", function () {
        drawShareGacha(1);
        renderModalContent();
      });
    }
    var g5 = document.getElementById("kspGacha5Btn");
    if (g5) {
      g5.addEventListener("click", function () {
        drawShareGacha(5);
        renderModalContent();
      });
    }
    var gSr = document.getElementById("kspGachaSrBtn");
    if (gSr) {
      gSr.addEventListener("click", function () {
        drawShareGacha(1, true);
        renderModalContent();
      });
    }
  }

  function renderTitlesTab(body, p) {
    var unlockedCount = p.unlockedTitles.length;
    var totalCount = p.titleCatalog.length;
    var pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 1000) / 10 : 0;
    var col = p.titleCollectionBonus || { scPct: 0, xpPct: 0, checkInFlat: 0, extraShare: 0, nextMilestone: null };
    var nextMsText = col.nextMilestone
      ? ("다음 도감 보상(" + col.nextMilestone.count + "종): " + col.nextMilestone.text)
      : "🎉 전 칭호 도감 마일스톤 올클리어!";

    var shopCount = p.titleCatalog.filter(function (t) { return t.category === "shop"; }).length;
    var retCount = p.titleCatalog.filter(function (t) { return t.category === "retention"; }).length;
    var socCount = p.titleCatalog.filter(function (t) { return t.category === "social"; }).length;
    var gameCount = p.titleCatalog.filter(function (t) { return t.category === "game"; }).length;
    var commonCount = p.titleCatalog.filter(function (t) { return t.category === "common"; }).length;

    var gameOptions = [];
    var seenGames = {};
    p.titleCatalog.forEach(function (t) {
      if (t.category === "game" && t.gameId && !seenGames[t.gameId]) {
        seenGames[t.gameId] = true;
        gameOptions.push({ id: t.gameId, label: (t.emoji || "🎮") + " " + (t.gameLabel || t.gameId) });
      }
    });

    var html =
      '<div class="ksp-card">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '    <div><div style="font-size:15px;font-weight:800">🏷️ 칭호 도감 & 상점 (' + unlockedCount + " / " + totalCount + " 해금 · " + pct + "%)</div>" +
      '    <div style="font-size:12.5px;color:#4E5968;margin-top:2px">장착 보너스(1개) + 도감 패시브(SC +' + col.scPct + "% · XP +" + col.xpPct + "% · 출석 +" + col.checkInFlat + " SC)</div></div>" +
      '    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
      '      <span class="ksp-pill-tag" style="color:#B45309;background:rgba(255,194,77,.15);border-color:rgba(255,194,77,.45)">🪙 ' + p.coins.toLocaleString() + " SC</span>" +
      '      <span class="ksp-pill-tag" style="color:#34d399;background:rgba(52,211,153,.15);border-color:rgba(52,211,153,.45)">🎫 티켓 ' + p.snsCards + "장</span>" +
      '      <span class="ksp-pill-tag" style="color:#f8fafc;background:rgba(148,163,184,.18);border-color:rgba(148,163,184,.45)">장착: ' + esc(p.badgeEmoji) + " " + esc(p.title) + "</span>" +
      "    </div>" +
      "  </div>" +
      '  <div style="margin-top:8px;height:8px;background:rgba(15,23,42,.8);border-radius:999px;overflow:hidden;border:1px solid rgba(148,163,184,.2)">' +
      '    <div style="width:' + Math.min(100, pct) + '%;height:100%;background:linear-gradient(90deg,#38bdf8,#f59e0b)"></div>' +
      "  </div>" +
      '  <div style="font-size:12px;color:#38bdf8;margin-top:5px">' + esc(nextMsText) + "</div>" +
      "</div>" +
      '<div class="ksp-filter-row">' +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "all" ? "active" : "") + '" data-tfilter="all">전체 (' + totalCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "unlocked" ? "active" : "") + '" data-tfilter="unlocked">보유중 (' + unlockedCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "shop" ? "active" : "") + '" data-tfilter="shop">🛒 칭호 상점 (' + shopCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "retention" ? "active" : "") + '" data-tfilter="retention">📅 출석·리텐션 (' + retCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "social" ? "active" : "") + '" data-tfilter="social">💬 카톡·소셜 (' + socCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "game" ? "active" : "") + '" data-tfilter="game">🎮 게임별 (' + gameCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "common" ? "active" : "") + '" data-tfilter="common">🏆 공통·성장 (' + commonCount + ")</button>" +
      "</div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center">' +
      '  <input type="text" id="kspTitleSearch" value="' + esc(titleSearch) + '" placeholder="칭호명·조건·게임 검색..." style="flex:1;min-width:150px;padding:7px 11px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:rgba(15,23,42,.7);color:#f8fafc;font-size:13px" />' +
      '  <select id="kspTitleRaritySel" style="padding:7px 10px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:rgba(15,23,42,.85);color:#f8fafc;font-size:12.5px">' +
      '    <option value="all"' + (titleRarityFilter === "all" ? " selected" : "") + ">모든 등급</option>" +
      '    <option value="normal"' + (titleRarityFilter === "normal" ? " selected" : "") + ">노멀</option>" +
      '    <option value="rare"' + (titleRarityFilter === "rare" ? " selected" : "") + ">레어</option>" +
      '    <option value="epic"' + (titleRarityFilter === "epic" ? " selected" : "") + ">에픽</option>" +
      '    <option value="unique"' + (titleRarityFilter === "unique" ? " selected" : "") + ">유니크</option>" +
      '    <option value="legendary"' + (titleRarityFilter === "legendary" ? " selected" : "") + ">레전더리</option>" +
      '    <option value="hyper"' + (titleRarityFilter === "hyper" ? " selected" : "") + ">하이퍼</option>" +
      "  </select>" +
      (titleFilter === "game" || titleFilter === "all"
        ? '  <select id="kspTitleGameSel" style="padding:7px 10px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:rgba(15,23,42,.85);color:#f8fafc;font-size:12.5px;max-width:190px"><option value="all">전체 게임 (30종)</option>' +
          gameOptions.map(function (g) {
            return '<option value="' + esc(g.id) + '"' + (titleGameFilter === g.id ? " selected" : "") + ">" + esc(g.label) + "</option>";
          }).join("") +
          "</select>"
        : "") +
      "</div>";

    var q = (titleSearch || "").trim().toLowerCase();
    var list = p.titleCatalog.filter(function (t) {
      if (titleFilter === "unlocked" && !t.unlocked) return false;
      else if (titleFilter !== "all" && titleFilter !== "unlocked" && t.category !== titleFilter) return false;
      if (titleRarityFilter !== "all" && t.rarity !== titleRarityFilter) return false;
      if ((titleFilter === "game" || titleFilter === "all") && titleGameFilter !== "all" && t.gameId !== titleGameFilter) return false;
      if (q) {
        var hay = (t.name + " " + t.conditionText + " " + (t.gameLabel || "")).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var totalMatched = list.length;
    var visibleLimit = titlePage * TITLE_PAGE_SIZE;
    var sliced = list.slice(0, visibleLimit);

    if (sliced.length === 0) {
      html += '<div class="ksp-card" style="text-align:center;color:#4E5968;padding:22px">조건에 맞는 칭호가 없습니다.</div>';
    } else {
      sliced.forEach(function (t) {
        var actionHtml = "";
        if (t.equipped) {
          actionHtml = '<span style="font-size:13px;font-weight:800;color:#047857;white-space:nowrap">장착 중 ✓</span>';
        } else if (t.unlocked) {
          actionHtml = '<button type="button" class="ksp-btn gold" data-equip-title="' + esc(t.id) + '">장착</button>';
        } else if (t.category === "shop" && t.cost) {
          var costParts = [];
          if (t.cost.coins > 0) costParts.push("🪙 " + t.cost.coins.toLocaleString());
          if (t.cost.snsCards > 0) costParts.push("🎫 " + t.cost.snsCards + "장");
          if (!t.gateUnlocked) {
            actionHtml = '<span style="font-size:12px;color:#f87171;white-space:nowrap;font-weight:700">🔒 조건 미달</span>';
          } else {
            var canAfford = p.coins >= (t.cost.coins || 0) && p.snsCards >= (t.cost.snsCards || 0);
            actionHtml = '<button type="button" class="ksp-btn ' + (canAfford ? "gold" : "") + '" data-buy-title="' + esc(t.id) + '" style="white-space:nowrap' + (canAfford ? "" : ";opacity:.6") + '">' + esc(costParts.join(" + ")) + " 구매</button>";
          }
        } else {
          actionHtml = '<span style="font-size:12.5px;color:#64748b;white-space:nowrap">🔒 미해금</span>';
        }

        var progHtml = "";
        if (!t.unlocked && t.progressMax > 0) {
          var progPct = Math.min(100, Math.round((t.progressCur / t.progressMax) * 100));
          progHtml =
            '<div style="margin-top:5px;display:flex;align-items:center;gap:8px">' +
            '  <div style="flex:1;height:5px;background:rgba(15,23,42,.8);border-radius:999px;overflow:hidden"><div style="width:' + progPct + '%;height:100%;background:#38bdf8"></div></div>' +
            '  <span style="font-size:11px;color:#4E5968;white-space:nowrap">' + t.progressCur.toLocaleString() + " / " + t.progressMax.toLocaleString() + "</span>" +
            "</div>";
        }

        html +=
          '<div class="ksp-card ' + (t.equipped ? "done" : (!t.unlocked ? "locked" : "")) + '" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
          '  <div style="min-width:0;flex:1">' +
          '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
          renderRarityBadge(t.rarity) +
          (t.gameLabel ? '<span class="ksp-pill-tag" style="font-size:11px;color:#4E5968;background:rgba(148,163,184,.12);border-color:rgba(148,163,184,.3)">' + esc(t.gameLabel) + "</span>" : "") +
          (t.subCategory === "shop_ticket" ? '<span class="ksp-pill-tag" style="font-size:11px;color:#34d399;background:rgba(52,211,153,.14);border-color:rgba(52,211,153,.4)">황금티켓</span>' : "") +
          (t.subCategory === "shop_gated" ? '<span class="ksp-pill-tag" style="font-size:11px;color:#f59e0b;background:rgba(245,158,11,.14);border-color:rgba(245,158,11,.4)">리텐션 한정</span>' : "") +
          '      <strong style="font-size:14.5px">' + esc(t.emoji) + " " + esc(t.name) + "</strong>" +
          "    </div>" +
          '    <div style="font-size:12.5px;color:#4E5968;margin-top:3px">효과: <strong style="color:#B45309">' + esc(t.bonusText) + "</strong></div>" +
          '    <div style="font-size:12px;color:#4E5968;margin-top:2px">조건: ' + esc(t.conditionText) + "</div>" +
          progHtml +
          "  </div>" +
          actionHtml +
          "</div>";
      });

      if (visibleLimit < totalMatched) {
        html +=
          '<div style="text-align:center;margin:10px 0">' +
          '  <button type="button" class="ksp-btn" id="kspTitleLoadMoreBtn">더 보기 (' + sliced.length + " / " + totalMatched + ")</button>" +
          "</div>";
      }
    }

    body.innerHTML = html;

    Array.prototype.forEach.call(body.querySelectorAll("[data-tfilter]"), function (btn) {
      btn.addEventListener("click", function () {
        titleFilter = btn.getAttribute("data-tfilter");
        titlePage = 1;
        if (titleFilter !== "game" && titleFilter !== "all") titleGameFilter = "all";
        renderModalContent();
      });
    });
    var searchEl = document.getElementById("kspTitleSearch");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        titleSearch = searchEl.value || "";
        titlePage = 1;
        var pos = searchEl.selectionStart;
        renderModalContent();
        var nextEl = document.getElementById("kspTitleSearch");
        if (nextEl) { nextEl.focus(); try { nextEl.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }
    var rSel = document.getElementById("kspTitleRaritySel");
    if (rSel) {
      rSel.addEventListener("change", function () {
        titleRarityFilter = rSel.value || "all";
        titlePage = 1;
        renderModalContent();
      });
    }
    var gSel = document.getElementById("kspTitleGameSel");
    if (gSel) {
      gSel.addEventListener("change", function () {
        titleGameFilter = gSel.value || "all";
        titlePage = 1;
        renderModalContent();
      });
    }
    var moreBtn = document.getElementById("kspTitleLoadMoreBtn");
    if (moreBtn) {
      moreBtn.addEventListener("click", function () {
        titlePage += 1;
        renderModalContent();
      });
    }
    Array.prototype.forEach.call(body.querySelectorAll("[data-equip-title]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = equipTitle(btn.getAttribute("data-equip-title"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-buy-title]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = buyTitle(btn.getAttribute("data-buy-title"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
  }

  function renderInventoryTab(body, p) {
    var bonuses = p.activeBonuses;
    var eqCount = (p.equippedItems || []).length;
    var synergyPct = bonuses.synergyPct || 0;
    var synergyMsg = eqCount >= 10
      ? "🔥 <strong>10슬롯 풀세팅 시너지 활성!</strong> (SC/XP +15% 추가 보너스)"
      : eqCount >= 5
        ? "✨ <strong>5슬롯 시너지 활성 중</strong> (+5% SC/XP) · 10슬롯 풀세팅까지 " + (10 - eqCount) + "칸 남음!"
        : "💡 5슬롯 장착 시 +5%, 10슬롯 풀세팅 시 +15% 추가 시너지가 발동합니다.";

    var html =
      '<div class="ksp-card">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '    <div style="font-size:15px;font-weight:800">🎒 내 스낵 가방 & 10슬롯 로드아웃 <span style="color:#B45309">(' + eqCount + '/10)</span></div>' +
      '    <div style="font-size:13px;color:#B45309;font-weight:800">✨ 스낵 가루: ' + p.fragments + ' · 총 버프: SC +' + bonuses.scPct + '% / XP +' + bonuses.xpPct + '%</div>' +
      "  </div>" +
      '  <div style="font-size:12.5px;color:#4E5968;margin-top:6px">' +
      (p.xpBoostCharges > 0 ? "🚀 XP 2배 부스터 <strong>" + p.xpBoostCharges + "회</strong> 활성 · " : "") +
      (p.coinBoostCharges > 0 ? "🎫 코인 1.5배 티켓 <strong>" + p.coinBoostCharges + "회</strong> 활성 · " : "") +
      synergyMsg +
      "  </div>" +
      '  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' +
      '    <button type="button" class="ksp-btn gold" id="kspAutoEquipBtn">⚡ 추천 자동 장착</button>' +
      '    <button type="button" class="ksp-btn sec" id="kspUnequipAllBtn"' + (eqCount === 0 ? " disabled" : "") + ">🧹 모두 해제</button>" +
      "  </div>" +
      "</div>";

    html += '<div class="ksp-slot-grid">';
    for (var s = 0; s < 10; s++) {
      var eqId = p.equippedItems[s];
      var eqItem = eqId ? findItem(eqId) : null;
      if (eqItem) {
        var eqLv = p.itemLevels[eqId] || 0;
        var eff = getItemEffectiveBonus(eqItem, eqLv);
        html +=
          '<div class="ksp-slot filled" data-slot-unequip="' + esc(eqId) + '" title="클릭하여 장착 해제">' +
          '  <span class="ksp-slot-x">✕</span>' +
          '  <div style="font-size:11px;font-weight:800;color:#B45309">슬롯 ' + (s + 1) + "</div>" +
          '  <div class="ksp-slot-name">' + esc(eqItem.emoji) + " " + esc(eqItem.name) + (eqLv > 0 ? " +" + eqLv : "") + "</div>" +
          '  <div style="font-size:11px;color:#4E5968">SC+' + eff.scPct + "% XP+" + eff.xpPct + "%</div>" +
          "</div>";
      } else {
        html +=
          '<div class="ksp-slot">' +
          '  <div style="font-size:11px;font-weight:700;color:#64748b">슬롯 ' + (s + 1) + "</div>" +
          '  <div style="font-size:12px;color:#475569;font-weight:700">비어 있음</div>' +
          '  <div style="font-size:11px;color:#64748b">하단에서 장착</div>' +
          "</div>";
      }
    }
    html += "</div>";

    var ownedItems = SHOP_ITEMS.filter(function (it) {
      return p.inventory[it.id] > 0;
    });
    var equippedOwned = ownedItems.filter(function (it) { return p.equippedItems.indexOf(it.id) >= 0; });
    var equippableOwned = ownedItems.filter(function (it) { return !!it.equippable; });
    var consumableOwned = ownedItems.filter(function (it) { return !!it.consumable; });

    if (ownedItems.length > 0) {
      var invTabs = [
        { key: "all", label: "전체 (" + ownedItems.length + ")" },
        { key: "equipped", label: "장착 중 (" + equippedOwned.length + ")" },
        { key: "equippable", label: "장착 가능 (" + equippableOwned.length + ")" },
        { key: "consumable", label: "소비·박스 (" + consumableOwned.length + ")" }
      ];
      html += '<div class="ksp-filter-row">';
      invTabs.forEach(function (t) {
        html += '<button type="button" class="ksp-fbtn ' + (inventoryFilter === t.key ? "active" : "") + '" data-ifilter="' + t.key + '">' + t.label + "</button>";
      });
      html += "</div>";
    }

    var filteredItems = ownedItems.filter(function (it) {
      if (inventoryFilter === "equipped") return p.equippedItems.indexOf(it.id) >= 0;
      if (inventoryFilter === "equippable") return !!it.equippable;
      if (inventoryFilter === "consumable") return !!it.consumable;
      return true;
    });

    if (ownedItems.length === 0) {
      html +=
        '<div class="ksp-card" style="text-align:center;padding:22px 14px">' +
        '  <div style="font-size:15px;font-weight:800;margin-bottom:6px">가방이 비어 있어요 🎒</div>' +
        '  <div style="font-size:13px;color:#4E5968;margin-bottom:10px">스낵 상점에서 럭키박스, 부적, 테두리, 게임 특전을 구매해보세요!</div>' +
        '  <button type="button" class="ksp-btn gold" id="kspGoShopBtn">🛒 스낵 상점 가기</button>' +
        "</div>";
    } else if (filteredItems.length === 0) {
      html +=
        '<div class="ksp-card" style="text-align:center;padding:18px 14px;color:#4E5968">해당 분류에 보유 중인 아이템이 없습니다.</div>';
    } else {
      filteredItems.forEach(function (item) {
        var qty = p.inventory[item.id] || 0;
        var lv = p.itemLevels[item.id] || 0;
        var isEquipped = p.equippedItems.indexOf(item.id) >= 0;
        var eff = item.effect ? getItemEffectiveBonus(item, lv) : null;
        var upgCost = item.maxLevel && lv < item.maxLevel ? getUpgradeCost(item.id, lv) : null;

        html +=
          '<div class="ksp-card ' + (isEquipped ? "done" : "") + '">' +
          '  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">' +
          '    <div style="min-width:0;flex:1">' +
          '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
          renderRarityBadge(item.rarity || "common") +
          '        <strong style="font-size:15px">' + esc(item.emoji) + " " + esc(item.name) + (lv > 0 ? " <span style='color:#B45309'>+" + lv + "</span>" : "") + "</strong>" +
          (item.consumable ? ' <span style="font-size:13px;color:#047857;font-weight:800">x' + qty + "</span>" : "") +
          "      </div>" +
          '      <div style="font-size:13px;color:#4E5968;margin-top:3px">' + esc(item.desc) + "</div>" +
          (eff ? '<div style="font-size:13px;color:#B45309;margin-top:2px;font-weight:700">현재 장착 효과: SC +' + eff.scPct + "% · XP +" + eff.xpPct + "%</div>" : "") +
          (upgCost ? '<div style="font-size:12.5px;color:#c084fc;margin-top:2px">강화 비용 (+' + (lv + 1) + "): " + upgCost.coins + " SC + " + upgCost.fragments + " ✨가루</div>" : "") +
          "    </div>" +
          '    <div style="display:flex;gap:6px;flex-wrap:wrap">';

        if (item.equippable) {
          html += '<button type="button" class="ksp-btn ' + (isEquipped ? "sec" : "gold") + '" data-equip-item="' + esc(item.id) + '">' + (isEquipped ? "해제" : "장착") + "</button>";
        }
        if (item.maxLevel) {
          if (lv < item.maxLevel) {
            html += '<button type="button" class="ksp-btn purple" data-upgrade-item="' + esc(item.id) + '">⚒️ 강화</button>';
          } else {
            html += '<span style="font-size:13px;color:#B45309;font-weight:800;align-self:center">MAX</span>';
          }
        }
        if (item.consumable) {
          html += '<button type="button" class="ksp-btn gold" data-use-item="' + esc(item.id) + '">' + (item.id === "snack_box" ? "🎁 열기" : "⚡ 사용") + "</button>";
          html += '<button type="button" class="ksp-btn sec" data-salvage-item="' + esc(item.id) + '">✨ 분해</button>';
        }
        html += "</div></div></div>";
      });
    }

    body.innerHTML = html;

    var autoBtn = document.getElementById("kspAutoEquipBtn");
    if (autoBtn) {
      autoBtn.addEventListener("click", function () {
        var res = autoEquipBestItems();
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    }
    var unequipAllBtn = document.getElementById("kspUnequipAllBtn");
    if (unequipAllBtn) {
      unequipAllBtn.addEventListener("click", function () {
        var res = unequipAllItems();
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    }
    Array.prototype.forEach.call(body.querySelectorAll("[data-slot-unequip]"), function (slotEl) {
      slotEl.addEventListener("click", function () {
        var res = toggleEquipItem(slotEl.getAttribute("data-slot-unequip"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-ifilter]"), function (btn) {
      btn.addEventListener("click", function () {
        inventoryFilter = btn.getAttribute("data-ifilter");
        renderModalContent();
      });
    });

    var goShop = document.getElementById("kspGoShopBtn");
    if (goShop) {
      goShop.addEventListener("click", function () {
        activeTab = "shop";
        renderModalContent();
      });
    }
    Array.prototype.forEach.call(body.querySelectorAll("[data-equip-item]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = toggleEquipItem(btn.getAttribute("data-equip-item"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-upgrade-item]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = upgradeItem(btn.getAttribute("data-upgrade-item"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-use-item]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = useInventoryItem(btn.getAttribute("data-use-item"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-salvage-item]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = salvageItem(btn.getAttribute("data-salvage-item"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
  }

  function normalizeRarityKey(r) {
    if (r === "common") return "normal";
    if (r === "legend") return "legendary";
    return r || "normal";
  }

  function renderShopTab(body, p) {
    var html =
      '<div style="font-size:14px;color:#4E5968;margin-bottom:10px">보유 코인: <strong style="color:#B45309">' + p.coins.toLocaleString() + ' SC</strong> · ✨ 가루: <strong style="color:#c084fc">' + p.fragments + '</strong> · 🃏 SNS 카드: <strong style="color:#10b981">' + p.snsCards + '장</strong> · 총 ' + SHOP_ITEMS.length + '종 아이템</div>';

    // SNS 공유 카드 가챠 배너 (최소 유니크 이상 확정)
    html +=
      '<div class="ksp-card" style="background:linear-gradient(135deg,rgba(16,185,129,.14),rgba(245,158,11,.10),rgba(251,113,133,.12));border-color:rgba(16,185,129,.45);margin-bottom:12px">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '    <div>' +
      '      <div style="font-size:15px;font-weight:800;color:#34d399">🃏 SNS 공유 카드 특별 뽑기 <span style="font-size:12px;color:#fbbf24">(최소 유니크↑ 확정!)</span></div>' +
      '      <div style="font-size:12.5px;color:#4E5968;margin-top:3px">보유 카드: <strong style="color:#34d399">' + p.snsCards + '장</strong> · 오늘 SNS 공유: ' + p.snsShareDailyCount + '/' + p.snsShareDailyMax + '회 · 확률: 유니크 65% · 레전더리 27% · 하이퍼 8%</div>' +
      '    </div>' +
      '    <div style="display:flex;gap:7px;flex-wrap:wrap">' +
      '      <button type="button" class="ksp-btn gold" id="kspDrawSnsBtn" ' + (p.snsCards < 1 ? "disabled" : "") + '>🃏 카드 뽑기 (1장)</button>' +
      '      <button type="button" class="ksp-btn purple" id="kspShareForCardBtn">📣 SNS 공유 & 카드 받기</button>' +
      '    </div>' +
      '  </div>';

    if (lastSnsDrawResult && lastSnsDrawResult.item) {
      var dr = lastSnsDrawResult;
      var dItem = dr.item;
      var dMeta = RARITY_META[dr.rarity] || RARITY_META.unique;
      html +=
        '  <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(11,14,20,.72);border:1px solid ' + dMeta.border + ';display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
        '    <div>' +
        '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
        renderRarityBadge(dr.rarity) +
        '        <strong style="font-size:14.5px;color:#fff">' + esc(dItem.emoji) + ' ' + esc(dItem.name) + '</strong>' +
        '        <span style="font-size:12px;color:#4E5968">(' + esc(dItem.gameTitle) + ')</span>' +
        '      </div>' +
        '      <div style="font-size:12.5px;color:#4E5968;margin-top:3px">' +
        (dr.isDuplicate
          ? '중복 아이템 자동 환급: <strong style="color:#B45309">+' + dr.refundCoins + ' SC</strong> · <strong style="color:#c084fc">+' + dr.refundFragments + ' ✨가루</strong>'
          : esc(dItem.desc)) +
        '      </div>' +
        '    </div>' +
        '    <span style="font-size:12px;font-weight:800;color:' + dMeta.color + '">방금 뽑은 카드 ✨</span>' +
        '  </div>';
    }
    html += '</div>';

    // 게임 선택 + 검색바
    var gameOptions = ['<option value="all"' + (shopGameFilter === "all" ? " selected" : "") + '>🎮 전체 게임 (' + SHOP_ITEMS.length + '종)</option>'];
    gameOptions.push('<option value="portal"' + (shopGameFilter === "portal" ? " selected" : "") + '>🏠 포털 공통</option>');
    Object.keys(GAME_CATALOG).forEach(function (gid) {
      var g = GAME_CATALOG[gid];
      gameOptions.push('<option value="' + esc(gid) + '"' + (shopGameFilter === gid ? " selected" : "") + '>' + esc(g.emoji + " " + g.title) + '</option>');
    });

    html +=
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
      '  <select id="kspShopGameSelect" class="ksp-input" style="flex:1;min-width:190px;font-family:inherit">' + gameOptions.join("") + '</select>' +
      '  <input type="text" id="kspShopSearchInput" class="ksp-input" style="flex:1;min-width:160px;font-family:inherit" placeholder="아이템·게임 이름 검색..." value="' + esc(shopSearch) + '" />' +
      '</div>';

    // 레어리티 필터
    html += '<div class="ksp-filter-row" style="margin-bottom:8px">';
    html += '<button type="button" class="ksp-fbtn ' + (shopRarityFilter === "all" ? "active" : "") + '" data-rfilter="all">전체 등급</button>';
    RARITY_ORDER.forEach(function (rk) {
      var rm = RARITY_META[rk];
      var isAct = shopRarityFilter === rk;
      html += '<button type="button" class="ksp-fbtn ' + (isAct ? "active" : "") + '" data-rfilter="' + rk + '" style="' + (isAct ? "border-color:" + rm.color + ";color:" + rm.color + ";background:" + rm.bg : "") + '">' + esc(rm.label) + '</button>';
    });
    html += '</div>';

    // 카테고리 필터
    html +=
      '<div class="ksp-filter-row">' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "all" ? "active" : "") + '" data-sfilter="all">전체</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "equip" ? "active" : "") + '" data-sfilter="equip">장착·유물</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "consumable" ? "active" : "") + '" data-sfilter="consumable">박스·소모품</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "game" ? "active" : "") + '" data-sfilter="game">게임 특전</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "unowned" ? "active" : "") + '" data-sfilter="unowned">미보유만</button>' +
      "</div>";

    var q = String(shopSearch || "").trim().toLowerCase();
    var items = SHOP_ITEMS.filter(function (it) {
      if (shopGameFilter !== "all" && it.gameId !== shopGameFilter) return false;
      if (shopRarityFilter !== "all" && normalizeRarityKey(it.rarity) !== shopRarityFilter) return false;
      if (shopFilter === "unowned") {
        if (!it.consumable && p.inventory[it.id]) return false;
      } else if (shopFilter === "equip") {
        if (!it.equippable) return false;
      } else if (shopFilter !== "all" && it.category !== shopFilter) {
        return false;
      }
      if (q) {
        var hay = (it.name + " " + it.desc + " " + it.gameTitle).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var totalItems = items.length;
    var totalPages = Math.max(1, Math.ceil(totalItems / SHOP_PAGE_SIZE));
    if (shopPage > totalPages) shopPage = totalPages;
    if (shopPage < 1) shopPage = 1;
    var startIdx = (shopPage - 1) * SHOP_PAGE_SIZE;
    var pageItems = items.slice(startIdx, startIdx + SHOP_PAGE_SIZE);

    html += '<div style="font-size:12.5px;color:#4E5968;margin-bottom:8px">검색 결과: <strong style="color:#191F28">' + totalItems + '개</strong> (' + shopPage + ' / ' + totalPages + ' 페이지)</div>';

    if (pageItems.length === 0) {
      html += '<div class="ksp-card" style="text-align:center;color:#4E5968;padding:24px">조건에 맞는 아이템이 없습니다. 필터를 초기화해보세요!</div>';
    } else {
      pageItems.forEach(function (item) {
        var owned = "";
        if (item.id === "xp_booster") owned = p.xpBoostCharges > 0 ? p.xpBoostCharges + "회 남음" : "";
        else if (item.id === "coin_booster") owned = p.coinBoostCharges > 0 ? p.coinBoostCharges + "회 남음" : "";
        else if (p.inventory[item.id]) owned = item.consumable ? p.inventory[item.id] + "개 보유" : "보유 중 ✓";

        var disabled = !item.consumable && p.inventory[item.id];
        var rMeta = RARITY_META[item.rarity] || RARITY_META.normal;
        html +=
          '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-left:3px solid ' + rMeta.color + '">' +
          '  <div style="min-width:0">' +
          '    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:13px;color:#B45309;font-weight:700">' +
          renderRarityBadge(item.rarity || "normal") +
          "      <span>" + esc(item.gameTitle) + "</span>" +
          (owned ? " · <span style='color:#047857'>" + esc(owned) + "</span>" : "") +
          "    </div>" +
          '    <div style="font-size:15px;font-weight:800;margin:3px 0">' + esc(item.emoji) + " " + esc(item.name) + "</div>" +
          '    <div style="font-size:13px;color:#4E5968">' + esc(item.desc) + "</div>" +
          "  </div>" +
          '  <button type="button" class="ksp-btn ' + (disabled ? "sec" : "gold") + '" data-ksp-buy="' + esc(item.id) + '" ' + (disabled ? "disabled" : "") + ">" + (disabled ? "보유 중" : item.price.toLocaleString() + " SC") + "</button>" +
          "</div>";
      });
    }

    if (totalPages > 1) {
      html +=
        '<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:12px">' +
        '  <button type="button" class="ksp-btn sec" id="kspShopPrevBtn" ' + (shopPage <= 1 ? "disabled" : "") + '>◀ 이전</button>' +
        '  <span style="font-size:13px;color:#4E5968;font-weight:700">' + shopPage + ' / ' + totalPages + '</span>' +
        '  <button type="button" class="ksp-btn sec" id="kspShopNextBtn" ' + (shopPage >= totalPages ? "disabled" : "") + '>다음 ▶</button>' +
        '</div>';
    }

    body.innerHTML = html;

    var drawBtn = document.getElementById("kspDrawSnsBtn");
    if (drawBtn) {
      drawBtn.addEventListener("click", function () {
        var res = drawSnsCard();
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    }
    var shareBtn = document.getElementById("kspShareForCardBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        triggerSnsShare(shopGameFilter !== "all" ? shopGameFilter : "portal");
        renderModalContent();
      });
    }
    var gameSel = document.getElementById("kspShopGameSelect");
    if (gameSel) {
      gameSel.addEventListener("change", function () {
        shopGameFilter = gameSel.value;
        shopPage = 1;
        renderModalContent();
      });
    }
    var searchInp = document.getElementById("kspShopSearchInput");
    if (searchInp) {
      searchInp.addEventListener("input", function () {
        shopSearch = searchInp.value;
        shopPage = 1;
        renderModalContent();
        var nextInp = document.getElementById("kspShopSearchInput");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
        }
      });
    }
    Array.prototype.forEach.call(body.querySelectorAll("[data-rfilter]"), function (btn) {
      btn.addEventListener("click", function () {
        shopRarityFilter = btn.getAttribute("data-rfilter");
        shopPage = 1;
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-sfilter]"), function (btn) {
      btn.addEventListener("click", function () {
        shopFilter = btn.getAttribute("data-sfilter");
        shopPage = 1;
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-ksp-buy]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = buyItem(btn.getAttribute("data-ksp-buy"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
    var prevBtn = document.getElementById("kspShopPrevBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        shopPage = Math.max(1, shopPage - 1);
        renderModalContent();
        body.scrollTop = 0;
      });
    }
    var nextBtn = document.getElementById("kspShopNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        shopPage = Math.min(totalPages, shopPage + 1);
        renderModalContent();
        body.scrollTop = 0;
      });
    }
  }

  function mountWarmupMiniGame(slot, mode) {
    if (!slot) return;
    if (mode === "reaction") {
      var phase = "idle";
      var timer = null;
      var startAt = 0;
      slot.innerHTML = '<div class="ksp-mini-box"><div style="font-size:14px;font-weight:700">⚡ 초록색이 되면 즉시 클릭하세요! (목표: 280ms 이하)</div><div id="kspMiniPad" class="ksp-mini-pad">여기를 눌러 시작</div></div>';
      var pad = document.getElementById("kspMiniPad");
      pad.addEventListener("click", function () {
        if (phase === "idle" || phase === "done") {
          phase = "waiting";
          pad.className = "ksp-mini-pad wait";
          pad.textContent = "초록색을 기다리세요...";
          clearTimeout(timer);
          timer = setTimeout(function () {
            phase = "ready";
            startAt = performance.now();
            pad.className = "ksp-mini-pad ready";
            pad.textContent = "지금 클릭!!";
          }, 900 + Math.random() * 1800);
        } else if (phase === "waiting") {
          clearTimeout(timer);
          phase = "idle";
          pad.className = "ksp-mini-pad";
          pad.textContent = "너무 빨랐어요! 다시 눌러 시작";
        } else if (phase === "ready") {
          var ms = Math.round(performance.now() - startAt);
          phase = "done";
          pad.className = "ksp-mini-pad";
          if (ms <= 280) {
            pad.textContent = "🎉 " + ms + "ms 성공! 미션 클리어!";
            completeMissionStage(1);
            setTimeout(renderModalContent, 700);
          } else {
            pad.textContent = ms + "ms (280ms 이하 도전! 다시 클릭)";
          }
        }
      });
    } else {
      var running = false;
      var t0 = 0;
      var raf = null;
      slot.innerHTML = '<div class="ksp-mini-box"><div style="font-size:14px;font-weight:700">⏱️ 7.77초 맞추기! (오차 ±0.25초 이내 성공)</div><div id="kspSwDisplay" style="font-size:24px;font-weight:900;margin:6px 0;color:#B45309">0.00초</div><button type="button" id="kspSwBtn" class="ksp-btn gold">시작하기</button></div>';
      var disp = document.getElementById("kspSwDisplay");
      var btn = document.getElementById("kspSwBtn");
      btn.addEventListener("click", function () {
        if (!running) {
          running = true;
          t0 = performance.now();
          btn.textContent = "7.77초에 멈추기!";
          function tick() {
            if (!running) return;
            var sec = (performance.now() - t0) / 1000;
            disp.textContent = sec > 3.5 ? "?.??초 (감으로 맞추기!)" : sec.toFixed(2) + "초";
            raf = requestAnimationFrame(tick);
          }
          tick();
        } else {
          running = false;
          cancelAnimationFrame(raf);
          var sec = (performance.now() - t0) / 1000;
          var diff = Math.abs(sec - 7.77);
          disp.textContent = sec.toFixed(2) + "초 (오차 " + diff.toFixed(2) + "초)";
          if (diff <= 0.25) {
            btn.textContent = "🎉 성공! 미션 클리어!";
            completeMissionStage(1);
            setTimeout(renderModalContent, 700);
          } else {
            btn.textContent = "아깝다! 다시 도전";
          }
        }
      });
    }
  }

  var rankingScope = "daily";
  var rankingGameId = "korea-life-sim";
  var rankingTierFilter = "all";

  function formatTimeAgo(ts) {
    if (!ts) return "";
    var diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return "방금 전";
    if (diff < 3600) return Math.floor(diff / 60) + "분 전";
    if (diff < 86400) return Math.floor(diff / 3600) + "시간 전";
    return Math.floor(diff / 86400) + "일 전";
  }

  function rankMedal(rank) {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return "#" + rank;
  }

  var rankingTabFetching = false;
  var rankingViewMode = "list";
  var rankingListLimit = 100;
  var rankingSearchQuery = "";
  var rankingExpandedTiers = {};

  function renderRankingTab(body, p) {
    if (!rankingTabFetching && (!liveBoardCache || Date.now() - liveBoardFetchedAt > 8000)) {
      rankingTabFetching = true;
      fetchLiveBoard(true).then(function () {
        rankingTabFetching = false;
        if (activeTab === "ranking" && modalEl && modalEl.classList.contains("open")) {
          renderRankingTab(body, getProfile());
        }
      });
    }

    var board = getLeaderboard(rankingScope, rankingScope === "game" ? rankingGameId : "portal");
    var fullList = board.list.slice(0, 1000);
    var pct = board.totalCount > 1 ? Math.max(1, Math.round((board.myRank / board.totalCount) * 100)) : 100;
    var scopeTitle = rankingScope === "alltime" ? "전체 누적 랭킹" : (rankingScope === "game" ? "게임별 랭킹" : "오늘의 통합 랭킹");

    var html =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
      '  <button type="button" class="ksp-btn ' + (rankingScope === "daily" ? "" : "sec") + '" data-rank-scope="daily">📅 오늘</button>' +
      '  <button type="button" class="ksp-btn ' + (rankingScope === "alltime" ? "" : "sec") + '" data-rank-scope="alltime">👑 누적</button>' +
      '  <button type="button" class="ksp-btn ' + (rankingScope === "game" ? "" : "sec") + '" data-rank-scope="game">🎮 종목별</button>' +
      '  <button type="button" class="ksp-btn ' + (rankingScope === "history" ? "" : "sec") + '" data-rank-scope="history">📆 날짜별 기록</button>' +
      '  <button type="button" class="ksp-btn sec" id="kspRefreshRankBtn" style="margin-left:auto">🔄 갱신</button>' +
      "</div>";

    if (rankingScope === "history") {
      var dates = (liveBoardCache && Array.isArray(liveBoardCache.snapshotDates)) ? liveBoardCache.snapshotDates : [];
      if (!rankingHistoryDate && dates.length > 0) rankingHistoryDate = dates[0];
      var snap = rankingHistoryDate ? snapshotCache[rankingHistoryDate] : null;
      if (rankingHistoryDate && !snap) {
        fetchSnapshotBoard(rankingHistoryDate).then(function () {
          if (activeTab === "ranking" && rankingScope === "history" && modalEl && modalEl.classList.contains("open")) {
            renderRankingTab(body, getProfile());
          }
        });
      }
      html += '<div class="ksp-card" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px">';
      html += '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">';
      html += '    <span style="font-size:14px;font-weight:700;color:#4E5968">📆 자정(00:00 KST) 마감 스냅샷</span>';
      if (dates.length > 0) {
        html += '    <select id="kspRankDateSelect" class="ksp-input" style="max-width:180px;padding:6px 10px">';
        dates.forEach(function (d) {
          html += '<option value="' + esc(d) + '"' + (d === rankingHistoryDate ? " selected" : "") + '>' + esc(d) + " 마감</option>";
        });
        html += "    </select>";
      }
      html += "  </div>";
      html += '  <div style="font-size:13px;color:#4E5968">매일 한국시간 00:00:00 정각에 전일 통합 랭킹이 자동 스냅샷으로 보존됩니다.</div>';
      html += "</div>";

      html += '<div class="ksp-card" style="padding:6px 10px">';
      if (dates.length === 0) {
        html += '<div style="text-align:center;padding:18px;font-size:14px;color:#4E5968">아직 자정(00:00) 마감 스냅샷이 없습니다. 오늘 자정이 지나면 첫 기록이 저장됩니다!</div>';
      } else if (!snap) {
        html += '<div style="text-align:center;padding:18px;font-size:14px;color:#4E5968">⏳ ' + esc(rankingHistoryDate) + ' 스냅샷 불러오는 중…</div>';
      } else if (!Array.isArray(snap.rankers) || snap.rankers.length === 0) {
        html += '<div style="text-align:center;padding:18px;font-size:14px;color:#4E5968">해당 날짜에 등록된 기록이 없습니다.</div>';
      } else {
        html += '<div style="font-size:13px;color:#38bdf8;padding:4px 6px 8px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:4px">📸 ' + esc(snap.dateKst) + ' 최종 순위 (총 ' + (snap.totalCount || snap.rankers.length) + '명 참여)</div>';
        snap.rankers.slice(0, 100).forEach(function (r, idx) {
          var isMeSnap = (r.playerId && r.playerId === loadState().playerId);
          html +=
            '<div class="ksp-rank-row ' + (isMeSnap ? "me" : "") + '">' +
            '  <div class="ksp-rank-left"><strong>' + rankMedal(idx + 1) + '</strong><span>' + esc(r.emoji || "🐣") + '</span><span class="ksp-rank-name">' + esc(r.nickname || "익명 스낵러") + (isMeSnap ? " (나)" : "") + '</span></div>' +
            '  <div class="ksp-rank-mid">' + renderTierBadge(r.score) + '<span class="ksp-rank-chip">Lv.' + (r.level || 1) + ' · ' + esc(r.title || "뽀시래기") + '</span></div>' +
            '  <div class="ksp-rank-right"><strong style="color:#B45309">' + (Number(r.score) || 0).toLocaleString() + "점</strong></div>" +
            "</div>";
        });
      }
      html += "</div>";
      body.innerHTML = html;

      body.querySelectorAll("[data-rank-scope]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          rankingScope = btn.getAttribute("data-rank-scope") || "daily";
          renderRankingTab(body, getProfile());
        });
      });
      var dateSel = document.getElementById("kspRankDateSelect");
      if (dateSel) {
        dateSel.addEventListener("change", function () {
          rankingHistoryDate = dateSel.value;
          renderRankingTab(body, getProfile());
        });
      }
      var rBtn = document.getElementById("kspRefreshRankBtn");
      if (rBtn) {
        rBtn.addEventListener("click", function () {
          snapshotCache = {};
          fetchLiveBoard(true).then(function () {
            renderRankingTab(body, getProfile());
          });
        });
      }
      return;
    }

    if (rankingScope === "game") {
      var curAutoId = resolveGameId();
      if ((!rankingGameId || !GAME_CATALOG[rankingGameId]) && curAutoId !== "portal" && GAME_CATALOG[curAutoId]) {
        rankingGameId = curAutoId;
      }
      var gameKeys = Object.keys(GAME_CATALOG);
      var selG = GAME_CATALOG[rankingGameId] || GAME_CATALOG[gameKeys[0]];
      var usedRp = (p.dailyGameRp && p.dailyGameRp[rankingGameId]) || 0;
      html += '<div class="ksp-card" style="padding:8px 10px;display:flex;flex-direction:column;gap:6px">';
      html += '  <div style="display:flex;align-items:center;gap:8px;justify-content:space-between">';
      html += '    <span style="font-size:14px;font-weight:700;color:#4E5968;white-space:nowrap">종목 선택</span>';
      html += '    <select id="kspRankGameSelect" class="ksp-input" style="max-width:260px;padding:6px 10px">';
      gameKeys.forEach(function (gId) {
        var g = GAME_CATALOG[gId];
        html += '<option value="' + esc(gId) + '"' + (gId === rankingGameId ? " selected" : "") + '>' + esc(g.emoji + " " + g.title + " (×" + g.difficulty + ")") + "</option>";
      });
      html += "    </select>";
      html += "  </div>";
      if (selG) {
        html += '  <div style="font-size:13px;color:#4E5968;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">';
        html += '    <span>⚖️ 난이도: <strong style="color:#B45309">' + esc(selG.diffLabel) + ' (×' + selG.difficulty + ')</strong></span>';
        html += '    <span>오늘 랭킹 반영: <strong style="color:#38bdf8">' + usedRp.toLocaleString() + ' / ' + selG.dailyRpCap.toLocaleString() + ' RP</strong></span>';
        html += "  </div>";
      }
      html += "</div>";
    } else {
      var activePageId = resolveGameId();
      var activeG = activePageId !== "portal" ? GAME_CATALOG[activePageId] : null;
      html += '<div class="ksp-card" style="padding:8px 10px;font-size:13px;color:#4E5968;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">';
      html += '  <span>⚖️ <strong style="color:#4E5968">공정 랭킹</strong>: 게임 난이도(×1.0~2.2) · 실제 플레이 시간 · 성과 점수 통합 반영 · <strong style="color:#38bdf8">챌린저(5,500,000점+)</strong> = 일 2시간 풀플레이 × 365일 기준 (아이언~다이아 5→1단계 차등 승급)</span>';
      if (activeG) {
        var curUsed = (p.dailyGameRp && p.dailyGameRp[activePageId]) || 0;
        html += '  <span>현재 종목: <strong style="color:#B45309">' + esc(activeG.emoji) + ' ' + curUsed + '/' + activeG.dailyRpCap + ' RP</strong></span>';
      }
      html += "</div>";
    }

    var myTierScore = typeof board.myTierScore === "number" ? board.myTierScore : Math.max(p.totalScore || 0, board.myScore || 0);
    var myTier = getSkillTier(myTierScore);
    var nextTierObj = null;
    for (var ti = 0; ti < LOL_TIERS.length; ti++) {
      if (LOL_TIERS[ti].id === myTier.id) {
        nextTierObj = LOL_TIERS[ti + 1] || null;
        break;
      }
    }
    var nextTierText = nextTierObj
      ? (" · 다음 티어 [" + nextTierObj.name + "]까지 +" + Math.max(0, nextTierObj.minScore - myTierScore).toLocaleString() + "점")
      : " · 최고 티어 달성!";
    var gapText = board.myRank === 1
      ? "🏆 현재 1위!"
      : ("다음 순위까지 +" + board.nextGap.toLocaleString() + "점");

    html +=
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '  <div>' +
      '    <div style="font-size:15px;font-weight:800">내 ' + scopeTitle + ': ' + renderTierBadge(myTierScore) + ' <span style="color:#B45309">' + board.myRank + '위</span> / ' + board.totalCount + '명 <span style="font-size:13px;color:#38bdf8">(상위 ' + pct + '%)</span></div>' +
      '    <div style="font-size:13px;color:#4E5968">' + (board.isLive ? "🟢 실시간 서버 집계" : "⏳ 실시간 데이터 연결 중") + ' · 내 점수 ' + board.myScore.toLocaleString() + '점 · ' + gapText + nextTierText + "</div>" +
      "  </div>" +
      '  <button type="button" class="ksp-btn" id="kspCopyChallengeBtn">⚔️ 도전장 보내기</button>' +
      "</div>";

    var tierBuckets = {};
    var groupBuckets = {};
    LOL_TIERS.forEach(function (t) { tierBuckets[t.id] = []; });
    TIER_FILTER_GROUPS.forEach(function (g) { groupBuckets[g.id] = []; });
    fullList.forEach(function (r) {
      var t = getSkillTier(typeof r.tierScore === "number" ? r.tierScore : r.score);
      if (tierBuckets[t.id]) tierBuckets[t.id].push(r);
      if (groupBuckets[t.group]) groupBuckets[t.group].push(r);
    });

    html += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">';
    html += '  <div style="display:flex;gap:6px;flex-wrap:wrap">';
    html += '    <button type="button" class="ksp-fbtn ' + (rankingViewMode === "list" ? "active" : "") + '" data-rview="list">📋 전체 순위 (최대 1,000명)</button>';
    html += '    <button type="button" class="ksp-fbtn ' + (rankingViewMode === "tier" ? "active" : "") + '" data-rview="tier">🏅 티어별 모아보기</button>';
    html += '  </div>';
    html += '  <div style="display:flex;gap:6px;align-items:center;flex:1;justify-content:flex-end;min-width:210px">';
    html += '    <input type="search" id="kspRankSearch" class="ksp-input" value="' + esc(rankingSearchQuery) + '" placeholder="닉네임·칭호 검색" style="flex:1;min-width:110px;max-width:170px;padding:5px 9px;font-size:12.5px;font-family:inherit" />';
    html += '    <button type="button" class="ksp-fbtn" id="kspJumpMeBtn" title="내 순위로 스크롤" style="white-space:nowrap;flex-shrink:0">📍 내 순위</button>';
    html += '  </div>';
    html += '</div>';

    html += '<div class="ksp-filter-row" style="margin-bottom:8px">';
    html += '<button type="button" class="ksp-fbtn ' + (rankingTierFilter === "all" ? "active" : "") + '" data-rtier="all">전체 티어 (' + fullList.length + ')</button>';
    for (var fi = TIER_FILTER_GROUPS.length - 1; fi >= 0; fi--) {
      var ft = TIER_FILTER_GROUPS[fi];
      var cnt = groupBuckets[ft.id].length;
      html += '<button type="button" class="ksp-fbtn ' + (rankingTierFilter === ft.id ? "active" : "") + '" data-rtier="' + esc(ft.id) + '" style="' + (rankingTierFilter === ft.id ? "" : "color:" + ft.color) + '">' + esc(ft.name) + ' (' + cnt + ')</button>';
    }
    html += '</div>';

    var firstScore = fullList[0] ? fullList[0].score : 0;
    var getNextTierObj = function (score) {
      var cur = getSkillTier(score);
      for (var k = 0; k < LOL_TIERS.length; k++) {
        if (LOL_TIERS[k].id === cur.id) return LOL_TIERS[k + 1] || null;
      }
      return null;
    };

    var renderRankRowHtml = function (r) {
      var timeStr = r.at ? formatTimeAgo(r.at) : "";
      var tScore = typeof r.tierScore === "number" ? r.tierScore : r.score;
      var nextT = getNextTierObj(tScore);
      var nextGapStr = nextT
        ? (nextT.name + " -" + Math.max(0, nextT.minScore - tScore).toLocaleString() + "점")
        : "최고 티어";
      var gapFirstStr = r.rank === 1
        ? "👑 1위"
        : (firstScore > r.score ? ("1위 -" + (firstScore - r.score).toLocaleString() + "점") : "동점");
      return (
        '<div class="ksp-rank-row ' + (r.isMe ? "me" : "") + '"' + (r.isMe ? ' id="kspMyRankRow"' : '') + '>' +
        '  <div class="ksp-rank-left"><strong>' + rankMedal(r.rank) + '</strong><span>' + esc(r.emoji) + '</span><span class="ksp-rank-name">' + esc(r.nickname) + (r.isMe ? ' <em style="font-style:normal;color:#B45309">(나)</em>' : "") + '</span></div>' +
        '  <div class="ksp-rank-mid">' +
            renderTierBadge(tScore) +
        '    <span class="ksp-rank-chip">Lv.' + r.level + ' · ' + esc(r.title) + '</span>' +
            (r.playedCount > 0 ? '<span class="ksp-rank-chip">🎮 ' + r.playedCount + '종</span>' : "") +
        '    <span style="font-size:11.5px;color:#64748b;white-space:nowrap">' + esc(nextGapStr) + (timeStr ? ' · ' + esc(timeStr) : "") + '</span>' +
        '  </div>' +
        '  <div class="ksp-rank-right">' +
        '    <strong style="color:#B45309">' + r.score.toLocaleString() + '점</strong>' +
        '    <span style="font-size:11px;color:#64748b">' + esc(gapFirstStr) + '</span>' +
        '  </div>' +
        '</div>'
      );
    };

    var q = rankingSearchQuery.trim().toLowerCase();
    var matchesQuery = function (r) {
      if (!q) return true;
      return (r.nickname || "").toLowerCase().indexOf(q) >= 0 || (r.title || "").toLowerCase().indexOf(q) >= 0;
    };

    if (fullList.length === 0) {
      html += '<div class="ksp-card" style="padding:6px 10px"><div style="text-align:center;padding:16px;font-size:14px;color:#4E5968">아직 등록된 기록이 없습니다. 첫 번째 랭커가 되어보세요!</div></div>';
    } else if (rankingTierFilter === "all" && rankingViewMode === "list") {
      var listRows = fullList.filter(matchesQuery);
      var showLimit = Math.min(1000, Math.max(100, rankingListLimit));
      var visibleRows = listRows.slice(0, showLimit);
      html += '<div class="ksp-card" style="padding:8px 10px">';
      html += '  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:wrap;gap:6px">';
      html += '    <span style="font-size:14px;font-weight:900;color:#f8fafc">📋 전체 통합 순위 (최대 1,000명)</span>';
      html += '    <span style="font-size:12.5px;color:#4E5968">표시 중: <strong style="color:#B45309">' + visibleRows.length + '</strong> / ' + listRows.length + '명</span>';
      html += '  </div>';
      if (visibleRows.length === 0) {
        html += '<div style="text-align:center;padding:16px;font-size:14px;color:#4E5968">검색 조건에 맞는 랭커가 없습니다.</div>';
      } else {
        visibleRows.forEach(function (r) {
          html += renderRankRowHtml(r);
        });
        if (listRows.length > visibleRows.length) {
          html += '<div style="display:flex;justify-content:center;gap:8px;padding:10px 4px;flex-wrap:wrap">';
          html += '  <button type="button" class="ksp-btn sec" id="kspLoadMoreRankBtn">+100명 더 보기 (' + visibleRows.length + '/' + listRows.length + ')</button>';
          html += '  <button type="button" class="ksp-btn" id="kspShowAll1000Btn">전체 ' + listRows.length + '명 한 번에 보기</button>';
          html += '</div>';
        }
      }
      html += '</div>';
    } else if (rankingTierFilter === "all") {
      var renderedAnyTier = false;
      for (var gi = LOL_TIERS.length - 1; gi >= 0; gi--) {
        var gt = LOL_TIERS[gi];
        var rows = (tierBuckets[gt.id] || []).filter(matchesQuery);
        if (!rows || rows.length === 0) continue;
        renderedAnyTier = true;
        var isTierExpanded = !!rankingExpandedTiers[gt.id];
        var tierSlice = isTierExpanded ? rows : rows.slice(0, 10);
        html += '<div class="ksp-card" style="padding:8px 10px;margin-bottom:8px;border-color:' + gt.border + '">';
        html += '  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,.08)">';
        html += '    <span style="display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:900;color:' + gt.color + '">' + renderTierBadge(gt.minScore) + ' <span>' + esc(gt.name) + ' 티어</span></span>';
        html += '    <span style="font-size:13px;color:#4E5968">' + gt.minScore.toLocaleString() + '점+ · ' + rows.length + '명</span>';
        html += '  </div>';
        tierSlice.forEach(function (r) {
          html += renderRankRowHtml(r);
        });
        if (rows.length > 10) {
          html += '<div style="text-align:center;padding:6px 4px"><button type="button" class="ksp-fbtn" data-expand-tier="' + esc(gt.id) + '">' + (isTierExpanded ? "접기 (상위 10명만)" : ("전체 " + rows.length + "명 펼치기")) + '</button></div>';
        }
        html += '</div>';
      }
      if (!renderedAnyTier) {
        html += '<div class="ksp-card" style="padding:16px;text-align:center;font-size:14px;color:#4E5968">표시할 티어 기록이 없습니다.</div>';
      }
    } else {
      var selTierObj = TIER_FILTER_GROUPS.filter(function (g) { return g.id === rankingTierFilter; })[0] || TIER_FILTER_GROUPS.filter(function (g) { return g.id === myTier.group; })[0] || myTier;
      var filteredRows = (groupBuckets[selTierObj.id] || []).filter(matchesQuery);
      var tierLimit = Math.min(1000, Math.max(100, rankingListLimit));
      var visibleFiltered = filteredRows.slice(0, tierLimit);
      var groupRangeLabel = selTierObj.hasDivisions ? (selTierObj.name + " 5~1단계") : (selTierObj.name + " 티어");
      html += '<div class="ksp-card" style="padding:8px 10px;border-color:' + selTierObj.border + '">';
      html += '  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,.08)">';
      html += '    <span style="font-size:14px;font-weight:900;color:' + selTierObj.color + '">' + esc(groupRangeLabel) + ' 랭킹</span>';
      html += '    <span style="font-size:13px;color:#4E5968">' + selTierObj.minScore.toLocaleString() + '점+ · ' + filteredRows.length + '명</span>';
      html += '  </div>';
      if (visibleFiltered.length === 0) {
        html += '<div style="text-align:center;padding:16px;font-size:14px;color:#4E5968">현재 이 티어에 속한 랭커가 없습니다.</div>';
      } else {
        visibleFiltered.forEach(function (r) {
          html += renderRankRowHtml(r);
        });
        if (filteredRows.length > visibleFiltered.length) {
          html += '<div style="display:flex;justify-content:center;gap:8px;padding:10px 4px;flex-wrap:wrap">';
          html += '  <button type="button" class="ksp-btn sec" id="kspLoadMoreRankBtn">+100명 더 보기 (' + visibleFiltered.length + '/' + filteredRows.length + ')</button>';
          html += '  <button type="button" class="ksp-btn" id="kspShowAll1000Btn">전체 ' + filteredRows.length + '명 보기</button>';
          html += '</div>';
        }
      }
      html += '</div>';
    }
    body.innerHTML = html;

    body.querySelectorAll("[data-rview]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rankingViewMode = btn.getAttribute("data-rview") || "list";
        rankingTierFilter = "all";
        renderRankingTab(body, getProfile());
      });
    });

    body.querySelectorAll("[data-expand-tier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tid = btn.getAttribute("data-expand-tier");
        if (tid) {
          rankingExpandedTiers[tid] = !rankingExpandedTiers[tid];
          renderRankingTab(body, getProfile());
        }
      });
    });

    var searchInput = document.getElementById("kspRankSearch");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        rankingSearchQuery = searchInput.value || "";
        var pos = searchInput.selectionStart;
        renderRankingTab(body, getProfile());
        var nextInput = document.getElementById("kspRankSearch");
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    var jumpMeBtn = document.getElementById("kspJumpMeBtn");
    if (jumpMeBtn) {
      jumpMeBtn.addEventListener("click", function () {
        var myEl = document.getElementById("kspMyRankRow");
        if (!myEl && board.myRank > rankingListLimit) {
          rankingListLimit = Math.min(1000, Math.max(100, board.myRank + 20));
          rankingTierFilter = "all";
          rankingSearchQuery = "";
          renderRankingTab(body, getProfile());
          myEl = document.getElementById("kspMyRankRow");
        }
        if (myEl && typeof myEl.scrollIntoView === "function") {
          myEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }

    var loadMoreBtn = document.getElementById("kspLoadMoreRankBtn");
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", function () {
        rankingListLimit = Math.min(1000, rankingListLimit + 100);
        renderRankingTab(body, getProfile());
      });
    }

    var showAllBtn = document.getElementById("kspShowAll1000Btn");
    if (showAllBtn) {
      showAllBtn.addEventListener("click", function () {
        rankingListLimit = 1000;
        renderRankingTab(body, getProfile());
      });
    }

    body.querySelectorAll("[data-rtier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rankingTierFilter = btn.getAttribute("data-rtier") || "all";
        renderRankingTab(body, getProfile());
      });
    });

    body.querySelectorAll("[data-rank-scope]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rankingScope = btn.getAttribute("data-rank-scope") || "daily";
        renderRankingTab(body, getProfile());
      });
    });

    var gameSelect = document.getElementById("kspRankGameSelect");
    if (gameSelect) {
      gameSelect.addEventListener("change", function () {
        rankingGameId = gameSelect.value;
        renderRankingTab(body, getProfile());
      });
    }

    var refreshBtn = document.getElementById("kspRefreshRankBtn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        refreshBtn.disabled = true;
        refreshBtn.textContent = "갱신 중…";
        syncBoardProfile(true).then(function () {
          return fetchLiveBoard(true);
        }).then(function () {
          renderRankingTab(body, getProfile());
        });
      });
    }

    document.getElementById("kspCopyChallengeBtn").addEventListener("click", function () {
      var targetGame = rankingScope === "game" ? rankingGameId : "portal";
      var url = createChallengeUrl(targetGame, board.myScore);
      copyText(url, "⚔️ 도전장 링크 복사 완료! 단톡방에 붙여넣어 친구에게 도전하세요 (+50 SC)");
      addReward({ coins: 50, xp: 20, score: 50, reason: "⚔️ 도전장 공유 보너스!", silent: true });
    });
  }

  function renderSaveTab(body) {
    var code = exportSaveCode();
    var restoreUrl = PORTAL + "/?restore=" + encodeURIComponent(code);
    body.innerHTML =
      '<div class="ksp-card">' +
      '  <div style="font-size:15px;font-weight:800;margin-bottom:4px">📤 내 데이터 코드 백업 (무서버 저장)</div>' +
      '  <div style="font-size:13px;color:#4E5968;margin-bottom:8px">칭호·아이템·강화 상태까지 모두 포함됩니다. 기기를 바꿀 때 사용하세요.</div>' +
      '  <textarea class="ksp-input" rows="3" readonly id="kspExportArea">' + esc(code) + "</textarea>" +
      '  <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
      '    <button type="button" class="ksp-btn gold" id="kspCopyCodeBtn">📋 세이브 코드 복사</button>' +
      '    <button type="button" class="ksp-btn sec" id="kspCopyRestoreUrlBtn">🔗 원클릭 이전 링크 복사</button>' +
      "  </div>" +
      "</div>" +
      '<div class="ksp-card">' +
      '  <div style="font-size:15px;font-weight:800;margin-bottom:4px">📥 세이브 코드 불러오기</div>' +
      '  <textarea class="ksp-input" rows="3" id="kspImportArea" placeholder="KSN1. 으로 시작하는 세이브 코드를 붙여넣으세요"></textarea>' +
      '  <div style="margin-top:8px"><button type="button" class="ksp-btn" id="kspImportBtn">🔄 데이터 복원하기</button></div>' +
      "</div>";

    document.getElementById("kspCopyCodeBtn").addEventListener("click", function () {
      copyText(code, "📋 세이브 코드가 복사되었습니다!");
    });
    document.getElementById("kspCopyRestoreUrlBtn").addEventListener("click", function () {
      copyText(restoreUrl, "🔗 다른 브라우저에서 이 링크를 열면 데이터가 자동 복원됩니다!");
    });
    document.getElementById("kspImportBtn").addEventListener("click", function () {
      var val = document.getElementById("kspImportArea").value;
      var res = importSaveCode(val);
      if (!res.ok) showToast("⚠️ " + res.error);
      else renderModalContent();
    });
  }

  function copyText(text, toastMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(toastMsg);
      }).catch(function () {
        fallbackCopy(text, toastMsg);
      });
    } else {
      fallbackCopy(text, toastMsg);
    }
  }

  function fallbackCopy(text, toastMsg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast(toastMsg); } catch (_) {}
    ta.remove();
  }

  function checkAutoRestoreFromUrl() {
    try {
      var params = new URLSearchParams(location.search);
      var restore = params.get("restore");
      if (restore && restore.indexOf("KSN1.") === 0) {
        var res = importSaveCode(restore);
        if (res.ok) {
          params.delete("restore");
          var clean = location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash;
          history.replaceState(null, "", clean);
        }
      }
    } catch (_) {}
  }

  function startAutoActivityTracker() {
    var activeGameId = resolveGameId();
    if (!activeGameId || activeGameId === "portal" || !GAME_CATALOG[activeGameId]) return;
    var g = GAME_CATALOG[activeGameId];
    var lastInteractionAt = Date.now();
    var pendingSec = 0;
    var pendingActions = 0;
    var lastActionAt = 0;

    function markActive() {
      lastInteractionAt = Date.now();
    }

    ["pointerdown", "keydown", "touchstart", "scroll"].forEach(function (ev) {
      window.addEventListener(ev, markActive, { passive: true });
    });

    if (g.cat === "tool" || g.cat === "service") {
      document.addEventListener("click", function (e) {
        var target = e.target;
        if (!target || (target.closest && (target.closest("#ksp-hud-pill") || target.closest("#ksp-modal-bg") || target.closest("#ksn-dock")))) return;
        var btn = target.closest ? target.closest("button, a, input[type='submit'], input[type='button'], select") : null;
        if (btn) {
          var now = Date.now();
          if (now - lastActionAt >= 4000) {
            lastActionAt = now;
            pendingActions += 1;
          }
        }
      }, true);
      document.addEventListener("change", function (e) {
        var target = e.target;
        if (!target || (target.closest && (target.closest("#ksp-modal-bg") || target.closest("#ksn-dock")))) return;
        var now = Date.now();
        if (now - lastActionAt >= 4000) {
          lastActionAt = now;
          pendingActions += 1;
        }
      }, true);
    }

    function flush(isLeaving) {
      if (pendingSec < 5 && pendingActions <= 0) return;
      var sec = pendingSec;
      var acts = pendingActions;
      pendingSec = 0;
      pendingActions = 0;
      reportSession({
        gameId: activeGameId,
        durationSec: sec,
        actions: acts,
        auto: true,
        silent: !!isLeaving
      });
    }

    setInterval(function () {
      if (document.visibilityState === "visible" && Date.now() - lastInteractionAt < 30000) {
        pendingSec += 1;
        if (pendingSec >= 15) {
          flush(false);
        }
      }
    }, 1000);

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flush(true);
    });
    window.addEventListener("pagehide", function () {
      flush(true);
    });
  }

  function init() {
    checkAutoRestoreFromUrl();
    handleIncomingReferral();
    claimPendingReferrals();
    renderChallengeBanner();
    renderHud();
    syncBoardProfile(false);
    fetchLiveBoard(false);
    startAutoActivityTracker();
    setInterval(function () {
      if (document.visibilityState === "visible") {
        fetchLiveBoard(false);
      }
    }, 30000);
    window.addEventListener("ksnack:board-updated", function () {
      renderHud();
    });
  }

  window.KSnackPass = {
    getProfile: getProfile,
    setNickname: setNickname,
    addReward: addReward,
    getShareStatus: getShareStatus,
    claimKakaoShareReward: claimKakaoShareReward,
    drawShareGacha: drawShareGacha,
    exchangeFragmentsForTicket: exchangeFragmentsForTicket,
    checkInDaily: checkInDaily,
    completeMissionStage: completeMissionStage,
    recordGamePlay: recordGamePlay,
    reportSession: reportSession,
    resolveGameId: resolveGameId,
    getDailyMissions: getDailyMissions,
    getLeaderboard: getLeaderboard,
    getVirtualLeaderboard: getVirtualLeaderboard,
    fetchLiveBoard: fetchLiveBoard,
    getLiveBoardCache: getLiveBoardCache,
    syncBoardProfile: syncBoardProfile,
    createChallengeUrl: createChallengeUrl,
    getActiveChallenge: getActiveChallenge,
    equipTitle: equipTitle,
    buyTitle: buyTitle,
    buyItem: buyItem,
    toggleEquipItem: toggleEquipItem,
    upgradeItem: upgradeItem,
    useInventoryItem: useInventoryItem,
    salvageItem: salvageItem,
    awardSnsShareCard: awardSnsShareCard,
    drawSnsCard: drawSnsCard,
    triggerSnsShare: triggerSnsShare,
    hasItem: hasItem,
    consumeItem: consumeItem,
    exportSaveCode: exportSaveCode,
    importSaveCode: importSaveCode,
    openSnackRoom: openSnackRoom,
    closeSnackRoom: closeSnackRoom,
    showToast: showToast,
    TITLE_CATALOG: TITLE_CATALOG,
    SHOP_ITEMS: SHOP_ITEMS,
    RARITY_META: RARITY_META,
    LOL_TIERS: LOL_TIERS,
    TIER_FILTER_GROUPS: TIER_FILTER_GROUPS,
    getSkillTier: getSkillTier,
    renderTierBadge: renderTierBadge,
    GAME_CATALOG: GAME_CATALOG
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
