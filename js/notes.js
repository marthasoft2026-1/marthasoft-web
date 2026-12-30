// 게임·앱 홈페이지 > 개발자 노트
import { api } from './api.js';
import './shell.js';
import { $, link, param, setTitle, showError } from './ui.js';
import { articles } from './article.js';
import { gameBar } from './parts.js';

const game = param('game');
try {
  const [g, list] = await Promise.all([api.games.get(game), api.notes.list({ game })]);
  if (gameBar(g, 'notes')) {
    setTitle(`개발자 노트 - ${g.name}`, `Dev notes - ${g.name_en || g.name}`);
    articles(list, { name: ['개발자 노트', 'Dev notes'], none: ['아직 개발자 노트가 없습니다.', 'No dev notes yet.'], href: p => link('notes.html', { game, ...p }) });
  }
} catch (e) { showError(e); }
$('#main').removeAttribute('aria-busy');
