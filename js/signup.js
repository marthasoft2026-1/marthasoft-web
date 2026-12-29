import { api } from './api.js';
import { me } from './shell.js';
import { $, $$, t, esc, field, icon, link, onSubmit, param, safeNext, showError, InputError } from './ui.js';
import { checkEmail, checkNickname, checkPassword, codeFields, snsButtons, wireResend, NICK_HELP, PW_HELP } from './parts.js';

const next = safeNext(), complete = !!me && !me.nickname, box = $('#step');
if (me && me.nickname) location.replace(next);

const steps = [['약관 동의', 'Terms'], ['정보 입력', 'Details'], ['이메일 인증', 'Verify']];
const bar = n => (complete ? '' : `<ol class="steps">${steps.map((s, i) => `<li${i === n ? ' aria-current="step"' : i < n ? ' class="done"' : ''}><b>${i < n ? icon('check') : i + 1}</b>${t(...s)}</li>`).join('')}</ol>`);
const need = t('필수', 'Required');

// 1. 약관
function terms() {
  box.innerHTML = `${bar(0)}<form class="terms">
    <label class="check all"><input type="checkbox" id="all"><span>${t('모두 동의합니다', 'Agree to all')}</span></label>
    <div class="check"><label><input type="checkbox" name="terms"><span><i>${need}</i>${t('이용약관', 'Terms of Service')}</span></label><a href="terms.html" target="_blank">${t('보기', 'View')}</a></div>
    <div class="check"><label><input type="checkbox" name="privacy"><span><i>${need}</i>${t('개인정보 수집·이용', 'Collection of personal information')}</span></label><a href="privacy.html" target="_blank">${t('보기', 'View')}</a>
      <table class="consent"><tr><th>${t('항목', 'Items')}</th><td>${t('이메일, 비밀번호, 닉네임 (간편 로그인은 비밀번호 대신 계정 식별자와, 로그인 수단이 제공하는 이름·프로필 사진)', 'Email, password, nickname (for social login: an account identifier, and the name and profile picture provided by that service, instead of a password)')}</td></tr>
      <tr><th>${t('목적', 'Purpose')}</th><td>${t('회원 식별, 커뮤니티 이용, 문의 응대', 'Identifying members, community features, support')}</td></tr>
      <tr><th>${t('기간', 'Retention')}</th><td>${t('회원 탈퇴 시까지 (법령에 따라 보관하는 정보는 그 기간)', 'Until you delete your account, or as required by law')}</td></tr></table></div>
    <div class="check"><label><input type="checkbox" name="age"><span><i>${need}</i>${t('만 14세 이상입니다', 'I am 14 or older')}</span></label></div>
    <p class="form-error" role="alert"></p>
    <button class="btn btn-primary btn-block" type="submit">${complete ? t('다음', 'Next') : t('이메일로 가입하기', 'Sign up with email')}</button></form>
    ${complete ? '' : `<p class="or">${t('또는', 'or')}</p><div id="sns">${snsButtons()}</div><p class="auth-links single">${t('이미 회원이신가요?', 'Already a member?')} <a href="${esc(link('login.html', { next: param('next') }))}">${t('로그인', 'Log in')}</a></p>`}`;
  const form = $('form', box), each = $$('input[name]', form), all = $('#all');
  all.onchange = () => each.forEach(c => { c.checked = all.checked; });
  each.forEach(c => { c.onchange = () => { all.checked = each.every(x => x.checked); }; });
  onSubmit(form, async () => {
    if (!each.every(c => c.checked)) throw new InputError('', '필수 항목에 모두 동의해 주세요.', 'Please agree to all required items.');
    details();
  });
  $('#sns')?.addEventListener('click', e => { const b = e.target.closest('[data-sns]'); if (b) api.signInWith(b.dataset.sns, next).catch(showError); });
}

// 2. 정보
function details(old = {}) {
  box.innerHTML = `${bar(1)}<form>
    ${complete ? '' : `${field(t('이메일', 'Email'), `<input name="email" type="email" autocomplete="email" value="${esc(old.email)}">`)}
    ${field(t('비밀번호', 'Password'), '<input name="password" type="password" autocomplete="new-password">', PW_HELP)}
    ${field(t('비밀번호 확인', 'Confirm password'), '<input name="again" type="password" autocomplete="new-password">')}`}
    ${field(t('닉네임', 'Nickname'), `<input name="nickname" maxlength="12" autocomplete="off" value="${esc(old.nickname)}">`, NICK_HELP)}
    <p class="form-error" role="alert"></p>
    <button class="btn btn-primary btn-block" type="submit">${complete ? t('가입 완료', 'Finish') : t('인증번호 받기', 'Send code')}</button></form>`;
  const form = $('form', box); form.elements[0].focus();
  onSubmit(form, async v => {
    if (!complete) { checkEmail(v.email); checkPassword(v.password, v.again); }
    v.nickname = v.nickname.trim(); checkNickname(v.nickname);
    if (await api.nicknameTaken(v.nickname)) throw new InputError('nickname', '이미 쓰고 있는 닉네임입니다.', 'This nickname is taken.');
    if (complete) { await api.completeProfile({ nickname: v.nickname }); return done(v.nickname); }
    await api.signUp(v); verify(v);
  });
}

// 3. 이메일 인증
function verify(v) {
  box.innerHTML = `${bar(2)}<form>${codeFields(v.email)}<p class="form-error" role="alert"></p><button class="btn btn-primary btn-block" type="submit">${t('확인', 'Verify')}</button></form>
    <div class="auth-links"><button type="button" id="resend"></button><button type="button" id="back">${t('이메일 다시 입력', 'Change email')}</button></div>`;
  const form = $('form', box); form.elements.code.focus();
  wireResend($('#resend'), () => api.resendSignUp(v.email));
  $('#back').onclick = () => details(v);
  onSubmit(form, async ({ code }) => {
    if (!/^\d{6}$/.test(code.trim())) throw new InputError('code', '숫자 6자리를 입력해 주세요.', 'Enter the 6 digits.');
    await api.verifySignUp(v.email, code.trim()); done(v.nickname);
  });
}

function done(nickname) {
  $('h1').innerHTML = t('가입을 마쳤습니다', 'Welcome!');
  box.innerHTML = `<div class="auth-done"><span>${icon('check')}</span><p>${t(`${nickname}님, 반갑습니다.`, `Hello, ${nickname}.`)}</p><a class="btn btn-primary btn-block" href="${esc(next)}">${t('시작하기', 'Get started')}</a></div>`;
}
if (!me || complete) terms();
