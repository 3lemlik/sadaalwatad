/* ===== الإشعارات: Firebase Cloud Messaging + Worker على Cloudflare ===== */
const pushCfg = () => { const p = DB.settings.push || {}; return { vapid: (p.vapid || '').trim(), worker: (p.worker || '').trim().replace(/\/$/, '') }; };
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function pushState() { if (!pushSupported()) return IS_IOS && !isStandalone() ? 'ios-home' : 'unsupported'; const c = pushCfg(); if (!c.vapid || !c.worker) return 'nosetup';
  if (Notification.permission === 'denied') return 'denied'; return Notification.permission === 'granted' ? 'on' : 'ask'; }
let PUSHBUSY = false;
function loadMsg() { if (window.firebase && firebase.messaging) return Promise.resolve(); return new Promise((r, j) => { const s = document.createElement('script'); s.src = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js'; s.onload = r; s.onerror = () => j(new Error('تعذر تحميل خدمة الإشعارات')); document.head.appendChild(s); }); }
async function pushEnable(ask) { if (PUSHBUSY || !ME) return pushState(); const st = pushState(); if (!['ask', 'on'].includes(st)) return st;
  if (ask && Notification.permission === 'default') { const p = await Notification.requestPermission(); if (p !== 'granted') return p === 'denied' ? 'denied' : 'ask'; }
  if (Notification.permission !== 'granted') return 'ask'; PUSHBUSY = true;
  try { await loadMsg(); const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register('sw.js')); await navigator.serviceWorker.ready;
    const tok = await firebase.messaging().getToken({ vapidKey: pushCfg().vapid, serviceWorkerRegistration: reg }); if (!tok) return 'err';
    const k = 'push_tok_' + ME.id, kv = tok + '|' + dayKey(Date.now()); if (localStorage.getItem(k) !== kv) { const r = FS.doc('push/' + ME.id), d = await r.get(), old = (d.exists && d.data().tokens) || [];
      await r.set({ tokens: [tok].concat(old.filter(x => x !== tok)).slice(0, 5), at: Date.now(), role: ME.role }); localStorage.setItem(k, kv); }
    return 'on'; } catch (e) { console.warn('push', e); return 'err'; } finally { PUSHBUSY = false; } }
/* إرسال إشعار: to قائمة حسابات، و '@staff' يعني كل المدراء والموظفين */
async function notify(to, title, body, url, tag, self) { const c = pushCfg(); if (!c.worker || !AUTH || !AUTH.currentUser) return null; const ids = [...new Set(to)].filter(x => x && (self || x !== ME.id)); if (!ids.length) return null;
  try { const t = await AUTH.currentUser.getIdToken(); const r = await fetch(c.worker + '/notify', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ to: ids, title, body, url: url || './', tag: tag || '', self: !!self }) }); return await r.json(); }
  catch (e) { console.warn('notify', e); return null; } }
