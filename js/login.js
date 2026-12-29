import { api } from './api.js';
import { me } from './shell.js';
import { $, link, onSubmit, param, safeNext, showError, InputError } from './ui.js';
import { snsButtons } from './parts.js';

const next = safeNext();
if (me) location.replace(next);
if (param('next')) $('#to-signup').href = link('signup.html', { next: param('next') });
$('#sns').innerHTML = snsButtons();
$('#sns').addEventListener('click', e => { const b = e.target.closest('[data-sns]'); if (b) api.signInWith(b.dataset.sns, next).catch(showError); });
if (!me && ['google', 'kakao', 'naver'].includes(param('with'))) api.signInWith(param('with'), './').catch(showError);
onSubmit($('#form'), async v => {
  if (!v.email.trim()) throw new InputError('email', '이메일을 입력해 주세요.', 'Enter your email.');
  if (!v.password) throw new InputError('password', '비밀번호를 입력해 주세요.', 'Enter your password.');
  await api.signIn(v); location.replace(next);
});
$('#form').elements.email.focus();
