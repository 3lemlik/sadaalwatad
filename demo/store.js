/* ===== الربط بقاعدة البيانات (Firebase) =====
   البيانات تبقى بنفس شكل DB في الذاكرة، والحفظ يرسل فقط ما تغير. */
const DOMAIN = 'sadaalwatad.app';
const emailOf = u => String(u).trim().toLowerCase() + '@' + DOMAIN;
const COLS = ['users', 'tickets', 'att', 'alerts', 'ded', 'log', 'mov', 'ann', 'subs', 'calls', 'locreq', 'pay', 'cmts'];
const DELETABLE = ['tickets', 'ded', 'mov', 'ann', 'subs', 'calls', 'pay'];
const PHC = {};
let FBA = null, AUTH = null, FS = null;

const stable = v => { if (v === null || typeof v !== 'object') return JSON.stringify(v); if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'; return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'; };
const clean = o => JSON.parse(JSON.stringify(o));

const STORE = {
  known: {}, knownSet: '', unsubs: [], ready: false, rTimer: 0,
  init() {
    if (!window.FB_CONFIG || !window.firebase) return false;
    FBA = firebase.initializeApp(FB_CONFIG); AUTH = firebase.auth(); FS = firebase.firestore();
    try { FS.enablePersistence({ synchronizeTabs: true }).catch(() => { }); } catch (e) { }
    return true;
  },
  reset() { this.unsubs.forEach(u => u()); this.unsubs = []; this.known = {}; this.owners = {}; this.knownSet = ''; this.errShown = {}; this.ready = false; COLS.forEach(c => DB[c] = []); },
  /* يستقبل التغييرات ويحدث العناصر في مكانها حتى تبقى المراجع المفتوحة صالحة */
  owners: {},
  apply(col, snap, lk) {
    const K = this.known[col] || (this.known[col] = {}), O = this.owners[col] || (this.owners[col] = {});
    snap.docChanges().forEach(ch => {
      const id = ch.doc.id, i = DB[col].findIndex(x => x.id === id), own = O[id] || (O[id] = new Set());
      if (ch.type === 'removed') { own.delete(lk); if (own.size) return; delete O[id]; if (i > -1) DB[col].splice(i, 1); delete K[id]; return; }
      own.add(lk);
      const d = Object.assign(ch.doc.data(), { id });
      if (i > -1) { const o = DB[col][i]; Object.keys(o).forEach(k => delete o[k]); Object.assign(o, d); } else DB[col].push(d);
      K[id] = stable(d);
    });
    this.changed();
  },
  listen(col, q, lk = col) { this.unsubs.push(q.onSnapshot(s => this.apply(col, s, lk), e => this.err(e, col))); },
  start(me) {
    this.reset(); const now = Date.now(), D = 864e5, staff = me.role !== 'tech', c = n => FS.collection(n);
    this.listen('users', c('users'));
    FS.doc('meta/setup').get().then(s => { window.OWNER = s.exists ? s.data().by : null; this.changed(); }).catch(() => { });
    this.unsubs.push(FS.doc('settings/main').onSnapshot(s => { if (s.exists) { DB.settings = Object.assign(DB.settings, s.data()); this.knownSet = stable(DB.settings); } this.changed(); }, e => this.err(e)));
    this.unsubs.push(FS.doc('prices/sale').onSnapshot(s => { DB.sale = s.exists ? Object.assign({ items: {} }, s.data()) : { items: {} }; this.changed(); }, e => this.err(e, 'sale')));
    DB.prices = { items: {} }; if (me.role === 'admin' || (me.role === 'office' && me.perms && me.perms.price)) this.unsubs.push(FS.doc('prices/main').onSnapshot(s => { DB.prices = s.exists ? Object.assign({ items: {} }, s.data()) : { items: {} }; this.changed(); }, e => this.err(e, 'prices')));
    if (staff) {
      /* تقليل القراءات: آخر 120 يوم فقط مع كل التذاكر النشطة، والأقدم يتحمل عند الطلب. المشتركون والمواد يتحملون أول ما تفتح صفحتهم */
      const win = this.win = now - 120 * D; this.hfrom = {}; this.lazy = {}; this.lazyQ = { subs: c('subs'), mov: c('mov') };
      this.listen('tickets', c('tickets').where('at', '>=', win));
      this.listen('tickets', c('tickets').where('status', 'in', ['open', 'prog', 'res']), 'act');
      this.listen('att', c('att').where('day', '>=', dayKey(win)));
      this.listen('alerts', c('alerts').where('at', '>=', win));
      this.listen('ded', c('ded').where('at', '>=', win));
      this.listen('log', c('log').orderBy('at', 'desc').limit(300));
      this.listen('pay', c('pay').where('at', '>=', win));
      this.listen('cmts', c('cmts').where('at', '>=', win));
      this.listen('calls', c('calls').where('at', '>=', win));
      this.listen('ann', c('ann').orderBy('at', 'desc').limit(200));
      this.listen('locreq', c('locreq').where('at', '>=', now - 3 * D));
      this.unsubs.push(c('presence').onSnapshot(s => { s.docChanges().forEach(ch => { if (ch.type === 'removed') delete DB.presence[ch.doc.id]; else DB.presence[ch.doc.id] = ch.doc.data(); }); this.changed(); }, e => this.err(e)));
    } else {
      ['tickets', 'att', 'alerts', 'ded', 'mov', 'pay'].forEach(n => this.listen(n, c(n).where(n === 'tickets' ? 'techId' : 'tid', '==', me.id)));
      this.listen('cmts', c('cmts').where('techId', '==', me.id));
      this.listen('tickets', c('tickets').where('techId', '==', null), 'pool');
      this.listen('tickets', c('tickets').where('helper', '==', me.id), 'hlp');
      this.listen('ann', c('ann').where('aud', 'array-contains', 'all'), 'ann-all');
      this.listen('ann', c('ann').where('aud', 'array-contains', me.id), 'ann-me');
      this.listen('locreq', c('locreq').where('techs', 'array-contains', me.id));
    }
  },
  /* تحميل مجموعة كاملة عند أول حاجة إلها (المشتركون، المواد) */
  need(col) { if (!this.lazyQ || !this.lazyQ[col]) return Promise.resolve(); if (this.lazy[col]) return this.lazy[col];
    return this.lazy[col] = new Promise(res => { let done = false; this.unsubs.push(this.lazyQ[col].onSnapshot(s => { this.apply(col, s, 'lazy'); if (!done) { done = true; res(); } }, e => { this.err(e, col); if (!done) { done = true; res(); } })); }); },
  /* السجلات الأقدم من فترة التحميل: تنجلب مرة وحدة بس لما تفتح فترة قديمة */
  hist(from) { if (!this.win || !FS || from >= this.win) return Promise.resolve(); const F = { tickets: 'at', att: 'day', alerts: 'at', ded: 'at', calls: 'at', pay: 'at', cmts: 'at' }, js = [];
    Object.entries(F).forEach(([col, f]) => { const top = this.hfrom[col] || this.win; if (from >= top) return; this.hfrom[col] = from; const v = x => f === 'day' ? dayKey(x) : x;
      js.push(FS.collection(col).where(f, '>=', v(from)).where(f, '<', v(top)).get().then(s => this.apply(col, { docChanges: () => s.docs.map(doc => ({ type: 'added', doc })) }, 'hist')).catch(e => { this.hfrom[col] = top; console.warn('hist', col, e); })); });
    return Promise.all(js); },
  async fetchIds(col, ids) { const miss = ids.filter(id => id && !DB[col].some(x => x.id === id)); if (!miss.length) return; const D = [];
    for (const id of miss.slice(0, 60)) { try { const d = await FS.doc(col + '/' + id).get(); if (d.exists) D.push({ id, data: () => d.data() }); } catch (e) { } }
    if (D.length) this.apply(col, { docChanges: () => D.map(doc => ({ type: 'added', doc })) }, 'hist'); },
  changed() { clearTimeout(this.rTimer); this.rTimer = setTimeout(() => window.onData && onData(), 250); },
  errShown: {},
  err(e, col) { console.warn(col, e); if (!e || e.code !== 'permission-denied' || this.errShown[col]) return; this.errShown[col] = 1; const N = { ann: 'التبليغات', mov: 'المواد والعهدة', tickets: 'التذاكر', att: 'الحضور', alerts: 'التنبيهات', ded: 'الخصومات', log: 'السجل', users: 'الحسابات' };
    toast(`تعذر تحميل ${N[col] || 'البيانات'}: قواعد الحماية في Firebase غير محدثة`, 'bad'); },
  /* الحفظ: يقارن كل عنصر بآخر نسخة معروفة ويرسل المتغير فقط */
  async save() {
    if (!FS || !ME) return; const ops = [], ev = [];
    DB.tickets.forEach(t => (t.updates || []).forEach(u => { if (u.photo && u.photo.startsWith('data:')) { const pid = uid() + uid(); PHC[pid] = u.photo; u.phb = u.photo.length; ops.push(['set', 'photos/' + pid, { d: u.photo, tk: t.id, by: ME.id, at: Date.now() }]); u.photo = 'ph:' + pid; } }));
    COLS.forEach(col => { const K = this.known[col] || (this.known[col] = {}), seen = {};
      DB[col].forEach(o => { if (!o.id) o.id = uid() + uid(); seen[o.id] = 1; const s = stable(o); if (K[o.id] !== s) { try { if (window.pushDiff) ev.push(...pushDiff(col, K[o.id], o)); } catch (e) { console.warn(e); } ops.push(['set', col + '/' + o.id, clean(o)]); K[o.id] = s; } });
      if (DELETABLE.includes(col)) Object.keys(K).forEach(id => { if (!seen[id]) { ops.push(['del', col + '/' + id]); delete K[id]; } }); });
    const ss = stable(DB.settings); if (ss !== this.knownSet && (ME.role === 'admin' || (ME.perms && (ME.perms.set || ME.perms.mats)))) { ops.push(['set', 'settings/main', clean(DB.settings)]); this.knownSet = ss; }
    for (let i = 0; i < ops.length; i += 400) { const b = FS.batch(); ops.slice(i, i + 400).forEach(([k, p, d]) => k === 'set' ? b.set(FS.doc(p), d) : b.delete(FS.doc(p)));
      try { await b.commit(); } catch (e) { console.warn(e); ev.length = 0; toast(e.code === 'permission-denied' ? 'لم يحفظ التعديل: لا تملك الصلاحية' : 'تعذر الحفظ، تحقق من الاتصال', 'bad'); } }
    if (ev.length && window.pushEvents) pushEvents(ev);
  },
  async delPhotos(ids) { for (let i = 0; i < ids.length; i += 400) { const b = FS.batch(); ids.slice(i, i + 400).forEach(id => { b.delete(FS.doc('photos/' + id)); delete PHC[id]; }); await b.commit(); } },
  async nextNo() { const r = FS.doc('meta/counter'); return FS.runTransaction(async tx => { const s = await tx.get(r), n = (s.exists ? s.data().no : 1000) + 1; tx.set(r, { no: n }); return n; }); },
  /* إنشاء حساب جديد دون تسجيل خروج المدير */
  async createUser(user, pass, profile) {
    const sec = firebase.apps.find(a => a.name === 'sec') || firebase.initializeApp(FB_CONFIG, 'sec');
    const cr = await sec.auth().createUserWithEmailAndPassword(emailOf(user), pass); const id = cr.user.uid; await sec.auth().signOut();
    const u = Object.assign({}, profile, { id, user: user.toLowerCase() }); DB.users.push(u); await this.save(); return u;
  },
  /* إشارة الاتصال: يرسلها تطبيق الفني وهو مفتوح */
  ping(st) { if (!FS || !ME || ME.role !== 'tech') return; FS.doc('presence/' + ME.id).set({ at: Date.now(), st: st || 'on', geo: window.GEO || '?' }, { merge: true }).catch(() => { }); },
  /* النسخ الاحتياطي: كل المجموعات كاملة وليس فقط ما هو محمل في الشاشة */
  async backup(withPhotos, prog) { const out = { app: 'sadaalwatad', v: 1, at: Date.now(), by: ME.id, data: {} }, cols = ['users', 'tickets', 'att', 'alerts', 'ded', 'log', 'mov', 'ann', 'subs', 'calls'].concat(withPhotos ? ['photos'] : []);
    for (const c of cols) { prog && prog(c); const s = await FS.collection(c).get(); out.data[c] = s.docs.map(d => Object.assign(d.data(), { id: d.id })); }
    for (const p of ['settings/main', 'meta/counter']) { const d = await FS.doc(p).get(); if (d.exists) out.data[p] = d.data(); }
    return out; },
  async restore(b, prog) { const ops = []; Object.entries(b.data).forEach(([k, v]) => { if (Array.isArray(v)) v.forEach(o => { const { id, ...rest } = o; if (id) ops.push([k + '/' + id, Object.assign(rest, k === 'photos' ? {} : { id })]); }); else ops.push([k, v]); });
    for (let i = 0; i < ops.length; i += 300) { const bt = FS.batch(); ops.slice(i, i + 300).forEach(([p, d]) => bt.set(FS.doc(p), d)); await bt.commit(); prog && prog(Math.min(ops.length, i + 300), ops.length); }
    return ops.length; },
  async setupDone() { try { const s = await FS.doc('meta/setup').get(); return s.exists; } catch (e) { return true; } },
  async setup(name, user, pass) { this.busy = true;
    try { const cr = await AUTH.createUserWithEmailAndPassword(emailOf(user), pass), id = cr.user.uid, b = FS.batch();
    b.set(FS.doc('users/' + id), { id, name, role: 'admin', user: user.toLowerCase(), phone: '' });
    b.set(FS.doc('meta/setup'), { at: Date.now(), by: id }); await b.commit();
    const b2 = FS.batch(); b2.set(FS.doc('settings/main'), clean(DB.settings)); await b2.commit(); }
    catch (e) { if (AUTH.currentUser) { try { await AUTH.currentUser.delete(); } catch (x) { } } this.busy = false; throw e; }
    this.busy = false; authed(AUTH.currentUser);
  },
  async changePass(oldP, newP) { const u = AUTH.currentUser; await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, oldP)); await u.updatePassword(newP); }
};

