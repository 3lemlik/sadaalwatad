'use strict';
/* ===== أدوات ===== */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const noH = s => String(s ?? '').replace(/[\u064B-\u0652\u0670]/g, '');
const esc = s => noH(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const MON = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const RI = x => '\u2067' + x + '\u2069';
const h12 = (h, m) => { const ap = h < 12 ? 'ص' : 'م', hh = h % 12 || 12; return RI(`${hh}:${pad(m)} ${ap}`); };
const hm = t => { const d = new Date(t); return h12(d.getHours(), d.getMinutes()); };
const t12 = s => { const [h, m] = String(s || '00:00').split(':').map(Number); return h12(h, m); };
const dfmt = t => { const d = new Date(t), n = new Date(); if (dayKey(t) === dayKey(n)) return 'اليوم ' + hm(t); const y = new Date(n); y.setDate(y.getDate() - 1); if (dayKey(t) === dayKey(y)) return 'أمس ' + hm(t); return `${d.getDate()} ${MON[d.getMonth()]} ${hm(t)}`; };
const since = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'الآن'; if (m < 60) return `منذ ${m} دقيقة`; const h = Math.round(m / 60); if (h < 24) return `منذ ${h} ساعة`; return `منذ ${Math.round(h / 24)} يوم`; };
const durTxt = ms => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return RI(h ? `${h} س` + (m % 60 ? ` و${m % 60} د` : '') : `${m} د`); };
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('');
const fmtN = n => Math.round(n || 0).toLocaleString('en-US');
let toastT; function toast(m, k = '') { const t = $('#toast'); t.textContent = m; t.className = 'show ' + k; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2800); }
const distM = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng), s = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); };
const mapUrl = l => `https://maps.google.com/?q=${l.lat},${l.lng}`;

/* ===== البيانات ===== */
const STATUS = { open: ['مفتوحة', 'open'], prog: ['قيد العمل', 'prog'], res: ['بانتظار التأكيد', 'res'], closed: ['مغلقة', 'closed'] };
const FAULT = { device: ['جهاز المشترك', 'i-phone'], router: ['الراوتر', 'i-router'], fiber: ['الكيبل الضوئي', 'i-fiber'], prov: ['المزود', 'i-globe'] };
const TYPES = ['انقطاع الخدمة', 'بطء الإنترنت', 'ضعف الإشارة', 'بور عالي', 'تبديل راوتر', 'قطع كيبل', 'نصب جديد', 'نقل خط', 'تجديد اشتراك', 'أخرى'];
let DB = { presence: {}, cmts: [], pay: [], sale: { items: {} }, mov: [], ann: [], subs: [], calls: [], locreq: [], users: [], tickets: [], att: [], alerts: [], ded: [], log: [], settings: { office: { lat: 0, lng: 0, radius: 150, set: false }, repeatDays: 30, ticketVal: 0 } };
const save = () => STORE.save();
const U = id => DB.users.find(u => u.id === id) || { name: 'غير مسند', id: '' };
const techs = () => DB.users.filter(u => u.role === 'tech' && !u.off);
/* كل من يسجل حضور: الفريق الفني ثم موظفو المكتب والمدراء */
const attUsers = () => [...techs(), ...DB.users.filter(u => u.role !== 'tech' && !u.off)];
const isStaffU = u => u && u.role !== 'tech';
const logA = (text) => { DB.log.unshift({ id: uid() + uid(), at: Date.now(), by: ME && ME.id, text }); };

/* ===== الحسابات ===== */
const monthKey = t => dayKey(t).slice(0, 7);
const isRange = k => String(k).length > 7;
function perRange(k) { const p = s => s.split('-').map(Number); if (!isRange(k)) { const [Y, M] = p(k); return [new Date(Y, M - 1, 1).getTime(), new Date(Y, M, 1).getTime()]; }
  const [a, b] = k.split('~'), [y1, m1, d1] = p(a), [y2, m2, d2] = p(b); return [new Date(y1, m1 - 1, d1).getTime(), new Date(y2, m2 - 1, d2 + 1).getTime()]; }
