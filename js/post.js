import { api } from './api.js';
import { me } from './shell.js';
import { $, t, esc, icon, ago, author, dateTime, empty, link, param, ph, cleanHtml, setTitle, showError, toast, flash, dialog, confirmBox, onSubmit, loginUrl, BOARDS, REASONS } from './ui.js';
import { gameBar, panelHead, postRow } from './parts.js';

const main = $('#main'), id = param('id');
const own = x => me && (x.author_id === me.id || me.role === 'admin');

async function report(target) {
  if (!me) { location.href = loginUrl(); return; }
  const r = await dialog(`<h2>${t('신고하기', 'Report')}</h2><p>${t('신고 사유를 골라 주세요.', 'Choose a reason.')}</p>
    <div class="radio-list">${Object.entries(REASONS).map(([k, n], i) => `<label><input type="radio" name="reason" value="${k}"${i ? '' : ' checked'}>${t(...n)}</label>`).join('')}</div>
    <textarea name="detail" rows="3" maxlength="500" aria-label="자세한 내용 Details" ${ph('자세한 내용 (선택)', 'Details (optional)')}></textarea>
    <div class="dialog-btns"><button class="btn btn-line" value="">${t('취소', 'Cancel')}</button><button class="btn btn-primary" value="ok">${t('신고', 'Report')}</button></div>`);
  if (!r) return;
  try { await api.report({ ...target, reason: r.reason, detail: r.detail }); toast('신고했습니다. 확인 후 조치하겠습니다.', 'Reported. We will review it.'); } catch (e) { showError(e); }
}

async function drawComments() {
  const list = await api.comments(id), kids = {};
  list.forEach(c => { if (c.parent_id) (kids[c.parent_id] ??= []).push(c); });
  const one = c => `<li class="comment${c.parent_id ? ' reply' : ''}" data-id="${esc(c.id)}">
    <div class="c-head"><b>${author(c)}</b><time title="${dateTime(c.created_at)}">${ago(c.created_at)}</time>
      <span class="c-act">${c.parent_id || !me ? '' : `<button type="button" data-act="reply">${t('답글', 'Reply')}</button>`}${own(c) ? `<button type="button" data-act="del">${t('삭제', 'Delete')}</button>` : ''}${me?.id === c.author_id ? '' : `<button type="button" data-act="report">${t('신고', 'Report')}</button>`}</span></div>
    <p>${esc(c.body)}</p></li>${(kids[c.id] || []).map(one).join('')}`;
  $('#comment-count').textContent = list.length;
  $('#comments').innerHTML = list.filter(c => !c.parent_id).map(one).join('');
}
const commentForm = (cls = '') => `<form class="comment-form ${cls}"><textarea name="body" rows="3" maxlength="1000" required aria-label="댓글 Comment" ${ph('댓글을 남겨 보세요', 'Add a comment')}></textarea><button class="btn btn-primary btn-sm" type="submit">${t('등록', 'Post')}</button></form>`;
const wire = (form, parent_id) => onSubmit(form, async ({ body }) => {
  if (!body.trim()) return $('textarea', form).focus();
  await api.addComment({ post_id: id, parent_id, body: body.trim() });
  if (parent_id) form.remove(); else form.reset();
  await drawComments();
});

