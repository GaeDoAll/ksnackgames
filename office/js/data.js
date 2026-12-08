// Game Data for 《대한민국 직장인 생존기 : 여의도에서 판교까지》

export const SECTORS = {
  pangyo: {
    id: 'pangyo',
    name: '판교 IT / 스타트업',
    badge: 'HIGH RISK · EXIT',
    subtitle: '영어 닉네임과 애자일의 탈을 쓴 무한 야근 지옥',
    description:
      '스톡옵션 대박으로 파이어족이 되거나, 런웨이가 0이 되어 공중분해되거나. 대표의 새벽 2시 슬랙이 일상인 곳.',
    baseSalary: 420, // 만원
    fixedExpense: 195, // 월세 + 학자금 + 용돈 + 경조사비
    startStats: { cash: 1200, sanity: 75, bossRep: 50, peerRep: 55, health: 75, sense: 55 },
    mechanicLabel: '회사 런웨이',
    mechanicKey: 'runway',
    mechanicInit: 65,
    ranks: ['주니어 매니저', '시니어 리드', 'C-Level 후보', '스톡옵션 엑시트 주주'],
    themeColor: '#38bdf8',
  },
  yeouido: {
    id: 'yeouido',
    name: '여의도 대기업 / 금융권',
    badge: 'POLITICS · TIER',
    subtitle: '맑은고딕 vs 휴먼명조로 3시간 회의하는 계파 전쟁',
    description:
      '연봉과 복지는 최상급이지만 숨 막히는 위계질서와 파벌 싸움. 본부장·상무·노조 중 줄을 잘 서야 살아남는다.',
    baseSalary: 560,
    fixedExpense: 250,
    startStats: { cash: 1800, sanity: 70, bossRep: 55, peerRep: 45, health: 70, sense: 60 },
    mechanicLabel: '파벌 신뢰도',
    mechanicKey: 'factionPower',
    mechanicInit: 50,
    ranks: ['김 사원', '김 대리', '김 차장', '여의도 상무이사'],
    themeColor: '#a855f7',
  },
  guro: {
    id: 'guro',
    name: '가산·구로 중소기업',
    badge: 'HARDCORE · SURVIVAL',
    subtitle: '1인 5역과 사장님 가족 경영의 극한 생존기',
    description:
      '탕비실 믹스커피 개수를 세는 이사님과 명절 스팸 세트. 회사 부도 전에 탈출하거나 비리 증거를 모아 노동청으로 역전하라.',
    baseSalary: 310,
    fixedExpense: 155,
    startStats: { cash: 800, sanity: 80, bossRep: 45, peerRep: 65, health: 75, sense: 65 },
    mechanicLabel: '비리 증거 / 심기',
    mechanicKey: 'evidence',
    mechanicInit: 20,
    ranks: ['신입 노예', '만능 대리', '실질적 에이스', '노동청 공익제보자'],
    themeColor: '#f59e0b',
  },
};

export const INNER_TRAITS = [
  { id: 'honest', name: '직진 본능', desc: '불합리한 걸 못 참는 솔직한 영혼', naturalMask: 'clear_eyed' },
  { id: 'ambition', name: '출세 야망가', desc: '수단과 방법을 가리지 않는 승진 지향', naturalMask: 'broker' },
  { id: 'craftsman', name: '워커홀릭 장인', desc: '일 자체의 완성도에서 쾌감을 느낌', naturalMask: 'pro' },
  { id: 'peaceful', name: '평화주의 예스맨', desc: '좋은 게 좋은 거라는 순응형', naturalMask: 'yesman' },
];

export const MASKS = {
  yesman: {
    id: 'yesman',
    name: '무한 긍정 예스맨',
    icon: '😊',
    tag: '상사 방어',
    desc: '상사 평판 +보정, 단 멘탈과 건강이 빠르게 깎인다.',
    crackPenalty: 14,
  },
  pro: {
    id: 'pro',
    name: '냉철한 일잘러',
    icon: '🧊',
    tag: '실무 효율',
    desc: '실무/기획 판정 확률 +12%, 동료와의 정서적 거리는 소폭 감소.',
    crackPenalty: 12,
  },
  clear_eyed: {
    id: 'clear_eyed',
    name: '눈치 없는 척하는 맑눈광',
    icon: '👁️',
    tag: '회피/광기',
    desc: '부당한 지시 회피 특화. 상사 의심 게이지가 살짝 오를 수 있다.',
    crackPenalty: 10,
  },
  broker: {
    id: 'broker',
    name: '사내 정치 브로커',
    icon: '🦊',
    tag: '정보/인맥',
    desc: '찌라시 정확도 및 인맥 보너스 증가. 실패 시 균열 급상승.',
    crackPenalty: 16,
  },
};