const inPer = (ts, k) => { if (!k) return true; if (!ts) return false; if (!isRange(k)) return monthKey(ts) === k; const [s, e] = perRange(k); return ts >= s && ts < e; };
const perDayIn = (day, k) => isRange(k) ? day >= k.slice(0, 10) && day <= k.slice(11) : day.slice(0, 7) === k;
/* يطلب السجلات الأقدم إذا الفترة تبدي قبل فترة التحميل */
function needPer(k) { if (typeof STORE === 'undefined' || !STORE.hist) return; STORE.hist(k ? perRange(k)[0] : 0); }
function perName(k) { if (!k) return 'كل الفترات'; if (!isRange(k)) { const [Y, M] = k.split('-').map(Number); return `${MON[M - 1]} ${Y}`; } const f = s => `${+s.slice(8)}/${+s.slice(5, 7)}/${s.slice(0, 4)}`; return k.slice(0, 10) === k.slice(11) ? `يوم ${f(k.slice(0, 10))}` : `من ${f(k.slice(0, 10))} إلى ${f(k.slice(11))}`; }
/* أيام الدوام المكافئة = ساعات العمل ÷ ساعات الشفت */
const dayEq = s => { const v = s.shiftMin > 0 ? s.workMin / s.shiftMin : 0; return v ? String(Math.round(v * 10) / 10) : '0'; };
/* نقص ساعات اليوم عن الشفت (لا يحسب يوم اليوم إلا بعد الانصراف) */
const dayShort = (a, shiftMin) => !a || !a.in || (!a.out && a.day === dayKey(Date.now())) ? 0 : Math.max(0, shiftMin - attDur(a) / 6e4);
const hrs = m => (Math.round(m / 6) / 10).toFixed(1);
/* الوقت بالساعات والدقائق بدل الكسور: 5 س 20 د */
const hmH = m => RI(hmT(m));
const hmT = m => { m = Math.max(0, Math.round(m || 0)); const h = Math.floor(m / 60), r = m % 60; return !m ? '0' : h ? (r ? `${h} س ${r} د` : `${h} س`) : `${r} د`; };
const shortEq = s => s.shiftMin > 0 ? String(Math.round(s.shortMin / s.shiftMin * 10) / 10) : '0';
/* اختيار الفترة: اليوم، أمس، آخر 7 أيام، آخر 12 شهر، أو فترة مخصصة من تاريخ إلى تاريخ */
const PERC = new Set();
function perOpts() { const D = 864e5, n = Date.now(), t = dayKey(n), y = dayKey(n - D), O = [[t + '~' + t, 'اليوم'], [y + '~' + y, 'أمس'], [dayKey(n - 6 * D) + '~' + t, 'آخر 7 أيام'], [dayKey(n - 29 * D) + '~' + t, 'آخر 30 يوم']];
  for (let i = 0; i < 12; i++) { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - i); const k = monthKey(x.getTime()); O.push([k, `${MON[+k.slice(5) - 1]} ${k.slice(0, 4)}`]); } return O; }
function perPick(id, val, all) { const t = dayKey(Date.now()), O = (all ? [['', 'الكل']] : []).concat(perOpts()), cus = PERC.has(id) || !O.some(o => o[0] === val), r = cus ? (isRange(val) ? val : (([a, b]) => dayKey(a) + '~' + dayKey(Math.min(b - 1, Date.now())))(perRange(val || monthKey(Date.now())))) : '', Q = O.slice(0, all ? 4 : 3);
  return `<span class="perp" id="${id}"><span class="chips perq">${Q.map(([v, n]) => `<button type="button" class="chip ${!cus && v === val ? 'on' : ''}" data-pq="${v}">${n}</button>`).join('')}<button type="button" class="chip ${cus ? 'on' : ''}" data-pq="cus">${ic('clock')}مخصص</button></span><select class="inp">${O.map(([v, n]) => `<option value="${v}" ${!cus && v === val ? 'selected' : ''}>${n}</option>`).join('')}<option value="cus" ${cus ? 'selected' : ''}>فترة مخصصة</option></select>${cus ? `<span class="per-r"><label>من<input class="inp num" type="date" value="${r.slice(0, 10)}" max="${t}"></label><label>إلى<input class="inp num" type="date" value="${r.slice(11)}" max="${t}"></label></span>` : ''}</span>`; }
function perBind(root, id, cb) { const w = root.querySelector('#' + id); if (!w) return; const sel = w.querySelector('select'), [F, T] = w.querySelectorAll('input[type=date]');
  const pick = v => { if (v === 'cus') { PERC.add(id); const t = dayKey(Date.now()); return cb(t.slice(0, 8) + '01~' + t); } PERC.delete(id); cb(v); };
  w.querySelectorAll('[data-pq]').forEach(b => b.onclick = () => pick(b.dataset.pq));
  sel.onchange = () => { const v = sel.value; if (v === 'cus') { PERC.add(id); const t = dayKey(Date.now()); return cb(t.slice(0, 8) + '01~' + t); } PERC.delete(id); cb(v); };
  if (F) { const set = () => { let a = F.value, b = T.value; if (!a || !b) return; if (a > b) [a, b] = [b, a]; cb(a + '~' + b); }; F.onchange = set; T.onchange = set; } }
