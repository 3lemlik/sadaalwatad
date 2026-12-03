/* ===== سجل أعمال الموظفين =====
   كل اتصال يسجله موظف المكتب: المشترك وسبب الاتصال وتفاصيله ونتيجته (حل بالاتصال، فتح تذكرة، متابعة لاحقا). */
const CALL_REASONS = ['الإبلاغ عن عطل', 'بطء أو انقطاع', 'استفسار', 'تجديد اشتراك', 'متابعة تذكرة', 'شكوى', 'أخرى'];
const CALL_RES = { solved: ['حل بالاتصال', 'res'], ticket: ['فتح تذكرة', 'open'], follow: ['متابعة لاحقا', 'prog'] };
const staffUsers = () => DB.users.filter(u => u.role !== 'tech' && !u.off);

/* نافذة تسجيل عمل */
function callSheet(pre) { let PICK = null, dir = 'in', res = 'solved';
  const m = modal('تسجيل عمل جديد', `<div class="fld sp-w"><div class="inp-ic">${ic('srch')}<input class="inp" id="cQ" placeholder="ابحث عن مشترك مسجل بالاسم أو الهاتف أو اليوزر"></div><div class="sp-l"></div></div><div id="cPk"></div>
    <div class="grid2"><div class="fld"><label>اسم المشترك <i>*</i></label><input class="inp" id="cN"></div><div class="fld"><label>رقم الهاتف <i>*</i></label><input class="inp num" id="cP" inputmode="tel" placeholder="07xxxxxxxxx" style="text-align:right"></div></div>
    <div class="fld"><label>نوع الاتصال</label><div class="seg" id="cDir"><button data-dir="in" class="on">${ic('call')}وارد من المشترك</button><button data-dir="out">${ic('call')}صادر من المكتب</button></div></div>
    <div class="fld"><label>سبب الاتصال</label><div class="dlg-chips" id="cR">${CALL_REASONS.map((r, i) => `<button type="button" data-cr="${r}" class="${i ? '' : 'on'}">${r}</button>`).join('')}</div></div>
    <div class="fld"><label>تفاصيل الاتصال <i>*</i></label><textarea class="inp" id="cD" rows="4" placeholder="ماذا قال المشترك، وماذا تم معه"></textarea></div>
    <div class="fld"><label>النتيجة</label><div class="cres">${Object.entries(CALL_RES).map(([k, [n]], i) => `<button type="button" data-res="${k}" class="${i ? '' : 'on'}"><b>${n}</b><small>${k === 'solved' ? 'لا يوجد عطل أو حل هاتفيا' : k === 'ticket' ? 'يوجد عطل يحتاج فنيا' : 'يحتاج اتصالا آخر'}</small></button>`).join('')}</div></div>`,
    `<button class="btn grad" data-ok>${ic('ck')}حفظ</button><button class="btn sec" data-close>إلغاء</button>`);
  const fill = x => { if (!x) return; PICK = x; $('#cN').value = x.name || ''; $('#cP').value = x.phone || ''; $('#cPk').innerHTML = `<div class="pk-c">${ic('users')}<div><b>${esc(x.name)}</b><small>${(x.tks || []).length} تذكرة سابقة · ${DB.calls.filter(c => c.sub && c.sub.sid === x.id).length} اتصال سابق</small></div></div>`; };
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

/* صفحة سجل أعمال الموظفين */
let WKF = 'all', WKU = '', WKD = '';
function pWork(el) { const today = dayKey(Date.now()), mk = monthKey(Date.now()), D = WKD || today;
  const S = staffUsers().map(u => { const C = DB.calls.filter(c => c.by === u.id), Ct = C.filter(c => dayKey(c.at) === today), Cm = C.filter(c => monthKey(c.at) === mk);
    return { u, today: Ct.length, month: Cm.length, solved: Cm.filter(c => c.result === 'solved').length, tk: Cm.filter(c => c.result === 'ticket').length, follow: C.filter(c => c.result === 'follow' && !c.done).length, closed: DB.tickets.filter(t => t.closedBy === u.id && t.closedAt && monthKey(t.closedAt) === mk).length, opened: DB.tickets.filter(t => t.by === u.id && monthKey(t.at) === mk).length }; }).sort((a, b) => b.month - a.month);
  const L = DB.calls.filter(c => (WKF === 'all' || (WKF === 'follow' ? c.result === 'follow' && !c.done : c.result === WKF)) && (!WKU || c.by === WKU) && (WKF === 'follow' || dayKey(c.at) === D)).sort((a, b) => b.at - a.at);
  const T = DB.calls.filter(c => dayKey(c.at) === today), pend = DB.calls.filter(c => c.result === 'follow' && !c.done).length;
  el.innerHTML = `<div class="ph"><div><h2>سجل أعمال الموظفين</h2><p>كل اتصال يسجله موظف المكتب ونتيجته، ليعرف المدير سير العمل وإنجاز كل موظف.</p></div><span class="sp"></span><button class="btn grad" data-act="call">${ic('call')}تسجيل عمل</button></div>
  <div class="kpis" style="margin-bottom:18px"><div class="card kpi tk-k"><small>أعمال اليوم</small><b class="num">${T.length}</b><span class="hint">اتصالات سجلت اليوم</span></div><div class="card kpi tk-k"><small>حل بالاتصال</small><b class="num" style="color:var(--ok)">${T.filter(c => c.result === 'solved').length}</b><span class="hint">دون الحاجة لفني</span></div><div class="card kpi tk-k"><small>تذاكر من الاتصالات</small><b class="num" style="color:var(--brand)">${T.filter(c => c.result === 'ticket').length}</b><span class="hint">فتحت اليوم</span></div><div class="card kpi tk-k"><small>متابعات معلقة</small><b class="num" style="color:var(--warn)">${pend}</b><span class="hint">تنتظر اتصالا آخر</span></div></div>
  <div class="card"><div class="card-h"><h3>إنجاز الموظفين</h3><small>هذا الشهر</small></div><div class="tw"><table class="tbl"><thead><tr><th>الموظف</th><th>اليوم</th><th>الشهر</th><th>حل بالاتصال</th><th>تذاكر من اتصالات</th><th>تذاكر فتحها</th><th>تذاكر أغلقها</th><th>متابعات معلقة</th></tr></thead>
   <tbody>${S.map(r => `<tr><td><span class="tech"><span class="av">${esc(initials(r.u.name))}</span><span class="sub"><b>${esc(r.u.name)}</b><small>${r.u.role === 'admin' ? 'مدير' : 'موظف مكتب'}</small></span></span></td><td class="num"><b>${r.today}</b></td><td class="num"><b style="color:var(--brand)">${r.month}</b></td><td class="num">${r.solved}</td><td class="num">${r.tk}</td><td class="num">${r.opened}</td><td class="num">${r.closed}</td><td class="num" style="color:${r.follow ? 'var(--warn)' : 'inherit'}">${r.follow}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card" style="margin-top:18px"><div class="card-h wk-h"><h3>الأعمال</h3><div class="chips">${[['all', 'الكل'], ['solved', 'حل بالاتصال'], ['ticket', 'فتح تذكرة'], ['follow', 'متابعات معلقة']].map(([k, n]) => `<button class="chip ${WKF === k ? 'on' : ''}" data-wkf="${k}">${n}</button>`).join('')}</div><span class="sp"></span>
    <select class="inp" id="wkU" style="width:auto;height:38px"><option value="">كل الموظفين</option>${staffUsers().map(u => `<option value="${u.id}" ${WKU === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>${WKF === 'follow' ? '' : `<input class="inp num" type="date" id="wkD" value="${D}" style="width:auto;height:38px">`}</div>
   ${L.length ? `<div class="wk-l">${L.map(c => `<div class="wk-i ${c.result}"><div class="wk-t"><span class="wk-ic ${c.dir}">${ic('call')}</span><div class="wk-m"><b>${esc(c.sub.name)}</b><small class="num">${esc(c.sub.phone)}</small></div><span class="bdg plain">${esc(c.reason)}</span><span class="bdg ${CALL_RES[c.result][1]}">${CALL_RES[c.result][0]}${c.result === 'follow' && c.done ? ' · تمت' : ''}</span><span class="sp"></span><small class="hint">${esc(U(c.by).name)} · ${dfmt(c.at)}</small></div>
     <p>${esc(c.details)}</p>${c.tk || (c.result === 'follow' && !c.done) || c.note2 ? `<div class="wk-a">${c.tk ? `<button class="av-tk num" data-tk="${c.tk}">التذكرة #${c.tno}</button>` : ''}${c.note2 ? `<small class="hint">المتابعة: ${esc(c.note2)}</small>` : ''}${c.result === 'follow' && !c.done ? `<button class="btn soft sm" data-cdone="${c.id}">${ic('ck')}تمت المتابعة</button>` : ''}</div>` : ''}</div>`).join('')}</div>`
    : `<div class="drw-empty">${ic('call')}<b>لا توجد أعمال</b><span>${WKF === 'follow' ? 'لا توجد متابعات معلقة.' : 'لم يسجل أي عمل في هذا اليوم.'}</span></div>`}</div>`;
  $('#wkU').onchange = e => { WKU = e.target.value; pWork(el); }; const dd = $('#wkD'); if (dd) dd.onchange = e => { WKD = e.target.value; pWork(el); }; }
async function callDone(id) { const c = DB.calls.find(x => x.id === id); if (!c) return; const n = await ask({ title: 'تمت المتابعة', text: `${esc(c.sub.name)} · ${esc(c.reason)}`, tone: 'ok', icon: 'ck', ok: 'حفظ', input: { label: 'نتيجة المتابعة', placeholder: 'ماذا تم في الاتصال الثاني', chips: ['تم حل المشكلة', 'فتحت تذكرة', 'المشترك لا يرد'] } }); if (n === false) return;
  c.done = Date.now(); c.doneBy = ME.id; c.note2 = n; logA(`إنهاء متابعة ${c.sub.name}`); save(); renderDesk(); }
const callsOf = sid => DB.calls.filter(c => c.sub && c.sub.sid === sid).sort((a, b) => b.at - a.at);

/* تقرير أعمال الموظفين */
function workRep(mk) { const [Y, M] = mk.split('-').map(Number), C = DB.calls.filter(c => monthKey(c.at) === mk);
  return { title: 'سجل أعمال الموظفين', period: `${MON[M - 1]} ${Y}`, sum: [['الأعمال المسجلة', C.length], ['حل بالاتصال', C.filter(c => c.result === 'solved').length], ['تذاكر من اتصالات', C.filter(c => c.result === 'ticket').length], ['متابعات', C.filter(c => c.result === 'follow').length]],
    cols: ['الموظف', 'الأعمال', 'حل بالاتصال', 'تذاكر من اتصالات', 'متابعات', 'تذاكر فتحها', 'تذاكر أغلقها'],
    rows: staffUsers().map(u => { const X = C.filter(c => c.by === u.id); return [u.name, X.length, X.filter(c => c.result === 'solved').length, X.filter(c => c.result === 'ticket').length, X.filter(c => c.result === 'follow').length, DB.tickets.filter(t => t.by === u.id && monthKey(t.at) === mk).length, DB.tickets.filter(t => t.closedBy === u.id && t.closedAt && monthKey(t.closedAt) === mk).length]; }) }; }