export const SKILL_TREES = {
  planning: {
    name: '문서 / 기획력',
    color: '#38bdf8',
    skills: [
      { id: 'slide_massage', name: '장표 마사지', desc: '빈약한 내용도 그럴듯한 도표로 포장' },
      { id: 'night_avatar', name: '야근의 화신', desc: '체력을 깎아 불가능한 마감을 돌파' },
      { id: 'logic_defense', name: '논리적 방어', desc: '임원 발언을 방패 삼아 수정 지시 철회' },
    ],
  },
  politics: {
    name: '정치 / 처세술',
    color: '#c084fc',
    skills: [
      { id: 'blame_shift', name: '책임 떠넘기기', desc: '프로젝트 실패 시 타 부서/동료로 화살 돌리기' },
      { id: 'boss_laugh', name: '부장님 개그 호응', desc: '영혼 없는 리액션으로 부장님 기분 상승' },
      { id: 'coffee_shuttle', name: '커피 사다 바치기', desc: '소액 지출로 상사 평판 안정화' },
    ],
  },
  craft: {
    name: '실무 / 전문성',
    color: '#34d399',
    skills: [
      { id: 'excel_macro', name: '엑셀 매크로', desc: '반복 업무 자동화로 AP/건강 절약' },
      { id: 'code_refactor', name: '코드 리팩토링', desc: '장애 확률 감소 및 기술 부채 청산' },
      { id: 'data_factbomb', name: '데이터 팩트폭격', desc: '감정적 지시를 숫자로 합법적 묵살' },
    ],
  },
  escape: {
    name: '이직 / 탈출술',
    color: '#fbbf24',
    skills: [
      { id: 'linkedin_care', name: '링크드인 관리', desc: '헤드헌터 접촉 빈도 및 연봉 협상력 상승' },
      { id: 'interview_halfday', name: '면접 반차', desc: '3회 누적 시 타사 스카우트 오퍼 확정 발동!' },
      { id: 'portfolio_wash', name: '포트폴리오 세탁', desc: '망한 프로젝트도 내 공적으로 재포장' },
    ],
  },
};

export const SKILL_COMBOS = [
  {
    id: 'combo_freepass',
    name: '임원 보고 프리패스',
    conditionText: '[장표 마사지] + [눈치 70 이상]',
    check: (state) => state.skills.includes('slide_massage') && state.stats.sense >= 70,
    effect: '보고서 이벤트 성공률 +25% & 상사 평판 보너스',
  },
  {
    id: 'combo_shield',
    name: '프로젝트 방탄막',
    conditionText: '[책임 떠넘기기] + [동료 평판 40 이하 희생]',
    check: (state) => state.skills.includes('blame_shift') && state.stats.peerRep <= 40,
    effect: '실패 페널티 100% 회피 (단, 간신배 루트 주의)',
  },
  {
    id: 'combo_fact',
    name: '합법적 지시 묵살',
    conditionText: '[데이터 팩트폭격] + [야근의 화신]',
    check: (state) => state.skills.includes('data_factbomb') && state.skills.includes('night_avatar'),
    effect: '상사의 무리한 야근/수정 지시를 멘탈 손실 없이 묵살 가능',
  },
  {
    id: 'combo_scout',
    name: '스카우트 오퍼 확정',
    conditionText: '[면접 반차] 3회 누적',
    check: (state) => state.interviewCount >= 3,
    effect: '연봉 20~50% 점프 이직 오퍼 즉시 해금!',
  },
];

export const RELICS = {
  hhkb: {
    id: 'hhkb',
    rarity: '하이퍼',
    name: '하이퍼 해피해킹 키보드',
    icon: '⌨️',
    desc: '업무 처리 효율 +40%, 타건음으로 기를 죽여 눈치 +15.',
    curse: false,
  },
  corp_card_copy: {
    id: 'corp_card_copy',
    rarity: '에픽',
    name: '법인카드 사본',
    icon: '💳',
    desc: '매월 점심/커피 고정비 -30만원. 단, 매 턴 감사팀 레이더 +5%.',
    curse: false,
  },
  iced_americano: {
    id: 'iced_americano',
    rarity: '레어',
    name: '아이스 아메리카노 수혈팩',
    icon: '🧋',
    desc: '밤 행동에서 건강 -5를 대가로 AP +2 즉시 회복 (1일 1회).',
    curse: false,
  },
  family_frame: {
    id: 'family_frame',
    rarity: '노멀',
    name: '가족 같은 회사 액자',
    icon: '🖼️',
    desc: '버릴 수 없음! 야근 수당 0원, 대신 상사 평판 하락 방어율 50% 증가.',
    curse: true,
  },
  ergonomic_chair: {
    id: 'ergonomic_chair',
    rarity: '에픽',
    name: '허먼밀러 사옥 의자',
    icon: '🪑',
    desc: '매 턴 건강 +3 자동 회복. 허리 디스크 예방.',
    curse: false,
  },
  blind_account: {
    id: 'blind_account',
    rarity: '레어',
    name: '블라인드 인증 계정',
    icon: '🕶️',
    desc: '재테크 찌라시 진위 판별 확률 +25%.',
    curse: false,
  },
};

