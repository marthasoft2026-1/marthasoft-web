import { api } from './api.js';
import './shell.js';
import { $, t, field, flash, onSubmit, InputError } from './ui.js';
import { checkEmail, checkPassword, codeFields, wireResend, PW_HELP } from './parts.js';

const box = $('#step');
const btn = (ko, en) => `<p class="form-error" role="alert"></p><button class="btn btn-primary btn-block" type="submit">${t(ko, en)}</button>`;
const show = (html, fn) => { box.innerHTML = html; const f = $('form', box); f.elements[0].focus(); onSubmit(f, fn); };

show(`<form><p class="auth-note">${t('가입한 이메일로 인증번호를 보내 드립니다.', 'We will email you a verification code.')}</p>${field(t('이메일', 'Email'), '<input name="email" type="email" autocomplete="username">')}${btn('인증번호 받기', 'Send code')}</form>
  <p class="auth-links single">${t('간편 로그인으로 가입했다면 비밀번호가 없습니다.', 'Social login accounts have no password.')} <a href="login.html">${t('로그인', 'Log in')}</a></p>`, async ({ email }) => {
  checkEmail(email); await api.requestReset(email);
  show(`<form>${codeFields(email)}${btn('확인', 'Verify')}</form><p class="auth-links single"><button type="button" id="resend"></button></p>`, async ({ code }) => {
    if (!/^\d{6}$/.test(code.trim())) throw new InputError('code', '숫자 6자리를 입력해 주세요.', 'Enter the 6 digits.');
    await api.verifyReset(email, code.trim());
    show(`<form>${field(t('새 비밀번호', 'New password'), '<input name="password" type="password" autocomplete="new-password">', PW_HELP)}${field(t('새 비밀번호 확인', 'Confirm new password'), '<input name="again" type="password" autocomplete="new-password">')}${btn('비밀번호 바꾸기', 'Change password')}</form>`, async v => {
      checkPassword(v.password, v.again); await api.setPassword(v.password);
      flash('비밀번호를 바꿨습니다.', 'Password changed.'); location.replace('./');
    });
  });
  wireResend($('#resend'), () => api.requestReset(email));
});
