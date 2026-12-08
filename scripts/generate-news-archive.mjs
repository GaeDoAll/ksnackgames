import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import newsHandler from '../api/news.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function main() {
  let payload = null;
  const mockRes = {
    setHeader() {},
    status() {
      return this;
    },
    json(data) {
      payload = data;
      return this;
    },
  };

  await newsHandler({}, mockRes);
  if (!payload || !payload.ok) {
    throw new Error('Failed to generate news archive payload');
  }

  const dateKst = payload.dateKst || new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const keywords = (payload.topKeywords || []).slice(0, 10);
  const articles = (payload.articles || []).filter((a) => !a.isClickbait).slice(0, 10);
  const kwNames = keywords.map((k) => k.keyword).join(', ');

  const rowsHtml = articles
    .map(
      (a, idx) => `
        <article class="news-row">
          <div class="news-main">
            <div class="news-badges">
              <span class="badge-kw">#${idx + 1} ${escapeHtml(keywords[idx]?.keyword || '주요이슈')}</span>
              <span class="badge-cat">${escapeHtml(a.category)}</span>
            </div>
            <a href="${escapeHtml(a.link)}" target="_blank" rel="noopener noreferrer" class="news-title-link">${escapeHtml(a.title)}</a>
            <div class="news-meta-line"><span class="press-tag">${escapeHtml(a.press)}</span><span>· 원문 보기 ↗</span></div>
          </div>
        </article>`
    )
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="ko" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${dateKst} 주요 뉴스 Top 10 키워드 아카이브 | K-스낵 뉴스</title>
  <meta name="description" content="${dateKst} 오늘 가장 많이 보도된 핵심 뉴스 키워드 Top 10(${escapeHtml(kwNames)})과 언론사 원문 아웃링크 일간 아카이브." />
  <meta name="robots" content="index, follow" />
  <meta name="naver-site-verification" content="1e028e5666eaa5512a6a4ee69cf47e7341553395" />
  <link rel="canonical" href="https://ksnackgames.com/news/${dateKst}" />
  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css" rel="stylesheet" />
  <link rel="stylesheet" href="/news/styles.css" />
</head>
<body>
  <header class="news-header">
    <div class="container header-inner">
      <a href="/news" class="brand-wrap">
        <div class="brand-badge" aria-hidden="true">📰</div>
        <div class="brand-text">
          <span class="brand-title">K-스낵 뉴스 아카이브</span>
          <span class="brand-sub">${dateKst} 일간 키워드 스냅샷</span>
        </div>
      </a>
      <div class="header-controls">
        <a href="/news" class="icon-btn">← 실시간 피드로 돌아가기</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:24px;padding-bottom:48px;">
    <section class="editorial-card" style="margin-bottom:20px;">
      <h1>📅 ${dateKst} 핵심 뉴스 키워드 Top 10</h1>
      <p class="compliance-note" style="margin-top:6px;">
        오늘 하루 국내·글로벌 주요 언론사 헤드라인에서 가장 높은 빈도로 보도된 핵심 이슈 키워드(${escapeHtml(kwNames)})와 대표 원문 아웃링크 아카이브입니다.
      </p>
    </section>
    <section class="feed-panel">
      <div class="news-list">
        ${rowsHtml}
      </div>
    </section>
  </main>
</body>
</html>
`;

  const outPath = path.join(ROOT_DIR, 'news', `${dateKst}.html`);
  await fs.writeFile(outPath, html, 'utf8');
  console.log(`Generated archive page: ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