export const GACHA_POOL = [
  { type: 'relic', id: 'hhkb', rarity: '하이퍼', weight: 6, title: '하이퍼 [하이퍼 해피해킹 키보드]', sub: '도각도각... 전 직원이 당신의 눈치를 봅니다.' },
  { type: 'skill', id: 'data_factbomb', rarity: '레전더리', weight: 7, title: '레전더리 히든 스킬 [데이터 팩트폭격]', sub: '엑셀과 로그로 임원의 입을 다물게 합니다.' },
  { type: 'buff', id: 'parachute', rarity: '하이퍼', weight: 5, title: '하이퍼 [낙하산 백그라운드]', sub: '상사 평판 +25, 레전더리 사수 인맥 해금!' },
  { type: 'relic', id: 'corp_card_copy', rarity: '에픽', weight: 14, title: '에픽 [법인카드 사본]', sub: '고정비 절감! 단, 감사팀 레이더를 조심하세요.' },
  { type: 'relic', id: 'ergonomic_chair', rarity: '에픽', weight: 12, title: '에픽 [허먼밀러 사옥 의자]', sub: '매 턴 건강 +3 회복.' },
  { type: 'skill', id: 'logic_defense', rarity: '에픽', weight: 14, title: '에픽 직무 스킬 [논리적 방어]', sub: '상사의 무리한 수정을 방어합니다.' },
  { type: 'relic', id: 'iced_americano', rarity: '레어', weight: 20, title: '레어 [아이스 아메리카노 수혈팩]', sub: '카페인으로 밤 행동 AP +2!' },
  { type: 'relic', id: 'blind_account', rarity: '레어', weight: 14, title: '레어 [블라인드 인증 계정]', sub: '찌라시 진위 파악 능력 상승.' },
  { type: 'cash', id: 'bonus_cash', rarity: '노멀', weight: 8, title: '노멀 [잊고 있던 연말정산 환급]', sub: '현금 +150만원 즉시 입금!' },
];

export const MARKET_ASSETS = [
  { id: 'pangyo_semi', name: '판교 A사 (초전도체 테마)', price: 100, volatility: 0.55, tag: '테마주' },
  { id: 'yeouido_sec', name: '여의도 B증권 (공매도 대전)', price: 120, volatility: 0.4, tag: '금융주' },
  { id: 'k_coin', name: '김치코인 (K-MOON)', price: 50, volatility: 0.85, tag: '코인' },
  { id: 'peer_startup', name: '동기 최 대리의 AI 스타트업 지분', price: 200, volatility: 0.7, tag: '비상장' },
];

export const JJIRASI_POOL = [
  { assetId: 'pangyo_semi', text: '판교 A사, 초전도체 핵심 특허 편입 임박 루머', realDirection: 1 },
  { assetId: 'pangyo_semi', text: '판교 A사 연구소, 실체는 그냥 전기장판이라는 내부 폭로', realDirection: -1 },
  { assetId: 'yeouido_sec', text: '여의도 B증권, 대규모 공매도 세력 개입으로 쇼트 스퀴즈 조짐', realDirection: 1 },
  { assetId: 'yeouido_sec', text: '여의도 B증권 리스크 관리팀 전원 퇴사설', realDirection: -1 },
  { assetId: 'k_coin', text: 'K-MOON, 글로벌 거래소 기습 상장 찌라시', realDirection: 1 },
  { assetId: 'k_coin', text: 'K-MOON 발행사 대표 여권 만료 후 잠적설', realDirection: -1 },
  { assetId: 'peer_startup', text: '최 대리 스타트업, 국내 대형 VC 시리즈 A 텀시트 수령', realDirection: 1 },
  { assetId: 'peer_startup', text: '최 대리 스타트업, 알고 보니 챗GPT API 래퍼라는 소문', realDirection: -1 },
];

export const NPCS = [
  { id: 'junior_min', name: '민수 후배', role: '전 직장 신입 → 대기업 인사팀장', bonusDesc: '다음 회차 시작 시 서류 프리패스 & 초기 평판 +10' },
  { id: 'mentor_han', name: '한 수석 (전설의 사수)', role: '판교 아키텍트', bonusDesc: '다음 회차 시작 시 랜덤 직무 스킬 1개 보유' },
  { id: 'headhunter_j', name: '제이 헤드헌터', role: '여의도 서치펌 이사', bonusDesc: '다음 회차 시작 시 초기 자본금 +300만원 지원' },
  { id: 'labor_kim', name: '김 노무사', role: '노동청 에이스', bonusDesc: '권고사직/부당해고 시 위자료 +500만원' },
];

