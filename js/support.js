import { api } from './api.js';
import { me } from './shell.js';
import { $, $$, t, tr, tt, esc, icon, empty, field, flash, loginUrl, onSubmit, options, param, cleanHtml, showError, InputError, INQUIRY } from './ui.js';
import { imagePicker } from './parts.js';

const MAIL = 'marthasoft2026@gmail.com';
let faqs = [], cat = '', q = param('q');
const form = $('#search'); form.elements.q.value = q;

function draw() {
  const w = q.trim().toLowerCase();
  const list = faqs.filter(f => (!cat || f.category === cat) && (!w || [f.question, f.question_en, f.answer, f.answer_en].join(' ').replace(/<[^>]+>/g, ' ').toLowerCase().includes(w)));
  $('#faqs').innerHTML = list.map(f => `<details${w && list.length < 4 ? ' open' : ''}><summary><i>${t(...(INQUIRY[f.category] || INQUIRY.etc))}</i><span>${tt(f, 'question')}</span>${icon('down')}</summary>
    <div class="prose${f.answer_en ? ' ko' : ''}">${cleanHtml(f.answer, api.imageOk)}</div>${f.answer_en ? `<div class="prose en">${cleanHtml(f.answer_en, api.imageOk)}</div>` : ''}</details>`).join('')
    || empty('찾는 내용이 없으면 1:1 문의를 남겨 주세요.', 'Nothing found. Please contact us below.');
}
form.addEventListener('submit', e => { e.preventDefault(); q = form.elements.q.value; draw(); });
form.elements.q.addEventListener('input', e => { q = e.target.value; draw(); });

try {
  faqs = await api.faqs.list();
  const used = Object.entries(INQUIRY).filter(([k]) => faqs.some(f => f.category === k));
  $('#cats').innerHTML = [['', ['전체', 'All']], ...used].map(([k, n], i) => `<button type="button" data-cat="${k}" aria-pressed="${!i}">${t(...n)}</button>`).join('');
  $('#cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.cat; $$('#cats button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  draw();
} catch (e) { showError(e); }

const box = $('#ask-body');
if (!me) box.innerHTML = `<div class="ask-login"><p>${t('로그인하면 문의를 남기고 답변을 내 문의에서 확인할 수 있습니다.', 'Log in to send an inquiry and read our reply in My inquiries.')}</p>
  <a class="btn btn-primary" href="${esc(loginUrl().replace(/%23ask$/, '') + '%23ask')}">${t('로그인하고 문의하기', 'Log in to contact us')}</a>
  <small>${t('로그인하기 어렵다면 이메일로 보내 주세요.', 'Cannot log in? Email us.')} <a href="mailto:${MAIL}">${MAIL}</a></small></div>`;
else {
  const games = await api.games.list().catch(() => []);
  box.innerHTML = `<form class="stack">
    <div class="two">${field(t('문의 분류', 'Category'), `<select class="select" name="category">${options(INQUIRY, '', tr('선택해 주세요', 'Choose one'))}</select>`)}
    ${field(t('게임·앱', 'Game or app'), `<select class="select" name="game_id">${options(Object.fromEntries(games.map(g => [g.id, [g.name, g.name_en]])), '', tr('해당 없음', 'Not related'))}</select>`)}</div>
    ${field(t('제목', 'Title'), '<input name="title" maxlength="80">')}
    ${field(t('내용', 'Message'), '<textarea name="body" rows="8" maxlength="3000"></textarea>', t('오류 신고는 기기 이름과 오류가 난 상황을 함께 적어 주세요.', 'For bugs, include your device and what happened.'))}
    <div class="field"><span class="field-label">${t('사진 (3장까지)', 'Photos (up to 3)')}</span><div id="pics"></div></div>
    <p class="form-error" role="alert"></p>
    <div class="form-btns"><button class="btn btn-primary" type="submit">${t('문의 보내기', 'Send')}</button></div></form>`;
  const pics = imagePicker($('#pics'), { max: 3, upload: b => api.upload(b, 'inquiry') });
  onSubmit($('form', box), async v => {
    if (!v.category) throw new InputError('category', '문의 분류를 골라 주세요.', 'Choose a category.');
    if (!v.title.trim()) throw new InputError('title', '제목을 입력해 주세요.', 'Enter a title.');
    if (v.body.trim().length < 5) throw new InputError('body', '내용을 조금 더 자세히 적어 주세요.', 'Please add more detail.');
    await api.addInquiry({ ...v, title: v.title.trim(), body: v.body.trim(), images: pics.value });
    flash('문의를 보냈습니다.', 'Your inquiry was sent.'); location.href = 'mypage.html#inquiries';
  });
}
if (location.hash === '#ask') $('#ask').scrollIntoView();
