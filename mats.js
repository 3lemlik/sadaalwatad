/* ===== المواد والعهدة =====
   حركات المواد في مجموعة mov: تسليم (give) واسترجاع (ret) من المكتب، وصرف (use) من الفني على التذكرة.
   رصيد الفني = المسلم - المسترجع - المصروف. الأجهزة تحسب بالعدد، والسيريال اختياري يسجله المكتب. */
const DEF_MATS = [{ id: 'cable', name: 'كيبل', unit: 'قطعة', dev: false, sizes: [40, 50, 100] }, { id: 'onu', name: 'ONU', unit: 'جهاز', dev: true }];
const ALLMATS = () => (DB.settings.mats && DB.settings.mats.length ? DB.settings.mats : DEF_MATS);
const MATS = () => ALLMATS().filter(m => !m.hidden);
/* المادة ذات الأطوال (مثل الكيبل) تتحول إلى بنود: كيبل 40 متر، كيبل 50 متر... وكل بند يُعد بالقطعة */
const itemsOf = L => L.flatMap(m => m.sizes && m.sizes.length && !m.dev ? m.sizes.map(z => ({ id: m.id + ':' + z, name: `${m.name} ${z} متر`, unit: 'قطعة', dev: false, parent: m.id, size: z })) : [m]);
const ITEMS = () => itemsOf(MATS());
const MAT = id => { const A = ALLMATS(), f = itemsOf(A).find(m => m.id === id) || A.find(m => m.id === id); if (f) return f; const [p, z] = String(id).split(':'), par = A.find(m => m.id === p); return par && z ? { id, name: `${par.name} ${z} متر`, unit: 'قطعة', dev: false } : (OLD_MATS[id] || { id, name: id, unit: '', dev: false }); };
const OLD_MATS = { cable: { id: 'cable', name: 'كيبل', unit: 'متر', dev: false } };
const nf = n => (Math.round(n * 100) / 100).toString();
function bal(tid, mid) { let q = 0; DB.mov.forEach(v => { if (v.tid !== tid || v.mat !== mid) return; q += v.kind === 'give' ? v.qty : -v.qty; }); return q; }
function heldSerials(tid, mid) { const S = new Set(); DB.mov.filter(v => v.tid === tid && v.mat === mid).sort((a, b) => a.at - b.at).forEach(v => (v.serials || []).forEach(s => v.kind === 'give' ? S.add(s) : S.delete(s))); return [...S]; }
function serialFind(q) { q = q.trim().toUpperCase(); if (!q) return []; return DB.mov.filter(v => (v.serials || []).some(s => s.toUpperCase().includes(q))).sort((a, b) => b.at - a.at); }
const KIND = { give: ['تسليم', 'res'], ret: ['استرجاع', 'prog'], use: ['صرف', 'open'] };

