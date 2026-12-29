import { api } from './api.js';
import { me, needLogin } from './shell.js';
import { $, $$, t, tt, esc, day, dateTime, empty, field, flash, link, onSubmit, pager, postRow, dialog, showError, toast, INQUIRY } from './ui.js';
import { checkNickname, checkPassword, NICK_HELP, PW_HELP } from './parts.js';

const view = $('#view');
const PROVIDER = { email: ['이메일', 'Email'], google: ['Google', 'Google'], kakao: ['카카오', 'Kakao'], naver: ['네이버', 'Naver'] };
const tabs = { profile: ['내 정보', 'My account', profile], posts: ['내 글', 'My posts', posts], inquiries: ['내 문의', 'My inquiries', inquiries] };
let page = 1;

function profile() {
  view.innerHTML = `<h1>${t('내 정보', 'My account')}</h1>
    <dl class="info"><div><dt>${t('이메일', 'Email')}</dt><dd>${me.email ? esc(me.email) : '-'}</dd></div><div><dt>${t('가입 방법', 'Signed up with')}</dt><dd>${t(...(PROVIDER[me.provider] || PROVIDER.email))}</dd></div><div><dt>${t('가입한 날', 'Joined')}</dt><dd>${day(me.created_at)}</dd></div></dl>
    <form class="stack narrow" id="nick"><h2>${t('닉네임', 'Nickname')}</h2>${field(t('닉네임', 'Nickname'), `<input name="nickname" maxlength="12" value="${esc(me.nickname)}">`, NICK_HELP)}<p class="form-error" role="alert"></p><div><button class="btn btn-primary" type="submit">${t('저장', 'Save')}</button></div></form>
    ${me.provider === 'email' ? `<form class="stack narrow" id="pw"><h2>${t('비밀번호 변경', 'Change password')}</h2>${field(t('현재 비밀번호', 'Current password'), '<input name="current" type="password" autocomplete="current-password">')}${field(t('새 비밀번호', 'New password'), '<input name="password" type="password" autocomplete="new-password">', PW_HELP)}${field(t('새 비밀번호 확인', 'Confirm new password'), '<input name="again" type="password" autocomplete="new-password">')}<p class="form-error" role="alert"></p><div><button class="btn btn-primary" type="submit">${t('변경', 'Change')}</button></div></form>` : ''}
    <div class="leave"><h2>${t('회원 탈퇴', 'Delete account')}</h2><p>${t('이메일과 닉네임이 삭제되며 되돌릴 수 없습니다. 남긴 글과 댓글은 작성자가 "탈퇴한 회원"으로 바뀌어 남으니, 지우고 싶은 글은 탈퇴 전에 삭제해 주세요. 문의 기록은 개인정보처리방침에 따라 3년 동안 보관한 뒤 삭제합니다.', 'Your email and nickname will be deleted permanently. Your posts and comments remain, shown as "Deleted user", so delete any you want removed first. Support records are kept for 3 years as described in our Privacy Policy.')}</p><button type="button" class="btn btn-line" id="leave">${t('탈퇴하기', 'Delete my account')}</button></div>`;
  onSubmit($('#nick'), async ({ nickname }) => { nickname = nickname.trim(); checkNickname(nickname, me.role === 'admin'); await api.setNickname(nickname); flash('닉네임을 바꿨습니다.', 'Nickname updated.'); location.reload(); });
  if ($('#pw')) onSubmit($('#pw'), async (v, f) => { checkPassword(v.password, v.again); await api.setPassword(v.password, v.current); f.reset(); toast('비밀번호를 바꿨습니다.', 'Password changed.'); });
  $('#leave').onclick = async () => {
    const r = await dialog(`<h2>${t('정말 탈퇴할까요?', 'Delete your account?')}</h2><p>${t('확인을 위해 닉네임을 입력해 주세요.', 'Type your nickname to confirm.')}</p><input name="name" autocomplete="off" aria-label="닉네임 Nickname" placeholder="${esc(me.nickname)}">
      <div class="dialog-btns"><button class="btn btn-line" value="">${t('취소', 'Cancel')}</button><button class="btn btn-danger" value="ok">${t('탈퇴', 'Delete')}</button></div>`);
    if (!r) return;
    if (r.name.trim() !== me.nickname) return toast('닉네임이 맞지 않습니다.', 'The nickname does not match.');
    try { await api.deleteMe(); flash('탈퇴했습니다. 이용해 주셔서 감사합니다.', 'Your account was deleted.'); location.replace('./'); } catch (e) { showError(e); }
  };
}

async function posts() {
  const { rows, total } = await api.posts({ mine: true, page, size: 15 });
  view.innerHTML = `<h1>${t('내 글', 'My posts')} <em>${total}</em></h1><ul class="post-list compact">${rows.map(postRow).join('') || `<li>${empty('작성한 글이 없습니다.', 'You have no posts yet.', `<a class="btn btn-line" href="write.html">${t('글쓰기', 'Write a post')}</a>`)}</li>`}</ul>${pager(total, page, 15, n => '#posts-' + n)}`;
}

async function inquiries() {
  const list = await api.myInquiries();
  view.innerHTML = `<div class="block-head"><h1>${t('내 문의', 'My inquiries')} <em>${list.length}</em></h1><a class="btn btn-primary btn-sm" href="support.html#ask">${t('문의하기', 'Contact us')}</a></div>
    <div class="faq">${list.map(q => `<details><summary><i class="st-${q.status}">${q.status === 'done' ? t('답변 완료', 'Answered') : t('답변 대기', 'Waiting')}</i><span>${esc(q.title)}</span><time>${day(q.created_at)}</time></summary>
      <div class="qna"><p class="q-meta">${t(...(INQUIRY[q.category] || INQUIRY.etc))}${q.game ? ' · ' + tt(q.game, 'name') : ''}</p><p class="pre">${esc(q.body)}</p>${q.images.length ? `<div class="q-pics">${q.images.filter(api.imageOk).map(s => `<img src="${esc(s)}" alt="">`).join('')}</div>` : ''}
      ${q.answer ? `<div class="answer"><b>${t('마르다소프트 답변', 'Reply from MarthaSoft')}</b><time>${dateTime(q.answered_at)}</time><p class="pre">${esc(q.answer)}</p></div>` : ''}</div></details>`).join('') || empty('문의 내역이 없습니다.', 'You have no inquiries.')}</div>`;
}

function route() {
  const [k, n] = location.hash.slice(1).split('-'), key = tabs[k] ? k : 'profile'; page = +n || 1;
  $('#side').innerHTML = Object.entries(tabs).map(([x, [ko, en]]) => `<a href="#${x}"${x === key ? ' aria-current="page"' : ''}>${t(ko, en)}</a>`).join('');
  Promise.resolve(tabs[key][2]()).catch(showError);
}
if (needLogin()) { addEventListener('hashchange', route); route(); }