try {
  const seen = 'v' + id, p = await api.post(id, { view: !sessionStorage.getItem(seen) });
  if (!p || !(p.game || own(p))) { $('#game-bar').remove(); main.innerHTML = `<section class="panel">${empty('글을 찾을 수 없습니다. 삭제되었을 수 있습니다.', 'This post was not found. It may have been deleted.', `<a class="btn btn-line" href="./">${t('처음으로', 'Home')}</a>`)}</section>`; }
  else { // 게임을 지우거나 숨기면 그 커뮤니티의 글은 쓴 사람과 관리자에게만 보인다
    if (p.game) { gameBar(p.game, 'community'); api.games.get(p.game.id).then(g => g && gameBar(g, 'community')).catch(console.error); } else $('#game-bar').remove(); // 이름과 아이콘을 먼저, 대표 그림은 오는 대로
    const list = over => (p.game ? link('community.html', { game: p.game.id, ...over }) : 'mypage.html#posts');
    sessionStorage.setItem(seen, 1); setTitle(p.title);
    main.innerHTML = `<div class="cols"><div class="col">
      <article class="panel article">
        <header>
          <p class="crumb"><a href="${list({ board: p.board })}">${t(...BOARDS[p.board])}</a></p>
          <h1>${esc(p.title)}</h1>
          <p class="by"><b>${author(p)}</b><span>${dateTime(p.created_at)}</span><span>${t(`조회 ${p.view_count}`, `${p.view_count} views`)}</span></p>
        </header>
        <div class="prose">${cleanHtml(p.body, api.imageOk)}</div>
        <div class="like-row"><button type="button" class="like" id="like" aria-pressed="${p.liked}">${icon('like')}${t('추천', 'Like')} <b>${p.like_count}</b></button></div>
        <footer>
          <a class="btn btn-line btn-sm" href="${list()}">${t('목록', 'List')}</a>
          <span></span>
          ${me?.id === p.author_id ? !p.game ? '' : `<a class="text-btn" href="${link('write.html', { id: p.id })}">${t('수정', 'Edit')}</a>` : `<button type="button" class="text-btn" id="report">${t('신고', 'Report')}</button>`}
          ${own(p) ? `<button type="button" class="text-btn" id="del">${t('삭제', 'Delete')}</button>` : ''}
        </footer>
      </article>
      <section class="panel comments">
        <div class="panel-head"><h2>${t('댓글', 'Comments')} <em id="comment-count">0</em></h2></div>
        ${me ? commentForm() : `<p class="login-hint"><a href="${esc(loginUrl())}">${t('로그인하고 댓글을 남겨 보세요.', 'Log in to comment.')}</a></p>`}
        <ul id="comments"></ul>
      </section>
      </div><aside class="panel others">${panelHead('다른 글', 'More posts')}<ul class="post-list" id="others"></ul></aside></div>`;
    if (me) wire($('.comment-form'), null);
    drawComments().catch(showError);
    const alone = () => { $('.others').remove(); $('.cols').classList.add('one'); };
    if (!p.game) alone(); else api.posts({ game: p.game.id, size: 6 }).then(({ rows }) => { const more = rows.filter(x => x.id !== p.id).slice(0, 5); if (more.length) $('#others').innerHTML = more.map(x => postRow(x)).join(''); else alone(); }).catch(showError);

    $('#like').onclick = async e => {
      const b = e.currentTarget; if (!me) { location.href = loginUrl(); return; }
      try { const r = await api.toggleLike(id); b.setAttribute('aria-pressed', r.liked); $('b', b).textContent = r.like_count; } catch (err) { showError(err); }
    };
    $('#report')?.addEventListener('click', () => report({ post_id: id }));
    $('#del')?.addEventListener('click', async () => {
      if (!await confirmBox(['이 글을 삭제할까요?', 'Delete this post?'], ['댓글도 함께 삭제되며 되돌릴 수 없습니다.', 'Comments will be deleted too. This cannot be undone.'], ['삭제', 'Delete'], true)) return;
      try { await api.deletePost(id); flash('글을 삭제했습니다.', 'Post deleted.'); location.replace(list()); } catch (e) { showError(e); }
    });
    $('#comments').addEventListener('click', async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const li = b.closest('.comment'), cid = li.dataset.id;
      if (b.dataset.act === 'report') return report({ post_id: id, comment_id: cid });
      if (b.dataset.act === 'reply') {
        const had = li.querySelector('.comment-form'); $('#comments .comment-form')?.remove(); if (had) return;
        li.insertAdjacentHTML('beforeend', commentForm('small')); wire($('.comment-form', li), cid); $('textarea', li).focus(); return;
      }
      if (!await confirmBox(['이 댓글을 삭제할까요?', 'Delete this comment?'], [], ['삭제', 'Delete'], true)) return;
      try { await api.deleteComment(cid); await drawComments(); } catch (err) { showError(err); }
    });
  }
} catch (e) { showError(e); }
main.removeAttribute('aria-busy');
