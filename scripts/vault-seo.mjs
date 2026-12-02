// 금고의 제왕(/vault) SPA 셸에 SEO 메타·구조화 데이터·크롤러용 본문을 주입합니다. (여러 번 실행해도 안전)
// 사용법: node scripts/vault-seo.mjs [대상 index.html 경로...]
//   인자를 생략하면 포털의 vault/index.html 과 ../vault-king/index.html(원본 소스)에 적용합니다.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const START = '<!-- ksnack:seo-start -->';
const END = '<!-- ksnack:seo-end -->';
const BSTART = '<!-- ksnack:noscript-start -->';
const BEND = '<!-- ksnack:noscript-end -->';

const TITLE = '방치하면 털린다! 금고의 제왕 | 무료 소셜 약탈 클리커 웹게임 - K-스낵게임즈';
const DESC =
  '키우는 재미는 기본, 남의 탐욕의 금고를 털고 함정으로 역관광 태우는 도파민 100% 소셜 클리커! 설치·로그인 없이 브라우저에서 바로 무료로 플레이하세요.';
const URL_ = 'https://ksnackgames.com/vault';
const OG = 'https://ksnackgames.com/analytics/api/og?game=vault';

const head = `${START}
    <meta name="description" content="${DESC}" />
    <meta name="keywords" content="금고의 제왕, 방치하면 털린다, 소셜 클리커 게임, 방치형 약탈 웹게임, 무료 클리커 게임, 함정 디펜스 게임, K-스낵게임즈" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${URL_}" />
    <link rel="alternate" hreflang="ko" href="${URL_}" />
    <link rel="alternate" hreflang="x-default" href="${URL_}" />
    <meta property="og:site_name" content="K-스낵게임즈 (K-Snack Games)" />
    <meta property="og:locale" content="ko_KR" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="💰 방치하면 털린다! 금고의 제왕 | K-스낵게임즈" />
    <meta property="og:description" content="남의 금고를 털고, 함정으로 역관광! 도파민 100% 소셜 클리커를 지금 바로 플레이하세요." />
    <meta property="og:url" content="${URL_}" />
    <meta property="og:image" content="${OG}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="방치하면 털린다! 금고의 제왕 - 무료 소셜 약탈 클리커 웹게임" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="💰 방치하면 털린다! 금고의 제왕" />
    <meta name="twitter:description" content="안전 지갑과 탐욕의 금고 사이 눈치 싸움! 남의 금고를 털고 함정으로 역관광 태우는 무료 소셜 클리커." />
    <meta name="twitter:image" content="${OG}" />
    <script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'VideoGame',
          name: '방치하면 털린다! (금고의 제왕)',
          alternateName: ['금고의 제왕', '방치하면 털린다', '소셜 약탈 클리커'],
          url: URL_,
          description: DESC,
          image: OG,
          genre: ['클리커', '방치형', '소셜 약탈', '웹게임'],
          gamePlatform: ['Web Browser', 'Mobile Web'],
          operatingSystem: 'Any',
          applicationCategory: 'Game',
          inLanguage: 'ko-KR',
          isAccessibleForFree: true,
          isPartOf: { '@type': 'WebSite', name: 'K-스낵게임즈 (K-Snack Games)', url: 'https://ksnackgames.com/' },
          publisher: { '@type': 'Organization', name: 'K-스낵게임즈', url: 'https://ksnackgames.com/' },
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'K-스낵게임즈 홈', item: 'https://ksnackgames.com/' },
            { '@type': 'ListItem', position: 2, name: '방치하면 털린다! 금고의 제왕', item: URL_ },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: '금고의 제왕에서 안전 지갑과 탐욕의 금고는 어떤 차이가 있나요?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: '안전 지갑(30%)은 다른 유저의 약탈로부터 보호되지만 이자가 붙지 않고, 탐욕의 금고(70%)는 높은 이자가 쌓이는 대신 다른 유저의 침입 표적이 될 수 있습니다.',
              },
            },
            {
              '@type': 'Question',
              name: '침입자를 역관광 태우는 함정은 어떻게 작동하나요?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: '가짜 금고, 세무조사, 바이러스 팝업 등의 방어 함정을 3x3 사무실에 전략적으로 배치하면, 약탈하러 온 상대가 함정을 밟아 오히려 골드를 뺏기게 됩니다.',
              },
            },
          ],
        },
      ],
    })}</script>
    ${END}`;

const body = `${BSTART}
    <noscript>
      <h1>방치하면 털린다! 금고의 제왕</h1>
      <p>${DESC}</p>
      <ul>
        <li>안전 지갑(30%)과 이자가 불어나는 탐욕의 금고(70%) 사이의 눈치 싸움</li>
        <li>3x3 사무실 시너지 배치와 행동 기반 캐릭터 진화</li>
        <li>가짜 금고·세무조사·바이러스 팝업 함정으로 침입자 역관광</li>
      </ul>
      <p><a href="/guides/vault-king">금고의 제왕 공략 보기</a> · <a href="/">K-스낵게임즈 다른 게임 보기</a></p>
      <p>이 게임을 플레이하려면 브라우저의 JavaScript를 켜 주세요.</p>
    </noscript>
    ${BEND}`;

const defaults = [
  fileURLToPath(new URL('../vault/index.html', import.meta.url)),
  fileURLToPath(new URL('../../vault-king/index.html', import.meta.url)),
];
const targets = process.argv.slice(2).length ? process.argv.slice(2) : defaults;

for (const file of targets) {
  if (!existsSync(file)) {
    console.warn('skip (missing):', file);
    continue;
  }
  let html = readFileSync(file, 'utf8');
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${TITLE}</title>`);
  html = html.includes(START)
    ? html.replace(new RegExp(`${START}[\\s\\S]*?${END}`), head)
    : html.replace(/(<title>[\s\S]*?<\/title>)/, `$1\n    ${head}`);
  html = html.includes(BSTART)
    ? html.replace(new RegExp(`${BSTART}[\\s\\S]*?${BEND}`), body)
    : html.replace(/(<div id="root"><\/div>)/, `$1\n    ${body}`);
  writeFileSync(file, html);
  console.log('vault SEO applied:', file);
}
