/* ===== واجهة المكتب والإدارة ===== */
let PG = 'dash', TF = { st: 'active', q: '', tech: '', p: '' };
const isAdmin = () => ME && ME.role === 'admin';
/* صلاحيات الموظفين: المدير عنده كلشي، والموظف حسب ما يحدده المدير */
const PERMS = [['techs', 'إدارة الفنيين والخصومات'], ['att', 'قرارات الحضور والغياب'], ['tkdel', 'حذف التذاكر وإعادة فتحها'], ['mats', 'إدارة المواد'], ['price', 'الأسعار والحسابات'], ['rep', 'التقارير'], ['work', 'أعمال كل الموظفين'], ['set', 'إعدادات المكتب والقوانين'], ['del', 'حذف المشتركين والتبليغات']];
const can = k => isAdmin() || !!(ME && ME.role === 'office' && ME.perms && ME.perms[k]);
/* حالة اتصال الفني: متصل إذا وصلت إشارته خلال آخر 3 دقائق والتطبيق ظاهر عنده */
/* on: التطبيق مفتوح وإشارته حديثة · bg: خرج الفني إلى الشاشة الرئيسية دون إغلاق · off: انقطعت الإشارة أو سجل خروجه */
function presOf(id) { const p = DB.presence[id]; if (!p) return { s: 'off', at: 0, geo: '?' }; const st = p.st || (p.away ? 'bg' : 'on'), fresh = Date.now() - p.at < 3 * 6e4;
  return { s: st === 'on' ? (fresh ? 'on' : 'off') : st === 'bg' ? 'bg' : 'off', at: p.at, geo: p.geo || '?' }; }
function presTag(id) { const p = presOf(id), a = attToday(id), duty = a && a.in && !a.out;
  const main = p.s === 'on' ? '<span class="pres on"><i></i>متصل الآن</span>' : p.s === 'bg' ? `<span class="pres bg"><i></i>موجود لكن غير نشط · ${since(p.at)}</span>` : `<span class="pres off ${duty ? 'warn' : ''}"><i></i>غير متصل${p.at ? ' · ' + since(p.at) : ''}${duty ? ' (أثناء الدوام)' : ''}</span>`;
  const geo = p.geo === 'off' ? '<span class="pres geo off">الموقع مطفأ</span>' : p.geo === 'on' && p.s !== 'off' ? '<span class="pres geo on">الموقع مفعل</span>' : '';
  return `<small class="presw">${main}${geo}</small>`; }
setInterval(() => { if (ME && ME.role !== 'tech' && $('#desk')) onData(); }, 60000);
const NAV = () => [['dash', 'dash', 'لوحة المتابعة'], ['tickets', 'tk', 'التذاكر'], ['subs', 'users', 'المشتركون'], ['work', 'call', 'سجل أعمال الموظفين'], ['techs', 'users', 'الفريق الفني'], ['att', 'clock', 'الحضور والانصراف'], ['mats', 'box', 'المواد والعهدة'], ['ann', 'bell', 'التبليغات'], ...(isAdmin() || can('price') ? [['fin', 'swap', 'الحسابات']] : []), ...(can('rep') ? [['rep', 'rep', 'التقارير']] : []), ...(isAdmin() || can('set') || can('mats') ? [['set', 'gear', 'الإعدادات']] : [])];
const TITLES = { fin: 'الحسابات', dash: 'لوحة المتابعة', tickets: 'التذاكر', techs: 'الفريق الفني', att: 'الحضور والانصراف', rep: 'التقارير', set: 'الإعدادات', mats: 'المواد والعهدة', ann: 'التبليغات', subs: 'المشتركون', work: 'سجل أعمال الموظفين' };
function renderDesk() { $$('.drw-wrap').forEach(x => x.remove()); const pend = DB.alerts.filter(a => a.status === 'pending').length, active = DB.tickets.filter(t => t.status !== 'closed').length;
  $('#root').innerHTML = `<div id="desk" class="${localStorage.getItem('sat_side') === '1' ? 'col' : ''}"><aside class="side"><div class="brand">${logo()}<div class="bt"><b>صدى الوتد</b></div><button class="ib side-t" data-act="side" title="طي القائمة">${ic('side')}</button></div>
   <nav class="nav">${NAV().map(([k, i, n]) => `<button data-pg="${k}" class="${PG === k ? 'on' : ''}" title="${n}">${ic(i)}<span>${n}</span>${k === 'tickets' && active ? `<span class="cnt num" style="background:var(--brand)">${active}</span>` : ''}${k === 'att' && pend ? `<span class="cnt num">${pend}</span>` : ''}${k === 'work' && workBadge() ? `<span class="cnt num" style="background:var(--warn)">${workBadge()}</span>` : ''}</button>`).join('')}</nav>
   <div class="me"><span class="av">${esc(initials(ME.name))}</span><div class="jx"><b>${esc(ME.name)}</b><small>${ME.role === 'admin' ? 'مدير النظام' : 'موظف المكتب'}</small></div><button class="ib" data-act="theme" title="تبديل الوضع">${ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button><button class="ib" data-act="logout" title="تسجيل الخروج">${ic('out')}</button></div></aside>
   <div class="main"><header class="top"><button class="ib menu-b" data-act="menu">${ic('menu')}</button><div><h1>${TITLES[PG]}</h1><div class="crumb">${DAYS[new Date().getDay()]}، ${new Date().getDate()} ${MON[new Date().getMonth()]} ${new Date().getFullYear()}</div></div><span class="sp"></span>
    <label class="srchb">${ic('srch')}<input id="gq" placeholder="بحث برقم التذكرة أو اسم المشترك أو الهاتف"></label>
    ${(() => { const L = annFor(ME.id), n = L.filter(a => !(a.reads || {})[ME.id]).length; return L.length ? `<button class="ib bell" data-annme title="تبليغات الإدارة">${ic('mega')}${n ? `<i class="dot"></i>` : ''}</button>` : ''; })()}<button class="ib bell" data-pg="att" title="تنبيهات الحضور">${ic('alert')}${pend ? '<i class="dot"></i>' : ''}</button><button class="btn sec" data-act="call">${ic('call')}<span>تكت عمل</span></button><button class="btn grad" data-act="newt">${ic('plus')}<span>تذكرة جديدة</span></button></header>
   <section class="page" id="page"></section></div></div>`;
  $('#gq').onkeydown = e => { if (e.key === 'Enter') { TF.q = e.target.value.trim(); TF.st = 'all'; go('tickets'); } };
  renderPage(); }
function go(p) { PG = p; $('#desk') && $('#desk').classList.remove('navopen'); $('.scrim') && $('.scrim').remove(); renderDesk(); window.scrollTo(0, 0); }
function renderPage() { const el = $('#page'); if (['mats', 'fin', 'subs'].includes(PG)) { STORE.need('mov'); STORE.need('subs'); } if (!NAV().some(n => n[0] === PG)) PG = 'dash'; ({ dash: pDash, tickets: pTickets, techs: pTechs, att: pAtt, rep: pRep, set: pSet, fin: pFin, mats: pMats, ann: pAnn, subs: pSubs, work: pWork }[PG] || pDash)(el); }

/* لوحة المتابعة */
function pDash(el) { const T = DB.tickets, today = dayKey(Date.now()), open = T.filter(t => t.status === 'open'), prog = T.filter(t => t.status === 'prog'), res = T.filter(t => t.status === 'res');
  const closedToday = T.filter(t => t.closedAt && dayKey(t.closedAt) === today).length, onDuty = techs().filter(u => { const a = attToday(u.id); return a && a.in && !a.out; });
  const mk = monthKey(Date.now()), rows = techs().map(u => [u, techStats(u.id, mk)]).sort((a, b) => b[1].net - a[1].net), mx = Math.max(1, ...rows.map(r => r[1].net));
  const pend = DB.alerts.filter(a => a.status === 'pending');
  const greet = new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير';
  el.innerHTML = `${isAdmin() && phUsage().pc >= 85 ? `<div class="alrt st-w">${ic('alert')}<div class="jx"><b>مساحة الصور ${Math.round(phUsage().pc)}% من المساحة المجانية</b></div><button class="btn soft sm" data-act="phclean">${ic('trash')}حذف الصور القديمة</button></div>` : ''}<div class="hero"><div><h2>${greet}، ${esc(ME.name.split(' ')[0])}</h2><p>${open.length + prog.length ? `لديك <b class="num">${open.length + prog.length}</b> تذكرة قيد المتابعة، و<b class="num">${res.length}</b> بانتظار تأكيد الإغلاق.` : 'لا توجد تذاكر مفتوحة حاليا.'}</p></div><span class="sp"></span><button class="btn" data-act="newt">${ic('plus')}فتح تذكرة</button></div>
  <div class="kpis"><div class="card kpi k1" data-kpi="open" role="button" tabindex="0"><div class="t">تذاكر مفتوحة${ic('tk')}</div><b class="num">${open.length}</b><small>${T.filter(t => t.status === 'open' && !t.techId).length} بدون فني مسند</small></div>
   <div class="card kpi k2" data-kpi="prog" role="button" tabindex="0"><div class="t">قيد العمل${ic('clock')}</div><b class="num">${prog.length}</b><small>${res.length} بانتظار التأكيد</small></div>
   <div class="card kpi k3" data-kpi="closed" role="button" tabindex="0"><div class="t">أغلقت اليوم${ic('ck')}</div><b class="num">${closedToday}</b><small>${T.filter(t => t.closedAt && inPer(t.closedAt, mk)).length} خلال هذا الشهر</small></div>
   <div class="card kpi k4" data-kpi="duty" role="button" tabindex="0"><div class="t">فنيون في الدوام${ic('users')}</div><b class="num">${onDuty.length}<small style="font-size:15px"> / ${techs().length}</small></b><small>${onDuty.map(u => esc(u.name.split(' ')[0])).join('، ') || 'لا أحد حاليا'}</small></div></div>
  ${pushCard('desk')}<div class="cols"><div class="card"><div class="card-h"><h3>تذاكر تحتاج متابعة</h3>${T.filter(isPost).length ? `<button class="bdg pst" data-allpost>${ic('clock')}مؤجلة <span class="num">${T.filter(isPost).length}</span></button>` : ''}<span class="sp"></span><button class="btn sec sm" data-pg="tickets">عرض الكل</button></div>${tTable([...res, ...prog, ...open].slice(0, 7), true)}</div>
   <div class="dash-side">${zoneCard()}${pend.length ? `<div class="card"><div class="card-h"><h3>تنبيهات الحضور</h3><small class="num">${pend.length}</small></div>${pend.map(alertRow).join('')}</div>` : ''}${locCard()}
   <div class="card"><div class="card-h"><h3>إنجاز الفنيين</h3><small>${MON[new Date().getMonth()]}</small></div><div class="card-b"><div class="bars">${rows.map(([u, s]) => `<div class="br"><span class="tech"><span class="av">${esc(initials(u.name))}</span>${esc(u.name.split(' ')[0])}</span><div class="trk"><i style="width:${s.net / mx * 100}%"></i></div><b class="num">${s.net}</b></div>`).join('')}</div></div></div></div></div><div style="margin-top:18px">${availCard()}</div>`; }
