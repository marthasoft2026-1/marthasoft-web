import { api } from './api.js';
import './shell.js';
import { $, $$, t, tt, esc, icon, day, empty, link, safeHref, showError } from './ui.js';
import { gameCard, gameRow } from './parts.js';

const lines = (row, key) => tt(row, key).replaceAll('\n', '<br>');
const one = s => String(s || '').replace(/\s+/g, ' ');
const picture = b => `<picture><source media="(max-width:760px)" srcset="${esc(b.image_mobile || b.image)}"><img src="${esc(b.image)}" alt=""></picture>`;

// 가운데에 배너 하나, 양옆에 앞뒤 배너를 살짝 보여 주고, 아래의 제목을 눌러 고른다
function banner(list) {
  const root = $('#banner'), n = list.length;
  if (!n) { root.parentElement.classList.add('no-banner'); root.remove(); return; }
  const side = (step, name) => `<button type="button" class="pk${step < 0 ? ' pk-prev' : ''}" data-step="${step}" aria-label="${name}">${list.map(picture).join('')}</button>`;
  const slides = `<div class="slides">${list.map(b => `
    <a class="slide" href="${esc(safeHref(b.href))}">${picture(b)}
      <span class="slide-copy">
        ${b.logo ? `<img class="slide-logo" src="${esc(b.logo)}" alt="${esc(one(b.title))}">` : `<strong>${lines(b, 'title')}</strong>`}
        <span class="slide-text">${lines(b, 'text')}</span>
        <span class="btn btn-yellow">${tt(b, 'button')}</span>
      </span></a>`).join('')}</div>`;
  root.classList.toggle('one', n < 2);
  root.innerHTML = n < 2 ? `<div class="peek">${slides}</div>`
    : `<div class="peek">${side(-1, '이전 배너 Previous banner')}${slides}${side(1, '다음 배너 Next banner')}</div>
      <div class="wrap stage-tabs">${list.map((b, i) => `<button type="button" data-at="${i}">${t(one(b.title), one(b.title_en))}</button>`).join('')}<button type="button" class="stage-pause" data-toggle aria-label="자동 넘김 멈춤/재생 Pause or play">${icon('pause')}</button></div>`;
  const links = $$('.slide', root), tabs = $$('[data-at]', root), bar = $('.stage-tabs', root);
  let cur = 0, timer = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = k => {
    cur = (k + n) % n;
    links.forEach((a, i) => { a.classList.toggle('on', i === cur); a.tabIndex = i === cur ? 0 : -1; a.setAttribute('aria-hidden', i !== cur); });
    $$('.pk', root).forEach(b => { const at = (cur + +b.dataset.step + n) % n; [...b.children].forEach((x, i) => x.classList.toggle('on', i === at)); });
    tabs.forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: tabs[cur].offsetLeft - 14, behavior: 'smooth' });
  };
  go(0);
  if (n < 2) return;
  const run = on => {
    clearInterval(timer);
    if (on && playing) timer = setInterval(() => go(cur + 1), 5000);
    $('[data-toggle] use', root).setAttribute('href', `img/icons.svg#${playing ? 'pause' : 'play'}`);
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.step) go(cur + +b.dataset.step); else if (b.dataset.at) go(+b.dataset.at); else playing = !playing;
    run(true);
  });
  root.addEventListener('mouseenter', () => run(false));
  root.addEventListener('mouseleave', () => run(true));
  const peek = $('.peek', root); let x = 0, y = 0;
  peek.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  peek.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > Math.max(40, Math.abs(e.changedTouches[0].clientY - y))) { go(cur + (d < 0 ? 1 : -1)); run(true); } });
  run(true);
}

// 하나면 크게, 둘 이상이면 카드로
const shelf = (el, list, none) => { el.innerHTML = !list.length ? none : list.length < 2 ? gameRow(list[0]) : `<div class="game-grid" data-n="${list.length}">${list.slice(0, 6).map(gameCard).join('')}</div>`; };

// 한 칸이 실패해도 나머지는 보이게 따로 불러온다
api.banners.list().then(banner).catch(showError);
api.games.list().then(list => {
  shelf($('#home-games'), list.filter(g => g.kind === 'game'), empty('등록된 게임이 없습니다.', 'No games yet.'));
  shelf($('#home-apps'), list.filter(g => g.kind === 'app'), empty('등록된 앱이 없습니다.', 'No apps yet.'));
}).catch(showError);
api.news.list().then(n => { $('#home-news').innerHTML = n.length
  ? n.slice(0, 5).map(x => `<li><a href="${link('news.html', { id: x.id })}"><span>${tt(x, 'title')}</span><time>${day(x.created_at).slice(5)}</time></a></li>`).join('')
  : `<li>${empty('등록된 공지사항이 없습니다.', 'No announcements yet.')}</li>`; }).catch(showError);
