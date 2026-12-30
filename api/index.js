import { Redis } from '@upstash/redis';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { sign, randomBytes, randomInt, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

const E = process.env;
const db = new Redis({ url: E.KV_REST_API_URL || E.UPSTASH_REDIS_REST_URL, token: E.KV_REST_API_TOKEN || E.UPSTASH_REDIS_REST_TOKEN });
const r2 = new S3Client({ region: 'auto', endpoint: `https://${E.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: E.R2_ACCESS_KEY_ID, secretAccessKey: E.R2_SECRET_ACCESS_KEY }, requestChecksumCalculation: 'WHEN_REQUIRED' });
const rand = () => randomBytes(24).toString('hex');
const hash = (p, salt = rand()) => salt + ':' + scryptSync(p, salt, 32).toString('hex');
const check = (p, h) => timingSafeEqual(Buffer.from(hash(p, h.split(':')[0])), Buffer.from(h));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'book';
const folder = email => 'u/' + createHash('sha256').update(email).digest('hex').slice(0, 16) + '/';
const publicUrl = key => key && `${E.R2_PUBLIC_URL}/${key}`;
const fail = (msg, field, status = 400) => { throw Object.assign(new Error(msg), { field, status }); };
const safe = ({ pass, ...u }) => u;
const clean = (s, n = 200) => String(s ?? '').trim().slice(0, n);
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8',
  epub: 'application/epub+zip', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };

async function limit(key, max) {
  const n = await db.incr('rl:' + key);
  if (n === 1) await db.expire('rl:' + key, 900);
  if (n > max) fail('Too many attempts. Try again in 15 minutes.', null, 429);
}
async function addUser(u) {
  await db.set('user:' + u.email, u);
  await db.sadd('users', u.email);
}
async function startSession(res, email) {
  const t = rand();
  await db.set('session:' + t, email, { ex: 2592000 });
  await db.sadd('sessions:' + email, t);
  res.setHeader('Set-Cookie', `sid=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`);
}

async function mail(to, subject, text) {
  const r = await fetch('https://api.resend.com/emails', { method: 'POST',
    headers: { Authorization: 'Bearer ' + E.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: E.MAIL_FROM, to, subject, text }) });
  return r.ok;
}
async function endSessions(email) {
  const all = await db.smembers('sessions:' + email);
  await db.del('sessions:' + email, ...all.map(t => 'session:' + t));
}
async function removeBook(b) {
  for (const Key of [b.coverKey, b.fileKey, b.textKey].filter(Boolean)) await r2.send(new DeleteObjectCommand({ Bucket: E.R2_BUCKET, Key }));
  await db.hdel('books', b.id);
}
async function purge(email) {
  const u = await db.get('user:' + email);
  for (const b of Object.values((await db.hgetall('books')) || {})) if (b.owner === email) await removeBook(b);
  for (const [p, id] of Object.entries(u?.social || {})) await db.del(`social:${p}:${id}`);
  await endSessions(email);
  await db.del('user:' + email, 'data:' + email, 'pending:' + email);
  await db.srem('users', email);
}

const PROVIDERS = {
  google: { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', scope: 'openid', id: E.GOOGLE_CLIENT_ID, secret: () => E.GOOGLE_CLIENT_SECRET },
  facebook: { auth: 'https://www.facebook.com/dialog/oauth', token: 'https://graph.facebook.com/oauth/access_token', scope: 'public_profile', id: E.FACEBOOK_CLIENT_ID, secret: () => E.FACEBOOK_CLIENT_SECRET },
  apple: { auth: 'https://appleid.apple.com/auth/authorize', token: 'https://appleid.apple.com/auth/token', scope: '', id: E.APPLE_CLIENT_ID, secret: appleSecret },
};
function appleSecret() {
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  const data = enc({ alg: 'ES256', kid: E.APPLE_KEY_ID }) + '.' + enc({ iss: E.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: E.APPLE_CLIENT_ID });
  return data + '.' + sign('sha256', Buffer.from(data), { key: E.APPLE_PRIVATE_KEY.replace(/\\n/g, '\n'), dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
const go = (res, url) => { res.writeHead(302, { Location: url }); res.end(); };

async function oauth(req, res, me) {
  const { a, p, code, state } = req.query, c = Object.hasOwn(PROVIDERS, p) && PROVIDERS[p];
  const back = me ? '/profile' : '/sign-in';
  if (!c || !c.id) return go(res, back + '?social=off');
  const redirect_uri = `${E.SITE_URL}/api/auth/${p}`;
  if (a === 'oauth') {
    const s = rand();
    await db.set('oauth:' + s, { p, email: me?.email || '' }, { ex: 600 });
    res.setHeader('Set-Cookie', `os=${s}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
    return go(res, c.auth + '?' + new URLSearchParams({ client_id: c.id, redirect_uri, response_type: 'code', state: s, ...(c.scope && { scope: c.scope }) }));
  }
  const saved = state && state === req.cookies.os && (await db.get('oauth:' + state));
  if (!saved || saved.p !== p || !code) return go(res, back + '?social=failed');
  await db.del('oauth:' + state);
  const t = await (await fetch(c.token, { method: 'POST', body: new URLSearchParams({ client_id: c.id, client_secret: c.secret(), code, redirect_uri, grant_type: 'authorization_code' }) })).json();
  let id;
  if (p === 'facebook') id = t.access_token && (await (await fetch('https://graph.facebook.com/me?fields=id&access_token=' + encodeURIComponent(t.access_token))).json()).id;
  else if (t.id_token) {
    // received straight from the provider over HTTPS
    const claims = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url'));
    if (claims.aud === c.id) id = claims.sub;
  }
  if (!id) return go(res, back + '?social=failed');
  const key = `social:${p}:${id}`, owner = await db.get(key);
  if (saved.email) {
    if (!me || me.email !== saved.email) return go(res, '/sign-in?social=failed');
    if ((owner && owner !== me.email) || me.social?.[p]) return go(res, '/profile?social=taken');
    await db.set(key, me.email);
    await db.set('user:' + me.email, { ...me, social: { ...me.social, [p]: String(id) } });
    return go(res, '/profile?social=linked');
  }
  if (!owner || !(await db.exists('user:' + owner))) return go(res, '/sign-in?social=nolink');
  await startSession(res, owner);
  return go(res, '/');
}

const actions = {
  async unlink({ me, body }) {
    const social = { ...me.social };
    if (social[body.p]) await db.del(`social:${body.p}:${social[body.p]}`);
    delete social[body.p];
    await db.set('user:' + me.email, { ...me, social });
  },
  async prefs({ me, body }) {
    const prefs = Object.fromEntries(['book', 'newBooks', 'weekly', 'marketing'].map(k => [k, body[k] === true]));
    await db.set('user:' + me.email, { ...me, prefs });
  },
  async password({ me, body, res }) {
    await limit('password:' + me.email, 8);
    if (!check(String(body.current), me.pass)) fail('Your current password is incorrect.', 'current');
    if (String(body.pass).length < 8) fail('Use at least 8 characters.', 'pass');
    if (body.pass !== body.confirm) fail('Passwords don’t match.', 'confirm');
    await db.set('user:' + me.email, { ...me, pass: hash(body.pass) });
    await endSessions(me.email);
    await startSession(res, me.email);
  },
  async deleteAccount({ me, body, res }) {
    if (me.type === 'superadmin') fail('The superadmin account can’t be deleted.', null, 403);
    if (body.confirm !== 'DELETE MY ACCOUNT') fail('Type DELETE MY ACCOUNT to confirm.');
    await purge(me.email);
    res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0');
  },
  async state({ me }) {
    const all = Object.values((await db.hgetall('books')) || {});
    const visible = all.filter(b => b.status === 'published' || b.owner === me?.email);
    const owners = [...new Set(visible.map(b => b.owner))];
    const about = {};
    await Promise.all(owners.map(async o => (about[o] = (await db.get('user:' + o))?.about)));
    return {
      me: me && safe(me),
      books: visible.map(({ owner, coverKey, fileKey, textKey, ...b }) => ({ ...b, about: about[owner], owner: owner === me?.email ? owner : undefined,
        img: publicUrl(coverKey), fileUrl: publicUrl(fileKey), textUrl: publicUrl(textKey) })),
      data: (me && (await db.get('data:' + me.email))) || { shelf: [], read: {} },
      spaces: (await db.lrange('spaces', 0, 99)) || [],
    };
  },
  async signup({ body, ip }) {
    await limit('signup:' + ip, 5);
    const email = clean(body.email).toLowerCase(), first = clean(body.first, 60), last = clean(body.last, 60);
    if (!/^\S+@\S+\.\S+$/.test(email)) fail('Enter a valid email.', 'email');
    if (String(body.pass).length < 8) fail('Use at least 8 characters.', 'pass');
    if (!first) fail('Enter your first name.', 'first');
    if (email === E.ADMIN_EMAIL?.toLowerCase() || (await db.exists('user:' + email))) fail('That email already has an account.', 'email');
    const code = String(randomInt(1e6)).padStart(6, '0');
    const user = { email, first, last, pass: hash(body.pass), type: body.type === 'writer' ? 'writer' : 'reader', color: randomInt(6), about: '' };
    await db.set('pending:' + email, { user, code }, { ex: 600 });
    const sent = await fetch('https://api.resend.com/emails', { method: 'POST',
      headers: { Authorization: 'Bearer ' + E.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: E.MAIL_FROM, to: email, subject: 'Your Mookbooks code', text: `Your verification code is ${code}. It expires in 10 minutes.` }) });
    if (!sent.ok) fail('We couldn’t send the email. Try again later.', 'email', 502);
  },
  async verify({ body, res }) {
    const email = clean(body.email).toLowerCase();
    await limit('verify:' + email, 8);
    const p = await db.get('pending:' + email);
    if (!p || String(p.code).padStart(6, '0') !== body.code) fail('That code is wrong or has expired.', 'code');
    await addUser(p.user);
    await db.del('pending:' + email);
    await startSession(res, email);
    return { me: safe(p.user) };
  },
  async signin({ body, res, ip }) {
    const email = clean(body.email).toLowerCase();
    await limit('signin:' + ip + email, 10);
    let u = await db.get('user:' + email);
    if (!u && email === E.ADMIN_EMAIL?.toLowerCase() && body.pass === E.ADMIN_PASSWORD) {
      u = { email, first: 'Super', last: 'Admin', type: 'superadmin', color: 0, pass: hash(body.pass) };
      await addUser(u);
    }
    if (!u || !check(String(body.pass), u.pass)) fail('Email or password is incorrect.', 'pass', 401);
    await startSession(res, email);
    return { me: safe(u) };
  },
  async logout({ sid, res }) {
    await db.del('session:' + sid);
    res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0');
  },
  async data({ me, body }) {
    await db.set('data:' + me.email, { shelf: body.shelf || [], read: body.read || {} });
  },
  async profile({ me, body }) {
    await db.set('user:' + me.email, { ...me, first: clean(body.first, 60) || me.first, last: clean(body.last, 60),
      about: clean(body.about ?? me.about, 2000), mail: !!(body.mail ?? me.mail) });
  },
  async interests({ me, body }) {
    await db.set('user:' + me.email, { ...me, interests: [].concat(body.list || []).slice(0, 11).map(c => clean(c, 40)) });
  },
  async space({ me, body }) {
    await db.lpush('spaces', { n: clean(body.n, 80), by: me.first });
  },
  async upload({ me, body }) {
    if (me.type === 'reader') fail('Writers only.', null, 403);
    const ext = String(body.name).split('.').pop().toLowerCase(), type = TYPES[ext];
    const isImg = type?.startsWith('image/');
    if (!type || isImg !== (body.kind === 'cover')) fail('That file type isn’t supported.', body.kind);
    if (!(body.size > 0 && body.size <= (isImg ? 5e6 : 5e7))) fail('File is too large.', body.kind);
    const key = folder(me.email) + rand() + '.' + ext;
    const url = await getSignedUrl(r2, new PutObjectCommand({ Bucket: E.R2_BUCKET, Key: key, ContentType: type, ContentLength: body.size }),
      { expiresIn: 300, signableHeaders: new Set(['content-length', 'content-type']) });
    return { key, url, type };
  },
  async saveBook({ me, body }) {
    if (me.type === 'reader') fail('Writers only.', null, 403);
    const title = clean(body.title);
    if (!title) fail('Enter a title.', 'title');
    let old = body.id && (await db.hget('books', body.id));
    if (old && old.owner !== me.email) fail('Not your book.', null, 403);
    let id = old?.id || slug(title);
    // built-in titles from the home page also count as taken
    if (!old) for (let n = 2; (body.taken || []).includes(id) || (await db.hexists('books', id)); n++) id = slug(title) + '-' + n;
    const own = k => (k?.startsWith(folder(me.email)) ? k : undefined);
    const b = { ...old, id, owner: me.email, title, premise: clean(body.premise, 2000), sub: clean(body.sub), cats: [].concat(body.cats || []).map(c => clean(c, 40)),
      pen: clean(body.pen, 80), author: clean(body.pen, 80) || `${me.first} ${me.last}`, status: body.status === 'published' ? 'published' : 'draft',
      coverKey: own(body.coverKey) || old?.coverKey, fileKey: own(body.fileKey) || old?.fileKey, fileName: clean(body.fileName) || old?.fileName };
    const text = String(body.text || '').slice(0, 1e6);
    if (text) {
      b.textKey = old?.textKey || folder(me.email) + rand() + '.txt';
      await r2.send(new PutObjectCommand({ Bucket: E.R2_BUCKET, Key: b.textKey, Body: text, ContentType: TYPES.txt, CacheControl: 'no-cache' }));
    }
    if (b.status === 'published' && !b.textKey && !b.fileKey) fail('Write the book or upload a file first.', 'text');
    await db.hset('books', { [id]: b });
    if (me.prefs?.book !== false) await mail(me.email, old ? 'Your book was updated' : 'Your book was created', `“${b.title}” was saved on Mookbooks as ${b.status}.`).catch(() => {});
    return { id };
  },
  async deleteBook({ me, body }) {
    const b = await db.hget('books', body.id);
    if (!b || (b.owner !== me.email && !['superadmin', 'volunteer'].includes(me.type))) fail('Not allowed.', null, 403);
    await removeBook(b);
  },
  async users({ me }) {
    if (me.type !== 'superadmin') fail('Superadmin only.', null, 403);
    const emails = await db.smembers('users');
    return { users: (await Promise.all(emails.map(e => db.get('user:' + e)))).filter(Boolean).map(safe) };
  },
  async addVolunteer({ me, body }) {
    if (me.type !== 'superadmin') fail('Superadmin only.', null, 403);
    const email = clean(body.email).toLowerCase();
    if (await db.exists('user:' + email)) fail('That email already has an account.', 'email');
    if (String(body.pass).length < 8) fail('Use at least 8 characters.', 'pass');
    await addUser({ email, first: clean(body.first, 60) || 'Volunteer', last: '', type: 'volunteer', color: randomInt(6), pass: hash(body.pass) });
  },
  async removeUser({ me, body }) {
    if (me.type !== 'superadmin' || body.email === me.email) fail('Not allowed.', null, 403);
    await purge(body.email);
  },
};
const PUBLIC = ['state', 'signup', 'verify', 'signin', 'logout'];

export default async function handler(req, res) {
  try {
    const a = req.query.a;
    if (!['oauth', 'callback'].includes(a) && (!Object.hasOwn(actions, a) || (a !== 'state' && (req.method !== 'POST' || !req.headers['content-type']?.includes('json'))))) fail('Bad request.');
    if (a === 'oauth' || a === 'callback') {
      const email = req.cookies.sid && (await db.get('session:' + req.cookies.sid));
      return await oauth(req, res, email ? await db.get('user:' + email) : null);
    }
    const sid = req.cookies.sid, email = sid && (await db.get('session:' + sid));
    const me = email ? await db.get('user:' + email) : null;
    if (!me && !PUBLIC.includes(a)) fail('Please sign in.', null, 401);
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0];
    res.setHeader('Cache-Control', 'no-store');
    res.json((await actions[a]({ body: req.body || {}, me, sid, res, ip })) || {});
  } catch (e) {
    if (!e.status) console.error(e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Something went wrong.', field: e.field });
  }
}
