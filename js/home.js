import { api } from './api.js';
import './shell.js';
import { $, $$, t, tt, esc, icon, day, empty, postRow, safeHref, showError, BOARDS } from './ui.js';
import { gameCard, gameTags, rankRows } from './parts.js';

const lines = (row, key) => tt(row, key).replaceAll('\n', '<br>');

function banner(list) {
  const root = $('#banner');
  if (!list.length) { root.parentElement.classList.add('no-banner'); root.remove(); return; }
  root.innerHTML = `
    <div class="slides">${list.map((b, i) => `
      <a class="slide${i ? '' : ' on'}" href="${esc(safeHref(b.href))}"${i ? ' tabindex="-1" aria-hidden="true"' : ''}>
        <picture><source media="(max-width:640px)" srcset="${esc(b.image_mobile || b.image)}"><img class="slide-bg" src="${esc(b.image)}" alt=""></picture>
        <span class="slide-copy">
          ${b.logo ? `<img class="slide-logo" src="${esc(b.logo)}" alt="${esc(b.title)}">` : `<strong>${lines(b, 'title')}</strong>`}
          <span class="slide-text">${lines(b, 'text')}</span>
          <span class="slide-btn">${tt(b, 'button')}</span>
        </span>
      </a>`).join('')}</div>
    ${list.length > 1 ? `<div class="slide-ctrl">
      <button type="button" data-go="-1" aria-label="이전 Previous">${icon('prev')}</button>
      <span class="count"><b>1</b> / ${list.length}</span>
      <button type="button" data-go="1" aria-label="다음 Next">${icon('next')}</button>
      <button type="button" data-toggle aria-label="자동 넘김 멈춤/재생 Pause or play">${icon('pause')}</button>
    </div>` : ''}`;
  if (list.length < 2) return;
  const slides = [...root.querySelectorAll('.slide')];
  let cur = 0, timer = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = n => {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => { s.classList.toggle('on', i === cur); s.tabIndex = i === cur ? 0 : -1; s.setAttribute('aria-hidden', i !== cur); });
    $('.count b', root).textContent = cur + 1;
  };
  const run = on => {
    clearInterval(timer);
    if (on && playing) timer = setInterval(() => go(cur + 1), 5000);
    $('[data-toggle] use', root).setAttribute('href', `img/icons.svg#${playing ? 'pause' : 'play'}`);
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) go(cur + +b.dataset.go); else playing = !playing;
    run(true);
  });
  root.addEventListener('mouseenter', () => run(false));
  root.addEventListener('mouseleave', () => run(true));
  let x = null;
  root.addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 40) { go(cur + (d < 0 ? 1 : -1)); run(true); } });
  run(true);
}

// 등록한 게임이 하나면 크게, 둘 이상이면 카드 목록으로
function games(list) {
  const el = $('#home-games');
  if (list.length !== 1) { el.innerHTML = list.length ? `<div class="game-grid">${list.slice(0, 6).map(gameCard).join('')}</div>` : empty('등록된 게임이 없습니다.', 'No games yet.'); return; }
  const g = list[0];
  el.innerHTML = `
    <a class="feature" href="game.html?id=${esc(g.id)}" style="--tint:${esc(g.color)}">
      <span class="feature-info">
        <img class="app-icon" src="${esc(g.icon)}" alt="" width="96" height="96">
        <strong>${tt(g, 'name')}</strong>
        ${gameTags(g)}
        <span class="feature-desc">${tt(g, 'summary')}</span>
        <span class="btn btn-primary">${t('자세히 보기', 'Learn more')}</span>
      </span>
      <span class="feature-shots">${g.shots.slice(0, 3).map(s => `<img src="${esc(s)}" alt="" loading="lazy">`).join('')}</span>
    </a>`;
}

async function posts(board) {
  const { rows } = await api.posts({ board, size: 8 });
  $('#home-posts').innerHTML = rows.length ? rows.map(postRow).join('') : `<li>${empty('아직 글이 없습니다.', 'No posts yet.')}</li>`;
}

$('#home-tabs').innerHTML = [['', ['전체', 'All']], ...Object.entries(BOARDS)].map(([k, n], i) => `<button type="button" data-board="${k}" aria-pressed="${!i}">${t(...n)}</button>`).join('');
$('#home-tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#home-tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
  posts(b.dataset.board).catch(showError);
});

// 한 칸이 실패해도 나머지는 보이게 따로 불러온다
api.banners.list().then(banner).catch(showError);
api.games.list().then(games).catch(showError);
posts('').catch(showError);
api.news.list().then(n => { $('#home-news').innerHTML = n.length
  ? n.slice(0, 4).map(x => `<li><a href="news.html?id=${esc(x.id)}"><span>${tt(x, 'title')}</span><time>${day(x.created_at).slice(5)}</time></a></li>`).join('')
  : `<li>${empty('등록된 공지사항이 없습니다.', 'No announcements yet.')}</li>`; }).catch(showError);
api.popular(5).then(p => { $('#home-popular').innerHTML = rankRows(p); }).catch(showError);
