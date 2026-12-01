(function (global) {
  "use strict";

  const MBTI_ORDER = [
    "ENFP", "ENTP", "INFP", "INTP",
    "ENFJ", "ENTJ", "INFJ", "INTJ",
    "ESFP", "ESTP", "ISFP", "ISTP",
    "ESFJ", "ESTJ", "ISFJ", "ISTJ"
  ];

  const MBTI_MEMES = {
    ENFP: {
      emoji: "🐶",
      alias: "과몰입 골든리트리버",
      meme: "신나면 말 3배속, 서운하면 갑자기 잠수",
      love: "사랑에 빠지면 온 세상 사람한테 다 자랑하고 리액션 200% 쏟아붓는 타입",
      work: "아이디어 100개 던지는데 마감 5분 전에 기적처럼 끝내는 도파민 엔진",
      friend: "갑자기 새벽 2시에 '야 한강 갈래?' 톡 보내는 급번개 본부장",
      weakness: "관심 식거나 무시당하는 느낌 들면 혼자 상처받고 소리 없이 멀어짐",
      tip: "말 끊지 말고 일단 '오 대박!' 리액션 3초만 해줘도 충성함",
      katalk: { slowExempt: false, note: "원래 톡 폭탄 날리는 타입이라 답장 1시간 이상 늦으면 진짜 바쁘거나 관심 식은 신호일 확률이 높습니다." }
    },
    ENTP: {
      emoji: "🦊",
      alias: "논리 팩폭 여우",
      meme: "악의는 없는데 말투가 싸움 거는 것 같음",
      love: "좋아할수록 괜히 놀리고 티키타카 시비 걸면서 호감 표현하는 타입",
      work: "기존 매뉴얼 보자마자 '이거 왜 이렇게 해요?'부터 묻는 혁신형 트러블메이커",
      friend: "여행 계획은 안 짜는데 막상 현지 가면 말빨로 다 해결하는 타입",
      weakness: "감정적으로 위로 필요한 타이밍에 '근데 객관적으로 보면~' 시전하다 대참사",
      tip: "이길 생각 말고 '오 그 관점 신박하다' 한 마디면 알아서 수그러듦",
      katalk: { slowExempt: false, note: "흥미 있는 사람에겐 밈·드립·논쟁거리를 계속 던집니다. 질문이나 장난이 없다면 단순 심심풀이일 수 있습니다." }
    },
    INFP: {
      emoji: "🫧",
      alias: "유리멘탈 공상가",
      meme: "겉으론 '괜찮아~' 속으론 손절 리스트 작성 중",
      love: "작은 말투 변화, 점(.) 하나에도 밤새 의미 부여하며 혼자 드라마 3편 찍는 타입",
      work: "혼자 조용히 맡기면 퀄리티 뽑는데, 공개 피드백 받으면 3일간 이불킥",
      friend: "약속 취소되면 속으로 '앗싸 침대!' 외치면서도 미안해서 장문 톡 보냄",
      weakness: "싫은 소리 못 하고 참다가 임계점 넘으면 예고 없이 카톡 차단 엔딩",
      tip: "단답 금지, 말투 온도에 'ㅋㅋ'와 이모티콘 1개씩 꼭 섞어주기",
      katalk: { slowExempt: true, note: "INFP는 할 말을 고르느라 답장이 느리거나 머뭇거리는 경우가 많습니다. 답장이 길고 말투가 다정하다면 그린라이트!" }
    },
    INTP: {
      emoji: "🦉",
      alias: "방구석 현자",
      meme: "귀찮으면 읽씹인데 답장 오면 이미 호감 80%",
      love: "표현은 AI 로봇 같은데 머릿속으로는 상대방 취향·패턴 다 분석해 둔 타입",
      work: "비효율적인 회의 제일 싫어하고, 혼자 2시간 만에 핵심 로직 끝내는 타입",
      friend: "연락 3달 끊겨도 만나면 어제 본 것처럼 아무렇지 않게 딥토크 가능",
      weakness: "상대가 감정적 공감 원할 때 '원인 분석'과 '해결책' 내놓다가 분위기 냉각",
      tip: "연락 텀으로 재지 말고, 질문에 성의 있게 답해주는지 볼 것",
      katalk: { slowExempt: true, note: "INTP는 관심 없는 사람 톡은 아예 읽씹하거나 반나절 넘깁니다. 늦더라도 맥락을 이어서 답장한다면 꽤 높은 호감 시그널입니다!" }
    },
    ENFJ: {
      emoji: "🌻",
      alias: "인류애 만렙 반장",
      meme: "남 챙기느라 바쁜데 정작 본인 멘탈은 너덜너덜",
      love: "상대 기분 미세먼지까지 다 캐치하고 먼저 맞춰주려는 헌신형 연애러",
      work: "팀 분위기 메이커이자 갈등 중재자. 근데 일까지 다 떠안고 야근함",
      friend: "여행 가면 총무·일정·사진·컨디션 체크까지 혼자 다 도맡아 함",
      weakness: "내가 베푼 만큼 상대가 진심이 안 느껴지면 크게 현타 오고 돌아섬",
      tip: "당연하게 받지 말고 '덕분에 진짜 고마워' 말로 꼭 표현해 주기",
      katalk: { slowExempt: false, note: "ENFJ는 기본적으로 모두에게 다정하지만, 진짜 호감 있는 사람에겐 안부·일정·감정 질문이 훨씬 촘촘하게 들어옵니다." }
    },
    ENTJ: {
      emoji: "🦁",
      alias: "효율 중독 CEO",
      meme: "인생이 프로젝트, 연애도 KPI로 관리함",
      love: "마음에 들면 시간 아까워서 직진 고백하고 데이트 코스도 동선 최적화함",
      work: "일머리는 최상인데 기준치 높아서 어설프게 보고하면 눈빛으로 팩폭",
      friend: "맛집 웨이팅 20분 넘으면 바로 플랜B 3개 꺼내서 팀원 이끄는 대장",
      weakness: "상대의 징징거림이나 우유부단함을 10분 이상 못 견딤",
      tip: "결론부터 말하고, 감정 싸움할 때도 핵심 쟁점 1, 2, 3으로 정리하기",
      katalk: { slowExempt: false, note: "ENTJ는 용건 없는 톡을 싫어합니다. 바쁜 와중에도 먼저 안부를 묻거나 '언제 보자'고 날짜를 잡는다면 빼박 호감입니다." }
    },
    INFJ: {
      emoji: "🔮",
      alias: "속내 비공개 예언가",
      meme: "웃으면서 다 받아주는데 마음속 도어슬램 준비 완료",
      love: "한 번 마음 열면 영혼까지 내주는데, 실망 누적되면 어느 날 갑자기 선 그음",
      work: "조용히 전체 판을 읽고 미리 리스크 막아놓는 숨은 실세",
      friend: "1:1 딥토크는 천재인데 4명 이상 모임 가면 배터리 1시간 만에 방전",
      weakness: "불편한 걸 말로 안 하고 참다가 '도어슬램(완벽 차단)'으로 끝내버림",
      tip: "선 넘지 않는 진정성 있는 태도 유지하기. 가벼운 허세 제일 싫어함",
      katalk: { slowExempt: true, note: "INFJ는 에너지 소모가 큰 편이라 답장 텀이 불규칙할 수 있습니다. 대신 답장에 세심한 배려나 기억력이 묻어나면 진심입니다." }
    },
    INTJ: {
      emoji: "♟️",
      alias: "냉철한 전략가",
      meme: "겉으론 무관심, 속으론 이미 시뮬레이션 1400만 번 돌림",
      love: "아무나 안 만나지만 한 번 내 사람이라 판단하면 의리·책임감 최상급",
      work: "감정 0% 팩트 100%. 틀린 건 틀렸다고 해서 가끔 차가워 보이지만 실력파",
      friend: "의미 없는 수다는 스킵하고 생산적·취향 맞는 대화만 골라 하는 타입",
      weakness: "돌려 말하면 못 알아듣거나 무시하고, 비논리적 감정 호소에 벽 침",
      tip: "밀당 절대 금지. 솔직하고 명료하게 의사 표현하는 게 제일 잘 먹힘",
      katalk: { slowExempt: true, note: "INTJ는 불필요한 스몰토크를 극도로 귀찮아합니다. 용건 없이 대화를 이어가려 한다면 상당한 호감이 있다는 뜻!" }
    },
    ESFP: {
      emoji: "🎉",
      alias: "인간 미러볼",
      meme: "오늘의 기분이 인생의 전부, 노잼이면 바로 딴짓",
      love: "좋아하면 눈에서 꿀 떨어지고 스킨십·데이트 텐션이 하늘을 찌르는 타입",
      work: "분위기 띄우고 영업·소통하는 건 천재인데 디테일한 서류 작업은 쥐약",
      friend: "여행 가서 길 잃어도 '오히려 좋아!' 외치며 핫플 찾아내는 텐션 요정",
      weakness: "진지하고 무거운 대화 오래 하면 집중력 급락하고 회피하려 함",
      tip: "지적질 대신 같이 웃고 즐기는 리액션만 잘 맞춰줘도 최고 파트너",
      katalk: { slowExempt: false, note: "ESFP는 스마트폰을 손에서 안 놓는 편이라 답장이 빠르고 리액션이 큽니다. 단답·지연이 반복되면 관심도가 낮을 수 있어요." }
    },
    ESTP: {
      emoji: "🏎️",
      alias: "브레이크 없는 직진남녀",
      meme: "고민할 시간에 이미 저지르고 수습 중",
      love: "밀당 따위 모름. 좋으면 바로 '오늘 뭐해? 나와' 시전하는 쾌남·쾌녀",
      work: "위기 상황에서 멘탈 안 흔들리고 행동력 하나로 판 뒤집는 야전사령관",
      friend: "액티비티·맛집·즉흥 드라이브 최강자. 근데 잔소리하면 1초 만에 귀 닫음",
      weakness: "눈치 없이 너무 직설적인 말 뱉어서 F 성향 심장 후벼팜",
      tip: "장황한 설명 스킵하고 3줄 요약 + 액션으로 부딪히기",
      katalk: { slowExempt: false, note: "ESTP는 카톡보다 만나서 노는 걸 선호합니다. 톡이 짧더라도 '언제 만나자'는 약속 언급이 구체적이면 호감입니다." }
    },
    ISFP: {
      emoji: "🦥",
      alias: "침대 일체형 예술가",
      meme: "게으른데 감성적이고, 착한데 고집은 황소",
      love: "티는 크게 안 내지만 좋아하는 사람 옆에서 조용히 다 맞춰주는 스윗파",
      work: "시키면 묵묵히 감각적으로 잘 해내는데, 쪼고 감시하면 능률 0% 됨",
      friend: "만나면 세상 잘 노는데 집 밖에 끌어내기가 에베레스트 등반급",
      weakness: "갈등 생기면 말로 풀기보다 그냥 피하고 잠수타는 회피형 발동",
      tip: "강요하지 말고 선택권을 주면서 부드럽게 리드하기",
      katalk: { slowExempt: true, note: "ISFP는 누워서 톡 보다 잠들거나 귀찮아서 늦게 답하는 경우가 흔합니다. 이모티콘이나 사진 공유가 있다면 호감 신호!" }
    },
    ISTP: {
      emoji: "🛠️",
      alias: "무심한 만능 해결사",
      meme: "관심 없으면 'ㅇㅇ', 관심 있으면 '어떻게 해줄까?'",
      love: "말은 툭툭 던지는데 뒤에서 필요한 거 다 챙겨주는 전형적인 츤데레",
      work: "말 수 적고 묵묵히 자기 몫 120% 끝내고 칼퇴하는 프로 효율러",
      friend: "각자 폰 보다가 가끔 한 마디씩 던져도 어색함 0%인 편안한 메이트",
      weakness: "연락 빈도나 기념일 챙기기에 무뎌서 서운함 유발 1순위",
      tip: "서운한 건 텔레파시 기대하지 말고 '나 이거 서운해' 직구로 말하기",
      katalk: { slowExempt: true, note: "ISTP는 원래 카톡을 최소한으로 씁니다. 'ㅇㅇ', 'ㅋㅋ'가 많아도 꾸준히 답장이 오고 만남을 피하지 않는다면 호감입니다!" }
    },
    ESFJ: {
      emoji: "🧸",
      alias: "인간 핫팩 친목왕",
      meme: "단톡방 리액션 1등, 모두의 TMI 저장소",
      love: "연락 잘하고 다정하고 주변 사람들까지 살뜰히 챙기는 정석 애인",
      work: "협업·커뮤니케이션 최강. 근데 눈치 너무 봐서 야근 거절을 못 함",
      friend: "생일·기념일 다 기억해서 기프티콘 쏴주는 의리파 인싸",
      weakness: "호의를 권리로 알거나 내 편 안 들어주면 서운함 폭발",
      tip: "작은 호의에도 크게 고마워하고, 연락 텀 너무 길어지지 않게 배려하기",
      katalk: { slowExempt: false, note: "ESFJ는 인간관계 관리를 철저히 해서 답장이 빠른 편입니다. 먼저 일상을 묻고 공감해 주면 그린라이트 확률이 높습니다." }
    },
    ESTJ: {
      emoji: "📋",
      alias: "걸어 다니는 엑셀",
      meme: "팩트로 뼈 때리고 해결책까지 결제 완료",
      love: "겉으론 딱딱해 보여도 내 사람 미래·현실까지 다 책임지려 하는 든든파",
      work: "일정·예산·규칙 칼같이 지키는 조직의 기둥. 근데 꼰대력 살짝 주의",
      friend: "여행 가면 엑셀 표로 분 단위 동선·정산까지 완벽히 끝내는 갓총무",
      weakness: "공감만 원할 때도 '그래서 대안이 뭔데?' 하다가 싸움 남",
      tip: "약속 시간 1분도 늦지 말고, 감정보다 팩트와 책임감을 보여주기",
      katalk: { slowExempt: false, note: "ESTJ는 시간 낭비를 싫어해서 관심 없는 상대와는 대화를 길게 끌지 않습니다. 꾸준히 톡을 이어간다면 호감입니다." }
    },
    ISFJ: {
      emoji: "🛡️",
      alias: "다정한 기억력 천재",
      meme: "겉으론 순한 양, 속으론 3년 전 서운한 일도 기억함",
      love: "상대가 지나가듯 말한 최애 간식 기억했다가 슬쩍 챙겨주는 감동 장인",
      work: "꼼꼼함 끝판왕이라 실수가 없음. 다만 갑작스러운 변동 사항에 스트레스 급증",
      friend: "술자리 끝까지 남아서 친구들 귀가 확인하고 다음 날 해장 챙겨주는 엄마",
      weakness: "속마음 숨기고 참다가 한 번 틀어지면 회복에 시간이 오래 걸림",
      tip: "갑작스러운 번복·돌발 행동 줄이고, 진심 어린 고마움 표현 자주 하기",
      katalk: { slowExempt: false, note: "ISFJ는 예의 바르고 성실하게 답장합니다. 예전에 했던 이야기를 기억하고 다시 꺼낸다면 호감도가 꽤 높습니다." }
    },
    ISTJ: {
      emoji: "🪨",
      alias: "흔들리지 않는 바위",
      meme: "변수는 죄악, 계획대로 안 되면 속으로 고장 남",
      love: "화려한 이벤트는 없어도 한결같이 곁을 지키며 신뢰를 주는 진국",
      work: "데드라인·규정 완벽 준수. 감정에 휘둘리지 않는 최고의 실무 파트너",
      friend: "약속 시간 10분 전 도착 국룰. 1원 단위까지 깔끔한 정산 메이트",
      weakness: "융통성 부족해 보이고, 감정 표현이 적어 상대가 애정 확인을 못 함",
      tip: "급작스러운 계획 변경 피하고, 꾸준히 진심과 신뢰를 보여주기",
      katalk: { slowExempt: true, note: "ISTJ는 말투가 건조하고 마침표가 많을 수 있지만, 관심 없으면 아예 대화를 끊습니다. 꾸준히 답장이 오면 신뢰 신호입니다." }
    }
  };

  // 전통적 MBTI 궁합 시너지 테이블 (4글자 관계 기반 + 특수 케미 보정)
  const SPECIAL_BONDS = {
    "ENFP-INTJ": 94, "ENFP-INFJ": 93, "ENFP-INTP": 89, "ENFP-ENTP": 87,
    "ENTP-INFJ": 94, "ENTP-INTJ": 91, "ENTP-INFP": 86,
    "INFP-ENFJ": 93, "INFP-ENTJ": 90, "INFP-INFJ": 88,
    "INTP-ENTJ": 92, "INTP-INFJ": 88, "INTP-ENFJ": 86,
    "ISFP-ESFJ": 91, "ISFP-ENFJ": 90, "ISFP-ESTJ": 85,
    "ISTP-ESFJ": 88, "ISTP-ESTJ": 87, "ISTP-ENFJ": 84,
    "ISFJ-ESFP": 91, "ISFJ-ESTP": 89, "ISTJ-ESFP": 90, "ISTJ-ESTP": 88,
    // 상극/극한 케미
    "ENFP-ISTJ": 46, "ENFP-ESTJ": 49, "INFP-ESTJ": 38, "INFP-ISTJ": 48,
    "ENTP-ISFJ": 45, "ENTP-ESFJ": 54, "INTP-ESFJ": 43, "INTP-ISFJ": 50,
    "INFJ-ESTP": 44, "INFJ-ESFP": 52, "INTJ-ESFP": 42, "INTJ-ESTP": 51
  };

  function pairKey(a, b) {
    return a <= b ? `${a}-${b}` : `${b}-${a}`;
  }

  function calcBaseScore(p1, p2, mode) {
    const key = pairKey(p1, p2);
    let score = SPECIAL_BONDS[key];

    if (score === undefined) {
      // 4지표 기반 기본 계산
      const sameE = p1[0] === p2[0];
      const sameN = p1[1] === p2[1];
      const sameT = p1[2] === p2[2];
      const sameJ = p1[3] === p2[3];

      score = 64;
      // N/S 일치는 소통 주파수에 큰 가점
      score += sameN ? 15 : -10;
      // E/I는 서로 다를 때 보완 케미
      score += sameE ? 3 : 8;
      // T/F는 같으면 공감/논리 일치, 다르면 상호 보완 또는 충돌
      score += sameT ? 7 : -3;
      // J/P는 같으면 생활리듬 일치
      score += sameJ ? 6 : -2;

      if (p1 === p2) {
        score = p1[1] === "N" ? 82 : 80;
      }
    }

    // 관계 모드별 가중치 보정
    const sameE = p1[0] === p2[0];
    const sameN = p1[1] === p2[1];
    const sameT = p1[2] === p2[2];
    const sameJ = p1[3] === p2[3];
    const bothJ = p1[3] === "J" && p2[3] === "J";
    const bothP = p1[3] === "P" && p2[3] === "P";
    const bothE = p1[0] === "E" && p2[0] === "E";

    if (mode === "work") {
      // 직장은 J-J, T-T 일머리 시너지가 강함, P-P는 마감 위기
      if (bothJ) score += 10;
      if (bothP) score -= 11;
      if (sameT) score += 6;
      if (!sameN) score -= 4;
      if (p1[3] !== p2[3]) score -= 3;
    } else if (mode === "friend") {
      // 찐친·여행은 E/P 즉흥 케미 또는 J+P 역할 분담
      if (bothE) score += 7;
      if (bothP) score += 6;
      if (p1[3] !== p2[3] && (p1[0] === "E" || p2[0] === "E")) score += 5;
      if (!sameN && !sameT) score -= 5;
    } else {
      // love
      if (sameN && !sameE) score += 4;
    }

    // 결정론적 미세 변동 (-2 ~ +2)으로 점수가 너무 획일적이지 않게
    const hash = (p1.charCodeAt(0) + p1.charCodeAt(2) * 3 + p2.charCodeAt(1) * 5 + p2.charCodeAt(3) * 7) % 5;
    score += hash - 2;

    return Math.max(12, Math.min(98, Math.round(score)));
  }

  function getGradeInfo(score, mode) {
    if (mode === "love") {
      if (score >= 90) return { badge: "💘 영혼의 단짝", title: "전생에 부부 아니면 소울메이트", color: "emerald" };
      if (score >= 80) return { badge: "🔥 도파민 폭발", title: "천생연분인데 가끔 살의 느낌", color: "primary" };
      if (score >= 68) return { badge: "💞 썸타기 딱 좋음", title: "밀당만 줄이면 평타 이상 케미", color: "primary" };
      if (score >= 52) return { badge: "⚡ 애증의 롤러코스터", title: "좋을 땐 천국, 싸우면 카톡 전쟁", color: "amber" };
      if (score >= 35) return { badge: "🚧 번역기 필수", title: "같은 한국어 쓰는데 소통이 안 됨", color: "danger" };
      return { badge: "🚨 도망쳐 경보", title: "전생에 원수, 썸에서 멈추길 권장", color: "danger" };
    }
    if (mode === "work") {
      if (score >= 90) return { badge: "🏆 환상의 일머리 콤비", title: "둘이 팀 짜면 경쟁사 박살 냄", color: "emerald" };
      if (score >= 80) return { badge: "💼 프로페셔널 시너지", title: "칼퇴 보장되는 찰떡 업무 파트너", color: "primary" };
      if (score >= 65) return { badge: "📊 무난한 협업", title: "회의만 줄이면 일은 잘 굴러감", color: "primary" };
      if (score >= 48) return { badge: "😵 환장의 대환장 파티", title: "한 명은 야근, 한 명은 멘탈 가출", color: "amber" };
      return { badge: "🔥 퇴사 유발 조합", title: "같은 팀 배정되면 이직 사이트 켬", color: "danger" };
    }
    // friend
    if (score >= 90) return { badge: "🍻 평생 찐친 확정", title: "해외여행 가도 공항에서 안 싸움", color: "emerald" };
    if (score >= 80) return { badge: "✈️ 개꿀잼 여행 메이트", title: "텐션·개그코드 200% 싱크로", color: "primary" };
    if (score >= 65) return { badge: "🍕 소울 푸드 메이트", title: "가끔 엇갈려도 결국 웃고 끝남", color: "primary" };
    if (score >= 48) return { badge: "💣 손절 각도 45도", title: "당일치기까지는 OK, 2박3일은 위험", color: "amber" };
    return { badge: "🛫 공항 손절 99%", title: "여행 첫날 캐리어 끌고 각자 갈 길 감", color: "danger" };
  }

  function buildAxisAnalysis(p1, p2) {
    const axes = [
      {
        label: "에너지(E/I)",
        same: p1[0] === p2[0],
        matchPct: p1[0] === p2[0] ? (p1[0] === "E" ? 88 : 85) : 76,
        desc: p1[0] === p2[0]
          ? (p1[0] === "E" ? "텐션 2배 시너지 (시끄러움 주의)" : "조용한 평화 동맹 (연락 텀 주의)")
          : "외향·내향 상호 보완 밸런스"
      },
      {
        label: "대화코드(N/S)",
        same: p1[1] === p2[1],
        matchPct: p1[1] === p2[1] ? 94 : 42,
        desc: p1[1] === p2[1]
          ? (p1[1] === "N" ? "망상·비유 1초 컷 통함" : "현실·팩트 기반 깔끔 소통")
          : "상상 vs 현실 주파수 충돌"
      },
      {
        label: "감정/논리(T/F)",
        same: p1[2] === p2[2],
        matchPct: p1[2] === p2[2] ? 90 : 48,
        desc: p1[2] === p2[2]
          ? (p1[2] === "T" ? "감정 소모 없는 팩트 티키타카" : "서로 마음 다치지 않게 배려")
          : "위로 vs 해결책 대참사 경보"
      },
      {
        label: "생활리듬(J/P)",
        same: p1[3] === p2[3],
        matchPct: p1[3] === p2[3] ? 89 : 54,
        desc: p1[3] === p2[3]
          ? (p1[3] === "J" ? "계획표·시간 약속 칼각 일치" : "즉흥 급번개·무계획 자유영혼")
          : "플랜A-Z vs 일단 가보자고 충돌"
      }
    ];
    return axes;
  }

  function generateCompatibilityReport(p1, p2, mode, simDelta = 0, simTags = []) {
    const m1 = MBTI_MEMES[p1];
    const m2 = MBTI_MEMES[p2];
    const baseScore = calcBaseScore(p1, p2, mode);
    const finalScore = Math.max(5, Math.min(99, baseScore + simDelta));
    const grade = getGradeInfo(finalScore, mode);
    const axes = buildAxisAnalysis(p1, p2);

    const sameE = p1[0] === p2[0];
    const sameN = p1[1] === p2[1];
    const sameT = p1[2] === p2[2];
    const sameJ = p1[3] === p2[3];

    // 1) 잘 맞는 포인트
    let goodPoint = "";
    if (p1 === p2) {
      goodPoint = `거울 치료 수준의 텔레파시! 서로 말 안 해도 '${m1.meme}' 바이브를 100% 이해해서 눈빛만 봐도 웃음 터지는 조합입니다.`;
    } else if (mode === "love") {
      if (sameN && !sameE) {
        goodPoint = `${p1}(${m1.alias})의 텐션과 ${p2}(${m2.alias})의 깊이가 기가 막히게 맞물립니다. 밤새 딥토크해도 시간 가는 줄 모르는 찰떡 케미!`;
      } else if (sameN && sameT) {
        goodPoint = `둘 다 N·T 주파수라 쓸데없는 감정 소모 없이 지적인 티키타카가 폭발합니다. 서로의 개인 시간도 쿨하게 존중해 줍니다.`;
      } else if (!sameE && sameT) {
        goodPoint = `한 명이 이끌고 한 명이 묵묵히 받쳐주는 안정적인 균형감! ${m1.love.split(" ")[0]} 스타일과 ${m2.alias}의 템포가 은근히 잘 어울립니다.`;
      } else {
        goodPoint = `${p1}의 '${m1.meme}' 매력과 ${p2}의 '${m2.alias}' 성향이 만나 서로에게 없는 장점을 채워주는 신선한 조합입니다.`;
      }
    } else if (mode === "work") {
      if (sameJ && p1[3] === "J") {
        goodPoint = `둘 다 J라 일정·데드라인·보고 체계가 칼같이 맞습니다. 회의 10분 만에 할 일 정하고 각자 칼퇴하는 프로 콤비!`;
      } else if (sameN) {
        goodPoint = `큰 그림과 기획 방향(N)이 한 번에 통해서 아이디어 회의할 때 시너지가 폭발합니다. 브레인스토밍 1티어 조합!`;
      } else {
        goodPoint = `${p1}의 실행력과 ${p2}의 감각이 역할 분담만 딱 맞추면 의외의 퀄리티를 뽑아냅니다. (${p1}: ${m1.alias} / ${p2}: ${m2.alias})`;
      }
    } else {
      if (sameJ && p1[3] === "P") {
        goodPoint = `둘 다 P라서 계획 따위 없이 '지금 가자!' 하면 급번개·즉흥 여행 100% 성사! 망해도 웃으면서 추억으로 승화합니다.`;
      } else if (sameN) {
        goodPoint = `아무 말 대잔치를 해도 개그 코드가 1초 만에 통합니다. 카페에서 물 한 잔 시켜놓고 4시간 수다 떨 수 있는 찐친!`;
      } else {
        goodPoint = `한 명이 분위기 띄우면 한 명이 리액션·정산을 챙겨주는 완벽한 공생 관계. 같이 다니면 은근히 편합니다.`;
      }
    }

    // 2) 위기 경보 (싸우는 이유)
    let crisisPoint = "";
    if (!sameT) {
      const tSide = p1[2] === "T" ? p1 : p2;
      const fSide = p1[2] === "F" ? p1 : p2;
      crisisPoint = `${fSide}는 공감과 위로를 원하는데 ${tSide}가 "그래서 결론이 뭔데? 객관적으로 보면~" 시전하다가 카톡방 온도 영하 20도 추락!`;
    } else if (!sameN) {
      const nSide = p1[1] === "N" ? p1 : p2;
      const sSide = p1[1] === "S" ? p1 : p2;
      crisisPoint = `${nSide}가 미래·가능성·비유 얘기할 때 ${sSide}는 "그래서 지금 당장 뭐가 중요한데?"라며 핀트 어긋나 답답함 폭발!`;
    } else if (!sameJ) {
      const jSide = p1[3] === "J" ? p1 : p2;
      const pSide = p1[3] === "P" ? p1 : p2;
      crisisPoint = `${jSide}가 짜온 플랜A-Z를 ${pSide}가 당일 아침에 "아 근데 이거 더 재밌어 보이는데?" 하며 즉흥 변경해서 혈압 상승!`;
    } else if (p1[0] === "I" && p2[0] === "I") {
      crisisPoint = `둘 다 먼저 연락 안 하고 눈치만 보다가 자연스럽게 연락 두절될 위기. 서운한 걸 속으로만 삭이다가 갑자기 동시 잠수!`;
    } else if (p1[0] === "E" && p2[0] === "E") {
      crisisPoint = `둘 다 자기 할 말이 너무 많아서 오디오가 겹칩니다. 내 얘기 안 들어주는 것 같으면 급격히 텐션 다운!`;
    } else {
      crisisPoint = `너무 비슷해서 서로의 단점(${m1.weakness.slice(0, 18)}...)이 거울처럼 보일 때 갑자기 정 떨어질 수 있음!`;
    }

    // 3) 생존 공략법
    let survivalTip = `${p1}에게는 '${m1.tip}', ${p2}에게는 '${m2.tip}'! `;
    if (mode === "love") {
      survivalTip += `배고프거나 졸릴 때 진지한 대화는 절대 금지하고, 서운한 건 24시간 내에 가볍게 말로 풀기!`;
    } else if (mode === "work") {
      survivalTip += `카톡/구두 대신 3줄 요약 텍스트로 업무 합의 남기면 불필요한 야근과 감정 소모를 90% 줄입니다.`;
    } else {
      survivalTip += `여행이나 모임 전 '일정 담당 vs 예약/사진 담당'을 미리 정하면 공항 손절 확률 0%로 방어 가능!`;
    }

    if (simTags.length > 0) {
      survivalTip += ` (시뮬레이션 반영: ${simTags.join(" · ")})`;
    }

    return {
      p1,
      p2,
      mode,
      baseScore,
      simDelta,
      finalScore,
      grade,
      axes,
      goodPoint,
      crisisPoint,
      survivalTip,
      m1,
      m2
    };
  }

  // 현실 고증 시뮬레이션 3문항 (모드별)
  const SIM_QUESTIONS = {
    love: [
      {
        q: "주말 데이트 2시간 전, 상대가 갑자기 '아 나 오늘 컨디션 안 좋은데 집에서 쉴까?'라고 톡이 왔다. 우리의 반응은?",
        options: [
          { label: "어 그래 푹 쉬어~ (속으로 '앗싸 침대!' or 쿨하게 배려)", delta: 4, tag: "텐션 찰떡 배려" },
          { label: "헐 왜 아파ㅠㅠ 약 먹었어? 죽 사갈까? (과몰입 걱정)", delta: 1, tag: "온도차 조율 필요" },
          { label: "응? 나 이미 준비 다 했는데… 다음엔 미리 말해줘 (서운함 폭발)", delta: -5, tag: "서운함 마일리지 적립" }
        ]
      },
      {
        q: "상대가 회사/학교에서 억울한 일을 당했다며 장문 카톡으로 하소연을 한다. 제일 먼저 나오는 반응은?",
        options: [
          { label: "미친 거 아냐?? 네 편 100% 들며 같이 욕해줌", delta: 4, tag: "감정 동기화 완료" },
          { label: "헐 힘들었겠다… 근데 그 사람이 왜 그랬을까? 원인 분석 시작", delta: -2, tag: "T/F 번역기 경고" },
          { label: "일단 오늘 맛있는 거 먹으러 가자! 기분 전환 제안", delta: 3, tag: "현실적 케미 굿" }
        ]
      },
      {
        q: "카톡 읽씹 3시간째인데 인스타 스토리는 올라왔다. 머릿속 생각은?",
        options: [
          { label: "바쁜가 보네~ 나도 내 할 일 해야지 (타격 0%)", delta: 4, tag: "쿨내 진동 안정감" },
          { label: "혹시 나한테 화났나? 방금 내 톡 다시 읽어봄", delta: -1, tag: "과몰입 주의보" },
          { label: "스토리 올릴 시간은 있고 내 톡 볼 시간은 없냐 (손절 각 재는 중)", delta: -5, tag: "연락 텐션 충돌" }
        ]
      }
    ],
    work: [
      {
        q: "금요일 오후 5시 40분, 갑자기 팀에서 긴급 수정 요청이 떨어졌다. 두 사람의 호흡은?",
        options: [
          { label: "말 없이 각자 파트 딱딱 나눠서 5시 55분 칼퇴 컷", delta: 5, tag: "업무 분담 천재" },
          { label: "일단 '이거 왜 지금 온 거죠?' 10분간 분노의 티타임 후 작업", delta: 1, tag: "전우애 형성" },
          { label: "서로 '그쪽이 하는 거 아니었어요?' 미루다가 결국 둘 다 야근", delta: -6, tag: "업무 책임 충돌" }
        ]
      },
      {
        q: "새 프로젝트 첫 회의, 아이디어 vs 현실성 중 어디에 더 무게가 실릴까?",
        options: [
          { label: "아이디어 10개 던지면 바로 일정·예산으로 정리되는 황금 밸런스", delta: 4, tag: "기획×실행 시너지" },
          { label: "둘 다 현실 체크만 하다가 무난하고 안전한 결과물 완성", delta: 2, tag: "안정적 실무형" },
          { label: "한 명은 우주 가자고 하고 한 명은 '예산 없어요' 하며 팽팽한 기싸움", delta: -5, tag: "N/S 회의 대참사" }
        ]
      },
      {
        q: "상대방이 업무 메신저에 마침표(.)만 찍어서 '네 확인했습니다.'라고 보냈다.",
        options: [
          { label: "오 깔끔하네! 일 처리 빨라서 좋다", delta: 3, tag: "프로페셔널 무드" },
          { label: "혹시 내가 뭐 실수했나…? 괜히 눈치 보며 이모티콘 하나 더 보냄", delta: -1, tag: "메신저 온도차" },
          { label: "말투 왜 저래? 나도 똑같이 마침표로 맞대응", delta: -4, tag: "사무실 냉전 발발" }
        ]
      }
    ],
    friend: [
      {
        q: "둘이 2박 3일 여행을 가기로 했다. 출발 3일 전 카톡방 풍경은?",
        options: [
          { label: "맛집·숙소·동선 역할 분담 깔끔하게 완료! 설렘만 남음", delta: 5, tag: "공항 프리패스" },
          { label: "아무 계획 없지만 '가서 끌리는 데 가자~' 둘 다 쿨해서 평화로움", delta: 3, tag: "즉흥 자유영혼" },
          { label: "한 명은 엑셀 표 보내는데 한 명은 읽고 'ㅋㅋㅋ 굿' 한 마디로 끝냄", delta: -5, tag: "총무 멘탈 붕괴" }
        ]
      },
      {
        q: "여행 중 야심 차게 찾아간 맛집이 웨이팅 90분이다. 이때 선택은?",
        options: [
          { label: "플랜B 바로 꺼내거나 '오히려 좋아' 하며 옆 골목 로컬 맛집 입성", delta: 4, tag: "위기 대처 만렙" },
          { label: "아쉬워하면서도 서로 배고프니까 일단 아무 데나 들어가서 화해", delta: 1, tag: "허기짐 방어 성공" },
          { label: "'내가 미리 예약하자고 했잖아' vs '왜 분위기 망쳐?' 급냉각", delta: -6, tag: "현지 손절 주의보" }
        ]
      },
      {
        q: "평소 연락 빈도가 안 맞을 때, 두 사람의 우정 유지 방식은?",
        options: [
          { label: "한 달 만에 연락해도 어제 만난 것처럼 자연스럽게 드립 치고 놈", delta: 4, tag: "찐친 내구성 100%" },
          { label: "가끔 릴스/쇼츠만 공유하면서 생존 신고는 꾸준히 함", delta: 2, tag: "MZ식 우정 유지" },
          { label: "한 명은 매일 톡 원하고 한 명은 잠수 타서 은근 서운함 쌓임", delta: -4, tag: "연락 텐션 불일치" }
        ]
      }
    ]
  };

  // [모드 2] 카톡 썸 & 관심도 판독기 5문항
  const SOME_QUESTIONS = [
    {
      id: "speed",
      step: "Q1 / 5",
      title: "평균 카톡 답장 속도는 어느 정도인가요?",
      options: [
        { label: "⚡ 칼답 3분 이내 (폰을 붙들고 사는 수준)", score: 26, tag: "칼답 시그널" },
        { label: "⏱️ 30분~2시간 간격 (할 일 하면서 꾸준히 답함)", score: 20, tag: "안정적 템포" },
        { label: "🌙 반나절~다음 날 (근데 답장 오긴 함)", score: 9, tag: "저속 주행(MBTI 보정 대상)", isSlow: true },
        { label: "👻 안읽씹 반나절 이상 + 그 사이 프사/인스타 바뀜", score: 1, tag: "우선순위 최하위 경보", isSlow: true }
      ]
    },
    {
      id: "lead",
      step: "Q2 / 5",
      title: "대화의 주도권은 누가 쥐고 있나요?",
      options: [
        { label: "💌 상대방이 먼저 선톡을 자주 보낸다", score: 26, tag: "선톡 직진" },
        { label: "❓ 내 말에 질문(?)을 붙여서 대화를 계속 이어간다", score: 21, tag: "대화 연장 의지" },
        { label: "💬 내가 질문하면 답은 잘하는데 먼저 물어보진 않는다", score: 10, tag: "수동적 반응", isDry: true },
        { label: "🧊 단답형('ㅇㅇ', 'ㅋㅋ')이라 내가 안 보내면 대화가 끝난다", score: 2, tag: "대화 단절 위기", isDry: true }
      ]
    },
    {
      id: "tone",
      step: "Q3 / 5",
      title: "상대방의 말투와 이모티콘 온도차는?",
      options: [
        { label: "🥰 ㅋㅋㅋ 남발 + 이모티콘 부자 + 리액션 폭발", score: 22, tag: "고온 텐션" },
        { label: "📸 일상 사진·TMI·오늘 뭐 했는지 먼저 공유함", score: 24, tag: "일상 공유 호감" },
        { label: "🙂 적당히 예의 바르고 다정하지만 선을 넘진 않음", score: 13, tag: "친절한 매너남녀" },
        { label: "🗿 마침표(.) 위주의 건조한 말투 (감정이 안 읽힘)", score: 5, tag: "드라이한 말투", isDry: true }
      ]
    },
    {
      id: "offline",
      step: "Q4 / 5",
      title: "오프라인 만남이나 약속 언급이 있나요?",
      options: [
        { label: "📅 '이번 주 금요일에 밥 먹자' 구체적 날짜·장소를 잡는다", score: 26, tag: "확정적 만남 의지" },
        { label: "🗣️ 말로만 '언제 한번 보자~', '다음에 밥 먹자' 한다", score: 12, tag: "빈말 가능성 체크" },
        { label: "🏃 내가 만나자고 하면 '요즘 너무 바빠서ㅠ' 계속 미룬다", score: 3, tag: "회피·어장 경보" },
        { label: "🫥 만남 얘기는 일절 없고 온라인 톡만 이어진다", score: 7, tag: "랜선 친구 구간" }
      ]
    }
  ];

  function calculateSomeResult(answers, targetMbti) {
    let rawScore = 0;
    const tags = [];
    let hasSlow = false;
    let hasDry = false;

    SOME_QUESTIONS.forEach((q, idx) => {
      const optIndex = answers[idx] ?? 0;
      const opt = q.options[optIndex];
      rawScore += opt.score;
      tags.push(opt.tag);
      if (opt.isSlow) hasSlow = true;
      if (opt.isDry) hasDry = true;
    });

    let mbtiBonus = 0;
    let mbtiNote = "상대방 MBTI를 선택하지 않아 순수 카톡 행동 데이터만으로 판독했습니다.";

    if (targetMbti && MBTI_MEMES[targetMbti]) {
      const info = MBTI_MEMES[targetMbti];
      mbtiNote = `[${targetMbti} · ${info.alias} 보정] ${info.katalk.note}`;

      if (info.katalk.slowExempt && (hasSlow || hasDry)) {
        // I*TP, I*TJ, INFP 등 원래 느리거나 무뚝뚝한 성향 보정
        mbtiBonus = answers[0] === 3 && answers[3] === 2 ? 3 : 11;
      } else if (!info.katalk.slowExempt && answers[0] >= 2) {
        // E/F 계열인데 답장이 느리면 감점
        mbtiBonus = -6;
      } else if (answers[0] <= 1 && answers[1] <= 1) {
        mbtiBonus = 3;
      }
    }

    const finalScore = Math.max(4, Math.min(99, rawScore + mbtiBonus));

    let grade, badge, analysis, missions;
    if (finalScore >= 85) {
      badge = "💘 빼박 그린라이트";
      grade = "고백 각만 재면 되는 99% 썸";
      analysis = "답장 템포, 대화 연장 의지, 만남 시그널까지 3박자가 완벽하게 맞아떨어집니다. 상대방도 이미 당신의 톡 알림을 기다리고 있을 확률이 매우 높습니다. 지금 필요한 건 밀당이 아니라 가벼운 직진 한 방입니다!";
      missions = [
        "\"이번 주 주말에 시간 돼? 나 가보고 싶은 맛집 있는데 같이 갈래?\"",
        "\"방금 지나가다 네가 좋아할 만한 거 봐서 생각났어 ㅋㅋ\"",
        "\"오늘 하루 수고했어! 혹시 지금 잠깐 통화 가능해?\""
      ];
    } else if (finalScore >= 65) {
      badge = "🟢 그린라이트 점멸 중";
      grade = "호감은 분명함! 선톡 한 번 더 던져봐";
      analysis = "분명 당신에게 호감과 호기심이 있습니다. 다만 아직 상대방이 100% 확신을 못 가졌거나, 본인의 성향상 표현을 아끼며 템포를 조절하고 있을 가능성이 큽니다. 만남 약속을 구체화하는 게 핵심입니다.";
      missions = [
        "\"그거 나도 궁금했는데! 다음 주 평일 저녁에 같이 먹으러 갈래?\"",
        "\"아까 말했던 거 사진 보니까 진짜 대박이더라 ㅋㅋ 주말엔 뭐 해?\"",
        "\"요즘 날씨 미쳤는데 콧바람 쐬러 잠깐 커피 한 잔 할래?\""
      ];
    } else if (finalScore >= 42) {
      badge = "🟡 아리송한 썸·친구 경계선";
      grade = "심심풀이 친목 vs 수줍은 호감 판독 필요";
      analysis = "현재 상태는 '나쁘진 않지만 결정적 한 방이 없는' 애매한 구간입니다. 상대가 원래 카톡에 무심한 성향일 수도 있고, 그냥 편한 지인으로 대하고 있을 수도 있습니다. 가벼운 오프라인 약속을 한 번 던져서 반응을 테스트해 보세요!";
      missions = [
        "\"혹시 이번 달에 시간 괜찮은 날 있어? 밥 한 끼 사줄게!\"",
        "\"(관련 짤/릴스 투척 후) 이거 보자마자 너 생각나서 보냄 ㅋㅋㅋ\"",
        "\"오늘 뭐하고 보냈어? 난 이제 겨우 침대 누움 ㅠㅠ\""
      ];
    } else {
      badge = "🚨 어장·방생 경보";
      grade = "어장관리 방생 요망! 멘탈 보호 필수";
      analysis = "냉정하게 팩폭하자면, 현재 카톡 패턴에서는 연애적 우선순위가 상당히 낮아 보입니다. '바빠서'라는 말은 관심 있는 사람 앞에서는 거의 쓰이지 않습니다. 당신의 소중한 시간과 감정을 낭비하기 전에 한 발짝 뒤로 물러나 반응을 지켜보세요.";
      missions = [
        "오늘 밤은 선톡 참기! 최소 24시간 먼저 연락하지 않고 상대 반응 보기",
        "답장이 단답으로 오면 나도 똑같이 'ㅋㅋㅋ' 또는 이모티콘 하나로 대화 종료하기",
        "그 시간에 나랑 100% 잘 맞는 다른 사람/취미 찾으러 떠나기"
      ];
    }

    return {
      rawScore,
      mbtiBonus,
      finalScore,
      badge,
      grade,
      tags,
      analysis,
      mbtiNote,
      missions,
      targetMbti
    };
  }

  global.KSnackMbtiData = {
    MBTI_ORDER,
    MBTI_MEMES,
    SIM_QUESTIONS,
    SOME_QUESTIONS,
    generateCompatibilityReport,
    calculateSomeResult
  };
})(window);