function tTable(L, compact) { if (!L.length) return '<div class="empty">لا توجد تذاكر مطابقة.</div>';
  if (innerWidth < 640) return `<div class="tcl">${L.map(tCard).join('')}</div>`;
  return `<div class="tw"><table class="tbl"><thead><tr><th>الرقم</th><th>المشترك</th>${compact ? '' : '<th class="hm">نوع العطل</th>'}<th>الفني</th><th>الحالة</th>${compact ? '' : '<th class="hm">المدة</th><th class="hm">آخر تحديث</th>'}</tr></thead><tbody>${L.map(t => { const r = repeats(t.sub, t.id).length, last = t.updates[t.updates.length - 1];
    return `<tr data-tk="${t.id}"><td><span class="tno num">#${t.no}</span>${t.prio === 'urgent' ? ' <span class="bdg urg plain">عاجل</span>' : ''}${reopBdg(t)}</td><td class="sub"><b>${esc(t.sub.name)}</b><small><span class="num">${esc(t.sub.phone)}</span> · ${esc(t.sub.area)}${r ? ` · <span style="color:var(--warn)">مكررة ${r}</span>` : ''}</small></td>${compact ? '' : `<td class="hm">${esc(t.type)}</td>`}<td>${t.techId ? `<span class="tech"><span class="av">${esc(initials(U(t.techId).name))}</span>${esc(U(t.techId).name)}</span>` : '<span style="color:var(--bad);font-weight:600">غير مسند</span>'}</td><td><span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span>${isPost(t) ? ` <button class="bdg pst" data-postk="${t.id}" title="عرض سبب التأجيل">${ic('clock')}مؤجلة</button>` : ''}</td>${compact ? '' : `<td class="hm">${t.status === 'closed' ? `<b class="tdur">${durTxt(tDur(t))}</b>` : `<span class="tdur run">${durTxt(tDur(t))}</span>`}</td><td class="hm" style="color:var(--mute);font-size:12.5px">${since(last.at)}</td>`}</tr>`; }).join('')}</tbody></table></div>`; }

/* التذاكر */
function pTickets(el) { if (TF.p) needPer(TF.p); const all = DB.tickets.slice().sort((a, b) => b.at - a.at), q = norm(TF.q);
  const cnt = { active: all.filter(t => t.status !== 'closed').length, open: all.filter(t => t.status === 'open').length, prog: all.filter(t => t.status === 'prog').length, res: all.filter(t => t.status === 'res').length, closed: all.filter(t => t.status === 'closed').length, all: all.length, rep: all.filter(t => repeats(t.sub, t.id).length).length, post: all.filter(isPost).length, reop: all.filter(t => tHist(t).reop).length };
  const skey = t => norm(t.sub.phone) || norm(t.sub.user) || norm(t.sub.serial) || norm(t.sub.name);
  let L = all.filter(t => TF.st === 'all' ? true : TF.st === 'active' ? t.status !== 'closed' : TF.st === 'rep' ? repeats(t.sub, t.id).length > 0 : TF.st === 'post' ? isPost(t) : TF.st === 'reop' ? tHist(t).reop > 0 : t.status === TF.st);
  if (TF.st === 'rep') L.sort((a, b) => skey(a).localeCompare(skey(b)) || b.at - a.at); if (TF.tech) L = L.filter(t => t.techId === TF.tech); if (TF.p) L = L.filter(t => inPer(t.at, TF.p));
  if (q) L = L.filter(t => [t.no, t.sub.name, t.sub.phone, t.sub.user, t.sub.serial, t.sub.area].some(x => norm(x).includes(q)));
  el.innerHTML = `<div class="ph"><div><h2>التذاكر</h2></div><span class="sp"></span><button class="btn sec" data-act="csv">${ic('dl')}تصدير</button><button class="btn grad" data-act="newt">${ic('plus')}تذكرة جديدة</button></div>
  <div class="card"><div class="flt">${[['active', 'النشطة'], ['open', 'مفتوحة'], ['prog', 'قيد العمل'], ['res', 'بانتظار التأكيد'], ['closed', 'مغلقة'], ['all', 'الكل'], ['rep', 'المكررة'], ['post', 'المؤجلة'], ['reop', 'المعاد فتحها']].map(([k, n]) => `<button class="chip ${TF.st === k ? 'on' : ''} ${k === 'rep' ? 'rep' : k === 'post' || k === 'reop' ? 'pc' : ''}" data-tst="${k}">${n} <span class="n num">${cnt[k]}</span></button>`).join('')}
   <span style="flex:1"></span><select class="inp" id="tfT" style="width:auto;height:34px;font-size:13px"><option value="">كل الفنيين</option>${techs().map(u => `<option value="${u.id}" ${TF.tech === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>
   <input class="inp" id="tfQ" placeholder="بحث…" value="${esc(TF.q)}" style="width:200px;height:34px;font-size:13px"></div><div class="flt flt-p">${perPick('tfP', TF.p, true)}</div>${tTable(L)}${!TF.p && STORE.win && STORE.hfrom.tickets !== 0 ? `<div class="old-b"><button class="btn sec sm" data-older>عرض التذاكر الأقدم من 4 أشهر</button></div>` : ''}</div>`;
  perBind(el, 'tfP', v => { TF.p = v; pTickets(el); });
  $('#tfT').onchange = e => { TF.tech = e.target.value; pTickets(el); }; $('#tfQ').oninput = e => { TF.q = e.target.value; clearTimeout(pTickets.t); pTickets.t = setTimeout(() => { pTickets(el); const i = $('#tfQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); }; }

/* فتح تذكرة */
function newTicket(pre, opt = {}) { STORE.need('subs'); let fault = 'fiber', prio = 'normal', PICK = null;
  const m = modal('تذكرة صيانة جديدة', `<div class="fld sp-w"><div class="inp-ic">${ic('srch')}<input class="inp" id="nQ" placeholder="ابحث عن مشترك مسجل بالاسم أو الهاتف أو اليوزر"></div><div class="sp-l"></div></div><div id="nPk"></div>
  <div class="sect">بيانات المشترك</div>
  <div class="grid2"><div class="fld"><label>اسم المشترك <i>*</i></label><input class="inp" id="nN"></div><div class="fld"><label>رقم الهاتف <i>*</i></label><input class="inp num" id="nP" inputmode="tel" placeholder="07xxxxxxxxx" style="text-align:right"></div>
   <div class="fld"><label>اسم المستخدم (اليوزر)</label><input class="inp" id="nU" dir="ltr"></div><div class="fld"><label>سيريال الجهاز (ONT)</label><input class="inp" id="nS" dir="ltr"></div></div>
  <div class="fld"><label>المنطقة والعنوان <i>*</i></label><input class="inp" id="nA" placeholder="مثال: حي العسكري، قرب جامع الرسول"></div>
  <div id="nRep"></div>
  <div class="sect">تفاصيل العطل</div>
  <div class="grid2"><div class="fld"><label>نوع العطل</label><select class="inp" id="nT">${TYPES.map(x => `<option>${x}</option>`).join('')}</select></div><div class="fld"><label>الأولوية</label><div class="seg" id="nPr"><button data-pr="normal" class="on">عادية</button><button data-pr="urgent">عاجلة</button></div></div></div>
  <div class="fld"><label>موضع العطل المتوقع</label><div class="chain" id="nF">${Object.entries(FAULT).map(([k, [n, i]]) => `<button data-f="${k}" class="${k === fault ? 'on' : ''}">${ic(i.slice(2))}<span>${n}</span></button>`).join('')}</div></div>
  <div class="fld"><label>وصف المشكلة</label><textarea class="inp" id="nD" placeholder="ما الذي يشكو منه المشترك؟"></textarea></div>
  <div class="fld"><label>إسناد إلى الفني</label><select class="inp" id="nTech"><option value="">لاحقا</option>${techs().map(u => { const a = attToday(u.id), s = techStats(u.id); return `<option value="${u.id}">${esc(u.name)} — ${a && a.in && !a.out ? 'في الدوام' : 'خارج الدوام'} · ${s.open} تذكرة نشطة</option>`; }).join('')}</select></div>`,
  `<button class="btn grad" data-ok>${ic('ck')}فتح التذكرة</button><button class="btn sec" data-close>إلغاء</button>`);
  const chk = () => { const sub = { phone: $('#nP').value, user: $('#nU').value, serial: $('#nS').value }; const R = repeats(sub); const box = $('#nRep');
    box.innerHTML = R.length ? `<div class="warnbox">${ic('alert')}<div style="flex:1;min-width:0"><b>هذا المشترك لديه ${R.length} ${R.length > 2 ? 'تذاكر' : 'تذكرة'} خلال آخر ${DB.settings.repeatDays} يوما</b><span class="hint">راجع التذاكر السابقة قبل فتح تذكرة جديدة، فقد يكون العطل متكررا.</span>
      <div class="tw"><table class="mini"><tr><th>الرقم</th><th>التاريخ</th><th>العطل</th><th>الموضع</th><th>الفني</th><th>الحالة</th></tr>${R.map(t => `<tr><td class="num">#${t.no}</td><td>${dfmt(t.at)}</td><td>${esc(t.type)}</td><td>${FAULT[t.fault][0]}</td><td>${esc(U(t.techId).name)}</td><td><span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span></td></tr>`).join('')}</table></div></div></div>` : '';
    if (R.length && !$('#nN').value) { const p = R[0].sub; $('#nN').value = p.name; $('#nA').value = p.area; if (!$('#nU').value) $('#nU').value = p.user || ''; if (!$('#nS').value) $('#nS').value = p.serial || ''; } };
  const fill = x => { if (!x) return; PICK = x; $('#nN').value = x.name || ''; $('#nP').value = x.phone || ''; $('#nU').value = x.user || ''; $('#nS').value = x.serial || ''; $('#nA').value = x.area || '';
    $('#nPk').innerHTML = `<div class="pk-c">${ic('users')}<div><b>${esc(x.name)}</b><small>${subTks(x).length} تذكرة سابقة${x.onu ? ' · ONU ' + esc(x.onu) : ''}</small></div>${x.loc ? `<span class="bdg res">${ic('pin')}موقعه محفوظ وسيصل للفني</span>` : '<span class="bdg closed">بدون موقع محفوظ</span>'}</div>`; chk(); };
  $('#nQ').addEventListener('input', e => subPick(e.target, fill));
  ['#nP', '#nU', '#nS'].forEach(s => $(s).addEventListener('change', () => { if (!PICK) { const x = subOf({ phone: $('#nP').value, user: $('#nU').value, serial: $('#nS').value }); if (x) fill(x); } chk(); }));
  if (pre) setTimeout(() => { if (pre.id) fill(pre); else { $('#nN').value = pre.name || ''; $('#nP').value = pre.phone || ''; chk(); } if (opt.desc) $('#nD').value = opt.desc; }, 0); $('#nP').addEventListener('input', () => { if ($('#nP').value.replace(/\D/g, '').length >= 11) chk(); });
  m.addEventListener('click', e => { const f = e.target.closest('[data-f]'), p = e.target.closest('[data-pr]'); if (f) { fault = f.dataset.f; $$('#nF button').forEach(b => b.classList.toggle('on', b === f)); } if (p) { prio = p.dataset.pr; $$('#nPr button').forEach(b => b.classList.toggle('on', b === p)); }
    if (e.target.closest('[data-ok]')) { const okb = e.target.closest('[data-ok]'); if (okb.disabled) return; const sub = { name: $('#nN').value.trim(), phone: $('#nP').value.trim(), user: $('#nU').value.trim(), serial: $('#nS').value.trim().toUpperCase(), area: $('#nA').value.trim() };
      if (!sub.name || !sub.phone || !sub.area) return toast('أكمل الحقول المطلوبة', 'bad'); const tid = $('#nTech').value || null;
      if (PICK && (norm(PICK.phone) === norm(sub.phone) || (sub.user && norm(PICK.user) === norm(sub.user)))) { sub.sid = PICK.id; if (PICK.loc) sub.loc = PICK.loc; if (PICK.onu) sub.onu = PICK.onu; }
      okb.disabled = true; STORE.nextNo().then(no => {
      const t = { id: uid() + uid(), no, at: Date.now(), by: ME.id, sub, type: $('#nT').value, fault, prio, desc: $('#nD').value.trim(), techId: tid, status: 'open', updates: [{ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: tid ? `تم فتح التذكرة وإسنادها إلى ${U(tid).name}` : 'تم فتح التذكرة' }], rx: null };
      DB.tickets.push(t); if (opt.onCreated) opt.onCreated(t); logA(`فتح التذكرة #${t.no}`); save(); m.remove(); toast(`تم فتح التذكرة #${t.no}`, 'ok'); renderDesk(); }).catch(x => { console.warn(x); okb.disabled = false; toast('تعذر فتح التذكرة، تحقق من الاتصال', 'bad'); }); } });
  setTimeout(() => $('#nN').focus(), 50); }

/* تفاصيل التذكرة */
function ticketView(id) { const t = DB.tickets.find(x => x.id === id); if (!t) return; const R = repeats(t.sub, t.id), visits = t.updates.filter(u => u.kind === 'arr').length;
  const m = modal(`التذكرة <span class="num" style="color:var(--brand)">#${t.no}</span>`, `<div class="td-grid"><div style="display:flex;flex-direction:column;gap:14px;min-width:0">
   <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span>${t.prio === 'urgent' ? '<span class="bdg urg">عاجلة</span>' : ''}<span class="bdg plain closed">${esc(t.type)}</span><span class="bdg plain closed">${ic(FAULT[t.fault][1].slice(2))} ${FAULT[t.fault][0]}</span></div>
   ${t.desc ? `<p style="font-size:14px;color:var(--ink2);background:var(--card2);padding:12px 14px;border-radius:12px">${esc(t.desc)}</p>` : ''}
   ${isPost(t) ? `<div class="warnbox post">${ic('clock')}<div><b>أجلها ${esc(U(t.techId).name)}</b><span class="hint">السبب: ${esc(t.postponed.reason)} · ${dfmt(t.postponed.at)} · يعاد فتحها تلقائيا ${hm(postUntil(t))}</span></div><button class="btn sec sm" data-presume style="margin-inline-start:auto">${ic('back')}استئناف الآن</button></div>` : ''}
   ${t.status === 'res' ? `<div class="warnbox" style="background:var(--ok-soft);border-color:color-mix(in srgb,var(--ok) 35%,transparent)">${ic('ck')}<div><b style="color:var(--ok)">أفاد الفني بحل المشكلة</b><span class="hint">تواصل مع المشترك للتأكد، ثم أغلق التذكرة أو أعدها للفني.</span></div></div>` : ''}
   ${matsBlock(t)}<div class="sect sect-r"><span>سجل التذكرة</span>${t.updates.some(u => u.loc) || t.sub.loc ? `<button class="btn soft sm" data-tmap>${ic('map')}خريطة التذكرة</button>` : ''}</div><div class="tl">${t.updates.map(u => `<div class="tli ${u.kind}"><div class="h"><b>${esc(U(u.by).name)}</b><small>${dfmt(u.at)}</small>${u.kind === 'arr' ? '<span class="bdg prog plain">زيارة</span>' : ''}${u.kind === 'res' ? '<span class="bdg res plain">حل</span>' : ''}</div><p>${esc(u.text)}</p>${u.photo || u.loc || u.phDel ? `<div class="att">${u.photo ? phImg(u.photo) : u.phDel ? '<span class="ph-del">حذفت الصورة</span>' : ''}${u.loc ? `<a class="loc" href="${mapUrl(u.loc)}" target="_blank" rel="noopener">${ic('pin')}موقع الفني ±<span class="num">${Math.round(u.loc.acc || 0)}</span>م</a>` : ''}</div>` : ''}</div>`).join('')}</div>
   ${cmtBox(t)}</div>
   <div style="display:flex;flex-direction:column;gap:14px;min-width:0"><div class="card card-b"><dl class="kv"><dt>المشترك</dt><dd>${esc(t.sub.name)}</dd><dt>الهاتف</dt><dd><a class="num" href="tel:${esc(t.sub.phone)}" style="color:var(--brand)">${esc(t.sub.phone)}</a></dd><dt>اليوزر</dt><dd dir="ltr" style="text-align:right">${esc(t.sub.user || '—')}</dd><dt>السيريال</dt><dd>${tkSerialDd(t)}</dd>${t.mats || t.noMats ? `<dt>المواد</dt><dd>${esc(matsLine(t)) || '—'}</dd>` : ''}<dt>العنوان</dt><dd>${esc(t.sub.area)}</dd><dt>فتحت</dt><dd>${dfmt(t.at)} · ${esc(U(t.by).name)}</dd>${t.closedAt ? `<dt>أغلقت</dt><dd>${dfmt(t.closedAt)}</dd>` : ''}<dt>مدة العمل</dt><dd><b class="tdur ${t.status === 'closed' ? '' : 'run'}">${durTxt(tDur(t))}</b>${t.status === 'closed' ? '' : ' <small class="hint">ولم تغلق بعد</small>'}</dd>${tHist(t).reop ? `<dt>إعادة الفتح</dt><dd>${reopBdg(t)}</dd>` : ''}<dt>الزيارات</dt><dd class="num">${visits}</dd></dl></div>
    <div class="fld"><label>الفني المسؤول</label><select class="inp" id="tvT" ${t.status === 'closed' ? 'disabled' : ''}><option value="">غير مسند</option>${techs().map(u => `<option value="${u.id}" ${t.techId === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
    ${t.rx ? sigCard(t.rx) : ''}
    ${R.length ? `<div class="warnbox">${ic('alert')}<div style="min-width:0"><b>تذاكر سابقة لنفس المشترك (${R.length})</b>${R.slice(0, 4).map(x => `<div class="hint" style="cursor:pointer" data-tk2="${x.id}">#<span class="num">${x.no}</span> · ${dfmt(x.at)} · ${esc(x.type)} · ${STATUS[x.status][0]}</div>`).join('')}</div></div>` : ''}</div></div>`,
  `${t.status === 'res' ? `<button class="btn okb" data-close-t>${ic('ck')}تأكيد الحل وإغلاق التذكرة</button><button class="btn sec" data-reopen>إعادة إلى الفني</button>` : t.status !== 'closed' ? `<button class="btn sec" data-force>إغلاق مباشر</button>` : (can('tkdel') ? `<button class="btn sec" data-reopen>إعادة فتح</button>` : '')}<span style="flex:1"></span>${can('tkdel') ? `<button class="btn dan" data-del>${ic('trash')}حذف</button>` : ''}`, true);
  m.addEventListener('click', async e => { const q = s => e.target.closest(s);
    if (q('[data-tmap]')) return ticketMap(t);
    if (q('[data-presume]')) { if (!(await resumePost(t))) return; m.remove(); return ticketView(t.id); }
    if (q('[data-zoom]')) { const lb = document.createElement('div'); lb.className = 'lb'; lb.innerHTML = `<img src="${q('[data-zoom]').src}">`; lb.onclick = () => lb.remove(); document.body.appendChild(lb); }
    if (q('[data-tk2]')) { m.remove(); ticketView(q('[data-tk2]').dataset.tk2); }
    if (q('[data-note]')) { const v = $('#tvN').value.trim(); if (!v) return; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: v }); save(); m.remove(); ticketView(t.id); }
    if (q('[data-close-t]')) { const note = await ask({ title: `إغلاق التذكرة #${t.no}`, text: 'تأكد أنك تواصلت مع المشترك وأن الخدمة تعمل لديه. ستحتسب التذكرة للفني.', tone: 'ok', icon: 'ck', ok: 'تأكيد وإغلاق', input: { label: 'ملاحظة الإغلاق (اختيارية)', placeholder: 'مثال: تم الاتصال بالمشترك وأكد عودة الخدمة', chips: ['أكد المشترك عودة الخدمة', 'تم الفحص عن بعد والإشارة جيدة'] } }); if (note === false) return;
      t.status = 'closed'; t.closedAt = Date.now(); t.closedBy = ME.id; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: 'تم التأكد من حل المشكلة مع المشترك وإغلاق التذكرة' + (note ? ': ' + note : '') }); STORE.need('subs').then(() => { upsertSub(t, true); save(); }); logA(`إغلاق التذكرة #${t.no}`); save(); m.remove(); toast('أغلقت التذكرة واحتسبت للفني', 'ok'); renderDesk(); }
    if (q('[data-force]')) { const why = await ask({ title: 'إغلاق مباشر دون تقرير الفني', text: 'التذكرة لن تحتسب للفني. اكتب سبب الإغلاق ليظهر في سجلها.', tone: 'warn', icon: 'alert', ok: 'إغلاق التذكرة', input: { label: 'سبب الإغلاق', required: true, chips: ['حلت المشكلة من المكتب', 'المشترك ألغى البلاغ', 'بلاغ مكرر'] } }); if (why === false) return;
      t.status = 'closed'; t.closedAt = Date.now(); t.closedBy = ME.id; t.noCount = true; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: 'أغلقت التذكرة من المكتب مباشرة: ' + why }); save(); m.remove(); renderDesk(); }
    if (q('[data-reopen]')) { const why = await ask({ title: t.status === 'closed' ? `إعادة فتح التذكرة #${t.no}` : 'إعادة التذكرة إلى الفني', text: 'سيظهر السبب للفني في سجل التذكرة.', tone: 'warn', icon: 'alert', ok: 'إعادة التذكرة', input: { label: 'سبب الإعادة', required: true, chips: ['المشكلة ما زالت قائمة لدى المشترك', 'الإشارة ما زالت ضعيفة', 'لم يرفق ما يثبت الحل'] } }); if (why === false) return; t.status = 'prog'; delete t.closedAt; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: 'أعيدت التذكرة: ' + why }); save(); m.remove(); renderDesk(); toast('أعيدت التذكرة إلى الفني'); }
    if (q('[data-del]')) { if (!(await ask({ title: `حذف التذكرة #${t.no}`, text: 'سيحذف سجل التذكرة بالكامل ولا يمكن استرجاعه.', tone: 'bad', icon: 'trash', ok: 'حذف نهائي' }))) return; DB.tickets = DB.tickets.filter(x => x !== t); DB.subs.forEach(s => { if ((s.tks || []).includes(t.id)) s.tks = s.tks.filter(i => i !== t.id); }); logA(`حذف التذكرة #${t.no}`); save(); m.remove(); renderDesk(); } });
  $('#tvT').onchange = e => { const v = e.target.value || null; t.techId = v; DB.cmts.forEach(c => { if (c.tk === t.id) c.techId = v || ''; }); t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: v ? `أسندت التذكرة إلى ${U(v).name}` : 'ألغي إسناد الفني' }); save(); toast('تم تحديث الفني'); }; }
function sigCard(rx) { const lvl = v => v >= -22 ? ['جيدة', 'var(--ok)', 0] : v >= -26 ? ['متوسطة', 'var(--warn)', 1] : ['تحتاج صيانة', 'var(--bad)', 2], A = lvl(rx.a), pos = Math.min(100, Math.max(0, (-rx.a - 15) / 17 * 100));
  return `<div class="sig"><div class="row"><span class="hint">قوة الإشارة بعد الإصلاح</span><span class="hint">قبل: <b class="num" style="font-size:13px;color:var(--bad)">${rx.b}</b></span></div><div class="row" style="margin-top:2px"><b class="num" style="color:${A[1]}">${rx.a} <small style="font-size:13px">dBm</small></b><span class="bdg plain" style="background:color-mix(in srgb,${A[1]} 14%,transparent);color:${A[1]}">${A[0]}</span></div>
   <div class="scale"><i></i><i></i><i></i><span class="knob" style="right:${pos}%;border-color:${A[1]}"></span></div><div class="scale-l"><span>جيدة</span><span>متوسطة</span><span>صيانة</span></div></div>`; }

