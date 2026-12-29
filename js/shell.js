// 모든 화면의 머리말: 로그인 상태, 내 메뉴, 넘겨받은 알림
import { api } from './api.js';
import { $, t, esc, icon, loginUrl, toast, showError, link } from './ui.js';

const page = location.pathname.split('/').pop() || 'index.html';
export const me = await api.me().catch(e => { console.error(e); return null; });
try { localStorage[me ? 'setItem' : 'removeItem']('signed', '1'); } catch { /* 저장이 막힌 브라우저 */ }

// 간편 로그인으로 처음 온 사람은 약관 동의와 닉네임부터
if (me && !me.nickname && !['signup.html', 'terms.html', 'privacy.html'].includes(page)) location.replace(link('signup.html', { complete: 1, next: page + location.search }));

export function needLogin() {
  if (me) return true;
  location.replace(loginUrl()); return false;
}
const avatar = () => `<span class="avatar" aria-hidden="true">${esc([...(me.nickname || '?')][0])}</span>`;
const menu = () => `
  <a href="mypage.html">${t('내 정보', 'My account')}</a>
  <a href="mypage.html#posts">${t('내 글', 'My posts')}</a>
  <a href="mypage.html#inquiries">${t('내 문의', 'My inquiries')}</a>
  ${me.role === 'admin' ? `<a href="admin.html">${t('관리자', 'Admin')}</a>` : ''}
  <button type="button" data-logout>${t('로그아웃', 'Log out')}</button>`;

if (me?.nickname) {
  $('#account').innerHTML = `<button type="button" class="me" aria-expanded="false" aria-controls="me-menu">${avatar()}<span>${esc(me.nickname)}</span>${icon('down')}</button><div class="me-menu" id="me-menu" hidden>${menu()}</div>`;
  $('.nav-account').innerHTML = `<div class="nav-me">${avatar()}<b>${esc(me.nickname)}</b></div><div class="nav-me-links">${menu()}</div>`;
  const card = $('#login-card');
  if (card) card.innerHTML = `<div class="card-me">${avatar()}<span><b>${esc(me.nickname)}</b><small>${esc(me.email)}</small></span></div>
    <a class="btn btn-primary btn-block" href="write.html">${t('글쓰기', 'Write a post')}</a>
    <div class="login-links"><a href="mypage.html#posts">${t('내 글', 'My posts')}</a><a href="mypage.html#inquiries">${t('내 문의', 'My inquiries')}</a><button type="button" data-logout>${t('로그아웃', 'Log out')}</button></div>`;
} else if (!['login.html', 'signup.html', 'reset.html'].includes(page)) {
  document.querySelectorAll('a[href="login.html"]').forEach(a => { a.href = loginUrl(); });
}
document.documentElement.classList.remove('signed');

document.addEventListener('click', async e => {
  const btn = $('.me'), box = $('#me-menu');
  if (btn) { const open = !!e.target.closest('.me') && box.hidden; box.hidden = !open; btn.setAttribute('aria-expanded', open); }
  if (e.target.closest('[data-logout]')) { try { await api.signOut(); location.href = './'; } catch (err) { showError(err); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#me-menu')) $('#me-menu').hidden = true; });

const f = sessionStorage.getItem('flash');
if (f) { sessionStorage.removeItem('flash'); toast(...JSON.parse(f)); }
