// ============================================================================
// K-스낵게임즈 (K-Snack Games) - 게임별 풀-블리드 SVG 일러스트레이션 엔진
// ============================================================================

window.GAME_ILLUSTRATIONS = {
  "korea-life-sim": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-kls" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="55%" stop-color="#7c2d12"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
        <linearGradient id="gold-kls" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-kls)"/>
      <circle cx="380" cy="65" r="85" fill="#fbbf24" opacity="0.18"/>
      <circle cx="95" cy="215" r="95" fill="#fb7185" opacity="0.15"/>
      <!-- 도시 스카이라인 -->
      <g fill="#0f172a" opacity="0.55">
        <rect x="20" y="130" width="46" height="140" rx="4"/>
        <rect x="74" y="95" width="52" height="175" rx="4"/>
        <rect x="134" y="145" width="40" height="125" rx="4"/>
        <rect x="315" y="110" width="56" height="160" rx="4"/>
        <rect x="380" y="80" width="64" height="190" rx="4"/>
      </g>
      <!-- 창문 불빛 -->
      <g fill="#fde047" opacity="0.75">
        <rect x="86" y="112" width="8" height="10" rx="1"/><rect x="104" y="112" width="8" height="10" rx="1"/>
        <rect x="86" y="132" width="8" height="10" rx="1"/><rect x="104" y="132" width="8" height="10" rx="1"/>
        <rect x="394" y="98" width="10" height="12" rx="1"/><rect x="414" y="98" width="10" height="12" rx="1"/>
        <rect x="394" y="122" width="10" height="12" rx="1"/><rect x="414" y="122" width="10" height="12" rx="1"/>
      </g>
      <!-- 상승 그래프 라인 -->
      <polyline points="35,235 120,195 190,210 265,135 340,148 435,52" fill="none" stroke="#4ade80" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="435,52 414,55 429,72" fill="#4ade80"/>
      <!-- 중앙 메인 일러스트: 황금 수저 & 서류가방 -->
      <g transform="translate(175, 58)">
        <rect x="0" y="45" width="130" height="92" rx="16" fill="#0f172a" stroke="url(#gold-kls)" stroke-width="4"/>
        <path d="M44 45 V30 C44 22 86 22 86 30 V45" fill="none" stroke="url(#gold-kls)" stroke-width="5"/>
        <rect x="0" y="82" width="130" height="8" fill="#f59e0b" opacity="0.8"/>
        <circle cx="65" cy="86" r="14" fill="url(#gold-kls)"/>
        <text x="65" y="91" text-anchor="middle" font-size="15" font-weight="900" fill="#78350f">₩</text>
      </g>
      <!-- 코인 & 반짝이 -->
      <g class="illus-float">
        <circle cx="135" cy="82" r="20" fill="url(#gold-kls)" stroke="#fff7ed" stroke-width="2.5"/>
        <text x="135" y="89" text-anchor="middle" font-size="18" font-weight="900" fill="#78350f">$</text>
        <circle cx="352" cy="112" r="17" fill="url(#gold-kls)" stroke="#fff7ed" stroke-width="2"/>
        <text x="352" y="118" text-anchor="middle" font-size="15" font-weight="900" fill="#78350f">★</text>
      </g>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="3" fill="#fef3c7" opacity="0.95">흙수저 → 0.1% 재벌 역전</text>
    </svg>
  `,

  "mbti-match": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-mbti-match" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="55%" stop-color="#6d28d9"/>
          <stop offset="100%" stop-color="#db2777"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-mbti-match)"/>
      <circle cx="120" cy="130" r="85" fill="#a855f7" opacity="0.25"/>
      <circle cx="360" cy="130" r="85" fill="#ec4899" opacity="0.25"/>
      <!-- 중앙 영수증 카드 -->
      <rect x="155" y="28" width="170" height="214" rx="12" fill="#ffffff" stroke="#fde047" stroke-width="3"/>
      <text x="240" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#6b7280">K-SNACK PSYCHO LAB</text>
      <text x="240" y="92" text-anchor="middle" font-size="16" font-weight="900" fill="#111827">ENFP × INTP</text>
      <rect x="180" y="106" width="120" height="54" rx="8" fill="#f3e8ff"/>
      <text x="240" y="143" text-anchor="middle" font-size="30" font-weight="900" fill="#7c3aed">88점</text>
      <rect x="176" y="172" width="128" height="10" rx="5" fill="#ecfdf5"/>
      <rect x="176" y="188" width="128" height="10" rx="5" fill="#fef2f2"/>
      <rect x="176" y="204" width="128" height="10" rx="5" fill="#eff6ff"/>
      <text x="240" y="232" text-anchor="middle" font-size="10" font-weight="800" fill="#db2777">💘 썸·직장·찐친 판독</text>
      <!-- 좌우 말풍선 배지 -->
      <rect x="28" y="42" width="96" height="34" rx="17" fill="#fee500"/><text x="76" y="64" text-anchor="middle" font-size="13" font-weight="900" fill="#191919">💬 썸 지수 74%</text>
      <rect x="356" y="186" width="98" height="34" rx="17" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/><text x="405" y="208" text-anchor="middle" font-size="12" font-weight="900" fill="#38bdf8">256종 팩폭</text>
    </svg>
  `,

  "mbti-survival-game": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-mbti" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f0728"/>
          <stop offset="50%" stop-color="#4c1d95"/>
          <stop offset="100%" stop-color="#be185d"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-mbti)"/>
      <circle cx="150" cy="135" r="105" fill="#8b5cf6" opacity="0.22"/>
      <circle cx="330" cy="135" r="105" fill="#ec4899" opacity="0.22"/>
      <!-- 왼쪽: 사회화 가면 (웃는 마스크) -->
      <g transform="translate(88, 62)">
        <path d="M10 15 Q65 -5 120 15 L112 95 Q65 135 18 95 Z" fill="#f8fafc" stroke="#38bdf8" stroke-width="4"/>
        <path d="M35 48 Q45 36 55 48" fill="none" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M75 48 Q85 36 95 48" fill="none" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M40 76 Q65 98 90 76" fill="none" stroke="#ec4899" stroke-width="5" stroke-linecap="round"/>
      </g>
      <!-- 중앙 번개 VS -->
      <polygon points="248,42 222,126 244,126 226,204 274,112 250,112" fill="#fde047" stroke="#fff" stroke-width="2"/>
      <!-- 오른쪽: 야생의 본능 (다크/네온) -->
      <g transform="translate(272, 62)">
        <path d="M10 15 Q65 -5 120 15 L112 95 Q65 135 18 95 Z" fill="#1e1b4b" stroke="#f43f5e" stroke-width="4"/>
        <line x1="34" y1="42" x2="56" y2="54" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
        <line x1="96" y1="42" x2="74" y2="54" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
        <circle cx="45" cy="58" r="5" fill="#fde047"/>
        <circle cx="85" cy="58" r="5" fill="#fde047"/>
        <path d="M40 88 L52 78 L65 88 L78 78 L90 88" fill="none" stroke="#f43f5e" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <!-- MBTI 떠다니는 배지 -->
      <g font-weight="900" font-size="13" text-anchor="middle">
        <rect x="26" y="28" width="58" height="26" rx="13" fill="#0ea5e9"/><text x="55" y="46" fill="#fff">ENTP</text>
        <rect x="394" y="28" width="58" height="26" rx="13" fill="#f43f5e"/><text x="423" y="46" fill="#fff">INFP</text>
        <rect x="32" y="198" width="58" height="26" rx="13" fill="#10b981"/><text x="61" y="216" fill="#fff">ISTJ</text>
        <rect x="388" y="198" width="58" height="26" rx="13" fill="#a855f7"/><text x="417" y="216" fill="#fff">ENFJ</text>
      </g>
      <text x="240" y="246" text-anchor="middle" font-size="15" font-weight="900" letter-spacing="2" fill="#fbcfe8">본능 vs 사회화 가면</text>
    </svg>
  `,

  "convenience-store-sim": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-cvs" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#042f2e"/>
          <stop offset="100%" stop-color="#0e7490"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-cvs)"/>
      <!-- 24H 네온 간판 -->
      <rect x="120" y="28" width="240" height="52" rx="12" fill="#0f172a" stroke="#22d3ee" stroke-width="4"/>
      <text x="240" y="62" text-anchor="middle" font-size="26" font-weight="900" fill="#67e8f9" letter-spacing="3">24H OPEN</text>
      <!-- 삼각김밥 & 컵라면 -->
      <g transform="translate(115, 108)">
        <polygon points="55,0 110,95 0,95" fill="#f8fafc" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="35,45 75,45 88,95 22,95" fill="#1e293b"/>
        <rect x="38" y="16" width="34" height="18" rx="4" fill="#f97316"/>
      </g>
      <g transform="translate(265, 114)">
        <polygon points="10,15 100,15 88,92 22,92" fill="#ef4444" stroke="#fff" stroke-width="3.5"/>
        <ellipse cx="55" cy="15" rx="46" ry="10" fill="#fef08a" stroke="#fff" stroke-width="3"/>
        <text x="55" y="64" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">라면</text>
      </g>
      <text x="240" y="242" text-anchor="middle" font-size="15" font-weight="900" fill="#a5f3fc">새벽 2시 진상 손님 방어전</text>
    </svg>
  `,

  "seoul-room-hunter": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-room" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#022c22"/>
          <stop offset="100%" stop-color="#059669"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-room)"/>
      <!-- 원룸 빌딩 -->
      <rect x="135" y="45" width="210" height="175" rx="14" fill="#0f172a" stroke="#34d399" stroke-width="4"/>
      <g fill="#fde047">
        <rect x="160" y="70" width="42" height="36" rx="5"/>
        <rect x="219" y="70" width="42" height="36" rx="5" fill="#334155"/>
        <rect x="278" y="70" width="42" height="36" rx="5"/>
        <rect x="160" y="122" width="42" height="36" rx="5" fill="#334155"/>
        <rect x="219" y="122" width="42" height="36" rx="5"/>
        <rect x="278" y="122" width="42" height="36" rx="5"/>
      </g>
      <!-- 돋보기 -->
      <circle cx="310" cy="145" r="44" fill="rgba(52,211,153,0.22)" stroke="#fef08a" stroke-width="6"/>
      <line x1="342" y1="177" x2="380" y2="215" stroke="#fef08a" stroke-width="10" stroke-linecap="round"/>
      <text x="240" y="246" text-anchor="middle" font-size="15" font-weight="900" fill="#a7f3d0">1000 / 55 풀옵션의 비밀</text>
    </svg>
  `,

  "nunchi-survival": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-nun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#4a044e"/>
          <stop offset="100%" stop-color="#db2777"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-nun)"/>
      <!-- 눈치 눈알 한 쌍 -->
      <g transform="translate(120, 72)">
        <ellipse cx="62" cy="52" rx="54" ry="38" fill="#fff" stroke="#0f172a" stroke-width="5"/>
        <circle cx="80" cy="52" r="20" fill="#0f172a"/>
        <circle cx="86" cy="45" r="6" fill="#fff"/>
        <ellipse cx="178" cy="52" rx="54" ry="38" fill="#fff" stroke="#0f172a" stroke-width="5"/>
        <circle cx="196" cy="52" r="20" fill="#0f172a"/>
        <circle cx="202" cy="45" r="6" fill="#fff"/>
      </g>
      <rect x="330" y="42" width="90" height="40" rx="18" fill="#fde047"/>
      <text x="375" y="68" text-anchor="middle" font-size="20" font-weight="900" fill="#0f172a">눈치 !?</text>
      <text x="240" y="238" text-anchor="middle" font-size="15" font-weight="900" fill="#fbcfe8">회식 · 단톡방 심리 서바이벌</text>
    </svg>
  `,

  "kkondae-meter": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-kk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#451a03"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-kk)"/>
      <!-- 게이지 반원 -->
      <path d="M110 185 A130 130 0 0 1 370 185" fill="none" stroke="#1e293b" stroke-width="26" stroke-linecap="round"/>
      <path d="M110 185 A130 130 0 0 1 350 115" fill="none" stroke="#ef4444" stroke-width="26" stroke-linecap="round"/>
      <line x1="240" y1="185" x2="335" y2="105" stroke="#fef08a" stroke-width="7" stroke-linecap="round"/>
      <circle cx="240" cy="185" r="14" fill="#fef08a"/>
      <text x="240" y="148" text-anchor="middle" font-size="28" font-weight="900" fill="#fff">99%</text>
      <text x="240" y="238" text-anchor="middle" font-size="15" font-weight="900" fill="#fde68a">"라떼는 말이야..." 측정기</text>
    </svg>
  `,

  "subway-seat-rush": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-sub" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#064e3b"/>
          <stop offset="100%" stop-color="#0284c7"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-sub)"/>
      <!-- 지하철 열차 전면 -->
      <rect x="135" y="34" width="210" height="175" rx="28" fill="#e2e8f0" stroke="#0f172a" stroke-width="5"/>
      <rect x="155" y="54" width="170" height="72" rx="14" fill="#0f172a"/>
      <rect x="175" y="42" width="130" height="16" rx="8" fill="#22c55e"/>
      <text x="240" y="98" text-anchor="middle" font-size="22" font-weight="900" fill="#4ade80">2호선 급행</text>
      <circle cx="178" cy="168" r="14" fill="#fde047"/>
      <circle cx="302" cy="168" r="14" fill="#fde047"/>
      <text x="240" y="242" text-anchor="middle" font-size="15" font-weight="900" fill="#bae6fd">0.3초 빈자리 사수 게임</text>
    </svg>
  `,

  "lunch-roulette": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-lun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#7f1d1d"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-lun)"/>
      <!-- 룰렛 원판 -->
      <g transform="translate(240, 125)">
        <circle r="86" fill="#fff" stroke="#0f172a" stroke-width="6"/>
        <path d="M0,0 L0,-86 A86,86 0 0,1 86,0 Z" fill="#f97316"/>
        <path d="M0,0 L86,0 A86,86 0 0,1 0,86 Z" fill="#eab308"/>
        <path d="M0,0 L0,86 A86,86 0 0,1 -86,0 Z" fill="#10b981"/>
        <path d="M0,0 L-86,0 A86,86 0 0,1 0,-86 Z" fill="#ec4899"/>
        <circle r="18" fill="#0f172a" stroke="#fff" stroke-width="4"/>
      </g>
      <polygon points="240,26 226,52 254,52" fill="#fde047" stroke="#0f172a" stroke-width="3"/>
      <text x="240" y="244" text-anchor="middle" font-size="15" font-weight="900" fill="#fef3c7">오늘 점심 뭐 먹지? 룰렛</text>
    </svg>
  `,

  "kakao-luck-defense": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-kld" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#090d16"/>
          <stop offset="55%" stop-color="#4c1d95"/>
          <stop offset="100%" stop-color="#e11d48"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-kld)"/>
      <circle cx="240" cy="128" r="98" fill="#fb7185" opacity="0.18"/>
      <!-- 4x4 미니 보드 -->
      <g transform="translate(174, 62)" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5">
        <rect x="0" y="0" width="132" height="132" rx="14"/>
        <line x1="44" y1="0" x2="44" y2="132" stroke="#1e293b" stroke-width="2"/>
        <line x1="88" y1="0" x2="88" y2="132" stroke="#1e293b" stroke-width="2"/>
        <line x1="0" y1="44" x2="132" y2="44" stroke="#1e293b" stroke-width="2"/>
        <line x1="0" y1="88" x2="132" y2="88" stroke="#1e293b" stroke-width="2"/>
        <circle cx="22" cy="22" r="14" fill="#0284c7" stroke="#38bdf8"/>
        <circle cx="66" cy="66" r="16" fill="#e11d48" stroke="#fde047" stroke-width="3"/>
        <circle cx="110" cy="110" r="14" fill="#ca8a04" stroke="#facc15"/>
      </g>
      <!-- 좌우 주사위 & 번개 -->
      <g class="illus-float">
        <rect x="74" y="88" width="54" height="54" rx="12" fill="#f8fafc" stroke="#facc15" stroke-width="3"/>
        <circle cx="91" cy="105" r="4.5" fill="#e11d48"/>
        <circle cx="111" cy="125" r="4.5" fill="#e11d48"/>
        <circle cx="101" cy="115" r="4.5" fill="#e11d48"/>
        <polygon points="376,68 352,120 374,120 360,168 402,110 380,110" fill="#fde047" stroke="#fff" stroke-width="2"/>
      </g>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="2" fill="#fef08a">30웨이브 운빨 가챠 디펜스</text>
    </svg>
  `,

  "battery-run-game": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-bat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#0e7490"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-bat)"/>
      <rect x="135" y="48" width="210" height="145" rx="16" fill="#f8fafc" stroke="#0f172a" stroke-width="5"/>
      <rect x="155" y="72" width="170" height="16" rx="6" fill="#cbd5e1"/>
      <rect x="155" y="100" width="120" height="12" rx="6" fill="#cbd5e1"/>
      <g transform="translate(210, 96) rotate(-14)">
        <rect x="0" y="0" width="110" height="48" rx="10" fill="none" stroke="#ef4444" stroke-width="6"/>
        <text x="55" y="33" text-anchor="middle" font-size="24" font-weight="900" fill="#ef4444">결재 완료</text>
      </g>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" fill="#a5f3fc">5시 50분 초고속 칼퇴 러시</text>
    </svg>
  `,

  "lunch-battle-game": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-lbg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#451a03"/>
          <stop offset="100%" stop-color="#ea580c"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-lbg)"/>
      <circle cx="240" cy="128" r="88" fill="#fef3c7" stroke="#f59e0b" stroke-width="6"/>
      <circle cx="240" cy="128" r="62" fill="none" stroke="#f97316" stroke-width="3" stroke-dasharray="8 6"/>
      <text x="200" y="136" text-anchor="middle" font-size="42">🍜</text>
      <text x="282" y="136" text-anchor="middle" font-size="42">🍖</text>
      <text x="240" y="78" text-anchor="middle" font-size="16" font-weight="900" fill="#b91c1c">VS</text>
      <text x="240" y="244" text-anchor="middle" font-size="16" font-weight="900" fill="#fef08a">10초 링아웃 점메추 아레나</text>
    </svg>
  `,

  "trade-game": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-trd" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#022c22"/>
          <stop offset="100%" stop-color="#065f46"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-trd)"/>
      <polyline points="40,180 120,90 190,195 265,75 340,205 435,65" fill="none" stroke="#ef4444" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="40,195 140,145 220,165 310,95 435,140" fill="none" stroke="#38bdf8" stroke-width="4" stroke-dasharray="8 6"/>
      <rect x="65" y="42" width="110" height="36" rx="10" fill="#ef4444"/>
      <text x="120" y="66" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">떡상 롱 🔥</text>
      <rect x="305" y="162" width="110" height="36" rx="10" fill="#2563eb"/>
      <text x="360" y="186" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">떡락 숏 📉</text>
      <text x="240" y="242" text-anchor="middle" font-size="16" font-weight="900" fill="#a7f3d0">K-모의 거래소 인간 지표 측정</text>
    </svg>
  `,

  "balance-game": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-bal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#4c0519"/>
          <stop offset="50%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#1e3a8a"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-bal)"/>
      <circle cx="120" cy="135" r="95" fill="#f43f5e" opacity="0.18"/>
      <circle cx="360" cy="135" r="95" fill="#3b82f6" opacity="0.18"/>
      <rect x="38" y="54" width="168" height="128" rx="18" fill="#1e1b4b" fill-opacity="0.7" stroke="#fb7185" stroke-width="3.5"/>
      <text x="122" y="108" text-anchor="middle" font-size="42">🌶️</text>
      <text x="122" y="148" text-anchor="middle" font-size="18" font-weight="900" fill="#ffe4e6">얼큰 짬뽕</text>
      <text x="122" y="168" text-anchor="middle" font-size="12" font-weight="700" fill="#fda4af">49%</text>
      <rect x="274" y="54" width="168" height="128" rx="18" fill="#0f172a" fill-opacity="0.8" stroke="#60a5fa" stroke-width="3.5"/>
      <text x="358" y="108" text-anchor="middle" font-size="42">🍝</text>
      <text x="358" y="148" text-anchor="middle" font-size="18" font-weight="900" fill="#dbeafe">달콤 짜장</text>
      <text x="358" y="168" text-anchor="middle" font-size="12" font-weight="700" fill="#93c5fd">51%</text>
      <circle cx="240" cy="118" r="24" fill="#090d16" stroke="#fbbf24" stroke-width="3.5"/>
      <text x="240" y="124" text-anchor="middle" font-size="15" font-weight="900" fill="#fde047">VS</text>
      <text x="240" y="232" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#f8fafc">528종 극한 밸런스 게임</text>
    </svg>
  `,

  "vault-king": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-vk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="50%" stop-color="#78350f"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-vk)"/>
      <circle cx="240" cy="126" r="105" fill="#fbbf24" opacity="0.22"/>
      <g class="illus-float">
        <rect x="145" y="42" width="190" height="156" rx="26" fill="#0f172a" stroke="#fbbf24" stroke-width="5"/>
        <circle cx="240" cy="120" r="46" fill="#1e293b" stroke="#f59e0b" stroke-width="5"/>
        <circle cx="240" cy="120" r="16" fill="#fbbf24"/>
        <line x1="240" y1="84" x2="240" y2="156" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
        <line x1="204" y1="120" x2="276" y2="120" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
      </g>
      <text x="90" y="96" text-anchor="middle" font-size="44">💎</text>
      <text x="392" y="96" text-anchor="middle" font-size="44">💰</text>
      <text x="95" y="185" text-anchor="middle" font-size="34">🪙</text>
      <text x="385" y="185" text-anchor="middle" font-size="34">🔑</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#fef3c7">999억 황금 금고 털기</text>
    </svg>
  `,

  "vibe-arcade": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-va" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3b0764"/>
          <stop offset="55%" stop-color="#6d28d9"/>
          <stop offset="100%" stop-color="#ec4899"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-va)"/>
      <circle cx="240" cy="125" r="108" fill="#f472b6" opacity="0.24"/>
      <g class="illus-float">
        <rect x="138" y="38" width="204" height="162" rx="28" fill="#0f172a" fill-opacity="0.88" stroke="#e879f9" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="88">🕹️</text>
      </g>
      <text x="82" y="88" text-anchor="middle" font-size="40">✨</text>
      <text x="398" y="88" text-anchor="middle" font-size="40">🚀</text>
      <text x="86" y="188" text-anchor="middle" font-size="34">🤖</text>
      <text x="394" y="188" text-anchor="middle" font-size="34">🎰</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#fae8ff">AI 앱 팝업스토어 500+</text>
    </svg>
  `,

  "realtime-trends": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-rt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="50%" stop-color="#0891b2"/>
          <stop offset="100%" stop-color="#7c3aed"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-rt)"/>
      <circle cx="240" cy="125" r="105" fill="#22d3ee" opacity="0.22"/>
      <g class="illus-float">
        <rect x="145" y="42" width="190" height="154" rx="28" fill="#09090b" fill-opacity="0.82" stroke="#22d3ee" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="82">📊</text>
      </g>
      <text x="84" y="92" text-anchor="middle" font-size="40">🔥</text>
      <text x="396" y="92" text-anchor="middle" font-size="40">📈</text>
      <text x="88" y="186" text-anchor="middle" font-size="34">🧾</text>
      <text x="392" y="186" text-anchor="middle" font-size="34">⚡</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#cffafe">실시간 검색어 Top 10</text>
    </svg>
  `,

  "k-snack-meme": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-meme" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="52%" stop-color="#be185d"/>
          <stop offset="100%" stop-color="#7c3aed"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-meme)"/>
      <circle cx="240" cy="125" r="108" fill="#f472b6" opacity="0.24"/>
      <g class="illus-float">
        <rect x="142" y="40" width="196" height="158" rx="28" fill="#0f172a" fill-opacity="0.85" stroke="#f472b6" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="84">💬</text>
      </g>
      <text x="84" y="90" text-anchor="middle" font-size="38">🔥</text>
      <text x="396" y="90" text-anchor="middle" font-size="38">🧠</text>
      <text x="86" y="186" text-anchor="middle" font-size="34">🍀</text>
      <text x="394" y="186" text-anchor="middle" font-size="34">💀</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#fce7f3">K-MEME 30S · DICTIONARY</text>
    </svg>
  `,

  "nbbang": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-nb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#064e3b"/>
          <stop offset="55%" stop-color="#047857"/>
          <stop offset="100%" stop-color="#10b981"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-nb)"/>
      <circle cx="240" cy="125" r="105" fill="#6ee7b7" opacity="0.2"/>
      <g class="illus-float">
        <rect x="145" y="42" width="190" height="154" rx="28" fill="#022c22" fill-opacity="0.82" stroke="#34d399" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="86">💸</text>
      </g>
      <text x="84" y="92" text-anchor="middle" font-size="42">🍻</text>
      <text x="396" y="92" text-anchor="middle" font-size="42">🧾</text>
      <text x="88" y="186" text-anchor="middle" font-size="34">🪙</text>
      <text x="392" y="186" text-anchor="middle" font-size="34">⚡</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#d1fae5">1초 컷 회식 N빵 정산기</text>
    </svg>
  `,

  "imageresizer": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-ir" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="55%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#06b6d4"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-ir)"/>
      <circle cx="240" cy="125" r="108" fill="#67e8f9" opacity="0.22"/>
      <g class="illus-float">
        <rect x="142" y="40" width="196" height="158" rx="28" fill="#0f172a" fill-opacity="0.85" stroke="#38bdf8" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="88">🖼️</text>
      </g>
      <text x="82" y="90" text-anchor="middle" font-size="40">📐</text>
      <text x="398" y="90" text-anchor="middle" font-size="40">⚡</text>
      <text x="86" y="188" text-anchor="middle" font-size="34">✨</text>
      <text x="394" y="188" text-anchor="middle" font-size="34">📦</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#e0f2fe">이미지 변환 · 500KB 압축</text>
    </svg>
  `,

  "mp3tomp4": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-m2m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2e1065"/>
          <stop offset="55%" stop-color="#7c3aed"/>
          <stop offset="100%" stop-color="#d946ef"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-m2m)"/>
      <circle cx="240" cy="125" r="108" fill="#f0abfc" opacity="0.22"/>
      <g class="illus-float">
        <rect x="142" y="40" width="196" height="158" rx="28" fill="#0f172a" fill-opacity="0.85" stroke="#c084fc" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="88">🎵</text>
      </g>
      <text x="82" y="90" text-anchor="middle" font-size="40">🎧</text>
      <text x="398" y="90" text-anchor="middle" font-size="40">🎬</text>
      <text x="86" y="188" text-anchor="middle" font-size="34">🌊</text>
      <text x="394" y="188" text-anchor="middle" font-size="34">✨</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#f5d0fe">MP3 → MP4 커버 영상화</text>
    </svg>
  `,

  "videoeditor": `
    <svg viewBox="0 0 480 270" class="illus-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-ve" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#4c0519"/>
          <stop offset="55%" stop-color="#e11d48"/>
          <stop offset="100%" stop-color="#f97316"/>
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-ve)"/>
      <circle cx="240" cy="125" r="108" fill="#fda4af" opacity="0.24"/>
      <g class="illus-float">
        <rect x="142" y="40" width="196" height="158" rx="28" fill="#0f172a" fill-opacity="0.85" stroke="#fb7185" stroke-width="4"/>
        <text x="240" y="138" text-anchor="middle" font-size="88">🎬</text>
      </g>
      <text x="82" y="90" text-anchor="middle" font-size="40">✂️</text>
      <text x="398" y="90" text-anchor="middle" font-size="40">⚡</text>
      <text x="86" y="188" text-anchor="middle" font-size="34">🎨</text>
      <text x="394" y="188" text-anchor="middle" font-size="34">📱</text>
      <text x="240" y="238" text-anchor="middle" font-size="16" font-weight="900" letter-spacing="1.5" fill="#ffe4e6">쇼츠·유튜브 영상 조정 스튜디오</text>
    </svg>
  `
};
