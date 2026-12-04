/* ===== سجل أعمال الموظفين =====
   كل اتصال يسجله موظف المكتب: المشترك وسبب الاتصال وتفاصيله ونتيجته (حل بالاتصال، فتح تذكرة، متابعة لاحقا). */
const CALL_REASONS = ['الإبلاغ عن عطل', 'بطء أو انقطاع', 'استفسار', 'تجديد اشتراك', 'متابعة تذكرة', 'شكوى', 'أخرى'];
const CALL_RES = { solved: ['حل بالاتصال', 'res'], ticket: ['فتح تذكرة', 'open'], follow: ['متابعة لاحقا', 'prog'] };
const staffUsers = () => DB.users.filter(u => u.role !== 'tech' && !u.off);

/* نافذة تكت عمل */
function callSheet(pre) { STORE.need('subs'); let PICK = null, dir = 'in', res = 'solved';
  const m = modal('تكت عمل جديد', `<div class="fld sp-w"><div class="inp-ic">${ic('srch')}<input class="inp" id="cQ" placeholder="ابحث عن مشترك مسجل بالاسم أو الهاتف أو اليوزر"></div><div class="sp-l"></div></div><div id="cPk"></div>
    <div class="grid2"><div class="fld"><label>اسم المشترك <i>*</i></label><input class="inp" id="cN"></div><div class="fld"><label>رقم الهاتف <i>*</i></label><input class="inp num" id="cP" inputmode="tel" placeholder="07xxxxxxxxx" style="text-align:right"></div></div>
    <div class="fld"><label>نوع الاتصال</label><div class="seg" id="cDir"><button data-dir="in" class="on">${ic('call')}وارد من المشترك</button><button data-dir="out">${ic('call')}صادر من المكتب</button></div></div>
    <div class="fld"><label>سبب الاتصال</label><div class="dlg-chips" id="cR">${CALL_REASONS.map((r, i) => `<button type="button" data-cr="${r}" class="${i ? '' : 'on'}">${r}</button>`).join('')}</div></div>
    <div class="fld"><label>تفاصيل الاتصال <i>*</i></label><textarea class="inp" id="cD" rows="4" placeholder="ماذا قال المشترك، وماذا تم معه"></textarea></div>
    <div class="fld"><label>النتيجة</label><div class="cres">${Object.entries(CALL_RES).map(([k, [n]], i) => `<button type="button" data-res="${k}" class="${i ? '' : 'on'}"><b>${n}</b><small>${k === 'solved' ? 'لا يوجد عطل أو حل هاتفيا' : k === 'ticket' ? 'يوجد عطل يحتاج فنيا' : 'يحتاج اتصالا آخر'}</small></button>`).join('')}</div></div>`,
    `<button class="btn grad" data-ok>${ic('ck')}حفظ</button><button class="btn sec" data-close>إلغاء</button>`);
  const fill = x => { if (!x) return; PICK = x; $('#cN').value = x.name || ''; $('#cP').value = x.phone || ''; $('#cPk').innerHTML = `<div class="pk-c">${ic('users')}<div><b>${esc(x.name)}</b><small>${subTks(x).length} تذكرة سابقة · ${DB.calls.filter(c => c.sub && c.sub.sid === x.id).length} اتصال سابق</small></div></div>`; };
  $('#cQ').addEventListener('input', e => subPick(e.target, fill)); $('#cP').addEventListener('change', () => { if (!PICK) fill(subOf({ phone: $('#cP').value })); }); if (pre) fill(pre);
  const ok = m.querySelector('[data-ok]'), lbl = () => ok.innerHTML = res === 'ticket' ? `${ic('tk')}حفظ وفتح تذكرة` : `${ic('ck')}حفظ`;
  m.addEventListener('click', e => { const d = e.target.closest('[data-dir]'), r = e.target.closest('[data-cr]'), s = e.target.closest('[data-res]');
    if (d) { dir = d.dataset.dir; m.querySelectorAll('[data-dir]').forEach(b => b.classList.toggle('on', b === d)); }
    if (r) m.querySelectorAll('[data-cr]').forEach(b => b.classList.toggle('on', b === r));
    if (s) { res = s.dataset.res; m.querySelectorAll('[data-res]').forEach(b => b.classList.toggle('on', b === s)); lbl(); } });
  ok.onclick = () => { const name = $('#cN').value.trim(), phone = $('#cP').value.trim(), details = $('#cD').value.trim(), reason = (m.querySelector('[data-cr].on') || {}).dataset?.cr || 'أخرى';
    if (!name || !phone) return toast('اكتب اسم المشترك ورقم هاتفه', 'bad'); if (!details) return toast('اكتب تفاصيل الاتصال', 'bad');
    const c = { id: uid() + uid(), at: Date.now(), by: ME.id, sub: { name, phone, sid: PICK && norm(PICK.phone) === norm(phone) ? PICK.id : null }, dir, reason, details, result: res };
    DB.calls.push(c); logA(`تسجيل اتصال: ${name} (${CALL_RES[res][0]})`); save(); m.remove();
    if (res === 'ticket') { const x = PICK && norm(PICK.phone) === norm(phone) ? PICK : { name, phone, area: '', user: '', serial: '' };
      return newTicket(x, { desc: `${reason}: ${details}`, onCreated: t => { c.tk = t.id; c.tno = t.no; t.call = c.id; save(); } }); }
    toast('سجل العمل', 'ok'); renderDesk(); }; }

