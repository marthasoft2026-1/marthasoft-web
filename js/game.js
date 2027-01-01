// 게임·앱 홈페이지의 첫 화면
import { api } from './api.js';
import './shell.js';
import { $, t, tt, esc, icon, day, empty, link, param, setTitle, showError, dialog } from './ui.js';
import { gameBar, panelHead, postRow, prose } from './parts.js';

const main = $('#main'), id = param('id');
try {
  const [g, notes, { rows }] = await Promise.all([api.games.get(id), api.notes.list({ game: id }), api.posts({ game: id || '-', size: 9 })]);
  if (gameBar(g, 'home')) {
    setTitle(g.name, g.name_en);
    main.innerHTML = `<div class="cols">
      <div class="col">
        ${g.shots.length ? `<section class="panel">${panelHead('스크린샷', 'Screenshots')}<div class="shots">${g.shots.map((s, i) => `<button type="button" data-shot="${i}" aria-label="스크린샷 ${i + 1} 크게 보기"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div></section>` : ''}
        <section class="panel">${panelHead('소개', 'About')}${g.body ? prose(g, 'body') : `<p class="prose">${tt(g, 'summary')}</p>`}</section>
      </div>
      <div class="col">
        <section class="panel">${panelHead('개발자 노트', 'Dev notes', link('notes.html', { game: g.id }))}
          <ul class="news-rows">${notes.slice(0, 3).map(n => `<li><a href="${link('notes.html', { game: g.id, id: n.id })}"><span>${tt(n, 'title')}</span><time>${day(n.created_at).slice(5)}</time></a></li>`).join('') || `<li>${empty('아직 개발자 노트가 없습니다.', 'No dev notes yet.')}</li>`}</ul></section>
        <section class="panel${rows.length > 5 ? ' fill' : ''}">${panelHead('커뮤니티', 'Community', link('community.html', { game: g.id }))}
          <ul class="post-list">${rows.map(p => postRow(p)).join('') || `<li>${empty('아직 글이 없습니다.', 'No posts yet.')}</li>`}</ul></section>
      </div></div>`;
    main.addEventListener('click', e => { const b = e.target.closest('[data-shot]'); if (b) dialog(`<img class="shot-big" src="${esc(g.shots[b.dataset.shot])}" alt=""><button class="dialog-x" value="" aria-label="닫기 Close">${icon('close')}</button>`); });
  }
} catch (e) { showError(e); }
main.removeAttribute('aria-busy');