/* غياب اليوم: قرار غياب من المكتب، أو بلاغ غياب من الفني ما لم يسجل حضور بنفس اليوم */
/* صاحب النظام: حساب المدير الأول اللي أنشأ النظام */
const isOwner = () => !!(ME && window.OWNER && ME.id === window.OWNER);
/* استثناء الحضور من خارج المكتب: يومي، لغاية تاريخ، أو دائم */
const attFree = u => { const f = u && u.attFree; return !!(f && (f.until === 'always' || f.until >= dayKey(Date.now()))); };
const leaveOf = (tid, day) => DB.alerts.find(x => x.tid === tid && x.type === 'leave' && x.day === day);
/* إجازة الموظف ضمن رصيده الشهري: البلاغات المستخدمة (ما حضر بيومها) مرتبة بالتاريخ، أول N منها إجازة والباقي غياب */
const leaveQ = u => Math.max(0, +((u || {}).leaveQ || 0));
/* موافقة المدير على الإجازة: p بالانتظار، y موافق، n مرفوض (الطلبات القديمة بدون حقل تعتبر موافق عليها) */
const lvAp = x => (x && x.appr) || 'y';
/* الفني المساعد: يطلع مع الفني الأساسي، والتذكرة تنحسب للاثنين. لازم يرفق موقعه قبل الحل والإغلاق */
const hlpLoc = t => !!(t && t.helper && (t.updates || []).some(u => u.kind === 'hlp' && u.by === t.helper && u.loc));
const hlpMiss = t => !!(t && t.helper && !hlpLoc(t));
const hlpBusy = tid => DB.tickets.find(t => t.helper === tid && (t.status === 'open' || t.status === 'prog'));
const admins = () => DB.users.filter(u => u.role === 'admin' && !u.off);
/* تبديل الشفت: الموظف يداوم بوقت زميله، والزميل ياخذ وقته، بعد موافقة المدير */
const SH0 = { start: '09:00', end: '17:00' };
const shMin = sh => { const [a, b] = sh.start.split(':').map(Number), [c, d] = sh.end.split(':').map(Number); return (c * 60 + d) - (a * 60 + b); };
const swapsOn = (tid, day) => DB.alerts.filter(x => x.type === 'swap' && x.day === day && (x.tid === tid || x.with === tid));
const swapOf = (tid, day) => swapsOn(tid, day).find(x => lvAp(x) === 'y');
function shiftOn(u, day) { const base = (u && u.shift) || SH0, s = u && day && swapOf(u.id, day); if (!s) return base; const o = U(s.tid === u.id ? s.with : s.tid); return (o && o.shift) || SH0; }
function leavesUsed(tid, mk) { return DB.alerts.filter(x => x.tid === tid && x.type === 'leave' && x.day.slice(0, 7) === mk && lvAp(x) === 'y' && !(DB.att.find(a => a.tid === tid && a.day === x.day) || {}).in).sort((a, b) => a.day.localeCompare(b.day)); }
function vacOf(tid, day) { const u = U(tid); if (!u || !u.id) return null; const lv = leaveOf(tid, day); if (!lv || lvAp(lv) !== 'y') return null; const a = DB.att.find(x => x.tid === tid && x.day === day); if (a && a.in) return null; const L = leavesUsed(tid, day.slice(0, 7)), i = L.findIndex(x => x.id === lv.id); return i > -1 && i < leaveQ(u) ? lv : null; }
function absOf(tid, day) { const ab = DB.alerts.find(x => x.tid === tid && x.status === 'absent' && dayKey(x.at) === day); if (ab) return ab; const lv = leaveOf(tid, day); if (!lv) return null; const a = DB.att.find(x => x.tid === tid && x.day === day); if (a && a.in) return null; return vacOf(tid, day) ? null : lv; }
function techStats(tid, mk = monthKey(Date.now())) {
  const T = DB.tickets.filter(t => t.techId === tid), inM = t => inPer(t.at, mk);
  const closed = T.filter(t => t.status === 'closed' && !t.noCount && inPer(t.closedAt, mk)).length + DB.tickets.filter(t => t.helper === tid && t.techId !== tid && t.status === 'closed' && !t.noCount && inPer(t.closedAt, mk)).length;
  const visits = T.reduce((a, t) => a + t.updates.filter(u => u.kind === 'arr' && inPer(u.at, mk) && u.by === tid).length, 0);
  const ded = DB.ded.filter(d => d.tid === tid && inPer(d.at, mk)).reduce((a, d) => a + d.n, 0);
  const A = DB.att.filter(a => a.tid === tid && perDayIn(a.day, mk)), u = U(tid), shiftMin = shMin(u.shift || SH0);
  let work = 0, extra = 0, short = 0, days = 0, late = 0; A.forEach(a => { if (!a.in) return; days++; const m = attDur(a) / 6e4, sh = shiftOn(u, a.day), shiftMin = shMin(sh); work += m; extra += Math.max(0, m - shiftMin); short += dayShort(a, shiftMin); const [h, mi] = sh.start.split(':').map(Number), s = new Date(a.in.at); if (s.getHours() * 60 + s.getMinutes() > h * 60 + mi + 10) late++; });
  const today = dayKey(Date.now()), absent = DB.alerts.filter(x => x.tid === tid && x.status === 'absent' && inPer(x.at, mk)).length + DB.alerts.filter(x => x.tid === tid && x.type === 'leave' && x.day <= today && perDayIn(x.day, mk) && !DB.alerts.some(y => y.tid === tid && y.status === 'absent' && dayKey(y.at) === x.day) && absOf(tid, x.day)).length,
    vac = DB.alerts.filter(x => x.tid === tid && x.type === 'leave' && x.day <= today && perDayIn(x.day, mk) && vacOf(tid, x.day)).length;
  return { closed, visits, ded, net: Math.max(0, closed - ded), open: T.filter(t => t.status !== 'closed').length, workMin: work, extraMin: extra, shortMin: short, days, late, absent, vac, shiftMin, newM: T.filter(inM).length };
}
/* تاريخ التذكرة: وقت العمل الفعلي (بدون الفترات اللي چانت بيها مغلقة) وعدد مرات إعادة فتحها */
const CLOSE_RE = /^(تم التأكد من حل المشكلة مع المشترك وإغلاق التذكرة|أغلقت التذكرة من المكتب مباشرة)/;
function tHist(t) { let open = true, start = t.at, dur = 0, reop = 0; const closes = [];
  (t.updates || []).filter(u => u.kind === 'sys').sort((a, b) => a.at - b.at).forEach(u => { const x = noH(u.text);
    if (open && CLOSE_RE.test(x)) { dur += u.at - start; open = false; closes.push(u); } else if (!open && x.startsWith('أعيدت التذكرة')) { open = true; start = u.at; reop++; } });
  if (open) dur += (t.status === 'closed' && t.closedAt ? t.closedAt : Date.now()) - start; else if (t.status !== 'closed') dur += Date.now() - start;
  return { dur: Math.max(0, dur), reop, closes }; }