/* الفنيون */
/* ===== تقييم الفنيين: الإنجاز والسرعة والجودة ===== */
let TECHM = monthKey(Date.now());
function assignAt(t, tid) { const n = U(tid).name; let at = t.at; t.updates.forEach(u => { if (u.kind === 'sys' && n && noH(u.text).includes(noH(n)) && /إسناد|أسندت|استلم/.test(noH(u.text))) at = u.at; }); return at; }
function resAt(t, tid) { const r = t.updates.find(u => u.kind === 'res' && u.by === tid); return r ? r.at : t.closedAt || null; }
function perf(mk) {
  const R = techs().map(u => { const s = techStats(u.id, mk), done = DB.tickets.filter(t => t.techId === u.id && t.status === 'closed' && !t.noCount && t.closedAt && inPer(t.closedAt, mk));
    const times = done.map(t => { const r = resAt(t, u.id); return r ? r - assignAt(t, u.id) : null; }).filter(x => x && x > 0), avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    const reop = DB.tickets.filter(t => t.techId === u.id && t.updates.some(x => x.kind === 'sys' && noH(x.text).startsWith('أعيدت التذكرة') && inPer(x.at, mk))).length;
    const all = DB.tickets.filter(t => t.techId === u.id && (inPer(t.at, mk) || (t.closedAt && inPer(t.closedAt, mk))));
    return { u, s, done: done.length, avg, reop, all }; });
  const maxN = Math.max(1, ...R.map(r => r.s.net)), avgs = R.filter(r => r.avg).map(r => r.avg), best = avgs.length ? Math.min(...avgs) : 0;
  R.forEach(r => { const vol = r.s.net / maxN * 50, spd = r.avg ? best / r.avg * 30 : 0, bad = r.reop + r.s.ded, q = r.done ? Math.max(0, 1 - bad / r.done) * 20 : 0;
    r.score = Math.round(vol + spd + q); r.parts = { vol: Math.round(vol), spd: Math.round(spd), q: Math.round(q) };
    r.lvl = !r.done ? ['لا يوجد إنجاز', 'closed'] : r.score >= 85 ? ['ممتاز', 'res'] : r.score >= 70 ? ['جيد جدا', 'res'] : r.score >= 55 ? ['جيد', 'prog'] : r.score >= 40 ? ['مقبول', 'prog'] : ['ضعيف', 'urg']; });
  R.sort((a, b) => b.score - a.score || b.s.net - a.s.net || (a.avg || 9e15) - (b.avg || 9e15)); R.forEach((r, i) => r.rank = i + 1); return R; }
