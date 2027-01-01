// 여러 화면에 나오는 조각: 칸 제목, 게임 홈페이지 머리, 게임 칸, 글 줄
import { api } from './api.js';
import { $, t, tr, tt, ago, author, esc, empty, icon, link, options, pickFiles, shrink, showError, smallName, cleanHtml, InputError, BOARDS, KINDS, PLATFORMS } from './ui.js';

export const panelHead = (ko, en, href) => `<div class="panel-head"><h2>${t(ko, en)}</h2>${href ? `<a class="more" href="${esc(href)}">${t('더보기', 'More')}${icon('next')}</a>` : ''}</div>`;
// 운영자나 회원이 쓴 글: 영어 글이 따로 있으면 언어에 따라 바꿔 보여 준다
export const prose = (row, key) => { const en = row[key + '_en'], box = (html, lang) => `<div class="prose${lang}">${cleanHtml(html, api.imageOk)}</div>`; return en ? box(row[key], ' ko') + box(en, ' en') : box(row[key], ''); };

// ---- 게임·앱 홈페이지
const places = g => ({ home: ['home', link('game.html', { id: g.id }), ['홈', 'Home']], notes: ['note', link('notes.html', { game: g.id }), ['개발자 노트', 'Dev notes']], community: ['ask', link('community.html', { game: g.id }), ['커뮤니티', 'Community']] });
const STORES = [['url_google', 'play', ['Google Play']], ['url_apple', 'down', ['App Store']], ['url_web', 'web', ['바로 가기', 'Open']]];
const appIcon = (g, size) => `<img class="app-icon" src="${esc(g.icon)}" alt="" width="${size}" height="${size}">`;
export const gameTags = g => `<span class="tags">${g.genre ? `<i>${tt(g, 'genre')}</i>` : ''}${(g.platforms || []).map(p => `<i>${esc(PLATFORMS[p] || p)}</i>`).join('')}</span>`;

// 머리(이름과 메뉴). 첫 화면(home)에서는 크게, 나머지 화면에서는 작게. 게임이 없거나 비공개면 안내를 보여 주고 false
export function gameBar(g, now) {
  const bar = $('#game-bar');
  if (!g) { bar.remove(); $('#main').innerHTML = `<section class="panel">${empty('게임·앱을 찾을 수 없습니다.', 'Not found.', `<a class="btn btn-line" href="./">${t('처음으로', 'Home')}</a>`)}</section>`; return false; }
  const all = places(g), cover = g.cover ? `<img class="game-hero-bg" src="${esc(g.cover)}" alt="">` : '';
  const stores = STORES.filter(([k]) => /^https?:/.test(g[k] || '')).map(([k, i, n], x) => `<a class="btn ${x ? 'btn-line' : 'btn-yellow'}" href="${esc(g[k])}" target="_blank" rel="noopener">${icon(i)}${t(...n)}</a>`).join('');
  bar.innerHTML = (now === 'home'
    ? `<section class="game-hero">${cover}<div class="wrap">${appIcon(g, 132)}<div><h1>${tt(g, 'name')}</h1>${gameTags(g)}<p>${tt(g, 'summary')}</p></div><div class="game-buttons">${stores || `<span class="btn btn-off">${t('출시 준비 중', 'Coming soon')}</span>`}</div></div></section>`
    : `<section class="game-hero small">${cover}<div class="wrap"><a class="game-name" href="${all.home[1]}">${appIcon(g, 72)}<b>${tt(g, 'name')}</b></a>${gameTags(g)}</div></section>`)
    + `<nav class="game-tabs" aria-label="${esc(g.name)}"><div class="wrap">${Object.entries(all).map(([k, [i, href, n]]) => `<a href="${href}"${k === now ? ' aria-current="page"' : ''}>${icon(i)}${t(...n)}</a>`).join('')}</div></nav>`;
  document.querySelectorAll(`[data-nav="${g.kind}s"]`).forEach(a => a.classList.add('active'));
  return true;
}
const coverImg = g => `<span class="game-cover" style="--tint:${esc(g.color)}"><img${g.cover ? '' : ' class="only-icon"'} src="${esc(g.cover || g.icon)}" alt="" loading="lazy"></span>`;
// 게임 하나를 크게: 그림, 소개, 게임 홈·개발자 노트·커뮤니티로 가는 단추
export const gameRow = g => {
  const all = places(g);
  return `<article class="game"><a class="game-pic" href="${all.home[1]}" tabindex="-1" aria-hidden="true">${coverImg(g)}</a>
    <div class="game-info"><a class="game-name" href="${all.home[1]}">${appIcon(g, 60)}<span><strong>${tt(g, 'name')}</strong>${gameTags(g)}</span></a><p>${tt(g, 'summary')}</p></div>
    <div class="game-go">${Object.entries(all).map(([k, [i, href, n]]) => `<a class="btn ${k === 'home' ? 'btn-primary' : 'btn-line'}" href="${href}">${icon(i)}${k !== 'home' ? t(...n) : g.kind === 'app' ? t('앱 홈', 'App home') : t('게임 홈', 'Game home')}</a>`).join('')}</div></article>`;
};
export const gameCard = g => `<a class="game-card" href="${link('game.html', { id: g.id })}">${coverImg(g)}<span class="game-name">${appIcon(g, 48)}<span><strong>${tt(g, 'name')}</strong>${gameTags(g)}</span></span></a>`;