/* كل أعمال الموظف: الاتصالات + فتح التذاكر + إغلاقها (التذكرة المفتوحة من اتصال تحسب عملا واحدا) */
function works() { const st = new Set(staffUsers().map(u => u.id)), W = DB.calls.map(c => ({ k: c.result, at: c.at, by: c.by, c }));
  DB.tickets.forEach(t => { if (t.by && st.has(t.by) && !t.call) W.push({ k: 'open', at: t.at, by: t.by, t });
    const cl = tHist(t).closes.filter(u => st.has(u.by)); if (cl.length) cl.forEach(u => W.push({ k: 'close', at: u.at, by: u.by, t, u })); else if (t.status === 'closed' && t.closedBy && st.has(t.closedBy) && t.closedAt) W.push({ k: 'close', at: t.closedAt, by: t.closedBy, t }); });
  return W; }
const WK = { solved: ['حل بالاتصال', 'res'], ticket: ['فتح تذكرة من اتصال', 'open'], follow: ['متابعة لاحقا', 'prog'], open: ['فتح تذكرة', 'open'], close: ['أغلق تذكرة', 'res'] };
const wkIsOpen = w => w.k === 'open' || w.k === 'ticket';
function wkStats(W, uid, P) { const X = W.filter(w => w.by === uid && inPer(w.at, P)); return { all: X.length, solved: X.filter(w => w.k === 'solved').length, open: X.filter(wkIsOpen).length, close: X.filter(w => w.k === 'close').length, follow: X.filter(w => w.k === 'follow').length }; }
const closeNote = t => { const x = t.updates.filter(u => u.kind === 'sys' && u.by === t.closedBy && Math.abs(u.at - t.closedAt) < 6e4).pop(); return x ? noH(x.text) : ''; };
let WKF = 'all', WKU = '', WKP = '', WKV = 'all', WKS = 'open';
/* الشكاوى والمتابعات اللاحقة: قوائم معزولة عن باقي الأعمال */
const isCmp = c => c && c.reason === 'شكوى';
const cmpOpen = c => isCmp(c) && !c.cdone;
const folOpen = c => c && c.result === 'follow' && !c.done;
const workBadge = () => DB.calls.filter(c => cmpOpen(c) || folOpen(c)).length;
function pWork(el) { if (WKP) needPer(WKP); else needPer(dayKey(Date.now()) + '~' + dayKey(Date.now())); const today = dayKey(Date.now()), P = WKP || today + '~' + today, all = can('work'), W = works().filter(w => all || w.by === ME.id); if (!all) WKU = '';
  const S = staffUsers().filter(u => all || u.id === ME.id).map(u => ({ u, m: wkStats(W, u.id, P), pend: DB.calls.filter(c => c.by === u.id && c.result === 'follow' && !c.done).length })).sort((a, b) => b.m.all - a.m.all);
  const Wt = W.filter(w => inPer(w.at, P)), pend = DB.calls.filter(c => c.result === 'follow' && !c.done && (all || c.by === ME.id)).length;
  const match = w => WKF === 'all' || (WKF === 'open' ? wkIsOpen(w) : w.k === WKF), iso = w => w.c && (isCmp(w.c) || w.k === 'follow');
  const C = W.filter(w => w.c && isCmp(w.c) && (!WKU || w.by === WKU)), F = W.filter(w => w.k === 'follow' && !isCmp(w.c) && (!WKU || w.by === WKU));
  const nC = C.filter(w => !w.c.cdone).length, nF = F.filter(w => !w.c.done).length;
  const L = (WKV === 'cmp' ? C.filter(w => WKS === 'open' ? !w.c.cdone : w.c.cdone && inPer(w.c.cdone, P)) : WKV === 'fol' ? F.filter(w => WKS === 'open' ? !w.c.done : w.c.done && inPer(w.c.done, P))
    : W.filter(w => !iso(w) && match(w) && (!WKU || w.by === WKU) && inPer(w.at, P))).sort((a, b) => b.at - a.at);
  const item = w => { if (w.c) { const c = w.c; return `<div class="wk-i ${c.result}"><div class="wk-t"><span class="wk-ic ${c.dir}">${ic('call')}</span><div class="wk-m"><b>${esc(c.sub.name)}</b><small class="num">${esc(c.sub.phone)}</small></div><span class="bdg plain">${esc(c.reason)}</span><span class="bdg ${CALL_RES[c.result][1]}">${CALL_RES[c.result][0]}${c.result === 'follow' && c.done ? ' · تمت' : ''}</span><span class="sp"></span><span class="wk-by"><b>${esc(U(c.by).name)}</b></span><small class="hint">${dfmt(c.at)}</small></div>
     <p>${esc(c.details)}</p>${c.tk || (c.result === 'follow' && !c.done) || c.note2 ? `<div class="wk-a">${c.tk ? `<button class="av-tk num" data-tk="${c.tk}">التذكرة #${c.tno}</button>` : ''}${c.note2 ? `<small class="hint">المتابعة: ${esc(c.note2)}</small>` : ''}${c.result === 'follow' && !c.done ? `<button class="btn soft sm" data-cdone="${c.id}">${ic('ck')}تمت المتابعة</button>` : ''}</div>` : ''}${isCmp(c) ? `<div class="wk-a">${c.cdone ? `<small class="hint">عولجت ${dfmt(c.cdone)} · ${esc(U(c.cdoneBy).name || '')}${c.cnote ? ': ' + esc(c.cnote) : ''}</small>` : `<button class="btn soft sm" data-cmpdone="${c.id}">${ic('ck')}تمت معالجة الشكوى</button>`}</div>` : ''}</div>`; }
    const t = w.t, op = w.k === 'open', n = op ? t.desc : w.u ? noH(w.u.text) : closeNote(t);
    return `<div class="wk-i ${op ? 'ticket' : 'solved'}"><div class="wk-t"><span class="wk-ic tk">${ic(op ? 'tk' : 'ck')}</span><div class="wk-m"><b>${esc(t.sub.name)}</b><small class="num">${esc(t.sub.phone || '')}</small></div><span class="bdg plain">${esc(t.type || '')}</span><span class="bdg ${WK[w.k][1]}">${WK[w.k][0]}</span><span class="sp"></span><span class="wk-by"><b>${esc(U(w.by).name)}</b></span><small class="hint">${dfmt(w.at)}</small></div>
     ${n ? `<p>${esc(n)}</p>` : ''}<div class="wk-a"><button class="av-tk num" data-tk="${t.id}">التذكرة #${t.no}</button></div></div>`; };
  el.innerHTML = `<div class="ph"><div><h2>سجل أعمال الموظفين</h2></div><span class="sp"></span>${perPick('wkP', P)}<button class="btn grad" data-act="call">${ic('call')}تكت عمل</button></div>
  <div class="kpis" style="margin-bottom:18px"><div class="card kpi tk-k"><small>الأعمال</small><b class="num">${Wt.length}</b></div><div class="card kpi tk-k"><small>حل بالاتصال</small><b class="num" style="color:var(--ok)">${Wt.filter(w => w.k === 'solved').length}</b></div><div class="card kpi tk-k"><small>تذاكر فتحت</small><b class="num" style="color:var(--brand)">${Wt.filter(wkIsOpen).length}</b></div><div class="card kpi tk-k"><small>تذاكر أغلقت</small><b class="num" style="color:var(--ok)">${Wt.filter(w => w.k === 'close').length}</b></div></div>
  <div class="card"><div class="card-h"><h3>إنجاز الموظفين</h3><small>${perName(P)}</small></div><div class="tw"><table class="tbl"><thead><tr><th>الموظف</th><th>الأعمال</th><th>حل بالاتصال</th><th>فتح تذاكر</th><th>أغلق تذاكر</th><th>متابعات معلقة</th></tr></thead>
   <tbody>${S.map(r => `<tr><td><span class="tech"><span class="av">${esc(initials(r.u.name))}</span><span class="sub"><b>${esc(r.u.name)}</b><small>${r.u.role === 'admin' ? 'مدير' : 'موظف مكتب'}</small></span></span></td><td class="num"><b style="color:var(--brand)">${r.m.all}</b></td><td class="num">${r.m.solved}</td><td class="num">${r.m.open}</td><td class="num">${r.m.close}</td><td class="num" style="color:${r.pend ? 'var(--warn)' : 'inherit'}">${r.pend}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:18px"><div class="wk-tabs">${[['all', 'الأعمال', 0], ['cmp', 'الشكاوى', nC], ['fol', 'المتابعات اللاحقة', nF]].map(([k, n, c]) => `<button class="${WKV === k ? 'on' : ''}" data-wkv="${k}">${n}${c ? ` <b class="num">${c}</b>` : ''}</button>`).join('')}</div>
   <div class="card-h wk-h"><div class="chips">${(WKV === 'all' ? [['all', 'الكل'], ['solved', 'حل بالاتصال'], ['open', 'فتح تذكرة'], ['close', 'إغلاق تذكرة']] : WKV === 'cmp' ? [['open', 'مفتوحة'], ['done', 'تمت المعالجة']] : [['open', 'معلقة'], ['done', 'تمت']]).map(([k, n]) => `<button class="chip ${(WKV === 'all' ? WKF : WKS) === k ? 'on' : ''}" ${WKV === 'all' ? 'data-wkf' : 'data-wks'}="${k}">${n}</button>`).join('')}</div><span class="sp"></span>
    ${all ? `<select class="inp" id="wkU" style="width:auto;height:38px"><option value="">كل الموظفين</option>${staffUsers().map(u => `<option value="${u.id}" ${WKU === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>` : ''}</div>
   ${L.length ? `<div class="wk-l">${L.map(item).join('')}</div>` : `<div class="drw-empty">${ic(WKV === 'cmp' ? 'alert' : 'call')}<b>${WKV === 'cmp' ? (WKS === 'open' ? 'لا توجد شكاوى مفتوحة' : 'لا توجد شكاوى معالجة في هذه الفترة') : WKV === 'fol' ? (WKS === 'open' ? 'لا توجد متابعات معلقة' : 'لا توجد متابعات منتهية في هذه الفترة') : 'لم يسجل أي عمل في هذه الفترة'}</b></div>`}</div>`;
  const wu = $('#wkU'); if (wu) wu.onchange = e => { WKU = e.target.value; pWork(el); }; perBind(el, 'wkP', v => { WKP = v; pWork(el); }); }
async function cmpDone(id) { const c = DB.calls.find(x => x.id === id); if (!c) return; const n = await ask({ title: 'تمت معالجة الشكوى', text: `${esc(c.sub.name)}`, tone: 'ok', icon: 'ck', ok: 'حفظ', input: { label: 'ماذا حدث', placeholder: 'كيف عولجت الشكوى', chips: ['تم التواصل مع المشترك', 'تم حل المشكلة', 'أحيلت للمدير'] } }); if (n === false) return;
  c.cdone = Date.now(); c.cdoneBy = ME.id; c.cnote = n; logA(`معالجة شكوى ${c.sub.name}`); save(); renderDesk(); }
async function callDone(id) { const c = DB.calls.find(x => x.id === id); if (!c) return; const n = await ask({ title: 'تمت المتابعة', text: `${esc(c.sub.name)} · ${esc(c.reason)}`, tone: 'ok', icon: 'ck', ok: 'حفظ', input: { label: 'نتيجة المتابعة', placeholder: 'ماذا تم في الاتصال الثاني', chips: ['تم حل المشكلة', 'فتحت تذكرة', 'المشترك لا يرد'] } }); if (n === false) return;
  c.done = Date.now(); c.doneBy = ME.id; c.note2 = n; logA(`إنهاء متابعة ${c.sub.name}`); save(); renderDesk(); }
const callsOf = sid => DB.calls.filter(c => c.sub && c.sub.sid === sid).sort((a, b) => b.at - a.at);

/* تقرير أعمال الموظفين */
function workRep(mk) { const W = works().filter(w => inPer(w.at, mk));
  return { title: 'سجل أعمال الموظفين', period: perName(mk), sum: [['مجموع الأعمال', W.length], ['حل بالاتصال', W.filter(w => w.k === 'solved').length], ['تذاكر فتحت', W.filter(wkIsOpen).length], ['تذاكر أغلقت', W.filter(w => w.k === 'close').length], ['متابعات', W.filter(w => w.k === 'follow').length]],
    cols: ['الموظف', 'مجموع الأعمال', 'حل بالاتصال', 'فتح تذاكر', 'أغلق تذاكر', 'متابعات'],
    rows: staffUsers().map(u => { const s = wkStats(W, u.id, mk); return [u.name, s.all, s.solved, s.open, s.close, s.follow]; }) }; }
