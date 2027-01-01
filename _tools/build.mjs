// 페이지 생성: _pages/*.html 본문을 _partials/layout.html 틀에 끼워 루트에 같은 이름으로 저장
// 사용법: node _tools/build.mjs
// 본문 파일 첫 줄: <!--meta title_ko="..." title_en="..." desc="..." nav="about" js="home"-->  (js 는 js/ 안의 파일 이름, 없으면 생략)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const part = name => readFileSync(join(root, '_partials', name), 'utf8');
const layout = part('layout.html').replaceAll('{{NAV}}', part('nav.html').trim()); // 메뉴는 머리와 핸드폰 아래에 함께 나온다

for (const file of readdirSync(join(root, '_pages')).filter(f => f.endsWith('.html'))) {
  const src = readFileSync(join(root, '_pages', file), 'utf8');
  const m = src.match(/^<!--meta (.*?)-->\r?\n/);
  if (!m) throw new Error(`${file}: 첫 줄에 <!--meta ...--> 가 없습니다`);
  const meta = Object.fromEntries([...m[1].matchAll(/(\w+)="([^"]*)"/g)].map(x => [x[1], x[2]]));
  const url = file === 'index.html' ? '' : file;
  let html = layout
    .replaceAll('{{TITLE_KO}}', meta.title_ko)
    .replaceAll('{{TITLE_EN}}', meta.title_en)
    .replaceAll('{{DESC}}', meta.desc)
    .replaceAll('{{URL}}', url)
    .replace('{{SCRIPT}}', meta.js ? `<script type="module" src="js/${meta.js}.js"></script>` : '')
    .replace('{{CONTENT}}', () => src.slice(m[0].length).trim());
  if (meta.nav) html = html.replaceAll(`data-nav="${meta.nav}"`, `data-nav="${meta.nav}" class="active" aria-current="page"`);
  writeFileSync(join(root, file), html);
  console.log('built', file);
}
