// index.html 정적 프리렌더 스크립트
// games.json 을 기준으로 아래 영역을 HTML에 직접 채워 넣어, JS를 실행하지 않는 검색 크롤러(네이버 Yeti 등)도
// 게임 목록·공략 요약·구조화 데이터를 읽을 수 있도록 합니다. app.js 는 로드 후 같은 영역을 다시 그립니다.
//
// 사용법: games.json 수정 후 `node scripts/prerender.mjs` 실행 (여러 번 실행해도 안전)
import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const SITE = 'https://ksnackgames.com';
const games = JSON.parse(readFileSync(new URL('games.json', ROOT), 'utf8'));
let html = readFileSync(new URL('index.html', ROOT), 'utf8');

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const abs = (url) => (url.startsWith('http') ? url : `${SITE}${url.startsWith('/') ? '' : '/'}${url}`);

const GUIDE_URL_MAP = {
  'korea-life-sim': '/guides/korea-life-sim',
  'kakao-luck-defense': '/guides/kakao-luck-defense',
  'mbti-survival-game': '/guides/mbti-survival',
  'trade-game': '/guides/trade-game',
  'battery-run-game': '/guides/exit-stamp',
  'lunch-battle-game': '/guides/lunch-battle',
  'balance-game': '/guides/balance-game',
  'vault-king': '/guides/vault-king',
  'mbti-match': '/guides/mbti-match',
};

function replaceBlock(source, name, content) {
  const start = `<!-- prerender:${name}:start -->`;
  const end = `<!-- prerender:${name}:end -->`;
  const re = new RegExp(`${start}[\\s\\S]*?${end}`);
  if (!re.test(source)) throw new Error(`marker not found: ${name}`);
  return source.replace(re, `${start}\n${content}\n${end}`);
}

// ---------- 1) 게임 카드 그리드 (실제 플레이 가능한 live 항목만 정적 노출) ----------
const sorted = games
  .filter((g) => g.status === 'live')
  .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

const cards = sorted
  .map((g) => {
    const isLive = g.status === 'live';
    const badgeClass = g.badge === 'BEST' ? 'badge-best' : g.badge === 'NEW' ? 'badge-new' : 'badge-soon';
    const catClass = g.category === 'ai' ? 'card-cat card-cat-ai' : 'card-cat';
    const kindClass = g.category === 'tool' ? 'is-tool' : g.category === 'ai' ? 'is-ai' : 'is-game';
    const ctaLabel = g.category === 'tool' ? '바로 사용하기 ▶' : '지금 바로 플레이 ▶';
    const action = isLive
      ? `<div class="card-actions"><a href="${esc(g.url)}" class="card-btn card-btn-live">${ctaLabel}</a></div>`
      : `<span class="card-btn card-btn-soon">출시 준비중</span>`;
    return `<article class="game-card ${kindClass}${isLive ? '' : ' is-soon'}">
  <div class="card-thumb thumb-${esc(g.thumbTheme || 'amber')}"><span class="thumb-emoji">${esc(g.thumbEmoji || '🎮')}</span><span class="thumb-sub">${esc(g.thumbSub || 'K-SNACK')}</span><div class="thumb-scrim"></div><span class="thumb-badge ${badgeClass}">${esc(g.badge)}</span></div>
  <div class="card-body">
    <div class="${catClass}">${esc(g.categoryLabel)}</div>
    <h3 class="card-title">${isLive ? `<a href="${esc(g.url)}">${esc(g.title)}</a>` : esc(g.title)}</h3>
    <p class="card-summary">${esc(g.summary)}</p>
    <div class="card-meta">⏱ ${esc(g.playTime)} · ${esc((g.tags || []).join(' '))}</div>
    ${action}
  </div>
</article>`;
  })
  .join('\n');
html = replaceBlock(html, 'games', cards);

// ---------- 2) 공략 아코디언 ----------
const guided = games.filter((g) => g.guide && g.status === 'live');
const guides = guided
  .map((g, idx) => {
    const url = GUIDE_URL_MAP[g.id];
    return `<div class="acc-item${idx === 0 ? ' open' : ''}">
  <button type="button" class="acc-trigger"><span>${esc(g.thumbEmoji)} ${esc(g.title)} — 세계관 &amp; 공략 팁</span><span>${idx === 0 ? '▲' : '▼'}</span></button>
  <div class="acc-panel">
    <p>${esc(g.guide.worldview)}</p>
    <ul>${g.guide.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    ${url ? `<p style="margin-top:10px;"><a href="${url}" style="color:var(--amber-light);font-weight:700;text-decoration:underline;">📖 상세 공략 · 확률 · 엔딩 가이드 전체 보기 →</a></p>` : ''}
  </div>
</div>`;
  })
  .join('\n');
