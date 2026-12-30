import { api } from './api.js';
import './shell.js';
import { $, link, showError } from './ui.js';
import { articles } from './article.js';

try {
  articles(await api.news.list(), { name: ['공지사항', 'News'], none: ['등록된 공지사항이 없습니다.', 'No announcements yet.'], href: p => link('news.html', p) });
} catch (e) { showError(e); }
$('#main').removeAttribute('aria-busy');
