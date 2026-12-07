/*!
 * K-스낵게임즈 통합 스낵 패스 & 챌린지 SDK (ksnack-pass.js)
 * - 서버리스(localStorage + URL 파라미터) 기반 통합 프로필/레벨/코인/상점/세이브코드
 * - KST 자정 기준 '오늘의 스낵 챌린지' 3단 콤보 + 10초 워밍업 미니게임
 * - KST 시드 50인 가상 라이벌 + URL 도전장 대전 + 초경량 실시간 전광판 연동
 */
(function () {
  if (window.KSnackPass) return;

  var PORTAL = "https://ksnackgames.com";
  var STORAGE_PASS = "ksnack_pass_v1";
  var STORAGE_PLAYED = "ksnack_played_games";
  var SESSION_CHALLENGE = "ksnack_active_challenge_v1";
  var BOARD_ENDPOINT = (location.hostname === "ksnackgames.com" ? "" : PORTAL) + "/api/snack-board";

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

  var SHOP_ITEMS = [
    {
      id: "life_chaebol",
      gameId: "korea-life-sim",
      gameTitle: "대한민국 인생 시뮬레이터",
      name: "재벌가 숨겨진 막내아들 스타트 카드",
      desc: "인생 시뮬레이터 시작 시 금수저 특전 버프 활성화",
      price: 500,
      emoji: "💎",
      consumable: false
    },
    {
      id: "life_lotto",
      gameId: "korea-life-sim",
      gameTitle: "대한민국 인생 시뮬레이터",
      name: "로또 2등 당첨금 보유 스타트",
      desc: "초기 자금 부스트로 0.1% 재벌 엔딩 확률 UP",
      price: 300,
      emoji: "🎟️",
      consumable: false
    },
    {
      id: "mbti_shield",
      gameId: "mbti-survival-game",
      gameTitle: "과몰입 성향 생존기",
      name: "사회화 가면 멘탈 방어권",
      desc: "MBTI 생존기에서 가면 선택 시 멘탈 소모 완화 특전",
      price: 200,
      emoji: "🎭",
      consumable: false
    },
    {
      id: "vault_shield",
      gameId: "vault-king",
      gameTitle: "방치하면 털린다!",
      name: "금고 절대 방어막 1회 충전",
      desc: "약탈 방어용 특수 보안막 아이템 보유 인증",
      price: 250,
      emoji: "🛡️",
      consumable: true
    },
    {
      id: "chaos_fever",
      gameId: "chaos-battle",
      gameTitle: "오늘도 한탕주의",
      name: "30초 속보 피버 부스터",
      desc: "카오스 배틀 3x3 벙커 방어 및 채굴 행운 부스트",
      price: 200,
      emoji: "⚡",
      consumable: true
    },
    {
      id: "xp_booster",
      gameId: "portal",
      gameTitle: "포털 공통",
      name: "스낵 XP 2배 부스터",
      desc: "구매 후 다음 5회 보상에서 스낵 경험치 2배 획득",
      price: 150,
      emoji: "🚀",
      consumable: true
    },
    {
      id: "profile_frame_gold",
      gameId: "portal",
      gameTitle: "포털 공통",
      name: "황금 스낵 VIP 테두리",
      desc: "마이 스낵룸 & 전광판 닉네임에 황금 테두리 장착",
      price: 600,
      emoji: "👑",
      consumable: false
    }
  ];

  var GAME_CATALOG = {
    "calculator": { title: "스낵 만능 웹 계산기", url: "/tools/calculator", emoji: "🧮", cat: "tool" },
    "char-counter": { title: "합격의 글자수 판독기", url: "/tools/char-counter", emoji: "✍️", cat: "tool" },
    "leave-calculator": { title: "K-직장인 생존 달력", url: "/tools/leave-calculator", emoji: "📅", cat: "tool" },
    "nbbang": { title: "N빵의 신 정산기", url: "/nbbang", emoji: "💸", cat: "tool" },
    "mbti-match": { title: "MBTI 썸/손절 판독기", url: "/tools/mbti-match", emoji: "💘", cat: "story" },
    "mbti-survival-game": { title: "과몰입 성향 생존기", url: "/mbti", emoji: "🧠", cat: "story" },
    "korea-life-sim": { title: "대한민국 인생 시뮬레이터", url: "/life", emoji: "🏢", cat: "story" },
    "balance-game": { title: "극한 밸런스 게임 500+", url: "/balance", emoji: "⚖️", cat: "story" },
    "kakao-luck-defense": { title: "단톡방 용병단: 5분 운빨 디펜스", url: "/defense", emoji: "🎲", cat: "hardcore" },
    "vault-king": { title: "방치하면 털린다! (금고의 제왕)", url: "/vault", emoji: "🏦", cat: "hardcore" },
    "chaos-battle": { title: "오늘도 한탕주의 : 카오스 배틀", url: "/chaos", emoji: "⚡", cat: "hardcore" },
    "trade-game": { title: "인간 지표 판독기 : K-모의 거래소", url: "/trade", emoji: "📈", cat: "hardcore" },
    "battery-run-game": { title: "5시 50분의 결재 도장", url: "/exit", emoji: " stamp", emojiReal: "🏃", cat: "hardcore" },
    "lunch-battle-game": { title: "점심의 제왕 : 런치 배틀", url: "/lunch", emoji: "🍱", cat: "hardcore" }
  };
  GAME_CATALOG["battery-run-game"].emoji = "🏃";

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

  function createDefaultState() {
    var legacyPlayed = getPlayedLegacy();
    return {
      v: 1,
      nickname: randomNickname(),
      xp: legacyPlayed.length * 25,
      coins: 150 + legacyPlayed.length * 30,
      streak: 1,
      lastCheckIn: "",
      totalScore: legacyPlayed.length * 350,
      playedGames: legacyPlayed,
      dailyPlayRewarded: {},
      inventory: {},
      xpBoostCharges: 0,
      highScores: {},
      missions: {
        date: "",
        done: [false, false, false],
        allClearClaimed: false
      },
      createdAt: Date.now()
    };
  }

  function loadState() {
    var today = getKstDateKey();
    var state;
    try {
      var raw = localStorage.getItem(STORAGE_PASS);
      state = raw ? JSON.parse(raw) : null;
    } catch (_) {
      state = null;
    }
    if (!state || typeof state !== "object") {
      state = createDefaultState();
    }
    if (!state.nickname) state.nickname = randomNickname();
    if (!Array.isArray(state.playedGames)) state.playedGames = getPlayedLegacy();
    if (!state.inventory || typeof state.inventory !== "object") state.inventory = {};
    if (!state.highScores || typeof state.highScores !== "object") state.highScores = {};
    if (!state.dailyPlayRewarded || typeof state.dailyPlayRewarded !== "object") state.dailyPlayRewarded = {};
    if (!state.missions || state.missions.date !== today) {
      state.missions = { date: today, done: [false, false, false], allClearClaimed: false };
      state.dailyPlayRewarded = {};
    }
    if (!Array.isArray(state.missions.done) || state.missions.done.length !== 3) {
      state.missions.done = [false, false, false];
    }
    return state;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_PASS, JSON.stringify(state));
      syncPlayedLegacy(state.playedGames);
    } catch (_) {}
    emitUpdate();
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
    var stage1Tools = ["calculator", "char-counter", "leave-calculator", "nbbang"];
    var stage2Stories = ["mbti-survival-game", "korea-life-sim", "mbti-match", "balance-game"];
    var stage3Hardcore = ["kakao-luck-defense", "vault-king", "chaos-battle", "trade-game", "battery-run-game", "lunch-battle-game"];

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
        tierLabel: "1단계 · 워밍업 (10초 컷)",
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
        tierLabel: "2단계 · 탐험 (스토리·심리)",
        title: "《" + s2Game.title + "》 플레이하고 결과 확인하기",
        rewardCoins: 100,
        rewardXp: 70,
        gameId: s2Id,
        url: s2Game.url,
        emoji: s2Game.emoji
      },
      {
        stage: 3,
        tierLabel: "3단계 · 하드코어 (액션·약탈·투자)",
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
    var lv = calcLevelInfo(st.xp || 0);
    var missions = getDailyMissions();
    var doneCount = st.missions.done.filter(Boolean).length;
    return {
      nickname: st.nickname,
      xp: st.xp || 0,
      level: lv.level,
      title: lv.title,
      badgeEmoji: lv.emoji,
      levelProgress: lv.progress,
      nextXp: lv.nextXp,
      coins: st.coins || 0,
      streak: st.streak || 1,
      lastCheckIn: st.lastCheckIn || "",
      checkedInToday: st.lastCheckIn === getKstDateKey(),
      totalScore: st.totalScore || 0,
      playedGames: st.playedGames || [],
      inventory: st.inventory || {},
      xpBoostCharges: st.xpBoostCharges || 0,
      highScores: st.highScores || {},
      missionsDone: st.missions.done,
      missionsDoneCount: doneCount,
      allClearClaimed: !!st.missions.allClearClaimed,
      dailyMissions: missions,
      todayKst: getKstDateKey(),
      hasVipFrame: !!(st.inventory && st.inventory.profile_frame_gold)
    };
  }

  function postBoardEvent(payload) {
    try {
      fetch(BOARD_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () {});
    } catch (_) {}
  }

  function addReward(opts) {
    opts = opts || {};
    var st = loadState();
    var prevLv = calcLevelInfo(st.xp || 0).level;
    var coins = Math.max(0, Math.round(opts.coins || 0));
    var xp = Math.max(0, Math.round(opts.xp || 0));
    var score = Math.max(0, Math.round(opts.score || 0));

    if (xp > 0 && st.xpBoostCharges > 0) {
      xp = xp * 2;
      st.xpBoostCharges -= 1;
    }

    st.coins = (st.coins || 0) + coins;
    st.xp = (st.xp || 0) + xp;
    st.totalScore = (st.totalScore || 0) + score + coins + xp;

    var nextLv = calcLevelInfo(st.xp);
    saveState(st);

    if (!opts.silent && (coins > 0 || xp > 0)) {
      var msg = (opts.reason ? opts.reason + " " : "") + "+" + coins + " SC · +" + xp + " XP";
      showToast(msg, opts.nextUrl || null, opts.nextLabel || null);
    }

    if (nextLv.level > prevLv) {
      setTimeout(function () {
        showToast("🎉 레벨 업! Lv." + nextLv.level + " [" + nextLv.emoji + " " + nextLv.title + "] 승급!");
      }, 650);
      postBoardEvent({
        nickname: st.nickname,
        level: nextLv.level,
        title: nextLv.title,
        gameId: opts.gameId || "portal",
        score: st.totalScore,
        eventType: "levelup",
        text: "[" + nextLv.emoji + " Lv." + nextLv.level + " " + nextLv.title + "] 승급 달성!"
      });
    }
    return getProfile();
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
    saveState(st);
    var bonus = 50 + Math.min(50, (st.streak - 1) * 10);
    addReward({
      coins: bonus,
      xp: 40,
      score: 120,
      reason: "📅 " + st.streak + "일 연속 출석 완료!",
      gameId: "portal"
    });
    return true;
  }

  function completeMissionStage(stageIndex, opts) {
    opts = opts || {};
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
      score: 300,
      reason: "🏆 " + (idx + 1) + "단계 미션 달성!",
      gameId: m.gameId,
      nextUrl: nextM ? absUrl(nextM.url) : null,
      nextLabel: nextM ? (nextM.stage + "단계 이동 👉") : null
    });

    if (st.missions.done.every(Boolean) && !st.missions.allClearClaimed) {
      st.missions.allClearClaimed = true;
      saveState(st);
      setTimeout(function () {
        addReward({
          coins: 300,
          xp: 180,
          score: 1000,
          reason: "🔥 오늘의 3단 콤보 올클리어 보너스!",
          gameId: "portal"
        });
        var prof = getProfile();
        postBoardEvent({
          nickname: prof.nickname,
          level: prof.level,
          title: prof.title,
          gameId: "portal",
          score: prof.totalScore,
          eventType: "allclear",
          text: "오늘의 스낵 챌린지 3단 콤보 올클리어! (+300 SC)"
        });
      }, 800);
    }
    return true;
  }

  function recordGamePlay(gameId, opts) {
    if (!gameId) return;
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

    if (typeof opts.score === "number" && opts.score > 0) {
      var prevBest = st.highScores[gameId] || 0;
      if (opts.score > prevBest) {
        st.highScores[gameId] = opts.score;
        var lv = calcLevelInfo(st.xp || 0);
        var gInfo = GAME_CATALOG[gameId] || { title: gameId };
        postBoardEvent({
          nickname: st.nickname,
          level: lv.level,
          title: lv.title,
          gameId: gameId,
          gameTitle: gInfo.title,
          score: opts.score,
          eventType: "highscore",
          text: "《" + gInfo.title + "》 " + opts.score.toLocaleString() + "점 신기록 달성!"
        });
      }
    }
    saveState(st);

    if (isFirstEver) {
      addReward({
        coins: 80,
        xp: 50,
        score: 250,
        reason: "🆕 첫 플레이 도감 해금!",
        gameId: gameId
      });
    } else if (!rewardedToday) {
      addReward({
        coins: 30,
        xp: 25,
        score: 100,
        reason: "🍿 오늘의 첫 플레이!",
        gameId: gameId,
        silent: !!opts.silent
      });
    }

    // Check daily missions match
    var missions = getDailyMissions();
    for (var i = 0; i < missions.length; i++) {
      if (missions[i].gameId === gameId && !st.missions.done[i]) {
        completeMissionStage(i + 1);
      }
    }
  }

  function buyItem(itemId) {
    var item = SHOP_ITEMS.find(function (x) { return x.id === itemId; });
    if (!item) return { ok: false, error: "존재하지 않는 아이템입니다." };
    var st = loadState();
    if (!item.consumable && st.inventory[itemId]) {
      return { ok: false, error: "이미 보유 중인 아이템입니다." };
    }
    if ((st.coins || 0) < item.price) {
      return { ok: false, error: "스낵 코인이 부족합니다! (필요: " + item.price + " SC)" };
    }
    st.coins -= item.price;
    if (itemId === "xp_booster") {
      st.xpBoostCharges = (st.xpBoostCharges || 0) + 5;
    } else {
      st.inventory[itemId] = (st.inventory[itemId] || 0) + 1;
    }
    saveState(st);
    showToast("🛒 [" + item.name + "] 구매 완료!");
    return { ok: true };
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

  // UTF-8 safe Base64url + FNV-1a checksum Save Code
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
      var parsed = JSON.parse(fromBase64Url(parts[1]));
      if (!parsed || typeof parsed !== "object" || typeof parsed.coins !== "number") {
        return { ok: false, error: "세이브 데이터 형식이 올바르지 않습니다." };
      }
      saveState(parsed);
      showToast("💾 세이브 데이터 복구 완료! (" + parsed.nickname + ")");
      return { ok: true, profile: getProfile() };
    } catch (_) {
      return { ok: false, error: "코드를 해독하지 못했습니다." };
    }
  }

  // 50 Virtual Rivals seeded daily (KST YYYYMMDD)
  function getVirtualLeaderboard(gameId) {
    var seed = getKstSeedInt() + (gameId ? fnv1a(gameId).charCodeAt(0) : 0);
    var rng = mulberry32(seed);
    var prefixes = ["판교", "여의도", "신림동", "성수동", "강남역", "을지로", "홍대", "마곡", "분당", "잠실", "부산", "대전"];
    var roles = ["개발자", "막내", "백수", "디자이너", "PM", "부장님", "알바생", "취준생", "고인물", "자취생", "팀장님", "트레이더"];
    var st = loadState();
    var myScore = gameId && gameId !== "portal" ? (st.highScores[gameId] || 0) : (st.totalScore || 0);
    var myLv = calcLevelInfo(st.xp || 0);

    var list = [];
    for (var i = 0; i < 50; i++) {
      var nick = prefixes[Math.floor(rng() * prefixes.length)] + " " + roles[Math.floor(rng() * roles.length)] + " #" + Math.floor(10 + rng() * 89);
      var baseScore = Math.round(350 + Math.pow(rng(), 1.6) * 18500);
      var lvIdx = Math.min(LEVEL_TIERS.length - 1, Math.floor(rng() * 10));
      var tier = LEVEL_TIERS[lvIdx];
      list.push({
        isMe: false,
        nickname: nick,
        level: tier.lv,
        title: tier.title,
        emoji: tier.emoji,
        score: baseScore
      });
    }

    list.push({
      isMe: true,
      nickname: st.nickname,
      level: myLv.level,
      title: myLv.title,
      emoji: myLv.emoji,
      score: myScore
    });

    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.isMe ? -1 : 1;
    });

    var myRank = 1;
    for (var j = 0; j < list.length; j++) {
      list[j].rank = j + 1;
      if (list[j].isMe) myRank = j + 1;
    }
    return { list: list, myRank: myRank, totalCount: list.length, myScore: myScore };
  }

  function absUrl(path) {
    if (!path) return PORTAL + "/";
    if (/^https?:\/\//.test(path)) return path;
    return (location.hostname === "ksnackgames.com" ? "" : PORTAL) + path;
  }

  function createChallengeUrl(gameId, score) {
    var st = loadState();
    var targetGame = gameId && GAME_CATALOG[gameId] ? gameId : "portal";
    var targetPath = targetGame === "portal" ? "/" : GAME_CATALOG[targetGame].url;
    var s = typeof score === "number" ? score : (targetGame === "portal" ? st.totalScore : (st.highScores[targetGame] || st.totalScore || 1200));
    var url = PORTAL + targetPath + "?challenger=" + encodeURIComponent(st.nickname) + "&score=" + encodeURIComponent(s) + "&game=" + encodeURIComponent(targetGame);
    return url;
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
    ".ksp-hud-pill{position:fixed;right:16px;bottom:16px;z-index:9990;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:rgba(15,19,30,.92);backdrop-filter:blur(12px);border:1px solid rgba(255,194,77,.45);color:#f8fafc;font-family:Pretendard,-apple-system,sans-serif;font-size:12px;font-weight:700;box-shadow:0 10px 28px rgba(0,0,0,.45);cursor:pointer;transition:transform .16s,border-color .16s}" +
    ".ksp-hud-pill:hover{transform:translateY(-2px);border-color:#ffc24d}" +
    ".ksp-hud-pill.is-vip{border-color:#ffd700;box-shadow:0 0 18px rgba(255,215,0,.35)}" +
    ".ksp-coin{color:#ffc24d;font-weight:800}" +
    ".ksp-sep{opacity:.35}" +
    ".ksp-toast{position:fixed;top:18px;left:50%;transform:translateX(-50%) translateY(-120%);z-index:10020;display:flex;align-items:center;gap:10px;padding:11px 16px;border-radius:14px;background:linear-gradient(135deg,#192033,#0f131f);border:1px solid rgba(255,194,77,.65);color:#fff;font-family:Pretendard,-apple-system,sans-serif;font-size:13px;font-weight:700;box-shadow:0 14px 36px rgba(0,0,0,.55);transition:transform .28s cubic-bezier(.2,.9,.3,1);max-width:92vw}" +
    ".ksp-toast.show{transform:translateX(-50%) translateY(0)}" +
    ".ksp-toast-btn{background:#ffc24d;color:#111;border:none;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;text-decoration:none}" +
    ".ksp-banner{position:sticky;top:0;z-index:9980;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:8px 14px;background:linear-gradient(90deg,#7c2d12,#c2410c,#7c2d12);color:#fff;font-family:Pretendard,-apple-system,sans-serif;font-size:12px;font-weight:700;border-bottom:1px solid rgba(255,255,255,.2)}" +
    ".ksp-banner-btn{background:#fff;color:#9a3412;border:none;border-radius:999px;padding:3px 10px;font-size:11px;font-weight:800;cursor:pointer}" +
    ".ksp-banner-close{background:transparent;border:none;color:#fed7aa;font-size:15px;cursor:pointer;padding:0 4px}" +
    ".ksp-modal-bg{position:fixed;inset:0;z-index:10010;background:rgba(4,6,12,.76);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:14px;font-family:Pretendard,-apple-system,sans-serif}" +
    ".ksp-modal-bg.open{display:flex}" +
    ".ksp-modal{width:100%;max-width:560px;max-height:88vh;overflow:hidden;display:flex;flex-direction:column;border-radius:20px;background:#131722;border:1px solid rgba(255,255,255,.12);color:#f8fafc;box-shadow:0 24px 64px rgba(0,0,0,.65)}" +
    ".ksp-m-head{padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.08);display:flex;justify-content:space-between;align-items:center;gap:10px}" +
    ".ksp-m-profile{display:flex;align-items:center;gap:10px;min-width:0}" +
    ".ksp-m-badge{width:40px;height:40px;border-radius:12px;background:rgba(255,194,77,.15);border:1px solid rgba(255,194,77,.4);display:flex;align-items:center;justify-content:center;font-size:20px;flex:none}" +
    ".ksp-m-nick{font-size:15px;font-weight:800;display:flex;align-items:center;gap:6px;flex-wrap:wrap}" +
    ".ksp-m-sub{font-size:11px;color:#94a3b8;margin-top:2px}" +
    ".ksp-m-close{background:rgba(255,255,255,.08);border:none;color:#cbd5e1;width:32px;height:32px;border-radius:10px;font-size:16px;cursor:pointer;flex:none}" +
    ".ksp-tabs{display:flex;gap:4px;padding:8px 14px;background:#0e121b;border-bottom:1px solid rgba(255,255,255,.06);overflow-x:auto}" +
    ".ksp-tab{flex:1;padding:8px 10px;border-radius:10px;border:none;background:transparent;color:#94a3b8;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}" +
    ".ksp-tab.active{background:rgba(255,194,77,.16);color:#ffc24d}" +
    ".ksp-m-body{padding:16px 18px;overflow-y:auto;flex:1}" +
    ".ksp-card{padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);margin-bottom:10px}" +
    ".ksp-card.done{border-color:rgba(34,197,94,.45);background:rgba(34,197,94,.08)}" +
    ".ksp-btn{padding:8px 12px;border-radius:10px;border:none;background:#ff6b00;color:#fff;font-size:12px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px}" +
    ".ksp-btn.sec{background:rgba(255,255,255,.1);color:#f8fafc}" +
    ".ksp-btn.gold{background:#ffc24d;color:#111}" +
    ".ksp-btn:disabled{opacity:.45;cursor:not-allowed}" +
    ".ksp-mini-box{margin-top:10px;padding:12px;border-radius:12px;background:#0b0e14;border:1px dashed rgba(255,194,77,.4);text-align:center}" +
    ".ksp-mini-pad{padding:18px;border-radius:12px;background:#1e293b;color:#fff;font-weight:800;font-size:15px;cursor:pointer;user-select:none;margin:8px 0;transition:background .12s}" +
    ".ksp-mini-pad.ready{background:#16a34a}" +
    ".ksp-mini-pad.wait{background:#b91c1c}" +
    ".ksp-rank-row{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:10px;font-size:12px;border-bottom:1px solid rgba(255,255,255,.05)}" +
    ".ksp-rank-row.me{background:rgba(255,194,77,.14);border:1px solid rgba(255,194,77,.45);font-weight:800}" +
    ".ksp-input{width:100%;padding:10px 12px;border-radius:10px;background:#0b0e14;border:1px solid rgba(255,255,255,.15);color:#fff;font-size:12px;font-family:monospace}";

  function injectCss() {
    if (document.getElementById("ksp-style")) return;
    var s = document.createElement("style");
    s.id = "ksp-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var toastTimer = null;
  function showToast(text, nextUrl, nextLabel) {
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
      pill = document.createElement("button");
      pill.id = "ksp-hud-pill";
      pill.type = "button";
      pill.className = "ksp-hud-pill";
      pill.addEventListener("click", function () { openSnackRoom("missions"); });
      document.body.appendChild(pill);
    }
    pill.className = "ksp-hud-pill" + (p.hasVipFrame ? " is-vip" : "");
    pill.innerHTML =
      '<span>🎯 오늘의 미션 <strong>' + p.missionsDoneCount + '/3</strong></span>' +
      '<span class="ksp-sep">|</span>' +
      '<span class="ksp-coin">🪙 ' + p.coins.toLocaleString() + ' SC</span>' +
      '<span class="ksp-sep">|</span>' +
      '<span>' + esc(p.badgeEmoji) + ' Lv.' + p.level + '</span>';
  }

  var activeTab = "missions";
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

  function renderModalContent() {
    var bg = document.getElementById("ksp-modal-bg");
    if (!bg) return;
    var p = getProfile();
    bg.innerHTML =
      '<div class="ksp-modal">' +
      '  <div class="ksp-m-head">' +
      '    <div class="ksp-m-profile">' +
      '      <div class="ksp-m-badge">' + esc(p.badgeEmoji) + '</div>' +
      '      <div>' +
      '        <div class="ksp-m-nick"><span>' + esc(p.nickname) + '</span> <button type="button" class="ksp-btn sec" id="kspEditNickBtn" style="padding:2px 7px;font-size:10px">수정</button></div>' +
      '        <div class="ksp-m-sub">Lv.' + p.level + ' ' + esc(p.title) + ' · 🪙 ' + p.coins.toLocaleString() + ' SC · XP ' + p.xp + '/' + p.nextXp + '</div>' +
      '      </div>' +
      '    </div>' +
      '    <button type="button" class="ksp-m-close" id="kspModalClose">✕</button>' +
      '  </div>' +
      '  <div class="ksp-tabs">' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "missions" ? "active" : "") + '" data-ksp-tab="missions">🎯 3단 미션</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "shop" ? "active" : "") + '" data-ksp-tab="shop">🛒 스낵 상점</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "ranking" ? "active" : "") + '" data-ksp-tab="ranking">🏆 통합 랭킹</button>' +
      '    <button type="button" class="ksp-tab ' + (activeTab === "save" ? "active" : "") + '" data-ksp-tab="save">💾 세이브 코드</button>' +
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
    else if (activeTab === "shop") renderShopTab(body, p);
    else if (activeTab === "ranking") renderRankingTab(body, p);
    else renderSaveTab(body, p);
  }

  function renderMissionsTab(body, p) {
    var html =
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
      '  <div><div style="font-size:13px;font-weight:800">📅 오늘의 출석 체크 (' + p.streak + '일 연속)</div>' +
      '  <div style="font-size:11px;color:#94a3b8">매일 자정(KST) 초기화 · 연속 출석 시 보너스 코인!</div></div>' +
      '  <button type="button" class="ksp-btn gold" id="kspCheckInBtn" ' + (p.checkedInToday ? "disabled" : "") + ">" + (p.checkedInToday ? "출석 완료 ✓" : "+50 SC 받기") + "</button>" +
      "</div>";

    p.dailyMissions.forEach(function (m, idx) {
      var done = !!p.missionsDone[idx];
      html +=
        '<div class="ksp-card ' + (done ? "done" : "") + '">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '    <span style="font-size:11px;font-weight:800;color:' + (done ? "#4ade80" : "#ffc24d") + '">' + esc(m.tierLabel) + "</span>" +
        '    <span style="font-size:11px;font-weight:800;color:#ffc24d">+' + m.rewardCoins + " SC</span>" +
        "  </div>" +
        '  <div style="font-size:13px;font-weight:700;margin:6px 0">' + esc(m.emoji) + " " + esc(m.title) + "</div>" +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (done
          ? '<span style="font-size:12px;color:#4ade80;font-weight:800">✅ 미션 달성 완료!</span>'
          : '<a class="ksp-btn" href="' + esc(absUrl(m.url)) + '">바로 도전하기 👉</a>' +
            (m.stage === 1 ? '<button type="button" class="ksp-btn gold" id="kspToggleMiniBtn">⚡ 10초 미니게임으로 바로 깨기</button>' : "")) +
        "  </div>" +
        (m.stage === 1 && !done ? '<div id="kspMiniSlot"></div>' : "") +
        "</div>";
    });

    html +=
      '<div class="ksp-card" style="text-align:center;border-style:dashed">' +
      '  <div style="font-size:12px;font-weight:800">🎁 3단 콤보 올클리어 보너스: +300 SC & +180 XP</div>' +
      '  <div style="font-size:11px;color:#94a3b8;margin-top:3px">' +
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

  function mountWarmupMiniGame(slot, mode) {
    if (!slot) return;
    if (mode === "reaction") {
      var phase = "idle";
      var timer = null;
      var startAt = 0;
      slot.innerHTML = '<div class="ksp-mini-box"><div style="font-size:12px;font-weight:700">⚡ 초록색이 되면 즉시 클릭하세요! (목표: 280ms 이하)</div><div id="kspMiniPad" class="ksp-mini-pad">여기를 눌러 시작</div></div>';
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
      slot.innerHTML = '<div class="ksp-mini-box"><div style="font-size:12px;font-weight:700">⏱️ 7.77초 맞추기! (오차 ±0.25초 이내 성공)</div><div id="kspSwDisplay" style="font-size:24px;font-weight:900;margin:6px 0;color:#ffc24d">0.00초</div><button type="button" id="kspSwBtn" class="ksp-btn gold">시작하기</button></div>';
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

  function renderShopTab(body, p) {
    var html = '<div style="font-size:12px;color:#94a3b8;margin-bottom:10px">보유 코인: <strong style="color:#ffc24d">' + p.coins.toLocaleString() + ' SC</strong> · 구매한 특전은 브라우저에 영구 저장됩니다.</div>';
    SHOP_ITEMS.forEach(function (item) {
      var owned = item.id === "xp_booster" ? (p.xpBoostCharges > 0 ? p.xpBoostCharges + "회 남음" : "") : (p.inventory[item.id] ? (item.consumable ? p.inventory[item.id] + "개 보유" : "보유 중 ✓") : "");
      var disabled = !item.consumable && p.inventory[item.id];
      html +=
        '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
        '  <div style="min-width:0">' +
        '    <div style="font-size:11px;color:#ffc24d;font-weight:700">' + esc(item.gameTitle) + (owned ? " · <span style='color:#4ade80'>" + esc(owned) + "</span>" : "") + "</div>" +
        '    <div style="font-size:13px;font-weight:800;margin:2px 0">' + esc(item.emoji) + " " + esc(item.name) + "</div>" +
        '    <div style="font-size:11px;color:#94a3b8">' + esc(item.desc) + "</div>" +
        "  </div>" +
        '  <button type="button" class="ksp-btn ' + (disabled ? "sec" : "gold") + '" data-ksp-buy="' + esc(item.id) + '" ' + (disabled ? "disabled" : "") + ">" + (disabled ? "보유 중" : item.price + " SC") + "</button>" +
        "</div>";
    });
    body.innerHTML = html;
    Array.prototype.forEach.call(body.querySelectorAll("[data-ksp-buy]"), function (btn) {
      btn.addEventListener("click", function () {
        var res = buyItem(btn.getAttribute("data-ksp-buy"));
        if (!res.ok) showToast("⚠️ " + res.error);
        renderModalContent();
      });
    });
  }

  function renderRankingTab(body, p) {
    var board = getVirtualLeaderboard("portal");
    var topSlice = board.list.slice(0, 12);
    var meInTop = topSlice.some(function (x) { return x.isMe; });
    var meRow = board.list[board.myRank - 1];

    var html =
      '<div class="ksp-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
      '  <div><div style="font-size:13px;font-weight:800">내 오늘의 통합 순위: <span style="color:#ffc24d">' + board.myRank + '위</span> / ' + board.totalCount + '명</div>' +
      '  <div style="font-size:11px;color:#94a3b8">오늘의 50인 가상 라이벌 + 내 실제 기록 (' + board.myScore.toLocaleString() + '점)</div></div>' +
      '  <button type="button" class="ksp-btn" id="kspCopyChallengeBtn">⚔️ 내 순위로 도전장 보내기</button>' +
      "</div>";

    html += '<div class="ksp-card" style="padding:6px 10px">';
    topSlice.forEach(function (r) {
      html +=
        '<div class="ksp-rank-row ' + (r.isMe ? "me" : "") + '">' +
        '  <span><strong>#' + r.rank + "</strong> " + esc(r.emoji) + " [Lv." + r.level + "] " + esc(r.nickname) + (r.isMe ? " (나)" : "") + "</span>" +
        '  <span style="color:#ffc24d">' + r.score.toLocaleString() + "점</span>" +
        "</div>";
    });
    if (!meInTop && meRow) {
      html += '<div style="text-align:center;font-size:11px;color:#64748b;padding:4px">•••</div>';
      html +=
        '<div class="ksp-rank-row me">' +
        '  <span><strong>#' + meRow.rank + "</strong> " + esc(meRow.emoji) + " [Lv." + meRow.level + "] " + esc(meRow.nickname) + " (나)</span>" +
        '  <span style="color:#ffc24d">' + meRow.score.toLocaleString() + "점</span>" +
        "</div>";
    }
    html += "</div>";
    body.innerHTML = html;

    document.getElementById("kspCopyChallengeBtn").addEventListener("click", function () {
      var url = createChallengeUrl("portal", board.myScore);
      copyText(url, "⚔️ 도전장 링크 복사 완료! 단톡방에 붙여넣어 친구에게 도전하세요 (+50 SC)");
      addReward({ coins: 50, xp: 20, score: 50, reason: "⚔️ 도전장 공유 보너스!", silent: true });
    });
  }

  function renderSaveTab(body) {
    var code = exportSaveCode();
    var restoreUrl = PORTAL + "/?restore=" + encodeURIComponent(code);
    body.innerHTML =
      '<div class="ksp-card">' +
      '  <div style="font-size:13px;font-weight:800;margin-bottom:4px">📤 내 데이터 코드 백업 (무서버 저장)</div>' +
      '  <div style="font-size:11px;color:#94a3b8;margin-bottom:8px">카톡 인앱 브라우저에서 크롬/사파리로 옮기거나 기기를 바꿀 때 사용하세요.</div>' +
      '  <textarea class="ksp-input" rows="3" readonly id="kspExportArea">' + esc(code) + "</textarea>" +
      '  <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
      '    <button type="button" class="ksp-btn gold" id="kspCopyCodeBtn">📋 세이브 코드 복사</button>' +
      '    <button type="button" class="ksp-btn sec" id="kspCopyRestoreUrlBtn">🔗 원클릭 이전 링크 복사</button>' +
      "  </div>" +
      "</div>" +
      '<div class="ksp-card">' +
      '  <div style="font-size:13px;font-weight:800;margin-bottom:4px">📥 세이브 코드 불러오기</div>' +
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

  function init() {
    checkAutoRestoreFromUrl();
    renderChallengeBanner();
    renderHud();
  }

  window.KSnackPass = {
    getProfile: getProfile,
    setNickname: setNickname,
    addReward: addReward,
    checkInDaily: checkInDaily,
    completeMissionStage: completeMissionStage,
    recordGamePlay: recordGamePlay,
    getDailyMissions: getDailyMissions,
    getVirtualLeaderboard: getVirtualLeaderboard,
    createChallengeUrl: createChallengeUrl,
    getActiveChallenge: getActiveChallenge,
    buyItem: buyItem,
    hasItem: hasItem,
    consumeItem: consumeItem,
    exportSaveCode: exportSaveCode,
    importSaveCode: importSaveCode,
    openSnackRoom: openSnackRoom,
    closeSnackRoom: closeSnackRoom,
    showToast: showToast,
    SHOP_ITEMS: SHOP_ITEMS,
    GAME_CATALOG: GAME_CATALOG
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