/* أحداث الحفظ: يرسلها الجهاز اللي سوى التغيير بس */
function pushEvents(ev) { if (!ev.length || !pushCfg().worker) return; const tkb = t => `${t.sub && t.sub.name || ''}${t.type ? ' · ' + t.type : ''}`;
  ev.forEach(e => { const t = e.t;
    if (e.k === 'assign') notify([t.techId], `تذكرة جديدة #${t.no}`, tkb(t), './?tk=' + t.id, 'tk' + t.id);
    else if (e.k === 'back') notify([t.techId], `أعيدت إليك التذكرة #${t.no}`, e.txt || tkb(t), './?tk=' + t.id, 'tk' + t.id);
    else if (e.k === 'newst') notify(['@staff'], `تذكرة جديدة #${t.no} فتحها ${ME.name}`, `${tkb(t)}${t.prio === 'urgent' ? ' · عاجلة' : ''} · ${t.techId ? 'الفني ' + (U(t.techId).name || '') : 'بدون فني مسند'}`, './?tk=' + t.id, 'new' + t.id);
    else if (e.k === 'helper') { notify([t.helper], `أنت فني مساعد بالتذكرة #${t.no}`, `مع ${U(t.techId).name || ''} · ${tkb(t)} · أرفق موقعك من التذكرة عند وصولك`, './?tk=' + t.id, 'hp' + t.id); if (ME.role === 'tech') notify(['@staff'], `اختار ${ME.name} فنيا مساعدا #${t.no}`, `المساعد: ${U(t.helper).name || ''} · ${tkb(t)}`, './?tk=' + t.id, 'tk' + t.id); }
    else if (e.k === 'pool') notify(e.techs, `تذكرة بانتظار فني #${t.no}`, tkb(t), './?tk=' + t.id, 'tk' + t.id);
    else if (e.k === 'reply') { const res = e.u.kind === 'res', by = U(t.by); notify(['@staff'], res ? `حلت التذكرة #${t.no} وتنتظر التأكيد` : `رد الفني على التذكرة #${t.no}`, `${ME.name}: ${noH(e.u.text || '')}`.slice(0, 200), './?tk=' + t.id, 'tk' + t.id); }
    else if (e.k === 'claim') notify(['@staff'], `استلم ${ME.name} التذكرة #${t.no}`, tkb(t), './?tk=' + t.id, 'tk' + t.id);
    else if (e.k === 'unpost') { const why = e.auto ? 'انتهت مدة التأجيل' : `استأنفها ${ME.name}`; notify([t.techId], `رجعت إليك التذكرة #${t.no}`, `${why} · ${tkb(t)}`, './?tk=' + t.id, 'tk' + t.id);
      notify(['@staff'], `أعيد فتح التذكرة المؤجلة #${t.no}`, `${why} · الفني ${U(t.techId).name || ''} · ${tkb(t)}`, './?tk=' + t.id, 'tk' + t.id); }
    else if (e.k === 'cmt') { const c = e.c; if (ME.role === 'tech') notify(['@staff'], `تعليق من ${ME.name} على التذكرة #${c.tno}`, c.text.slice(0, 200), './?tk=' + c.tk, 'cm' + c.tk); else if (c.techId) notify([c.techId], `رد المكتب على التذكرة #${c.tno}`, `${ME.name}: ${c.text}`.slice(0, 200), './?tk=' + c.tk, 'cm' + c.tk); }
    else if (e.k === 'ann') notify(annTargets(e.a).map(u => u.id), e.a.prio === 'imp' ? 'تبليغ مهم' : 'تبليغ جديد', e.a.title, './?ann=1', 'ann');
    else if (e.k === 'low') notify(['@staff'], 'مادة قاربت تنفد', `${MAT(e.mat).name}: بقي ${nf(e.q)} بالمخزن`, './', 'low' + e.mat);
    else if (e.k === 'lr') notify(e.r.techs, 'طلب تسجيل الموقع', 'المكتب يطلب تسجيل موقعك الآن، افتح التطبيق', './?lr=1', 'lr'); }); }
/* تحليل التغييرات قبل الحفظ */
function pushDiff(col, oldS, o) { if (col === 'cmts') return !oldS && o.by === ME.id ? [{ k: 'cmt', c: o }] : [];
  if (col === 'ann') return !oldS && ME.role !== 'tech' ? [{ k: 'ann', a: o }] : [];
  if (col === 'mov') { if (oldS || o.kind !== 'give' || typeof stock !== 'function') return []; const q = stock(o.mat), mn = lowOf(o.mat); return q + o.qty > mn && q <= mn ? [{ k: 'low', mat: o.mat, q }] : []; }
  if (col === 'locreq') return !oldS && ME.role !== 'tech' ? [{ k: 'lr', r: o }] : [];
  if (col !== 'tickets') return []; const old = oldS ? JSON.parse(oldS) : null, E = [];
  if (ME.role !== 'tech') {
    if (o.techId && (!old || old.techId !== o.techId)) E.push({ k: 'assign', t: o });
    else if (o.techId && old && ['res', 'closed'].includes(old.status) && ['open', 'prog'].includes(o.status)) { const x = o.updates.filter(u => u.kind === 'sys').pop(); E.push({ k: 'back', t: o, txt: x && noH(x.text) }); }
    if (o.techId && old && old.postponed && !o.postponed) { const x = (o.updates || []).filter(u => u.kind === 'sys').pop(); E.push({ k: 'unpost', t: o, auto: !!(x && /انتهت مدة التأجيل/.test(x.text)) }); }
    if (!old) E.push({ k: 'newst', t: o });
    if (!old && !o.techId && typeof dutyTechs === 'function') { const T = dutyTechs().map(u => u.id); if (T.length) E.push({ k: 'pool', t: o, techs: T }); }
  }
  if (o.helper && (!old || old.helper !== o.helper) && o.helper !== ME.id) E.push({ k: 'helper', t: o });
  if (ME.role === 'tech' && old) { if (!old.techId && o.techId === ME.id) E.push({ k: 'claim', t: o }); const seen = new Set((old.updates || []).map(u => u.id)); (o.updates || []).filter(u => !seen.has(u.id) && u.by === ME.id && ['upd', 'arr', 'res'].includes(u.kind)).forEach(u => E.push({ k: 'reply', t: o, u }));
    if (o.postponed && (!old.postponed || old.postponed.at !== o.postponed.at)) E.push({ k: 'reply', t: o, u: { kind: 'upd', text: 'أجل التذكرة: ' + (o.postponed.reason || '') } }); }
  return E; }