// ---- 글 줄. mine: 내 글 목록에서는 작성자 대신 게임·앱 이름을 보여 준다
export const postRow = (p, mine) => `
  <li><a href="post.html?id=${encodeURIComponent(p.id)}">
    <span class="p-main"><span class="p-title"><span class="p-text">${esc(p.title)}</span>${p.has_image && !p.thumb ? icon('image') : ''}</span>
      <span class="p-meta">${[t(...(BOARDS[p.board] || [p.board])), mine ? p.game && tt(p.game, 'name') : author(p), ago(p.created_at), `<span class="ko">댓글 <em>${p.comment_count}</em></span><span class="en">${p.comment_count} comments</span>`].filter(Boolean).map(x => `<span>${x}</span>`).join('')}<span class="p-more">${t(`추천 ${p.like_count}`, `${p.like_count} likes`)} · ${t(`조회 ${p.view_count}`, `${p.view_count} views`)}</span></span></span>
    ${p.thumb && api.imageOk(p.thumb) ? `<img class="p-thumb" src="${esc(smallName(p.thumb))}" alt="" loading="lazy">` : ''}
  </a></li>`;
document.addEventListener('error', e => { if (e.target.matches?.('.p-thumb')) e.target.remove(); }, true); // 작은 그림이 없으면 자리를 비운다
// 게임·앱 고르기: 게임과 앱을 나눠서 보여 준다
export const gameOptions = (list, sel, first) => options({}, sel, first) + Object.entries(KINDS).map(([k, n]) => {
  const of = list.filter(g => g.kind === k);
  return of.length ? `<optgroup label="${esc(tr(...n))}">${options(Object.fromEntries(of.map(g => [g.id, [g.name, g.name_en]])), sel)}</optgroup>` : '';
}).join('');

export const rankRows = list => (list.length
  ? list.map((p, i) => `<li><a href="post.html?id=${encodeURIComponent(p.id)}"><b>${i + 1}</b><span><span class="r-title">${esc(p.title)}</span><small>${t(`추천 ${p.like_count}`, `${p.like_count} likes`)} · ${t(`댓글 ${p.comment_count}`, `${p.comment_count} comments`)}</small></span></a></li>`).join('')
  : `<li>${empty('아직 글이 없습니다.', 'No posts yet.')}</li>`);