const tDur = t => tHist(t).dur;
const timesTxt = n => n === 2 ? 'فتحت مرتين' : n <= 10 ? `فتحت ${n} مرات` : `فتحت ${n} مرة`;
const reopBdg = t => { const r = tHist(t).reop; return r ? `<span class="reop" title="أعيد فتحها بعد الإغلاق">${timesTxt(r + 1)}</span>` : ''; };
function repeats(sub, exceptId) { const d = DB.settings.repeatDays * 864e5, k = norm(sub.phone) || norm(sub.user) || norm(sub.serial);
  if (!k) return []; return DB.tickets.filter(t => t.id !== exceptId && Date.now() - t.at < d && [norm(t.sub.phone), norm(t.sub.user), norm(t.sub.serial)].some(x => x && (x === norm(sub.phone) || x === norm(sub.user) || x === norm(sub.serial)))).sort((a, b) => b.at - a.at); }
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, '');
const attToday = tid => DB.att.find(a => a.tid === tid && a.day === dayKey(Date.now()));

/* ===== الأيقونات ===== */
const ICONS = { mega: 'M3 10v4a1 1 0 001 1h2l6 4V5L6 9H4a1 1 0 00-1 1zM16 8.5a4.5 4.5 0 010 7M19 6a8 8 0 010 12', share: 'M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7', addsq: 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM12 8v8M8 12h8', dots: 'M12 5h.01M12 12h.01M12 19h.01', chev: 'M15 6l-6 6 6 6', dash: 'M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z', tk: 'M4 7a2 2 0 012-2h12a2 2 0 012 2v3a2 2 0 000 4v3a2 2 0 01-2 2H6a2 2 0 01-2-2v-3a2 2 0 000-4zM10 5v14', users: 'M16 20v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 11a4 4 0 100-8 4 4 0 000 8M22 20v-1a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8', clock: 'M12 7v5l3 2M12 21a9 9 0 110-18 9 9 0 010 18', rep: 'M4 19V9M10 19V5M16 19v-7M22 19H2', gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', srch: 'M11 18a7 7 0 110-14 7 7 0 010 14zM21 21l-5-5', bell: 'M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 004 0', moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z', sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', out: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9', menu: 'M3 6h18M3 12h18M3 18h18',
  pin: 'M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7', ck: 'M5 12.5l4.5 4.5L19 7.5', alert: 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z', phone: 'M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2', router: 'M3 14h18v6H3zM7 17h.01M11 17h.01M8 10a6 6 0 018 0M5.5 7.5a10 10 0 0113 0', fiber: 'M12 21V10M8 5l4 5 4-5M6 3l6 7 6-7M9 21h6', globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18',
  call: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2', back: 'M9 6l6 6-6 6', minus: 'M5 12h14', home: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z', user: 'M20 21v-1a5 5 0 00-5-5H9a5 5 0 00-5 5v1M12 11a4 4 0 100-8 4 4 0 000 8', fp: 'M12 11v3M8 9a4 4 0 018 0v4a8 8 0 01-1 4M6 13V9a6 6 0 0110.5-4M4 16c.5-1 1-2 1-3M12 18v3M9 21c1-2 1.5-4 1.5-7', dl: 'M12 4v11M7 10l5 5 5-5M5 20h14', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6', swap: 'M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7', side: 'M4 4h16v16H4zM9 4v16M15 9l-2 3 2 3', box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 21V5M8 7h7M8 11h5' };
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24"><path d="${ICONS[n] || ''}"/></svg>`;