/* نافذة المواد عند حل التذكرة (الفني) */
function matsSheet(t) {
  return new Promise(res => { const M = ITEMS(), d = document.createElement('div'); d.className = 'dlg';
    d.innerHTML = `<div class="dlg-b mt-b"><span class="dlg-i brand">${ic('box')}</span><h3>المواد المستخدمة</h3><p>سجل عدد ما صرفته في هذه التذكرة، وسيخصم من عهدتك.</p>
      <div class="mt-l">${M.map(m => { const held = m.dev ? heldSerials(ME.id, m.id) : [], b = bal(ME.id, m.id);
        return `<div class="mt-i" data-m="${m.id}"><div class="mt-h"><b>${esc(m.name)}</b><small>بعهدتك: <span class="num ${b < 0 ? 'neg' : ''}">${nf(b)}</span> ${esc(m.unit)}</small></div>
        ${`<div class="mt-q"><button type="button" class="ib" data-q="-1">${ic('minus')}</button><input class="inp num" type="number" inputmode="decimal" min="0" step="1" value="" placeholder="0"><button type="button" class="ib" data-q="1">${ic('plus')}</button><span>${esc(m.unit)}</span></div>${m.dev ? '<div class="mt-sn"></div>' : ''}`}</div>`; }).join('')}</div>
      <label class="mt-none"><input type="checkbox" id="mtN"> لم تستخدم أي مواد في هذه التذكرة</label><small class="dlg-e"></small>
      <div class="dlg-a"><button class="btn okb" data-dok>${ic('ck')}تأكيد الحل</button><button class="btn sec" data-dno>إلغاء</button></div></div>`;
    const done = v => { d.remove(); res(v); };
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dno]')) return done(false);
      const qb = e.target.closest('[data-q]'); if (qb) { const i = qb.parentElement.querySelector('input'); i.value = Math.max(0, (+i.value || 0) + +qb.dataset.q); snFields(i.closest('.mt-i')); return; }
      if (!e.target.closest('[data-dok]')) return;
      const none = d.querySelector('#mtN').checked, out = []; let bad = '';
      d.querySelectorAll('.mt-i').forEach(row => { const m = MAT(row.dataset.m);
        const q = parseFloat(row.querySelector('.mt-q input').value); if (!(q > 0)) return;
        if (m.dev) { const S = [...row.querySelectorAll('.mt-sn input')].map(i => i.value.trim().toUpperCase()); if (S.some(x => !x)) { bad = `اكتب سيريال كل جهاز ${m.name} مستخدم`; return; } if (new Set(S).size !== S.length) { bad = 'يوجد سيريال مكرر'; return; } out.push({ mat: m.id, qty: S.length, serials: S }); }
        else out.push({ mat: m.id, qty: q }); });
      if (bad && !none) { d.querySelector('.dlg-e').textContent = bad; return; }
      if (!none && !out.length) { d.querySelector('.dlg-e').textContent = 'سجل المواد المستخدمة أو أشر أنه لم تستخدم مواد'; return; }
      if (none && out.length) { d.querySelector('.dlg-e').textContent = 'ألغ التأشير أو احذف الكميات'; return; }
      done({ none, mats: out }); });
    d.querySelector('#mtN').onchange = e => d.querySelectorAll('.mt-l input').forEach(i => i.disabled = e.target.checked);
    d.addEventListener('input', e => { if (e.target.closest('.mt-q')) snFields(e.target.closest('.mt-i')); });
    document.body.appendChild(d); });
}
function applyUse(t, r) { t.mats = r.mats; t.noMats = r.none; r.mats.forEach(x => DB.mov.push({ id: uid() + uid(), at: Date.now(), by: ME.id, tid: ME.id, kind: 'use', mat: x.mat, qty: x.qty, serials: x.serials || [], tk: t.id, tno: t.no })); }
const matsLine = t => t.noMats ? 'لم تستخدم مواد' : (t.mats || []).map(x => `${MAT(x.mat).name} ${nf(x.qty)} ${MAT(x.mat).unit}${x.serials && x.serials.length ? ' (' + x.serials.join('، ') + ')' : ''}`).join(' · ');
function matsBlock(t) { if (!t.mats && !t.noMats) return ''; return `<div class="sect">المواد المصروفة</div><div class="mt-tk">${t.noMats ? '<span class="hint">لم تستخدم مواد في هذه التذكرة</span>' : t.mats.map(x => `<div><b>${esc(MAT(x.mat).name)}</b><span class="num">${nf(x.qty)} ${esc(MAT(x.mat).unit)}</span>${x.serials && x.serials.length ? `<small class="num" dir="ltr">${x.serials.map(esc).join(' · ')}</small>` : ''}</div>`).join('')}</div>`; }

/* عهدة الفني في تطبيقه */
function myCustody() { const M = ITEMS(); return `<div class="card card-b cst"><div class="spd-h"><span class="spd-ic">${ic('box')}</span><div><b>عهدتي</b><small>المواد الموجودة بذمتك الآن</small></div></div>
  <div class="cst-g">${M.map(m => { const b = bal(ME.id, m.id), S = m.dev ? heldSerials(ME.id, m.id) : []; return `<div><small>${esc(m.name)}</small><b class="num ${b < 0 ? 'neg' : ''}">${nf(b)}</b><span>${esc(m.unit)}</span>${S.length ? `<em class="num" dir="ltr">${S.map(esc).join(' · ')}</em>` : ''}</div>`; }).join('')}</div></div>`; }