// 사진 고르기: 작은 그림으로 보여 주고, 빼거나 순서를 바꿀 수 있다
export function imagePicker(el, { value = [], max = 1, size, upload }) {
  let list = value.filter(Boolean);
  const draw = () => {
    el.className = 'picker';
    el.innerHTML = list.map((s, i) => `<span class="pick"><img src="${esc(s)}" alt="">${i ? `<button type="button" data-up="${i}" aria-label="앞으로 Move up">${icon('prev')}</button>` : ''}<button type="button" class="pick-x" data-x="${i}" aria-label="빼기 Remove">${icon('close')}</button></span>`).join('')
      + (list.length < max ? `<button type="button" class="pick-add">${icon('plus')}${t('사진 추가', 'Add photo')}</button>` : '');
  };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x) { list.splice(+b.dataset.x, 1); draw(); }
    else if (b.dataset.up) { const i = +b.dataset.up; [list[i - 1], list[i]] = [list[i], list[i - 1]]; draw(); }
    else {
      const files = (await pickFiles(max > 1)).slice(0, max - list.length); el.setAttribute('aria-busy', 'true');
      for (const f of files) { try { list.push(await upload(await shrink(f, size))); } catch (err) { showError(err); } }
      el.removeAttribute('aria-busy'); draw();
    }
  });
  draw();
  return { get value() { return [...list]; }, clear() { list = []; draw(); } };
}

// 비밀번호·닉네임 규칙은 가입, 비밀번호 변경, 내 정보에서 함께 쓴다
export function checkPassword(v, again, name = 'password') {
  if (v.length < 8 || !/[a-z]/i.test(v) || !/\d/.test(v)) throw new InputError(name, '영문과 숫자를 섞어 8자 이상으로 만들어 주세요.', 'Use at least 8 characters with letters and numbers.');
  if (v !== again) throw new InputError('again', '비밀번호가 서로 다릅니다.', 'Passwords do not match.');
}
export function checkNickname(v, isAdmin = false) {
  if (!/^[가-힣a-zA-Z0-9]{2,12}$/.test(v)) throw new InputError('nickname', '한글·영문·숫자로 2~12자를 입력해 주세요.', 'Use 2-12 letters or numbers.');
  if (!isAdmin && /마르다|운영자|관리자|martha|admin/i.test(v)) throw new InputError('nickname', '운영자로 오해할 수 있는 닉네임은 쓸 수 없습니다.', 'This nickname looks like staff and cannot be used.'); // 약관 11조 사칭 금지
}
export function checkEmail(v) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new InputError('email', '이메일 주소를 확인해 주세요.', 'Check your email address.');
}
export const PW_HELP = t('영문과 숫자를 섞어 8자 이상', 'At least 8 characters with letters and numbers');
export const NICK_HELP = t('한글·영문·숫자 2~12자', '2-12 letters or numbers');

// 간편 로그인 단추
export const snsButtons = () => `<div class="sns-buttons">
  <button type="button" class="btn sns-kakao" data-sns="kakao"><svg><use href="img/icons.svg#kakao"/></svg>${t('카카오로 계속하기', 'Continue with Kakao')}</button>
  <button type="button" class="btn sns-naver" data-sns="naver"><svg><use href="img/icons.svg#naver"/></svg>${t('네이버로 계속하기', 'Continue with Naver')}</button>
  <button type="button" class="btn sns-google" data-sns="google"><svg><use href="img/icons.svg#google"/></svg>${t('Google로 계속하기', 'Continue with Google')}</button></div>`;

// 이메일 인증번호 입력 + 다시 받기(60초에 한 번)
export const codeFields = email => `<p class="auth-note">${t(`${email} 로 보낸 인증번호 6자리를 입력해 주세요.`, `Enter the 6-digit code sent to ${email}.`)}</p>
  <div class="field"><label><span class="field-label">${t('인증번호', 'Verification code')}</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="code"></label></div>`;
export function wireResend(btn, send) {
  let left = 0;
  const tick = () => { btn.disabled = left > 0; btn.innerHTML = left > 0 ? t(`인증번호 다시 받기 (${left}초)`, `Resend code (${left}s)`) : t('인증번호 다시 받기', 'Resend code'); if (left-- > 0) setTimeout(tick, 1000); };
  const start = () => { left = 60; tick(); };
  btn.addEventListener('click', async () => { start(); try { await send(); } catch (e) { showError(e); } });
  start();
}
