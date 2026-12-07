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
    normal: { label: "노멀", color: "#94a3b8", bg: "rgba(148,163,184,.14)", border: "rgba(148,163,184,.35)" },
    rare: { label: "레어", color: "#38bdf8", bg: "rgba(56,189,248,.14)", border: "rgba(56,189,248,.45)" },
    epic: { label: "에픽", color: "#c084fc", bg: "rgba(192,132,252,.16)", border: "rgba(192,132,252,.52)" },
    legendary: { label: "레전더리", color: "#f59e0b", bg: "rgba(245,158,11,.18)", border: "rgba(245,158,11,.65)" },
    hyper: { label: "하이퍼", color: "#fb7185", bg: "rgba(251,113,133,.20)", border: "rgba(251,113,133,.75)" }
  };
  RARITY_META.common = RARITY_META.normal;
  RARITY_META.legend = RARITY_META.legendary;

  var LOL_TIERS = [
    { id: "unranked", name: "언랭크", minScore: 0, color: "#64748b", bg: "rgba(100,116,139,.16)", border: "rgba(100,116,139,.4)" },
    { id: "iron", name: "아이언", minScore: 1000, color: "#a8a29e", bg: "rgba(120,113,108,.18)", border: "rgba(120,113,108,.45)" },
    { id: "bronze", name: "브론즈", minScore: 10000, color: "#d97706", bg: "rgba(217,119,6,.16)", border: "rgba(217,119,6,.45)" },
    { id: "silver", name: "실버", minScore: 35000, color: "#cbd5e1", bg: "rgba(203,213,225,.16)", border: "rgba(203,213,225,.45)" },
    { id: "gold", name: "골드", minScore: 100000, color: "#facc15", bg: "rgba(250,204,21,.16)", border: "rgba(250,204,21,.5)" },
    { id: "platinum", name: "플레티넘", minScore: 250000, color: "#2dd4bf", bg: "rgba(45,212,191,.16)", border: "rgba(45,212,191,.5)" },
    { id: "emerald", name: "에메랄드", minScore: 500000, color: "#10b981", bg: "rgba(16,185,129,.16)", border: "rgba(16,185,129,.5)" },
    { id: "diamond", name: "다이아", minScore: 900000, color: "#60a5fa", bg: "rgba(96,165,250,.18)", border: "rgba(96,165,250,.55)" },
    { id: "master", name: "마스터", minScore: 1400000, color: "#c084fc", bg: "rgba(192,132,252,.18)", border: "rgba(192,132,252,.58)" },
    { id: "grandmaster", name: "그랜드마스터", minScore: 1900000, color: "#f87171", bg: "rgba(248,113,113,.18)", border: "rgba(248,113,113,.6)" },
    { id: "challenger", name: "챌린저", minScore: 2500000, color: "#38bdf8", bg: "rgba(56,189,248,.22)", border: "rgba(250,204,21,.75)" }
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
    { lv: 15, xp: 8000, title: "전설의 스낵 마스터", emoji: "🏆" }
  ];

  var TITLE_CATALOG = [
    {
      id: "lv_1",
      name: "뽀시래기",
      emoji: "🐣",
      rarity: "common",
      category: "level",
      conditionText: "기본 지급 칭호",
      bonus: { scPct: 0, xpPct: 0, checkInFlat: 0 },
      bonusText: "기본 칭호",
      check: function () { return true; }
    },
    {
      id: "lv_3",
      name: "월급루팡",
      emoji: "💸",
      rarity: "common",
      category: "level",
      conditionText: "스낵 패스 Lv.3 달성",
      bonus: { scPct: 3, xpPct: 0, checkInFlat: 0 },
      bonusText: "보상 SC +3%",
      check: function (_, lv) { return lv.level >= 3; }
    },
    {
      id: "lv_5",
      name: "탕비실 실세",
      emoji: "☕",
      rarity: "rare",
      category: "level",
      conditionText: "스낵 패스 Lv.5 달성",
      bonus: { scPct: 5, xpPct: 0, checkInFlat: 10 },
      bonusText: "보상 SC +5% · 출석 +10 SC",
      check: function (_, lv) { return lv.level >= 5; }
    },
    {
      id: "lv_7",
      name: "야근 브레이커",
      emoji: "🔥",
      rarity: "rare",
      category: "level",
      conditionText: "스낵 패스 Lv.7 달성",
      bonus: { scPct: 5, xpPct: 8, checkInFlat: 10 },
      bonusText: "SC +5% · XP +8% · 출석 +10 SC",
      check: function (_, lv) { return lv.level >= 7; }
    },
    {
      id: "lv_10",
      name: "K-스낵 고인물",
      emoji: "👑",
      rarity: "epic",
      category: "level",
      conditionText: "스낵 패스 Lv.10 달성",
      bonus: { scPct: 10, xpPct: 10, checkInFlat: 20 },
      bonusText: "SC +10% · XP +10% · 출석 +20 SC",
      check: function (_, lv) { return lv.level >= 10; }
    },
    {
      id: "lv_15",
      name: "챌린저 스낵 마스터",
      emoji: "🏆",
      rarity: "hyper",
      category: "level",
      conditionText: "스낵 패스 Lv.15 달성",
      bonus: { scPct: 15, xpPct: 15, checkInFlat: 30 },
      bonusText: "SC +15% · XP +15% · 출석 +30 SC",
      check: function (_, lv) { return lv.level >= 15; }
    },
    {
      id: "ach_first_play",
      name: "첫 봉지 뜯은 뉴비",
      emoji: "🎮",
      rarity: "common",
      category: "achievement",
      conditionText: "아무 스낵 게임 1종 이상 플레이",
      bonus: { scPct: 0, xpPct: 5, checkInFlat: 0 },
      bonusText: "보상 XP +5%",
      check: function (st) { return (st.playedGames || []).length >= 1; }
    },
    {
      id: "ach_explorer_5",
      name: "스낵 탐험가",
      emoji: "🥨",
      rarity: "rare",
      category: "achievement",
      conditionText: "서로 다른 게임 5종 이상 플레이",
      bonus: { scPct: 6, xpPct: 4, checkInFlat: 0 },
      bonusText: "보상 SC +6% · XP +4%",
      check: function (st) { return (st.playedGames || []).length >= 5; }
    },
    {
      id: "ach_dex_10",
      name: "스낵 도감 정복자",
      emoji: "📚",
      rarity: "epic",
      category: "achievement",
      conditionText: "서로 다른 게임 10종 이상 플레이",
      bonus: { scPct: 10, xpPct: 10, checkInFlat: 15 },
      bonusText: "SC +10% · XP +10% · 출석 +15 SC",
      check: function (st) { return (st.playedGames || []).length >= 10; }
    },
    {
      id: "ach_streak_3",
      name: "작심삼일 돌파",
      emoji: "🔥",
      rarity: "rare",
      category: "achievement",
      conditionText: "3일 연속 출석 체크 달성",
      bonus: { scPct: 3, xpPct: 3, checkInFlat: 15 },
      bonusText: "출석 +15 SC · SC/XP +3%",
      check: function (st) { return (st.streak || 0) >= 3; }
    },
    {
      id: "ach_streak_7",
      name: "탕비실 출근장인",
      emoji: "📅",
      rarity: "epic",
      category: "achievement",
      conditionText: "7일 연속 출석 체크 달성",
      bonus: { scPct: 8, xpPct: 5, checkInFlat: 30 },
      bonusText: "출석 +30 SC · SC +8% · XP +5%",
      check: function (st) { return (st.streak || 0) >= 7; }
    },
    {
      id: "ach_allclear",
      name: "3단 콤보 마스터",
      emoji: "🎯",
      rarity: "epic",
      category: "achievement",
      conditionText: "오늘의 스낵 챌린지 3단 올클리어",
      bonus: { scPct: 8, xpPct: 8, checkInFlat: 10 },
      bonusText: "SC +8% · XP +8% · 출석 +10 SC",
      check: function (st) { return !!(st.stats && st.stats.allClearCount > 0) || !!(st.missions && st.missions.allClearClaimed); }
    },
    {
      id: "ach_collector",
      name: "아이템 컬렉터",
      emoji: "🎒",
      rarity: "rare",
      category: "achievement",
      conditionText: "서로 다른 아이템 4종 이상 보유",
      bonus: { scPct: 7, xpPct: 0, checkInFlat: 10 },
      bonusText: "보상 SC +7% · 출석 +10 SC",
      check: function (st) { return Object.keys(st.inventory || {}).length >= 4; }
    },
    {
      id: "ach_alchemist",
      name: "스낵 연금술사",
      emoji: "✨",
      rarity: "epic",
      category: "achievement",
      conditionText: "아이템 강화 또는 분해 1회 이상 실행",
      bonus: { scPct: 5, xpPct: 12, checkInFlat: 0 },
      bonusText: "보상 XP +12% · SC +5%",
      check: function (st) { return !!(st.stats && (st.stats.upgradeCount > 0 || st.stats.salvageCount > 0)); }
    },
    {
      id: "ach_challenger",
      name: "단톡방 승부사",
      emoji: "⚔️",
      rarity: "rare",
      category: "achievement",
      conditionText: "도전장 링크 공유 또는 도전 참여",
      bonus: { scPct: 5, xpPct: 8, checkInFlat: 0 },
      bonusText: "보상 SC +5% · XP +8%",
      check: function (st) { return !!(st.stats && st.stats.challengeCount > 0); }
    },
    {
      id: "ach_rich",
      name: "만수르 꿈나무",
      emoji: "💎",
      rarity: "hyper",
      category: "achievement",
      conditionText: "보유 코인 1,500 SC 이상 또는 상점 5회 구매",
      bonus: { scPct: 15, xpPct: 5, checkInFlat: 25 },
      bonusText: "SC +15% · XP +5% · 출석 +25 SC",
      check: function (st) { return (st.coins || 0) >= 1500 || (st.stats && st.stats.totalPurchases >= 5); }
    },
    {
      id: "share_king_10",
      name: "단톡방 영업왕",
      emoji: "💬",
      rarity: "legendary",
      category: "achievement",
      conditionText: "친구 3명 유입 또는 하루 카톡방 10회 공유 완주",
      bonus: { scPct: 8, xpPct: 8, checkInFlat: 15 },
      bonusText: "SC +8% · XP +8% · 출석 +15 SC",
      check: function (st) {
        return (st.stats && ((st.stats.shareFullClearCount || 0) >= 1 || (st.stats.totalReferrals || 0) >= 3)) ||
          (st.shareDaily && st.shareDaily.count >= 10);
      }
    },
    {
      id: "share_ambassador_10",
      name: "K-스낵 앰배서더",
      emoji: "👑",
      rarity: "hyper",
      category: "achievement",
      conditionText: "초대 링크로 친구 10명 유입 달성",
      bonus: { scPct: 10, xpPct: 10, checkInFlat: 30 },
      bonusText: "SC +10% · XP +10% · 출석 +30 SC",
      check: function (st) { return !!(st.stats && (st.stats.totalReferrals || 0) >= 10); }
    },
    {
      id: "share_hottime",
      name: "핫타임 바이럴러",
      emoji: "⚡",
      rarity: "epic",
      category: "achievement",
      conditionText: "출퇴근·점심 핫타임 중 카톡방 공유 달성",
      bonus: { scPct: 6, xpPct: 6, checkInFlat: 10 },
      bonusText: "SC +6% · XP +6% · 출석 +10 SC",
      check: function (st) { return !!(st.stats && (st.stats.hotTimeShares || 0) >= 1); }
    },
    {
      id: "share_gacha_ssr",
      name: "황금 티켓의 전설",
      emoji: "🎟️",
      rarity: "hyper",
      category: "achievement",
      conditionText: "황금 티켓 뽑기에서 SSR 당첨",
      bonus: { scPct: 10, xpPct: 10, checkInFlat: 20 },
      bonusText: "SC +10% · XP +10% · 출석 +20 SC",
      check: function (st) { return !!(st.stats && (st.stats.shareGachaSsr || 0) >= 1); }
    }
  ];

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
      id: "charm_megaphone_gold",
      gameId: "portal",
      gameTitle: "카톡 공유 · 한정 장착",
      category: "equip",
      rarity: "legendary",
      name: "단톡방 전설의 확성기",
      desc: "황금 티켓 뽑기 전용! 장착 시 모든 보상 SC & XP 대폭 증가",
      price: 0,
      shareOnly: true,
      emoji: "📢",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 15, xpPct: 15 },
      perLevel: { scPct: 5, xpPct: 5 }
    },
    {
      id: "charm_viral_clover",
      gameId: "portal",
      gameTitle: "카톡 공유 · 한정 부적",
      category: "equip",
      rarity: "epic",
      name: "바이럴 황금 네잎클로버",
      desc: "황금 티켓 뽑기 전용! 장착 시 코인·경험치 보너스",
      price: 0,
      shareOnly: true,
      emoji: "🍀",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 10, xpPct: 10 },
      perLevel: { scPct: 4, xpPct: 4 }
    },
    {
      id: "frame_share_gold",
      gameId: "portal",
      gameTitle: "카톡 공유 · 한정 테두리",
      category: "equip",
      rarity: "epic",
      name: "황금 네온 닉네임 테두리",
      desc: "황금 티켓 뽑기 전용! 프로필·랭킹에 빛나는 황금 네온 + 보상 보너스",
      price: 0,
      shareOnly: true,
      emoji: "✨",
      consumable: false,
      equippable: true,
      maxLevel: 3,
      effect: { scPct: 8, xpPct: 12 },
      perLevel: { scPct: 4, xpPct: 4 }
    },
    {
      id: "welcome_lucky_box",
      gameId: "portal",
      gameTitle: "초대 웰컴 · 럭키박스",
      category: "consumable",
      rarity: "rare",
      name: "웰컴 스낵 럭키박스",
      desc: "친구 초대 링크로 접속 시 지급! 가방에서 열면 SC·랭킹점수·가루 획득",
      price: 0,
      shareOnly: true,
      emoji: "🎀",
      consumable: true,
      equippable: false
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
    }
  ];

  var GAME_CATALOG = {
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
      equippedTitleId: "",
      unlockedTitles: ["lv_1"],
      stats: {
        totalPurchases: 0,
        allClearCount: 0,
        upgradeCount: 0,
        salvageCount: 0,
        challengeCount: 0,
        boxesOpened: 0,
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
    if (!Array.isArray(state.playedGames)) state.playedGames = getPlayedLegacy();
    if (!state.inventory || typeof state.inventory !== "object") state.inventory = {};
    if (!Array.isArray(state.equippedItems)) {
      state.equippedItems = [];
      if (state.inventory.profile_frame_gold) state.equippedItems.push("profile_frame_gold");
    }
    state.equippedItems = state.equippedItems.filter(function (id) {
      var it = findItem(id);
      return it && it.equippable && state.inventory[id] > 0;
    }).slice(0, 2);

    if (!state.itemLevels || typeof state.itemLevels !== "object") state.itemLevels = {};
    if (!Array.isArray(state.unlockedTitles)) state.unlockedTitles = ["lv_1"];
    if (typeof state.equippedTitleId !== "string") state.equippedTitleId = "";
    if (!state.stats || typeof state.stats !== "object") {
      state.stats = { totalPurchases: 0, allClearCount: 0, upgradeCount: 0, salvageCount: 0, challengeCount: 0, boxesOpened: 0 };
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
    if (!Array.isArray(state.missions.done) || state.missions.done.length !== 3) {
      state.missions.done = [false, false, false];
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
    for (var i = 0; i < TITLE_CATALOG.length; i++) {
      var t = TITLE_CATALOG[i];
      if (state.unlockedTitles.indexOf(t.id) < 0 && t.check(state, lv)) {
        state.unlockedTitles.push(t.id);
        newlyUnlocked.push(t);
      }
    }
    if (notifyNew && newlyUnlocked.length > 0) {
      newlyUnlocked.forEach(function (t, idx) {
        setTimeout(function () {
          showToast("🏷️ 새 칭호 해금! [" + t.emoji + " " + t.name + "] (" + RARITY_META[t.rarity].label + ")");
        }, 450 + idx * 900);
      });
    }
    return newlyUnlocked;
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
      if (t.category === "level" && state.unlockedTitles.indexOf(t.id) >= 0) {
        fallback = t;
      }
    }
    if (!fallback) {
      return { id: "lv_1", name: lv.title, emoji: lv.emoji, rarity: "common", bonus: { scPct: 0, xpPct: 0, checkInFlat: 0 }, bonusText: "기본 칭호" };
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
    var scPct = (titleObj.bonus && titleObj.bonus.scPct) || 0;
    var xpPct = (titleObj.bonus && titleObj.bonus.xpPct) || 0;
    var checkInFlat = (titleObj.bonus && titleObj.bonus.checkInFlat) || 0;

    (state.equippedItems || []).forEach(function (itemId) {
      var item = findItem(itemId);
      if (!item || !(state.inventory[itemId] > 0)) return;
      var eff = getItemEffectiveBonus(item, state.itemLevels[itemId] || 0);
      scPct += eff.scPct;
      xpPct += eff.xpPct;
    });

    return { scPct: scPct, xpPct: xpPct, checkInFlat: checkInFlat };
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
      shareDaily: st.shareDaily || { date: getKstDateKey(), count: 0, lastShareAt: 0, roomLabels: [] },
      xp: st.xp || 0,
      level: lv.level,
      levelTitle: lv.title,
      skillTier: getSkillTier(st.totalScore || 0),
      title: eqTitle.name,
      badgeEmoji: eqTitle.emoji,
      equippedTitle: eqTitle,
      unlockedTitles: st.unlockedTitles.slice(),
      titleCatalog: TITLE_CATALOG.map(function (t) {
        return {
          id: t.id,
          name: t.name,
          emoji: t.emoji,
          rarity: t.rarity,
          category: t.category,
          conditionText: t.conditionText,
          bonusText: t.bonusText,
          unlocked: st.unlockedTitles.indexOf(t.id) >= 0,
          equipped: eqTitle.id === t.id
        };
      }),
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
    var url = BOARD_ENDPOINT + "?playerId=" + encodeURIComponent(st.playerId || "");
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

  var KST_OFFSET_MS = 9 * 60 * 60 * 1000;
  var SHARE_DAILY_MAX = 10;
  var SHARE_BASE_SCORE = 1500;
  var SHARE_BASE_COINS = 50;
  var SHARE_BASE_TICKETS = 1;
  var SHARE_REF_ENDPOINT = "/api/share-referral";
  var lastShareResults = [];

  function isHotTimeNow() {
    var kst = new Date(Date.now() + KST_OFFSET_MS);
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
      showToast("📢 오늘 카톡방 공유 보상(10/10)을 모두 받았어요! 내일 자정에 초기화됩니다.");
      return { ok: false, limitReached: true, status: getShareStatus() };
    }

    var hotTime = isHotTimeNow();
    var mult = hotTime ? 2 : 1;

    st.shareDaily.count = (st.shareDaily.count || 0) + 1;
    st.shareDaily.lastShareAt = now;
    st.shareBoostUntil = now + 60 * 60 * 1000; // 공유 후 1시간 랭킹 점수 +30% 부스터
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
          ? "카톡방 10/10 공유 완주! (+" + bonusScore.toLocaleString() + "점 · 🎟️티켓 +" + bonusTickets + ")"
          : "카톡방 5회 공유 달성! (+" + bonusScore.toLocaleString() + "점 · 🎟️티켓 +" + bonusTickets + ")"
      });
    }

    if (window.KSnackKakao && typeof window.KSnackKakao.syncNow === "function") {
      try { window.KSnackKakao.syncNow(); } catch (_) {}
    }

    var hotPrefix = hotTime ? "⚡핫타임 2배! " : "";
    var toastMsg = hotPrefix + "📢 카톡 공유 (" + count + "/" + SHARE_DAILY_MAX + ") +" + bonusScore.toLocaleString() + "점 · 🎟️티켓 +" + bonusTickets + " · +" + bonusCoins + " SC · 1시간 점수+30%!";
    if (milestoneLabel) toastMsg = "🎉 " + milestoneLabel + " " + toastMsg;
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
      if (!st.inventory.charm_megaphone_gold) {
        st.inventory.charm_megaphone_gold = 1;
        return {
          tier: "SSR",
          emoji: "📢",
          name: "단톡방 전설의 확성기",
          desc: "한정 장착 아이템 획득! (SC·XP +15%) + 15,000점",
          score: 15000,
          coins: 0,
          fragments: 0
        };
      }
      return {
        tier: "SSR",
        emoji: "👑",
        name: "황금 잭팟 대박!",
        desc: "랭킹 점수 +30,000점 · +800 SC 즉시 지급!",
        score: 30000,
        coins: 800,
        fragments: 30
      };
    }
    if (tier === "SR") {
      if (!st.inventory.frame_share_gold) {
        st.inventory.frame_share_gold = 1;
        return {
          tier: "SR",
          emoji: "✨",
          name: "황금 네온 닉네임 테두리",
          desc: "한정 테두리 획득! (SC +8% · XP +12%) + 5,000점",
          score: 5000,
          coins: 0,
          fragments: 0
        };
      }
      if (!st.inventory.charm_viral_clover) {
        st.inventory.charm_viral_clover = 1;
        return {
          tier: "SR",
          emoji: "🍀",
          name: "바이럴 황금 네잎클로버",
          desc: "한정 부적 아이템 획득! (SC·XP +10%) + 5,000점",
          score: 5000,
          coins: 0,
          fragments: 0
        };
      }
      st.coinBoostCharges = (st.coinBoostCharges || 0) + 3;
      st.xpBoostCharges = (st.xpBoostCharges || 0) + 3;
      return {
        tier: "SR",
        emoji: "🔥",
        name: "핫타임 부스터 팩",
        desc: "코인/XP 부스트 각 3회 + 5,000점!",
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
        desc: "+300 SC · +3,000점 · ✨가루 +25",
        score: 3000,
        coins: 300,
        fragments: 25
      };
    }
    return {
      tier: "N",
      emoji: "🍿",
      name: "바삭한 응원 패키지",
      desc: "+120 SC · +2,000점 · ✨가루 +10",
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
        showToast("🌟 SR 이상 확정권이 없습니다. 친구 5명 유입 시 지급됩니다!");
        return { ok: false, error: "NO_GUARANTEED_TICKET" };
      }
      st.guaranteedSrTickets -= 1;
    } else {
      if ((st.shareTickets || 0) < count) {
        showToast("🎟️ 황금 티켓이 부족해요! 카톡방에 공유해서 티켓을 모아보세요.");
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
    showToast("🎟️ 황금 티켓 " + count + "회 " + best + " (+" + totalScore.toLocaleString() + "점 · +" + totalCoins + " SC)");

    return { ok: true, results: results, remainingTickets: getProfile().shareTickets };
  }

  function exchangeFragmentsForTicket() {
    var st = loadState();
    if ((st.fragments || 0) < 50) {
      showToast("✨ 가루가 부족합니다! (필요: 50 가루)");
      return { ok: false, error: "NOT_ENOUGH_FRAGMENTS" };
    }
    st.fragments -= 50;
    st.shareTickets = (st.shareTickets || 0) + 1;
    saveState(st);
    if (window.KSnackKakao && typeof window.KSnackKakao.syncNow === "function") {
      try { window.KSnackKakao.syncNow(); } catch (_) {}
    }
    showToast("✨ 가루 50개 → 🎟️ 황금 티켓 1장 교환 완료!");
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
        st.inventory.welcome_lucky_box = (st.inventory.welcome_lucky_box || 0) + 1;
        saveState(st);
        addReward({
          coins: 200,
          score: 1000,
          xp: 30,
          silent: true,
          noShareBoost: true,
          gameId: "portal"
        });
        showToast("🎀 친구 초대로 오셨군요! 웰컴 +200 SC + 🎁 웰컴 럭키박스(가방) 지급!");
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
          showToast("🎉 초대 링크로 친구 " + pend.count + "명 유입 확정! +" + ((pend.score || 0) + bonusMilestoneScore).toLocaleString() + "점 · 🎟️티켓 +" + (pend.tickets || 0));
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
      if (item.equippable && st.equippedItems.length < 2 && st.equippedItems.indexOf(itemId) < 0) {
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
    if (st.equippedItems.length >= 2) {
      return { ok: false, error: "장착 슬롯(최대 2개)이 가득 찼습니다. 먼저 다른 아이템을 해제하세요." };
    }
    st.equippedItems.push(itemId);
    saveState(st);
    showToast("✨ [" + item.name + "] 장착 완료!");
    return { ok: true, equipped: true };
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

    if (itemId === "welcome_lucky_box") {
      st.inventory[itemId] -= 1;
      if (st.inventory[itemId] <= 0) delete st.inventory[itemId];
      st.stats.boxesOpened = (st.stats.boxesOpened || 0) + 1;
      var wc = 150 + Math.floor(Math.random() * 151);
      st.coins += wc;
      st.fragments += 20;
      st.totalScore = (st.totalScore || 0) + 2000;
      st.dailyScore = (st.dailyScore || 0) + 2000;
      syncTitles(st, true);
      saveState(st);
      var wMsg = "🎀 웰컴 럭키박스 개봉! +" + wc + " SC · +2,000 랭킹점수 · +20 ✨가루";
      showToast(wMsg);
      return { ok: true, message: wMsg };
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

    return { ok: false, error: "이 아이템은 장착 또는 게임 내에서 자동 적용됩니다." };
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
    var activeScope = scope || (gameId && gameId !== "portal" ? "game" : "alltime");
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

    var list = [];
    var foundMe = false;
    for (var i = 0; i < rawList.length; i++) {
      var r = rawList[i];
      if (!r) continue;
      var isMe = (r.playerId && st.playerId && r.playerId === st.playerId) || (!r.playerId && r.nickname === st.nickname);
      if (isMe) {
        foundMe = true;
        list.push({
          isMe: true,
          playerId: st.playerId,
          nickname: st.nickname,
          level: myLv.level,
          title: eqTitle.name,
          emoji: eqTitle.emoji,
          score: Math.max(Number(r.score) || 0, myScore),
          playedCount: Math.max(Number(r.playedCount) || 0, (st.playedGames || []).length),
          at: Date.now()
        });
      } else {
        list.push({
          isMe: false,
          playerId: r.playerId || "",
          nickname: r.nickname || "익명 스낵러",
          level: Number(r.level) || 1,
          title: r.title || "뽀시래기",
          emoji: r.emoji || "🐣",
          score: Number(r.score) || 0,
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
    ".ksp-hud-pill{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9990;display:inline-flex;align-items:center;border-radius:999px;background:rgba(15,19,30,.94);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(255,194,77,.45);color:#f8fafc;font-family:Pretendard,-apple-system,sans-serif;font-size:12px;font-weight:700;box-shadow:0 10px 28px rgba(0,0,0,.48);overflow:hidden;transition:transform .16s,border-color .16s}" +
    ".ksp-hud-pill:hover{transform:translateY(-2px);border-color:#ffc24d}" +
    ".ksp-hud-pill.is-vip{border-color:#ffd700;box-shadow:0 0 18px rgba(255,215,0,.38)}" +
    ".ksp-hud-pill.is-neon{border-color:#38bdf8;box-shadow:0 0 18px rgba(56,189,248,.38)}" +
    ".ksp-hud-seg{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 12px;background:transparent;border:none;color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:background .14s}" +
    ".ksp-hud-seg:hover{background:rgba(255,255,255,.07)}" +
    ".ksp-hud-rank{background:linear-gradient(135deg,rgba(255,194,77,.2),rgba(255,107,0,.18));color:#ffc24d;font-weight:800;border-left:1px solid rgba(255,255,255,.12)}" +
    ".ksp-hud-rank:hover{background:rgba(255,194,77,.28)}" +
    ".ksp-coin{color:#ffc24d;font-weight:800}" +
    ".ksp-sep{opacity:.35}" +
    "@media (max-width:520px){.ksp-hud-pill{right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));font-size:12.5px}.ksp-hud-seg{min-height:38px;padding:0 10px;gap:6px}.ksp-hud-hide-sm{display:none}.ksp-modal-bg{padding:0;align-items:flex-end}.ksp-modal{max-width:100%;max-height:92vh;border-radius:20px 20px 0 0;border-bottom:none}.ksp-m-head{padding:14px 16px}.ksp-m-body{padding:14px 16px}.ksp-tab{padding:10px 12px;font-size:13.5px}.ksp-rank-row{padding:10px 10px;font-size:13.5px}}" +
    ".ksp-toast{position:fixed;top:18px;left:50%;transform:translateX(-50%) translateY(calc(-100% - 28px));visibility:hidden;pointer-events:none;z-index:10020;display:flex;align-items:center;gap:10px;padding:11px 16px;border-radius:14px;background:linear-gradient(135deg,#192033,#0f131f);border:1px solid rgba(255,194,77,.65);color:#fff;font-family:Pretendard,-apple-system,sans-serif;font-size:14px;font-weight:700;box-shadow:0 14px 36px rgba(0,0,0,.55);transition:transform .28s cubic-bezier(.2,.9,.3,1),visibility .28s;max-width:92vw}" +
    ".ksp-toast.show{transform:translateX(-50%) translateY(0);visibility:visible;pointer-events:auto}" +
    ".ksp-toast-btn{background:#ffc24d;color:#111;border:none;border-radius:8px;padding:6px 12px;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;text-decoration:none}" +
    ".ksp-banner{position:sticky;top:0;z-index:9980;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 14px;background:linear-gradient(90deg,#7c2d12,#c2410c,#7c2d12);color:#fff;font-family:Pretendard,-apple-system,sans-serif;font-size:13px;font-weight:700;border-bottom:1px solid rgba(255,255,255,.2)}" +
    ".ksp-banner-btn{background:#fff;color:#9a3412;border:none;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:800;cursor:pointer}" +
    ".ksp-banner-close{background:transparent;border:none;color:#fed7aa;font-size:16px;cursor:pointer;padding:0 4px}" +
    ".ksp-modal-bg{position:fixed;inset:0;z-index:10010;background:rgba(4,6,12,.76);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:14px;font-family:Pretendard,-apple-system,sans-serif}" +
    ".ksp-modal-bg.open{display:flex}" +
    ".ksp-modal{width:100%;max-width:640px;max-height:88vh;overflow:hidden;display:flex;flex-direction:column;border-radius:20px;background:#131722;border:1px solid rgba(255,255,255,.12);color:#f8fafc;box-shadow:0 24px 64px rgba(0,0,0,.65)}" +
    ".ksp-m-head{padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center;gap:12px}" +
    ".ksp-m-profile{display:flex;align-items:center;gap:12px;min-width:0}" +
    ".ksp-m-badge{width:46px;height:46px;border-radius:13px;background:rgba(255,194,77,.15);border:1px solid rgba(255,194,77,.4);display:flex;align-items:center;justify-content:center;font-size:24px;flex:none}" +
    ".ksp-m-nick{font-size:17.5px;font-weight:800;display:flex;align-items:center;gap:7px;flex-wrap:wrap}" +
    ".ksp-m-sub{font-size:13.5px;color:#94a3b8;margin-top:4px}" +
    ".ksp-m-close{background:rgba(255,255,255,.08);border:none;color:#cbd5e1;width:36px;height:36px;border-radius:10px;font-size:18px;cursor:pointer;flex:none}" +
    ".ksp-tabs{display:flex;gap:5px;padding:9px 14px;background:#0e121b;border-bottom:1px solid rgba(255,255,255,.06);overflow-x:auto}" +
    ".ksp-tab{flex:1;padding:9px 10px;border-radius:10px;border:none;background:transparent;color:#94a3b8;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap}" +
    ".ksp-tab.active{background:rgba(255,194,77,.16);color:#ffc24d}" +
    ".ksp-m-body{padding:16px 20px;overflow-y:auto;flex:1;font-size:13.5px}" +
    ".ksp-card{padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);margin-bottom:10px}" +
    ".ksp-card.done{border-color:rgba(34,197,94,.45);background:rgba(34,197,94,.08)}" +
    ".ksp-card.locked{opacity:.58}" +
    ".ksp-btn{padding:8px 13px;border-radius:10px;border:none;background:#ff6b00;color:#fff;font-size:13.5px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}" +
    ".ksp-btn.sec{background:rgba(255,255,255,.1);color:#f8fafc}" +
    ".ksp-btn.gold{background:#ffc24d;color:#111}" +
    ".ksp-btn.purple{background:#8b5cf6;color:#fff}" +
    ".ksp-btn:disabled{opacity:.45;cursor:not-allowed}" +
    ".ksp-pill-tag{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:800;border:1px solid transparent}" +
    ".ksp-filter-row{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}" +
    ".ksp-fbtn{padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#cbd5e1;font-size:13px;font-weight:700;cursor:pointer}" +
    ".ksp-fbtn.active{background:rgba(255,194,77,.2);border-color:#ffc24d;color:#ffc24d}" +
    ".ksp-slot-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}" +
    ".ksp-slot{padding:12px;border-radius:12px;border:1px dashed rgba(255,255,255,.18);background:rgba(255,255,255,.03);font-size:13px}" +
    ".ksp-slot.filled{border-style:solid;border-color:rgba(255,194,77,.45);background:rgba(255,194,77,.07)}" +
    ".ksp-mini-box{margin-top:10px;padding:12px;border-radius:12px;background:#0b0e14;border:1px dashed rgba(255,194,77,.4);text-align:center}" +
    ".ksp-mini-pad{padding:18px;border-radius:12px;background:#1e293b;color:#fff;font-weight:800;font-size:16px;cursor:pointer;user-select:none;margin:8px 0;transition:background .12s}" +
    ".ksp-mini-pad.ready{background:#16a34a}" +
    ".ksp-mini-pad.wait{background:#b91c1c}" +
    ".ksp-rank-row{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;font-size:14px;border-bottom:1px solid rgba(255,255,255,.05)}" +
    ".ksp-rank-row.me{background:rgba(255,194,77,.14);border:1px solid rgba(255,194,77,.45);font-weight:800}" +
    ".ksp-input{width:100%;padding:10px 12px;border-radius:10px;background:#0b0e14;border:1px solid rgba(255,255,255,.15);color:#fff;font-size:14px;font-family:monospace}";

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
    if (!document.body) return;
    injectCss();
    var p = getProfile();
    var pill = document.getElementById("ksp-hud-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "ksp-hud-pill";
      pill.className = "ksp-hud-pill";
      document.body.appendChild(pill);
    }
    var rankLabel = "랭킹";
    try {
      var board = getLeaderboard("alltime", "portal");
      if (board && board.myRank) {
        rankLabel = "#" + board.myRank;
      }
    } catch (_) {}
    pill.className = "ksp-hud-pill" + (p.hasVipFrame ? " is-vip" : (p.hasNeonFrame ? " is-neon" : ""));
    pill.innerHTML =
      '<button type="button" class="ksp-hud-seg" id="kspHudPassBtn" aria-label="스낵 패스 미션 열기">' +
      '  <span>🎯 <strong>' + p.missionsDoneCount + '/3</strong></span>' +
      '  <span class="ksp-sep ksp-hud-hide-sm">|</span>' +
      '  <span class="ksp-coin ksp-hud-hide-sm">🪙 ' + p.coins.toLocaleString() + '</span>' +
      '</button>' +
      '<button type="button" class="ksp-hud-seg ksp-hud-rank" id="kspHudRankBtn" aria-label="실시간 랭킹 보기">' +
      '  <span>🏆 ' + esc(rankLabel) + '</span>' +
      '</button>';
    var passBtn = document.getElementById("kspHudPassBtn");
    var rankBtn = document.getElementById("kspHudRankBtn");
    if (passBtn) passBtn.addEventListener("click", function () { openSnackRoom("missions"); });
    if (rankBtn) rankBtn.addEventListener("click", function () { openSnackRoom("ranking"); });
  }

  var activeTab = "missions";
  var shopFilter = "all";
  var titleFilter = "all";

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
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && bg.classList.contains("open")) closeSnackRoom();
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
      '        <div class="ksp-m-sub">' + esc(p.skillTier.name) + ' · Lv.' + p.level + ' · 🪙 ' + p.coins.toLocaleString() + ' SC · 🎟️ ' + (p.shareTickets || 0) + '장 · ✨ ' + p.fragments + ' 가루 · XP ' + p.xp + '/' + p.nextXp + '</div>' +
      '      </div>' +
      '    </div>' +
      '    <button type="button" class="ksp-m-close" id="kspModalClose">✕</button>' +
      '  </div>' +
      '  <div class="ksp-tabs">' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "missions" ? "active" : "") + '" data-ksp-tab="missions">🎯 미션</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "share" ? "active" : "") + '" data-ksp-tab="share">📢 카톡공유</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "titles" ? "active" : "") + '" data-ksp-tab="titles">🏷️ 칭호</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "inventory" ? "active" : "") + '" data-ksp-tab="inventory">🎒 가방</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "shop" ? "active" : "") + '" data-ksp-tab="shop">🛒 상점</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "ranking" ? "active" : "") + '" data-ksp-tab="ranking">🏆 랭킹</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "save" ? "active" : "") + '" data-ksp-tab="save">💾 백업</button>' +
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
      '  <div style="font-size:13px;color:#94a3b8">매일 자정(KST) 초기화 · 출석 시 코인+가루 지급!</div></div>' +
      '  <button type="button" class="ksp-btn gold" id="kspCheckInBtn" ' + (p.checkedInToday ? "disabled" : "") + ">" + (p.checkedInToday ? "출석 완료 ✓" : "+50 SC 받기") + "</button>" +
      "</div>";

    p.dailyMissions.forEach(function (m, idx) {
      var done = !!p.missionsDone[idx];
      html +=
        '<div class="ksp-card ' + (done ? "done" : "") + '">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '    <span style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:800;color:' + (done ? "#4ade80" : "#ffc24d") + '">' + renderRarityBadge(m.rarity || "normal") + " " + esc(m.tierLabel) + "</span>" +
        '    <span style="font-size:13px;font-weight:800;color:#ffc24d">+' + m.rewardCoins + " SC · +6 ✨</span>" +
        "  </div>" +
        '  <div style="font-size:15px;font-weight:700;margin:6px 0">' + esc(m.emoji) + " " + esc(m.title) + "</div>" +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (done
          ? '<span style="font-size:14px;color:#4ade80;font-weight:800">✅ 미션 달성 완료!</span>'
          : '<a class="ksp-btn" href="' + esc(absUrl(m.url)) + '">바로 도전하기 👉</a>' +
            (m.stage === 1 ? '<button type="button" class="ksp-btn gold" id="kspToggleMiniBtn">⚡ 10초 미니게임으로 바로 깨기</button>' : "")) +
        "  </div>" +
        (m.stage === 1 && !done ? '<div id="kspMiniSlot"></div>' : "") +
        "</div>";
    });

    html +=
      '<div class="ksp-card" style="text-align:center;border-style:dashed">' +
      '  <div style="font-size:14px;font-weight:800">🎁 3단 콤보 올클리어 보너스: +300 SC · +180 XP · +20 ✨가루</div>' +
      '  <div style="font-size:13px;color:#94a3b8;margin-top:3px">' +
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
      { label: "가족방", desc: "머리 식히기 좋은 무료 웹게임 모음집 공유해요 🍿" },
      { label: "게임방", desc: "K-스낵게임즈 랭킹전 같이 뛰실 분! 보너스 코인 받고 시작" },
      { label: "동아리", desc: "단톡방 내기하기 딱 좋은 5분 컷 미니게임 천국 ⚡" }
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
      resultsHtml = '<div class="ksp-card" style="border-color:rgba(250,204,21,.45);background:rgba(250,204,21,.07)">' +
        '<div style="font-size:13px;font-weight:800;color:#ffc24d;margin-bottom:8px">✨ 최근 황금 티켓 뽑기 결과</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">';
      lastShareResults.forEach(function (r) {
        var tierColor = r.tier === "SSR" ? "#f43f5e" : r.tier === "SR" ? "#c084fc" : r.tier === "R" ? "#38bdf8" : "#94a3b8";
        resultsHtml +=
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border-radius:8px;background:rgba(15,23,42,.45)">' +
          '  <div style="display:flex;align-items:center;gap:8px;min-width:0">' +
          '    <span style="font-size:11px;font-weight:900;padding:2px 6px;border-radius:6px;color:#fff;background:' + tierColor + '">' + esc(r.tier) + '</span>' +
          '    <span style="font-size:14px;font-weight:800">' + esc(r.emoji) + ' ' + esc(r.name) + '</span>' +
          '  </div>' +
          '  <span style="font-size:12px;color:#cbd5e1;white-space:nowrap">' + esc(r.desc) + '</span>' +
          '</div>';
      });
      resultsHtml += "</div></div>";
    }

    var html =
      '<div class="ksp-card" style="border-color:rgba(254,229,0,.4);background:linear-gradient(135deg,rgba(254,229,0,.09),rgba(99,102,241,.08))">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '    <div>' +
      '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
      '        <span style="font-size:16px;font-weight:900">💬 1단계 · 카톡방 공유 보상 (최대 10방/일)</span>' +
      (s.isHotTime
        ? '<span class="ksp-pill-tag" style="color:#f43f5e;background:rgba(244,63,94,.16);border-color:rgba(244,63,94,.5)">🔥 핫타임 2배 적용 중!</span>'
        : '<span class="ksp-pill-tag" style="color:#94a3b8">평일 12:00~13:30 · 18:00~20:00 2배</span>') +
      '      </div>' +
      '      <div style="font-size:12.5px;color:#cbd5e1;margin-top:3px">1회 공유마다 <strong style="color:#ffc24d">+1,500점 · 🎟️티켓 +1 · +50 SC</strong> + <strong style="color:#38bdf8">1시간 랭킹점수 +30% 부스터!</strong></div>' +
      (s.shareBoostRemainMin > 0
        ? '<div style="font-size:12px;color:#4ade80;font-weight:800;margin-top:3px">⚡ 랭킹 점수 +30% 부스터 활성 중 (' + s.shareBoostRemainMin + '분 남음)</div>'
        : '') +
      '    </div>' +
      '    <span class="ksp-pill-tag" style="color:#FEE500;background:rgba(254,229,0,.14);border-color:rgba(254,229,0,.45);font-size:13px">오늘 ' + s.todayCount + ' / ' + s.maxCount + '회</span>' +
      '  </div>' +
      '  <div style="height:10px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden;margin:10px 0 8px">' +
      '    <div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#FEE500,#f59e0b);transition:width .25s ease"></div>' +
      '  </div>' +
      '  <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;margin-bottom:10px">' +
      '    <span class="ksp-pill-tag" style="color:' + (s.todayCount >= 3 ? "#4ade80" : "#94a3b8") + ';border-color:' + (s.todayCount >= 3 ? "rgba(74,222,128,.45)" : "rgba(148,163,184,.25)") + '">' + (s.todayCount >= 3 ? "✓ " : "") + '3회: +1,500점·✨15</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.todayCount >= 5 ? "#4ade80" : "#94a3b8") + ';border-color:' + (s.todayCount >= 5 ? "rgba(74,222,128,.45)" : "rgba(148,163,184,.25)") + '">' + (s.todayCount >= 5 ? "✓ " : "") + '5회: +3,000점·🎟️+1</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.todayCount >= 10 ? "#4ade80" : "#94a3b8") + ';border-color:' + (s.todayCount >= 10 ? "rgba(74,222,128,.45)" : "rgba(148,163,184,.25)") + '">' + (s.todayCount >= 10 ? "✓ " : "") + '10회 완주: +10,000점·🎟️+2·칭호</span>' +
      '  </div>' +
      '  <div style="font-size:12px;color:#94a3b8;margin-bottom:6px">보낼 카톡방 분위기 선택 (멘트 자동 맞춤):</div>' +
      '  <div class="ksp-filter-row" style="margin-bottom:10px">' +
      roomPresets.map(function (rp) {
        return '<button type="button" class="ksp-fbtn ' + (selectedShareRoom === rp.label ? "active" : "") + '" data-ksp-room="' + esc(rp.label) + '">#' + esc(rp.label) + "</button>";
      }).join("") +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" class="ksp-btn" id="kspDoKakaoShareBtn" style="background:#FEE500;color:#191919;font-weight:900" ' + (s.remaining <= 0 ? "disabled" : "") + '>' + (s.remaining > 0 ? "💬 카톡방에 공유하기 (남은 " + s.remaining + "회)" : "오늘 10/10 완주 완료 ✓") + "</button>" +
      '    <button type="button" class="ksp-btn sec" id="kspCopyRefLinkBtn">🔗 내 초대 링크 복사</button>' +
      '  </div>' +
      '</div>' +
      '<div class="ksp-card" style="border-color:rgba(56,189,248,.35);background:rgba(56,189,248,.06)">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
      '    <div>' +
      '      <div style="font-size:15px;font-weight:900">🤝 2단계 · 친구 유입 확정 보상 (일일 최대 10명)</div>' +
      '      <div style="font-size:12px;color:#cbd5e1">내 링크로 친구가 접속해 12초 이상 머물면 <strong style="color:#38bdf8">+5,000점 · 🎟️티켓 +1</strong> (친구도 웰컴 +200 SC + 🎁럭키박스!)</div>' +
      '    </div>' +
      '    <span class="ksp-pill-tag" style="color:#38bdf8;border-color:rgba(56,189,248,.45)">누적 유입 ' + s.totalReferrals + '명</span>' +
      '  </div>' +
      '  <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">' +
      '    <span class="ksp-pill-tag" style="color:' + (s.totalReferrals >= 3 ? "#4ade80" : "#94a3b8") + '">' + (s.totalReferrals >= 3 ? "✓ " : "") + '3명: 칭호 [단톡방 영업왕]</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.totalReferrals >= 5 ? "#4ade80" : "#94a3b8") + '">' + (s.totalReferrals >= 5 ? "✓ " : "") + '5명: SR확정권 +15,000점</span>' +
      '    <span class="ksp-pill-tag" style="color:' + (s.totalReferrals >= 10 ? "#4ade80" : "#94a3b8") + '">' + (s.totalReferrals >= 10 ? "✓ " : "") + '10명: 칭호 [K-스낵 앰배서더]</span>' +
      '  </div>' +
      '</div>' +
      '<div class="ksp-card">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      '    <div>' +
      '      <div style="font-size:16px;font-weight:900">🎟️ 황금 티켓 특별 뽑기</div>' +
      '      <div style="font-size:12.5px;color:#94a3b8">공유·가루 교환으로만 얻는 전용 뽑기! 한정 장착·테두리·대박 랭킹점수 획득</div>' +
      '    </div>' +
      '    <span class="ksp-pill-tag" style="color:#ffc24d;background:rgba(255,194,77,.14);border-color:rgba(255,194,77,.45);font-size:13px">보유 🎟️ ' + s.tickets + '장</span>' +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      '    <button type="button" class="ksp-btn gold" id="kspGacha1Btn" ' + (s.tickets < 1 ? "disabled" : "") + '>🎟️ 1회 뽑기 (1장)</button>' +
      '    <button type="button" class="ksp-btn" id="kspGacha5Btn" ' + (s.tickets < 5 ? "disabled" : "") + '>✨ 5연차 뽑기 · SR이상 1개 확정! (5장)</button>' +
      (s.guaranteedSrTickets > 0
        ? '<button type="button" class="ksp-btn" id="kspGachaSrBtn" style="background:linear-gradient(135deg,#f43f5e,#c084fc);color:#fff">🌟 SR이상 확정 무료 뽑기 (' + s.guaranteedSrTickets + '장)</button>'
        : '') +
      '  </div>' +
      '  <div style="font-size:11.5px;color:#94a3b8">확률: SSR 4% (전설 확성기·+30,000점) · SR 16% (황금네온 테두리·네잎클로버·부스터팩) · R 35% (스낵박스) · N 45% (응원 패키지)</div>' +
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
            title: "🍿 K-스낵게임즈 · " + currentPreset.label + " 초대장",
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
            showToast("🔗 내 초대 링크가 복사되었습니다! 카톡방에 붙여넣기 해보세요.");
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
    var html =
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '  <div><div style="font-size:15px;font-weight:800">🏷️ 칭호 도감 (' + unlockedCount + " / " + totalCount + " 해금)</div>" +
      '  <div style="font-size:13px;color:#94a3b8">로그인 없이 플레이 기록으로 자동 해금 · 장착 시 패시브 버프 적용</div></div>' +
      '  <span class="ksp-pill-tag" style="color:#ffc24d;background:rgba(255,194,77,.15);border-color:rgba(255,194,77,.45)">장착 중: ' + esc(p.badgeEmoji) + " " + esc(p.title) + "</span>" +
      "</div>" +
      '<div class="ksp-filter-row">' +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "all" ? "active" : "") + '" data-tfilter="all">전체 (' + totalCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "unlocked" ? "active" : "") + '" data-tfilter="unlocked">해금됨 (' + unlockedCount + ")</button>" +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "achievement" ? "active" : "") + '" data-tfilter="achievement">업적 칭호</button>"' +
      '  <button type="button" class="ksp-fbtn ' + (titleFilter === "level" ? "active" : "") + '" data-tfilter="level">레벨 칭호</button>' +
      "</div>";

    var list = p.titleCatalog.filter(function (t) {
      if (titleFilter === "unlocked") return t.unlocked;
      if (titleFilter === "achievement" || titleFilter === "level") return t.category === titleFilter;
      return true;
    });

    list.forEach(function (t) {
      html +=
        '<div class="ksp-card ' + (t.equipped ? "done" : (!t.unlocked ? "locked" : "")) + '" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
        '  <div style="min-width:0">' +
        '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
        renderRarityBadge(t.rarity) +
        '      <strong style="font-size:15px">' + esc(t.emoji) + " " + esc(t.name) + "</strong>" +
        "    </div>" +
        '    <div style="font-size:13px;color:#cbd5e1;margin-top:3px">효과: <strong style="color:#ffc24d">' + esc(t.bonusText) + "</strong></div>" +
        '    <div style="font-size:12.5px;color:#94a3b8;margin-top:2px">조건: ' + esc(t.conditionText) + "</div>" +
        "  </div>" +
        (t.equipped
          ? '<span style="font-size:13px;font-weight:800;color:#4ade80;white-space:nowrap">장착 중 ✓</span>'
          : (t.unlocked
            ? '<button type="button" class="ksp-btn gold" data-equip-title="' + esc(t.id) + '">장착</button>'
            : '<span style="font-size:13px;color:#64748b;white-space:nowrap">🔒 미해금</span>')) +
        "</div>";
    });

    body.innerHTML = html;

    Array.prototype.forEach.call(body.querySelectorAll("[data-tfilter]"), function (btn) {
      btn.addEventListener("click", function () {
        titleFilter = btn.getAttribute("data-tfilter");
        renderModalContent();
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll("[data-equip-title]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = equipTitle(btn.getAttribute("data-equip-title"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
  }

  function renderInventoryTab(body, p) {
    var bonuses = p.activeBonuses;
    var html =
      '<div class="ksp-card">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '    <div style="font-size:15px;font-weight:800">🎒 내 스낵 가방 & 장착 슬롯</div>' +
      '    <div style="font-size:13px;color:#ffc24d;font-weight:800">✨ 스낵 가루: ' + p.fragments + ' · 총 버프: SC +' + bonuses.scPct + '% / XP +' + bonuses.xpPct + '%</div>' +
      "  </div>" +
      '  <div style="font-size:13px;color:#94a3b8;margin-top:4px">' +
      (p.xpBoostCharges > 0 ? "🚀 XP 2배 부스터 <strong>" + p.xpBoostCharges + "회</strong> 활성 · " : "") +
      (p.coinBoostCharges > 0 ? "🎫 코인 1.5배 티켓 <strong>" + p.coinBoostCharges + "회</strong> 활성 · " : "") +
      "장착 슬롯은 최대 2개까지 동시 적용됩니다." +
      "  </div>" +
      "</div>";

    html += '<div class="ksp-slot-grid">';
    for (var s = 0; s < 2; s++) {
      var eqId = p.equippedItems[s];
      var eqItem = eqId ? findItem(eqId) : null;
      if (eqItem) {
        var eqLv = p.itemLevels[eqId] || 0;
        var eff = getItemEffectiveBonus(eqItem, eqLv);
        html +=
          '<div class="ksp-slot filled">' +
          '  <div style="font-weight:800;color:#ffc24d">슬롯 ' + (s + 1) + ' · 장착 중</div>' +
          '  <div style="font-size:14px;font-weight:800;margin:3px 0">' + esc(eqItem.emoji) + " " + esc(eqItem.name) + (eqLv > 0 ? " +" + eqLv : "") + "</div>" +
          '  <div style="color:#cbd5e1">SC +' + eff.scPct + "% · XP +" + eff.xpPct + "%</div>" +
          "</div>";
      } else {
        html +=
          '<div class="ksp-slot">' +
          '  <div style="font-weight:700;color:#64748b">슬롯 ' + (s + 1) + " · 비어 있음</div>" +
          '  <div style="color:#64748b;margin-top:3px">보유한 부적/테두리를 장착하세요</div>' +
          "</div>";
      }
    }
    html += "</div>";

    var ownedItems = SHOP_ITEMS.filter(function (it) {
      return p.inventory[it.id] > 0;
    });

    if (ownedItems.length === 0) {
      html +=
        '<div class="ksp-card" style="text-align:center;padding:22px 14px">' +
        '  <div style="font-size:15px;font-weight:800;margin-bottom:6px">가방이 비어 있어요 🎒</div>' +
        '  <div style="font-size:13px;color:#94a3b8;margin-bottom:10px">스낵 상점에서 럭키박스, 부적, 테두리, 게임 특전을 구매해보세요!</div>' +
        '  <button type="button" class="ksp-btn gold" id="kspGoShopBtn">🛒 스낵 상점 가기</button>' +
        "</div>";
    } else {
      ownedItems.forEach(function (item) {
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
          '        <strong style="font-size:15px">' + esc(item.emoji) + " " + esc(item.name) + (lv > 0 ? " <span style='color:#ffc24d'>+" + lv + "</span>" : "") + "</strong>" +
          (item.consumable ? ' <span style="font-size:13px;color:#4ade80;font-weight:800">x' + qty + "</span>" : "") +
          "      </div>" +
          '      <div style="font-size:13px;color:#94a3b8;margin-top:3px">' + esc(item.desc) + "</div>" +
          (eff ? '<div style="font-size:13px;color:#ffc24d;margin-top:2px;font-weight:700">현재 장착 효과: SC +' + eff.scPct + "% · XP +" + eff.xpPct + "%</div>" : "") +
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
            html += '<span style="font-size:13px;color:#ffc24d;font-weight:800;align-self:center">MAX</span>';
          }
        }
        if (item.id === "snack_box" || item.id === "welcome_lucky_box" || item.id === "vault_shield" || item.id === "chaos_fever") {
          html += '<button type="button" class="ksp-btn gold" data-use-item="' + esc(item.id) + '">' + (item.id === "snack_box" || item.id === "welcome_lucky_box" ? "🎁 열기" : "⚡ 사용") + "</button>";
        }
        if (item.consumable) {
          html += '<button type="button" class="ksp-btn sec" data-salvage-item="' + esc(item.id) + '">✨ 분해</button>';
        }
        html += "</div></div></div>";
      });
    }

    body.innerHTML = html;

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

  function renderShopTab(body, p) {
    var html =
      '<div style="font-size:14px;color:#94a3b8;margin-bottom:8px">보유 코인: <strong style="color:#ffc24d">' + p.coins.toLocaleString() + ' SC</strong> · ✨ 가루: <strong style="color:#c084fc">' + p.fragments + '</strong> · 🎟️ 황금 티켓: <strong style="color:#FEE500">' + (p.shareTickets || 0) + '장</strong></div>' +
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-color:rgba(192,132,252,.4);background:rgba(192,132,252,.07)">' +
      '  <div><div style="font-size:14px;font-weight:800">🎟️ 가루 티켓 교환소 (가방 분해 연계)</div>' +
      '  <div style="font-size:12px;color:#cbd5e1">가방에서 아이템 분해로 모은 ✨가루 50개로 황금 티켓 1장을 제작할 수 있어요!</div></div>' +
      '  <button type="button" class="ksp-btn" id="kspFragToTicketBtn" ' + (p.fragments < 50 ? "disabled" : "") + '>✨50 → 🎟️1</button>' +
      '</div>' +
      '<div class="ksp-filter-row">' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "all" ? "active" : "") + '" data-sfilter="all">전체</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "equip" ? "active" : "") + '" data-sfilter="equip">장착·부적</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "consumable" ? "active" : "") + '" data-sfilter="consumable">박스·부스터</button>' +
      '  <button type="button" class="ksp-fbtn ' + (shopFilter === "game" ? "active" : "") + '" data-sfilter="game">게임 특전</button>' +
      "</div>";

    var items = SHOP_ITEMS.filter(function (it) {
      return !it.shareOnly && (shopFilter === "all" || it.category === shopFilter);
    });

    items.forEach(function (item) {
      var owned = "";
      if (item.id === "xp_booster") owned = p.xpBoostCharges > 0 ? p.xpBoostCharges + "회 남음" : "";
      else if (item.id === "coin_booster") owned = p.coinBoostCharges > 0 ? p.coinBoostCharges + "회 남음" : "";
      else if (p.inventory[item.id]) owned = item.consumable ? p.inventory[item.id] + "개 보유" : "보유 중 ✓";

      var disabled = !item.consumable && p.inventory[item.id];
      html +=
        '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
        '  <div style="min-width:0">' +
        '    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:13px;color:#ffc24d;font-weight:700">' +
        renderRarityBadge(item.rarity || "common") +
        "      <span>" + esc(item.gameTitle) + "</span>" +
        (owned ? " · <span style='color:#4ade80'>" + esc(owned) + "</span>" : "") +
        "    </div>" +
        '    <div style="font-size:15px;font-weight:800;margin:3px 0">' + esc(item.emoji) + " " + esc(item.name) + "</div>" +
        '    <div style="font-size:13px;color:#94a3b8">' + esc(item.desc) + "</div>" +
        "  </div>" +
        '  <button type="button" class="ksp-btn ' + (disabled ? "sec" : "gold") + '" data-ksp-buy="' + esc(item.id) + '" ' + (disabled ? "disabled" : "") + ">" + (disabled ? "보유 중" : item.price + " SC") + "</button>" +
        "</div>";
    });
    body.innerHTML = html;

    var fragTicketBtn = document.getElementById("kspFragToTicketBtn");
    if (fragTicketBtn) {
      fragTicketBtn.addEventListener("click", function () {
        exchangeFragmentsForTicket();
        renderModalContent();
      });
    }
    Array.prototype.forEach.call(body.querySelectorAll("[data-sfilter]"), function (btn) {
      btn.addEventListener("click", function () {
        shopFilter = btn.getAttribute("data-sfilter");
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
      slot.innerHTML = '<div class="ksp-mini-box"><div style="font-size:14px;font-weight:700">⏱️ 7.77초 맞추기! (오차 ±0.25초 이내 성공)</div><div id="kspSwDisplay" style="font-size:24px;font-weight:900;margin:6px 0;color:#ffc24d">0.00초</div><button type="button" id="kspSwBtn" class="ksp-btn gold">시작하기</button></div>';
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

  var rankingScope = "alltime";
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
    var topSlice = board.list.slice(0, 20);
    var meInTop = topSlice.some(function (x) { return x.isMe; });
    var meRow = board.list[board.myRank - 1];
    var pct = board.totalCount > 1 ? Math.max(1, Math.round((board.myRank / board.totalCount) * 100)) : 100;
    var scopeTitle = rankingScope === "alltime" ? "전체 누적 랭킹" : (rankingScope === "game" ? "게임별 랭킹" : "오늘의 통합 랭킹");

    var html =
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">' +
      '  <button type="button" class="ksp-btn ' + (rankingScope === "alltime" ? "" : "sec") + '" data-rank-scope="alltime">👑 누적 랭킹</button>' +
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
      html += '    <span style="font-size:14px;font-weight:700;color:#cbd5e1">📆 자정(00:00 KST) 마감 스냅샷</span>';
      if (dates.length > 0) {
        html += '    <select id="kspRankDateSelect" class="ksp-input" style="max-width:180px;padding:6px 10px">';
        dates.forEach(function (d) {
          html += '<option value="' + esc(d) + '"' + (d === rankingHistoryDate ? " selected" : "") + '>' + esc(d) + " 마감</option>";
        });
        html += "    </select>";
      }
      html += "  </div>";
      html += '  <div style="font-size:13px;color:#94a3b8">매일 한국시간 00:00:00 정각에 전일 통합 랭킹이 자동 스냅샷으로 보존됩니다.</div>';
      html += "</div>";

      html += '<div class="ksp-card" style="padding:6px 10px">';
      if (dates.length === 0) {
        html += '<div style="text-align:center;padding:18px;font-size:14px;color:#94a3b8">아직 자정(00:00) 마감 스냅샷이 없습니다. 오늘 자정이 지나면 첫 기록이 저장됩니다!</div>';
      } else if (!snap) {
        html += '<div style="text-align:center;padding:18px;font-size:14px;color:#94a3b8">⏳ ' + esc(rankingHistoryDate) + ' 스냅샷 불러오는 중…</div>';
      } else if (!Array.isArray(snap.rankers) || snap.rankers.length === 0) {
        html += '<div style="text-align:center;padding:18px;font-size:14px;color:#94a3b8">해당 날짜에 등록된 기록이 없습니다.</div>';
      } else {
        html += '<div style="font-size:13px;color:#38bdf8;padding:4px 6px 8px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:4px">📸 ' + esc(snap.dateKst) + ' 최종 순위 (총 ' + (snap.totalCount || snap.rankers.length) + '명 참여)</div>';
        snap.rankers.slice(0, 30).forEach(function (r, idx) {
          var isMeSnap = (r.playerId && r.playerId === loadState().playerId);
          html +=
            '<div class="ksp-rank-row ' + (isMeSnap ? "me" : "") + '">' +
            '  <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>' + rankMedal(idx + 1) + "</strong> " + esc(r.emoji || "🐣") + " <span style=\"color:#94a3b8;font-size:13px\">[Lv." + (r.level || 1) + " " + esc(r.title || "뽀시래기") + "]</span> " + esc(r.nickname || "익명 스낵러") + (isMeSnap ? " (나)" : "") + "</span>" +
            '  <strong style="color:#ffc24d;flex:none">' + (Number(r.score) || 0).toLocaleString() + "점</strong>" +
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
      html += '    <span style="font-size:14px;font-weight:700;color:#cbd5e1;white-space:nowrap">종목 선택</span>';
      html += '    <select id="kspRankGameSelect" class="ksp-input" style="max-width:260px;padding:6px 10px">';
      gameKeys.forEach(function (gId) {
        var g = GAME_CATALOG[gId];
        html += '<option value="' + esc(gId) + '"' + (gId === rankingGameId ? " selected" : "") + '>' + esc(g.emoji + " " + g.title + " (×" + g.difficulty + ")") + "</option>";
      });
      html += "    </select>";
      html += "  </div>";
      if (selG) {
        html += '  <div style="font-size:13px;color:#94a3b8;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">';
        html += '    <span>⚖️ 난이도: <strong style="color:#ffc24d">' + esc(selG.diffLabel) + ' (×' + selG.difficulty + ')</strong></span>';
        html += '    <span>오늘 랭킹 반영: <strong style="color:#38bdf8">' + usedRp.toLocaleString() + ' / ' + selG.dailyRpCap.toLocaleString() + ' RP</strong></span>';
        html += "  </div>";
      }
      html += "</div>";
    } else {
      var activePageId = resolveGameId();
      var activeG = activePageId !== "portal" ? GAME_CATALOG[activePageId] : null;
      html += '<div class="ksp-card" style="padding:8px 10px;font-size:13px;color:#94a3b8;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">';
      html += '  <span>⚖️ <strong style="color:#cbd5e1">공정 랭킹</strong>: 게임 난이도(×1.0~2.2) · 실제 플레이 시간 · 성과 점수 통합 반영</span>';
      if (activeG) {
        var curUsed = (p.dailyGameRp && p.dailyGameRp[activePageId]) || 0;
        html += '  <span>현재 종목: <strong style="color:#ffc24d">' + esc(activeG.emoji) + ' ' + curUsed + '/' + activeG.dailyRpCap + ' RP</strong></span>';
      }
      html += "</div>";
    }

    var myTier = getSkillTier(board.myScore);
    var nextTierObj = null;
    for (var ti = 0; ti < LOL_TIERS.length; ti++) {
      if (LOL_TIERS[ti].id === myTier.id) {
        nextTierObj = LOL_TIERS[ti + 1] || null;
        break;
      }
    }
    var nextTierText = nextTierObj
      ? (" · 다음 티어 [" + nextTierObj.name + "]까지 +" + Math.max(0, nextTierObj.minScore - board.myScore).toLocaleString() + "점")
      : " · 최고 티어 달성!";
    var gapText = board.myRank === 1
      ? "🏆 현재 1위!"
      : ("다음 순위까지 +" + board.nextGap.toLocaleString() + "점");

    html +=
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '  <div>' +
      '    <div style="font-size:15px;font-weight:800">내 ' + scopeTitle + ': ' + renderTierBadge(board.myScore) + ' <span style="color:#ffc24d">' + board.myRank + '위</span> / ' + board.totalCount + '명 <span style="font-size:13px;color:#38bdf8">(상위 ' + pct + '%)</span></div>' +
      '    <div style="font-size:13px;color:#94a3b8">' + (board.isLive ? "🟢 실시간 서버 집계" : "⏳ 실시간 데이터 연결 중") + ' · 내 점수 ' + board.myScore.toLocaleString() + '점 · ' + gapText + nextTierText + "</div>" +
      "  </div>" +
      '  <button type="button" class="ksp-btn" id="kspCopyChallengeBtn">⚔️ 도전장 보내기</button>' +
      "</div>";

    var tierBuckets = {};
    LOL_TIERS.forEach(function (t) { tierBuckets[t.id] = []; });
    board.list.forEach(function (r) {
      var t = getSkillTier(r.score);
      if (tierBuckets[t.id]) tierBuckets[t.id].push(r);
    });

    html += '<div class="ksp-filter-row" style="margin-bottom:8px">';
    html += '<button type="button" class="ksp-fbtn ' + (rankingTierFilter === "all" ? "active" : "") + '" data-rtier="all">전체 티어 (' + board.list.length + ')</button>';
    for (var fi = LOL_TIERS.length - 1; fi >= 0; fi--) {
      var ft = LOL_TIERS[fi];
      var cnt = tierBuckets[ft.id].length;
      html += '<button type="button" class="ksp-fbtn ' + (rankingTierFilter === ft.id ? "active" : "") + '" data-rtier="' + esc(ft.id) + '" style="' + (rankingTierFilter === ft.id ? "" : "color:" + ft.color) + '">' + esc(ft.name) + ' (' + cnt + ')</button>';
    }
    html += '</div>';

    var renderRankRowHtml = function (r) {
      var timeStr = r.at ? formatTimeAgo(r.at) : "";
      return (
        '<div class="ksp-rank-row ' + (r.isMe ? "me" : "") + '">' +
        '  <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>' + rankMedal(r.rank) + "</strong> " + esc(r.emoji) + " " + renderTierBadge(r.score) + " <span style=\"color:#94a3b8;font-size:13px\">[" + esc(r.title) + "]</span> " + esc(r.nickname) + (r.isMe ? " (나)" : "") + "</span>" +
        '  <span style="flex:none;display:flex;align-items:center;gap:8px">' +
        (timeStr ? '<span style="font-size:12px;color:#64748b">' + timeStr + "</span>" : "") +
        '    <strong style="color:#ffc24d">' + r.score.toLocaleString() + "점</strong>" +
        "  </span>" +
        "</div>"
      );
    };

    if (board.list.length === 0) {
      html += '<div class="ksp-card" style="padding:6px 10px"><div style="text-align:center;padding:16px;font-size:14px;color:#94a3b8">아직 등록된 기록이 없습니다. 첫 번째 랭커가 되어보세요!</div></div>';
    } else if (rankingTierFilter === "all") {
      var renderedAnyTier = false;
      for (var gi = LOL_TIERS.length - 1; gi >= 0; gi--) {
        var gt = LOL_TIERS[gi];
        var rows = tierBuckets[gt.id];
        if (!rows || rows.length === 0) continue;
        renderedAnyTier = true;
        html += '<div class="ksp-card" style="padding:8px 10px;margin-bottom:8px;border-color:' + gt.border + '">';
        html += '  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,.08)">';
        html += '    <span style="display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:900;color:' + gt.color + '">' + renderTierBadge(gt.minScore) + ' <span>' + esc(gt.name) + ' 티어</span></span>';
        html += '    <span style="font-size:13px;color:#94a3b8">' + gt.minScore.toLocaleString() + '점+ · ' + rows.length + '명</span>';
        html += '  </div>';
        rows.slice(0, 10).forEach(function (r) {
          html += renderRankRowHtml(r);
        });
        if (rows.length > 10) {
          html += '<div style="text-align:center;font-size:13px;color:#64748b;padding:4px">외 ' + (rows.length - 10) + '명 (상단 티어 필터에서 전체 보기)</div>';
        }
        html += '</div>';
      }
      if (!renderedAnyTier) {
        html += '<div class="ksp-card" style="padding:16px;text-align:center;font-size:14px;color:#94a3b8">표시할 티어 기록이 없습니다.</div>';
      }
    } else {
      var selTierObj = LOL_TIERS.filter(function (t) { return t.id === rankingTierFilter; })[0] || myTier;
      var filteredRows = tierBuckets[selTierObj.id] || [];
      html += '<div class="ksp-card" style="padding:8px 10px;border-color:' + selTierObj.border + '">';
      html += '  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,.08)">';
      html += '    <span style="font-size:14px;font-weight:900;color:' + selTierObj.color + '">' + esc(selTierObj.name) + ' 티어 랭킹</span>';
      html += '    <span style="font-size:13px;color:#94a3b8">' + selTierObj.minScore.toLocaleString() + '점+ · ' + filteredRows.length + '명</span>';
      html += '  </div>';
      if (filteredRows.length === 0) {
        html += '<div style="text-align:center;padding:16px;font-size:14px;color:#94a3b8">현재 이 티어에 속한 랭커가 없습니다.</div>';
      } else {
        filteredRows.forEach(function (r) {
          html += renderRankRowHtml(r);
        });
      }
      html += '</div>';
    }
    body.innerHTML = html;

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
      '  <div style="font-size:13px;color:#94a3b8;margin-bottom:8px">칭호·아이템·강화 상태까지 모두 포함됩니다. 기기를 바꿀 때 사용하세요.</div>' +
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
    buyItem: buyItem,
    toggleEquipItem: toggleEquipItem,
    upgradeItem: upgradeItem,
    useInventoryItem: useInventoryItem,
    salvageItem: salvageItem,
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
