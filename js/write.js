import { api } from './api.js';
import { me, needLogin } from './shell.js';
import { $, t, editor, link, onSubmit, options, param, setTitle, showError, InputError, BOARDS } from './ui.js';
import { gameBar } from './parts.js';

if (needLogin()) {
  try {
    const id = param('id'), p = id ? await api.post(id) : null, game = id ? p?.game?.id : param('game');
    if (id && p?.author_id !== me.id) location.replace(p ? link('post.html', { id }) : './');
    else if (gameBar(game && await api.games.get(game), 'community')) {
      const form = $('#form'), f = form.elements;
      f.board.innerHTML = options(BOARDS, p?.board || param('board') || 'free');
      f.title.value = p?.title || '';
      const ed = editor($('#editor'), { html: p?.body, upload: b => api.upload(b, 'post'), imageOk: api.imageOk });
      $('#cancel').href = p ? link('post.html', { id }) : link('community.html', { game });
      if (p) { $('#heading').innerHTML = t('글 수정', 'Edit post'); setTitle('글 수정', 'Edit post'); $('[type=submit]', form).innerHTML = t('저장', 'Save'); }
      form.hidden = false; f.title.focus();
      let dirty = false;
      form.addEventListener('input', () => { dirty = true; });
      addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
      onSubmit(form, async v => {
        if (!v.title.trim()) throw new InputError('title', '제목을 입력해 주세요.', 'Enter a title.');
        if (ed.blank) { ed.body.focus(); throw new InputError('', '내용을 입력해 주세요.', 'Enter some content.'); }
        const key = await api.savePost({ id: id || undefined, game_id: game, board: v.board, title: v.title.trim(), body: ed.html });
        dirty = false; location.replace(link('post.html', { id: key }));
      });
    }
  } catch (e) { showError(e); }
}
