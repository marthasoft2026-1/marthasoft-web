import { api } from './api.js';
import { me, needLogin } from './shell.js';
import { $, t, tr, editor, link, onSubmit, options, param, setTitle, showError, InputError, BOARDS } from './ui.js';

if (needLogin()) {
  try {
    const id = param('id'), [p, games] = await Promise.all([id ? api.post(id) : null, api.games.list()]);
    if (id && p?.author_id !== me.id) location.replace('community.html');
    else {
      const form = $('#form'), f = form.elements;
      f.board.innerHTML = options(BOARDS, p?.board || param('board') || 'free');
      f.game_id.innerHTML = options(Object.fromEntries(games.map(g => [g.id, [g.name, g.name_en]])), p ? p.game_id : param('game'), tr('게임·앱 선택 안 함', 'No game selected'));
      f.title.value = p?.title || '';
      const ed = editor($('#editor'), { html: p?.body, upload: b => api.upload(b, 'post'), imageOk: api.imageOk });
      if (p) { $('#heading').innerHTML = t('글 수정', 'Edit post'); setTitle('글 수정', 'Edit post'); $('[type=submit]', form).innerHTML = t('저장', 'Save'); $('#cancel').href = link('post.html', { id }); }
      form.hidden = false; f.title.focus();
      let dirty = false;
      form.addEventListener('input', () => { dirty = true; });
      addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
      onSubmit(form, async v => {
        if (!v.title.trim()) throw new InputError('title', '제목을 입력해 주세요.', 'Enter a title.');
        if (ed.blank) { ed.body.focus(); throw new InputError('', '내용을 입력해 주세요.', 'Enter some content.'); }
        const key = await api.savePost({ id: id || undefined, board: v.board, game_id: v.game_id, title: v.title.trim(), body: ed.html });
        dirty = false; location.replace(link('post.html', { id: key }));
      });
    }
  } catch (e) { showError(e); }
}
