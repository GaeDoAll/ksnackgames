(function () {
  "use strict";

  const GAME_ID = "k-snack-meme";
  const STORAGE_KEY = "ksnack_meme_state_v1";

  const MEMES = [
    {
      id: "neujoh",
      keyword: "느좋",
      sub: "‘느낌 좋다’의 초성/줄임말",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#인스타감성", "#1020필수"],
      lifecycle: "trending",
      origin: "인스타그램·릴스 패션/카페 피드에서 긴 감상 대신 ‘느낌 좋다’를 2글자로 압축해 댓글·해시태그로 쓰면서 대유행.",
      meaning: "사진, 코디, 공간, 분위기, 혹은 이성의 바이브가 세련되고 감각적일 때 쓰는 만능 칭찬어.",
      goodChat: { other: "오늘 성수동 새로 생긴 카페 사진 좀 봐봐", me: "헐 여기 조명 완전 느좋인데? 주말에 가자" },
      badChat: { other: "팀장님, 3분기 실적 보고서 올렸습니다.", me: "오 김대리 보고서 그래프가 꽤 느좋이네" },
      tpo: { friends: "green", sns: "green", work: "red" },
      gen: { "10s": 96, "20s": 93, "30s": 58, "40s": 19, "50s": 6 },
      quiz: {
        q: "인스타 스토리에 감성적인 카페 사진을 올린 친구에게 가장 자연스러운 반응은?",
        options: ["여기 완전 느좋이다!", "여기 완전 어쩔티비네!", "여기 완전 무야호다!"],
        answer: 0,
        explain: "‘느좋’은 ‘느낌 좋다’의 줄임말로 감성적인 사진·공간·코디를 칭찬할 때 씁니다."
      }
    },
    {
      id: "chugumi",
      keyword: "추구미",
      sub: "내가 추구하는 이미지·스타일",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#패션·뷰티", "#자기표현"],
      lifecycle: "trending",
      origin: "아이돌·인플루언서 스타일 분석 콘텐츠에서 ‘추구하는 미(美)’를 줄여 부르며 Z세대 일상어로 정착.",
      meaning: "내가 닮고 싶거나 지향하는 외모·분위기·라이프스타일 컨셉.",
      goodChat: { other: "너 요즘 옷 스타일 바꾼 것 같아!", me: "응 요즘 내 추구미가 시크한 미니멀룩이라 ㅎㅎ" },
      badChat: { other: "이번 주 회식 메뉴 삼겹살 어때요?", me: "전 오늘 추구미가 삼겹살이라 찬성입니다." },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 95, "20s": 94, "30s": 64, "40s": 22, "50s": 8 },
      quiz: {
        q: "‘내 추구미는 차분한 올드머니 룩이야’에서 ‘추구미’의 뜻으로 맞는 것은?",
        options: ["내가 추구하는 미적 이미지·스타일", "추억 속에 남은 구시대 미용실", "추가로 구매하고 싶은 미술품"],
        answer: 0,
        explain: "추구미 = 추구하는(Chugu) + 아름다움(Mi), 내가 지향하는 이미지·컨셉을 뜻합니다."
      }
    },
    {
      id: "luckyvicky",
      keyword: "럭키비키 / 원영적 사고",
      sub: "모든 상황을 초긍정으로 해석하는 사고법",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#긍정밈", "#직장인생존"],
      lifecycle: "spreading",
      origin: "아이브 장원영이 빵집에서 앞사람이 빵을 다 사 가자 ‘덕분에 갓 구운 새 빵을 먹게 됐다, 완전 럭키비키잖아’라고 말한 일화에서 탄생.",
      meaning: "안 좋은 일이 생겨도 ‘오히려 더 좋은 일이 일어나려는 빌드업’으로 바꾸는 유쾌한 초긍정 마인드.",
      goodChat: { other: "아 버스 눈앞에서 놓쳤어 ㅠㅠ", me: "다음 버스 자리 널널할 듯! 완전 럭키비키네 🍀" },
      badChat: { other: "오늘 야근 확정됐대...", me: "럭키비키! (진짜 화난 사람 앞에선 눈치 챙기기)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 94, "20s": 96, "30s": 87, "40s": 61, "50s": 31 },
      quiz: {
        q: "‘원영적 사고(럭키비키)’의 핵심 태도로 가장 알맞은 것은?",
        options: ["불편한 상황도 내게 유리한 행운으로 재해석한다", "무조건 화를 내며 컴플레인을 건다", "아무 생각 없이 현실을 회피한다"],
        answer: 0,
        explain: "원영적 사고는 시련이나 불편함을 ‘더 좋은 결과를 위한 행운’으로 전환하는 초긍정 밈입니다."
      }
    },
    {
      id: "tetonam",
      keyword: "테토남 / 에겐녀",
      sub: "테스토스테론·에스트로겐 성향 분류 밈",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#성향테스트", "#MBTI후속"],
      lifecycle: "trending",
      origin: "기존 MBTI가 식상해진 커뮤니티·연애 콘텐츠에서 호르몬 이미지(직진·행동파 vs 섬세·감성파)로 성향을 나누며 유행.",
      meaning: "‘테토남/녀’는 추진력 있고 직설적인 성향, ‘에겐남/녀’는 섬세하고 감수성 풍부한 성향을 가리키는 말.",
      goodChat: { other: "쟤는 고민도 안 하고 바로 고백하더라", me: "와 완전 상 테토남 재질이네" },
      badChat: { other: "면접관: 본인 장점이 뭔가요?", me: "저는 호르몬 밸런스가 완벽한 에겐남입니다." },
      tpo: { friends: "green", sns: "green", work: "red" },
      gen: { "10s": 91, "20s": 92, "30s": 69, "40s": 24, "50s": 7 },
      quiz: {
        q: "추진력이 강하고 결단이 빠른 직진형 성향을 비유할 때 주로 쓰는 밈은?",
        options: ["테토남 / 테토녀", "아샷추", "알잘딱깔센"],
        answer: 0,
        explain: "테토(테스토스테론)는 직진·행동파, 에겐(에스트로겐)은 섬세·감성파를 비유하는 연애·성향 밈입니다."
      }
    },
    {
      id: "gamdasal",
      keyword: "감다살 / 감다뒤",
      sub: "감 다 살았다 / 감 다 뒤졌다",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#트렌드감각", "#게임·스포츠"],
      lifecycle: "trending",
      origin: "게임·아이돌·브랜드 마케팅 커뮤니티에서 기획력이나 센스가 기가 막힐 때(‘감 다 살았다’)와 반대로 촌스러울 때(‘감 다 뒤졌다’)를 줄여 쓰면서 확산.",
      meaning: "‘감다살’은 트렌드 감각이 살아있다는 극찬, ‘감다뒤’는 감을 완전히 잃었다는 직설적 혹평.",
      goodChat: { other: "이번 신제품 패키지 디자인 봤어?", me: "미쳤다 브랜드 담당자 진짜 감다살이네" },
      badChat: { other: "부장님: 이번에 내가 낸 아이디어 어때?", me: "부장님 완전 감다뒤십니다!" },
      tpo: { friends: "green", sns: "green", work: "red" },
      gen: { "10s": 93, "20s": 91, "30s": 61, "40s": 17, "50s": 4 },
      quiz: {
        q: "유튜브 편집자가 기가 막힌 타이밍에 BGM을 넣었을 때 댓글로 달기 좋은 말은?",
        options: ["편집자 진짜 감다살이다", "편집자 완전 어쩔티비네", "편집자 스불재다"],
        answer: 0,
        explain: "‘감다살’은 ‘감 다 살았다(센스 최고)’의 줄임말입니다."
      }
    },
    {
      id: "ganadi",
      keyword: "가나디",
      sub: "강아지를 귀엽게 뭉개 부르는 말",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#동물밈", "#귀여움"],
      lifecycle: "trending",
      origin: "강아지 캐릭터 및 반려견 짤방에서 혀 짧은 발음 느낌으로 ‘강아지’를 ‘가나디’로 표기한 것이 X와 릴스에서 폭발적 인기를 얻음.",
      meaning: "‘강아지’ 또는 강아지처럼 순하고 귀여운 사람/캐릭터를 부르는 애칭.",
      goodChat: { other: "(강아지 사진 전송)", me: "아악 너무 귀여워 우리 집 가나디 해라 🐶" },
      badChat: { other: "동물병원 접수처: 반려견 성함이?", me: "가나디 종인데요 (공식 서류엔 정식 명칭 쓰기)" },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 95, "20s": 90, "30s": 54, "40s": 16, "50s": 5 },
      quiz: {
        q: "SNS에서 흔히 쓰이는 ‘가나디’는 원래 어떤 단어를 귀엽게 변형한 것인가요?",
        options: ["강아지", "가나다라", "고양이"],
        answer: 0,
        explain: "‘가나디’는 ‘강아지’를 귀엽고 말랑한 발음으로 변형한 유행어입니다."
      }
    },
    {
      id: "chillguy",
      keyword: "칠 가이 (Chill Guy)",
      sub: "무슨 일이 있어도 여유로운 쿨함 밈",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#해외발밈", "#멘탈관리"],
      lifecycle: "spreading",
      origin: "주머니에 손을 넣고 미소 짓는 강아지 캐릭터 일러스트가 틱톡·릴스를 타고 ‘난 그냥 여유로운 칠 가이일 뿐이야’ 밈으로 전 세계 확산.",
      meaning: "마감, 스트레스, 황당한 상황 속에서도 초연하고 느긋한 태도를 유지하는 사람(또는 컨셉).",
      goodChat: { other: "내일 발표인데 자료 아직도 다 못 만듦 ㅠㅠ", me: "괜찮아 밤새우면 되지 난 그냥 Chill Guy니까" },
      badChat: { other: "거래처 클레임 터졌어요 빨리 전화하세요!", me: "팀장님 저 지금 Chill Guy 모드라 쉽니다." },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 90, "20s": 92, "30s": 68, "40s": 25, "50s": 9 },
      quiz: {
        q: "‘Chill Guy(칠 가이)’ 밈이 묘사하는 태도로 가장 가까운 것은?",
        options: ["압박감 속에서도 여유롭고 쿨한 태도", "화가 나면 바로 소리 지르는 태도", "남의 비밀을 퍼뜨리는 태도"],
        answer: 0,
        explain: "Chill Guy는 어떤 위기에서도 주머니에 손 넣고 미소 짓는 ‘여유·쿨함’의 상징입니다."
      }
    },
    {
      id: "walkingdog",
      keyword: "모르는 개 산책",
      sub: "남의 이야기·유행에 휩쓸려 엉뚱하게 따라가는 상황",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#비유밈", "#웃긴상황"],
      lifecycle: "spreading",
      origin: "강아지 산책시키는 줄 알았는데 줄 끝에 남의 개가 묶여있던 짤이나, 맥락 없이 남의 일에 엉겁결에 엮이는 상황을 비유하며 유행.",
      meaning: "내가 하려던 본래 목적은 까먹고 남이 하는 것에 홀려 엉뚱한 행동을 하고 있을 때 쓰는 말.",
      goodChat: { other: "너 편의점 우유 사러 갔다가 왜 붕어빵만 사 옴?", me: "어쩌다 보니 모르는 개 산책 당하고 왔네 ㅋㅋ" },
      badChat: { other: "경찰서: 목격자 진술 부탁드립니다.", me: "제가 방금 모르는 개 산책을 좀..." },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 87, "20s": 89, "30s": 63, "40s": 21, "50s": 6 },
      quiz: {
        q: "‘모르는 개 산책’ 밈을 쓰기 가장 적절한 상황은?",
        options: ["정보 찾으러 유튜브 켰다가 2시간째 딴 쇼츠만 보고 있을 때", "반려견에게 새 간식을 사줬을 때", "아침 일찍 조깅을 마쳤을 때"],
        answer: 0,
        explain: "본래 목적을 잊고 엉뚱한 흐름에 휩쓸려 버린 웃픈 상황을 비유할 때 씁니다."
      }
    },
    {
      id: "sbuljae",
      keyword: "스불재",
      sub: "스스로 불러온 재앙",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#자업자득", "#공감밈"],
      lifecycle: "spreading",
      origin: "웹툰·커뮤니티에서 ‘스스로 불러온 재앙에 짓눌려’라는 대사가 ‘스불재’ 3글자로 줄어들며 자조적 유행어로 자리잡음.",
      meaning: "내가 과거에 저지른 선택(미루기, 충동구매, 밤샘 등) 때문에 지금 고생하고 있을 때 쓰는 말.",
      goodChat: { other: "어제 새벽 3시에 마라탕 먹고 지금 위장 아픔 ㅠ", me: "완전 셀프 스불재네... 약 먹어" },
      badChat: { other: "상대방이 갑자기 사고를 당해 다쳤어요.", me: "아이고 스불재네요 (타인의 불행엔 절대 금지)" },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 89, "20s": 94, "30s": 82, "40s": 42, "50s": 14 },
      quiz: {
        q: "‘스불재’의 원래 풀이는 무엇일까요?",
        options: ["스스로 불러온 재앙", "스타벅스 불고기 재고", "스마트한 불금 재테크"],
        answer: 0,
        explain: "스불재 = 스스로 불러온 재앙. 내가 미루거나 저지른 일의 대가를 치를 때 씁니다."
      }
    },
    {
      id: "dopaminedetox",
      keyword: "도파민 디톡스",
      sub: "자극적인 숏폼·스마트폰을 끊고 뇌를 쉬게 하기",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#자기계발", "#건강"],
      lifecycle: "spreading",
      origin: "쇼츠·릴스 중독이 사회 이슈가 되면서, 의도적으로 폰을 멀리하고 독서·산책을 하는 트렌드에서 확산.",
      meaning: "짧고 강한 자극(숏폼, 배달음식, 게임)을 줄이고 일상의 집중력을 되찾으려는 활동.",
      goodChat: { other: "주말에 뭐 해?", me: "릴스 너무 봐서 이번 주말엔 도파민 디톡스 하려고 책 빌렸어" },
      badChat: { other: "친구: 야 롤 한 판만 더 하자!", me: "넌 도파민 중독자라 대화가 안 통함 (훈계조 금지)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 84, "20s": 91, "30s": 88, "40s": 69, "50s": 39 },
      quiz: {
        q: "‘도파민 디톡스’를 실천하는 행동으로 가장 알맞은 것은?",
        options: ["주말 동안 숏폼 앱을 끄고 산책·독서를 한다", "쇼츠를 2배속으로 5시간 연속 본다", "자극적인 매운 음식을 야식으로 시킨다"],
        answer: 0,
        explain: "도파민 디톡스는 과도한 디지털 자극을 의도적으로 비워내는 루틴을 말합니다."
      }
    },
    {
      id: "moya",
      keyword: "내향형 플러팅",
      sub: "소심하지만 티 나게 호감을 표현하는 귀여운 행동",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#연애밈", "#공감"],
      lifecycle: "spreading",
      origin: "유튜브 쇼츠·릴스에서 I 성향(내향인)이 좋아하는 사람 앞에서 사소한 배려나 시선 회피를 하는 모습을 패러디하며 유행.",
      meaning: "말은 못 걸지만 슬쩍 챙겨주거나 조용히 옆자리에 앉는 등 소심한 호감 신호.",
      goodChat: { other: "저 친구 말도 없으면서 맨날 나한테만 핫팩 줌", me: "와 그거 완전 내향형 플러팅인데?" },
      badChat: { other: "회의 시간 발표 준비가 안 됐어요.", me: "저 지금 내향형 플러팅 중이라 말을 못 하겠습니다." },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 88, "20s": 90, "30s": 74, "40s": 33, "50s": 11 },
      quiz: {
        q: "다음 중 ‘내향형 플러팅’에 가장 가까운 행동은?",
        options: ["말은 안 걸지만 상대가 좋아하는 간식을 슬쩍 책상에 두고 간다", "첫 만남에 마이크를 잡고 세레나데를 부른다", "단체방에서 100줄짜리 고백문을 보낸다"],
        answer: 0,
        explain: "내향형 플러팅은 요란하지 않게 사소한 행동으로 호감을 티 내는 것을 뜻합니다."
      }
    },
    {
      id: "aljalttak",
      keyword: "알잘딱깔센",
      sub: "알아서 잘 딱 깔끔하고 센스있게",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#직장·학교", "#스테디"],
      lifecycle: "spreading",
      origin: "인터넷 방송에서 시청자들이 스트리머에게 ‘알아서 잘 딱 깔끔하고 센스있게 해달라’고 요청하던 말이 줄어들며 대중화.",
      meaning: "일일이 지시하지 않아도 눈치껏 완벽하게 일을 처리하는 능력 또는 요청.",
      goodChat: { other: "PPT 양식 어떻게 맞출까요?", me: "대충 알잘딱깔센으로 정리해서 보내주세요~" },
      badChat: { other: "신입사원: 첫 업무라 구체적인 가이드가 필요합니다.", me: "알잘딱깔센 모르세요? (무책임한 지시로 들릴 수 있음)" },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 85, "20s": 92, "30s": 89, "40s": 62, "50s": 28 },
      quiz: {
        q: "‘알잘딱깔센’의 줄임말 풀이로 정확한 것은?",
        options: ["알아서 잘 딱 깔끔하고 센스있게", "알고 보니 잘생기고 딱딱하고 깔끔한 센pai", "알뜰하게 잘라서 딱 맞게 깔아둔 센서"],
        answer: 0,
        explain: "알잘딱깔센 = 알아서 잘 딱 깔끔하고 센스있게!"
      }
    },
    // 고인물 판독용 (유행 지난 밈)
    {
      id: "jungkkeokma",
      keyword: "중꺽마 (중요한 건 꺾이지 않는 마음)",
      sub: "2022 카타르 월드컵 대표 밈 (현재는 고인물 주의)",
      category: "커뮤·일상",
      tags: ["#고인물판독", "#레전드밈", "#2022"],
      lifecycle: "outdated",
      origin: "프로게이머 데프트의 인터뷰에서 시작되어 2022년 월드컵 16강 진출 당시 태극기 문구로 전국민적 유행어가 됨.",
      meaning: "실패해도 포기하지 말자는 뜻이지만, 2026년 기준으로는 ‘조금 옛날 밈’으로 분류됨.",
      goodChat: { other: "야 우리 팀 프로젝트 또 엎어졌어", me: "에휴 그래도 중꺽마 정신으로 다시 가보자 (클래식 감성)" },
      badChat: { other: "10대 동생: 요즘 뭐가 핫해?", me: "당연히 중꺽마지! (아재 판정 확정)" },
      tpo: { friends: "yellow", sns: "yellow", work: "green" },
      gen: { "10s": 55, "20s": 82, "30s": 94, "40s": 89, "50s": 72 },
      quiz: {
        q: "[고인물 판독] 2026년 10대~20대 사이에서 가장 ‘예전 유행어(고인물)’에 가까운 것은?",
        options: ["느좋", "추구미", "어쩔티비 / 중꺽마"],
        answer: 2,
        explain: "어쩔티비(2021~22)와 중꺽마(2022)는 레전드 밈이지만 현재는 구세대 밈으로 분류됩니다."
      }
    },
    {
      id: "eojjeoltv",
      keyword: "어쩔티비",
      sub: "어쩌라고 티비나 봐 (대표적인 지난 유행어)",
      category: "커뮤·일상",
      tags: ["#고인물판독", "#초등밈역사", "#2021"],
      lifecycle: "outdated",
      origin: "2021년 무렵 초등학생들 사이에서 ‘어쩌라고+가전제품’을 붙여 상대를 약 올리던 말에서 시작해 전국으로 퍼졌던 밈.",
      meaning: "‘어쩌라고’의 장난스러운 표현이지만 지금 쓰면 100% ‘옛날 사람’ 취급받는 고인물 밈.",
      goodChat: { other: "예전엔 진짜 많이 썼지 ㅋㅋ", me: "맞아 어쩔티비 저쩔티비 뇌절티비 시절 기억나네" },
      badChat: { other: "요즘 애들처럼 말해보려고 노력 중이야", me: "어쩔티비~ (가장 빠르게 아재 인증하는 법)" },
      tpo: { friends: "yellow", sns: "red", work: "red" },
      gen: { "10s": 62, "20s": 85, "30s": 91, "40s": 84, "50s": 55 },
      quiz: {
        q: "[고인물 판독] 지금 Z세대 단톡방에 썼을 때 가장 ‘시간 멈춘 사람’처럼 보일 수 있는 말은?",
        options: ["어쩔티비 저쩔냉장고", "느좋", "가나디"],
        answer: 0,
        explain: "어쩔티비는 2021~2022년 유행어로, 현재 실제 대화에 쓰면 복고/아재 밈으로 인식됩니다."
      }
    },
    {
      id: "formmichyeotda",
      keyword: "폼 미쳤다",
      sub: "실력·컨디션이 최고조라는 뜻 (이제는 스테디/올드)",
      category: "커뮤·일상",
      tags: ["#고인물판독", "#스포츠발", "#2023"],
      lifecycle: "outdated",
      origin: "축구·스포츠 팬덤에서 선수의 경기력이 뛰어날 때 쓰다가 일상 전반으로 퍼진 유행어.",
      meaning: "실력이나 비주얼이 엄청나게 좋다는 뜻. 요즘은 ‘폼 미쳤다’보다 ‘느좋’, ‘감다살’로 대체되는 추세.",
      goodChat: { other: "오늘 손흥민 골 봤어?", me: "와 진짜 폼 미쳤다 (스포츠 맥락에선 여전히 자연스러움)" },
      badChat: { other: "오늘 내 릴스 코디 어때?", me: "오 너 오늘 폼 미쳤다 (약간 구식 표현)" },
      tpo: { friends: "green", sns: "yellow", work: "green" },
      gen: { "10s": 74, "20s": 89, "30s": 95, "40s": 86, "50s": 61 },
      quiz: {
        q: "‘폼 미쳤다’ 대신 2026년 감성으로 가장 세련되게 바꿔 말한다면?",
        options: ["느좋 / 감다살", "무야호", "레게노"],
        answer: 0,
        explain: "스포츠 외 일상·패션 칭찬에서는 ‘느좋’, ‘감다살’이 더 최신 표현으로 쓰입니다."
      }
    },
    {
      id: "muyaho",
      keyword: "무야호",
      sub: "무한도전 레전드 밈 (전설의 고인물)",
      category: "커뮤·일상",
      tags: ["#고인물판독", "#무한도전", "#클래식"],
      lifecycle: "outdated",
      origin: "MBC 무한도전 알래스카 편에서 교민 어르신이 ‘무한도전’을 ‘무야호’로 잘못 외친 장면이 2020년대에 재발굴된 밈.",
      meaning: "기분이 최고로 좋을 때 외치는 감탄사. 지금은 3040 세대의 상징적 클래식 밈.",
      goodChat: { other: "금요일 퇴근 10분 전!", me: "그만큼 신나시는 거지~ 무야호!" },
      badChat: { other: "10대 조카: 삼촌 나 시험 100점!", me: "무야호~! (조카가 못 알아들을 확률 높음)" },
      tpo: { friends: "yellow", sns: "yellow", work: "yellow" },
      gen: { "10s": 42, "20s": 79, "30s": 96, "40s": 93, "50s": 81 },
      quiz: {
        q: "[고인물 판독] ‘그만큼 신나시는 거지~’와 세트로 쓰였던 전설의 무한도전발 밈은?",
        options: ["무야호", "럭키비키", "추구미"],
        answer: 0,
        explain: "무야호는 무한도전 레전드 밈으로, 현재는 3040 세대 추억의 클래식 밈입니다."
      }
    },
    {
      id: "maeknal",
      keyword: "만약에… 근데 이제 ~를 곁들인",
      sub: "이말년(침착맨)식 화법에서 유래한 만능 수식어",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#드립구문", "#예능밈"],
      lifecycle: "spreading",
      origin: "유튜버 침착맨(이말년)과 요리 프로그램 패러디에서 ‘~를 곁들인’이라는 고급 레스토랑식 표현을 일상 드립에 붙이며 확산.",
      meaning: "평범한 상황 뒤에 의외의 요소나 과한 디테일을 덧붙여 웃음을 주는 유행 구문.",
      goodChat: { other: "오늘 저녁 메뉴 뭐야?", me: "김치볶음밥… 근데 이제 반숙 계란후라이 2개를 곁들인." },
      badChat: { other: "부장님: 프로젝트 지연 사유 보고하세요.", me: "일정 지연… 근데 이제 야근을 곁들인." },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 82, "20s": 91, "30s": 89, "40s": 56, "50s": 19 },
      quiz: {
        q: "다음 중 ‘~를 곁들인’ 밈을 가장 센스 있게 활용한 문장은?",
        options: ["주말 휴식… 근데 이제 넷플릭스와 치킨을 곁들인", "출근길… 근데 이제 지하철을 곁들인", "사과… 근데 이제 빨간색을 곁들인"],
        answer: 0,
        explain: "평범한 명사 뒤에 찰떡같이 어울리는 디테일을 붙여 코스요리처럼 포장하는 것이 포인트입니다."
      }
    },
    {
      id: "bungeoppang",
      keyword: "붕세권 / 스세권",
      sub: "붕어빵 노점이나 스타벅스가 가까운 주거지",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#겨울필수", "#생활밈"],
      lifecycle: "spreading",
      origin: "역세권에서 파생되어 겨울철 붕어빵 노점이 집 근처에 있는지 따지는 ‘붕세권’이 매년 겨울마다 재유행.",
      meaning: "내가 좋아하는 먹거리·편의시설이 도보 거리에 있어 삶의 질이 높아지는 입지 조건.",
      goodChat: { other: "너 새로 이사 간 동네 어때?", me: "완전 붕세권에 올리브영도 3분 컷이라 삶의 질 수직 상승함" },
      badChat: { other: "부동산 중개사: 학군과 교통이 좋습니다.", me: "혹시 여긴 호떡세권인가요? (진지한 계약 자리엔 자제)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 86, "20s": 93, "30s": 91, "40s": 74, "50s": 42 },
      quiz: {
        q: "겨울철 집 근처에서 붕어빵을 바로 사 먹을 수 있는 동네를 일컫는 신조어는?",
        options: ["붕세권", "빵세권", "어묵존"],
        answer: 0,
        explain: "역세권에 빗대어 붕어빵 노점이 가까운 곳을 ‘붕세권’이라고 부릅니다."
      }
    },
    {
      id: "godsaeng",
      keyword: "갓생 (God + 人生)",
      sub: "부지런하고 계획적으로 사는 알찬 하루",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#자기계발", "#루틴"],
      lifecycle: "spreading",
      origin: "소소한 목표(아침 기상, 운동, 공부)를 인증하며 ‘신(God)처럼 모범적인 인생’을 산다는 의미로 MZ세대 전반에 정착.",
      meaning: "거창한 성공이 아니더라도 오늘 하루를 나만의 루틴대로 성실히 채우는 라이프스타일.",
      goodChat: { other: "새벽 6시에 헬스장 갔다 왔어", me: "와 진짜 갓생 사네 나도 내일부터 따라간다" },
      badChat: { other: "주말에 하루 종일 누워만 있었어 ㅠㅠ", me: "넌 왜 갓생을 못 사니 (상대방 기 죽이기 금지)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 90, "20s": 95, "30s": 88, "40s": 58, "50s": 24 },
      quiz: {
        q: "‘오늘도 오운완하고 영어 단어 30개 외움! 완전 갓생이다’에서 ‘갓생’의 뜻은?",
        options: ["부지런하고 계획적으로 알차게 사는 삶", "갑자기 생긴 인생의 위기", "갓 구운 식빵처럼 따뜻한 성격"],
        answer: 0,
        explain: "갓생(God+생)은 소소한 루틴을 성실히 지키는 알찬 하루를 뜻합니다."
      }
    },
    {
      id: "owunwan",
      keyword: "오운완",
      sub: "오늘 운동 완료",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#헬스·러닝", "#인증샷"],
      lifecycle: "spreading",
      origin: "인스타그램·오운완 챌린지에서 거울 셀카나 러닝 앱 기록을 올리며 해시태그로 쓰이면서 국민 줄임말이 됨.",
      meaning: "오늘 계획한 운동을 끝냈다는 인증과 뿌듯함을 담은 표현.",
      goodChat: { other: "(헬스장 거울샷 전송)", me: "오 오늘도 오운완? 대단하다!" },
      badChat: { other: "업무 보고서 마감 10분 전입니다.", me: "저 방금 오운완하고 들어왔습니다 (업무 시간 이탈 금지)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 88, "20s": 94, "30s": 92, "40s": 76, "50s": 44 },
      quiz: {
        q: "SNS 인증샷 해시태그 ‘#오운완’의 정확한 풀이는?",
        options: ["오늘 운동 완료", "오전 운전 완료", "오늘 운세 완벽"],
        answer: 0,
        explain: "오운완 = 오늘 운동 완료! 러닝·헬스·필라테스 인증 시 단골로 쓰입니다."
      }
    },
    {
      id: "jeonggwae",
      keyword: "기깔난다",
      sub: "기막히게 멋지거나 맛있을 때 쓰는 감탄사",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#먹방", "#감탄사"],
      lifecycle: "trending",
      origin: "먹방·요리 쇼츠와 사투리 감성 밈이 겹치면서 젊은 층 사이에서 오히려 힙한 감탄사로 역주행.",
      meaning: "음식 맛, 퀄리티, 결과물이 기대 이상으로 훌륭하고 찰질 때 쓰는 말.",
      goodChat: { other: "여기 육회비빔밥 비주얼 좀 봐", me: "와 때깔 진짜 기깔난다 바로 시키자" },
      badChat: { other: "고급 파인다이닝 셰프의 코스 설명 중", me: "셰프님 플레이팅이 기깔나네요 (격식 있는 자리엔 자제)" },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 85, "20s": 90, "30s": 84, "40s": 72, "50s": 65 },
      quiz: {
        q: "최근 먹방 쇼츠에서 음식이 엄청나게 맛있어 보일 때 다시 유행하는 표현은?",
        options: ["기깔난다", "어쩔티비", "별다줄"],
        answer: 0,
        explain: "‘기깔난다’는 구수하면서도 직관적인 느낌 덕분에 쇼츠·릴스에서 다시 인기를 끌고 있습니다."
      }
    },
    {
      id: "yabujin",
      keyword: "그 잡채",
      sub: "‘그 자체’를 발음 그대로 귀엽게 바꾼 표현",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#말장난", "#칭찬밈"],
      lifecycle: "spreading",
      origin: "‘완벽 그 자체’를 빠르게 발음하거나 오타가 난 데서 착안해, 음식 ‘잡채’로 치환해 부르는 언어유희 밈.",
      meaning: "어떤 대상의 특성이나 분위기가 100% 완벽하게 드러날 때 붙이는 강조 표현.",
      goodChat: { other: "오늘 발표 너무 잘했는데?", me: "역시 우리 팀 프로페셔널 그 잡채!" },
      badChat: { other: "거래처 미팅 공식 회의록 작성 중", me: "해당 제안서는 혁신 그 잡채로 평가됨 (문서엔 ‘그 자체’ 사용)" },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 87, "20s": 91, "30s": 79, "40s": 38, "50s": 12 },
      quiz: {
        q: "‘그녀는 청순 그 잡채다’에서 ‘그 잡채’는 원래 어떤 말의 언어유희인가요?",
        options: ["그 자체", "그 자취", "그 잡지"],
        answer: 0,
        explain: "‘그 자체’를 발음이 비슷한 음식 ‘잡채’로 바꿔 부르는 귀여운 말장난 밈입니다."
      }
    },
    {
      id: "jjokppal",
      keyword: "맑눈광",
      sub: "맑은 눈의 광인",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#예능밈", "#직장인"],
      lifecycle: "spreading",
      origin: "SNL 코리아 ‘MZ오피스’ 등에서 해맑고 순수한 표정으로 할 말 다 하며 예측 불가한 행동을 하는 캐릭터에서 폭발.",
      meaning: "겉보기엔 순진하고 맑아 보이지만 속은 단단하거나 집착·광기가 숨어있는 사람.",
      goodChat: { other: "신입이 웃으면서 회식 1차만 하고 칼같이 가던데?", me: "어우 완전 맑눈광 스타일이네 ㅋㅋ" },
      badChat: { other: "진지하게 고민 상담 중인 친구", me: "너 눈빛이 완전 맑눈광 같아 (분위기 파악 필요)" },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 89, "20s": 94, "30s": 90, "40s": 63, "50s": 25 },
      quiz: {
        q: "겉으로는 해맑고 순수해 보이지만 범상치 않은 광기나 마이웨이 기질을 가진 사람을 뜻하는 말은?",
        options: ["맑눈광 (맑은 눈의 광인)", "느좋남", "스불재"],
        answer: 0,
        explain: "맑눈광 = 맑은 눈의 광인! 해맑은 얼굴로 할 말 다 하는 캐릭터를 부를 때 씁니다."
      }
    },
    {
      id: "simsim",
      keyword: "분좋카",
      sub: "분위기 좋은 카페",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#데이트·모임", "#줄임말"],
      lifecycle: "trending",
      origin: "1020 세대의 약속 잡기·인스타 릴스 카페 투어 콘텐츠에서 ‘분위기 좋은 카페’를 3글자로 압축하며 유행.",
      meaning: "사진 찍기 좋고 인테리어와 조명이 예쁜 감성 카페.",
      goodChat: { other: "이번 주말에 홍대서 만나서 뭐 할까?", me: "일단 분좋카 하나 골라서 수다 떨자!" },
      badChat: { other: "노트북으로 급히 3시간 코딩·업무해야 할 때", me: "분좋카 가자! (콘센트 없고 의자 불편할 확률 높음)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 95, "20s": 93, "30s": 64, "40s": 21, "50s": 6 },
      quiz: {
        q: "주말 약속을 잡을 때 자주 쓰는 ‘분좋카’의 뜻으로 알맞은 것은?",
        options: ["분위기 좋은 카페", "분식 좋아하는 카우보이", "분노 조절 카운슬링"],
        answer: 0,
        explain: "분좋카 = 분위기 좋은 카페! 감성 카페를 찾을 때 쓰는 최신 줄임말입니다."
      }
    },
    {
      id: "ajeo",
      keyword: "아샷추",
      sub: "아이스티에 샷 추가",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#카페음료", "#생활밀착"],
      lifecycle: "spreading",
      origin: "복숭아 아이스티에 에스프레소 샷을 추가하는 커스텀 레시피가 카페 업계 공식 메뉴로 자리잡으며 대중화.",
      meaning: "달달한 복숭아 아이스티와 쌉싸름한 에스프레소를 섞은 인기 카페 음료.",
      goodChat: { other: "커피 뭐 시켜줄까?", me: "난 달달하게 아샷추 한 잔 부탁해!" },
      badChat: { other: "전통 찻집에서 어르신과 차 마시는 자리", me: "사장님 여기 쌍화차 아샷추 되나요?" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 94, "20s": 96, "30s": 89, "40s": 60, "50s": 23 },
      quiz: {
        q: "카페 주문 시 자주 등장하는 ‘아샷추’는 어떤 조합의 음료인가요?",
        options: ["아이스티에 에스프레소 샷 추가", "아메리카노에 샷 추가", "아이스크림에 초코 추가"],
        answer: 0,
        explain: "아샷추 = 아이스티 + 샷 추가! 달콤함과 카페인을 동시에 챙기는 인기 메뉴입니다."
      }
    },
    {
      id: "naedonnaesan",
      keyword: "점메추 / 저메추",
      sub: "점심 메뉴 추천 / 저녁 메뉴 추천",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#직장인필수", "#단톡방"],
      lifecycle: "spreading",
      origin: "매일 11시 반만 되면 반복되는 직장인·학생들의 메뉴 고민을 3글자로 줄여 단톡방·커뮤니티 질문 제목으로 정착.",
      meaning: "오늘 점심(또는 저녁)에 뭘 먹으면 좋을지 추천해 달라는 요청.",
      goodChat: { other: "다들 오늘 점메추 좀 ㅠㅠ 아무것도 안 땡김", me: "비 오니까 뜨끈한 칼국수 + 파전 가자!" },
      badChat: { other: "중요한 클라이언트 미팅 안건 정리 중", me: "일단 점메추부터 받겠습니다 (눈치 챙기기)" },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 92, "20s": 96, "30s": 95, "40s": 81, "50s": 49 },
      quiz: {
        q: "오전 11시 30분 회사 메신저에 올라온 ‘님들 점메추 좀요’의 뜻은?",
        options: ["점심 메뉴 추천해 주세요", "점점 매력 추가되는 중", "점검 메일 추후 발송"],
        answer: 0,
        explain: "점메추 = 점심 메뉴 추천, 저메추 = 저녁 메뉴 추천입니다."
      }
    },
    {
      id: "gomin",
      keyword: "억까 / 억텐",
      sub: "억지로 까기 / 억지 텐션",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#게임·방송", "#상황표현"],
      lifecycle: "spreading",
      origin: "게임·인터넷 방송에서 운이 말도 안 되게 나쁘거나 억지 비난을 받을 때 ‘억까(억지로 까다)’, 어색하게 밝은 척할 때 ‘억텐’이라 부르며 확산.",
      meaning: "‘억까’는 근거 없는 비난이나 불운, ‘억텐’은 분위기 띄우려고 억지로 끌어올린 하이텐션.",
      goodChat: { other: "야 버스 정류장 도착하자마자 눈앞에서 출발함", me: "와 오늘 아침부터 세상 억까 심하네" },
      badChat: { other: "선생님: 숙제 안 해온 이유가 뭔가요?", me: "선생님 이건 좀 억까 아닌가요? (책임 회피 금지)" },
      tpo: { friends: "green", sns: "green", work: "red" },
      gen: { "10s": 94, "20s": 92, "30s": 76, "40s": 31, "50s": 9 },
      quiz: {
        q: "분위기를 맞추려고 속으로는 피곤한데 겉으로만 억지로 신난 척할 때 쓰는 말은?",
        options: ["억텐 (억지 텐션)", "갓생", "분좋카"],
        answer: 0,
        explain: "억텐 = 억지 텐션! 반대로 근거 없이 비난하거나 불운이 겹치는 건 ‘억까’라고 합니다."
      }
    },
    {
      id: "kingbat",
      keyword: "킹받네",
      sub: "왕(King)처럼 엄청나게 열받지만 웃긴 상황",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#예능밈", "#리액션"],
      lifecycle: "spreading",
      origin: "‘열받네’에 영어 ‘King(왕)’을 붙여 유머러스하게 승화한 표현으로, 웹툰·유튜브 자막 단골 밈.",
      meaning: "진심으로 화가 난 게 아니라 약 오르면서도 어이없고 웃길 때 쓰는 가벼운 리액션.",
      goodChat: { other: "야 나 너 몰래 네 치킨 마지막 닭다리 먹음 ㅎㅎ", me: "아 진짜 표정까지 개킹받네 ㅋㅋㅋ" },
      badChat: { other: "고객: 배송이 일주일째 지연되고 있습니다.", me: "고객님 많이 킹받으시죠? (CS 응대엔 절대 금지)" },
      tpo: { friends: "green", sns: "green", work: "red" },
      gen: { "10s": 91, "20s": 95, "30s": 88, "40s": 54, "50s": 18 },
      quiz: {
        q: "‘킹받네’를 쓰기에 가장 알맞은 뉘앙스는?",
        options: ["친구가 장난으로 약 올려서 어이없고 웃길 때", "법적 분쟁이 생겨 심각하게 화가 났을 때", "엄숙한 추모 행사에 참석했을 때"],
        answer: 0,
        explain: "‘킹받네’는 진지한 분노가 아니라 장난스럽게 약 오르고 어이없을 때 쓰는 유쾌한 표현입니다."
      }
    },
    {
      id: "seongsu",
      keyword: "텍스트힙 (Text Hip)",
      sub: "독서하고 필사하는 것이 오히려 힙하게 여겨지는 트렌드",
      category: "쇼츠·릴스",
      tags: ["#쇼츠·릴스", "#독서·문화", "#트렌드"],
      lifecycle: "trending",
      origin: "숏폼 시대 역설적으로 북페어, 문학동네 책 인증, 만년필 필사를 SNS에 올리는 Z세대 문화에서 탄생.",
      meaning: "책을 읽고 좋은 문장을 기록·공유하는 행위를 멋지고 감각적인 취미로 즐기는 현상.",
      goodChat: { other: "요즘 다들 왜 이렇게 서점 팝업에 줄 서?", me: "요즘 텍스트힙 유행이라 책 읽는 게 힙하대!" },
      badChat: { other: "독서 토론 동호회 발표 중", me: "전 사실 책 내용은 몰라도 텍스트힙용 소품으로 샀습니다." },
      tpo: { friends: "green", sns: "green", work: "green" },
      gen: { "10s": 81, "20s": 89, "30s": 85, "40s": 59, "50s": 28 },
      quiz: {
        q: "숏폼 전성시대에 오히려 독서·필사·북카페 인증이 멋지게 여겨지는 트렌드를 뜻하는 말은?",
        options: ["텍스트힙 (Text Hip)", "어쩔티비", "스불재"],
        answer: 0,
        explain: "텍스트힙은 글(Text)을 읽고 쓰는 문화를 힙(Hip)하게 소비하는 최신 문화 트렌드입니다."
      }
    },
    {
      id: "hyeonja",
      keyword: "현타 (현실 자각 타임)",
      sub: "몰입하다가 문득 현실을 깨닫고 허무해지는 순간",
      category: "커뮤·일상",
      tags: ["#커뮤·일상", "#공감밈", "#직장·일상"],
      lifecycle: "spreading",
      origin: "게임·덕질·과소비 등에 푹 빠져 있다가 문득 현실로 돌아왔을 때의 허무함을 줄여 부르며 전 세대로 확산.",
      meaning: "열중하던 일이나 상황에서 갑자기 헛웃음이 나오며 현실 감각이 돌아오는 순간.",
      goodChat: { other: "인형뽑기에 3만 원 쓰고 빈손으로 나옴 ㅠ", me: "지갑 열자마자 바로 현타 왔겠네..." },
      badChat: { other: "면접관: 우리 회사 지원 동기가 뭔가요?", me: "취업 준비하다 현타 와서 지원했습니다." },
      tpo: { friends: "green", sns: "green", work: "yellow" },
      gen: { "10s": 90, "20s": 95, "30s": 93, "40s": 78, "50s": 41 },
      quiz: {
        q: "‘새벽에 배달음식 4만 원어치 시켜 먹고 영수증 보니까 현타 온다’에서 ‘현타’의 뜻은?",
        options: ["현실 자각 타임 (문득 밀려오는 허무함)", "현재 타율", "현명한 타이밍"],
        answer: 0,
        explain: "현타 = 현실 자각 타임! 과소비·야근·게임 등 뒤에 문득 정신이 번쩍 드는 순간을 뜻합니다."
      }
    },
    {
      id: "kkondae",
      keyword: "라떼는 말이야 (고인물 판독)",
      sub: "과거 경험을 들먹이며 훈계하는 옛날 유행어",
      category: "커뮤·일상",
      tags: ["#고인물판독", "#직장유머", "#2019"],
      lifecycle: "outdated",
      origin: "‘나 때는 말이야’를 커피 ‘라떼’와 연결해 2019~2020년 크게 유행했으나, 현재는 ‘라떼’라는 말 자체도 옛날 밈 취급.",
      meaning: "옛날 이야기를 꺼내는 사람에게 장난스럽게 쓰던 말이지만, 지금 쓰면 오히려 아재 감성으로 보임.",
      goodChat: { other: "예전엔 회의할 때 다들 ‘라떼는~’ 하면서 웃었지", me: "맞아 그 말 자체도 이제 5년 전 밈이 됐네 ㅋㅋ" },
      badChat: { other: "20대 후배: 요즘 업무 방식이 많이 바뀌었죠?", me: "어허 라떼는 말이야~ (가장 피해야 할 아재 멘트)" },
      tpo: { friends: "yellow", sns: "red", work: "red" },
      gen: { "10s": 48, "20s": 78, "30s": 95, "40s": 94, "50s": 86 },
      quiz: {
        q: "[고인물 판독] ‘라떼는 말이야(나 때는 말이야)’가 처음 대유행했던 시기와 현재 인식으로 맞는 것은?",
        options: ["2019~2020년 유행어라 지금은 오히려 옛날 밈(고인물)에 가깝다", "2026년 10대들이 가장 많이 쓰는 최신 릴스 유행어다", "신상 카페 메뉴 이름이다"],
        answer: 0,
        explain: "‘라떼는 말이야’는 2019~2020년 유행어로, 현재는 고인물 판독용 구세대 밈에 속합니다."
      }
    },
    {
      id: "samgwi",
      keyword: "삼귀다",
      sub: "사귀기 전 썸 타는 단계 (사귀다 앞의 삼귀다)",
      category: "커뮤·일상",
      tags: ["#고인물판독", "#연애밈", "#숫자드립"],
      lifecycle: "outdated",
      origin: "‘사(4)귀다’의 ‘사’를 숫자 4로 보고, 그 전 단계인 썸을 숫자 3에 빗대어 ‘삼(3)귀다’라고 부른 언어유희.",
      meaning: "아직 정식 연인은 아니지만 호감을 주고받는 썸 단계.",
      goodChat: { other: "예전에 썸 타는 걸 삼귀다라고 불렀던 거 기억나?", me: "아 ㅋㅋ 숫자 4 전이라 3귀다! 추억 돋네" },
      badChat: { other: "10대 친구: 우리 요즘 썸 타는 중이야", me: "오 너희 지금 삼귀는 중이구나! (옛날 사람 티 남)" },
      tpo: { friends: "yellow", sns: "yellow", work: "red" },
      gen: { "10s": 51, "20s": 76, "30s": 92, "40s": 83, "50s": 47 },
      quiz: {
        q: "[고인물 판독] 숫자 4(사귀다)의 앞 단계라는 뜻으로 ‘썸’을 일컫던 과거 유행어는?",
        options: ["삼귀다", "내향형 플러팅", "추구미"],
        answer: 0,
        explain: "‘삼귀다’는 2010년대 후반~2020년대 초 유행한 언어유희로, 현재는 고인물 밈으로 분류됩니다."
      }
    }
  ];

  // State management
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      collected: [],
      streak: 0,
      lastDate: "",
      bestScore: 0,
      bestAge: null,
      theme: "dark"
    };
  }

  let state = loadState();
  let currentFilter = "all";
  let searchQuery = "";
  let selectedId = MEMES[0].id;
  let currentMode = "dict"; // "dict" | "quiz"

  // Quiz state
  let quizQuestions = [];
  let quizIndex = 0;
  let quizCorrect = 0;
  let quizAnswered = false;
  let incomingChallenge = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getKstDateStr() {
    const now = new Date(Date.now() + 9 * 3600 * 1000);
    return now.toISOString().slice(0, 10);
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededShuffle(arr, seedStr) {
    let a = hashSeed(seedStr);
    function rand() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getDailyRotation() {
    const dateStr = getKstDateStr();
    const activePool = seededShuffle(MEMES.filter((m) => m.lifecycle !== "outdated"), dateStr + ":active");
    const outdatedPool = seededShuffle(MEMES.filter((m) => m.lifecycle === "outdated"), dateStr + ":outdated");

    const dailyPicks = [
      ...activePool.slice(0, 5),
      ...outdatedPool.slice(0, 1)
    ];
    const pickIds = new Set(dailyPicks.map((m) => m.id));
    const rest = seededShuffle(MEMES.filter((m) => !pickIds.has(m.id)), dateStr + ":rest");
    const orderedMemes = [...dailyPicks, ...rest];
    const dailyQuiz = [
      ...activePool.slice(0, 4),
      ...outdatedPool.slice(0, 1)
    ];

    return { dateStr, pickIds, orderedMemes, dailyQuiz };
  }

  const DAILY = getDailyRotation();
  selectedId = DAILY.orderedMemes[0].id;

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
    saveState();
  }

  function updateHeaderStats() {
    const scEl = document.getElementById("sc-pill");
    const streakEl = document.getElementById("streak-pill");
    const dexEl = document.getElementById("dex-count-badge");

    let sc = 0;
    try {
      if (window.KSnackPass && typeof window.KSnackPass.getProfile === "function") {
        sc = window.KSnackPass.getProfile().coins || 0;
      } else {
        const rawPass = localStorage.getItem("ksnack_pass_v1");
        if (rawPass) sc = JSON.parse(rawPass).coins || 0;
      }
    } catch (_) {}

    if (scEl) scEl.textContent = "💎 " + sc.toLocaleString() + " SC";
    if (streakEl) streakEl.textContent = "🔥 " + (state.streak || 0) + "일";
    if (dexEl) dexEl.textContent = state.collected.length + "/" + MEMES.length;
  }

  function markPortalPlayed(scoreVal) {
    try {
      const raw = localStorage.getItem("ksnack_played_games");
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr) && !arr.includes(GAME_ID)) {
        arr.push(GAME_ID);
        localStorage.setItem("ksnack_played_games", JSON.stringify(arr));
      }
    } catch (_) {}

    try {
      if (window.KSnackPass) {
        if (typeof window.KSnackPass.recordGamePlay === "function") {
          window.KSnackPass.recordGamePlay(GAME_ID, scoreVal || 100);
        }
        if (typeof window.KSnackPass.addReward === "function") {
          window.KSnackPass.addReward(35, 25, "K-밈 30초 사전 능력고사 완료");
        }
      }
    } catch (_) {}
  }

  function getFilteredMemes() {
    const q = searchQuery.trim().toLowerCase();
    return DAILY.orderedMemes.filter((m) => {
      if (currentFilter === "trending" && m.lifecycle !== "trending") return false;
      if (currentFilter === "spreading" && m.lifecycle !== "spreading") return false;
      if (currentFilter === "outdated" && m.lifecycle !== "outdated") return false;
      if (currentFilter === "쇼츠·릴스" && m.category !== "쇼츠·릴스") return false;
      if (currentFilter === "커뮤·일상" && m.category !== "커뮤·일상") return false;
      if (q) {
        const hay = (m.keyword + " " + m.sub + " " + m.meaning + " " + m.tags.join(" ")).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function lifeBadgeHtml(lc) {
    if (lc === "trending") return '<span class="life-badge life-trending">🔥 지금 떡상중</span>';
    if (lc === "spreading") return '<span class="life-badge life-spreading">🌊 확산중</span>';
    return '<span class="life-badge life-outdated">💀 고인물 판독</span>';
  }

  function tpoBadgeHtml(level) {
    if (level === "green") return '<span class="tpo-badge tpo-green">🟢 적극 권장</span>';
    if (level === "yellow") return '<span class="tpo-badge tpo-yellow">🟡 눈치껏 사용</span>';
    return '<span class="tpo-badge tpo-red">🔴 사용 금지</span>';
  }

  function renderRadar() {
    const listEl = document.getElementById("radar-list");
    const countEl = document.getElementById("radar-count");
    const items = getFilteredMemes();
    if (countEl) countEl.textContent = items.length + "개";

    if (!items.length) {
      listEl.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-dim);font-size:13px;">검색 결과가 없습니다.</div>';
      return;
    }

    if (!items.some((x) => x.id === selectedId)) {
      selectedId = items[0].id;
    }

    listEl.innerHTML = items.map((m) => {
      const isCollected = state.collected.includes(m.id);
      const isDailyPick = DAILY.pickIds.has(m.id);
      const activeClass = m.id === selectedId ? "active" : "";
      return `
        <button type="button" class="radar-item ${activeClass}" data-id="${m.id}">
          <div class="radar-top">
            <span class="radar-keyword">
              ${m.keyword}
              ${isCollected ? '<span class="collected-dot" title="도감 수집 완료">✓</span>' : ""}
            </span>
            <span style="display:inline-flex;align-items:center;gap:4px;">
              ${isDailyPick ? '<span class="daily-pick-badge">✨ 오늘의 픽</span>' : ""}
              ${lifeBadgeHtml(m.lifecycle)}
            </span>
          </div>
          <div class="radar-sub">${m.sub}</div>
        </button>
      `;
    }).join("");

    listEl.querySelectorAll(".radar-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedId = btn.getAttribute("data-id");
        renderRadar();
        renderDetail();
      });
    });
  }

  function renderDetail() {
    const cardEl = document.getElementById("detail-card");
    const m = MEMES.find((x) => x.id === selectedId) || MEMES[0];
    const isCollected = state.collected.includes(m.id);

    const genRows = [
      ["10대", m.gen["10s"]],
      ["20대", m.gen["20s"]],
      ["30대", m.gen["30s"]],
      ["40대", m.gen["40s"]],
      ["50대+", m.gen["50s"]]
    ].map(([label, val]) => `
      <div class="gen-row">
        <span>${label}</span>
        <div class="gen-track"><div class="gen-fill" style="width:${val}%"></div></div>
        <span style="text-align:right;color:var(--text-muted)">${val}%</span>
      </div>
    `).join("");

    cardEl.innerHTML = `
      <div class="detail-header">
        <div>
          <div class="detail-tags">
            ${lifeBadgeHtml(m.lifecycle)}
            ${m.tags.map((t) => `<span class="tag-chip">${t}</span>`).join("")}
          </div>
          <h2 class="detail-title">${m.keyword}</h2>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn-primary" id="collect-btn">
            ${isCollected ? "✅ 도감 마스터 완료" : "📌 도감에 수집하기"}
          </button>
          <button type="button" class="btn-kakao" id="share-meme-btn">💬 카톡 공유</button>
        </div>
      </div>

      <div class="three-lines">
        <div class="line-box">
          <div class="line-label">1️⃣ 유래 (Where)</div>
          <p class="line-text">${m.origin}</p>
        </div>
        <div class="line-box">
          <div class="line-label meaning">2️⃣ 핵심 뜻 (What)</div>
          <p class="line-text">${m.meaning}</p>
        </div>
        <div class="line-box">
          <div class="line-label example">3️⃣ 실전 카톡 사용법 비교 (How)</div>
          <div class="chat-compare">
            <div class="chat-box good">
              <div class="chat-tag good">🟢 이렇게 쓰면 인싸</div>
              <div class="bubble-row">
                <div class="bubble-other">${m.goodChat.other}</div>
                <div class="bubble-me">${m.goodChat.me}</div>
              </div>
            </div>
            <div class="chat-box bad">
              <div class="chat-tag bad">🔴 이렇게 쓰면 갑분싸</div>
              <div class="bubble-row">
                <div class="bubble-other">${m.badChat.other}</div>
                <div class="bubble-me">${m.badChat.me}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-card">
          <h4>🚦 상황별 사용 신호등 (TPO)</h4>
          <div class="tpo-list">
            <div class="tpo-row"><span>친구 단톡방</span>${tpoBadgeHtml(m.tpo.friends)}</div>
            <div class="tpo-row"><span>인스타 · 쇼츠 댓글</span>${tpoBadgeHtml(m.tpo.sns)}</div>
            <div class="tpo-row"><span>직장 · 어른 앞</span>${tpoBadgeHtml(m.tpo.work)}</div>
          </div>
        </div>
        <div class="meta-card">
          <h4>📊 세대별 인지도 추정</h4>
          <div class="gen-bars">${genRows}</div>
        </div>
      </div>

      <div class="detail-footer-cta">
        <span style="font-size:13px;color:var(--text-muted);">
          오늘의 밈 익혔다면 <strong>10초 능력고사</strong>로 내 밈 연령을 측정해 보세요!
        </span>
        <button type="button" class="btn-secondary" id="goto-quiz-btn">🧠 내 밈 연령 테스트하기 →</button>
      </div>
    `;

    document.getElementById("collect-btn").addEventListener("click", () => {
      if (!state.collected.includes(m.id)) {
        state.collected.push(m.id);
        saveState();
        updateHeaderStats();
        renderRadar();
        renderDetail();
        showToast(`‘${m.keyword}’ 도감에 수집 완료! (${state.collected.length}/${MEMES.length})`);
      } else {
        showToast("이미 도감에 마스터한 밈입니다.");
      }
    });

    document.getElementById("share-meme-btn").addEventListener("click", () => {
      shareUrl(
        `[K-밈 30초 사전] '${m.keyword}' 뜻 알고 계신가요?`,
        `${m.meaning} — 3줄 요약과 카톡 예시 확인하기!`,
        `https://ksnackgames.com/meme?id=${encodeURIComponent(m.id)}`
      );
    });

    document.getElementById("goto-quiz-btn").addEventListener("click", () => {
      switchMode("quiz");
    });
  }

  function shareUrl(title, desc, url) {
    if (window.KSnackKakao && typeof window.KSnackKakao.share === "function") {
      try {
        window.KSnackKakao.share({ title, description: desc, url });
        return;
      } catch (_) {}
    }
    if (navigator.share) {
      navigator.share({ title, text: desc, url }).catch(() => {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(`${title}\n${desc}\n${url}`).then(() => {
        showToast("공유 링크가 클립보드에 복사되었습니다!");
      });
    } else {
      showToast("링크를 복사해 친구에게 공유해 보세요: " + url);
    }
  }

  // Quiz Mode
  function startQuiz(isRandomPractice = false) {
    if (isRandomPractice) {
      const pool = [...MEMES].sort(() => Math.random() - 0.5);
      quizQuestions = pool.slice(0, 5);
    } else {
      quizQuestions = [...DAILY.dailyQuiz];
    }
    quizIndex = 0;
    quizCorrect = 0;
    quizAnswered = false;
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const box = document.getElementById("quiz-container");
    if (quizIndex >= quizQuestions.length) {
      renderQuizResult();
      return;
    }

    const item = quizQuestions[quizIndex];
    const pct = Math.round((quizIndex / quizQuestions.length) * 100);
    const optHtml = item.quiz.options.map((opt, idx) =>
      `<button type="button" class="quiz-opt" data-idx="${idx}">${idx + 1}. ${opt}</button>`
    ).join("");

    box.innerHTML = `
      <div class="quiz-progress-row">
        <span>문제 ${quizIndex + 1} / ${quizQuestions.length}</span>
        <span>현재 정답 ${quizCorrect}개</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <span class="quiz-q-tag">${item.lifecycle === "outdated" ? "💀 고인물 판독 문제" : "🔥 최신 K-밈 문제"} · ${item.keyword}</span>
      <h3 class="quiz-question">${item.quiz.q}</h3>
      <div class="quiz-options">${optHtml}</div>
      <div id="quiz-feedback-slot"></div>
    `;

    box.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizAnswered) return;
        quizAnswered = true;
        const chosen = Number(btn.getAttribute("data-idx"));
        const isRight = chosen === item.quiz.answer;

        if (isRight) {
          quizCorrect += 1;
          if (!state.collected.includes(item.id)) {
            state.collected.push(item.id);
          }
        }

        box.querySelectorAll(".quiz-opt").forEach((b, i) => {
          b.disabled = true;
          if (i === item.quiz.answer) b.classList.add("correct");
          else if (i === chosen && !isRight) b.classList.add("wrong");
        });

        const fbSlot = document.getElementById("quiz-feedback-slot");
        fbSlot.innerHTML = `
          <div class="quiz-feedback">
            <strong>${isRight ? "🎉 정답입니다!" : "😅 아쉽네요!"}</strong>
            <div style="margin-top:4px;color:var(--text-muted);">${item.quiz.explanation || item.quiz.explain}</div>
          </div>
          <button type="button" class="btn-primary" id="next-q-btn" style="width:100%;">
            ${quizIndex + 1 === quizQuestions.length ? "결과 & 내 밈 연령 확인하기 →" : "다음 문제 →"}
          </button>
        `;

        document.getElementById("next-q-btn").addEventListener("click", () => {
          quizIndex += 1;
          quizAnswered = false;
          renderQuizQuestion();
        });
      });
    });
  }

  function calcMemeAge(correctCount) {
    if (correctCount === 5) return { age: 19, tier: "Z세대 원어민 (트렌드 마스터)", desc: "쇼츠와 커뮤니티의 흐름을 실시간으로 읽는 최상위 감각!" };
    if (correctCount === 4) return { age: 23, tier: "트렌드 얼리어답터", desc: "어지간한 단톡방 드립은 1초 만에 알아듣는 인싸 감각!" };
    if (correctCount === 3) return { age: 29, tier: "현실 밀착 직장인", desc: "핵심 유행어는 알지만 가끔 신조어가 헷갈리는 균형형!" };
    if (correctCount === 2) return { age: 36, tier: "감성 아재 경계선", desc: "옛날 밈은 빠삭한데 요즘 쇼츠 밈 보충이 조금 필요해요!" };
    return { age: 45, tier: "순수 구세대 (아날로그 수호자)", desc: "30초 밈 사전을 한 번만 훑고 다시 도전하면 20대로 회춘 가능!" };
  }

  function renderQuizResult() {
    const box = document.getElementById("quiz-container");
    const score = quizCorrect * 20;
    const res = calcMemeAge(quizCorrect);

    // Update streak & state
    const today = getKstDateStr();
    if (state.lastDate !== today) {
      const yesterday = new Date(Date.now() + 9 * 3600 * 1000 - 86400000).toISOString().slice(0, 10);
      state.streak = state.lastDate === yesterday ? (state.streak || 0) + 1 : 1;
      state.lastDate = today;
    }
    if (score > (state.bestScore || 0)) {
      state.bestScore = score;
      state.bestAge = res.age;
    }
    saveState();
    markPortalPlayed(score);
    updateHeaderStats();

    let challengeResultHtml = "";
    if (incomingChallenge) {
      const win = score > incomingChallenge.score;
      const tie = score === incomingChallenge.score;
      challengeResultHtml = `
        <div style="margin:12px 0;padding:12px;border-radius:12px;background:rgba(255,77,141,0.12);border:1px solid rgba(255,77,141,0.35);font-size:13.5px;font-weight:700;">
          ${win ? `🏆 ${incomingChallenge.name}님(${incomingChallenge.score}점)에게 승리했습니다!` :
            tie ? `🤝 ${incomingChallenge.name}님(${incomingChallenge.score}점)과 무승부!` :
            `🔥 ${incomingChallenge.name}님(${incomingChallenge.score}점)의 기록에 아쉽게 못 미쳤어요!`}
        </div>
      `;
    }

    const genCompare = [
      ["10대 평균", 84],
      ["20대 평균", 88],
      ["30대 평균", 64],
      ["40대+ 평균", 32],
      ["내 점수", score]
    ].map(([label, val]) => `
      <div class="gen-row" style="grid-template-columns:82px 1fr 44px;">
        <span style="${label === "내 점수" ? "color:var(--accent);font-weight:900;" : ""}">${label}</span>
        <div class="gen-track"><div class="gen-fill" style="width:${val}%;${label === "내 점수" ? "background:linear-gradient(90deg,#22d3ee,#10b981);" : ""}"></div></div>
        <span style="text-align:right;">${val}점</span>
      </div>
    `).join("");

    let nickname = "나";
    try {
      if (window.KSnackPass && typeof window.KSnackPass.getProfile === "function") {
        nickname = window.KSnackPass.getProfile().nickname || "나";
      }
    } catch (_) {}

    const challengeParam = encodeURIComponent(`${nickname}:${score}:${res.age}`);
    const shareChallengeUrl = `https://ksnackgames.com/meme?challenge=${challengeParam}`;

    box.innerHTML = `
      <div class="result-hero">
        <div style="font-size:13px;font-weight:800;color:var(--text-muted);">5문제 중 ${quizCorrect}개 정답 (${score}점)</div>
        <div class="result-age">밈 연령 ${res.age}세</div>
        <div class="result-tier">${res.tier}</div>
        <p style="margin:4px 0 0;font-size:13.5px;color:var(--text-muted);">${res.desc}</p>
        ${challengeResultHtml}
        <div class="result-reward-box">✅ 정복 완료 · +35 SC 적립 · 🔥 연속 ${state.streak}일째</div>
      </div>

      <div class="meta-card" style="margin-bottom:16px;">
        <h4>📊 세대별 평균 대비 내 위치</h4>
        <div class="gen-bars">${genCompare}</div>
      </div>

      <div class="result-actions">
        <button type="button" class="btn-kakao" id="share-result-btn">💬 카톡으로 밈 연령 대결 보내기</button>
        <button type="button" class="btn-primary" id="retry-quiz-btn">🔄 새 문제로 다시 도전</button>
        <button type="button" class="btn-secondary" id="back-dict-btn">📖 30초 사전으로 복습</button>
      </div>
    `;

    document.getElementById("share-result-btn").addEventListener("click", () => {
      shareUrl(
        `내 밈 연령은 ${res.age}세 (${score}점)! 너는 몇 살이야?`,
        `[${res.tier}] K-밈 30초 사전 능력고사에 도전해 보세요!`,
        shareChallengeUrl
      );
    });

    document.getElementById("retry-quiz-btn").addEventListener("click", () => startQuiz(true));
    document.getElementById("back-dict-btn").addEventListener("click", () => switchMode("dict"));
  }

  function switchMode(mode) {
    currentMode = mode;
    const dictEl = document.getElementById("view-dict");
    const quizEl = document.getElementById("view-quiz");
    const tabDict = document.getElementById("tab-dict");
    const tabQuiz = document.getElementById("tab-quiz");

    if (mode === "quiz") {
      dictEl.style.display = "none";
      quizEl.style.display = "block";
      tabDict.classList.remove("active");
      tabQuiz.classList.add("active");
      startQuiz();
    } else {
      quizEl.style.display = "none";
      dictEl.style.display = "block";
      tabQuiz.classList.remove("active");
      tabDict.classList.add("active");
      renderRadar();
      renderDetail();
    }
  }

  function renderDexModal() {
    const grid = document.getElementById("dex-grid");
    grid.innerHTML = MEMES.map((m) => {
      const ok = state.collected.includes(m.id);
      return `
        <button type="button" class="dex-card ${ok ? "" : "locked"}" data-id="${m.id}" style="text-align:left;color:var(--text);">
          <div style="font-weight:800;margin-bottom:4px;">${ok ? "✅ " : "🔒 "}${m.keyword}</div>
          <div style="font-size:11.5px;color:var(--text-muted);">${ok ? m.sub : "사전 수집 또는 퀴즈 정답 시 해금"}</div>
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".dex-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedId = btn.getAttribute("data-id");
        document.getElementById("dex-modal").classList.remove("open");
        switchMode("dict");
      });
    });
  }

  function initQueryParams() {
    const params = new URLSearchParams(location.search);
    const idParam = params.get("id");
    if (idParam && MEMES.some((m) => m.id === idParam)) {
      selectedId = idParam;
    }
    const ch = params.get("challenge");
    if (ch) {
      const parts = decodeURIComponent(ch).split(":");
      if (parts.length >= 3) {
        incomingChallenge = {
          name: parts[0] || "친구",
          score: Number(parts[1]) || 0,
          age: Number(parts[2]) || 25
        };
        const banner = document.getElementById("challenge-banner");
        const textEl = document.getElementById("challenge-text");
        if (banner && textEl) {
          textEl.textContent = `⚔️ ${incomingChallenge.name}님(밈 연령 ${incomingChallenge.age}세 · ${incomingChallenge.score}점)의 도전장이 도착했습니다!`;
          banner.classList.add("show");
        }
      }
    }
  }

  function init() {
    applyTheme(state.theme || "dark");
    const dateChip = document.getElementById("daily-date-chip");
    if (dateChip) {
      const parts = DAILY.dateStr.split("-");
      dateChip.textContent = `${Number(parts[1])}.${Number(parts[2])} KST`;
    }
    initQueryParams();
    updateHeaderStats();
    renderRadar();
    renderDetail();

    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    document.getElementById("tab-dict").addEventListener("click", () => switchMode("dict"));
    document.getElementById("tab-quiz").addEventListener("click", () => switchMode("quiz"));
    document.getElementById("accept-challenge-btn").addEventListener("click", () => switchMode("quiz"));

    document.getElementById("filter-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      document.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.getAttribute("data-filter");
      renderRadar();
      renderDetail();
    });

    document.getElementById("meme-search").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderRadar();
      renderDetail();
    });

    const modal = document.getElementById("dex-modal");
    document.getElementById("dex-open-btn").addEventListener("click", () => {
      renderDexModal();
      modal.classList.add("open");
    });
    document.getElementById("dex-close-btn").addEventListener("click", () => {
      modal.classList.remove("open");
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