/* ===== الجلسة والسمة ===== */
let ME = null;
const theme = localStorage.getItem('sat_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
document.documentElement.dataset.theme = theme;
function toggleTheme() { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; localStorage.setItem('sat_theme', t); }
function logo(cls = '', full = false) { const f = full ? 'full' : 'mark'; return `<img class="logo-l ${cls}" src="${f}.png" alt="صدى الوتد"><img class="logo-d ${cls}" src="${f}-d.png" alt="صدى الوتد">`; }
/* مدة الدوام الفعلية: من الحضور حتى الانصراف (أو الآن) مطروحا منها فترات الانقطاع */
function attDur(a) { if (!a || !a.in) return 0; const end = a.out ? a.out.at : (a.day === dayKey(Date.now()) ? Date.now() : a.in.at); return Math.max(0, end - a.in.at - (a.gaps || []).reduce((s, g) => s + (g.to - g.from), 0)); }
/* التأجيل: ساعة واحدة ثم يعاد فتح التذكرة تلقائيا */
const POSTH = 36e5, postUntil = t => t.postponed ? (t.postponed.until || t.postponed.at + POSTH) : 0;
const isPost = t => !!(t.postponed && t.status !== 'closed' && postUntil(t) > Date.now());
function sweepPost() { if (!ME) return; let ch = false;
  DB.tickets.forEach(t => { if (!t.postponed || isPost(t)) return; if (ME.role === 'tech' && t.techId !== ME.id) return; const id = 'rp_' + t.postponed.at;
    if (!t.updates.some(u => u.id === id)) t.updates.push({ id, at: postUntil(t), by: t.techId || ME.id, kind: 'sys', text: 'انتهت مدة التأجيل وأعيد فتح التذكرة تلقائيا' }); delete t.postponed; ch = true; if (ME.role === 'tech') toast(`انتهت مدة التأجيل وأعيد فتح التذكرة #${t.no}`, 'warn'); });
  if (ch) save(); }
setInterval(() => { sweepPost(); }, 30000);
/* إشعار المكتب عند تأجيل تذكرة جديدة */
let POSTSEEN = null;
function notifyPost() { if (!ME || ME.role === 'tech') return; const cur = DB.tickets.filter(isPost).map(t => t.id + ':' + t.postponed.at);
  if (POSTSEEN === null) { POSTSEEN = new Set(cur); return; }
  cur.forEach(k => { if (POSTSEEN.has(k)) return; POSTSEEN.add(k); const t = DB.tickets.find(x => x.id === k.split(':')[0]); if (t) toast(`أجل ${U(t.techId).name} التذكرة #${t.no}: ${t.postponed.reason}`, 'warn'); }); }
/* تحديث الشاشة بدون إعادة بنائها: يغير فقط ما تغير، حتى لا ترمش الصور والأزرار */
function morph(a, b) { const ac = [...a.childNodes], bc = [...b.childNodes];
  for (let i = 0; i < bc.length; i++) { const x = ac[i], y = bc[i];
    if (!x) { a.appendChild(y.cloneNode(true)); continue; }
    if (x.isEqualNode(y)) continue;
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || x.nodeType !== 1) { a.replaceChild(y.cloneNode(true), x); continue; }
    [...x.attributes].forEach(t => { if (!y.hasAttribute(t.name)) x.removeAttribute(t.name); });
    [...y.attributes].forEach(t => { if (x.getAttribute(t.name) !== t.value) x.setAttribute(t.name, t.value); });
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)) continue;
    morph(x, y); }
  for (let i = ac.length - 1; i >= bc.length; i--) if (ac[i].parentNode === a) a.removeChild(ac[i]); }
