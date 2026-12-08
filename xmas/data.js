// 2026 연말 생존 유형 테스트 - 데이터 & 매칭 엔진
window.XMAS_DATA = (() => {
  const TYPES = {
    '붕어빵': {
      id: 'type1',
      code: 'Type 1',
      key: '붕어빵',
      name: '겉바속촉 겨울 붕어빵형',
      shortName: '붕어빵형',
      emoji: '🐟',
      badge: '따뜻한 현실 감성러',
      accent: '#f59e0b',
      accentSoft: 'rgba(245, 158, 11, 0.16)',
      oneLiner: '겉은 쿨해 보이지만 챙겨줄 땐 따뜻한 슈크림 같은 사람',
      description: '평소엔 무심한 듯 시크하지만, 정작 내 사람 추울까 봐 붕어빵 봉투에 핫팩까지 슬쩍 챙겨주는 반전 매력의 소유자. 연말 분위기는 적당히 즐기면서도 현실 감각을 잃지 않는 호감도 1순위 타입이에요.',
      hashtags: ['#슈크림반팥반', '#겉바속촉매력', '#은근한챙김왕'],
      partnerKey: '전기장판',
      partnerSynergy: '집에만 있는 당신을 붕어빵 봉투 흔들며 밖으로 불러낼 유일한 사람',
      dateSpot: '성수동 골목 붕어빵 트럭 찍고 따뜻한 감성 카페'
    },
    '전기장판': {
      id: 'type2',
      code: 'Type 2',
      key: '전기장판',
      name: '이불 밖은 위험해 전기장판형',
      shortName: '전기장판형',
      emoji: '🛏️',
      badge: '방구석 연말 예술가',
      accent: '#ec4899',
      accentSoft: 'rgba(236, 72, 153, 0.16)',
      oneLiner: '연말 약속은 마음속으로만 잡고 침대와 한 몸이 된 방구석 예술가',
      description: '12월 24일 오후 6시, 이미 수면바지 장착 완료! 귤 까먹으며 넷플릭스 보는 게 최고의 힐링이지만, 막상 "너 보러 잠깐 나갈게" 하면 은근히 설레며 20분 만에 준비하고 나오는 귀여운 집순이·집돌이입니다.',
      hashtags: ['#수면바지합체', '#귤까먹기장인', '#불러내면잘나감'],
      partnerKey: '인간트리',
      partnerSynergy: '귀찮아하는 당신을 이끌고 인생샷과 연말 분위기를 선물해 줄 사람',
      dateSpot: '따뜻한 담요 있는 루프탑 라운지나 보드게임 카페'
    },
    '인간트리': {
      id: 'type3',
      code: 'Type 3',
      key: '인간트리',
      name: '연말 텐션 폭발 인간 트리형',
      shortName: '인간트리형',
      emoji: '🎄',
      badge: '12월 분위기 메이커',
      accent: '#10b981',
      accentSoft: 'rgba(16, 185, 129, 0.16)',
      oneLiner: '12월만 되면 캐럴 플레이리스트부터 트는 분위기 메이커',
      description: '크리스마스 마켓, 대형 트리 인증샷, 연말 홈파티까지 12월을 200% 즐기는 에너자이저! 어색한 침묵도 특유의 하이텐션으로 3초 만에 녹여버려서 연말 모임마다 섭외 1순위예요.',
      hashtags: ['#캐럴무한반복', '#트리인증샷필수', '#연말과몰입러'],
      partnerKey: '패딩주머니',
      partnerSynergy: '당신의 텐션을 웃으면서 다 받아주고 손난로 챙겨줄 든든한 사람',
      dateSpot: '더현대·명동 대형 트리 앞 인증샷 투어 & 야시장'
    },
    '다이어리': {
      id: 'type4',
      code: 'Type 4',
      key: '다이어리',
      name: '계획은 J지만 실행은 P인 다이어리형',
      shortName: '다이어리형',
      emoji: '📒',
      badge: '낭만적 갓생 지망생',
      accent: '#8b5cf6',
      accentSoft: 'rgba(139, 92, 246, 0.16)',
      oneLiner: '12월 플랜은 완벽하게 짜두지만 막상 당일엔 기분 따라 움직이는 타입',
      description: '맛집 리스트 15곳, 웨이팅 우회 루트까지 엑셀로 정리해 두지만 막상 만나서 분위기 좋으면 "야 우리 그냥 저기 들어가자!" 하는 사랑스러운 반전 J·P 하이브리드. 새해 카운트다운 다짐도 진심인 편!',
      hashtags: ['#맛집리스트장전', '#당일노선변경가능', '#새해다짐진심'],
      partnerKey: '즉흥번개',
      partnerSynergy: '계획 틀어져도 당황하지 않고 오히려 더 재밌는 코스를 찾아낼 사람',
      dateSpot: '예약해 둔 맛집 갔다가 즉흥으로 빠지는 골목 와인바'
    },
    '짠테크': {
      id: 'type5',
      code: 'Type 5',
      key: '짠테크',
      name: '연말 정산 눈물 닦는 짠테크형',
      shortName: '짠테크형',
      emoji: '💸',
      badge: '알뜰한 실속파 로맨티스트',
      accent: '#06b6d4',
      accentSoft: 'rgba(6, 182, 212, 0.16)',
      oneLiner: '가성비와 효율을 따지지만 내 사람에게는 아낌없이 쓰는 실속파',
      description: '카드값 명세서 보고 "1월부터 숨만 쉰다" 다짐하면서도, 마음에 드는 사람과 함께하는 자리에서는 1원도 안 아까워하는 진국 타입. 웨이팅 1시간짜리 인스타 핫플보다 가성비 쩌는 찐맛집을 귀신같이 찾아냅니다.',
      hashtags: ['#현실감각만렙', '#내사람엔플렉스', '#가성비찐맛집헌터'],
      partnerKey: '감성플렉스',
      partnerSynergy: '당신의 현실 감각에 로맨틱한 연말 한 스푼을 더해줄 사람',
      dateSpot: '뷰 좋은 한강 야경 산책 후 가성비 쩌는 오뎅바'
    },
    '감성플렉스': {
      id: 'type6',
      code: 'Type 6',
      key: '감성플렉스',
      name: '분위기 값 톡톡히 내는 감성 플렉스형',
      shortName: '감성플렉스형',
      emoji: '🥂',
      badge: '로맨틱 무드 디렉터',
      accent: '#f43f5e',
      accentSoft: 'rgba(244, 63, 94, 0.16)',
      oneLiner: '1년에 한 번뿐인 연말, 예쁜 트리와 맛있는 음식엔 돈을 아끼지 않는 로맨티스트',
      description: '"올 한 해 고생한 나에게 주는 선물이야!" 조명, BGM, 플레이팅까지 완벽해야 직성이 풀리는 무드 장인. 칙칙한 밥집은 절대 사절! 함께 있으면 영화 속 주인공이 된 기분을 선물해 줍니다.',
      hashtags: ['#분위기값인정', '#와인바감성', '#올해의수고선물'],
      partnerKey: '붕어빵',
      partnerSynergy: '당신의 감성 코드를 100% 이해하고 함께 사진 백 장 찍어줄 사람',
      dateSpot: '캐럴 흘러나오는 이태원·한남동 무드 1티어 와인바'
    },
    '패딩주머니': {
      id: 'type7',
      code: 'Type 7',
      key: '패딩주머니',
      name: '묵묵히 뒤따라오는 패딩 주머니형',
      shortName: '패딩주머니형',
      emoji: '🧥',
      badge: '다정한 배려 디테일러',
      accent: '#3b82f6',
      accentSoft: 'rgba(59, 130, 246, 0.16)',
      oneLiner: '말수는 적지만 상대방의 사소한 취향과 추위까지 다 기억하는 배려왕',
      description: '상대가 "오늘 좀 춥네" 한마디 하면 슬그머니 주머니에서 핫팩 꺼내 건네는 유죄 인간. 길바닥에서 메뉴 못 정하고 서성일 때도 "저기 따뜻한 국물 집 가자"며 조용히 리드해 주는 스윗함 그 자체입니다.',
      hashtags: ['#핫팩요정', '#사소한기억력', '#은근한유죄인간'],
      partnerKey: '다이어리',
      partnerSynergy: '당신의 세심한 배려에 가장 크게 감동하고 고마워할 사람',
      dateSpot: '줄 안 서는 조용한 일식당 & 손 꼭 잡고 걷는 청계천'
    },
    '즉흥번개': {
      id: 'type8',
      code: 'Type 8',
      key: '즉흥번개',
      name: '"콜! 지금 나갈게" 즉흥 번개형',
      shortName: '즉흥번개형',
      emoji: '⚡',
      badge: '30분 컷 썸 직진러',
      accent: '#eab308',
      accentSoft: 'rgba(234, 179, 8, 0.16)',
      oneLiner: '어색한 공기 3초 만에 깨부수는 연말 모임 섭외 1순위',
      description: '단톡방에 "오늘 번개 콜?" 뜨자마자 패딩 걸치고 현관문 나서는 행동파! 1분 1초가 아까운 12월, 재고 따지지 않고 일단 만나서 웃고 떠드는 게 최고라고 믿는 시원시원한 매력의 소유자입니다.',
      hashtags: ['#30분컷출동', '#노빠꾸행동파', '#어색함제로'],
      partnerKey: '짠테크',
      partnerSynergy: '들뜨기 쉬운 연말에 중심을 잡아주면서도 함께 웃어줄 베스트 파트너',
      dateSpot: '즉흥으로 잡은 을지로 노포 포차 & 심야 영화'
    }
  };

  const TYPE_ALIASES = {
    t1: '붕어빵', type1: '붕어빵',
    t2: '전기장판', type2: '전기장판',
    t3: '인간트리', type3: '인간트리',
    t4: '다이어리', type4: '다이어리',
    t5: '짠테크', type5: '짠테크',
    t6: '감성플렉스', type6: '감성플렉스',
    t7: '패딩주머니', type7: '패딩주머니',
    t8: '즉흥번개', type8: '즉흥번개'
  };

  function resolveTypeKey(raw) {
    if (!raw) return null;
    const clean = decodeURIComponent(String(raw)).trim();
    if (TYPES[clean]) return clean;
    const stripped = clean.replace(/형$/, '');
    if (TYPES[stripped]) return stripped;
    if (TYPE_ALIASES[clean.toLowerCase()]) return TYPE_ALIASES[clean.toLowerCase()];
    return null;
  }

  const QUESTIONS = [
    {
      id: 'q1',
      num: 1,
      tag: '연말 텐션 체크',
      question: '12월 24일 오후 6시, 단톡방에 "오늘 번개 콜?"이 떴을 때 내 반응은?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '이미 씻고 수면바지 입음. 내일 출근/약속 핑계 대고 침대와 합체.',
          weights: { '전기장판': 3, '짠테크': 1, '패딩주머니': 1 }
        },
        {
          id: 'B',
          label: 'B',
          text: '"어디야? 30분 컷 가능!" 일단 패딩부터 걸치고 현관문 나섬.',
          weights: { '즉흥번개': 3, '인간트리': 2, '붕어빵': 1 }
        }
      ]
    },
    {
      id: 'q2',
      num: 2,
      tag: '겨울 소비 패턴',
      question: '겨울 길거리 붕어빵 트럭을 발견했을 때 나의 소비 패턴은?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '현금 3천 원 장전 완료. 팥 반 슈크림 반 국룰 조합으로 봉투 찢으며 귀가.',
          weights: { '붕어빵': 3, '짠테크': 2, '다이어리': 1 }
        },
        {
          id: 'B',
          label: 'B',
          text: '"계좌이체 되나요?" 물어보고 1만 원어치 사서 주변 사람들 다 나눠줌.',
          weights: { '감성플렉스': 2, '패딩주머니': 2, '인간트리': 2 }
        }
      ]
    },
    {
      id: 'q3',
      num: 3,
      tag: '🔥 카톡 핑계 킬러 문항',
      isKiller: true,
      question: '연말 약속 장소를 정할 때 내가 제일 참을 수 없는 것은?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '웨이팅 1시간 넘는데 추운 밖에서 덜덜 떨면서 기다리는 것.',
          peeveText: '추운 밖에서 웨이팅 1시간 서기',
          weights: { '전기장판': 2, '짠테크': 2, '패딩주머니': 2 }
        },
        {
          id: 'B',
          label: 'B',
          text: '캐럴도 안 나오고 연말 분위기 1도 없는 칙칙한 밥집 가는 것.',
          peeveText: '캐럴 없는 칙칙한 밥집 가기',
          weights: { '감성플렉스': 3, '인간트리': 3 }
        },
        {
          id: 'C',
          label: 'C',
          text: '메뉴 통일 안 돼서 길바닥에서 "아무거나~" 하며 20분째 서성이는 것.',
          peeveText: '길바닥에서 "아무거나~" 20분 서성임',
          weights: { '다이어리': 3, '즉흥번개': 2, '붕어빵': 1 }
        }
      ]
    },
    {
      id: 'q4',
      num: 4,
      tag: '12월 31일 23:58',
      question: '12월 31일 밤 11시 58분, 새해 카운트다운 직전 나의 모습은?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '보신각 타종 소리 들으며 1년 치 다짐 다이어리에 적는 갓생러.',
          weights: { '다이어리': 3, '패딩주머니': 1, '감성플렉스': 1 }
        },
        {
          id: 'B',
          label: 'B',
          text: '침대 위에서 귤 까먹으며 유튜브/쇼츠 보다가 "어 벌써 1월 1일이네?" 하는 방구석 1열러.',
          weights: { '전기장판': 3, '짠테크': 2, '붕어빵': 1 }
        }
      ]
    },
    {
      id: 'q5',
      num: 5,
      tag: '선호 데이트 코스',
      question: '마음에 드는 사람과 연말 데이트를 하게 된다면 선호하는 코스는?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '따뜻한 실내에서 맛있는 거 먹고 조용히 대화할 수 있는 감성 와인바/카페.',
          weights: { '감성플렉스': 2, '패딩주머니': 2, '붕어빵': 2 }
        },
        {
          id: 'B',
          label: 'B',
          text: '크리스마스 마켓, 트리 인증샷, 스케이트장 등 겨울 바이브 꽉 채운 야외 코스.',
          weights: { '인간트리': 3, '즉흥번개': 2, '다이어리': 1 }
        }
      ]
    },
    {
      id: 'q6',
      num: 6,
      tag: '연말 카드값 현실',
      question: '연말 정산과 카드값 명세서를 보며 내가 하는 생각은?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '"올 한 해 고생한 나에게 주는 선물이야" 합리화하며 장바구니 결제.',
          weights: { '감성플렉스': 3, '즉흥번개': 2, '인간트리': 1 }
        },
        {
          id: 'B',
          label: 'B',
          text: '"내년 1월부터는 진짜 숨만 쉬고 산다" 결심하며 가계부 앱 다운로드.',
          weights: { '짠테크': 3, '다이어리': 2, '붕어빵': 1 }
        }
      ]
    },
    {
      id: 'q7',
      num: 7,
      tag: '💘 마지막 속마음 체크',
      isHeartPoke: true,
      question: '이 테스트 링크를 누군가에게 보낸다면(또는 받았다면) 속마음은?',
      options: [
        {
          id: 'A',
          label: 'A',
          text: '진짜 웃겨서 아무 생각 없이 공유함. (아마도?)',
          weights: { '즉흥번개': 2, '인간트리': 1, '전기장판': 1 }
        },
        {
          id: 'B',
          label: 'B',
          text: '사실 그 사람 연말에 뭐 하는지, 나랑 잘 맞는지 슬쩍 떠보려고 보냄.',
          weights: { '붕어빵': 2, '패딩주머니': 2, '감성플렉스': 1, '다이어리': 1 }
        }
      ]
    }
  ];

  function computeResult(answers) {
    const scores = {};
    Object.keys(TYPES).forEach((k) => { scores[k] = 0; });

    QUESTIONS.forEach((q) => {
      const chosenId = answers[q.id];
      const opt = q.options.find((o) => o.id === chosenId);
      if (!opt) return;
      Object.entries(opt.weights).forEach(([typeKey, pts]) => {
        scores[typeKey] = (scores[typeKey] || 0) + pts;
      });
    });

    // Sort descending; deterministic tie-breaker based on Q3 and Q7
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    return TYPES[sorted[0][0]];
  }

  // Positive-only 85~99 Compatibility Engine (썸 깨지는 결과 절대 방지)
  const COURSE_POOL = [
    { date: '12월 24일 저녁', act: '붕어빵 사 들고 한강 야경 보러 갈 확률', prob: 99 },
    { date: '이번 주 금요일 밤', act: '캐럴 나오는 조용한 와인바에서 3시간째 수다 떨 확률', prob: 96 },
    { date: '12월 말 주말', act: '대형 트리 앞에서 어색함 없이 서로 인생샷 찍어줄 확률', prob: 95 },
    { date: '눈 오는 날 저녁', act: '웨이팅 없는 따뜻한 오뎅바에서 짠! 할 확률', prob: 97 },
    { date: '크리스마스 이브', act: '서로 패딩 주머니에 손난로 챙겨주며 야시장 구경할 확률', prob: 94 },
    { date: '연말 카운트다운 직전', act: '별거 아닌 농담에 배꼽 잡고 웃다가 막차 놓칠 뻔할 확률', prob: 92 },
    { date: '12월 마지막 주', act: '메뉴 고르다 "우리 그냥 둘 다 시키자!" 외칠 확률', prob: 93 },
    { date: '이번 주말 오후', act: '분위기 좋은 카페 창가 자리에서 연말 계획 같이 짤 확률', prob: 91 }
  ];

  function getCompatibility(senderKey, receiverKey, senderDisplayName) {
    const sender = TYPES[senderKey] || TYPES['붕어빵'];
    const receiver = TYPES[receiverKey] || TYPES['전기장판'];

    const isIdealPartner =
      sender.partnerKey === receiver.key || receiver.partnerKey === sender.key;
    const isSameType = sender.key === receiver.key;

    // Deterministic hash for pair
    const pairStr = `${sender.key}|${receiver.key}`;
    let hash = 0;
    for (let i = 0; i < pairStr.length; i++) {
      hash = (hash * 31 + pairStr.charCodeAt(i)) % 997;
    }

    let score;
    let badge;
    let headline;
    let detail;

    if (isIdealPartner) {
      score = 95 + (hash % 5); // 95 ~ 99
      badge = '💘 운명의 연말 파트너';
      headline = `${senderDisplayName}(${sender.shortName}) × 당신(${receiver.shortName})은 놓치면 손해인 1티어 조합!`;
      detail = receiver.partnerKey === sender.key
        ? receiver.partnerSynergy
        : sender.partnerSynergy;
    } else if (isSameType) {
      score = 90 + (hash % 4); // 90 ~ 93
      badge = '🪞 거울 보는 텔레파시 조합';
      headline = `말 안 해도 "어 나도 그 생각했는데!" 터지는 소울메이트 케미!`;
      detail = `연말 텐션부터 소비 습관까지 소름 돋게 비슷해서 같이 있으면 시간 순삭되는 조합이에요.`;
    } else {
      score = 85 + (hash % 9); // 85 ~ 93
      const badges = [
        '✨ 상극인 듯 끌리는 티키타카 조합',
        '🔥 빈틈을 채워주는 찰떡 시너지 조합',
        '🎄 같이 있으면 웃음 끊길 일 없는 케미'
      ];
      badge = badges[hash % badges.length];
      headline = `다른 매력이 만나서 오히려 설렘 지수가 폭발하는 연말 케미!`;
      detail = `${senderDisplayName}의 ${sender.badge} 면모와 당신의 ${receiver.badge} 매력이 만나면 어색할 틈이 없어요.`;
    }

    const course = COURSE_POOL[hash % COURSE_POOL.length];
    const specificCourse = `둘이 만나면 ${course.date}에 ${course.act} ${Math.min(99, Math.max(88, score))}%!`;

    return {
      sender,
      receiver,
      score,
      badge,
      headline,
      detail,
      specificCourse,
      recommendedSpot: receiver.dateSpot
    };
  }

  return {
    TYPES,
    QUESTIONS,
    resolveTypeKey,
    computeResult,
    getCompatibility
  };
})();