html = replaceBlock(html, 'guides', guides);

// ---------- 3) 구조화 데이터 ----------
const live = sorted.filter((g) => g.status === 'live' && g.url);
const itemList = live.map((g, i) => {
  const isApp = g.category === 'tool' || g.category === 'ai';
  const item = isApp
    ? {
        '@type': 'WebApplication',
        name: g.title,
        url: abs(g.url),
        description: g.summary,
        applicationCategory: g.category === 'ai' ? 'EntertainmentApplication' : 'UtilitiesApplication',
        operatingSystem: 'Any',
        inLanguage: 'ko',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      }
    : {
        '@type': 'VideoGame',
        name: g.title,
        url: abs(g.url),
        description: g.summary,
        genre: [g.categoryLabel, '웹게임'],
        gamePlatform: ['Web Browser', 'Mobile Web'],
        operatingSystem: 'Any',
        applicationCategory: 'Game',
        inLanguage: 'ko',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
      };
  return { '@type': 'ListItem', position: i + 1, item };
});

const faq = [
  ['K-스낵게임즈의 모든 게임은 무료인가요?', '네, K-스낵게임즈 포털의 모든 HTML5 웹게임과 생활 툴은 별도의 결제나 유료 구독 없이 100% 무료로 이용할 수 있습니다.'],
  ['앱 설치나 회원가입·로그인이 필요한가요?', '아니요. 앱 다운로드나 회원가입, 로그인 없이 모바일·PC 웹 브라우저에서 클릭 즉시 바로 플레이할 수 있습니다. 원하면 홈 화면에 추가해 앱처럼 쓸 수도 있습니다.'],
  ['한 판 플레이 시간은 얼마나 걸리나요?', '출퇴근 지하철이나 점심시간 등 틈새 시간에 가볍게 즐길 수 있도록 대부분 1분~5분 내외로 한 판이 끝나도록 설계되어 있습니다.'],
  ['카카오톡으로 친구에게 공유하거나 대결할 수 있나요?', '네, 단톡방 용병단 도전장, 인생 시뮬레이터 성적표, MBTI 칭호 카드, 밸런스 게임 싱크로율 대결, 점심의 제왕 메뉴 추천 등 게임 결과를 카카오톡이나 링크로 바로 공유할 수 있습니다.'],
];

const ld = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'K-스낵게임즈 (K-Snack Games)',
      alternateName: ['K-Snack Games', '케이스낵게임즈'],
      url: `${SITE}/`,
      email: 'contact@ksnackgames.com',
      logo: { '@type': 'ImageObject', url: `${SITE}/icons/logo-512.png`, width: 512, height: 512 },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      name: 'K-스낵게임즈 (K-Snack Games)',
      url: `${SITE}/`,
      inLanguage: 'ko-KR',
      publisher: { '@id': `${SITE}/#organization` },
    },
    {
      '@type': 'CollectionPage',
      '@id': `${SITE}/#webpage`,
      name: 'K-스낵게임즈 | 무료 웹게임 & 유용한 웹 도구 놀이터',
      url: `${SITE}/`,
      description: '설치 없이 바로 즐기는 무료 웹게임과 시뮬레이터부터 유용한 생활 웹 도구까지 한곳에서 즐기는 놀이터 K-스낵게임즈입니다.',
      inLanguage: 'ko-KR',
      isPartOf: { '@id': `${SITE}/#website` },
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/analytics/api/og?game=portal` },
      mainEntity: { '@type': 'ItemList', numberOfItems: itemList.length, itemListElement: itemList },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE}/#faq`,
      mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ],
};
html = replaceBlock(
  html,
  'jsonld',
  `  <script type="application/ld+json">\n${JSON.stringify(ld, null, 2)}\n  </script>`
);

writeFileSync(new URL('index.html', ROOT), html);
console.log(`prerendered: ${sorted.length} cards, ${guided.length} guides, ${itemList.length} structured items`);
