// 게임·앱 홈페이지의 첫 화면
import { api } from './api.js';
import './shell.js';
import { $, t, tt, esc, icon, day, empty, link, param, postRow, cleanHtml, setTitle, showError, dialog, KINDS, PLATFORMS } from './ui.js';
import { gameBar } from './parts.js';

const main = $('#main'), id = param('id');
const stores = [['url_google', 'Google Play', 'play'], ['url_apple', 'App Store', 'down'], ['url_web', ['바로 가기', 'Open'], 'web']];
const head = (ko, en, href) => `<div class="block-head"><h2>${t(ko, en)}</h2><a class="more" href="${href}">${t('더보기', 'More')}</a></div>`;
try {
  const [g, notes, { rows }] = await Promise.all([api.games.get(id), api.notes.list({ game: id }), api.posts({ game: id || '-', size: 5 })]);
  if (gameBar(g, 'home')) {
    setTitle(g.name, g.name_en);
    const buttons = stores.filter(([k]) => /^https?:/.test(g[k] || '')).map(([k, n, i], x) => `<a class="btn ${x ? 'btn-line' : 'btn-primary'}" href="${esc(g[k])}" target="_blank" rel="noopener">${icon(i)}${Array.isArray(n) ? t(...n) : n}</a>`).join('');
    const body = cleanHtml(document.documentElement.lang === 'en' && g.body_en ? g.body_en : g.body, api.imageOk);
    main.innerHTML = `
      <section class="game-top" style="--tint:${esc(g.color)}">
        <div class="game-top-info">
          <img class="app-icon" src="${esc(g.icon)}" alt="" width="112" height="112">
          <div><h1>${tt(g, 'name')}</h1>
            <span class="tags"><i>${t(...KINDS[g.kind])}</i>${g.genre ? `<i>${tt(g, 'genre')}</i>` : ''}${g.platforms.map(p => `<i>${esc(PLATFORMS[p])}</i>`).join('')}</span></div>
        </div>
        <p>${tt(g, 'summary')}</p>
        <div class="game-buttons">${buttons || `<span class="soon">${t('출시 준비 중', 'Coming soon')}</span>`}</div>
        ${g.cover ? `<img class="game-top-cover" src="${esc(g.cover)}" alt="">` : ''}
      </section>
      ${g.shots.length ? `<section class="game-sec"><h2>${t('스크린샷', 'Screenshots')}</h2><div class="shots">${g.shots.map((s, i) => `<button type="button" data-shot="${i}" aria-label="스크린샷 ${i + 1} 크게 보기"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join('')}</div></section>` : ''}
      ${body ? `<section class="game-sec"><h2>${t('소개', 'About')}</h2><div class="prose">${body}</div></section>` : ''}
      <section class="game-sec">${head('개발자 노트', 'Dev notes', link('notes.html', { game: g.id }))}
        <ul class="news-rows">${notes.slice(0, 3).map(n => `<li><a href="${link('notes.html', { game: g.id, id: n.id })}"><span>${tt(n, 'title')}</span><time>${day(n.created_at)}</time></a></li>`).join('') || `<li>${empty('아직 개발자 노트가 없습니다.', 'No dev notes yet.')}</li>`}</ul>
      </section>
      <section class="game-sec">${head('커뮤니티', 'Community', link('community.html', { game: g.id }))}
        <ul class="post-list">${rows.map(p => postRow(p)).join('') || `<li>${empty('아직 글이 없습니다.', 'No posts yet.')}</li>`}</ul>
      </section>`;
    main.addEventListener('click', e => { const b = e.target.closest('[data-shot]'); if (b) dialog(`<img class="shot-big" src="${esc(g.shots[b.dataset.shot])}" alt=""><button class="dialog-x" value="" aria-label="닫기 Close">${icon('close')}</button>`); });
  }
} catch (e) { showError(e); }
main.removeAttribute('aria-busy');