const medal = n => `<span class="rkb ${n <= 3 ? 'r' + n : ''}">${n}</span>`;
let TCQ = '', TCS = 'score';
function pTechs(el) { needPer(TECHM); const mk = TECHM, R = perf(mk), top = R.filter(r => r.done).slice(0, 3);
  let RL = R.filter(r => !TCQ || r.u.name.includes(TCQ)); if (TCS === 'done') RL = RL.slice().sort((a, b) => b.done - a.done || a.rank - b.rank); if (TCS === 'speed') RL = RL.slice().sort((a, b) => (a.avg || 9e15) - (b.avg || 9e15));
  const totDone = R.reduce((a, r) => a + r.done, 0), allAvg = R.filter(r => r.avg), gAvg = allAvg.length ? allAvg.reduce((a, r) => a + r.avg, 0) / allAvg.length : 0;
  el.innerHTML = `<div class="ph"><div><h2>الفريق الفني</h2></div><span class="sp"></span>${perPick('tcP', mk)}${can('techs') ? `<button class="btn grad" data-act="addtech">${ic('plus')}إضافة فني</button>` : ''}</div>
  <div class="kpis" style="margin-bottom:18px"><div class="card kpi tk-k"><small>التذاكر المنجزة</small><b class="num">${totDone}</b></div><div class="card kpi tk-k"><small>متوسط وقت الإنجاز</small><b>${gAvg ? durTxt(gAvg) : '—'}</b><span class="hint">من الإسناد حتى الحل</span></div><div class="card kpi tk-k"><small>تذاكر أعيدت</small><b class="num" style="color:var(--warn)">${R.reduce((a, r) => a + r.reop, 0)}</b><span class="hint">لم تحل من أول مرة</span></div><div class="card kpi tk-k"><small>عدد الفنيين</small><b class="num">${R.length}</b><span class="hint">${R.filter(r => { const a = attToday(r.u.id); return a && a.in && !a.out; }).length} في الدوام الآن</span></div></div>
  ${top.length ? (() => { const sp = R.filter(r => r.avg).sort((a, b) => a.avg - b.avg)[0], dn = R.slice().sort((a, b) => b.done - a.done)[0];
    return `<div class="hl">${[['الأعلى تقييما', top[0], `${top[0].score} من 100`], ['الأسرع إنجازا', sp, sp ? durTxt(sp.avg) + ' بالمتوسط' : ''], ['الأكثر إنجازا', dn, dn ? dn.done + ' تذكرة منجزة' : '']].filter(x => x[1]).map(([t, r, v]) => `<button class="hl-i" data-tech="${r.u.id}"><small>${t}</small><b>${esc(r.u.name)}</b><span>${v}</span></button>`).join('')}</div>`; })() : ''}
  <div class="card"><div class="card-h rk-h"><h3>ترتيب الفنيين</h3><span class="sp"></span><div class="rk-c"><div class="inp-ic sm">${ic('srch')}<input class="inp" id="tcQ" placeholder="ابحث باسم الفني" value="${esc(TCQ)}"></div><select class="inp" id="tcS"><option value="score" ${TCS === 'score' ? 'selected' : ''}>حسب التقييم</option><option value="done" ${TCS === 'done' ? 'selected' : ''}>حسب المنجزة</option><option value="speed" ${TCS === 'speed' ? 'selected' : ''}>حسب السرعة</option></select></div></div>
   <div class="rk-list">${RL.map(r => `<button class="rk-i" data-tech="${r.u.id}"><span class="rk-n">${medal(r.rank)}</span><span class="av">${esc(initials(r.u.name))}</span><span class="rk-m"><b>${esc(r.u.name)}</b><small class="rk-sub">${r.done} منجزة · ${r.avg ? durTxt(r.avg) : '—'}</small><span class="lvl-b"><i style="width:${r.score}%"></i></span></span><span class="rk-v"><b class="num">${r.done}</b><small>منجزة</small></span><span class="rk-v"><b>${r.avg ? durTxt(r.avg) : '—'}</b><small>المتوسط</small></span><span class="rk-sc"><b class="num">${r.score}</b><small class="bdg ${r.lvl[1]} plain">${r.lvl[0]}</small></span></button>`).join('') || '<div class="empty">لا نتائج.</div>'}</div>
   <div class="tw rk-tw"><table class="tbl rank"><thead><tr><th>#</th><th>الفني</th><th>المستوى</th><th>المنجزة</th><th>الصافي</th><th>متوسط الإنجاز</th><th class="hm">الزيارات</th><th class="hm">أعيدت</th><th class="hm">الخصم</th><th class="hm">نشطة الآن</th></tr></thead><tbody>${RL.map(r => `<tr data-tech="${r.u.id}"><td class="rk">${medal(r.rank)}</td><td><span class="tech"><span class="av">${esc(initials(r.u.name))}</span><span class="sub"><b>${esc(r.u.name)}</b>${presTag(r.u.id)}</span></span></td>
    <td><div class="lvl"><div class="lvl-t"><span class="bdg ${r.lvl[1]} plain">${r.lvl[0]}</span><b class="num">${r.score}</b></div><div class="lvl-b"><i style="width:${r.score}%"></i></div></div></td><td class="num"><b>${r.done}</b></td><td><b class="num" style="color:var(--brand)">${r.s.net}</b></td><td>${r.avg ? durTxt(r.avg) : '—'}</td><td class="hm num">${r.s.visits}</td><td class="hm num" style="color:${r.reop ? 'var(--warn)' : 'inherit'}">${r.reop}</td><td class="hm num" style="color:${r.s.ded ? 'var(--bad)' : 'inherit'}">${r.s.ded ? '-' + r.s.ded : 0}</td><td class="hm num">${r.s.open}</td></tr>`).join('')}</tbody></table></div>
   </div>
  <div class="card" style="margin-top:18px"><div class="card-h"><h3>الخصومات</h3><span class="sp"></span>${can('techs') ? `<button class="btn soft sm" data-act="ded">${ic('minus')}خصم تذاكر</button>` : ''}</div>${DB.ded.length ? `<div class="tw"><table class="tbl"><thead><tr><th>الفني</th><th>العدد</th><th>السبب</th><th>التاريخ</th><th></th></tr></thead><tbody>${DB.ded.slice().sort((a, b) => b.at - a.at).map(d => `<tr><td>${esc(U(d.tid).name)}</td><td class="num" style="color:var(--bad)">-${d.n}</td><td class="wrap">${esc(d.reason)}</td><td>${dfmt(d.at)}</td><td>${can('techs') ? `<button class="ib" data-dded="${d.id}" title="إلغاء الخصم">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد خصومات.</div>'}</div>`; perBind(el, 'tcP', v => { TECHM = v; pTechs(el); }); $('#tcS').onchange = e => { TCS = e.target.value; pTechs(el); };
  $('#tcQ').oninput = e => { TCQ = e.target.value.trim(); const pos = e.target.selectionStart; pTechs(el); const q = $('#tcQ'); q.focus(); q.setSelectionRange(pos, pos); }; }
function dedSheet(tid) { const m = modal('خصم تذاكر من فني', `<div class="fld"><label>الفني</label><select class="inp" id="dT">${techs().map(u => `<option value="${u.id}" ${u.id === tid ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div><div class="fld"><label>عدد التذاكر المخصومة</label><input class="inp num" id="dN" type="number" min="1" value="1" style="text-align:right"></div><div class="fld"><label>السبب <i>*</i></label><textarea class="inp" id="dR" placeholder="مثال: إغلاق تذكرة دون حل فعلي للمشكلة"></textarea></div>`, `<button class="btn dan" data-ok>${ic('minus')}تطبيق الخصم</button><button class="btn sec" data-close>إلغاء</button>`);
  m.querySelector('[data-ok]').onclick = () => { const r = $('#dR').value.trim(), n = +$('#dN').value; if (!r || !n) return toast('اكتب العدد والسبب', 'bad'); DB.ded.push({ id: uid(), tid: $('#dT').value, n, reason: r, at: Date.now(), by: ME.id }); logA(`خصم ${n} من ${U($('#dT').value).name}`); save(); m.remove(); toast('تم تطبيق الخصم', 'ok'); renderDesk(); }; }
function techSheet(u) { const isNew = !u; u = u || { name: '', phone: '', user: '', role: 'tech', shift: { start: '09:00', end: '17:00' } };
  const m = modal(isNew ? 'إضافة فني' : 'بيانات الفني', `<div class="grid2"><div class="fld"><label>الاسم الكامل <i>*</i></label><input class="inp" id="uN" value="${esc(u.name)}"></div><div class="fld"><label>رقم الهاتف <i>*</i></label><input class="inp num" id="uP" value="${esc(u.phone)}" style="text-align:right"></div>${isNew ? `<div class="fld"><label>اسم المستخدم (إنكليزي) <i>*</i></label><input class="inp" id="uU" dir="ltr" autocapitalize="off" placeholder="ali.h"></div><div class="fld"><label>كلمة المرور <i>*</i></label><input class="inp" id="uW" placeholder="6 أحرف على الأقل"></div>` : `<div class="fld"><label>اسم المستخدم</label><input class="inp" value="${esc(u.user)}" dir="ltr" disabled></div>`}</div>${isNew ? '' : ''}
   <div class="sect">ساعات الدوام</div><div class="grid2"><div class="fld"><label>بداية الدوام</label><input class="inp num" id="uS" type="time" value="${u.shift.start}"></div><div class="fld"><label>نهاية الدوام</label><input class="inp num" id="uE" type="time" value="${u.shift.end}"></div></div>`,
   `<button class="btn grad" data-ok>حفظ</button><button class="btn sec" data-close>إلغاء</button>${isNew ? '' : `<span style="flex:1"></span><button class="btn soft sm" data-dedt>${ic('minus')}خصم</button><button class="btn dan sm" data-off>إيقاف الحساب</button>`}`);
  m.addEventListener('click', async e => { if (e.target.closest('[data-ok]')) { const name = $('#uN').value.trim(), phone = $('#uP').value.trim(), shift = { start: $('#uS').value, end: $('#uE').value }; if (!name || !phone) return toast('أكمل الحقول المطلوبة', 'bad');
      if (!isNew) { Object.assign(u, { name, phone, shift }); logA(`تعديل بيانات ${name}`); save(); m.remove(); toast('تم الحفظ', 'ok'); return renderDesk(); }
      const user = $('#uU').value.trim().toLowerCase(), pw = $('#uW').value; if (!USER_RE.test(user)) return toast('اسم المستخدم بالأحرف الإنكليزية والأرقام فقط (3 أحرف أو أكثر)', 'bad'); if (pw.length < 6) return toast('كلمة المرور 6 أحرف على الأقل', 'bad');
      const ob = e.target.closest('[data-ok]'); ob.disabled = true; STORE.createUser(user, pw, { name, phone, role: 'tech', shift }).then(() => { logA(`إضافة الفني ${name}`); save(); m.remove(); toast('تم إنشاء حساب الفني', 'ok'); renderDesk(); }).catch(x => { ob.disabled = false; toast(AUTH_ERR(x.code), 'bad'); }); }
    if (e.target.closest('[data-dedt]')) { m.remove(); dedSheet(u.id); }
    if (e.target.closest('[data-off]')) { if (!(await ask({ title: `إيقاف حساب ${esc(u.name)}`, text: 'لن يتمكن من تسجيل الدخول، وتبقى تذاكره وسجلاته محفوظة.', tone: 'bad', icon: 'alert', ok: 'إيقاف الحساب' }))) return; u.off = true; logA(`إيقاف حساب ${u.name}`); save(); m.remove(); renderDesk(); } }); }

/* الحضور */
function alertRow(a) { const u = U(a.tid); return `<div class="alrt">${ic('alert')}<div class="jx"><b>${esc(u.name)} ${a.type === 'locoff' ? 'أوقف خدمة الموقع' : esc(a.note)}</b><small>${dfmt(a.at)} · ${a.status === 'pending' ? 'هل تريد احتسابه غائبا؟' : (a.status === 'absent' ? 'احتسب غيابا' : 'تم تجاوزه') + (a.by ? ' بواسطة ' + esc(U(a.by).name) : '')}</small></div>${a.status === 'pending' && can('att') ? `<div class="acts"><button class="btn dan sm" data-al="${a.id}|absent">نعم، غياب</button><button class="btn sec sm" data-al="${a.id}|excused">لا</button></div>` : a.status === 'pending' ? '<span class="bdg prog">بانتظار المدير</span>' : `<div class="acts"><span class="bdg ${a.status === 'absent' ? 'urg' : 'closed'}">${a.status === 'absent' ? 'غياب' : 'متجاوز'}</span>${can('att') ? `<button class="btn sec sm" data-alundo="${a.id}">${ic('back')}تراجع</button>` : ''}</div>`}</div>`; }
/* سجل الحضور والغياب لشهر كامل */
let ALT = '';
function attLog(D) { const mk = D.slice(0, 7), today = dayKey(Date.now()), [Y, M] = mk.split('-').map(Number), last = mk === today.slice(0, 7) ? +today.slice(8) : new Date(Y, M, 0).getDate(), L = [];
  techs().filter(u => !ALT || u.id === ALT).forEach(u => { const sh = u.shift || { start: '09:00', end: '17:00' }, [h, mi] = sh.start.split(':').map(Number);
    for (let d = last; d >= 1; d--) { const day = `${mk}-${String(d).padStart(2, '0')}`, dt = new Date(Y, M - 1, d), a = DB.att.find(x => x.tid === u.id && x.day === day), ab = DB.alerts.find(x => x.tid === u.id && x.status === 'absent' && dayKey(x.at) === day);
      if (!a && !ab && day === today) continue;
      const late = a && a.in && new Date(a.in.at).getHours() * 60 + new Date(a.in.at).getMinutes() > h * 60 + mi + 10;
      const st = ab ? ['urg', 'غياب'] : !a ? ['closed', 'لم يسجل حضورا'] : late ? ['prog', 'حاضر · متأخر'] : ['res', 'حاضر'];
      L.push({ day, u, a, st, ab }); } });
  L.sort((x, y) => y.day.localeCompare(x.day) || x.u.name.localeCompare(y.u.name, 'ar'));
  const cnt = k => L.filter(r => r.st[1].startsWith(k)).length;
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>سجل الحضور والغياب · ${MON[M - 1]} ${Y}</h3><span class="sp"></span><select class="inp" id="atT" style="width:auto;height:38px"><option value="">كل الفنيين</option>${techs().map(u => `<option value="${u.id}" ${ALT === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
   <div class="att-sum"><span><b class="num">${cnt('حاضر')}</b>حضور</span><span><b class="num" style="color:var(--warn)">${cnt('حاضر · متأخر')}</b>تأخير</span><span><b class="num" style="color:var(--bad)">${cnt('غياب')}</b>غياب</span><span><b class="num" style="color:var(--mute)">${cnt('لم يسجل')}</b>بلا تسجيل</span></div>
   ${L.length ? `<div class="tw"><table class="tbl"><thead><tr><th>التاريخ</th><th>الفني</th><th>الحضور</th><th>الانصراف</th><th>المدة</th><th>الحالة</th><th></th></tr></thead><tbody>${L.map(r => `<tr><td>${DAYS[new Date(r.day).getDay()]} <span class="num">${r.day.slice(8)}/${r.day.slice(5, 7)}</span></td><td>${esc(r.u.name)}</td><td>${r.a && r.a.in ? hm(r.a.in.at) : '—'}</td><td>${r.a && r.a.out ? hm(r.a.out.at) : r.a && r.a.in ? '—' : '—'}</td><td>${r.a && r.a.in ? durTxt(attDur(r.a)) : '—'}${(() => { const k = dayShort(r.a, techStats(r.u.id).shiftMin); return k >= 1 ? ` <small class="short">نقص ${durTxt(k * 6e4)}</small>` : ''; })()}</td><td><span class="bdg ${r.st[0]}">${r.st[1]}</span></td><td>${r.ab && can('att') ? `<button class="btn sec sm" data-alundo="${r.ab.id}">${ic('back')}تراجع</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد سجلات لهذا الشهر.</div>'}</div>`; }
/* دوام الشهر لكل فني: أيام الحضور وساعاته وما تعادله من أيام */
/* صفحة الحضور: قسم اليوم وقسم الشهر، والتفاصيل في لوحة الفني */
let ATV = 'day', ATM = monthKey(Date.now());
const shiftOf = u => u.shift || { start: '09:00', end: '17:00' };
const lateMin = (u, a) => { if (!a || !a.in) return 0; const [h, mi] = shiftOf(u).start.split(':').map(Number), d = new Date(a.in.at), m = d.getHours() * 60 + d.getMinutes() - (h * 60 + mi); return m > 10 ? m : 0; };
function attState(u, a, D, today) { const ab = DB.alerts.find(x => x.tid === u.id && x.status === 'absent' && dayKey(x.at) === D);
  if (ab) return ['bad', 'غائب']; if (!a || !a.in) return D === today ? ['mute', 'لم يحضر'] : ['bad', 'لم يحضر'];
  if (!a.out && D === today) { const l = lateMin(u, a); return l ? ['warn', `بالدوام · متأخر ${durTxt(l * 6e4)}`] : ['ok', 'بالدوام']; }
  return ['mute', 'انصرف']; }
function attDay(D) { const today = dayKey(Date.now()), R = techs().map(u => { const a = DB.att.find(x => x.tid === u.id && x.day === D); return { u, a, st: attState(u, a, D, today) }; });
  const n = f => R.filter(f).length, on = n(r => r.a && r.a.in && !r.a.out), out = n(r => r.a && r.a.out), late = n(r => lateMin(r.u, r.a)), no = n(r => !r.a || !r.a.in);
  return `<div class="at-k"><div><small>بالدوام</small><b class="num">${on}</b></div><div><small>انصرفوا</small><b class="num">${out}</b></div><div><small>متأخرين</small><b class="num" style="color:var(--warn)">${late}</b></div><div><small>لم يحضروا</small><b class="num" style="color:var(--bad)">${no}</b></div></div>
  <div class="card at-list">${R.length ? R.map(({ u, a, st }) => { const sm = techStats(u.id).shiftMin, dur = a && a.in ? attDur(a) : 0, short = a && a.out && dur / 6e4 < sm - 0.5;
    return `<button class="at-row" data-attu="${u.id}" data-attm="${D.slice(0, 7)}"><span class="av">${esc(initials(u.name))}</span><span class="at-n"><b>${esc(u.name)}</b>${D === today ? presTag(u.id) : `<small>${t12(shiftOf(u).start)} - ${t12(shiftOf(u).end)}</small>`}</span><span class="at-st ${st[0]}">${st[1]}</span><span class="at-t num">${a && a.in ? `${hm(a.in.at)} ← ${a.out ? hm(a.out.at) : D === today ? 'الآن' : '—'}` : '—'}</span><span class="at-d num ${short ? 'sh' : ''}">${dur ? durTxt(dur) : '—'}</span>${ic('chev')}</button>`; }).join('') : '<div class="empty">لا يوجد فنيون.</div>'}</div>`; }
function attMonthTbl(mk) { const R = techs().map(u => [u, techStats(u.id, mk)]), T = R.reduce((t, [, s]) => ({ d: t.d + s.days, w: t.w + s.workMin, sh: t.sh + s.shortMin, ab: t.ab + s.absent }), { d: 0, w: 0, sh: 0, ab: 0 });
  return `<div class="card">${R.length ? `<div class="tw"><table class="tbl at-mo"><thead><tr><th>الفني</th><th>داوم</th><th>الساعات</th><th>النقص</th><th>الغياب</th><th></th></tr></thead><tbody>${R.map(([u, s]) => `<tr data-attu="${u.id}" data-attm="${mk}"><td><span class="tech"><span class="av">${esc(initials(u.name))}</span><b>${esc(u.name)}</b></span></td><td><b class="num">${s.days}</b> يوم</td><td class="num">${hrs(s.workMin)}</td><td>${s.shortMin >= 1 ? `<b class="num" style="color:var(--bad)">${hrs(s.shortMin)}</b> س` : '<span class="num" style="color:var(--faint)">0</span>'}</td><td class="num" style="color:${s.absent ? 'var(--bad)' : 'var(--faint)'}">${s.absent}</td><td class="at-go">${ic('chev')}</td></tr>`).join('')}</tbody>${R.length > 1 ? `<tfoot><tr><td><b>المجموع</b></td><td><b class="num">${T.d}</b> يوم</td><td class="num">${hrs(T.w)}</td><td><b class="num" style="color:var(--bad)">${hrs(T.sh)}</b> س</td><td class="num">${T.ab}</td><td></td></tr></tfoot>` : ''}</table></div>` : '<div class="empty">لا يوجد فنيون.</div>'}</div>`; }
function attDrawer(tid, mk) { const u = U(tid), s = techStats(tid, mk), L = attRows(mk, tid), sh = shiftOf(u);
  const d = document.createElement('div'); d.className = 'drw-wrap'; d.innerHTML = `<div class="drw k4"><div class="drw-h"><button class="ib" data-dclose>${ic('x')}</button><span class="drw-ic">${ic('clock')}</span><h3>${esc(u.name)}</h3><p>دوام ${perName(mk)}<br>الشفت <span style="white-space:nowrap">${t12(sh.start)} - ${t12(sh.end)}</span></p>
    <div class="drw-s"><div><b class="num">${s.days}</b><small>أيام الحضور</small></div><div><b class="num">${hrs(s.workMin)}</b><small>ساعة دوام</small></div><div><b class="num">${hrs(s.shortMin)}</b><small>ساعة نقص</small></div><div><b class="num">${s.absent}</b><small>غياب</small></div></div></div>
    <div class="drw-b"><div class="sc-parts"><div><small>تعادل أيام دوام</small><b class="num">${dayEq(s)}<i> يوم</i></b></div><div><small>الإضافي</small><b class="num" style="color:var(--ok)">${hrs(s.extraMin)}<i> س</i></b></div><div><small>مرات التأخير</small><b class="num">${s.late}</b></div></div>
    <div class="tsec" style="margin:2px 2px 0"><h3 style="font-size:15px">الأيام</h3></div>
    ${L.length ? L.map(r => { const k = dayShort(r.a, s.shiftMin), dur = r.a && r.a.in ? attDur(r.a) / 6e4 : 0, ex = r.a && r.a.out ? dur - s.shiftMin : 0, l = lateMin(u, r.a), c = r.ab ? 'bad' : !r.a ? 'bad' : 'ok';
      return `<div class="at-day ${c}"><div class="at-dd"><b>${DAYS[new Date(r.day + 'T12:00').getDay()]}</b><small class="num">${r.day.slice(8)}/${r.day.slice(5, 7)}</small></div><div class="at-di">${r.a && r.a.in ? `<span class="num">${hm(r.a.in.at)} ← ${r.a.out ? hm(r.a.out.at) : '—'}</span><small>${durTxt(dur * 6e4)}${l ? ` · متأخر ${durTxt(l * 6e4)}` : ''}${k >= 1 ? ` · <i class="short">نقص ${durTxt(k * 6e4)}</i>` : ex >= 1 ? ` · <i style="color:var(--ok);font-style:normal">إضافي ${durTxt(ex * 6e4)}</i>` : ''}</small>` : `<span>${r.ab ? 'غائب' : 'لم يسجل حضورا'}</span>`}</div>${r.a && r.a.in ? `<button class="btn soft sm" data-trk="${r.day}">${ic('map')}التنقلات</button>` : ''}${r.ab && can('att') ? `<button class="btn sec sm" data-alundo="${r.ab.id}">${ic('back')}تراجع</button>` : ''}</div>`; }).join('') : `<div class="drw-empty">${ic('clock')}<b>لا توجد أيام</b><span>ما في سجلات لهذه الفترة.</span></div>`}</div></div>`;
  const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 220); };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dclose]')) return close(); if (e.target.closest('[data-alundo]')) setTimeout(close, 50); const tb = e.target.closest('[data-trk]'); if (tb) trailView(tid, tb.dataset.trk); });
  document.body.appendChild(d); }
function pAtt(el) { if (ATV === 'month') needPer(ATM); else if (SUBD) needPer(SUBD + '~' + SUBD); const today = dayKey(Date.now()), D = SUBD || today, pend = DB.alerts.filter(a => a.status === 'pending');
  el.innerHTML = `<div class="ph"><div><h2>الحضور والانصراف</h2></div><span class="sp"></span><div class="seg">${[['day', 'اليوم'], ['month', 'الشهر']].map(([k, n]) => `<button data-atv="${k}" class="${ATV === k ? 'on' : ''}">${n}</button>`).join('')}</div>${ATV === 'day' ? `<div class="chips at-q">${[['اليوم', today], ['أمس', dayKey(Date.now() - 864e5)]].map(([n, v]) => `<button class="chip ${D === v ? 'on' : ''}" data-atq="${v}">${n}</button>`).join('')}<button class="chip" data-atq="w7">آخر 7 أيام</button></div><input class="inp num" type="date" id="atD" value="${D}" max="${today}" style="width:auto">` : perPick('atP', ATM)}</div>
  ${pend.length ? `<div class="card" style="margin-bottom:16px"><div class="card-h"><h3>تنبيهات خدمة الموقع</h3></div>${pend.sort((a, b) => b.at - a.at).map(alertRow).join('')}</div>` : ''}
  ${ATV === 'day' ? attDay(D) : attMonthTbl(ATM)}`;
  el.querySelectorAll('[data-atv]').forEach(b => b.onclick = () => { ATV = b.dataset.atv; if (ATV === 'month' && SUBD && !isRange(ATM)) ATM = SUBD.slice(0, 7); pAtt(el); });
  el.querySelectorAll('[data-atq]').forEach(b => b.onclick = () => { const v = b.dataset.atq; if (v === 'w7') { ATV = 'month'; PERC.delete('atP'); ATM = dayKey(Date.now() - 6 * 864e5) + '~' + today; } else SUBD = v === today ? null : v; pAtt(el); });
  const dI = $('#atD'); if (dI) dI.onchange = e => { SUBD = e.target.value || null; pAtt(el); }; perBind(el, 'atP', v => { ATM = v; pAtt(el); });
  el.querySelectorAll('[data-attu]').forEach(r => r.onclick = () => attDrawer(r.dataset.attu, r.dataset.attm)); }
let SUBD = null;

/* التقارير */
let REPM = monthKey(Date.now());
function pRep(el) { needPer(REPM); STORE.need('mov'); const rows = techs().map(u => [u, techStats(u.id, REPM)]), tot = rows.reduce((a, [, s]) => ({ c: a.c + s.closed, v: a.v + s.visits, d: a.d + s.ded, n: a.n + s.net, w: a.w + s.workMin, x: a.x + s.extraMin }), { c: 0, v: 0, d: 0, n: 0, w: 0, x: 0 });
  const months = []; for (let i = 0; i < 6; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push(monthKey(d.getTime())); }
  const T = DB.tickets.filter(t => inPer(t.at, REPM)), byF = {}; T.forEach(t => byF[t.fault] = (byF[t.fault] || 0) + 1); const fmx = Math.max(1, ...Object.values(byF));
  el.innerHTML = `<div class="ph"><div><h2>التقارير</h2></div><span class="sp"></span>${perPick('rpP', REPM)}<button class="btn grad" data-act="repview">${ic('eye')}معاينة وتصدير</button></div>
  <div class="kpis"><div class="card kpi k3"><div class="t">تذاكر مغلقة${ic('ck')}</div><b class="num">${tot.c}</b><small>${tot.v} زيارة ميدانية</small></div><div class="card kpi k1"><div class="t">تذاكر جديدة${ic('tk')}</div><b class="num">${T.length}</b><small>فتحت خلال الفترة</small></div><div class="card kpi k2"><div class="t">ساعات الدوام${ic('clock')}</div><b class="num">${Math.round(tot.w / 60)}</b><small>منها <span class="num">${Math.round(tot.x / 60)}</span> ساعة إضافية</small></div><div class="card kpi k4"><div class="t">الخصومات${ic('minus')}</div><b class="num">${tot.d}</b><small>تذكرة مخصومة</small></div></div>
  <div class="cols"><div class="card"><div class="card-h"><h3>ملخص الفنيين · ${perName(REPM)}</h3></div><div class="tw"><table class="tbl"><thead><tr><th>الفني</th><th>مغلقة</th><th>خصم</th><th>الصافي</th><th>أيام الحضور</th><th>تأخير</th><th>غياب</th><th>ساعات</th><th>تعادل أيام</th><th>إضافي</th><th>نقص</th></tr></thead><tbody>${rows.map(([u, s]) => `<tr data-tech="${u.id}"><td>${esc(u.name)}</td><td class="num">${s.closed}</td><td class="num" style="color:var(--bad)">${s.ded || 0}</td><td><b class="num" style="color:var(--brand)">${s.net}</b></td><td class="num">${s.days}</td><td class="num">${s.late}</td><td class="num">${s.absent}</td><td class="num">${(s.workMin / 60).toFixed(1)}</td><td class="num">${dayEq(s)}</td><td class="num" style="color:var(--ok)">${(s.extraMin / 60).toFixed(1)}</td><td class="num" style="color:var(--bad)">${hrs(s.shortMin)}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card"><div class="card-h"><h3>مواضع الأعطال</h3><small>${T.length} تذكرة</small></div><div class="card-b"><div class="bars">${Object.entries(FAULT).map(([k, [n]]) => `<div class="br"><span>${n}</span><div class="trk"><i style="width:${(byF[k] || 0) / fmx * 100}%"></i></div><b class="num">${byF[k] || 0}</b></div>`).join('')}</div></div></div></div>`;
  perBind(el, 'rpP', v => { REPM = v; pRep(el); }); }
function csv(name, rows) { const s = '﻿' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }

/* الإعدادات */
function pSet(el) { const s = DB.settings;
  el.innerHTML = `<div class="ph"><div><h2>الإعدادات</h2></div></div>
  ${can('set') ? `  <div class="cols"><div class="card"><div class="card-h"><h3>موقع المكتب</h3>${s.office.set ? '<span class="bdg res">محدد</span>' : '<span class="bdg prog">غير محدد</span>'}</div><div class="card-b" style="display:flex;flex-direction:column;gap:12px">
   <div class="grid3"><div class="fld"><label>خط العرض</label><input class="inp num" id="sLa" value="${s.office.lat}" dir="ltr"></div><div class="fld"><label>خط الطول</label><input class="inp num" id="sLo" value="${s.office.lng}" dir="ltr"></div><div class="fld"><label>نصف القطر (متر)</label><input class="inp num" id="sR" type="number" value="${s.office.radius}" dir="ltr"></div></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn grad" data-act="pickmap">${ic('map')}تحديد على الخريطة</button><button class="btn soft" data-act="here">${ic('pin')}استخدام موقعي الحالي</button><a class="btn sec" href="${mapUrl(s.office)}" target="_blank" rel="noopener">${ic('map')}عرض على الخريطة</a><button class="btn grad" data-act="saveset">حفظ</button></div></div></div>
   <div class="card"><div class="card-h"><h3>التذاكر</h3></div><div class="card-b" style="display:flex;flex-direction:column;gap:12px"><div class="fld"><label>تنبيه التكرار: احتساب التذاكر خلال آخر (يوم)</label><input class="inp num" id="sRp" type="number" value="${s.repeatDays}" dir="ltr"></div><button class="btn grad" data-act="saveset" style="align-self:flex-start">حفظ</button></div></div></div>
   <div class="card" style="margin-top:18px"><div class="card-h"><h3>تعليمات وقوانين العمل</h3></div><div class="card-b" style="display:flex;flex-direction:column;gap:10px"><textarea class="inp" id="sRules" rows="9" placeholder="اكتب كل تعليمة في سطر مستقل، مثال:&#10;# الحضور&#10;تسجيل الحضور من داخل المكتب قبل بداية الدوام بخمس دقائق&#10;عدم إيقاف خدمة الموقع طوال الدوام&#10;# الزيارات&#10;إرفاق صورة واضحة للعمل بعد كل إصلاح" ${can('set') ? '' : 'disabled'}>${esc((s.rules || {}).text || '')}</textarea><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="hint">السطر الذي يبدأ بـ # يصبح عنوانا لقسم.${(s.rules || {}).at ? ' آخر تحديث: ' + dfmt(s.rules.at) : ''}</span><span class="sp" style="flex:1"></span>${can('set') ? `<button class="btn grad" data-act="saverules">${ic('ck')}حفظ ونشر للفنيين</button>` : ''}</div></div></div>` : ''}
  ${can('set') ? zoneSetCard() : ''}${can('mats') ? matsCard() : ''}${isAdmin() ? (DEVMODE ? pushSetCard() : '') + storeCard() + backupCard() + resetCard() : ''}
  ${isAdmin() ? `<div class="card" style="margin-top:18px"><div class="card-h"><h3>حسابات المكتب</h3><span class="sp"></span><button class="btn soft sm" data-act="addoffice">${ic('plus')}إضافة موظف</button></div><div class="tw"><table class="tbl"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الصلاحية</th><th></th></tr></thead><tbody>${DB.users.filter(u => u.role !== 'tech').map(u => `<tr><td>${esc(u.name)}${u.off ? ' <span class="bdg closed">موقوف</span>' : ''}</td><td dir="ltr" style="text-align:right">${esc(u.user)}</td><td>${u.role === 'admin' ? '<span class="bdg open">مدير</span>' : `موظف مكتب${(() => { const n = PERMS.filter(([k]) => u.perms && u.perms[k]).length; return n ? ` <small class="hint">· ${n} صلاحيات</small>` : ''; })()}`}</td><td>${u.id !== ME.id ? `<div class="u-act"><button class="btn soft sm" data-uedit="${u.id}">${ic('edit')}الصلاحيات</button><button class="btn sec sm" data-uoff="${u.id}">${u.off ? 'تفعيل' : 'إيقاف'}</button></div>` : ''}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
  ${isAdmin() ? `<div class="card" style="margin-top:18px" id="logC">${logCard()}</div>` : ''}
  <div class="card" style="margin-top:18px"><div class="card-h"><h3>حسابي</h3></div><div class="card-b" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="hint">اسم المستخدم: <b dir="ltr">${esc(ME.user)}</b></span><span class="sp"></span><button class="btn soft sm" data-act="pass">${ic('lock')}تغيير كلمة المرور</button></div></div>`; logBind(); }
/* سجل النشاطات مع فلتر الفترة والمستخدم */
let LGP = '', LGU = '';
function logCard() { const t = dayKey(Date.now()), P = LGP || t + '~' + t, L = DB.log.filter(l => inPer(l.at, P) && (!LGU || l.by === LGU)).sort((a, b) => b.at - a.at), users = [...new Set(DB.log.map(l => l.by))].map(U).filter(u => u && u.name);
  return `<div class="card-h lg-h"><h3>سجل النشاطات</h3><span class="bdg plain num">${L.length}</span><span class="sp"></span>${perPick('lgP', P)}<select class="inp" id="lgU" style="width:auto;height:36px"><option value="">كل المستخدمين</option>${users.map(u => `<option value="${u.id}" ${LGU === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
  ${L.length ? L.slice(0, 300).map(l => `<div class="lrow"><span>${esc(l.text)}</span><span class="sp"></span><small class="hint">${esc(U(l.by).name)} · ${dfmt(l.at)}</small></div>`).join('') + (L.length > 300 ? `<div class="empty">يظهر أحدث 300 نشاط من ${L.length}</div>` : '') : '<div class="empty">لا توجد نشاطات في هذه الفترة.</div>'}`; }
function logBind() { const c = $('#logC'); if (!c) return; const re = () => { c.innerHTML = logCard(); logBind(); };
  perBind(c, 'lgP', v => { LGP = v; re(); }); const u = c.querySelector('#lgU'); if (u) u.onchange = e => { LGU = e.target.value; re(); }; }

/* نوافذ */
function modal(title, body, foot, wide) { const m = document.createElement('div'); m.className = 'mdl'; m.innerHTML = `<div class="mbox ${wide ? 'wide' : ''}"><div class="mh"><h3>${title}</h3><button class="ib" data-close>${ic('x')}</button></div><div class="mb">${body}</div>${foot ? `<div class="mf">${foot}</div>` : ''}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); }); document.body.appendChild(m); return m; }

/* الأحداث العامة لواجهة المكتب */
document.addEventListener('click', async e => { if (!ME || ME.role === 'tech') return; const q = s => e.target.closest(s); let b;
  if (e.target.closest('.dlg')) return;
  if ((e.target.closest('.mdl') || e.target.closest('.drw')) && !e.target.closest('[data-tk]')) return;
  if ((b = q('[data-kpi]'))) return kpiPanel(b.dataset.kpi);
  if ((b = q('[data-pg]'))) return go(b.dataset.pg);
  if ((b = q('[data-postk]'))) { e.stopPropagation(); return postTicket(b.dataset.postk); }
  if ((b = q('[data-allpost]'))) return postView(null);
  if ((b = q('[data-tk]'))) return ticketView(b.dataset.tk);
  if ((b = q('[data-tst]'))) { TF.st = b.dataset.tst; return renderPage(); }
  if ((b = q('[data-tech]'))) return techPanel(b.dataset.tech);
  if ((b = q('[data-al]'))) { const [id, st] = b.dataset.al.split('|'), a = DB.alerts.find(x => x.id === id); if (a) { a.status = st; a.by = ME.id; logA(`${st === 'absent' ? 'احتساب غياب' : 'تجاوز تنبيه'} ${U(a.tid).name}`); save(); toast(st === 'absent' ? 'احتسب غيابا' : 'تم تجاوز التنبيه'); renderDesk(); } return; }
  if ((b = q('[data-post]'))) return postView(b.dataset.post);
  if ((b = q('[data-annnew]'))) return annSheet();
  if ((b = q('[data-wkf]'))) { WKF = b.dataset.wkf; return renderDesk(); }
  if ((b = q('[data-wkv]'))) { WKV = b.dataset.wkv; WKS = 'open'; return renderDesk(); }
  if ((b = q('[data-wks]'))) { WKS = b.dataset.wks; return renderDesk(); }
  if ((b = q('[data-cmpdone]'))) return cmpDone(b.dataset.cmpdone);
  if ((b = q('[data-cdone]'))) return callDone(b.dataset.cdone);
  if ((b = q('[data-subbuild]'))) return subBuild();
  if ((b = q('tr[data-sub]'))) return subView(b.dataset.sub);
  if ((b = q('[data-anv]'))) return annDetail(b.dataset.anv);
  if ((b = q('[data-mv]'))) return movSheet(b.dataset.mv, b.dataset.mt || '');
  if ((b = q('[data-cart]'))) return cartSheet(b.dataset.cart, b.dataset.mt || '');
  if ((b = q('[data-mvin]'))) return inSheet(b.dataset.mvin);
  if (q('[data-prices]')) return priceSheet();
  if ((b = q('[data-older]'))) { b.disabled = true; b.textContent = 'جار التحميل…'; await STORE.hist(0); renderDesk(); return; }
  if ((b = q('[data-pay]'))) return paySheet(b.dataset.pay);
  if ((b = q('[data-paydel]'))) { const p = DB.pay.find(x => x.id === b.dataset.paydel); if (!p || !(await ask({ title: 'حذف التسديد', text: `سيرجع مبلغ ${fmtN(p.amt)} د.ع إلى ذمة ${esc(U(p.tid).name)}.`, tone: 'bad', icon: 'trash', ok: 'حذف' }))) return; DB.pay = DB.pay.filter(x => x !== p); logA(`حذف تسديد ${fmtN(p.amt)} د.ع من ${U(p.tid).name}`); save(); renderDesk(); return; }
  if (q('[data-finrep]')) return repView('pay');
  if (q('[data-annme]')) return annList();
  if (q('[data-lowset]')) return lowSheet();
  if ((b = q('[data-mvdel]'))) { const v = DB.mov.find(x => x.id === b.dataset.mvdel); if (!v || !(await ask({ title: 'حذف الحركة', text: `${KIND[v.kind][0]} ${MAT(v.mat).name} ${nf(v.qty)} ${MAT(v.mat).unit} · ${esc(U(v.tid).name)}`, tone: 'bad', icon: 'trash', ok: 'حذف' }))) return; DB.mov = DB.mov.filter(x => x !== v); logA('حذف حركة مواد'); save(); return renderDesk(); }
  if ((b = q('[data-matdel]'))) return matDel(b.dataset.matdel);
  if ((b = q('[data-matedit]'))) return matSheet(MATS().find(x => x.id === b.dataset.matedit));
  if ((b = q('[data-avf]'))) { AVF = b.dataset.avf; AVX = false; return renderDesk(); }
  if ((b = q('[data-avx]'))) { AVX = !AVX; return renderDesk(); }
  if ((b = q('[data-alundo]'))) { const a = DB.alerts.find(x => x.id === b.dataset.alundo); if (!a) return; if (!(await ask({ title: 'التراجع عن القرار', text: `سيعود تنبيه ${esc(U(a.tid).name)} إلى «بانتظار القرار»${a.status === 'absent' ? ' ويلغى احتساب الغياب' : ''}.`, tone: 'warn', icon: 'back', ok: 'تراجع' }))) return;
    logA(`تراجع عن ${a.status === 'absent' ? 'احتساب غياب' : 'تجاوز تنبيه'} ${U(a.tid).name}`); a.status = 'pending'; delete a.by; save(); toast('تم التراجع'); return renderDesk(); }
  if ((b = q('[data-trv]'))) return trailView(b.dataset.trv, dayKey(Date.now()));
  if ((b = q('[data-uedit]'))) return accSheet(U(b.dataset.uedit));
  if ((b = q('[data-uoff]'))) { const u = U(b.dataset.uoff); if (!u.id) return; u.off = !u.off; logA(`${u.off ? 'إيقاف' : 'تفعيل'} حساب ${u.name}`); save(); return renderDesk(); }
  if ((b = q('[data-dded]'))) { if (!(await ask({ title: 'إلغاء الخصم', text: 'ستعود التذاكر المخصومة إلى رصيد الفني.', tone: 'warn', icon: 'alert', ok: 'إلغاء الخصم', cancel: 'رجوع' }))) return; DB.ded = DB.ded.filter(d => d.id !== b.dataset.dded); save(); return renderDesk(); }
  if ((b = q('[data-act]'))) { const a = b.dataset.act;
    if (a === 'theme') { toggleTheme(); renderDesk(); } if (a === 'logout') logout(); if (a === 'newt') newTicket(); if (a === 'call') callSheet(); if (a === 'ded') dedSheet(); if (a === 'addtech') techSheet();
    if (a === 'menu') { $('#desk').classList.add('navopen'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = () => { $('#desk').classList.remove('navopen'); s.remove(); }; document.body.appendChild(s); }
    if (a === 'csv') csv('tickets.csv', [['الرقم', 'التاريخ', 'المشترك', 'الهاتف', 'اليوزر', 'السيريال', 'المنطقة', 'العطل', 'الموضع', 'الأولوية', 'الفني', 'الحالة', 'تاريخ الإغلاق', 'الزيارات'], ...DB.tickets.map(t => [t.no, dfmt(t.at), t.sub.name, t.sub.phone, t.sub.user, t.sub.serial, t.sub.area, t.type, FAULT[t.fault][0], t.prio === 'urgent' ? 'عاجلة' : 'عادية', U(t.techId).name, STATUS[t.status][0], t.closedAt ? dfmt(t.closedAt) : '', t.updates.filter(u => u.kind === 'arr').length])]);
    if (a === 'repcsv') csv(`report-${REPM.replace('~', '_')}.csv`, [['الفني', 'مغلقة', 'زيارات', 'خصم', 'الصافي', 'أيام الحضور', 'تأخير', 'غياب', 'ساعات الدوام', 'تعادل أيام دوام', 'ساعات إضافية', 'نقص الساعات'], ...techs().map(u => { const s = techStats(u.id, REPM); return [u.name, s.closed, s.visits, s.ded, s.net, s.days, s.late, s.absent, (s.workMin / 60).toFixed(1), dayEq(s), (s.extraMin / 60).toFixed(1), hrs(s.shortMin)]; })]);
    if (a === 'print') window.print();
    if (a === 'repview') repView('techs');
    if (a === 'here') { if (!navigator.geolocation) return toast('المتصفح لا يدعم تحديد الموقع', 'bad'); toast('جار تحديد الموقع…'); navigator.geolocation.getCurrentPosition(p => { $('#sLa').value = p.coords.latitude.toFixed(6); $('#sLo').value = p.coords.longitude.toFixed(6); toast('تم تحديد موقعك، اضغط حفظ', 'ok'); }, () => toast('تعذر تحديد الموقع، تأكد من السماح بالوصول', 'bad'), { enableHighAccuracy: true, timeout: 15000 }); }
    if (a === 'saveset') { const s = DB.settings; if ($('#sLa')) { s.office = { lat: +$('#sLa').value, lng: +$('#sLo').value, radius: +$('#sR').value || 150, set: true }; } if ($('#sRp')) s.repeatDays = +$('#sRp').value || 30; logA('تعديل الإعدادات'); save(); toast('تم حفظ الإعدادات', 'ok'); }
    if (a === 'addoffice') officeSheet();
    if (a === 'resetall') return resetAll();
    if (a === 'zonepick') zonePicker(z => { DB.settings.zone = z; logA(`تحديد منطقة العمل${z.name ? ': ' + z.name : ''}`); save(); toast('تم حفظ منطقة العمل', 'ok'); renderDesk(); });
    if (a === 'zonetog') { const z = DB.settings.zone; z.on = z.on === false; logA(`${z.on ? 'تشغيل' : 'إيقاف'} تنبيه منطقة العمل`); save(); renderDesk(); }
    if (a === 'zonedel') { if (!(await ask({ title: 'حذف منطقة العمل', text: 'سيتوقف تنبيه خروج الفنيين من المنطقة.', tone: 'bad', ok: 'حذف' }))) return; DB.settings.zone = null; logA('حذف منطقة العمل'); save(); renderDesk(); }
    if (a === 'pushsave') { DB.settings.push = { vapid: $('#pV').value.trim(), worker: $('#pW').value.trim().replace(/\/$/, '') }; save(); toast('حفظت إعدادات الإشعارات', 'ok'); renderDesk(); }
    if (a === 'pushtest') { const r = await notify([ME.id], 'صدى الوتد', 'هذا إشعار تجربة، الإشعارات شغالة', './', 'test', true); toast(r && r.sent ? 'أرسل الإشعار، تفقد الموبايل' : 'ما وصل الإشعار: ' + (r && r.error || 'تحقق من رابط Worker'), r && r.sent ? 'ok' : 'bad'); }
    if (a === 'lrsend') lrSend(); if (a === 'pass') passSheet(); if (a === 'phclean') phClean();
    if (a === 'backup') doBackup();
    if (a === 'matadd') matSheet();
    if (a === 'restore') $('#rsF').click();
    if (a === 'side') { const c = $('#desk').classList.toggle('col'); try { localStorage.setItem('sat_side', c ? '1' : '0'); } catch (x) { } }
    if (a === 'saverules') { const t = $('#sRules').value.trim(); DB.settings.rules = { text: t, at: Date.now(), by: ME.id }; logA('تحديث تعليمات العمل'); save(); toast(t ? 'نشرت التعليمات للفنيين' : 'حذفت التعليمات', 'ok'); }
    if (a === 'pickmap') officePicker(p => { DB.settings.office = { lat: p.lat, lng: p.lng, radius: p.radius, set: true }; logA('تحديد موقع المكتب على الخريطة'); save(); toast('تم حفظ موقع المكتب', 'ok'); renderDesk(); }); } });
function permBox(p, hide) { return `<div class="fld perm-b" ${hide ? 'hidden' : ''}><label>صلاحيات الموظف</label><div class="perm-l">${PERMS.map(([k, n]) => `<label class="perm-i"><input type="checkbox" data-perm="${k}" ${p[k] ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></div>`; }
const permRead = m => { const o = {}; m.querySelectorAll('[data-perm]').forEach(c => { if (c.checked) o[c.dataset.perm] = true; }); return o; };
function roleSeg(m) { m.querySelectorAll('#oR [data-r]').forEach(b => b.onclick = () => { m.querySelectorAll('#oR [data-r]').forEach(x => x.classList.toggle('on', x === b)); m.querySelector('.perm-b').hidden = b.dataset.r === 'admin'; }); }
function accSheet(u) { if (!u || !u.id || u.id === ME.id) return;
  const m = modal(esc(u.name), `<div class="fld"><label>نوع الحساب</label><div class="seg" id="oR"><button data-r="office" class="${u.role !== 'admin' ? 'on' : ''}">موظف مكتب</button><button data-r="admin" class="${u.role === 'admin' ? 'on' : ''}">مدير</button></div></div>${permBox(u.perms || {}, u.role === 'admin')}`,
    `<button class="btn grad" data-ok>${ic('ck')}حفظ</button><button class="btn sec" data-close>إلغاء</button>`); roleSeg(m);
  m.querySelector('[data-ok]').onclick = () => { const r = m.querySelector('#oR .on').dataset.r; u.role = r; u.perms = r === 'admin' ? {} : permRead(m); logA(`تعديل صلاحيات ${u.name}: ${r === 'admin' ? 'مدير' : 'موظف مكتب'}`); save(); m.remove(); toast('حفظت الصلاحيات', 'ok'); renderDesk(); }; }
function officeSheet() { const m = modal('إضافة حساب مكتب', `<div class="fld"><label>الاسم <i>*</i></label><input class="inp" id="oN"></div><div class="grid2"><div class="fld"><label>اسم المستخدم (إنكليزي) <i>*</i></label><input class="inp" id="oU" dir="ltr" autocapitalize="off"></div><div class="fld"><label>كلمة المرور <i>*</i></label><input class="inp" id="oW" placeholder="6 أحرف على الأقل"></div></div><div class="fld"><label>نوع الحساب</label><div class="seg" id="oR"><button data-r="office" class="on">موظف مكتب</button><button data-r="admin">مدير</button></div></div>${permBox({})}`, `<button class="btn grad" data-ok>إنشاء الحساب</button><button class="btn sec" data-close>إلغاء</button>`); roleSeg(m);
  m.querySelector('[data-ok]').onclick = e => { const n = $('#oN').value.trim(), us = $('#oU').value.trim().toLowerCase(), pw = $('#oW').value, role = m.querySelector('#oR .on').dataset.r; if (!n) return toast('اكتب الاسم', 'bad'); if (!USER_RE.test(us)) return toast('اسم المستخدم بالأحرف الإنكليزية والأرقام فقط', 'bad'); if (pw.length < 6) return toast('كلمة المرور 6 أحرف على الأقل', 'bad');
    e.target.disabled = true; STORE.createUser(us, pw, { name: n, phone: '', role, perms: role === 'admin' ? {} : permRead(m) }).then(() => { logA(`إضافة حساب ${n}`); save(); m.remove(); toast('تم إنشاء الحساب', 'ok'); renderDesk(); }).catch(x => { e.target.disabled = false; toast(AUTH_ERR(x.code), 'bad'); }); }; }

/* لوحات الفرز: عند الضغط على أي بطاقة في لوحة المتابعة */
const STAGES = ['فتحت', 'زيارة', 'حلت', 'أغلقت'];
function stageOf(t) { if (t.status === 'closed') return 3; if (t.status === 'res') return 2; if (t.updates.some(u => u.kind === 'arr')) return 1; return 0; }
function tCard(t) { const st = stageOf(t), u = U(t.techId), age = tDur(t);
  return `<button class="tcard ${t.prio === 'urgent' ? 'urg' : ''}" data-tk="${t.id}"><div class="tc-top"><span class="tno num">#${t.no}</span><span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span>${t.prio === 'urgent' ? '<span class="bdg urg plain">عاجلة</span>' : ''}${isPost(t) ? `<span class="bdg pst" data-postk="${t.id}">${ic('clock')}مؤجلة</span>` : ''}${reopBdg(t)}<span class="sp"></span><span class="tc-age">${ic('clock')}${t.status === 'closed' ? 'خلال ' + durTxt(age) : since(t.at)}</span></div>
   <div class="tc-mid"><span class="tc-ic">${ic(FAULT[t.fault][1].slice(2))}</span><div class="jx"><b>${esc(t.sub.name)}</b><small>${esc(t.type)} · ${FAULT[t.fault][0]}</small></div>${t.rx ? `<span class="tc-sig num" style="color:${t.rx.a >= -22 ? 'var(--ok)' : t.rx.a >= -26 ? 'var(--warn)' : 'var(--bad)'}">${t.rx.a}<small>dBm</small></span>` : ''}</div>
   <div class="tc-meta"><span>${ic('pin')}${esc(t.sub.area)}</span><span class="num">${ic('call')}${esc(t.sub.phone)}</span></div>
   <div class="tc-steps">${STAGES.map((n, i) => `<span class="${i <= st ? 'on' : ''}"><i></i>${n}</span>`).join('')}</div>
   <div class="tc-foot">${t.techId ? `<span class="tech"><span class="av">${esc(initials(u.name))}</span>${esc(u.name)}</span>` : `<span class="tc-none">${ic('alert')}بدون فني مسند</span>`}<span class="sp"></span><span class="tc-go">التفاصيل ${ic('back')}</span></div></button>`; }
function kpiPanel(kind) { const T = DB.tickets, today = dayKey(Date.now()); let title, sub, icon, cls, list = '', stats = [];
  if (kind === 'duty') { const all = techs().map(u => [u, attToday(u.id)]), on = all.filter(([, a]) => a && a.in && !a.out);
    title = 'الفريق الفني في الدوام'; icon = 'users'; cls = 'k4'; sub = `${on.length} من أصل ${techs().length} فنيين`; stats = [['في الدوام', on.length], ['انتهى دوامهم', all.filter(([, a]) => a && a.out).length], ['لم يسجلوا', all.filter(([, a]) => !a).length]];
    list = all.sort((a, b) => (b[1] && b[1].in && !b[1].out ? 1 : 0) - (a[1] && a[1].in && !a[1].out ? 1 : 0)).map(([u, a]) => { const s = techStats(u.id), on = a && a.in && !a.out, act = T.filter(t => t.techId === u.id && t.status !== 'closed');
      return `<div class="pcard"><div class="pc-h"><span class="av lg">${esc(initials(u.name))}</span><div class="jx"><b>${esc(u.name)}</b>${presTag(u.id)}</div>${on ? '<span class="bdg res">في الدوام</span>' : a && a.out ? '<span class="bdg closed">انتهى دوامه</span>' : '<span class="bdg closed">لم يسجل</span>'}</div>
       <div class="pc-g"><div><small>الحضور</small><b class="num">${a && a.in ? hm(a.in.at) : '—'}</b></div><div><small>المدة</small><b class="num">${a && a.in ? durTxt(attDur(a)) : '—'}</b></div><div><small>تذاكر نشطة</small><b class="num">${act.length}</b></div><div><small>صافي الشهر</small><b class="num" style="color:var(--brand)">${s.net}</b></div></div>
       ${act.length ? `<div class="pc-t">${act.map(t => `<button data-tk="${t.id}"><span class="num">#${t.no}</span>${esc(t.sub.name)}<span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span></button>`).join('')}</div>` : ''}
       <div class="pc-f">${ic('clock')}الدوام <span>${t12((u.shift || {}).start || '09:00')} - ${t12((u.shift || {}).end || '17:00')}</span>${a && a.in && a.in.loc ? `<span class="sp"></span><a class="loc" href="${mapUrl(a.in.loc)}" target="_blank" rel="noopener">${ic('pin')}<span class="num">${Math.round(distM(a.in.loc, DB.settings.office))}</span> م من المكتب</a>` : ''}</div></div>`; }).join(''); }
  else { let L; if (kind === 'open') { L = T.filter(t => t.status === 'open'); title = 'التذاكر المفتوحة'; icon = 'tk'; cls = 'k1'; sub = 'بانتظار وصول الفني'; }
    else if (kind === 'prog') { L = T.filter(t => t.status === 'prog' || t.status === 'res'); title = 'قيد العمل'; icon = 'clock'; cls = 'k2'; sub = 'تذاكر يعمل عليها الفنيون أو بانتظار التأكيد'; }
    else { L = T.filter(t => t.closedAt && dayKey(t.closedAt) === today); title = 'أغلقت اليوم'; icon = 'ck'; cls = 'k3'; sub = 'تذاكر تم التأكد من حلها اليوم'; }
    L = L.sort((a, b) => (b.prio === 'urgent') - (a.prio === 'urgent') || (kind === 'closed' ? b.closedAt - a.closedAt : a.at - b.at));
    const oldest = L.length && kind !== 'closed' ? Math.min(...L.map(t => t.at)) : 0, avg = kind === 'closed' && L.length ? L.reduce((a, t) => a + tDur(t), 0) / L.length : 0;
    stats = kind === 'closed' ? [['عدد التذاكر', L.length], ['متوسط مدة الحل', L.length ? durTxt(avg) : '—'], ['بقراءة إشارة', L.filter(t => t.rx).length]] : [['المجموع', L.length], ['عاجلة', L.filter(t => t.prio === 'urgent').length], [kind === 'open' ? 'بدون فني' : 'بانتظار التأكيد', kind === 'open' ? L.filter(t => !t.techId).length : L.filter(t => t.status === 'res').length], ['الأقدم', oldest ? since(oldest).replace('منذ ', '') : '—']];
    list = L.length ? L.map(tCard).join('') : `<div class="drw-empty">${ic(icon)}<b>لا توجد تذاكر هنا</b><span>${kind === 'closed' ? 'لم تغلق أي تذكرة اليوم بعد.' : 'كل شيء تحت السيطرة.'}</span></div>`; }
  const d = document.createElement('div'); d.className = 'drw-wrap'; d.innerHTML = `<div class="drw ${cls}"><div class="drw-h"><button class="ib" data-dclose>${ic('x')}</button><span class="drw-ic">${ic(icon)}</span><h3>${title}</h3><p>${sub}</p>
    <div class="drw-s">${stats.map(([n, v]) => `<div><b class="num">${v}</b><small>${n}</small></div>`).join('')}</div></div><div class="drw-b">${list}</div>${kind === 'open' ? `<div class="drw-f"><button class="btn grad blk" data-act="newt">${ic('plus')}فتح تذكرة جديدة</button></div>` : ''}</div>`;
  const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 220); };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dclose]')) return close(); const pk = e.target.closest('[data-postk]'); if (pk) { e.stopPropagation(); return postTicket(pk.dataset.postk); } const tk = e.target.closest('[data-tk]'); if (tk) { e.stopPropagation(); ticketView(tk.dataset.tk); } if (e.target.closest('[data-act="newt"]')) { e.stopPropagation(); close(); newTicket(); } });
  document.body.appendChild(d); }

/* لوحة الفني: إحصائياته وسجل تذاكره */
function techPanel(tid) { const R = perf(TECHM), r = R.find(x => x.u.id === tid); if (!r) return; const u = r.u;
  const L = r.all.slice().sort((a, b) => b.at - a.at), cnt = k => L.filter(t => k === 'active' ? t.status !== 'closed' : t.status === 'closed').length;
  const d = document.createElement('div'); d.className = 'drw-wrap'; d.innerHTML = `<div class="drw k4"><div class="drw-h"><button class="ib" data-dclose>${ic('x')}</button><span class="drw-ic">${ic('user')}</span><h3>${esc(u.name)} <small style="font-size:14px;opacity:.85">· المرتبة ${r.rank} من ${R.length}</small></h3><p>${r.lvl[0]} · التقييم ${r.score}/100 · ${perName(TECHM)}</p>
    <div class="drw-s"><div><b class="num">${r.done}</b><small>منجزة</small></div><div><b>${r.avg ? durTxt(r.avg) : '—'}</b><small>متوسط الإنجاز</small></div><div><b class="num">${r.reop}</b><small>أعيدت</small></div><div><b class="num">${r.s.ded}</b><small>خصم</small></div></div></div>
    <div class="drw-b"><div class="sc-parts"><div><small>الإنجاز</small><b class="num">${r.parts.vol}<i>/50</i></b></div><div><small>السرعة</small><b class="num">${r.parts.spd}<i>/30</i></b></div><div><small>الجودة</small><b class="num">${r.parts.q}<i>/20</i></b></div></div>
     <div class="sc-parts"><div><small>أيام الحضور</small><b class="num">${r.s.days}</b></div><div><small>ساعات الدوام</small><b class="num">${(r.s.workMin / 60).toFixed(1)}</b></div><div><small>تعادل أيام دوام</small><b class="num">${dayEq(r.s)}<i> يوم</i></b></div></div><div class="sc-parts"><div><small>الإضافي</small><b class="num" style="color:var(--ok)">${hrs(r.s.extraMin)}<i> س</i></b></div><div><small>نقص الساعات</small><b class="num" style="color:var(--bad)">${hrs(r.s.shortMin)}<i> س</i></b></div><div><small>النقص يعادل</small><b class="num" style="color:var(--bad)">${shortEq(r.s)}<i> يوم</i></b></div></div>
     <div class="tsec" style="margin:4px 2px 0"><h3 style="font-size:15px">سجل التذاكر (${L.length})</h3><small>${cnt('closed')} مغلقة · ${cnt('active')} نشطة</small></div>
     ${L.length ? L.map(t => { const ra = resAt(t, tid), took = t.status === 'closed' && ra ? ra - assignAt(t, tid) : 0; return tCard(t).replace('</button>', took > 0 ? `<span class="tc-took">${ic('clock')}أنجزت خلال ${durTxt(took)}</span></button>` : '</button>'); }).join('') : `<div class="drw-empty">${ic('tk')}<b>لا توجد تذاكر</b><span>لم تسند إليه تذاكر في هذه الفترة.</span></div>`}</div>
    ${can('techs') ? `<div class="drw-f" style="display:flex;gap:8px"><button class="btn sec" data-tedit style="flex:1">${ic('edit')}تعديل البيانات</button><button class="btn soft" data-tded style="flex:1">${ic('minus')}خصم</button></div>` : ''}</div>`;
  const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 220); };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dclose]')) return close(); const tk = e.target.closest('[data-tk]'); if (tk) { e.stopPropagation(); return ticketView(tk.dataset.tk); }
    if (e.target.closest('[data-tedit]')) { close(); techSheet(u); } if (e.target.closest('[data-tded]')) { close(); dedSheet(u.id); } });
  document.body.appendChild(d); }

/* الفنيون المتاحون: من في الدوام وغير مشغول بتذكرة، ومن مشغول ورقم تذكرته، وإنجاز اليوم */
function techDay(u) { const today = dayKey(Date.now()), a = attToday(u.id), duty = !!(a && a.in && !a.out), mine = DB.tickets.filter(t => t.techId === u.id);
  const active = mine.filter(t => t.status === 'open' || t.status === 'prog'), post = active.filter(isPost), busy = active.filter(t => !isPost(t));
  const doneToday = mine.filter(t => t.updates.some(x => x.kind === 'res' && x.by === u.id && dayKey(x.at) === today) || (t.closedAt && dayKey(t.closedAt) === today && !t.noCount)).length;
  const st = !duty ? 'off' : busy.length ? 'busy' : 'free'; return { u, a, duty, busy, post, active, doneToday, st }; }
let AVF = 'all', AVX = false;
/* طلبات الموقع: تذكير الفنيين كل نص ساعة، ومن استجاب ومن لا */
const LR_EVERY = 30 * 6e4;
const dutyTechs = () => techs().filter(u => { const a = DB.att.find(x => x.tid === u.id && x.day === dayKey(Date.now())); return a && a.in && !a.out; });
const lrLast = () => DB.locreq.slice().sort((a, b) => b.at - a.at)[0];
const lrDue = () => { const l = lrLast(); return dutyTechs().length && (!l || Date.now() - l.at >= LR_EVERY); };
async function lrSend() { const T = dutyTechs(); if (!T.length) return toast('لا يوجد فني في الدوام الآن'); const r = { id: uid() + uid(), at: Date.now(), by: ME.id, techs: T.map(u => u.id), resp: {} };
  DB.locreq.push(r); logA(`طلب تسجيل الموقع من ${T.length} فني`); save(); toast(`أرسل الطلب إلى ${T.length} فني`, 'ok'); renderDesk(); }
let LRTOLD = '';
setInterval(() => { if (!ME || ME.role === 'tech' || !lrDue()) return; const l = lrLast(), k = (l || {}).id || 'none'; if (LRTOLD === k) return; LRTOLD = k; toast('حان وقت تذكير الفنيين بتسجيل موقعهم'); if (PG === 'dash') renderDesk(); if (l) lrRemind(l.id); }, 60000);
/* إشعار واحد لكل الموظفين: أول جهاز يحجزه بالطلب الأخير هو اللي يرسل */
async function lrRemind(id) { try { const r = FS.doc('locreq/' + id), ok = await FS.runTransaction(async tx => { const d = await tx.get(r); if (!d.exists || d.data().rem) return false; tx.set(r, Object.assign({}, d.data(), { rem: Date.now() })); return true; });
    if (ok && typeof notify === 'function') notify(['@staff'], 'حان وقت طلب الموقع', `أرسل تذكير للفنيين لتسجيل موقعهم (${dutyTechs().length} بالدوام)`, './', 'lrrem', true); } catch (e) { console.warn('lrRemind', e); } }
function locCard() { const l = lrLast(), due = lrDue(), T = dutyTechs(); if (!l && !T.length) return '';
  const rows = l ? l.techs.map(id => { const u = U(id), at = (l.resp || {})[id]; return `<div class="lr-r ${at ? 'ok' : 'no'}"><b>${esc(u.name || '')}</b><span class="sp"></span>${at ? `<span class="lr-s ok">استجاب ${hm(at)}</span><button class="btn soft sm" data-trv="${id}">${ic('map')}التنقلات</button>` : `<span class="lr-s no">${Date.now() - l.at > 10 * 6e4 ? 'لم يستجب' : 'بانتظار الرد'}</span>`}</div>`; }).join('') : '';
  const miss = l ? l.techs.filter(id => !(l.resp || {})[id]).length : 0;
  return `<div class="card lr-c ${due ? 'due' : ''}" style="margin-bottom:18px"><div class="card-h"><h3>مواقع الفنيين</h3>${l ? `<small>آخر طلب ${hm(l.at)}${miss ? ` · ${miss} لم يستجب` : ''}</small>` : ''}<span class="sp"></span>${T.length ? `<button class="btn ${due ? 'grad' : 'soft'} sm" data-act="lrsend">${ic('pin')}${due ? 'أرسل تذكير للفنيين لتسجيل موقعهم' : 'طلب الموقع الآن'}</button>` : '<small class="hint">لا يوجد فني في الدوام</small>'}</div>${rows ? `<div class="lr-l">${rows}</div>` : ''}</div>`; }
/* منطقة العمل: الفنيون خارجها الآن */
const zoneOut = () => { if (!zoneOn()) return []; const t = dayKey(Date.now()); return dutyTechs().filter(u => { const l = (DB.presence[u.id] || {}).loc; return l && dayKey(l.at) === t && !inZone(l.lat, l.lng); }); };
function zoneCard() { const O = zoneOut(); if (!O.length) return ''; const z = DB.settings.zone;
  return `<div class="card zn-c" style="margin-bottom:18px"><div class="card-h"><h3>خارج ${esc(z.name || 'منطقة العمل')}</h3><small>${O.length} فني</small></div><div class="lr-l">${O.map(u => { const l = DB.presence[u.id].loc; return `<div class="lr-r no"><b>${esc(u.name)}</b><span class="sp"></span><span class="lr-s no">آخر موقع ${hm(l.at)}</span><button class="btn soft sm" data-trv="${u.id}">${ic('map')}التنقلات</button></div>`; }).join('')}</div></div>`; }
function zoneSetCard() { const z = DB.settings.zone || {}, has = z.pts && z.pts.length >= 3;
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>منطقة العمل</h3><span class="sp"></span>${has ? `<button class="tgl ${z.on !== false ? 'on' : ''}" data-act="zonetog" title="تشغيل التنبيه"></button>` : ''}</div><div class="card-b" style="display:flex;flex-direction:column;gap:12px">
   <p class="zn-t">${has ? `${esc(z.name || 'المنطقة المحددة')} · ${z.pts.length} نقطة. إذا سجل فني موقعه خارجها يصل إشعار إلى المكتب.` : 'لم تحدد بعد. ارسم حدود المنطقة التي يعمل فيها الفنيون، وعند خروج أي فني منها يصل إشعار إلى المكتب.'}</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn grad" data-act="zonepick">${ic('map')}${has ? 'تعديل المنطقة' : 'رسم المنطقة على الخريطة'}</button>${has ? `<button class="btn sec" data-act="zonedel">حذف المنطقة</button>` : ''}</div></div></div>`; }
/* غياب تلقائي: فني بالدوام ما سجل موقعه ساعتين ونص */
const NOTRK = 150 * 6e4; let NTBUSY = false;
async function notrkCheck() { if (NTBUSY || !ME || ME.role === 'tech' || !FS) return; const day = dayKey(Date.now()), now = Date.now(); NTBUSY = true;
  try { for (const u of dutyTechs()) { const id = 'nt_' + u.id + '_' + day; if (DB.alerts.some(x => x.id === id || (x.tid === u.id && x.status === 'absent' && dayKey(x.at) === day))) continue;
      const a = DB.att.find(x => x.tid === u.id && x.day === day), l = (DB.presence[u.id] || {}).loc; let last = a.in.at;
      (a.gaps || []).forEach(g => { if (g.in) last = Math.max(last, g.in.at); }); if (l) last = Math.max(last, l.at);
      DB.locreq.forEach(r => { const t = (r.resp || {})[u.id]; if (t) last = Math.max(last, t); });
      if (now - last < NOTRK) continue;
      try { const s = await FS.collection('trk').where('tid', '==', u.id).where('day', '==', day).get(); s.docs.forEach(d => { last = Math.max(last, d.data().at || 0); }); } catch (e) { continue; }
      if (now - last < NOTRK || DB.alerts.some(x => x.id === id)) continue;
      DB.alerts.push({ id, tid: u.id, at: now, type: 'notrk', status: 'absent', auto: true, note: `لم يسجل موقعه منذ ${hm(last)}` }); logA(`غياب تلقائي ${u.name}: لم يسجل موقعه لساعتين ونصف`); save(); if (PG === 'att' || PG === 'dash') renderDesk(); } }
  finally { NTBUSY = false; } }
setInterval(notrkCheck, 60000);
function availCard() { const A = techs().map(techDay), ord = { free: 0, busy: 1, off: 2 }; A.sort((x, y) => ord[x.st] - ord[y.st] || x.u.name.localeCompare(y.u.name, 'ar'));
  const n = k => A.filter(r => r.st === k).length, L = A.filter(r => AVF === 'all' || r.st === AVF), MAX = 6, show = AVX ? L : L.slice(0, MAX);
  const lab = { free: 'متاح', busy: 'مشغول', off: 'خارج الدوام' };
  return `<div class="card avl"><div class="card-h avl-h"><h3>حالة الفنيين الآن</h3><span class="sp"></span><div class="seg sm">${[['all', 'الكل', A.length], ['free', 'متاح', n('free')], ['busy', 'مشغول', n('busy')], ['off', 'خارج', n('off')]].map(([k, t, c]) => `<button data-avf="${k}" class="${AVF === k ? 'on' : ''}"><i class="d ${k}"></i>${t} <span class="num">${c}</span></button>`).join('')}</div></div>
   ${show.length ? `<div class="avl-g">${show.map(r => `<div class="avl-r ${r.st}"><i class="d ${r.st}"></i><div class="avl-n" data-tech="${r.u.id}"><b>${esc(r.u.name)}</b>${presTag(r.u.id)}</div>
     <div class="avl-s">${r.st === 'busy' ? r.busy.map(t => `<button class="av-tk num" data-tk="${t.id}" title="مشغول بهذه التذكرة">#${t.no}</button>`).join('') : `<span class="avl-l ${r.st}">${r.st === 'free' ? 'متاح' : r.a && r.a.out ? 'انتهى دوامه' : 'لم يحضر'}</span>`}</div>
     <div class="avl-k"><span title="أنجز اليوم" class="ok">${ic('ck')}<b class="num">${r.doneToday}</b></span><span title="لم تنجز" class="${r.busy.length ? 'wr' : ''}">${ic('clock')}<b class="num">${r.busy.length}</b></span>${r.post.length ? `<span title="مؤجلة: اضغط لعرض السبب" class="bd" data-post="${r.u.id}">${ic('alert')}<b class="num">${r.post.length}</b></span>` : ''}</div></div>`).join('')}</div>
   ${L.length > MAX ? `<button class="avl-more" data-avx>${AVX ? 'عرض أقل' : `عرض الكل (${L.length})`}</button>` : ''}` : `<div class="empty" style="padding:18px">${A.length ? 'لا يوجد فنيون في هذه الحالة.' : 'لا يوجد فنيون بعد.'}</div>`}
   <div class="avl-lg"><span>${ic('ck')}أنجز اليوم</span><span>${ic('clock')}لم تنجز</span><span>${ic('alert')}مؤجلة</span></div></div>`; }

/* نافذة أسباب التأجيل */
function postView(tid) { const u = tid ? U(tid) : null, L = DB.tickets.filter(t => (!tid || t.techId === tid) && isPost(t)).sort((a, b) => b.postponed.at - a.postponed.at);
  const d = document.createElement('div'); d.className = 'dlg';
  d.innerHTML = `<div class="dlg-b post-b"><span class="dlg-i warn">${ic('clock')}</span><h3>تذاكر مؤجلة${u ? ' · ' + esc(u.name) : ''}</h3><p>${L.length} ${L.length === 1 ? 'تذكرة' : 'تذاكر'} بانتظار استئناف العمل</p>
    <div class="post-l">${L.map(t => `<button class="post-i" data-ptk="${t.id}"><div class="post-t"><span class="num">#${t.no}</span><b>${esc(t.sub.name)}</b><small>${since(t.postponed.at)}</small></div><div class="post-r">${ic('alert')}${esc(t.postponed.reason)}</div><small class="hint">${esc(U(t.techId).name)} · ${esc(t.sub.area)} · يعاد فتحها ${hm(postUntil(t))}</small></button>`).join('')}</div>
    <div class="dlg-a"><button class="btn sec" data-dno>إغلاق</button></div></div>`;
  d.addEventListener('click', e => { const k = e.target.closest('[data-ptk]'); if (k) { d.remove(); return ticketView(k.dataset.ptk); } if (e.target === d || e.target.closest('[data-dno]')) d.remove(); });
  document.body.appendChild(d); }

/* تبويب سبب التأجيل لتذكرة واحدة */
function postTicket(id) { const t = DB.tickets.find(x => x.id === id); if (!t || !t.postponed) return; const left = Math.max(0, postUntil(t) - Date.now());
  const d = document.createElement('div'); d.className = 'dlg';
  d.innerHTML = `<div class="dlg-b"><span class="dlg-i warn">${ic('clock')}</span><h3>التذكرة #${t.no} مؤجلة</h3><p>${esc(t.sub.name)} · ${esc(t.sub.area)}</p>
    <div class="pst-box"><small>سبب التأجيل</small><b>${esc(t.postponed.reason)}</b></div>
    <div class="pst-g"><div><small>الفني</small><b>${esc(U(t.techId).name)}</b></div><div><small>وقت التأجيل</small><b>${hm(t.postponed.at)}</b></div><div><small>يعاد فتحها</small><b>${hm(postUntil(t))}</b></div></div>
    <div class="pst-bar"><i style="width:${Math.min(100, (1 - left / POSTH) * 100)}%"></i></div><small class="hint">يتبقى ${durTxt(left)} على إعادة الفتح التلقائي</small>
    <div class="dlg-a"><button class="btn grad" data-pgo>فتح التذكرة</button><button class="btn sec" data-pres>${ic('back')}استئناف الآن</button></div><button class="btn ghost blk" data-dno style="margin-top:6px">إغلاق</button></div>`;
  d.addEventListener('click', async e => { if (e.target.closest('[data-pgo]')) { d.remove(); return ticketView(t.id); } if (e.target.closest('[data-pres]')) { d.remove(); if (await resumePost(t)) renderDesk(); return; } if (e.target === d || e.target.closest('[data-dno]')) d.remove(); });
  document.body.appendChild(d); }

/* استئناف تذكرة مؤجلة من المكتب قبل انتهاء الساعة */
async function resumePost(t) { if (!(await ask({ title: `استئناف التذكرة #${t.no}`, text: `سيلغى التأجيل وتعود التذكرة نشطة لدى ${esc(U(t.techId).name)}.`, tone: 'brand', icon: 'back', ok: 'استئناف الآن' }))) return false;
  delete t.postponed; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: `ألغى ${ME.name} التأجيل واستؤنفت التذكرة` }); logA(`استئناف التذكرة #${t.no}`); save(); toast('استؤنفت التذكرة', 'ok'); return true; }

/* ===== النسخ الاحتياطي ===== */
/* مساحة الصور */
const PH_CAP = 1073741824, PH_OLD = 260000;
function phUsage() { let n = 0, b = 0; DB.tickets.forEach(t => (t.updates || []).forEach(u => { if (u.photo && u.photo.startsWith('ph:')) { n++; b += u.phb || PH_OLD; } })); return { n, b, pc: Math.min(100, b / PH_CAP * 100) }; }
const mbTxt = b => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : Math.max(b ? 1 : 0, Math.round(b / 1048576)) + ' MB';
/* إعدادات الربط مخفية عن الكل، وتظهر فقط على جهاز فتح الموقع مرة بـ ?dev=1 */
const DEVMODE = (() => { try { if (/[?&]dev=1/.test(location.search)) localStorage.setItem('sada_dev', '1'); if (/[?&]dev=0/.test(location.search)) localStorage.removeItem('sada_dev'); return localStorage.getItem('sada_dev') === '1'; } catch (e) { return false; } })();
function pushSetCard() { const p = DB.settings.push || {}, st = pushState(), S = { on: 'مفعلة على هذا الجهاز', ask: 'غير مفعلة على هذا الجهاز', denied: 'مرفوضة على هذا الجهاز', nosetup: 'غير مربوطة بعد', unsupported: 'هذا المتصفح لا يدعم الإشعارات', 'ios-home': 'ثبت التطبيق حتى تعمل', err: 'خطأ' };
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>الإشعارات</h3><small>${S[st] || st}</small></div><div class="card-b"><div class="g2"><div class="fld"><label>مفتاح Web Push (VAPID)</label><input class="inp num" id="pV" dir="ltr" value="${esc(p.vapid || '')}" placeholder="B..."></div><div class="fld"><label>رابط Worker</label><input class="inp num" id="pW" dir="ltr" value="${esc(p.worker || '')}" placeholder="https://sada-push....workers.dev"></div></div>
   <div class="st-n" style="margin-top:6px"><button class="btn grad sm" data-act="pushsave">${ic('ck')}حفظ</button>${st === 'ask' ? `<button class="btn soft sm" data-pushon>${ic('bell')}تفعيل على هذا الجهاز</button>` : ''}${st === 'on' ? `<button class="btn soft sm" data-act="pushtest">${ic('bell')}إشعار تجربة</button>` : ''}</div></div></div>`; }
function storeCard() { const { n, b, pc } = phUsage(), c = pc >= 85 ? 'bad' : pc >= 65 ? 'warn' : 'ok';
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>مساحة الصور</h3><span class="bdg ${pc >= 85 ? 'urg' : pc >= 65 ? 'prog' : 'res'} num">${pc < 10 ? pc.toFixed(1) : Math.round(pc)}%</span></div><div class="card-b"><div class="st-bar ${c}"><i style="width:${Math.max(pc, 0.6)}%"></i></div>
   <div class="st-n"><span><b class="num">${n}</b> صورة</span><span><b class="num">${mbTxt(b)}</b> من 1 GB</span><span class="sp"></span><button class="btn soft sm" data-act="phclean">${ic('trash')}حذف الصور القديمة</button></div></div></div>`; }
function phOld(mo) { const lim = Date.now() - mo * 30 * 864e5, L = []; DB.tickets.forEach(t => { if (t.status !== 'closed' || !t.closedAt || t.closedAt > lim) return; t.updates.forEach(u => { if (u.photo && u.photo.startsWith('ph:')) L.push([t, u]); }); }); return L; }
function phClean() { let mo = 3; const lb = DB.settings.lastBackup;
  const m = modal('حذف الصور القديمة', `<div class="fld"><label>صور التذاكر المغلقة قبل</label><div class="seg" id="phM">${[[3, '3 أشهر'], [6, '6 أشهر'], [12, 'سنة']].map(([v, n]) => `<button data-mo="${v}" class="${v === mo ? 'on' : ''}">${n}</button>`).join('')}</div></div><div class="ph-sum" id="phS"></div>
    <div class="alrt ${lb && lb.photos && Date.now() - lb.at < 7 * 864e5 ? 'ok' : ''}">${ic('dl')}<div class="jx"><b>${lb ? `آخر نسخة احتياطية ${since(lb.at)}${lb.photos ? ' مع الصور' : ' بدون صور'}` : 'لم تؤخذ نسخة احتياطية بعد'}</b><small>الصور المحذوفة لا ترجع إلا من نسخة فيها صور</small></div></div>`,
    `<button class="btn dan" data-ok>${ic('trash')}حذف</button><button class="btn sec" data-close>إلغاء</button>`);
  const upd = () => { const L = phOld(mo), b = L.reduce((a, [, u]) => a + (u.phb || PH_OLD), 0); m.querySelector('#phS').innerHTML = `<div><b class="num">${L.length}</b><small>صورة</small></div><div><b class="num">${mbTxt(b)}</b><small>حجمها</small></div>`; m.querySelector('[data-ok]').disabled = !L.length; };
  m.addEventListener('click', e => { const b = e.target.closest('[data-mo]'); if (b) { mo = +b.dataset.mo; m.querySelectorAll('[data-mo]').forEach(x => x.classList.toggle('on', x === b)); upd(); } }); upd();
  m.querySelector('[data-ok]').onclick = async () => { const L = phOld(mo); if (!L.length) return; const btn = m.querySelector('[data-ok]'); btn.disabled = true; btn.textContent = 'جار الحذف…';
    try { await STORE.delPhotos(L.map(([, u]) => phId(u.photo))); const now = Date.now(); L.forEach(([, u]) => { u.photo = ''; u.phDel = now; delete u.phb; }); logA(`حذف ${L.length} صورة قديمة`); save(); m.remove(); toast(`حذفت ${L.length} صورة`, 'ok'); renderDesk(); }
    catch (e) { console.warn(e); btn.disabled = false; btn.innerHTML = `${ic('trash')}حذف`; toast(e.code === 'permission-denied' ? 'قواعد Firebase غير محدثة: انشر الملف الجديد' : 'تعذر الحذف، تحقق من الاتصال', 'bad'); } }; }
/* تصفير البيانات قبل تسليم النظام: يبقى حساب المدير الحالي وربط الإشعارات وموقع المكتب فقط */
function resetCard() { return `<div class="card rs-c" style="margin-top:18px"><div class="card-h"><h3>تصفير البيانات</h3></div><div class="card-b" style="display:flex;flex-direction:column;gap:12px">
  <p class="zn-t">يحذف كل التذاكر والحضور والمشتركين والأعمال والمواد والتسديدات والتبليغات والسجل والصور وكل الحسابات عدا حسابك، ويرجع ترقيم التذاكر من البداية. يبقى حسابك وموقع المكتب وربط الإشعارات. خذ نسخة احتياطية قبل التصفير.</p>
  <div><button class="btn dan" data-act="resetall">${ic('trash')}تصفير البيانات</button></div><small class="hint" id="rsS"></small></div></div>`; }
async function resetAll() { const d = document.createElement('div'); d.className = 'dlg';
  d.innerHTML = `<div class="dlg-b"><span class="dlg-i bad">${ic('trash')}</span><h3>تصفير كل البيانات</h3><p>لا يمكن التراجع عن هذه العملية. اكتب كلمة <b>تصفير</b> للتأكيد.</p><input class="inp" id="rsW" autocomplete="off" style="text-align:center"><div class="dlg-a"><button class="btn dan" data-dok disabled>تصفير الآن</button><button class="btn sec" data-dno>إلغاء</button></div></div>`;
  document.body.appendChild(d); const w = d.querySelector('#rsW'), ok = d.querySelector('[data-dok]'); w.oninput = () => ok.disabled = w.value.trim() !== 'تصفير'; w.focus();
  const go = await new Promise(r => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dno]')) r(false); if (e.target.closest('[data-dok]') && !ok.disabled) r(true); })); d.remove(); if (!go) return;
  const st = $('#rsS'), say = t => { if (st) st.textContent = t; }, me = ME.id; let n = 0;
  try { for (const c of ['tickets', 'att', 'alerts', 'ded', 'mov', 'ann', 'subs', 'calls', 'locreq', 'pay', 'trk', 'photos', 'presence', 'push', 'log', 'users']) { say('جار حذف ' + c + '…');
      const s = await FS.collection(c).get(), D = s.docs.filter(x => !((c === 'users' || c === 'push') && x.id === me));
      for (let i = 0; i < D.length; i += 400) { const b = FS.batch(); D.slice(i, i + 400).forEach(x => b.delete(FS.doc(c + '/' + x.id))); await b.commit(); n += Math.min(400, D.length - i); } }
    say('جار تصفير الإعدادات…'); const S = DB.settings, keep = { office: S.office, push: S.push, repeatDays: 30, ticketVal: S.ticketVal || 0 };
    await FS.doc('settings/main').set(JSON.parse(JSON.stringify(keep))); await FS.doc('meta/counter').set({ no: 1000 });
    for (const p of ['prices/main', 'prices/sale']) await FS.doc(p).delete().catch(() => { });
    ['zout_' + me, 'trk_' + me].forEach(k => { try { localStorage.removeItem(k); } catch (e) { } });
    say(`تم حذف ${n} سجل`); toast('تم تصفير البيانات', 'ok'); setTimeout(() => location.reload(), 1500); }
  catch (e) { console.warn(e); say(e.code === 'permission-denied' ? 'قواعد Firebase غير محدثة، انشر الملف الجديد ثم أعد المحاولة' : 'توقف التصفير: ' + (e.message || e)); toast('توقف التصفير', 'bad'); } }
function backupCard() { const lb = DB.settings.lastBackup, days = lb ? Math.floor((Date.now() - lb.at) / 864e5) : null;
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>النسخ الاحتياطي</h3>${lb ? `<span class="bdg ${days > 7 ? 'prog' : 'res'}">آخر نسخة ${since(lb.at)}</span>` : '<span class="bdg urg">لم تؤخذ نسخة بعد</span>'}</div>
   <div class="card-b bk">
    <label class="bk-c"><input type="checkbox" id="bkP"> تضمين صور التذاكر <small>(الملف يصبح أكبر)</small></label>
    <div class="bk-a"><button class="btn grad" data-act="backup">${ic('dl')}تنزيل نسخة احتياطية</button><button class="btn sec" data-act="restore">${ic('swap')}استعادة من ملف</button><input type="file" id="rsF" accept=".json,application/json" class="hide"></div>
    <div class="bk-p hint" id="bkS"></div></div></div>`; }
async function doBackup() { const st = $('#bkS'), wp = $('#bkP') && $('#bkP').checked, names = { users: 'الحسابات', tickets: 'التذاكر', att: 'الحضور', alerts: 'التنبيهات', ded: 'الخصومات', log: 'السجل', photos: 'الصور' };
  try { const b = await STORE.backup(wp, c => { if (st) st.textContent = `جار تجهيز ${names[c] || c}…`; });
    const n = Object.values(b.data).reduce((a, v) => a + (Array.isArray(v) ? v.length : 1), 0), blob = new Blob([JSON.stringify(b)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `sadaalwatad-backup-${dayKey(Date.now())}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    DB.settings.lastBackup = { at: Date.now(), by: ME.id, n, photos: !!wp }; logA('تنزيل نسخة احتياطية'); save(); toast(`نزلت النسخة الاحتياطية (${n} سجل)`, 'ok'); renderDesk(); }
  catch (x) { console.warn(x); if (st) st.textContent = ''; toast('تعذر تجهيز النسخة، تحقق من الاتصال', 'bad'); } }