/* فتح الرابط اللي بالإشعار */
let PUSHURL = (() => { try { const q = new URLSearchParams(location.search); const v = { tk: q.get('tk'), lr: q.get('lr'), ann: q.get('ann') }; if (v.tk || v.lr || v.ann) history.replaceState(null, '', location.pathname); return v; } catch (e) { return {}; } })();
function pushOpen() { if (!ME) return; const v = PUSHURL; if (v.ann) { v.ann = null; setTimeout(() => { if (!document.querySelector('.mdl,.dlg')) annList(); }, 600); } if (v.lr) { v.lr = null; if (window.lrAnswer) setTimeout(lrAnswer, 800); }
  if (v.tk && DB.tickets.some(t => t.id === v.tk)) { const id = v.tk; v.tk = null; if (ME.role === 'tech') { TT = id; TANIM = null; renderTech(); } else if (!document.querySelector('.mdl')) ticketView(id); } }
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.push) { if (e.data.push.tag === 'lr' && window.lrAnswer) setTimeout(lrAnswer, 300); return; } if (e.data && e.data.url) { try { const q = new URL(e.data.url, location.href).searchParams; PUSHURL = { tk: q.get('tk'), lr: q.get('lr'), ann: q.get('ann') }; pushOpen(); } catch (x) { } } });
/* حالة الإشعارات عند كل حساب (للمدير): منو مفعلها ومنو لا */
let PUSHLIST = null;
async function pushListLoad() { try { const s = await FS.collection('push').get(), o = {}; s.forEach(d => { const x = d.data(); o[d.id] = { n: (x.tokens || []).length, at: x.at || 0 }; }); PUSHLIST = o; } catch (e) { PUSHLIST = 'err'; } if (typeof renderDesk === 'function') renderDesk(); }
function pushListCard() { if (!isAdmin() || !pushCfg().worker) return ''; const U2 = DB.users.filter(u => !u.off).sort((a, b) => (a.role === 'tech') - (b.role === 'tech') || a.name.localeCompare(b.name, 'ar'));
  const body = PUSHLIST === null ? `<div class="card-b"><span class="hint">اعرض من فعل الإشعارات على هاتفه ومن لم يفعلها.</span> <button class="btn soft sm" data-act="pushlist">${ic('bell')}عرض الحالة</button></div>` : PUSHLIST === 'err' ? '<div class="card-b hint">تعذر جلب الحالة، حاول مرة أخرى.</div>'
    : `<div class="tw"><table class="tbl"><thead><tr><th>الاسم</th><th>النوع</th><th>الإشعارات</th><th>آخر تحديث</th></tr></thead><tbody>${U2.map(u => { const p = PUSHLIST[u.id], on = p && p.n; return `<tr><td>${esc(u.name)}</td><td>${u.role === 'tech' ? 'فني' : u.role === 'admin' ? 'مدير' : 'موظف مكتب'}</td><td style="color:${on ? 'var(--ok)' : 'var(--bad)'}">${on ? `مفعلة${p.n > 1 ? ` على ${p.n} أجهزة` : ''}` : 'غير مفعلة'}</td><td>${p && p.at ? dfmt(p.at) : '—'}</td></tr>`; }).join('')}</tbody></table></div><div class="card-b hint">من تظهر عنده غير مفعلة: يفتح التطبيق من الشاشة الرئيسية ويضغط "تفعيل" في بطاقة الإشعارات ثم يسمح بها. في الآيفون يجب تثبيت التطبيق على الشاشة الرئيسية أولا.</div>`;
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>الإشعارات عند الموظفين</h3>${PUSHLIST && PUSHLIST !== 'err' ? `<span class="sp"></span><button class="btn soft sm" data-act="pushlist">تحديث</button>` : ''}</div>${body}</div>`; }
/* بطاقة تفعيل الإشعارات */
function pushCard(where) { const st = pushState(); if (st === 'on' || st === 'nosetup' || st === 'unsupported') return '';
  const txt = st === 'denied' ? 'الإشعارات مرفوضة على هذا الجهاز، فعلها من إعدادات الموبايل للتطبيق' : st === 'ios-home' ? 'ثبت التطبيق على الشاشة الرئيسية حتى توصلك الإشعارات' : where === 'tech' ? 'فعل الإشعارات حتى توصلك التذاكر وطلبات الموقع' : 'فعل الإشعارات على هذا الجهاز حتى توصلك ردود الفنيين';
  return `<div class="card push-c ${where}">${ic('bell')}<span>${txt}</span>${st === 'ask' ? `<button class="btn grad sm" data-pushon>تفعيل</button>` : ''}</div>`; }
document.addEventListener('click', async e => { const b = e.target.closest('[data-pushon]'); if (!b) return; b.disabled = true; const r = await pushEnable(true);
  toast(r === 'on' ? 'تفعلت الإشعارات' : r === 'denied' ? 'رفضت الإشعارات، فعلها من الإعدادات' : 'ما تفعلت الإشعارات، حاول مرة ثانية', r === 'on' ? 'ok' : 'bad'); ME.role === 'tech' ? renderTech() : renderDesk(); });