/* صفحة المواد والعهدة (المكتب) */
let MVT = '', SERQ = '';
function pMats(el) { const M = ITEMS(), T = techs(), L = DB.mov.filter(v => !MVT || v.tid === MVT).sort((a, b) => b.at - a.at).slice(0, 150), F = serialFind(SERQ);
  el.innerHTML = `<div class="ph"><div><h2>المواد والعهدة</h2><p>ما سلم لكل فني، وما صرفه على التذاكر، والرصيد الباقي بذمته.</p></div><span class="sp"></span><button class="btn grad" data-mv="give">${ic('plus')}تسليم مواد</button><button class="btn sec" data-mv="ret">${ic('back')}استرجاع</button></div>
  <div class="card"><div class="card-h"><h3>رصيد العهدة</h3><small>الرصيد السالب يعني أن الفني صرف أكثر مما استلم</small></div><div class="tw"><table class="tbl"><thead><tr><th>الفني</th>${M.map(m => `<th>${esc(m.name)} (${esc(m.unit)})</th>`).join('')}<th></th></tr></thead>
   <tbody>${T.map(u => `<tr><td><span class="tech"><span class="av">${esc(initials(u.name))}</span>${esc(u.name)}</span></td>${M.map(m => { const b = bal(u.id, m.id), S = m.dev ? heldSerials(u.id, m.id) : []; return `<td><b class="num ${b < 0 ? 'neg' : ''}">${nf(b)}</b>${S.length ? `<small class="mt-sr num" dir="ltr">${S.map(esc).join(' · ')}</small>` : ''}</td>`; }).join('')}
    <td><button class="btn soft sm" data-mv="give" data-mt="${u.id}">تسليم</button> <button class="btn sec sm" data-mv="ret" data-mt="${u.id}">استرجاع</button></td></tr>`).join('') || `<tr><td colspan="${M.length + 2}" class="empty">لا يوجد فنيون.</td></tr>`}</tbody></table></div></div>
  <div class="cols" style="margin-top:18px"><div class="card"><div class="card-h"><h3>سجل الحركات</h3><span class="sp"></span><select class="inp" id="mvT" style="width:auto;height:38px"><option value="">كل الفنيين</option>${T.map(u => `<option value="${u.id}" ${MVT === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
    ${L.length ? `<div class="tw"><table class="tbl"><thead><tr><th>الوقت</th><th>الفني</th><th>الحركة</th><th>المادة</th><th>الكمية</th><th>التفاصيل</th><th></th></tr></thead><tbody>${L.map(v => `<tr><td>${dfmt(v.at)}</td><td>${esc(U(v.tid).name)}</td><td><span class="bdg ${KIND[v.kind][1]}">${KIND[v.kind][0]}</span></td><td>${esc(MAT(v.mat).name)}</td><td class="num">${nf(v.qty)} ${esc(MAT(v.mat).unit)}</td><td>${v.tk ? `<button class="av-tk num" data-tk="${v.tk}">#${v.tno || ''}</button>` : ''}${v.serials && v.serials.length ? ` <small class="num" dir="ltr">${v.serials.map(esc).join(' · ')}</small>` : ''}${v.note ? ` <small>${esc(v.note)}</small>` : ''}</td><td>${isAdmin() && v.kind !== 'use' ? `<button class="ib sm" data-mvdel="${v.id}" title="حذف الحركة">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد حركات بعد.</div>'}</div>
   <div class="card"><div class="card-h"><h3>البحث بالسيريال</h3></div><div class="card-b"><input class="inp num" id="srQ" dir="ltr" placeholder="اكتب سيريال الجهاز" value="${esc(SERQ)}">
    <div class="sr-r">${SERQ ? (F.length ? F.map(v => `<div class="sr-i"><span class="bdg ${KIND[v.kind][1]}">${KIND[v.kind][0]}</span><div><b>${v.kind === 'use' ? `ركب ${v.tno ? 'في التذكرة #' + v.tno : ''}${(DB.tickets.find(t => t.id === v.tk) || {}).sub ? ' عند ' + esc(DB.tickets.find(t => t.id === v.tk).sub.name) : ''}` : v.kind === 'give' ? 'سلم إلى ' + esc(U(v.tid).name) : 'استرجع من ' + esc(U(v.tid).name)}</b><small>${v.kind === 'use' ? esc(U(v.tid).name) + ' · ' : ''}${dfmt(v.at)}</small></div>${v.tk ? `<button class="btn sec sm" data-tk="${v.tk}">فتح</button>` : ''}</div>`).join('') : '<p class="hint">لا يوجد جهاز بهذا السيريال.</p>') : '<p class="hint">تعرف أين الجهاز الآن: بعهدة أي فني، أو عند أي مشترك ركب.</p>'}</div></div></div></div>`;
  $('#mvT').onchange = e => { MVT = e.target.value; pMats(el); };
  $('#srQ').oninput = e => { SERQ = e.target.value; const p = e.target.selectionStart; pMats(el); const q = $('#srQ'); q.focus(); q.setSelectionRange(p, p); }; }

/* تسليم أو استرجاع مواد */
function movSheet(kind, tid) { const M = ITEMS(), T = techs(), isG = kind === 'give';
  const m = modal(isG ? 'تسليم مواد لفني' : 'استرجاع مواد من فني', `<div class="fld"><label>الفني <i>*</i></label><select class="inp" id="mvU"><option value="">اختر الفني</option>${T.map(u => `<option value="${u.id}" ${u.id === tid ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
    ${M.map(x => `<div class="fld mv-r" data-m="${x.id}"><label>${esc(x.name)} <small class="hint" data-bal></small></label><div class="mt-q"><input class="inp num" type="number" inputmode="numeric" min="0" placeholder="0"><span>${esc(x.unit)}</span></div>${x.dev ? `<details class="mv-sr"><summary>السيريالات (اختياري)</summary><textarea class="inp num" rows="3" dir="ltr" placeholder="سيريال كل جهاز في سطر"></textarea>${isG ? '' : '<div class="mt-s" data-held></div>'}</details>` : ''}</div>`).join('')}
    <div class="fld"><label>ملاحظة</label><input class="inp" id="mvN" placeholder="اختياري"></div>`, `<button class="btn grad" data-ok>${isG ? 'تسليم' : 'استرجاع'}</button><button class="btn sec" data-close>إلغاء</button>`);
  const fill = () => { const u = $('#mvU').value; m.querySelectorAll('.mv-r').forEach(r => { const x = MAT(r.dataset.m); r.querySelector('[data-bal]').textContent = u ? `· بعهدته ${nf(bal(u, x.id))} ${x.unit}` : '';
    const h = r.querySelector('[data-held]'); if (h) { const S = u ? heldSerials(u, x.id) : []; h.innerHTML = S.map(s => `<label class="chipc"><input type="checkbox" value="${esc(s)}"><span class="num">${esc(s)}</span></label>`).join(''); } }); };
  $('#mvU').onchange = fill; fill();
  m.querySelector('[data-ok]').onclick = () => { const u = $('#mvU').value; if (!u) return toast('اختر الفني', 'bad'); const note = $('#mvN').value.trim(), add = [];
    m.querySelectorAll('.mv-r').forEach(r => { const x = MAT(r.dataset.m);
      let q = parseFloat(r.querySelector('.mt-q input').value) || 0, S = [];
      if (x.dev) { S = r.querySelector('textarea').value.split(/[\n,]+/).map(s => s.trim().toUpperCase()).filter(Boolean); r.querySelectorAll('[data-held] input:checked').forEach(c => S.includes(c.value) || S.push(c.value)); if (S.length > q) q = S.length; }
      if (q > 0) add.push({ mat: x.id, qty: q, serials: S }); });
    if (!add.length) return toast('أدخل كمية أو سيريال واحد على الأقل', 'bad');
    add.forEach(a => DB.mov.push({ id: uid() + uid(), at: Date.now(), by: ME.id, tid: u, kind, mat: a.mat, qty: a.qty, serials: a.serials || [], note }));
    logA(`${isG ? 'تسليم' : 'استرجاع'} مواد ${isG ? 'إلى' : 'من'} ${U(u).name}: ${add.map(a => MAT(a.mat).name + ' ' + nf(a.qty)).join('، ')}`); save(); m.remove(); toast(isG ? 'سجل التسليم' : 'سجل الاسترجاع', 'ok'); renderDesk(); }; }

/* قائمة المواد في الإعدادات */
function matsCard() { const M = MATS(); return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>قائمة المواد</h3><small>المواد التي يسجلها الفني عند الحل</small><span class="sp"></span><button class="btn soft sm" data-act="matadd">${ic('plus')}إضافة مادة</button></div>
  <div class="tw"><table class="tbl"><thead><tr><th>المادة</th><th>الوحدة</th><th>النوع</th><th></th></tr></thead><tbody>${M.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.unit)}</td><td>${x.dev ? '<span class="bdg prog">جهاز بالعدد</span>' : x.sizes && x.sizes.length ? `<span class="bdg res">قطع بأطوال: ${x.sizes.join('، ')} متر</span>` : '<span class="bdg closed">بالكمية</span>'}</td><td><button class="btn sec sm" data-matedit="${x.id}">تعديل</button> <button class="btn dan sm" data-matdel="${x.id}">حذف</button></td></tr>`).join('')}</tbody></table></div></div>`; }
function matSheet(x) { const isNew = !x; x = x || { id: 'm' + uid(), name: '', unit: '', dev: false };
  const m = modal(isNew ? 'إضافة مادة' : 'تعديل مادة', `<div class="grid2"><div class="fld"><label>اسم المادة <i>*</i></label><input class="inp" id="maN" value="${esc(x.name)}" placeholder="مثال: كونكتر"></div><div class="fld"><label>الوحدة <i>*</i></label><input class="inp" id="maU" value="${esc(x.unit)}" placeholder="متر، قطعة، جهاز"></div></div>
    <div class="fld"><label>الأطوال بالمتر (للمواد التي تأتي قطعا مثل الكيبل)</label><input class="inp num" id="maZ" dir="ltr" value="${esc((x.sizes || []).join(', '))}" placeholder="40, 50, 100"><small class="hint">اتركه فارغا إذا كانت المادة تحسب بالكمية العادية</small></div>
    <label class="mt-none"><input type="checkbox" id="maD" ${x.dev ? 'checked' : ''}> جهاز (مثل ONU): يحسب بالعدد، والسيريال اختياري للمكتب عند التسليم</label>`, `<button class="btn grad" data-ok>حفظ</button>${isNew ? '' : '<button class="btn dan" data-del>حذف</button>'}<button class="btn sec" data-close>إلغاء</button>`);
  m.querySelector('[data-ok]').onclick = () => { const n = $('#maN').value.trim(), u = $('#maU').value.trim(); if (!n || !u) return toast('أكمل الاسم والوحدة', 'bad');
    const L = ALLMATS().map(o => ({ ...o })); const i = L.findIndex(o => o.id === x.id), z = $('#maZ').value.split(/[\s,،]+/).map(Number).filter(v => v > 0).sort((a, b) => a - b), o = { id: x.id, name: n, unit: z.length ? 'قطعة' : u, dev: $('#maD').checked, sizes: $('#maD').checked ? [] : z }; if (i > -1) L[i] = o; else L.push(o);
    DB.settings.mats = L; logA(`${isNew ? 'إضافة' : 'تعديل'} المادة ${n}`); save(); m.remove(); renderDesk(); };
  const del = m.querySelector('[data-del]'); if (del) del.onclick = async () => { m.remove(); await matDel(x.id); }; }
/* حذف مادة: إذا لها حركات سابقة تخفى فقط حتى يبقى السجل صحيحا */
async function matDel(id) { const x = ALLMATS().find(o => o.id === id); if (!x) return; const used = DB.mov.some(v => v.mat === id || String(v.mat).startsWith(id + ':'));
  if (!(await ask({ title: `حذف المادة ${esc(x.name)}`, text: used ? 'لهذه المادة حركات سابقة، ستختفي من القوائم والتسليم والصرف، ويبقى اسمها ظاهرا في السجلات القديمة.' : 'ستحذف المادة من القائمة.', tone: 'bad', icon: 'trash', ok: 'حذف' }))) return;
  DB.settings.mats = used ? ALLMATS().map(o => o.id === id ? { ...o, hidden: true } : o) : ALLMATS().filter(o => o.id !== id); logA(`حذف المادة ${x.name}`); save(); toast('حذفت المادة', 'ok'); renderDesk(); }

/* تقرير المواد */
function matsRep(mk) { const M = ITEMS(), [Y, Mo] = mk.split('-').map(Number), inM = v => monthKey(v.at) === mk, P = DB.mov.filter(inM);
  return { title: 'صرف المواد والعهدة', period: `${MON[Mo - 1]} ${Y}`, sum: M.slice(0, 2).map(x => [`${x.name} مصروف`, nf(P.filter(v => v.mat === x.id && v.kind === 'use').reduce((a, v) => a + v.qty, 0)) + ' ' + x.unit]).concat([['حركات الشهر', P.length], ['تذاكر بمواد', new Set(P.filter(v => v.kind === 'use').map(v => v.tk)).size]]),
    cols: ['الفني', ...M.flatMap(x => [`${x.name} مستلم`, `${x.name} مصروف`, `${x.name} الرصيد`])],
    rows: techs().map(u => [u.name, ...M.flatMap(x => { const q = k => nf(P.filter(v => v.tid === u.id && v.mat === x.id && v.kind === k).reduce((a, v) => a + v.qty, 0)); return [q('give'), q('use'), nf(bal(u.id, x.id))]; })]) }; }

/* خانة سيريال لكل جهاز مستخدم (إلزامية على الفني) */
function snFields(row) { const box = row && row.querySelector('.mt-sn'); if (!box) return; const n = Math.min(20, Math.max(0, parseInt(row.querySelector('.mt-q input').value) || 0)), cur = [...box.querySelectorAll('input')].map(i => i.value);
  box.innerHTML = Array.from({ length: n }, (_, k) => `<input class="inp num" dir="ltr" placeholder="سيريال الجهاز ${n > 1 ? k + 1 : ''}" value="${esc(cur[k] || '')}" autocapitalize="characters">`).join(''); }