function setRoot(html, full) { const r = document.getElementById('root'); if (!full && r._h === html) return; r._h = html;
  if (full || !r.firstElementChild || !r.querySelector('#tapp')) { r.innerHTML = html; return; }
  const t = document.createElement('div'); t.innerHTML = html; morph(r, t); }
/* على الموبايل: لازم يتنصب التطبيق، وما يشتغل داخل المتصفح */
const UA = navigator.userAgent, IS_IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), IS_AND = /Android/i.test(UA);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
const needInstall = () => (IS_IOS || IS_AND) && !isStandalone();
let BIP = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); BIP = e; if (needInstall()) renderInstall(); });
addEventListener('appinstalled', () => { BIP = null; if (needInstall()) renderInstall(true); });
function renderInstall(done) { const inApp = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|TikTok|Telegram|MicroMessenger/i.test(UA), iosOther = IS_IOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(UA);
  const step = (i, t) => `<li><span class="ins-i">${ic(i)}</span><span>${t}</span></li>`;
  const body = done ? `<p class="ins-ok">${ic('ck')}تم التثبيت، افتح صدى الوتد من الشاشة الرئيسية</p>`
    : inApp ? `<ol class="ins-s">${step('globe', IS_IOS ? 'افتح الرابط في متصفح Safari' : 'افتح الرابط في متصفح Chrome')}${step('addsq', 'ثبت التطبيق من هناك')}</ol><button class="btn sec blk" id="insCp">${ic('swap')}نسخ الرابط</button>`
    : IS_IOS ? `<ol class="ins-s">${step('share', `اضغط زر المشاركة ${iosOther ? 'في شريط العنوان' : 'أسفل الشاشة'}`)}${step('addsq', 'اختر «إضافة إلى الشاشة الرئيسية»')}${step('home', 'افتح صدى الوتد من الشاشة الرئيسية')}</ol>`
    : BIP ? `<button class="btn grad blk lg" id="insBtn">${ic('dl')}تثبيت التطبيق</button>`
    : `<ol class="ins-s">${step('dots', 'افتح قائمة المتصفح ⋮')}${step('addsq', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»')}${step('home', 'افتح صدى الوتد من الشاشة الرئيسية')}</ol>`;
  $('#root').innerHTML = `<div class="ins"><div class="ins-c"><img src="mark.png" alt="" class="ins-l"><b class="ins-n">صدى الوتد</b><h2>ثبت التطبيق على جهازك</h2>${body}</div></div>`;
  const b = $('#insBtn'); if (b) b.onclick = async () => { if (!BIP) return; BIP.prompt(); const r = await BIP.userChoice; if (r && r.outcome === 'accepted') renderInstall(true); };
  const c = $('#insCp'); if (c) c.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(location.href).then(() => toast('نسخ الرابط', 'ok')); }; }
function boot() {
  if (needInstall()) return renderInstall();
  if (!STORE.init()) return msgScreen('النظام غير مهيأ', 'لم تضبط إعدادات قاعدة البيانات بعد.');
  msgScreen('', '', true);
  AUTH.onAuthStateChanged(authed); }
