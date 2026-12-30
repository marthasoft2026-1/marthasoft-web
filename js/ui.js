// 여러 화면이 함께 쓰는 도구
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- 한국어·영어: t 는 둘 다 넣고 CSS 가 고른다. tr 은 지금 언어의 글자만 준다
export const t = (ko, en) => `<span class="ko">${esc(ko)}</span><span class="en">${esc(en || ko)}</span>`;
export const tr = (ko, en) => (document.documentElement.lang === 'en' && en ? en : ko);
export const tt = (row, key) => t(row[key], row[key + '_en']);
export const ph = (ko, en) => `data-ph-ko="${esc(ko)}" data-ph-en="${esc(en || ko)}" placeholder="${esc(tr(ko, en))}"`;
export function setTitle(ko, en) {
  const r = document.documentElement;
  r.dataset.titleKo = `${ko} - 마르다소프트`; r.dataset.titleEn = `${en || ko} - 마르다소프트`;
  document.title = tr(r.dataset.titleKo, r.dataset.titleEn);
}
export const icon = id => `<svg class="icon" aria-hidden="true"><use href="img/icons.svg#${id}"/></svg>`;

// ---- 고정 목록
export const BOARDS = { free: ['자유', 'Free talk'], info: ['정보·공략', 'Guides'] };
export const KINDS = { game: ['게임', 'Games'], app: ['앱', 'Apps'] };
export const PLATFORMS = { android: 'Android', ios: 'iOS', pc: 'PC', web: 'Web' };
export const INQUIRY = { play: ['이용 방법', 'How to use'], pay: ['결제·환불', 'Purchases & refunds'], bug: ['오류 신고', 'Bug report'], account: ['계정', 'Account'], etc: ['기타', 'Other'] };
// 약관 11조(회원의 의무)에 맞춘 신고 사유
export const REASONS = {
  abuse: ['욕설·비방·명예훼손', 'Abuse or defamation'], adult: ['음란·폭력적인 내용', 'Sexual or violent content'], cheat: ['핵·버그 악용', 'Cheating or exploits'],
  trade: ['계정·아이템 현금 거래', 'Real-money trading'], copyright: ['저작권 침해', 'Copyright infringement'], spam: ['광고·도배', 'Spam'], etc: ['그 밖의 약관 위반', 'Other violation'],
};

// ---- 날짜
const p2 = n => String(n).padStart(2, '0');
export const day = iso => { const d = new Date(iso); return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };
export const dateTime = iso => { const d = new Date(iso); return `${day(iso)} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export function ago(iso) {
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso)) / 60000)), h = Math.floor(m / 60);
  return m < 1 ? t('방금', 'now') : m < 60 ? t(`${m}분 전`, `${m}m ago`) : h < 24 ? t(`${h}시간 전`, `${h}h ago`) : day(iso);
}

// ---- 주소
export const param = k => new URLSearchParams(location.search).get(k) || '';
export function link(page, params = {}) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return page + (q ? '?' + q : '');
}
export const safeHref = v => (/^(https?:\/\/|\.\/|[\w-]+\.html)/i.test(v || '') ? v : './');
// 로그인 뒤 돌아갈 곳: 이 사이트 안의 주소만 받는다
export function safeNext(v = param('next')) {
  try { const u = new URL(v || './', location.href); return u.origin === location.origin ? u.pathname + u.search + u.hash : './'; } catch { return './'; }
}
export const loginUrl = () => link('login.html', { next: location.pathname.split('/').pop() + location.search + location.hash });

// ---- 목록 조각
export const empty = (ko, en, extra = '') => `<div class="empty">${t(ko, en)}${extra}</div>`;
export const author = p => (p.author ? esc(p.author.nickname) : t('탈퇴한 회원', 'Deleted user'));
// mine: 내 글 목록에서는 작성자 대신 게임·앱 이름을 보여 준다
export const postRow = (p, mine) => `
  <li><a href="post.html?id=${encodeURIComponent(p.id)}">
    <span class="p-board b-${esc(p.board)}">${t(...(BOARDS[p.board] || [p.board]))}</span>
    <span class="p-title"><span class="p-text">${esc(p.title)}</span>${p.has_image ? icon('image') : ''}${p.comment_count ? `<em>${p.comment_count}</em>` : ''}</span>
    <span class="p-author">${mine ? (p.game ? tt(p.game, 'name') : '') : author(p)}</span>
    <span class="p-num p-view">${p.view_count}</span>
    <span class="p-num p-like">${p.like_count}</span>
    <span class="p-time">${ago(p.created_at)}</span>
  </a></li>`;
export function pager(total, page, size, href) {
  const last = Math.max(1, Math.ceil(total / size)); if (last < 2) return '';
  const from = Math.max(1, Math.min(page - 2, last - 4)), to = Math.min(last, from + 4);
  const a = (n, label, name) => `<a href="${esc(href(n))}"${name ? ` aria-label="${name}"` : ''}${n === page && !name ? ' aria-current="page"' : ''}>${label}</a>`;
  let h = page > 1 ? a(page - 1, icon('prev'), '이전 Previous') : '';
  for (let n = from; n <= to; n++) h += a(n, n);
  return `<nav class="pager" aria-label="페이지 Pages">${h}${page < last ? a(page + 1, icon('next'), '다음 Next') : ''}</nav>`;
}

// ---- 알림·확인 창
export function toast(ko, en) {
  $('.toast')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${t(ko, en)}</div>`);
  setTimeout(() => $('.toast')?.remove(), 3200);
}
export const flash = (ko, en) => sessionStorage.setItem('flash', JSON.stringify([ko, en])); // 다음 화면에서 보여 줄 알림
export const showError = e => { if (!e.ko) console.error(e); toast(e.ko || '잠시 후 다시 시도해 주세요.', e.en || 'Please try again later.'); };
export function dialog(html) {
  const d = document.createElement('dialog'); d.className = 'dialog'; d.innerHTML = `<form method="dialog">${html}</form>`;
  document.body.append(d); d.showModal();
  d.addEventListener('click', e => { if (e.target === d) d.close(''); });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=radio])')) { e.preventDefault(); d.close('ok'); } });
  return new Promise(res => d.addEventListener('close', () => { const f = Object.fromEntries(new FormData($('form', d))); res(d.returnValue ? { value: d.returnValue, ...f } : null); d.remove(); }));
}
export const confirmBox = async ([ko, en], [koText, enText] = [], [okKo, okEn] = ['확인', 'OK'], danger = false) => !!(await dialog(`
  <h2>${t(ko, en)}</h2>${koText ? `<p>${t(koText, enText)}</p>` : ''}
  <div class="dialog-btns"><button class="btn btn-line" value="">${t('취소', 'Cancel')}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="ok">${t(okKo, okEn)}</button></div>`));

