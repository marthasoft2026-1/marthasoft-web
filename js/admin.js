// 관리자 화면(운영자만 보므로 한국어만)
import { api } from './api.js';
import { me, needLogin } from './shell.js';
import { $, $$, esc, day, dateTime, editor, field, onSubmit, options, confirmBox, showError, toast, InputError, INQUIRY, KINDS, PLATFORMS, REASONS } from './ui.js';
import { gameOptions, imagePicker } from './parts.js';

const view = $('#view');
const none = s => `<div class="empty">${s}</div>`;
const num = n => Number(n || 0).toLocaleString('ko-KR');

// ---- 통계
const barChart = (title, rows, key) => {
  const max = Math.max(1, ...rows.map(r => r[key])), sum = rows.reduce((a, r) => a + r[key], 0), d = s => `${+s.slice(5, 7)}.${+s.slice(8)}`;
  return `<figure class="chart"><figcaption><b>${title}</b><span>14일 합계 ${num(sum)}</span></figcaption>
    <div class="plot"><span class="y">${num(max)}</span><div class="bars">${rows.map(r => `<span class="bar" tabindex="0" data-tip="${d(r.day)} · ${num(r[key])}" aria-label="${d(r.day)} ${num(r[key])}"><i style="height:${r[key] / max * 100}%"></i></span>`).join('')}</div></div>
    <div class="x"><span>${d(rows[0].day)}</span><span>${d(rows[Math.floor(rows.length / 2)].day)}</span><span>${d(rows.at(-1).day)}</span></div></figure>`;
};
async function stats() {
  const s = await api.stats(), today = s.daily.at(-1);
  const tile = (label, n, sub, href) => `<${href ? `a href="${href}"` : 'div'} class="tile"><span>${label}</span><b>${num(n)}</b><small>${sub}</small></${href ? 'a' : 'div'}>`;
  view.innerHTML = `<h1>운영 통계</h1>
    <div class="tiles">${tile('전체 회원', s.members, `오늘 ${num(today.members)}명 가입`)}${tile('커뮤니티 글', s.posts, `오늘 ${num(today.posts)}개`)}${tile('댓글', s.comments, '전체')}${tile('답변 대기 문의', s.open_inquiries, '바로 가기', '#inquiries')}${tile('처리할 신고', s.open_reports, '바로 가기', '#reports')}</div>
    <div class="charts">${barChart('가입', s.daily, 'members')}${barChart('새 글', s.daily, 'posts')}${barChart('문의', s.daily, 'inquiries')}</div>
    <details class="table-view"><summary>날짜별 표로 보기</summary><table><tr><th>날짜</th><th>가입</th><th>새 글</th><th>문의</th></tr>${[...s.daily].reverse().map(r => `<tr><td>${r.day}</td><td>${r.members}</td><td>${r.posts}</td><td>${r.inquiries}</td></tr>`).join('')}</table></details>
    <h2>게임·앱별</h2>${s.games.length ? `<div class="table-scroll"><table class="grid-table"><tr><th>게임·앱</th><th class="n">커뮤니티 글</th><th class="n">문의</th><th class="n">답변 대기</th></tr>${s.games.map(g => `<tr><td><a href="game.html?id=${esc(g.id)}">${esc(g.name)}</a></td><td class="n">${num(g.posts)}</td><td class="n">${num(g.inquiries)}</td><td class="n">${num(g.open_inquiries)}</td></tr>`).join('')}</table></div>` : none('등록된 게임·앱이 없습니다.')}`;
}