document.addEventListener('change', async e => { if (e.target.id !== 'rsF') return; const f = e.target.files[0]; e.target.value = ''; if (!f) return; let b;
  try { b = JSON.parse(await f.text()); } catch (x) { return toast('الملف غير صالح', 'bad'); }
  if (!b || b.app !== 'sadaalwatad' || !b.data) return toast('هذا الملف ليس نسخة احتياطية لهذا النظام', 'bad');
  const c = k => (b.data[k] || []).length;
  if (!(await ask({ title: 'استعادة نسخة احتياطية', text: `نسخة بتاريخ ${dfmt(b.at)}<br>${c('tickets')} تذكرة · ${c('att')} سجل حضور · ${c('users')} حساب${c('photos') ? ' · ' + c('photos') + ' صورة' : ''}<br>ستكتب بيانات النسخة فوق البيانات الحالية التي تحمل نفس المعرف، ولا يحذف ما أضيف بعدها.`, tone: 'bad', icon: 'alert', ok: 'استعادة' }))) return;
  const st = $('#bkS'); try { const n = await STORE.restore(b, (d, t) => { if (st) st.textContent = `جار الاستعادة ${d} من ${t}…`; }); logA('استعادة نسخة احتياطية'); save(); toast(`تمت الاستعادة (${n} سجل)`, 'ok'); if (st) st.textContent = ''; }
  catch (x) { console.warn(x); toast(x.code === 'permission-denied' ? 'لا تملك صلاحية الاستعادة، انشر قواعد الحماية الأخيرة' : 'تعذرت الاستعادة', 'bad'); } });
