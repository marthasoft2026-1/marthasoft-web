// 공지사항과 개발자 노트가 함께 쓰는 화면: 목록과 글 하나
import { $, t, tt, day, empty, pager, param, setTitle } from './ui.js';
import { panelHead, prose } from './parts.js';

const SIZE = 15;
// name: [한국어, 영어], none: 글이 없을 때 문구, href: 주소에 붙일 값 → 주소
export function articles(list, { name, none, href }) {
  const main = $('#main'), id = param('id'), page = Math.max(1, +param('page') || 1), home = href({}), hero = $('.page-hero h1');
  const row = (n, short) => `<li><a href="${href({ id: n.id })}"><span>${n.pinned ? `<i class="pin">${t('중요', 'Pinned')}</i>` : ''}${tt(n, 'title')}</span><time>${day(n.created_at).slice(short ? 5 : 0)}</time></a></li>`;
  if (!id) {
    main.innerHTML = `<section class="panel">${hero ? '' : `<div class="panel-head"><h1>${t(...name)}</h1></div>`}
      <ul class="news-rows full">${list.slice((page - 1) * SIZE, page * SIZE).map(n => row(n)).join('') || `<li>${empty(...none)}</li>`}</ul>${pager(list.length, page, SIZE, p => href({ page: p }))}</section>`;
    return;
  }
  if (hero) hero.outerHTML = `<p class="hero-title"><a href="${home}">${t(...name)}</a></p>`; // 글에서는 글 제목이 화면의 제목이다
  const i = list.findIndex(n => n.id === id), n = list[i];
  if (!n) { main.innerHTML = `<section class="panel">${empty('글을 찾을 수 없습니다.', 'Not found.', `<a class="btn btn-line" href="${home}">${t('목록으로', 'Back to list')}</a>`)}</section>`; return; }
  setTitle(n.title, n.title_en);
  const from = Math.max(0, Math.min(i - 2, list.length - 6)), near = list.slice(from, from + 6).filter(x => x !== n); // 앞뒤로 가까운 글 다섯
  main.innerHTML = `<div class="cols${near.length ? '' : ' one'}">
    <article class="panel article"><header><h1>${tt(n, 'title')}</h1><p class="by"><span>${day(n.created_at)}</span></p></header>
      ${prose(n, 'body')}
      <footer><a class="btn btn-line btn-sm" href="${home}">${t('목록', 'List')}</a></footer></article>
    ${near.length ? `<aside class="panel">${panelHead('다른 글', 'More posts')}<ul class="news-rows">${near.map(x => row(x, true)).join('')}</ul></aside>` : ''}</div>`;
}