// ---- 입력 폼: 버튼 하나가 두 번 눌리지 않게, 오류는 해당 칸 아래에
export function onSubmit(form, fn) {
  form.noValidate = true;
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (form.dataset.busy) return;
    clearErrors(form); form.dataset.busy = 1;
    const btn = $('[type=submit]', form); btn?.setAttribute('aria-busy', 'true');
    try { await fn(Object.fromEntries(new FormData(form)), form); }
    catch (err) { if (err.field && form.elements[err.field]) fieldError(form, err.field, err.ko, err.en); else if ($('.form-error', form)) $('.form-error', form).innerHTML = err.ko ? t(err.ko, err.en) : (console.error(err), t('잠시 후 다시 시도해 주세요.', 'Please try again later.')); else showError(err); }
    finally { delete form.dataset.busy; btn?.removeAttribute('aria-busy'); }
  });
}
export function clearErrors(form) { $$('.field-error', form).forEach(x => x.remove()); $$('[aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid')); const f = $('.form-error', form); if (f) f.innerHTML = ''; }
export function fieldError(form, name, ko, en) {
  const el = form.elements[name], input = el instanceof RadioNodeList ? el[0] : el;
  input.setAttribute('aria-invalid', 'true');
  input.closest('.field, .check')?.insertAdjacentHTML('beforeend', `<p class="field-error" role="alert">${t(ko, en)}</p>`);
  if ($('[aria-invalid]', form) === input) input.focus();
  return false;
}
export class InputError extends Error { constructor(field, ko, en) { super(ko); Object.assign(this, { field, ko, en }); } }
export const field = (label, control, help = '') => `<div class="field"><label><span class="field-label">${label}</span>${control}</label>${help ? `<p class="field-help">${help}</p>` : ''}</div>`;
export const options = (obj, sel, first) => (first ? `<option value="">${esc(first)}</option>` : '') + Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}"${k === sel ? ' selected' : ''}>${esc(Array.isArray(v) ? tr(...v) : v)}</option>`).join('');

// ---- 사용자가 쓴 글: 허용한 태그만 새로 만들어 붙인다(그 밖의 태그·속성은 모두 버린다)
const TAGS = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'IMG']);
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'FORM', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'LINK', 'META', 'TITLE']);
export function cleanHtml(html, imageOk) {
  const src = new DOMParser().parseFromString(String(html ?? ''), 'text/html').body, out = document.createElement('div');
  const walk = (from, to) => {
    for (const n of from.childNodes) {
      if (n.nodeType === 3) { to.append(n.data); continue; }
      const tag = n.nodeName.toUpperCase();
      if (n.nodeType !== 1 || DROP.has(tag)) continue;
      const name = tag === 'DIV' ? 'P' : tag;
      if (!TAGS.has(name)) { walk(n, to); continue; }
      const el = document.createElement(name);
      if (name === 'A') {
        const href = n.getAttribute('href') || '';
        if (!/^https?:\/\//i.test(href)) { walk(n, to); continue; }
        el.href = href; el.target = '_blank'; el.rel = 'nofollow ugc noopener noreferrer';
      }
      if (name === 'IMG') {
        const s = n.getAttribute('src') || ''; if (!imageOk(s)) continue;
        el.src = s; el.alt = ''; el.loading = 'lazy'; to.append(el); continue;
      }
      walk(n, el); to.append(el);
    }
  };
  walk(src, out);
  return out.innerHTML;
}

// ---- 사진: 올리기 전에 긴 변 1600px 로 줄인다
export async function shrink(file, max = 1600) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new InputError('', 'PNG, JPG, WEBP, GIF 사진만 올릴 수 있습니다.', 'Only PNG, JPG, WEBP and GIF images are allowed.');
  if (file.size > 20 * 1024 * 1024) throw new InputError('', '20MB 이하의 사진만 올릴 수 있습니다.', 'Images must be 20MB or smaller.');
  const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const make = (type, q) => new Promise(r => c.toBlob(r, type, q)), webp = await make('image/webp', .85);
  return webp?.type === 'image/webp' ? webp : make(file.type === 'image/png' && c.width * c.height < 1e6 ? 'image/png' : 'image/jpeg', .85); // 사파리는 webp 로 못 줄인다
}
export const pickFiles = (multiple = true) => new Promise(res => {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', multiple });
  i.onchange = () => res([...i.files]); i.oncancel = () => res([]); i.click();
});