/* تذكير المدير إذا مر أسبوع بلا نسخة */
let BKNOTE = false; setInterval(() => { if (BKNOTE || !ME || ME.role !== 'admin' || !STORE.knownSet) return; BKNOTE = true; const lb = DB.settings.lastBackup; if (!lb || Date.now() - lb.at > 7 * 864e5) toast(lb ? `مر ${Math.floor((Date.now() - lb.at) / 864e5)} يوم على آخر نسخة احتياطية` : 'لم تؤخذ نسخة احتياطية بعد، من الإعدادات', 'warn'); }, 8000);

/* ===== التقارير: معاينة وتصدير PDF و Excel ===== */
function attRows(mk, tid) { const today = dayKey(Date.now()), [s0, e0] = perRange(mk), days = [], L = [];
  for (let t = e0 - 432e5; t >= s0; t -= 864e5) { const d = dayKey(t); if (d <= today && !days.includes(d)) days.push(d); }
  techs().filter(u => !tid || u.id === tid).forEach(u => { const sh = u.shift || { start: '09:00', end: '17:00' }, [h, mi] = sh.start.split(':').map(Number);
    for (const day of days) { const dt = new Date(day + 'T12:00'), a = DB.att.find(x => x.tid === u.id && x.day === day), ab = DB.alerts.find(x => x.tid === u.id && x.status === 'absent' && dayKey(x.at) === day);
      if (!a && !ab && day === today) continue;
      const late = a && a.in && new Date(a.in.at).getHours() * 60 + new Date(a.in.at).getMinutes() > h * 60 + mi + 10;
      L.push({ day, u, a, ab, st: ab ? 'غياب' : !a ? 'لم يسجل حضورا' : late ? 'حاضر متأخر' : 'حاضر' }); } });
  return L.sort((x, y) => y.day.localeCompare(x.day) || x.u.name.localeCompare(y.u.name, 'ar')); }