export const BLIND_FEED_BASE = [
  "[속보] '김대리'님, 부장님 책상에 사직서 던지고 퇴사 엔딩 달성!",
  "[속보] '판교노예'님, 코인 상장폐지로 마통 1억 달성!",
  "[실시간] 여의도 B증권 3층 화장실에 오늘만 4번째 울음소리 포착",
  "[블라인드] '맑은고딕 vs 휴먼명조' 회의하다가 반차 쓰고 탈주한 썰 푼다",
  "[속보] 가산디지털단지 모 대표 아들 초등 숙제 대행 알바 구함(시급 없음)",
  "[랭킹] 이번 주 최고 연봉자 '여의도불사조' — 2억 4,000만원 돌파!",
];

// Core Events (Including exact user script + sector-specific & general events)
export const EVENTS = [
  {
    id: 'park_friday_540',
    sector: 'all',
    chapterTag: '챕터 2 · 3분기 실적 마감 주간 / 금요일 오후 5시 40분',
    title: '트렌디하면서도 클래식하게',
    text: `퇴근 20분 전. 당신은 이미 외투를 의자 등받이에서 떼어내며 시계만 바라보고 있다.\n그때, 파티션 너머로 박 부장의 거북목이 스멀스멀 올라온다. 그의 손에는 빨간 펜으로 난도질당한 당신의 기획안이 들려 있다.\n\n박 부장: "어, 김 대리. 이거 방향성은 좋은데... 뭔가 2% 부족해. 느낌 알지? 좀 더 트렌디하면서도 클래식하게, 임원분들이 딱 봤을 때 '아, 이거다!' 싶게 월요일 아침까지 다시 잡아와. 주말에 약속 없지?"`,
    senseHint: '눈치 포착: 박 부장은 사실 월요일 임원 티타임에서 전무님에게 한 소리 들을까 봐 방패막이가 필요한 상태다.',
    choices: [
      {
        label: '[가면: 무한 긍정 예스맨] "네! 알겠습니다 부장님! 주말에 싹 갈아엎겠습니다!"',
        tag: '안전 / 영혼 갈림',
        effectDesc: '상사 평판 +15 · 주말 AP 소멸 · 건강 -15 · 멘탈 -20 · 균열 +25%',
        action: (engine) => {
          engine.modStat('bossRep', 15);
          engine.modStat('health', -15);
          engine.modStat('sanity', -20);
          engine.addCrack(25, 'yesman');
          engine.state.ap = 0;
          return '주말 내내 카페인에 절어 장표를 수정했다. 박 부장은 만족했지만 거울 속 당신의 다크서클이 턱까지 내려왔다.';
        },
      },
      {
        label: '[스킬 발동: 논리적 방어] "전무님이 강조하신 핵심 키워드 3가지를 반영한 안입니다."',
        tag: '눈치 60+ 권장 (기본 65% / 눈치보정)',
        require: (s) => s.stats.sense >= 50 || s.skills.includes('logic_defense'),
        requireText: '눈치 50 이상 또는 [논리적 방어] 스킬 필요',
        effectDesc: '성공 시 칼퇴근 사수 & 실무+10 / 실패 시 분기 평가 하락(상사 -20)',
        action: (engine) => {
          const bonus = engine.state.skills.includes('logic_defense') ? 20 : 0;
          const ok = engine.rollCheck(65 + bonus);
          if (ok) {
            engine.modStat('sense', 10);
            engine.modStat('sanity', 10);
            engine.modStat('peerRep', 8);
            return '전무님 이름을 꺼내자 박 부장의 거북목이 스르르 들어갔다. 칼퇴근 사수 성공!';
          } else {
            engine.modStat('bossRep', -20);
            engine.state.suspicion += 15;
            return '박 부장: "어허, 말대꾸는..." 표적이 되어 분기 평가에 빨간 줄이 그어졌다.';
          }
        },
      },
      {
        label: '[면접 반차권] "죄송합니다, 월요일 오전 개인 사정으로 반차 결재받아 뒀습니다."',
        tag: '이직 스택 +1 / 의심 +30%',
        effectDesc: '리스크 없이 퇴근 성공 · 면접 반차 +1 · 상사 의심 +30%',
        action: (engine) => {
          engine.state.interviewCount += 1;
          if (!engine.state.skills.includes('interview_halfday')) {
            engine.state.skills.push('interview_halfday');
          }
          engine.state.suspicion += 30;
          engine.modStat('sanity', 8);
          return '깔끔하게 퇴근했다! 단, 박 부장이 당신의 모니터 뒤편을 의심스럽게 쳐다본다.';
        },
      },
      {
        label: '[균열 폭발: 급발진] "트렌디하면서 클래식한 게 뭡니까? 직접 시안 잡아보시죠."',
        tag: '극한의 카타르시스 / 위험',
        effectDesc: '멘탈 +50 · 상사 평판 -100 · 다크 히어로 루트 진입',
        action: (engine) => {
          engine.modStat('sanity', 50);
          engine.modStat('bossRep', -100);
          engine.modStat('peerRep', 30);
          engine.state.darkHeroFlag = true;
          engine.pushBlindFeed(`[속보] '${engine.state.playerName}'님, 박 부장에게 "직접 잡으시죠" 시전 후 전설 등극!`);
          return '사무실에 정적이 흘렀다. 동료들의 입꼬리가 경련하고, 당신의 가슴엔 오랜만의 해방감이 차오른다.';
        },
      },
    ],
  },
  // Pangyo Events
  {
    id: 'pangyo_2am_slack',
    sector: 'pangyo',
    chapterTag: '판교 테크노밸리 · 새벽 02:14',
    title: '대표님의 새벽 2시 슬랙 멘션',
    text: `자려고 누운 순간, 핸드폰에서 경쾌한 슬랙 알림음이 울린다.\n@channel 대표(Kevin): "다들 자나? 방금 실리콘밸리 기사 봤는데 우리도 내일 데모에 AI 에이전트 기능 붙여서 보여주면 대박일 듯! 내일 오전 10시 투자사 미팅 전까지 되죠? 🔥"`,
    senseHint: '눈치 포착: 투자사 미팅을 앞두고 런웨이 연장이 절실한 대표가 무리수를 던지고 있다.',
    choices: [
      {
        label: '[무한 긍정 예스맨] "On it! 🔥 밤새서 프로토타입 말아오겠습니다!"',
        tag: '런웨이 +10 / 건강 -20',
        action: (engine) => {
          engine.modMechanic(10);
          engine.modStat('bossRep', 15);
          engine.modStat('health', -20);
          engine.modStat('sanity', -15);
          engine.addCrack(20, 'yesman');
          return '새벽 5시까지 컵라면으로 버티며 데모를 띄웠다. 회사의 런웨이가 조금 늘었다.';
        },
      },
      {
        label: '[데이터 팩트폭격] 현재 서버 트래픽과 공수 산정표를 첨부해 현실적 대안을 제시한다',
        tag: '실무 / 콤보 시 자동 성공',
        action: (engine) => {
          const auto = engine.hasCombo('combo_fact');
          const ok = auto || engine.rollCheck(60);
          if (ok) {
            engine.modStat('bossRep', 8);
            engine.modStat('peerRep', 15);
            engine.modStat('sense', 8);
            return auto
              ? '[콤보 발동: 합법적 지시 묵살] 팩트 폭격으로 대표를 설득해 헛수고를 막았다!'
              : '논리적인 공수표에 대표가 수긍하고 다음 주 스프린트로 미뤘다.';
          }
          engine.modStat('bossRep', -15);
          return '대표: "스타트업 정신이 부족하네..." 찝찝한 이모지만 남았다.';
        },
      },
      {
        label: '[광기의 야근] (멘탈 20 이하 전용) "대표님, 제가 그냥 새 앱 하나 만들어왔습니다"',
        tag: '멘탈 ≤ 20 해금',
        require: (s) => s.stats.sanity <= 20,
        requireText: '멘탈 20 이하일 때만 발동 가능',
        action: (engine) => {
          engine.modMechanic(20);
          engine.modStat('cash', 200);
          engine.modStat('health', -25);
          return '광기의 코딩으로 투자사를 홀렸다! 인센티브 +200만원, 런웨이 +20!';
        },
      },
    ],
  },
  {
    id: 'pangyo_server_down',
    sector: 'pangyo',
    chapterTag: '판교 · 투자사 미팅 1시간 전',
    title: '프로덕션 DB 서버 다운!',
    text: `데모 시연 1시간 전, 모니터링 대시보드가 붉은색으로 도배됐다. 누군가 테스트 DB가 아니라 운영 DB에 DROP을 날린 것 같다. 개발팀과 기획팀이 서로를 노려보며 핑퐁을 시작한다.`,
    senseHint: '눈치 포착: 백업 스냅샷이 30분 전에 자동 저장되어 있을 가능성이 높다.',
    choices: [
      {
        label: '책임을 회피하고 옆 팀 인턴의 실수로 몰아간다',
        tag: '정치 / 동료 평판 희생',
        action: (engine) => {
          engine.modStat('peerRep', -25);
          engine.modStat('bossRep', 10);
          engine.addCrack(15, 'broker');
          return '위기는 모면했지만 사내에 당신을 믿는 동료가 사라지고 있다.';
        },
      },
      {
        label: '침착하게 롤백하고 장애 리포트를 작성한다',
        tag: '실무 / 눈치 판정',
        action: (engine) => {
          if (engine.rollCheck(70)) {
            engine.modMechanic(12);
            engine.modStat('peerRep', 15);
            engine.modStat('sense', 5);
            return '기적 같은 복구! 투자사 앞에서 오히려 "장애 대응력"을 어필했다.';
          }
          engine.modMechanic(-15);
          engine.modStat('sanity', -20);
          return '복구가 지연되며 미팅이 파행됐다. 런웨이가 급감한다.';
        },
      },
    ],
  },
  // Yeouido Events
  {
    id: 'yeouido_font_war',
    sector: 'yeouido',
    chapterTag: '여의도 파이낸스타워 · 대회의실',
    title: '맑은 고딕 vs 휴먼명조 3시간 대전',
    text: `연간 사업계획 보고 D-1. 내용 검증은 10분 만에 끝났는데, 본부장과 상무의 폰트 취향 차이로 회의가 3시간째 헛돌고 있다.\n본부장: "금융권은 역시 묵직하게 휴먼명조지."\n상무: "요즘 트렌드는 맑은 고딕입니다만?"`,
    senseHint: '눈치 포착: 다음 달 인사 발령의 최종 결재권자는 본부장이다.',
    choices: [
      {
        label: '본부장 라인에 서서 "역시 휴먼명조의 품격이 맞습니다" 거든다',
        tag: '파벌 +15 / 상무 의심',
        action: (engine) => {
          engine.modMechanic(15);
          engine.modStat('bossRep', 12);
          engine.addCrack(15, 'broker');
          return '본부장이 흐뭇하게 고개를 끄덕였다. 대신 상무의 눈빛이 차갑다.';
        },
      },
      {
        label: '[스킬: 장표 마사지] 두 폰트를 절묘하게 섞은 제3의 절충안을 내민다',
        tag: '콤보 시 프리패스',
        action: (engine) => {
          const combo = engine.hasCombo('combo_freepass');
          if (combo || engine.rollCheck(60)) {
            engine.modMechanic(12);
            engine.modStat('bossRep', 15);
            engine.modStat('peerRep', 10);
            return combo
              ? '[콤보 발동: 임원 보고 프리패스] 양쪽 모두를 만족시킨 천재적 장표로 박수를 받았다!'
              : '적절한 타협안으로 지옥의 회의가 드디어 끝났다.';
          }
          engine.modStat('sanity', -15);
          return '양쪽 모두에게 "줏대가 없다"며 수정 지시를 받았다.';
        },
      },
      {
        label: '화장실 가는 척하고 몰래 블라인드에 우리 팀 썰을 올린다',
        tag: '멘탈 +12 / 감사 위험',
        action: (engine) => {
          engine.modStat('sanity', 12);
          engine.state.suspicion += 15;
          engine.pushBlindFeed(`[실시간] 여의도 모 팀, 폰트 하나로 3시간째 감금 회의 중 ㅋㅋ`);
          return '베스트글에 올라가며 대리만족을 얻었다. 멘탈이 회복된다!';
        },
      },
    ],
  },
  {
    id: 'yeouido_reshuffle',
    sector: 'yeouido',
    chapterTag: '여의도 · 정기 인사 발령 시즌',
    title: '지방 한직 발령 위기',
    text: `인사팀 발령 명단 초안이 돌고 있다. 당신의 이름이 '지방 영업점 지원팀' 후보에 올라와 있다는 첩보가 들어왔다. 지금 움직이지 않으면 여의도 뱃지를 반납해야 할지도 모른다.`,
    senseHint: '눈치 포착: 상사 평판과 동료 평판의 균형이 잡혀 있으면 노조와 임원 양쪽의 방어를 받을 수 있다.',
    choices: [
      {
        label: '그동안 쌓은 인맥과 파벌 신뢰도를 총동원해 로비한다',
        tag: '파벌 신뢰도 판정',
        action: (engine) => {
          if (engine.state.mechanic >= 55 || engine.rollCheck(55)) {
            engine.modStat('bossRep', 10);
            engine.modStat('cash', 150);
            return '여의도 본사 잔류 확정! 오히려 핵심 TF로 영전하며 특별 수당을 챙겼다.';
          }
          engine.modStat('sanity', -25);
          engine.modStat('bossRep', -10);
          return '로비가 부족했다. 간신히 본사에 남았지만 찬밥 신세다.';
        },
      },
      {
        label: '이번 기회에 [면접 반차]를 쓰고 타 증권사 이직을 타진한다',
        tag: '이직 스택 +1',
        action: (engine) => {
          engine.state.interviewCount += 1;
          engine.state.suspicion += 20;
          return '경쟁사 면접관의 반응이 꽤 좋다. 탈출의 실마리가 보인다.';
        },
      },
    ],
  },
  // Guro Events
  {
    id: 'guro_mixcoffee',
    sector: 'guro',
    chapterTag: '가산디지털단지 · 오전 9시 30분',
    title: '탕비실 믹스커피 개수 체크하는 이사님',
    text: `사장님 친동생인 이 이사님이 탕비실에서 맥심 모카골드 상자를 세고 있다.\n"어이, 김 대리. 이번 달 믹스커피가 지난 달보다 12봉지 더 줄었어. 누가 집에 챙겨가나? 그리고 오늘 오후에 내 조카(사장 아들) 수행평가 PPT 좀 만들어줘."`,
    senseHint: '눈치 포착: 이사님이 법인카드를 사적으로 쓴 영수증이 복합기 트레이에 방치되어 있다.',
    choices: [
      {
        label: '영수증 증거를 몰래 촬영해 클라우드에 백업한다',
        tag: '비리 증거 +25 / 의심 +15',
        action: (engine) => {
          engine.modMechanic(25);
          engine.state.suspicion += 15;
          engine.modStat('sense', 8);
          return '결정적인 사적 유용 증거를 확보했다! 언젠가 노동청 신고 카드가 될 것이다.';
        },
      },
      {
        label: '조카 수행평가를 해주고 명절 스팸 세트라도 받아낸다',
        tag: '현금성 복지 / 멘탈 -15',
        action: (engine) => {
          engine.modStat('bossRep', 15);
          engine.modStat('sanity', -15);
          engine.modStat('cash', 30);
          return '초등학생 숙제를 새벽까지 다듬어줬다. 이사님이 3만원짜리 스팸 세트를 던져주었다.';
        },
      },
    ],
  },
  {
    id: 'guro_labor_board',
    sector: 'guro',
    chapterTag: '구로 · 월급 지연 및 포괄임금제 압박',
    title: '퇴직금 쪼개기 계약서 서명 요구',
    text: `회사가 자금난을 핑계로 전 직원에게 '연봉 재계약서(퇴직금 포함)'에 서명하라고 압박한다. 거부하면 사실상 권고사직 분위기다.`,
    senseHint: '눈치 포착: 비리 증거가 60 이상 모였다면 노동청 신고로 완벽한 역전승이 가능하다.',
    choices: [
      {
        label: '[비리 증거 60+ 전용] 모은 증거로 노동청 신고 + 밀린 수당 청구!',
        tag: '역전승 루트',
        require: (s) => s.mechanic >= 60,
        requireText: '비리 증거 60 이상 필요',
        action: (engine) => {
          engine.triggerEnding('labor_hero');
          return '노동청 근로감독관이 들이닥쳤다! 체불 임금과 위자료를 모두 받아내며 당당히 탈출했다!';
        },
      },
      {
        label: '눈물을 머금고 서명하며 버틴다 (가족 같은 회사 액자 획득 위험)',
        tag: '생존 / 저주 유물',
        action: (engine) => {
          engine.modStat('sanity', -20);
          engine.modStat('bossRep', 10);
          engine.addRelic('family_frame');
          return '사장님이 어깨를 두드리며 "우리 가족이지?"라고 말하고 [가족 같은 회사 액자]를 선물했다...';
        },
      },
    ],
  },
  // General Office Events
  {
    id: 'gen_team_dinner',
    sector: 'all',
    chapterTag: '목요일 저녁 · 회식 소집',
    title: '부장님의 "오늘 간단히 한잔?"',
    text: `퇴근 종이 울리자마자 부장님이 외친다. "다들 오늘 약속 없지? 내가 법인카드 들고 왔으니까 소고기에 한잔 딱 하고 가자!"\n부장님의 기분 게이지가 꽤 올라와 있다. 잘만 맞추면 법카 잭팟을 터뜨릴 기회일지도 모른다.`,
    senseHint: '눈치 포착: 부장님이 승진 내정자 명단을 쥐고 술김에 입을 열 가능성이 높다.',
    choices: [
      {
        label: '회식에 참석해 [회식 룰렛 & 법카 잭팟]에 도전한다!',
        tag: '미니게임 발동',
        action: (engine) => {
          engine.state.pendingMinigame = 'dinner_roulette';
          return '회식 자리로 이동했다! 부장님의 기분 타이밍에 맞춰 법카 잭팟을 노려보자.';
        },
      },
      {
        label: '"죄송합니다, 어머니 생신이라..." 정중히 빠지고 집으로 튄다',
        tag: '건강 +10 / 상사 -8',
        action: (engine) => {
          engine.modStat('health', 10);
          engine.modStat('sanity', 10);
          engine.modStat('bossRep', -8);
          return '집에서 넷플릭스를 보며 치킨을 뜯었다. 최고의 밤이다.';
        },
      },
    ],
  },
  {
    id: 'gen_peer_startup',
    sector: 'all',
    chapterTag: '점심시간 · 사내 카페',
    title: '동기 최 대리의 은밀한 스카우트 제안',
    text: `동기 최 대리가 아메리카노를 내밀며 속삭인다.\n"야, 나 다음 달에 AI 스타트업 차리는데 너 핵심 멤버로 같이 안 할래? 초기 자금 300만원만 넣으면 지분도 줄게. 아니면 후배 민수 좀 추천해줘."`,
    senseHint: '눈치 포착: 최 대리의 사업계획서는 꽤 탄탄하며, 민수 후배를 연결해주면 인맥이 크게 튼튼해진다.',
    choices: [
      {
        label: '300만원을 투자해 지분을 확보한다',
        tag: '현금 -300만 / 대박 기회',
        require: (s) => s.stats.cash >= 300,
        requireText: '현금 300만원 이상 필요',
        action: (engine) => {
          engine.modStat('cash', -300);
          engine.state.portfolio.peer_startup = (engine.state.portfolio.peer_startup || 0) + 2;
          engine.modStat('peerRep', 15);
          return '최 대리 스타트업 지분 2주를 확보했다! 밤의 재테크 창에서 시세를 확인할 수 있다.';
        },
      },
      {
        label: '민수 후배를 추천해주고 인맥 다이어리에 기록한다',
        tag: '인맥 해금 / 동료 +15',
        action: (engine) => {
          engine.unlockNpc('junior_min');
          engine.modStat('peerRep', 15);
          return '민수 후배가 크게 감동했다! [인맥 다이어리: 민수 후배]가 해금되었다.';
        },
      },
    ],
  },
];