// ---- 문의
async function inquiries(state = 'open') {
  const list = await api.inquiries(state === 'all' ? '' : state);
  view.innerHTML = `<h1>문의</h1><div class="tabs">${[['open', '답변 대기'], ['done', '답변 완료'], ['all', '전체']].map(([k, n]) => `<a href="#inquiries-${k}"${k === state ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</div>
    <div class="faq">${list.map(q => `<details data-id="${esc(q.id)}"><summary><i class="st-${q.status}">${q.status === 'done' ? '답변 완료' : '답변 대기'}</i><span>${esc(q.title)}</span><time>${day(q.created_at)}</time></summary>
      <div class="qna"><p class="q-meta">${esc((INQUIRY[q.category] || INQUIRY.etc)[0])}${q.game ? ' · ' + esc(q.game.name) : ''} · ${esc(q.user?.nickname || '탈퇴한 회원')} ${esc(q.user?.email || '')} · ${dateTime(q.created_at)}</p><p class="pre">${esc(q.body)}</p>
      ${q.images.length ? `<div class="q-pics">${q.images.filter(api.imageOk).map(s => `<img src="${esc(s)}" alt="">`).join('')}</div>` : ''}
      <form class="stack"><textarea name="answer" rows="6" maxlength="3000" aria-label="답변" placeholder="답변을 적어 주세요">${esc(q.answer)}</textarea><p class="form-error" role="alert"></p><div><button class="btn btn-primary btn-sm" type="submit">${q.answer ? '답변 고치기' : '답변 보내기'}</button></div></form></div></details>`).join('') || none(state === 'open' ? '답변을 기다리는 문의가 없습니다.' : '문의가 없습니다.')}</div>`;
  $$('details[data-id] form', view).forEach(f => onSubmit(f, async ({ answer }) => {
    if (!answer.trim()) throw new InputError('', '답변을 적어 주세요.');
    await api.answerInquiry(f.closest('details').dataset.id, answer.trim()); toast('답변을 저장했습니다.'); inquiries(state);
  }));
}

// ---- 신고
async function reports() {
  const list = await api.reports();
  view.innerHTML = `<h1>신고</h1>${list.length ? `<ul class="reports">${list.map(r => `<li data-id="${esc(r.id)}">
    <p><i class="st-open">${esc((REASONS[r.reason] || REASONS.etc)[0])}</i> ${r.comment ? '댓글' : '글'} · 작성자 ${esc(r.target_author?.nickname || '탈퇴한 회원')} · 신고 ${esc(r.user?.nickname || '탈퇴한 회원')} · ${dateTime(r.created_at)}</p>
    <blockquote>${esc(r.comment ? r.comment.body : r.post?.title || '이미 삭제된 글')}</blockquote>${r.detail ? `<p>${esc(r.detail)}</p>` : ''}
    <div>${r.post ? `<a class="btn btn-line btn-sm" href="post.html?id=${esc(r.post.id)}" target="_blank">글 보기</a>` : ''}<button type="button" class="btn btn-line btn-sm" data-do="keep">문제 없음</button><button type="button" class="btn btn-danger btn-sm" data-do="del">${r.comment ? '댓글' : '글'} 삭제</button></div></li>`).join('')}</ul>` : none('처리할 신고가 없습니다.')}`;
  $('.reports')?.addEventListener('click', async e => {
    const b = e.target.closest('[data-do]'); if (!b) return; const r = list.find(x => x.id === b.closest('li').dataset.id);
    try {
      if (b.dataset.do === 'keep') await api.closeReport(r.id);
      else { if (!await confirmBox(['신고된 내용을 삭제할까요?'], ['되돌릴 수 없습니다.'], ['삭제'], true)) return; await (r.comment ? api.deleteComment(r.comment.id) : api.deletePost(r.post.id)); }
      toast('처리했습니다.'); reports();
    } catch (err) { showError(err); }
  });
}

// ---- 게임, 앱, 개발자 노트, 공지, 배너, FAQ: 목록과 입력 폼을 표 하나로 정의한다
let games = []; // 개발자 노트에서 고를 게임·앱
const F = {
  game: (f, v) => `<select class="select" name="${f.k}">${gameOptions(games, v, '골라 주세요')}</select>`,
  text: (f, v) => `<input name="${f.k}" value="${esc(v)}" maxlength="${f.max || 100}"${f.ro && v ? ' readonly' : ''}>`, url: (f, v) => `<input name="${f.k}" type="url" value="${esc(v)}" placeholder="https://">`,
  area: (f, v) => `<textarea name="${f.k}" rows="2" maxlength="300">${esc(v)}</textarea>`, num: (f, v) => `<input name="${f.k}" type="number" value="${esc(v ?? 0)}">`, color: (f, v) => `<input name="${f.k}" type="color" value="${esc(v || '#edf2fa')}">`,
  select: (f, v) => `<select class="select" name="${f.k}">${options(f.of, v)}</select>`,
};
const common = [{ k: 'sort', n: '순서 (작은 수가 먼저)', t: 'num' }, { k: 'published', n: '공개', t: 'bool', on: true }];
const TABLES = {
  games: { name: '게임', kind: 'game', title: g => g.name, sub: g => g.platforms.map(p => PLATFORMS[p]).join(', '), warn: '개발자 노트가 함께 삭제되고, 이 게임·앱의 커뮤니티 글도 볼 수 없게 됩니다. ', img: g => g.icon, fields: [
    { k: 'id', n: '주소 이름', t: 'text', ro: true, req: /^[a-z0-9-]{2,40}$/, err: '영문 소문자, 숫자, - 로 2~40자를 적어 주세요.', help: '영문 소문자·숫자·- 만. 저장한 뒤에는 바꿀 수 없습니다. 예: dominosaurus', wide: true },
    { k: 'kind', n: '분류', t: 'select', of: KINDS }, { k: 'platforms', n: '플랫폼', t: 'checks', of: PLATFORMS },
    { k: 'name', n: '이름', t: 'text', req: true }, { k: 'name_en', n: '이름 (영문)', t: 'text' }, { k: 'genre', n: '장르', t: 'text', max: 20 }, { k: 'genre_en', n: '장르 (영문)', t: 'text', max: 30 },
    { k: 'summary', n: '한 줄 소개', t: 'area', req: true }, { k: 'summary_en', n: '한 줄 소개 (영문)', t: 'area' },
    { k: 'icon', n: '아이콘 (정사각형)', t: 'image', req: true }, { k: 'cover', n: '대표 그림 (가로형)', t: 'image' }, { k: 'shots', n: '스크린샷 (8장까지)', t: 'images', max: 8, wide: true },
    { k: 'url_google', n: 'Google Play 주소', t: 'url' }, { k: 'url_apple', n: 'App Store 주소', t: 'url' }, { k: 'url_web', n: '웹 주소', t: 'url' }, { k: 'color', n: '배경색', t: 'color' },
    { k: 'body', n: '소개 글', t: 'html', wide: true }, { k: 'body_en', n: '소개 글 (영문)', t: 'html', wide: true }, ...common] },
  notes: { name: '개발자 노트', title: n => n.title, sub: n => `${games.find(g => g.id === n.game_id)?.name || ''} · ${day(n.created_at)}`, fields: [
    { k: 'game_id', n: '게임·앱', t: 'game', req: true, wide: true, err: '게임이나 앱을 골라 주세요.' }, { k: 'title', n: '제목', t: 'text', req: true, wide: true }, { k: 'body', n: '내용', t: 'html', req: true, wide: true },
    { k: 'title_en', n: '제목 (영문)', t: 'text', wide: true }, { k: 'body_en', n: '내용 (영문)', t: 'html', wide: true }, common[1]] },
  news: { name: '공지사항', title: n => n.title, sub: n => day(n.created_at) + (n.pinned ? ' · 중요' : ''), fields: [
    { k: 'title', n: '제목', t: 'text', req: true, wide: true }, { k: 'body', n: '내용', t: 'html', req: true, wide: true }, { k: 'title_en', n: '제목 (영문)', t: 'text', wide: true }, { k: 'body_en', n: '내용 (영문)', t: 'html', wide: true },
    { k: 'pinned', n: '중요 (맨 위에 고정)', t: 'bool' }, common[1]] },
  banners: { name: '메인 배너', title: b => b.title.replace(/\n/g, ' '), sub: b => b.href, img: b => b.image, fields: [
    { k: 'image', n: '그림 (PC, 1920×812)', t: 'image', req: true }, { k: 'image_mobile', n: '그림 (모바일, 780×1000)', t: 'image' }, { k: 'logo', n: '제목 대신 보일 로고 (선택)', t: 'image', wide: true },
    { k: 'title', n: '제목', t: 'area', req: true }, { k: 'title_en', n: '제목 (영문)', t: 'area' }, { k: 'text', n: '설명', t: 'area' }, { k: 'text_en', n: '설명 (영문)', t: 'area' },
    { k: 'button', n: '단추 글자', t: 'text', max: 16, req: true }, { k: 'button_en', n: '단추 글자 (영문)', t: 'text', max: 24 },
    { k: 'href', n: '눌렀을 때 갈 주소', t: 'text', max: 300, req: /^(https?:\/\/|[\w-]+\.html)/, err: 'https:// 로 시작하거나 game.html?id=… 같은 주소를 적어 주세요.', help: '예: game.html?id=dominosaurus', wide: true }, ...common] },
  faqs: { name: '자주 묻는 질문', title: f => f.question, sub: f => (INQUIRY[f.category] || INQUIRY.etc)[0], fields: [
    { k: 'category', n: '분류', t: 'select', of: INQUIRY, wide: true }, { k: 'question', n: '질문', t: 'text', req: true, wide: true }, { k: 'answer', n: '답변', t: 'html', req: true, wide: true },
    { k: 'question_en', n: '질문 (영문)', t: 'text', wide: true }, { k: 'answer_en', n: '답변 (영문)', t: 'html', wide: true }, ...common] },
};
TABLES.apps = { ...TABLES.games, name: '앱', kind: 'app' }; // 게임과 앱은 같은 표에 있고 분류만 다르다
async function open(key) {
  const T = TABLES[key]; if (key === 'notes') games = await api.games.list({ all: true });
  return [T, api[T.kind ? 'games' : key]];
}
async function table(key) {
  const [T, store] = await open(key), list = (await store.list({ all: true })).filter(r => !T.kind || r.kind === T.kind);
  view.innerHTML = `<div class="panel-head"><h1>${T.name}</h1><a class="btn btn-primary btn-sm" href="#${key}-new">새로 등록</a></div>
    <ul class="rows">${list.map(r => `<li><a href="#${key}-${encodeURIComponent(r.id)}">${T.img ? `<img src="${esc(T.img(r))}" alt="">` : ''}<span><b>${esc(T.title(r))}</b><small>${esc(T.sub(r))}</small></span>${r.published ? '' : '<i class="st-off">비공개</i>'}</a></li>`).join('') || `<li>${none('등록한 것이 없습니다.')}</li>`}</ul>`;
}
async function form(key, id) {
  const [T, store] = await open(key), isNew = id === 'new', row = isNew ? { kind: T.kind } : await store.get(id);
  if (!row) { location.hash = key; return; }
  const cell = f => {
    const v = row[f.k];
    if (f.t === 'bool') return `<div class="field${f.wide ? ' wide' : ''}"><label class="check"><input type="checkbox" name="${f.k}"${(isNew ? f.on : v) ? ' checked' : ''}><span>${f.n}</span></label></div>`;
    if (f.t === 'checks') return `<div class="field"><span class="field-label">${f.n}</span><div class="checks">${Object.entries(f.of).map(([k, n]) => `<label class="check"><input type="checkbox" data-check="${f.k}" value="${k}"${(v || []).includes(k) ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div></div>`;
    if (['image', 'images', 'html'].includes(f.t)) return `<div class="field${f.wide ? ' wide' : ''}" data-cell="${f.k}"><span class="field-label">${f.n}${f.req ? ' *' : ''}</span><div></div></div>`;
    return field(f.n + (f.req ? ' *' : ''), F[f.t](f, v), f.help).replace('class="field"', `class="field${f.wide ? ' wide' : ''}"`);
  };
  view.innerHTML = `<p class="crumb"><a href="#${key}">${T.name}</a></p><h1>${isNew ? '새로 등록' : esc(T.title(row))}</h1>
    <form class="admin-form">${T.fields.map(cell).join('')}<p class="form-error wide" role="alert"></p>
    <div class="form-btns wide">${isNew ? '' : '<button type="button" class="btn btn-line" id="remove">삭제</button>'}<a class="btn btn-line" href="#${key}">취소</a><button class="btn btn-primary" type="submit">저장</button></div></form>`;
  const f = $('form', view), rich = {};
  T.fields.forEach(x => {
    const el = $(`[data-cell="${x.k}"] > div`, f); if (!el) return;
    if (x.t === 'html') { const ed = editor(el, { html: row[x.k], upload: b => api.upload(b, 'site'), imageOk: api.imageOk, label: x.n }); rich[x.k] = () => (ed.blank ? '' : ed.html); }
    else { const p = imagePicker(el, { value: x.t === 'image' ? [row[x.k]] : row[x.k] || [], max: x.t === 'image' ? 1 : x.max, size: 1920, upload: b => api.upload(b, 'site') }); rich[x.k] = () => (x.t === 'image' ? p.value[0] || '' : p.value); }
  });
  onSubmit(f, async v => {
    const out = isNew ? {} : { id: row.id };
    for (const x of T.fields) {
      const val = rich[x.k] ? rich[x.k]() : x.t === 'bool' ? f.elements[x.k].checked : x.t === 'checks' ? $$(`[data-check="${x.k}"]:checked`, f).map(c => c.value) : x.t === 'num' ? +v[x.k] || 0 : v[x.k].trim();
      if (x.t === 'url' && val && !/^https?:\/\/\S+$/i.test(val)) throw new InputError(x.k, 'https:// 로 시작하는 주소를 적어 주세요.');
      if (x.req && (!val || (x.req instanceof RegExp && !x.req.test(val)))) throw new InputError(x.k, x.err || `${x.n}을(를) 채워 주세요.`);
      out[x.k] = val;
    }
    if (isNew && out.id && await store.get(out.id)) throw new InputError('id', '이미 쓰고 있는 주소 이름입니다.');
    await store.save(out); toast('저장했습니다.'); location.hash = T.kind ? out.kind + 's' : key;
  });
  $('#remove')?.addEventListener('click', async () => {
    if (!await confirmBox(['삭제할까요?'], [`${T.warn || ''}되돌릴 수 없습니다. 잠시 숨기려면 공개를 꺼 주세요.`], ['삭제'], true)) return;
    try { await store.remove(row.id); toast('삭제했습니다.'); location.hash = key; } catch (e) { showError(e); }
  });
}

const MENU = { stats: '운영 통계', inquiries: '문의', reports: '신고', games: '게임', apps: '앱', notes: '개발자 노트', news: '공지사항', banners: '메인 배너', faqs: '자주 묻는 질문' };
function route() {
  const h = location.hash.slice(1), i = h.indexOf('-'), k = i < 0 ? h : h.slice(0, i), sub = i < 0 ? '' : decodeURIComponent(h.slice(i + 1)), key = MENU[k] ? k : 'stats';
  $('#side').innerHTML = Object.entries(MENU).map(([x, n]) => `<a href="#${x}"${x === key ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  Promise.resolve(key === 'stats' ? stats() : key === 'inquiries' ? inquiries(sub || 'open') : key === 'reports' ? reports() : sub ? form(key, sub) : table(key)).catch(showError);
  scrollTo(0, 0);
}
if (needLogin()) {
  if (me.role !== 'admin') { $('#side').remove(); view.innerHTML = none('관리자만 볼 수 있습니다.'); }
  else { addEventListener('hashchange', route); route(); }
}