const plain = s => noH(String(s ?? '')).replace(/[\u2066-\u2069]/g, '');
function repData(kind, mk) { const period = perName(mk); if (kind === 'mats') return matsRep(mk); if (kind === 'cust') return custRep(); if (kind === 'pay') return payRep(mk); if (kind === 'work') return workRep(mk);
  if (kind === 'tickets') { const T = DB.tickets.filter(t => inPer(t.at, mk)).sort((a, b) => a.no - b.no);
    return { title: 'سجل التذاكر', period, sum: [['عدد التذاكر', T.length], ['مغلقة', T.filter(t => t.status === 'closed').length], ['نشطة', T.filter(t => t.status !== 'closed').length], ['مكررة', T.filter(t => repeats(t.sub, t.id).length).length], ['متوسط مدة العمل', (C => C.length ? plain(durTxt(C.reduce((a, t) => a + tDur(t), 0) / C.length)) : '—')(T.filter(t => t.status === 'closed'))], ['أعيد فتحها', T.filter(t => tHist(t).reop).length]],
      cols: ['الرقم', 'التاريخ', 'المشترك', 'الهاتف', 'المنطقة', 'العطل', 'الفني', 'الحالة', 'مدة الفني', 'مدة العمل', 'مرات الفتح', 'المواد'],
      rows: T.map(t => { const ra = t.techId ? resAt(t, t.techId) : null, took = t.status === 'closed' && ra ? ra - assignAt(t, t.techId) : 0; return [t.no, `${new Date(t.at).getDate()}/${new Date(t.at).getMonth() + 1} ${plain(hm(t.at))}`, t.sub.name, t.sub.phone, t.sub.area, t.type, t.techId ? U(t.techId).name : 'غير مسندة', STATUS[t.status][0], took > 0 ? plain(durTxt(took)) : '—', t.status === 'closed' ? plain(durTxt(tDur(t))) : '—', tHist(t).reop + 1, matsLine(t) || '—']; }) }; }
  if (kind === 'att') { const L = attRows(mk); return { title: 'سجل الحضور والغياب', period, sum: [['حضور', L.filter(r => r.st.startsWith('حاضر')).length], ['تأخير', L.filter(r => r.st === 'حاضر متأخر').length], ['غياب', L.filter(r => r.st === 'غياب').length], ['بلا تسجيل', L.filter(r => r.st === 'لم يسجل حضورا').length]],
      cols: ['التاريخ', 'اليوم', 'الفني', 'الحضور', 'الانصراف', 'المدة', 'الحالة'],
      rows: L.map(r => [`${r.day.slice(8)}/${r.day.slice(5, 7)}`, DAYS[new Date(r.day).getDay()], r.u.name, r.a && r.a.in ? plain(hm(r.a.in.at)) : '—', r.a && r.a.out ? plain(hm(r.a.out.at)) : '—', r.a && r.a.in ? plain(durTxt(attDur(r.a))) : '—', r.st]) }; }
  const P = perf(mk), tot = P.reduce((a, r) => ({ c: a.c + r.s.closed, n: a.n + r.s.net, w: a.w + r.s.workMin, x: a.x + r.s.extraMin, sh: a.sh + r.s.shortMin }), { c: 0, n: 0, w: 0, x: 0, sh: 0 });
  return { title: 'ملخص أداء الفنيين', period, sum: [['تذاكر مغلقة', tot.c], ['صافي التذاكر', tot.n], ['ساعات الدوام', hrs(tot.w)], ['ساعات إضافية', hrs(tot.x)], ['نقص الساعات', hrs(tot.sh)]],
    cols: ['المرتبة', 'الفني', 'المستوى', 'التقييم', 'مغلقة', 'خصم', 'الصافي', 'متوسط الإنجاز', 'أيام الحضور', 'تأخير', 'غياب', 'ساعات', 'تعادل أيام', 'إضافي', 'نقص الساعات', 'النقص بالأيام'],
    rows: P.map(r => [r.rank, r.u.name, r.lvl[0], r.score, r.s.closed, r.s.ded, r.s.net, r.avg ? plain(durTxt(r.avg)) : '—', r.s.days, r.s.late, r.s.absent, (r.s.workMin / 60).toFixed(1), dayEq(r.s), (r.s.extraMin / 60).toFixed(1), hrs(r.s.shortMin), shortEq(r.s)]) }; }
