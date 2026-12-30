// 여러 화면에 나오는 조각: 게임 홈페이지 머리, 게임 카드, 인기글
import { $, t, tr, tt, esc, empty, icon, link, options, pickFiles, shrink, showError, InputError, KINDS, PLATFORMS } from './ui.js';

// 게임·앱 홈페이지의 머리(이름과 메뉴). 게임이 없거나 비공개면 안내를 보여 주고 false
export function gameBar(g, now) {
  const bar = $('#game-bar');
  if (!g) { bar.remove(); $('#main').innerHTML = empty('게임·앱을 찾을 수 없습니다.', 'Not found.', `<a class="btn btn-line" href="./">${t('처음으로', 'Home')}</a>`); return false; }
  const home = link('game.html', { id: g.id }), tabs = { home: [home, '홈', 'Home'], notes: [link('notes.html', { game: g.id }), '개발자 노트', 'Dev notes'], community: [link('community.html', { game: g.id }), '커뮤니티', 'Community'] };
  bar.innerHTML = `<div class="wrap"><a class="game-bar-name" href="${home}"><img class="app-icon" src="${esc(g.icon)}" alt="" width="36" height="36"><b>${tt(g, 'name')}</b></a>
    <nav>${Object.entries(tabs).map(([k, [href, ko, en]]) => `<a href="${href}"${k === now ? ' aria-current="page"' : ''}>${t(ko, en)}</a>`).join('')}</nav></div>`;
  $(`[data-nav="${g.kind}s"]`).classList.add('active');
  return true;
}
// 게임·앱 고르기: 게임과 앱을 나눠서 보여 준다
export const gameOptions = (list, sel, first) => options({}, sel, first) + Object.entries(KINDS).map(([k, n]) => {
  const of = list.filter(g => g.kind === k);
  return of.length ? `<optgroup label="${esc(tr(...n))}">${options(Object.fromEntries(of.map(g => [g.id, [g.name, g.name_en]])), sel)}</optgroup>` : '';
}).join('');

export const gameTags = g => `<span class="tags">${g.genre ? `<i>${tt(g, 'genre')}</i>` : ''}${g.platforms.map(p => `<i>${esc(PLATFORMS[p] || p)}</i>`).join('')}</span>`;
export const gameCard = g => `
  <a class="game" href="game.html?id=${encodeURIComponent(g.id)}">
    <span class="game-cover" style="--tint:${esc(g.color)}"><img src="${esc(g.cover || g.icon)}" alt="" loading="lazy"></span>
    <span class="game-meta"><img class="app-icon" src="${esc(g.icon)}" alt="" width="56" height="56">
      <span><strong>${tt(g, 'name')}</strong>${gameTags(g)}</span></span>
    <span class="game-sum">${tt(g, 'summary')}</span>
  </a>`;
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
