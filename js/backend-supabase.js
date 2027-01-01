// 실제 서버(Supabase) 창구. 권한 확인은 서버(_server/schema.sql)가 한다.
import { createClient } from './vendor/supabase.js';
import { SERVER } from './config.js';
import { InputError, flash, shrink, smallName } from './ui.js';

// 간편 로그인을 취소했거나 실패하고 돌아온 주소: 알림만 남기고 주소를 깨끗이
if (/[?&#]error_description=/.test(location.href)) {
  flash('로그인하지 못했습니다. 다시 시도해 주세요.', 'Login failed. Please try again.');
  const u = new URL(location.href); ['error', 'error_code', 'error_description', 'sb'].forEach(k => u.searchParams.delete(k)); if (u.hash.includes('error_description=')) u.hash = '';
  history.replaceState(null, '', u);
}
const sb = createClient(SERVER.url, SERVER.key, { auth: { flowType: 'pkce' } });

const MSG = {
  login_required: ['', '로그인이 필요합니다.', 'Please log in.'],
  not_allowed: ['', '권한이 없습니다.', 'Not allowed.'],
  nickname_taken: ['nickname', '이미 쓰고 있는 닉네임입니다.', 'This nickname is taken.'],
  nickname_bad: ['nickname', '쓸 수 없는 닉네임입니다.', 'This nickname cannot be used.'],
  game_not_found: ['', '게임·앱을 찾을 수 없습니다.', 'Game or app not found.'],
  already_reported: ['', '이미 신고했습니다.', 'You have already reported this.'],
  invalid_credentials: ['', '이메일 또는 비밀번호가 맞지 않습니다.', 'Wrong email or password.'],
  email_not_confirmed: ['', '이메일 인증을 마치지 않았습니다. 회원가입을 다시 진행해 주세요.', 'This email is not verified. Please sign up again.'],
  user_already_exists: ['email', '이미 가입한 이메일입니다.', 'This email is already registered.'],
  email_exists: ['email', '이미 가입한 이메일입니다.', 'This email is already registered.'],
  email_address_invalid: ['email', '이메일 주소를 확인해 주세요.', 'Check your email address.'],
  otp_expired: ['code', '인증번호가 맞지 않거나 시간이 지났습니다.', 'Wrong or expired code.'],
  weak_password: ['password', '더 안전한 비밀번호를 써 주세요. 영문과 숫자를 섞어 8자 이상이어야 합니다.', 'Use a stronger password: at least 8 characters with letters and numbers.'],
  same_password: ['password', '지금 쓰는 비밀번호와 다르게 만들어 주세요.', 'Choose a password different from the current one.'],
  over_email_send_rate_limit: ['', '인증 메일을 너무 자주 요청했습니다. 잠시 후 다시 시도해 주세요.', 'Too many emails requested. Please try again later.'],
  over_request_rate_limit: ['', '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.', 'Too many requests. Please try again later.'],
};
const fail = e => { const m = MSG[e.code] || MSG[e.message]; return m ? new InputError(...m) : e; };
const ok = async q => { const { data, error } = await q; if (error) throw fail(error); return data; };
// 번호는 주소에서 글자로 오므로 화면에서는 모두 글자로 맞춘다
const ids = v => (Array.isArray(v) ? v.map(ids) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /(^|_)id$/.test(k) && typeof x === 'number' ? String(x) : ids(x)])) : v);
const call = async (fn, args) => ids(await ok(sb.rpc(fn, args)));
const isNum = v => /^\d{1,18}$/.test(v || '');
const uid = async () => { const { data: { session } } = await sb.auth.getSession(); if (!session) throw new InputError(...MSG.login_required); return session.user.id; };
const mail = v => v.trim().toLowerCase();