/* ورقة التقرير: حجم الخط حسب عدد الأعمدة، الأرقام بالوسط، والنصوص الطويلة تلتف */
function repPaper(d) { const n = d.cols.length, sz = n <= 6 ? 'z1' : n <= 10 ? 'z2' : 'z3', isN = c => typeof c === 'number' || /^[-+]?[\d,.]+( ?(د\.ع|%|س|يوم))?$/.test(String(c).trim()),
    long = d.cols.map((_, i) => d.rows.some(r => /\n/.test(String(r[i] ?? '')) || String(r[i] ?? '').length > 26)), short = d.cols.map((_, i) => d.rows.every(r => String(r[i] ?? '').length <= 16)), numC = d.cols.map((_, i) => i > 0 && d.rows.length && d.rows.every(r => isN(r[i]) || ['—', ''].includes(String(r[i] ?? '').trim())));
  return `<div class="paper ${sz}" id="paper"><header class="pp-h"><img src="mark.png" alt=""><div class="pp-c"><b>صدى الوتد</b><small>تقرير ${plain(dfmt(Date.now()))}</small></div><span class="sp"></span><div class="pp-t"><h2>${d.title}</h2><small>${d.period}</small></div></header>
  <div class="pp-s" style="grid-template-columns:repeat(${(k => k <= 4 ? k : k <= 6 ? 3 : 4)(d.sum.length)},minmax(0,1fr))">${d.sum.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
  <table class="pp-tb"><thead><tr>${d.cols.map((c, i) => `<th class="${long[i] ? 'wr' : numC[i] ? 'n' : ''}">${c}</th>`).join('')}</tr></thead><tbody>${d.rows.length ? d.rows.map(r => `<tr>${r.map((c, i) => `<td class="${i === 0 ? 'f ' : ''}${long[i] ? 'wr' : numC[i] || isN(c) ? 'n' : short[i] ? 'nw' : ''}">${esc(c ?? '')}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${n}" class="pp-e">لا توجد بيانات لهذه الفترة</td></tr>`}</tbody></table>
  <footer class="pp-f"><span>أنشئ بواسطة ${esc(ME.name)}</span><span>صدى الوتد · نظام الصيانة والدوام</span></footer></div>`; }
let REPK = 'techs', REPP = '';
function repView(kind) { REPK = kind || REPK; REPP = REPM; const td = dayKey(Date.now()); const months = []; for (let i = 0; i < 12; i++) { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - i); months.push(monthKey(x.getTime())); }
  document.querySelectorAll('.repm').forEach(x => x.remove());
  const m = document.createElement('div'); m.className = 'mdl repm';
  const draw = () => { needPer(REPP); if (['mats', 'cust', 'pay'].includes(REPK)) STORE.need('mov'); const d = repData(REPK, REPP); m.querySelector('.rp-body').innerHTML = repPaper(d); m._d = d; };
  m.innerHTML = `<div class="mbox wide rp-box"><div class="mh"><h3>معاينة التقرير</h3><span style="flex:1"></span><button class="ib" data-close>${ic('x')}</button></div>
    <div class="rp-bar"><div class="seg sm">${[['techs', 'أداء الفنيين'], ['tickets', 'سجل التذاكر'], ['att', 'الحضور والغياب'], ['mats', 'صرف المواد'], ['cust', 'العهدة'], ['pay', 'المبالغ المستلمة'], ['work', 'أعمال الموظفين']].map(([k, n]) => `<button data-rk="${k}" class="${REPK === k ? 'on' : ''}">${n}</button>`).join('')}</div><span class="rp-per">${perPick('rpVP', REPP)}</span></div>
    <div class="rp-body mb"></div>
    <div class="mf"><button class="btn grad" data-pdf>${ic('dl')}تنزيل PDF</button><button class="btn okb" data-xls>${ic('dl')}تنزيل Excel</button><button class="btn sec" data-prt>طباعة</button></div></div>`;
  document.body.appendChild(m); draw();
  m.addEventListener('click', async e => { if (e.target === m || e.target.closest('[data-close]')) return m.remove(); const k = e.target.closest('[data-rk]');
    if (k) { REPK = k.dataset.rk; m.querySelectorAll('[data-rk]').forEach(b => b.classList.toggle('on', b === k)); return draw(); }
    if (e.target.closest('[data-xls]')) return repXlsx(m._d);
    if (e.target.closest('[data-pdf]')) return repPdf(m._d);
    if (e.target.closest('[data-prt]')) { const s = document.getElementById('pgsz'); if (s) s.textContent = `@page{size:A4 ${m._d.cols.length > 8 ? 'landscape' : 'portrait'};margin:10mm}`; document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); } });
  const bindP = () => perBind(m, 'rpVP', v => { REPP = v; m.querySelector('.rp-per').innerHTML = perPick('rpVP', REPP); bindP(); draw(); }); bindP(); }
function loadLib(src, g) { return window[g] ? Promise.resolve(window[g]) : new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(window[g]); s.onerror = () => rej(new Error('تعذر تحميل أداة التصدير، تحقق من الاتصال')); document.head.appendChild(s); }); }
const repName = (d, ext) => `${d.title.replace(/\s+/g, '-')}-${REPP.replace('~', '_')}.${ext}`;
async function repXlsx(d) { try { const X = await loadLib('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', 'XLSX');
    const aoa = [['صدى الوتد'], [d.title + ' · ' + d.period], [], ...d.sum.map(([k, v]) => [k, v]), [], d.cols, ...d.rows];
    const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = d.cols.map((c, i) => ({ wch: Math.max(c.length + 4, ...d.rows.map(r => String(r[i] ?? '').length + 2), 10) }));
    ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: d.cols.length - 1 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: d.cols.length - 1 } }];
    const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; X.utils.book_append_sheet(wb, ws, d.title.slice(0, 30)); X.writeFile(wb, repName(d, 'xlsx')); toast('نزل ملف Excel', 'ok'); }
  catch (x) { console.warn(x); toast(x.message || 'تعذر التصدير', 'bad'); } }
/* PDF نصي عن طريق الطباعة: الحجم صغير والنص ينبحث، والعريض يطلع بالعرض */
function repPdf(d) { let s = document.getElementById('pgsz'); if (!s) { s = document.createElement('style'); s.id = 'pgsz'; document.head.appendChild(s); } s.textContent = `@page{size:A4 ${d.cols.length > 8 ? 'landscape' : 'portrait'};margin:10mm}`;
  toast('اختر «حفظ بصيغة PDF» من نافذة الطباعة'); setTimeout(() => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 300); }
async function repPdfImg(d, btn) { const el = $('#paper'); if (!el) return; btn.disabled = true; const t = btn.innerHTML; btn.textContent = 'جار التجهيز…';
  try { const H = await loadLib('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', 'html2pdf'); const wide = d.cols.length > 8;
    await H().set({ margin: [8, 8, 10, 8], filename: repName(d, 'pdf'), image: { type: 'jpeg', quality: .95 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4', orientation: wide ? 'landscape' : 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: 'tr' } }).from(el).save(); toast('نزل ملف PDF', 'ok'); }
  catch (x) { console.warn(x); toast('تعذر إنشاء PDF، استخدم زر الطباعة واختر الحفظ PDF', 'bad'); }
  btn.disabled = false; btn.innerHTML = t; }
