// 각 게임 저장소에 공통 '다음 스낵 추천' 위젯을 연결하고, 내부 링크를 같은 탭 + 메인 도메인으로 정리합니다.
// 사용법: node scripts/wire-games.mjs   (여러 번 실행해도 안전)
import { readFileSync, writeFileSync } from 'node:fs';

const BASE = 'C:/Users/USER/.gemini/antigravity/scratch/';
const SCRIPT_TAG = '<script defer src="https://ksnackgames.com/ksnack-next.js"></script>';
const SUB = { defense: '/defense', life: '/life', mbti: '/mbti', trade: '/trade', exit: '/exit', lunch: '/lunch' };

function normalizeLinks(html) {
  // 서브도메인 링크 → 메인 도메인 경로
  html = html.replace(/href="https:\/\/(defense|life|mbti|trade|exit|lunch)\.ksnackgames\.com\/?"/g, (_, s) => `href="https://ksnackgames.com${SUB[s]}"`);
  // ksnackgames.com 으로 가는 <a> 의 새 탭 열기 제거
  html = html.replace(/(<a\s[^>]*href="https:\/\/ksnackgames\.com[^"]*"[^>]*?)\s+target="_blank"(\s+rel="[^"]*")?/g, '$1');
  html = html.replace(/(<a\s[^>]*?)\s+target="_blank"(\s+rel="[^"]*")?([^>]*href="https:\/\/ksnackgames\.com[^"]*")/g, '$1$3');
  return html;
}

function addScript(html) {
  if (html.includes('ksnack-next.js')) return html;
  return html.replace(/<\/body>/i, `  ${SCRIPT_TAG}\n</body>`);
}

function widget(id, count = 3) {
  return `<div data-ksnack-next data-current="${id}" data-count="${count}"></div>`;
}

const jobs = [
  {
    repo: 'kakao-luck-defense',
    id: 'kakao-luck-defense',
    edit(html) {
      if (html.includes('data-ksnack-next')) return html;
      // 결과 화면(공유 버튼 뒤)의 portal-bridge 안 고정 링크를 개인화 추천으로 교체
      const anchor = html.indexOf('id="downloadReceiptBtn"');
      const start = html.indexOf('<div class="pb-title">', anchor);
      const linksEnd = html.indexOf('</div>', html.indexOf('<div class="pb-links">', start)) + '</div>'.length;
      if (anchor < 0 || start < 0 || linksEnd < start) throw new Error('defense result bridge not found');
      return html.slice(0, start) + widget(this.id) + html.slice(linksEnd);
    },
  },
  {
    repo: 'korea-life-sim',
    id: 'korea-life-sim',
    edit(html) {
      if (html.includes('data-ksnack-next')) return html;
      const re = /(<div class="text-xs font-black text-\[var\(--warning\)\] text-center">[^<]*<\/div>\s*)<a href="https:\/\/ksnackgames\.com\/defense"[\s\S]*?<\/a>\s*<a href="https:\/\/ksnackgames\.com\/mbti"[\s\S]*?<\/a>/;
      if (!re.test(html)) throw new Error('life ending bridge not found');
      return html.replace(re, `$1${widget(this.id)}`);
    },
  },
  {
    repo: 'mbti-survival-game',
    id: 'mbti-survival-game',
    edit(html) {
      if (html.includes('data-ksnack-next')) return html;
      const re = /(<div class="portal-bridge-title">[^<]*<\/div>\s*)<a href="https:\/\/ksnackgames\.com\/defense"[\s\S]*?<\/a>\s*<a href="https:\/\/ksnackgames\.com\/life"[\s\S]*?<\/a>/;
      if (!re.test(html)) throw new Error('mbti bridge not found');
      return html.replace(re, `$1${widget(this.id)}`);
    },
  },
  {
    repo: 'trade-game',
    id: 'trade-game',
    edit(html) {
      if (html.includes('data-ksnack-next')) return html;
      const re = /<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">\s*<a href="https:\/\/ksnackgames\.com\/exit"[\s\S]*?<a href="https:\/\/ksnackgames\.com\/mbti"[\s\S]*?<\/a>\s*<\/div>/;
      if (!re.test(html)) throw new Error('trade cross grid not found');
      return html.replace(re, widget(this.id, 4));
    },
  },
];

for (const job of jobs) {
  const file = `${BASE}${job.repo}/index.html`;
  const before = readFileSync(file, 'utf8');
  let html = normalizeLinks(before);
  html = job.edit(html);
  html = addScript(html);
  const blankLeft = (html.match(/href="https:\/\/ksnackgames\.com[^"]*"[^>]*target="_blank"/g) || []).length;
  writeFileSync(file, html);
  console.log(`${job.repo}: changed=${html !== before} widget=${html.includes('data-ksnack-next')} script=${html.includes('ksnack-next.js')} blankLeft=${blankLeft}`);
}
