// 게임 목록(games.html)과 앱 목록(apps.html)
import { api } from './api.js';
import './shell.js';
import { $, tr, empty, link, options, param, showError, PLATFORMS } from './ui.js';
import { gameRow } from './parts.js';

const { kind } = $('#main').dataset, platform = param('platform');
$('#platform').innerHTML = options(PLATFORMS, platform, tr('모든 플랫폼', 'All platforms'));
$('#platform').onchange = e => { location.href = link(kind + 's.html', { platform: e.target.value }); };

try {
  const list = (await api.games.list()).filter(g => g.kind === kind && (!platform || g.platforms.includes(platform)));
  const none = platform ? ['조건에 맞는 것이 없습니다.', 'Nothing matches this filter.'] : kind === 'app' ? ['등록된 앱이 없습니다.', 'No apps yet.'] : ['등록된 게임이 없습니다.', 'No games yet.'];
  $('#list').innerHTML = list.length ? `<div class="game-list">${list.map(g => `<div class="panel">${gameRow(g)}</div>`).join('')}</div>` : `<div class="panel">${empty(...none)}</div>`;
} catch (e) { showError(e); }
