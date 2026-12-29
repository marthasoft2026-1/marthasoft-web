import { api } from './api.js';
import './shell.js';
import { $, t, tt, esc, day, empty, link, pager, param, cleanHtml, setTitle, showError } from './ui.js';

const SIZE = 15, main = $('#main'), id = param('id'), page = Math.max(1, +param('page') || 1);
const row = n => `<li><a href="${link('news.html', { id: n.id })}"><span>${n.pinned ? `<i class="pin">${t('중요', 'Pinned')}</i>` : ''}${tt(n, 'title')}</span><time>${day(n.created_at)}</time></a></li>`;
try {
  const list = await api.news.list();
  if (id) {
    const i = list.findIndex(n => n.id === id), n = list[i];
    if (!n) main.innerHTML = empty('공지사항을 찾을 수 없습니다.', 'Not found.', `<a class="btn btn-line" href="news.html">${t('목록으로', 'Back to list')}</a>`);
    else {
      setTitle(n.title, n.title_en);
      main.innerHTML = `<article class="article"><header><p class="crumb"><a href="news.html">${t('공지사항', 'News')}</a></p><h1>${tt(n, 'title')}</h1><p class="by"><span>${day(n.created_at)}</span></p></header>
        <div class="prose${n.body_en ? ' ko' : ''}">${cleanHtml(n.body, api.imageOk)}</div>${n.body_en ? `<div class="prose en">${cleanHtml(n.body_en, api.imageOk)}</div>` : ''}
        <footer><a class="btn btn-line btn-sm" href="news.html">${t('목록', 'List')}</a></footer></article>
        <ul class="news-rows near">${[list[i - 1], list[i + 1]].filter(Boolean).map(row).join('')}</ul>`;
    }
  } else main.innerHTML = `<div class="page-head"><h1>${t('공지사항', 'News')}</h1></div>
    <ul class="news-rows">${list.slice((page - 1) * SIZE, page * SIZE).map(row).join('') || `<li>${empty('등록된 공지사항이 없습니다.', 'No announcements yet.')}</li>`}</ul>${pager(list.length, page, SIZE, p => link('news.html', { page: p }))}`;
} catch (e) { showError(e); }
main.removeAttribute('aria-busy');