export const ENDINGS = {
  executive: {
    id: 'executive',
    grade: '그랜드마스터',
    title: '여의도·판교를 호령하는 임원 승진',
    subtitle: '살아남은 자가 결국 별을 단다',
    desc: '수많은 야근과 사내 정치를 뚫고 임원(C-Level/상무) 자리에 올랐습니다. 이제 당신이 맑은 고딕을 고를 차례입니다.',
  },
  fire_exit: {
    id: 'fire_exit',
    grade: '챌린저',
    title: '조기 은퇴 파이어족 (FIRE)',
    subtitle: '화성 갈끄니까! 경제적 자유 달성',
    desc: '직장 생활로 모은 시드머니와 과감한 재테크·스톡옵션 엑시트로 1억 이상의 순자산을 달성하고 미련 없이 사표를 던졌습니다.',
  },
  scout_jump: {
    id: 'scout_jump',
    grade: '다이아',
    title: '연봉 50% 점프 스카우트 이직',
    subtitle: '이직이 최고의 복수이자 승진이다',
    desc: '치밀하게 모은 면접 반차와 포트폴리오로 경쟁사 핵심 포지션에 스카우트되었습니다.',
  },
  labor_hero: {
    id: 'labor_hero',
    grade: '에메랄드',
    title: '노동청 공익제보 역전승',
    subtitle: '정의는 살아있다 (위자료 포함)',
    desc: '치밀하게 모은 사측 비리 증거를 노동청에 제출해 체불 임금과 위자료를 모두 받아내며 통쾌하게 탈출했습니다.',
  },
  dark_hero: {
    id: 'dark_hero',
    grade: '플레티넘',
    title: '히든 엔딩: 사내 다크 히어로',
    subtitle: '전설의 급발진 사직서 투척',
    desc: '참아왔던 본심을 상사 면전에 시원하게 터뜨리고 퇴사했습니다. 블라인드 명예의 전당에 영구 박제되었습니다.',
  },
  sanity_zero: {
    id: 'sanity_zero',
    grade: '실버',
    title: '멘탈 붕괴 · 충동적 사직서',
    subtitle: '더 이상은... 못 버티겠어요',
    desc: '누적된 스트레스로 멘탈이 0에 도달해 월요일 아침 출근길에 사직서를 던지고 잠적했습니다.',
  },
  health_zero: {
    id: 'health_zero',
    grade: '브론즈',
    title: '응급실 실려간 과로사 직전 엔딩',
    subtitle: '건강 잃으면 연봉도 다 부질없다',
    desc: '무한 야근과 카페인 수혈 끝에 쓰러져 응급실에 실려갔습니다. 병원비 정산 후 강제 휴직에 들어갑니다.',
  },
  bankrupt: {
    id: 'bankrupt',
    grade: '아이언',
    title: '마이너스 통장의 늪 · 노예 계약 연장',
    subtitle: '하한가 맞고 퇴사도 못 하는 신세',
    desc: '무리한 영끌 투자와 고정비 압박으로 통장이 -1,000만원을 돌파했습니다. 평생 회사의 노예로 남아야 합니다.',
  },
};