// ---- 글쓰기 편집기
export function editor(el, { html = '', upload, imageOk, max = 10, label = '내용 Content' }) {
  el.classList.add('editor');
  el.innerHTML = `<div class="editor-bar">
    <button type="button" data-cmd="bold" title="굵게 Bold" aria-label="굵게 Bold"><b>B</b></button>
    <button type="button" data-cmd="h3" title="제목 Heading" aria-label="제목 Heading"><b>H</b></button>
    <button type="button" data-cmd="ul" title="목록 List" aria-label="목록 List">${icon('ul')}</button>
    <button type="button" data-cmd="link" title="링크 Link" aria-label="링크 Link">${icon('link')}</button>
    <button type="button" data-cmd="image" class="editor-image">${icon('image')}${t('사진', 'Photo')}</button>
  </div><div class="editor-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(label)}"></div>`;
  const body = $('.editor-body', el); body.innerHTML = cleanHtml(html, imageOk);
  document.execCommand('defaultParagraphSeparator', false, 'p');
  let range = null;
  const keep = () => { const s = getSelection(); if (s.rangeCount && body.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
  const back = () => { body.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
  body.addEventListener('blur', keep); body.addEventListener('keyup', keep); body.addEventListener('mouseup', keep);
  const add = async files => {
    for (const f of files) {
      if ($$('img', body).length >= max) { toast(`사진은 ${max}장까지 넣을 수 있습니다.`, `Up to ${max} images.`); break; }
      try { el.setAttribute('aria-busy', 'true'); const url = await upload(await shrink(f)); back(); document.execCommand('insertHTML', false, `<p><img src="${esc(url)}" alt=""></p><p><br></p>`); keep(); body.dispatchEvent(new Event('input', { bubbles: true })); }
      catch (e) { showError(e); } finally { el.removeAttribute('aria-busy'); }
    }
  };
  $('.editor-bar', el).addEventListener('mousedown', e => e.preventDefault());
  $('.editor-bar', el).addEventListener('click', async e => {
    const c = e.target.closest('button')?.dataset.cmd; if (!c) return; keep();
    if (c === 'image') return add(await pickFiles());
    back();
    if (c === 'bold') document.execCommand('bold');
    if (c === 'ul') document.execCommand('insertUnorderedList');
    if (c === 'h3') document.execCommand('formatBlock', false, /^h3$/i.test(document.queryCommandValue('formatBlock')) ? 'p' : 'h3');
    if (c === 'link') {
      const text = String(getSelection());
      const r = await dialog(`<h2>${t('링크 넣기', 'Insert link')}</h2>${field(t('주소', 'URL'), '<input name="url" type="url" placeholder="https://" autofocus>')}
        <div class="dialog-btns"><button class="btn btn-line" value="">${t('취소', 'Cancel')}</button><button class="btn btn-primary" value="ok">${t('넣기', 'Insert')}</button></div>`);
      if (!r?.url) return;
      if (!/^https?:\/\/\S+$/i.test(r.url)) return toast('https:// 로 시작하는 주소를 넣어 주세요.', 'Enter a URL starting with https://');
      back(); document.execCommand('insertHTML', false, `<a href="${esc(r.url)}">${esc(text || r.url)}</a>`);
    }
  });
  body.addEventListener('paste', e => {
    const files = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); e.preventDefault();
    if (files.length) { keep(); return add(files); }
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  });
  body.addEventListener('drop', e => { const f = [...(e.dataTransfer?.files || [])].filter(x => x.type.startsWith('image/')); if (f.length) { e.preventDefault(); add(f); } });
  return {
    body,
    get html() { return cleanHtml(body.innerHTML, imageOk).replace(/(<p>(<br>|\s|&nbsp;)*<\/p>)+$/i, ''); },
    get blank() { return !body.textContent.trim() && !$('img', body); },
  };
}