/* الصور تحفظ منفصلة وتجلب عند العرض */
const phId = p => p && p.startsWith('ph:') ? p.slice(3) : '';
const PH_BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
function phSrc(p) { if (!p) return ''; const id = phId(p); if (!id) return p; if (PHC[id]) return PHC[id];
  if (PHC[id] !== 0) { PHC[id] = 0; FS.doc('photos/' + id).get().then(s => { if (!s.exists) return; PHC[id] = s.data().d; $$(`img[data-phid="${id}"]`).forEach(i => i.src = PHC[id]); }).catch(() => { delete PHC[id]; }); }
  return PH_BLANK; }
const phImg = p => `<img src="${phSrc(p)}" data-phid="${phId(p)}" data-zoom alt="">`;

const AUTH_ERR = c => ({ 'auth/wrong-password': 'بيانات الدخول غير صحيحة', 'auth/user-not-found': 'بيانات الدخول غير صحيحة', 'auth/invalid-credential': 'بيانات الدخول غير صحيحة', 'auth/invalid-login-credentials': 'بيانات الدخول غير صحيحة', 'auth/invalid-email': 'اسم المستخدم غير صالح', 'auth/too-many-requests': 'محاولات كثيرة، حاول بعد قليل', 'auth/network-request-failed': 'لا يوجد اتصال بالإنترنت', 'auth/email-already-in-use': 'اسم المستخدم مستخدم مسبقا', 'auth/weak-password': 'كلمة المرور قصيرة، 6 أحرف على الأقل' }[c] || 'حدث خطأ، حاول مرة أخرى');
