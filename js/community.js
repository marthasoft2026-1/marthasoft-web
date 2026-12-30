// 게임·앱 홈페이지 > 커뮤니티
import { api } from './api.js';
import './shell.js';
import { $, t, tr, esc, empty, link, options, pager, param, postRow, setTitle, showError, BOARDS } from './ui.js';
import { gameBar, rankRows } from './parts.js';

const SIZE = 15, main = $('#main');
const f = { game: param('game'), board: param('board'), q: param('q'), sort: param('sort'), page: Math.max(1, +param('page') || 1) };
const to = over => { const n = { ...f, page: 1, ...over }; return link('community.html', { ...n, page: n.page > 1 ? n.page : '' }); };

$('#boards').innerHTML = [['', ['전체', 'All']], ...Object.entries(BOARDS)].map(([k, n]) => `<a href="${esc(to({ board: k }))}"${k === f.board ? ' aria-current="true"' : ''}>${t(...n)}</a>`).join('');
$('#sort').innerHTML = options({ like: ['추천순', 'Most liked'] }, f.sort, tr('최신순', 'Newest'));
$('#sort').onchange = e => { location.href = to({ sort: e.target.value }); };
$('#write').href = link('write.html', { game: f.game, board: f.board });
$('#search').elements.q.value = f.q;
$('#search').addEventListener('submit', e => { e.preventDefault(); location.href = to({ q: e.target.elements.q.value.trim() }); });

try {
  const [g, { rows, total }, best] = await Promise.all([api.games.get(f.game), api.posts({ ...f, sort: f.sort || 'new', size: SIZE }), api.popular(f.game, 5)]);
  if (gameBar(g, 'community')) {
    setTitle(`커뮤니티 - ${g.name}`, `Community - ${g.name_en || g.name}`);
    if (f.q) { $('#result').hidden = false; $('#result').innerHTML = `${t(`'${f.q}' 검색 결과 ${total}개`, `${total} results for "${f.q}"`)} <a href="${esc(to({ q: '' }))}">${t('검색 지우기', 'Clear')}</a>`; }
    $('#list').innerHTML = rows.map(p => postRow(p)).join('') || `<li>${f.q ? empty('검색 결과가 없습니다.', 'No results.') : empty('아직 글이 없습니다. 첫 글을 남겨 보세요.', 'No posts yet. Be the first to write.')}</li>`;
    $('#pager').innerHTML = pager(total, f.page, SIZE, page => to({ page }));
    $('#popular').innerHTML = rankRows(best);
  }
} catch (e) { showError(e); }
main.removeAttribute('aria-busy');
