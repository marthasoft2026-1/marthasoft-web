// 게임 목록(games.html)과 앱 목록(apps.html)
import { api } from './api.js';
import './shell.js';
import { $, tr, empty, link, options, param, showError, PLATFORMS } from './ui.js';
import { gameCard } from './parts.js';

const { kind } = $('#main').dataset, platform = param('platform');
$('#platform').innerHTML = options(PLATFORMS, platform, tr('모든 플랫폼', 'All platforms'));
$('#platform').onchange = e => { location.href = link(kind + 's.html', { platform: e.target.value }); };

try {
  const list = (await api.games.list()).filter(g => g.kind === kind && (!platform || g.platforms.includes(platform)));
  $('#list').innerHTML = list.length ? `<div class="game-grid">${list.map(gameCard).join('')}</div>`
    : platform ? empty('조건에 맞는 것이 없습니다.', 'Nothing matches this filter.') : kind === 'app' ? empty('등록된 앱이 없습니다.', 'No apps yet.') : empty('등록된 게임이 없습니다.', 'No games yet.');
} catch (e) { showError(e); }