async function authed(fu) { if (STORE.busy) return;
    if (!fu) { STORE.reset(); ME = null; stopWatch(); return (await STORE.setupDone()) ? renderLogin() : renderSetup(); }
    try { const d = await FS.doc('users/' + fu.uid).get(); if (!d.exists || d.data().off) { await AUTH.signOut(); return renderLogin(d.exists ? 'هذا الحساب موقوف، راجع المدير' : 'الحساب غير مسجل في النظام'); }
      ME = Object.assign(d.data(), { id: fu.uid }); STORE.start(ME); if (ME.role === 'tech') setTimeout(() => window.tPing && tPing(), 500); ME.role === 'tech' ? renderTech() : renderDesk(); setTimeout(() => window.pushEnable && pushEnable(false), 2500); }
    catch (e) { console.warn(e); msgScreen('تعذر الاتصال', 'تحقق من الإنترنت ثم أعد المحاولة.'); } }
function msgScreen(t, p, load) { $('#root').innerHTML = `<div class="msgs">${load ? '<div class="spin"></div>' : `<img src="mark.png" alt=""><h2>${t}</h2><p>${p}</p><button class="btn grad" onclick="location.reload()">إعادة المحاولة</button>`}</div>`; }
/* عند وصول أي تغيير من قاعدة البيانات */
function setThemeColor() { const m = document.querySelector('meta[name=theme-color]'); if (!m) return; const dark = document.documentElement.dataset.theme === 'dark';
  m.content = dark ? '#0A111D' : '#F5F6F8'; }
new MutationObserver(setThemeColor).observe(document.getElementById('root') || document.body, { childList: true });
function onData() { if (!ME) return; sweepPost(); notifyPost(); if (ME.role === 'tech' && window.lrAnswer && lrPending().length) setTimeout(lrAnswer, 200); if (typeof PUSHURL !== 'undefined' && (PUSHURL.tk || PUSHURL.lr)) setTimeout(pushOpen, 300); const n = DB.users.find(u => u.id === ME.id); if (n) { if (n.off) return AUTH.signOut(); ME = n; }
  if (document.querySelector('.mdl,.drw-wrap,.lb,.dlg') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) { window.__dirty = 1; return; }
  window.__dirty = 0; const y = window.scrollY; if (ME.role === 'tech') { TT ? techTicket(TT) : renderTech(); } else renderPageOrDesk(); window.scrollTo(0, y); }
setInterval(() => { if (window.__dirty) onData(); }, 3000);
function renderPageOrDesk() { renderDesk(); }

