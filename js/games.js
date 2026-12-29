import { api } from './api.js';
import './shell.js';
import { $, t, tr, empty, link, options, param, showError, KINDS, PLATFORMS } from './ui.js';
import { gameCard } from './parts.js';

const kind = param('kind'), platform = param('platform');
$('#kinds').innerHTML = [['', ['전체', 'All']], ...Object.entries(KINDS)].map(([k, n]) => `<a href="${link('games.html', { kind: k, platform })}"${k === kind ? ' aria-current="true"' : ''}>${t(...n)}</a>`).join('');
$('#platform').innerHTML = options(PLATFORMS, platform, tr('모든 플랫폼', 'All platforms'));
$('#platform').onchange = e => { location.href = link('games.html', { kind, platform: e.target.value }); };

try {
  const list = (await api.games.list()).filter(g => (!kind || g.kind === kind) && (!platform || g.platforms.includes(platform)));
  $('#list').innerHTML = list.length ? `<div class="game-grid">${list.map(gameCard).join('')}</div>` : empty('조건에 맞는 게임·앱이 없습니다.', 'Nothing matches these filters.');
} catch (e) { showError(e); }
