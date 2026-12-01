// React 앱(dist) 빌드 결과를 포털의 /balance, /vault 폴더로 반영합니다.
// 포털 쪽 index.html(애널리틱스·SEO·아이콘 주입분)은 유지하고, 에셋 파일과 해시 참조만 교체합니다.
// 사용법: node scripts/sync-spa.mjs
import { readdirSync, copyFileSync, unlinkSync, readFileSync, writeFileSync } from 'node:fs';

const SCRATCH = 'C:/Users/USER/.gemini/antigravity/scratch/';
const APPS = [
  { src: 'balance-game', dest: 'ksnackgames/balance' },
  { src: 'vault-king', dest: 'ksnackgames/vault' },
];
const NEXT_TAG = '<script defer src="https://ksnackgames.com/ksnack-next.js"></script>';

for (const app of APPS) {
  const distAssets = `${SCRATCH}${app.src}/dist/assets/`;
  const destAssets = `${SCRATCH}${app.dest}/assets/`;
  const distFiles = readdirSync(distAssets);
  const destFiles = readdirSync(destAssets);
  let html = readFileSync(`${SCRATCH}${app.dest}/index.html`, 'utf8');

  for (const f of distFiles) copyFileSync(distAssets + f, destAssets + f);
  for (const f of destFiles) {
    if (!distFiles.includes(f)) unlinkSync(destAssets + f);
  }
  for (const ext of ['js', 'css']) {
    const newName = distFiles.find((f) => f.startsWith('index-') && f.endsWith(`.${ext}`));
    html = html.replace(new RegExp(`assets/index-[\\w-]+\\.${ext}`), `assets/${newName}`);
  }
  if (!html.includes('ksnack-next.js')) html = html.replace(/<\/body>/i, `  ${NEXT_TAG}\n  </body>`);
  writeFileSync(`${SCRATCH}${app.dest}/index.html`, html);
  console.log(`${app.src} → ${app.dest}: assets=${distFiles.join(', ')}`);
}