// ---- 사진
const OPEN = `${SERVER.url}/storage/v1/object/public/`, SIGNED = `${SERVER.url}/storage/v1/object/sign/inquiry/`;
const pathOf = u => decodeURIComponent(new URL(u).pathname.split('/object/sign/inquiry/')[1] || '');
async function withPics(list) { // 문의 사진은 비공개라 한 시간짜리 주소를 받아서 보여 준다
  const all = list.flatMap(q => q.images); if (!all.length) return list;
  const map = Object.fromEntries((await ok(sb.storage.from('inquiry').createSignedUrls(all, 3600))).map(x => [x.path, x.signedUrl]));
  return list.map(q => ({ ...q, images: q.images.map(p => map[p]).filter(Boolean) }));
}
const pics = (html, owner) => [...String(html || '').matchAll(/\/object\/public\/post\/([^"?\s]+)/g)].map(m => decodeURIComponent(m[1])).filter(p => p.startsWith(owner + '/'));
async function dropPics(before, after, owner) { // 글에서 빠진 사진 파일을 지운다
  const keep = pics(after, owner), gone = pics(before, owner).filter(p => !keep.includes(p));
  if (gone.length) { const { error } = await sb.storage.from('post').remove(gone.flatMap(p => [p, smallName(p)])); if (error) console.warn(error); }
}

// ---- 운영자가 올리는 자료
const table = (name, order) => ({
  list: async ({ all = false, game } = {}) => {
    let q = sb.from(name).select('*'); if (!all) q = q.eq('published', true); if (game !== undefined) q = q.eq('game_id', game);
    for (const [col, ascending] of order) q = q.order(col, { ascending });
    return ids(await ok(q));
  },
  get: async key => (name === 'games' || isNum(key) ? ids(await ok(sb.from(name).select('*').eq('id', key).maybeSingle())) : null),
  save: row => ok(row.id ? sb.from(name).upsert(row) : sb.from(name).insert(row)),
  remove: key => ok(sb.from(name).delete().eq('id', key)),
});
const bySort = [['sort', true], ['created_at', true]];
let draft = null; // 인증번호를 기다리는 가입

export const api = {
  imageOk: s => s.startsWith(OPEN + 'post/') || s.startsWith(OPEN + 'site/') || s.startsWith(SIGNED),
  async upload(blob, bucket) {
    const file = `${crypto.randomUUID()}.${blob.type.split('/')[1].replace('jpeg', 'jpg')}`, path = bucket === 'site' ? file : `${await uid()}/${file}`, box = sb.storage.from(bucket);
    const put = (name, b) => ok(box.upload(name, b, { contentType: b.type, cacheControl: '31536000' }));
    await put(path, blob); if (bucket === 'post') await put(smallName(path), await shrink(blob, 200)); // 글 목록에는 작은 그림을 쓴다
    return bucket === 'inquiry' ? (await ok(box.createSignedUrl(path, 3600))).signedUrl : box.getPublicUrl(path).data.publicUrl;
  },

  // ---- 회원
  async me() {
    const { data: { session } } = await sb.auth.getSession(); if (!session) return null;
    const p = await call('me'), u = session.user;
    if (!p && (await sb.auth.getUser()).error) { await sb.auth.signOut({ scope: 'local' }); return null; } // 지워진 계정
    return { id: u.id, email: u.email || '', nickname: p?.nickname || '', role: p?.role || 'user', provider: (u.app_metadata?.provider || 'email').replace('custom:', ''), created_at: p?.created_at || u.created_at };
  },
  async signIn({ email, password }) { await ok(sb.auth.signInWithPassword({ email: mail(email), password })); },
  async signInWith(provider, next) {
    await ok(sb.auth.signInWithOAuth({ provider: provider === 'naver' ? 'custom:naver' : provider, options: { redirectTo: new URL(next, location.href).href } }));
  },
  async signOut() { await ok(sb.auth.signOut({ scope: 'local' })); },
  nicknameTaken: n => call('nickname_taken', { p_nickname: n }),
  async signUp({ email, password, nickname }) {
    const { user } = await ok(sb.auth.signUp({ email: mail(email), password }));
    if (user && !user.identities?.length) throw new InputError(...MSG.user_already_exists);
    draft = { password, nickname };
  },
  async verifySignUp(email, code) {
    await ok(sb.auth.verifyOtp({ email: mail(email), token: code, type: 'email' }));
    // 인증하지 않은 채 다시 가입하면 서버에는 처음 비밀번호가 남아 있으므로, 방금 적은 것으로 맞춘다
    const { error } = await sb.auth.updateUser({ password: draft.password }); if (error && error.code !== 'same_password') throw fail(error);
    try { await call('set_nickname', { p_nickname: draft.nickname }); } catch (e) { // 인증하는 사이 닉네임을 뺏긴 때: 닉네임만 다시 정한다
      if (!e.ko) throw e; flash(e.ko, e.en); location.replace('signup.html?complete=1'); await new Promise(() => {});
    }
    draft = null;
  },
  async resendSignUp(email) { await ok(sb.auth.resend({ type: 'signup', email: mail(email) })); },
  completeProfile: ({ nickname }) => call('set_nickname', { p_nickname: nickname }),
  async requestReset(email) { await ok(sb.auth.resetPasswordForEmail(mail(email))); },
  async verifyReset(email, code) { await ok(sb.auth.verifyOtp({ email: mail(email), token: code, type: 'recovery' })); },
  async setPassword(password, current) {
    if (current !== undefined) {
      const { data: { session } } = await sb.auth.getSession(), { error } = await sb.auth.signInWithPassword({ email: session.user.email, password: current });
      if (error) throw error.code === 'invalid_credentials' ? new InputError('current', '현재 비밀번호가 맞지 않습니다.', 'Wrong current password.') : fail(error);
    }
    await ok(sb.auth.updateUser({ password, ...(current !== undefined && { current_password: current }) }));
  },
  setNickname: nickname => call('set_nickname', { p_nickname: nickname }),
  async deleteMe() { await call('delete_me'); await sb.auth.signOut({ scope: 'local' }); },

  games: table('games', bySort), banners: table('banners', bySort), faqs: table('faqs', bySort),
  news: table('news', [['pinned', false], ['created_at', false]]), notes: table('notes', [['created_at', false]]),

  // ---- 커뮤니티
  posts: ({ board = '', game = '', q = '', sort = 'new', page = 1, size = 20, mine = false } = {}) =>
    call('list_posts', { p_board: board, p_game: game, p_q: q, p_sort: sort, p_page: page, p_size: size, p_mine: mine }),
  popular: (game, size = 5) => call('popular_posts', { p_game: game, p_size: size }),
  post: async (id, { view = false } = {}) => (isNum(id) ? call('get_post', { p_id: id, p_view: view }) : null),
  async savePost({ id, board, game_id, title, body }) {
    const old = id ? await call('get_post', { p_id: id }) : null;
    const key = String(await call('save_post', { p_id: id || null, p_board: board, p_game: game_id || null, p_title: title, p_body: body }));
    if (old) await dropPics(old.body, body, old.author_id);
    return key;
  },
  async deletePost(id) { const old = await call('get_post', { p_id: id }); await call('delete_post', { p_id: id }); if (old) await dropPics(old.body, '', old.author_id); },
  toggleLike: id => call('toggle_like', { p_id: id }),
  comments: post_id => call('list_comments', { p_post: post_id }),
  addComment: ({ post_id, parent_id = null, body }) => call('add_comment', { p_post: post_id, p_parent: parent_id, p_body: body }),
  deleteComment: id => call('delete_comment', { p_id: id }),
  report: ({ post_id, comment_id = null, reason, detail = '' }) => call('add_report', { p_post: post_id, p_comment: comment_id, p_reason: reason, p_detail: detail }),

  // ---- 1:1 문의
  addInquiry: ({ category, game_id, title, body, images }) => call('add_inquiry', { p_category: category, p_game: game_id || null, p_title: title, p_body: body, p_images: images.map(pathOf) }),
  myInquiries: async () => withPics(await call('my_inquiries')),

  // ---- 관리자
  inquiries: async (status = '') => withPics(await call('admin_inquiries', { p_status: status })),
  answerInquiry: (id, answer) => call('answer_inquiry', { p_id: id, p_answer: answer }),
  reports: () => call('admin_reports'),
  closeReport: id => call('close_report', { p_id: id }),
  stats: (days = 14) => call('admin_stats', { p_days: days }),
};
