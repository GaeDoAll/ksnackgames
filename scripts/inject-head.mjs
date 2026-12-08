// 포털의 정적 HTML 페이지에 파비콘·매니페스트·서비스워커 등록 스니펫을 주입합니다. (여러 번 실행해도 안전)
// 사용법: node scripts/inject-head.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const START = '<!-- ksnack:head-start -->';
const END = '<!-- ksnack:head-end -->';

const PAGES = [
  'index.html', 'about.html', 'privacy.html', 'terms.html',
  'guides/index.html', 'guides/balance-game.html', 'guides/exit-stamp.html', 'guides/kakao-luck-defense.html',
  'guides/korea-life-sim.html', 'guides/lunch-battle.html', 'guides/mbti-match.html', 'guides/mbti-survival.html',
  'guides/trade-game.html', 'guides/vault-king.html',
  'tools/calculator/index.html', 'tools/char-counter/index.html', 'tools/leave-calculator/index.html',
  'tools/mbti-match/index.html', 'nbbang/index.html', 'aiarcade/index.html', 'balance/index.html', 'vault/index.html',
  'chaos/index.html', 'dev-survival/index.html', 'marketer-survival/index.html',
  'office/index.html', 'passforge/index.html', 'sixoclocksurvivors/index.html',
  'news/index.html', 'news/2026-12-03.html',
];

function snippet(html, page) {
  const stripped = html.replace(new RegExp(`${START}[\\s\\S]*?${END}`), '');
  const hasOwnIcon = /rel="(shortcut )?icon"/.test(stripped);
  const hasOwnManifest = /rel="manifest"/.test(stripped);
  const hasAdsense = /adsbygoogle\.js/.test(stripped);
  const lines = [START];
  if (!hasAdsense) {
    lines.push(
      '<meta name="google-adsense-account" content="ca-pub-5575082452554648" />',
      '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5575082452554648" crossorigin="anonymous"></script>'
    );
  }
  if (!hasOwnIcon) {
    lines.push(
      '<link rel="icon" href="/favicon.ico" sizes="48x48" />',
      '<link rel="shortcut icon" href="/favicon.ico" />',
      '<link rel="icon" type="image/png" sizes="48x48" href="/icons/favicon-48.png" />',
      '<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png" />',
      '<link rel="icon" href="/icons/logo.svg" type="image/svg+xml" />'
    );
  }
  lines.push('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />');
  if (!hasOwnManifest) lines.push('<link rel="manifest" href="/manifest.webmanifest" />');
  if (!page.startsWith('vault/')) {
    lines.push(
      `<script>if("serviceWorker"in navigator&&location.protocol==="https:"){addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})}</script>`
    );
  }
  lines.push(END);
  return lines.join('\n  ');
}

let changed = 0;
for (const page of PAGES) {
  const url = new URL(page, ROOT);
  let html;
  try {
    html = readFileSync(url, 'utf8');
  } catch {
    console.warn('skip (missing):', page);
    continue;
  }
  const block = snippet(html, page);
  let next;
  if (html.includes(START)) {
    next = html.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block);
  } else {
    next = html.replace(/<\/head>/i, `  ${block}\n</head>`);
  }
  if (next !== html) {
    writeFileSync(url, next);
    changed++;
  }
}
console.log(`head snippet injected/updated in ${changed} page(s)`);