/* ===== تسجيل الدخول ===== */
function renderLogin(err) { clearOverlays(); const y = new Date().getFullYear(); $('#root').innerHTML = `<div id="login" class="lv-b"><img class="lg-wmk logo-l" src="mark.png" alt=""><img class="lg-wmk logo-d" src="mark-d.png" alt="">
  <button class="ib lg-theme" data-ltheme title="تبديل الوضع">${ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
  <div class="lg-box"><div class="lg-hd">${logo()}<div><b>صدى الوتد</b><small>تسجيل الدخول إلى النظام</small></div></div>
   <form class="lg-form" id="lgF" autocomplete="on"><div class="fld"><label>اسم المستخدم</label><div class="inp-ic">${ic('user')}<input class="inp" id="lgU" autocomplete="username" autocapitalize="off" dir="auto" placeholder="أدخل اسم المستخدم"></div></div>
   <div class="fld"><label>كلمة المرور</label><div class="inp-ic">${ic('lock')}<input class="inp" id="lgP" type="password" autocomplete="current-password" placeholder="••••••••"><button type="button" class="eye" data-eye title="إظهار كلمة المرور">${ic('eye')}</button></div></div>
   <label class="rem"><input type="checkbox" id="lgR" checked> تذكرني على هذا الجهاز</label>
   <button class="btn grad lg blk">تسجيل الدخول</button><div class="lg-err" id="lgE">${err || ''}</div></form></div>
  <div class="lg-ft">© ${y} صدى الوتد<span class="lg-by" dir="ltr">by <b>Ali Malik</b></span></div></div>`;
  $('#lgF').onsubmit = async e => { e.preventDefault(); const u = $('#lgU').value.trim().toLowerCase(), p = $('#lgP').value, btn = $('#lgF .btn'); if (!u || !p) return;
    btn.disabled = true; btn.textContent = 'جار التحقق…';
    try { await AUTH.setPersistence($('#lgR').checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION); await AUTH.signInWithEmailAndPassword(emailOf(u), p); }
    catch (x) { btn.disabled = false; btn.textContent = 'تسجيل الدخول'; $('#lgE').textContent = AUTH_ERR(x.code); $('#lgP').value = ''; $('.lg-box').classList.remove('shake'); void $('.lg-box').offsetWidth; $('.lg-box').classList.add('shake'); } };
  $('[data-eye]').onclick = () => { const i = $('#lgP'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $('[data-ltheme]').onclick = () => { toggleTheme(); renderLogin(); };
}
/* إزالة أي طبقة معلقة فوق الصفحة (القائمة الجانبية، النوافذ، التأكيدات) */
function clearOverlays() { document.querySelectorAll('.scrim,.mdl,.dlg,.lb,.drw-wrap').forEach(x => x.remove()); document.body.style.overflow = ''; }
function logout() { clearOverlays(); stopWatch(); STORE.ping('out'); setTimeout(() => AUTH.signOut(), 300); }
/* الإعداد الأول: إنشاء حساب المدير */
function renderSetup() { clearOverlays(); $('#root').innerHTML = `<div id="login" class="setup"><main class="lg-main"><button class="ib lg-theme" data-ltheme title="تبديل الوضع">${ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
  <div class="lg-box"><div class="lgo">${logo()}<b class="lgo-n">صدى الوتد</b></div><h1>إعداد النظام</h1><p>أنشئ حساب المدير العام. هذه الخطوة تظهر مرة واحدة فقط.</p>
  <form class="lg-form" id="stF"><div class="fld"><label>الاسم الكامل</label><div class="inp-ic">${ic('user')}<input class="inp" id="stN" placeholder="اسم المدير"></div></div>
  <div class="fld"><label>اسم المستخدم (بالأحرف الإنكليزية)</label><div class="inp-ic">${ic('user')}<input class="inp" id="stU" dir="ltr" autocapitalize="off" autocomplete="username" placeholder="admin"></div></div>
  <div class="fld"><label>كلمة المرور</label><div class="inp-ic">${ic('lock')}<input class="inp" id="stP" type="password" autocomplete="new-password" placeholder="6 أحرف على الأقل"></div></div>
  <div class="fld"><label>تأكيد كلمة المرور</label><div class="inp-ic">${ic('lock')}<input class="inp" id="stP2" type="password" autocomplete="new-password"></div></div>
  <button class="btn grad lg blk">إنشاء الحساب والدخول</button><div class="lg-err" id="lgE"></div></form></div></main></div>`;
  $('[data-ltheme]').onclick = () => { toggleTheme(); renderSetup(); };
  $('#stF').onsubmit = async e => { e.preventDefault(); const n = $('#stN').value.trim(), u = $('#stU').value.trim().toLowerCase(), p = $('#stP').value, er = t => $('#lgE').textContent = t;
    if (!n || !u || !p) return er('أكمل جميع الحقول'); if (!USER_RE.test(u)) return er('اسم المستخدم بالأحرف الإنكليزية والأرقام فقط'); if (p.length < 6) return er('كلمة المرور 6 أحرف على الأقل'); if (p !== $('#stP2').value) return er('كلمتا المرور غير متطابقتين');
    const b = $('#stF .btn'); b.disabled = true; b.textContent = 'جار الإنشاء…'; try { await STORE.setup(n, u, p); } catch (x) { console.warn(x); b.disabled = false; b.textContent = 'إنشاء الحساب والدخول'; er(x.code ? AUTH_ERR(x.code) : 'تعذر الإنشاء، تأكد من نشر قواعد الحماية'); } }; }
const USER_RE = /^[a-z0-9._-]{3,30}$/;
/* تغيير كلمة المرور للحساب الحالي */
function passSheet() { const m = modal('تغيير كلمة المرور', `<div class="fld"><label>كلمة المرور الحالية</label><input class="inp" id="cpO" type="password" autocomplete="current-password"></div><div class="fld"><label>كلمة المرور الجديدة</label><input class="inp" id="cpN" type="password" autocomplete="new-password" placeholder="6 أحرف على الأقل"></div>`, `<button class="btn grad" data-ok>حفظ</button><button class="btn sec" data-close>إلغاء</button>`);
  m.querySelector('[data-ok]').onclick = async () => { const o = $('#cpO').value, n = $('#cpN').value; if (n.length < 6) return toast('كلمة المرور 6 أحرف على الأقل', 'bad');
    try { await STORE.changePass(o, n); m.remove(); toast('تم تغيير كلمة المرور', 'ok'); } catch (x) { toast(AUTH_ERR(x.code), 'bad'); } }; }

