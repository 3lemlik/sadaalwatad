/* ===== المواد والعهدة =====
   حركات المواد في مجموعة mov: تسليم (give) واسترجاع (ret) من المكتب، وصرف (use) من الفني على التذكرة.
   رصيد الفني = المسلم - المسترجع - المصروف. الأجهزة تحسب بالعدد، والسيريال اختياري يسجله المكتب. */
const DEF_MATS = [{ id: 'cable', name: 'كيبل', unit: 'قطعة', dev: false, sizes: [40, 50, 100] }, { id: 'onu', name: 'ONU', unit: 'جهاز', dev: true }];
const ALLMATS = () => (DB.settings.mats && DB.settings.mats.length ? DB.settings.mats : DEF_MATS);
const MATS = () => ALLMATS().filter(m => !m.hidden);
/* المادة ذات الأطوال (مثل الكيبل) تتحول إلى بنود: كيبل 40 متر، كيبل 50 متر... وكل بند يعد بالقطعة */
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
      <div class="mt-tot" hidden><span>المبلغ المطلوب من المشترك</span><b class="num"></b></div>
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
    d.querySelector('#mtN').onchange = e => { d.querySelectorAll('.mt-l input').forEach(i => i.disabled = e.target.checked); tot(); };
    const tot = () => { d.querySelectorAll('.mt-i').forEach(r => { const q = parseFloat(r.querySelector('.mt-q input').value) || 0, over = !d.querySelector('#mtN').checked && q > bal(ME.id, r.dataset.m); let w = r.querySelector('.mt-w'); if (over && !w) { w = document.createElement('small'); w.className = 'mt-w'; w.textContent = 'غير مسجلة بعهدتك بهذا العدد، سيصل تنبيه للمكتب'; r.appendChild(w); } else if (!over && w) w.remove(); }); let s = 0; if (!d.querySelector('#mtN').checked) d.querySelectorAll('.mt-i').forEach(r => { s += (parseFloat(r.querySelector('.mt-q input').value) || 0) * sAt(r.dataset.m, Date.now()); }); const b = d.querySelector('.mt-tot'); b.hidden = !s; b.querySelector('b').textContent = fmtN(s) + ' د.ع'; };
    d.addEventListener('input', tot); d.addEventListener('click', () => setTimeout(tot, 0));
    d.addEventListener('input', e => { if (e.target.closest('.mt-q')) snFields(e.target.closest('.mt-i')); });
    document.body.appendChild(d); });
}
function applyUse(t, r) { const W = r.mats.map(x => { const b = bal(ME.id, x.mat); return x.qty > b ? { k: 'none', x } : b - x.qty <= 0 ? { k: 'zero', x } : null; }).filter(Boolean);
  setTimeout(() => W.forEach(w => { const n = MAT(w.x.mat).name, txt = w.k === 'none' ? `${ME.name} صرف ${n} بالتذكرة #${t.no} وهي غير مسجلة بعهدته` : `نفدت مادة ${n} من عهدة ${ME.name}`;
    DB.log.unshift({ id: uid() + uid(), at: Date.now(), by: ME.id, text: txt }); if (typeof notify === 'function') notify(['@staff'], w.k === 'none' ? 'مادة غير مسجلة بالعهدة' : 'نفدت مادة عند فني', txt, './?tk=' + t.id, 'mz' + w.x.mat); save(); }), 0);
  t.mats = r.mats; t.noMats = r.none; r.mats.forEach(x => DB.mov.push({ id: uid() + uid(), at: Date.now(), by: ME.id, tid: ME.id, kind: 'use', mat: x.mat, qty: x.qty, serials: x.serials || [], tk: t.id, tno: t.no })); }
/* سيريال الجهاز: إذا ركب الفني جهاز جديد يظهر هو، والقديم يبقى مكتوب جنبه */
const tkSerials = t => (t.mats || []).flatMap(x => x.serials || []);
function tkSerialDd(t) { const N = tkSerials(t), o = t.sub.serial || ''; if (!N.length) return `<span dir="ltr">${esc(o || '—')}</span>`;
  return `<span class="num" dir="ltr">${N.map(esc).join(' · ')}</span> <small class="hint">جهاز جديد${o && !N.includes(o) ? ` · القديم <span dir="ltr">${esc(o)}</span>` : ''}</small>`; }
const matsLine = t => t.noMats ? 'لم تستخدم مواد' : (t.mats || []).map(x => `${MAT(x.mat).name} ${nf(x.qty)} ${MAT(x.mat).unit}${x.serials && x.serials.length ? ' (' + x.serials.join('، ') + ')' : ''}`).join(' · ');
function matsBlock(t) { if (!t.mats && !t.noMats) return ''; return `<div class="sect">المواد المصروفة</div><div class="mt-tk">${t.noMats ? '<span class="hint">لم تستخدم مواد في هذه التذكرة</span>' : t.mats.map(x => `<div><b>${esc(MAT(x.mat).name)}</b><span class="num">${nf(x.qty)} ${esc(MAT(x.mat).unit)}</span>${x.serials && x.serials.length ? `<small class="num" dir="ltr">${x.serials.map(esc).join(' · ')}</small>` : ''}</div>`).join('')}${tkPrice(t)}</div>`; }
function tkPrice(t) { if (t.noMats || !t.mats) return ''; const U = DB.mov.filter(v => v.kind === 'use' && v.tk === t.id), L = U.length ? U : t.mats.map(x => ({ mat: x.mat, qty: x.qty, at: t.closedAt || Date.now() })), s = L.reduce((a, v) => a + v.qty * sAt(v.mat, v.at), 0), v = canP() ? movVal(L) : null;
  return s ? `<div class="mt-pr"><span>المبلغ على المشترك</span><b class="num">${iqd(s)}</b>${v && v.b ? `<small>الكلفة ${fmtN(v.b)} · الربح ${fmtN(s - v.b)}</small>` : ''}</div>` : ''; }

/* عهدة الفني في تطبيقه */
function myCustody() { const M = ITEMS(); return `<div class="card card-b cst"><div class="spd-h"><span class="spd-ic">${ic('box')}</span><div><b>عهدتي</b><small>المواد الموجودة بذمتك الآن</small></div></div>
  <div class="cst-g">${M.map(m => { const b = bal(ME.id, m.id), S = m.dev ? heldSerials(ME.id, m.id) : []; return `<div><small>${esc(m.name)}</small><b class="num ${b < 0 ? 'neg' : ''}">${nf(b)}</b><span>${esc(m.unit)}</span>${S.length ? `<em class="num" dir="ltr">${S.map(esc).join(' · ')}</em>` : ''}</div>`; }).join('')}</div></div>`; }

/* ===== المخزن والتسليم ===== */
KIND.in = ['تعزيز الكمية', 'closed'];
const lowOf = id => { const L = DB.settings.lowMin || {}; return L[id] != null ? L[id] : 3; };
function lowSheet() { const M = ITEMS();
  const m = modal('حد التنبيه للمواد', `<p class="hint" style="margin:0 0 12px">إذا نزل رصيد المخزن إلى هذا العدد أو أقل يصل إشعار للموظفين.</p><div class="tw"><table class="tbl pr-t"><thead><tr><th>المادة</th><th>بالمخزن</th><th>نبه عند</th></tr></thead><tbody>${M.map(x => `<tr data-lw="${x.id}"><td><b>${esc(x.name)}</b></td><td class="num">${nf(stock(x.id))}</td><td><input class="inp num" type="number" inputmode="numeric" min="0" value="${lowOf(x.id)}" dir="ltr"></td></tr>`).join('')}</tbody></table></div>`, `<button class="btn grad" data-ok>حفظ</button><button class="btn sec" data-close>إلغاء</button>`);
  m.querySelector('[data-ok]').onclick = () => { const L = {}; m.querySelectorAll('[data-lw]').forEach(r => { L[r.dataset.lw] = Math.max(0, +r.querySelector('input').value || 0); }); DB.settings.lowMin = L; logA('تعديل حد التنبيه للمواد'); save(); m.remove(); toast('تم الحفظ', 'ok'); renderDesk(); }; }
function stock(id) { let q = 0; DB.mov.forEach(v => { if (v.mat !== id) return; if (v.kind === 'in') q += v.qty; else if (v.kind === 'give') q -= v.qty; else if (v.kind === 'ret') q += v.qty; }); return q; }
const atTechs = id => techs().reduce((a, u) => a + bal(u.id, id), 0);
/* تحويل المواد ذات الأطوال إلى بنود مستقلة بنفس المعرفات حتى يبقى السجل مرتبطا */
const flatMats = () => itemsOf(ALLMATS()).map(({ parent, size, sizes, ...o }) => ({ ...o, hidden: !!(o.hidden || (parent && ALLMATS().find(m => m.id === parent || false) || {}).hidden) }));
const isDevName = n => /onu|ont|راوتر|router/i.test(n);

/* صفحة المواد والعهدة (المكتب) */
let MVT = '', SERQ = '';
let MVP = '';
function pMats(el) { if (MVP) needPer(MVP); const M = ITEMS(), T = techs(), L = DB.mov.filter(v => (!MVT || v.tid === MVT || (v.kind === 'in' && !MVT)) && inPer(v.at, MVP)).sort((a, b) => b.at - a.at).slice(0, 150), F = serialFind(SERQ);
  el.innerHTML = `<div class="ph"><div><h2>المواد والعهدة</h2></div><span class="sp"></span>${can('mats') ? `<button class="btn soft" data-lowset>${ic('bell')}حد التنبيه</button>` : ''}${canP() ? `<button class="btn soft" data-prices>${ic('edit')}الأسعار</button>` : ''}<button class="btn grad" data-mvin>${ic('plus')}إضافة مواد</button><button class="btn okb" data-cart="give">${ic('box')}تسليم لفني</button><button class="btn sec" data-cart="ret">${ic('back')}استرجاع</button></div>
  <div class="wh">${M.map(x => { const st = stock(x.id), at = atTechs(x.id), low = st <= lowOf(x.id); return `<div class="card wh-c ${low ? 'low' : ''}"><div class="wh-h"><b>${esc(x.name)}</b>${x.dev ? '<span class="bdg prog plain">جهاز</span>' : ''}<span class="sp"></span>${can('mats') ? `<button class="ib sm" data-matedit="${x.id}" title="تعديل">${ic('edit')}</button><button class="ib sm" data-matdel="${x.id}" title="حذف">${ic('trash')}</button>` : ''}</div>
    <div class="wh-n"><b class="num ${st < 0 ? 'neg' : ''}">${nf(st)}</b><span>${esc(x.unit)} بالمخزن</span></div><div class="wh-f"><span>عند الفنيين <b class="num">${nf(at)}</b></span>${low ? `<span class="wh-w">${st <= 0 ? 'نفد من المخزن' : 'قارب على النفاد'}</span>` : ''}</div>
    <button class="wh-add" data-mvin="${x.id}">${ic('plus')}تعزيز الكمية</button></div>`; }).join('')}${can('mats') ? `<button class="wh-new" data-mvin="new">${ic('plus')}<span>مادة جديدة</span></button>` : ''}</div>
  <div class="card" style="margin-top:18px"><div class="card-h"><h3>عهدة الفنيين</h3></div><div class="tw"><table class="tbl"><thead><tr><th>الفني</th>${M.map(m => `<th>${esc(m.name)}</th>`).join('')}<th></th></tr></thead>
   <tbody>${T.map(u => `<tr><td><span class="tech"><span class="av">${esc(initials(u.name))}</span>${esc(u.name)}</span></td>${M.map(m => { const b = bal(u.id, m.id), S = m.dev ? heldSerials(u.id, m.id) : []; return `<td><b class="num ${b < 0 ? 'neg' : ''}">${nf(b)}</b>${S.length ? `<small class="mt-sr num" dir="ltr">${S.map(esc).join(' · ')}</small>` : ''}</td>`; }).join('')}
    <td><button class="btn soft sm" data-cart="give" data-mt="${u.id}">تسليم</button> <button class="btn sec sm" data-cart="ret" data-mt="${u.id}">استرجاع</button></td></tr>`).join('') || `<tr><td colspan="${M.length + 2}" class="empty">لا يوجد فنيون.</td></tr>`}</tbody></table></div></div>
  ${debtCard()}<div class="cols" style="margin-top:18px"><div class="card"><div class="card-h mv-h"><h3>سجل الحركات</h3><span class="sp"></span>${perPick('mvP', MVP, true)}<select class="inp" id="mvT" style="width:auto;height:38px"><option value="">الكل</option>${T.map(u => `<option value="${u.id}" ${MVT === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></div>
    ${L.length ? `<div class="tw"><table class="tbl"><thead><tr><th>الوقت</th><th>الحركة</th><th>الفني</th><th>المادة</th><th>الكمية</th><th>التفاصيل</th><th></th></tr></thead><tbody>${L.map(v => `<tr><td>${dfmt(v.at)}</td><td><span class="bdg ${KIND[v.kind][1]}">${KIND[v.kind][0]}</span></td><td>${v.tid ? esc(U(v.tid).name) : '<span class="hint">المخزن</span>'}</td><td>${esc(MAT(v.mat).name)}</td><td class="num">${nf(v.qty)} ${esc(MAT(v.mat).unit)}</td><td>${v.tk ? `<button class="av-tk num" data-tk="${v.tk}">#${v.tno || ''}</button>` : ''}${v.serials && v.serials.length ? ` <small class="num" dir="ltr">${v.serials.map(esc).join(' · ')}</small>` : ''}${v.note ? ` <small>${esc(v.note)}</small>` : ''}</td><td>${can('mats') && v.kind !== 'use' ? `<button class="ib sm" data-mvdel="${v.id}" title="حذف الحركة">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد حركات بعد.</div>'}</div>
   <div class="card"><div class="card-h"><h3>البحث بالسيريال</h3></div><div class="card-b"><input class="inp num" id="srQ" dir="ltr" placeholder="اكتب سيريال الجهاز" value="${esc(SERQ)}">
    <div class="sr-r">${SERQ ? (F.length ? F.map(v => `<div class="sr-i"><span class="bdg ${KIND[v.kind][1]}">${KIND[v.kind][0]}</span><div><b>${v.kind === 'use' ? `ركب ${v.tno ? 'في التذكرة #' + v.tno : ''}${(DB.tickets.find(t => t.id === v.tk) || {}).sub ? ' عند ' + esc(DB.tickets.find(t => t.id === v.tk).sub.name) : ''}` : v.kind === 'in' ? 'دخل المخزن' : v.kind === 'give' ? 'سلم إلى ' + esc(U(v.tid).name) : 'استرجع من ' + esc(U(v.tid).name)}</b><small>${v.kind === 'use' ? esc(U(v.tid).name) + ' · ' : ''}${dfmt(v.at)}</small></div>${v.tk ? `<button class="btn sec sm" data-tk="${v.tk}">فتح</button>` : ''}</div>`).join('') : '<p class="hint">لا يوجد جهاز بهذا السيريال.</p>') : ''}</div></div></div></div>`;
  $('#mvT').onchange = e => { MVT = e.target.value; pMats(el); }; perBind(el, 'mvP', v => { MVP = v; pMats(el); });
  $('#srQ').oninput = e => { SERQ = e.target.value; const p = e.target.selectionStart; pMats(el); const q = $('#srQ'); q.focus(); q.setSelectionRange(p, p); }; }

/* إضافة مواد للمخزن: اسم المادة والعدد، والسيريال اختياري للأجهزة */
function inSheet(pre) { const M = ITEMS(), px = pre && pre !== 'new' ? MAT(pre) : null;
  const m = modal('تعزيز كمية المواد', `<div class="fld"><label>اسم المادة <i>*</i></label><input class="inp" id="inN" list="inL" value="${px ? esc(px.name) : ''}" placeholder="مثال: كيبل 50 متر، ONU"><datalist id="inL">${M.map(x => `<option value="${esc(x.name)}">`).join('')}</datalist></div>
    <div class="grid2"><div class="fld"><label>العدد <i>*</i></label><input class="inp num" id="inQ" type="number" inputmode="numeric" min="1" placeholder="0"></div><div class="fld"><label>الوحدة</label><input class="inp" id="inU" value="${px ? esc(px.unit) : 'قطعة'}"></div></div>
    <label class="mt-none"><input type="checkbox" id="inD" ${px && px.dev ? 'checked' : ''}> جهاز (مثل ONU)</label>
    <div class="fld" id="inSW" style="${px && px.dev ? '' : 'display:none'}"><label>السيريالات (اختياري)</label><textarea class="inp num" id="inS" rows="4" dir="ltr" placeholder="سيريال كل جهاز في سطر"></textarea><small class="hint">إذا كتبتها يمكنك البحث عنها لاحقا ومعرفة أين ركب كل جهاز</small></div>
    <div class="fld"><label>ملاحظة</label><input class="inp" id="inNt" placeholder="مثال: وجبة من المورد"></div>`, `<button class="btn grad" data-ok>${ic('plus')}إضافة للمخزن</button><button class="btn sec" data-close>إلغاء</button>`);
  const sync = () => { const n = $('#inN').value.trim(), ex = M.find(x => x.name.trim() === n); if (ex) { $('#inU').value = ex.unit; $('#inD').checked = !!ex.dev; $('#inU').disabled = $('#inD').disabled = true; } else { $('#inU').disabled = $('#inD').disabled = false; if (isDevName(n)) $('#inD').checked = true; } $('#inSW').style.display = $('#inD').checked ? '' : 'none'; };
  $('#inN').oninput = sync; $('#inD').onchange = sync; sync();
  m.querySelector('[data-ok]').onclick = () => { const n = $('#inN').value.trim(), S = $('#inS').value.split(/[\n,]+/).map(x => x.trim().toUpperCase()).filter(Boolean); let q = parseFloat($('#inQ').value) || 0; if ($('#inD').checked && S.length > q) q = S.length;
    if (!n) return toast('اكتب اسم المادة', 'bad'); if (!(q > 0)) return toast('اكتب العدد', 'bad');
    let x = M.find(o => o.name.trim() === n);
    if (!x) { if (!can('mats')) return toast('إضافة مادة جديدة للمدير فقط، اختر من المواد الموجودة', 'bad'); x = { id: 'm' + uid() + uid(), name: n, unit: $('#inU').value.trim() || 'قطعة', dev: $('#inD').checked }; DB.settings.mats = flatMats().concat(x); }
    DB.mov.push({ id: uid() + uid(), at: Date.now(), by: ME.id, kind: 'in', mat: x.id, qty: q, serials: x.dev ? S : [], note: $('#inNt').value.trim() });
    logA(`إضافة ${nf(q)} ${x.unit} ${x.name} للمخزن`); save(); m.remove(); toast(`أضيف ${nf(q)} ${x.name} للمخزن`, 'ok'); renderDesk(); }; }

/* التسليم والاسترجاع بمربعات المواد */
function cartSheet(kind, tid) { const isG = kind === 'give', T = techs(), C = {}; let U0 = tid || '';
  const m = modal(isG ? 'تسليم مواد لفني' : 'استرجاع مواد من فني', `<div class="fld"><label>الفني</label><div class="ct-u">${T.map(u => `<button type="button" class="ct-t ${u.id === U0 ? 'on' : ''}" data-ctu="${u.id}"><span class="av">${esc(initials(u.name))}</span>${esc(u.name)}</button>`).join('') || '<span class="hint">لا يوجد فنيون</span>'}</div></div>
    <div class="fld"><label>${isG ? 'اضغط على المادة لإضافتها' : 'اضغط على المادة المسترجعة'}</label><div class="ct-g" id="ctG"></div></div>
    <div class="fld"><label>ملاحظة</label><input class="inp" id="ctN" placeholder="اختياري"></div>`, `<div class="ct-sum" id="ctS"></div><button class="btn grad" data-ok>${isG ? 'تسليم' : 'استرجاع'}</button>`);
  const avail = x => isG ? stock(x.id) : (U0 ? bal(U0, x.id) : 0);
  const draw = () => { $('#ctG').innerHTML = ITEMS().map(x => { const q = C[x.id] ? C[x.id].q : 0, a = avail(x); return `<div class="ct-c ${q ? 'on' : ''}" data-ctc="${x.id}"><div class="ct-h"><b>${esc(x.name)}</b><small>${isG ? 'بالمخزن' : 'بعهدته'} <span class="num">${nf(a)}</span></small></div>
      ${q ? `<div class="ct-q"><button type="button" class="ib sm" data-cq="-1">${ic('minus')}</button><input class="inp num" type="number" min="0" value="${q}" data-cqi><button type="button" class="ib sm" data-cq="1">${ic('plus')}</button></div>${x.dev ? `<details class="mv-sr" ${C[x.id].s ? 'open' : ''}><summary>السيريالات (اختياري)</summary><textarea class="inp num" rows="2" dir="ltr" data-cs placeholder="سيريال كل جهاز في سطر">${esc(C[x.id].s || '')}</textarea></details>` : ''}` : `<span class="ct-p">${ic('plus')}</span>`}</div>`; }).join('');
    const items = Object.entries(C).filter(([, v]) => v.q > 0), nm = U0 ? U(U0).name : '';
    $('#ctS').innerHTML = items.length ? `${items.map(([k, v]) => `<span><b class="num">${nf(v.q)}</b> ${esc(MAT(k).name)}</span>`).join('')}${nm ? `<em>${isG ? 'إلى' : 'من'} ${esc(nm)}</em>` : ''}` : '<span class="hint">لم تختر مواد بعد</span>'; };
  draw();
  m.addEventListener('click', e => { const u = e.target.closest('[data-ctu]'); if (u) { U0 = u.dataset.ctu; m.querySelectorAll('[data-ctu]').forEach(b => b.classList.toggle('on', b === u)); return draw(); }
    const c = e.target.closest('[data-ctc]'); if (!c) return; const id = c.dataset.ctc, qb = e.target.closest('[data-cq]');
    if (qb) { C[id].q = Math.max(0, C[id].q + +qb.dataset.cq); if (!C[id].q) delete C[id]; return draw(); }
    if (e.target.closest('input,textarea,details,summary')) return; if (!C[id]) { C[id] = { q: 1 }; draw(); } });
  m.addEventListener('input', e => { const c = e.target.closest('[data-ctc]'); if (!c) return; const id = c.dataset.ctc; if (e.target.matches('[data-cqi]')) { C[id].q = Math.max(0, parseFloat(e.target.value) || 0); const s = $('#ctS'); const items = Object.entries(C).filter(([, v]) => v.q > 0); s.innerHTML = items.map(([k, v]) => `<span><b class="num">${nf(v.q)}</b> ${esc(MAT(k).name)}</span>`).join(''); } if (e.target.matches('[data-cs]')) C[id].s = e.target.value; });
  m.querySelector('[data-ok]').onclick = () => { if (!U0) return toast('اختر الفني', 'bad'); const items = Object.entries(C).filter(([, v]) => v.q > 0); if (!items.length) return toast('اختر مادة واحدة على الأقل', 'bad');
    const note = $('#ctN').value.trim(); items.forEach(([k, v]) => { const S = (v.s || '').split(/[\n,]+/).map(x => x.trim().toUpperCase()).filter(Boolean); DB.mov.push({ id: uid() + uid(), at: Date.now(), by: ME.id, tid: U0, kind, mat: k, qty: Math.max(v.q, S.length), serials: S, note }); });
    logA(`${isG ? 'تسليم' : 'استرجاع'} مواد ${isG ? 'إلى' : 'من'} ${U(U0).name}: ${items.map(([k, v]) => MAT(k).name + ' ' + nf(v.q)).join('، ')}`); save(); m.remove(); toast(isG ? `سلمت المواد إلى ${U(U0).name}` : 'سجل الاسترجاع', 'ok'); renderDesk(); }; }
const movSheet = cartSheet;
function matsCard() { return ''; }

/* تعديل وحذف مادة (المدير) */
function matSheet(x) { if (!x) return inSheet('new');
  const m = modal('تعديل مادة', `<div class="grid2"><div class="fld"><label>اسم المادة <i>*</i></label><input class="inp" id="maN" value="${esc(x.name)}"></div><div class="fld"><label>الوحدة <i>*</i></label><input class="inp" id="maU" value="${esc(x.unit)}"></div></div>
    <label class="mt-none"><input type="checkbox" id="maD" ${x.dev ? 'checked' : ''}> جهاز (مثل ONU)</label>`, `<button class="btn grad" data-ok>حفظ</button><button class="btn sec" data-close>إلغاء</button>`);
  m.querySelector('[data-ok]').onclick = () => { const n = $('#maN').value.trim(), u = $('#maU').value.trim(); if (!n || !u) return toast('أكمل الاسم والوحدة', 'bad');
    DB.settings.mats = flatMats().map(o => o.id === x.id ? { ...o, name: n, unit: u, dev: $('#maD').checked } : o); logA(`تعديل المادة ${n}`); save(); m.remove(); renderDesk(); }; }
async function matDel(id) { const x = MAT(id); const used = DB.mov.some(v => v.mat === id);
  if (!(await ask({ title: `حذف المادة ${esc(x.name)}`, text: used ? 'لهذه المادة حركات سابقة، ستختفي من المخزن والتسليم والصرف، ويبقى اسمها ظاهرا في السجلات القديمة.' : 'ستحذف المادة من القائمة.', tone: 'bad', icon: 'trash', ok: 'حذف' }))) return;
  DB.settings.mats = used ? flatMats().map(o => o.id === id ? { ...o, hidden: true } : o) : flatMats().filter(o => o.id !== id); logA(`حذف المادة ${x.name}`); save(); toast('حذفت المادة', 'ok'); renderDesk(); }

/* أسعار المواد: سجل لكل بند [{at, b: الشراء, s: البيع}]، وكل حركة تنحسب بالسعر اللي جان وكتها */
const canP = () => typeof can === 'function' && can('price');
const PRC = () => (DB.prices && DB.prices.items) || {};
function pAt(id, at) { const H = PRC()[id]; if (!H || !H.length) return null; let r = H[0]; H.forEach(h => { if (h.at <= at) r = h; }); return r; }
const pNow = id => pAt(id, Date.now());
/* سعر البيع منفصل حتى يشوفه الفني والموظفين، وسعر الشراء يبقى مخفي */
const SALE = () => (DB.sale && DB.sale.items) || {};
function sAt(id, at) { const H = SALE()[id]; if (!H || !H.length) return 0; let r = H[0]; H.forEach(h => { if (h.at <= at) r = h; }); return r.s || 0; }
/* ذمة الفني: قيمة المواد المصروفة للمشتركين بسعر البيع ناقص ما سدده للمكتب، والتسديد يغطي الأقدم أولا */
function techDebt(tid) { const U = DB.mov.filter(v => v.kind === 'use' && v.tid === tid).sort((a, b) => a.at - b.at).map(v => ({ v, amt: v.qty * sAt(v.mat, v.at) })).filter(x => x.amt > 0);
  const total = U.reduce((a, x) => a + x.amt, 0), paid = DB.pay.filter(p => p.tid === tid).reduce((a, p) => a + p.amt, 0); let left = paid; const open = [];
  U.forEach(x => { const c = Math.min(left, x.amt); left -= c; if (x.amt - c > 0.5) open.push({ v: x.v, amt: x.amt - c, part: c > 0 }); });
  return { total, paid, bal: Math.max(0, total - paid), open, U }; }
function myDebt() { const d = techDebt(ME.id), P = DB.pay.filter(p => p.tid === ME.id).sort((a, b) => b.at - a.at).slice(0, 5); if (!d.total && !P.length) return '';
  return `<div class="card card-b dbt"><div class="spd-h"><span class="spd-ic">${ic('swap')}</span><div><b>المبلغ بذمتك</b><small>قيمة المواد المصروفة للمشتركين ولم تسدد للمكتب</small></div></div>
  <div class="dbt-n"><b class="num ${d.bal ? 'neg' : ''}">${fmtN(d.bal)}</b><span>د.ع</span></div>
  ${d.open.length ? `<div class="dbt-l">${d.open.slice().reverse().map(o => `<div><span>${esc(MAT(o.v.mat).name)} <i class="num">× ${nf(o.v.qty)}</i>${o.v.tno ? ` <small class="num">#${o.v.tno}</small>` : ''}${o.part ? ' <small>متبقي</small>' : ''}</span><b class="num">${fmtN(o.amt)}</b></div>`).join('')}</div>` : '<p class="hint" style="margin:6px 0 0">لا يوجد مبلغ بذمتك</p>'}
  ${P.length ? `<div class="dbt-p"><small>آخر التسديدات</small>${P.map(p => `<div><span>${dfmt(p.at)} · استلمه ${esc(U(p.by).name)}</span><b class="num">${fmtN(p.amt)}</b></div>`).join('')}</div>` : ''}</div>`; }
/* ذمم الفنيين عند المكتب */
function debtCard() { const R = techs().map(u => ({ u, d: techDebt(u.id), last: DB.pay.filter(p => p.tid === u.id).sort((a, b) => b.at - a.at)[0] })).filter(r => r.d.total || r.last).sort((a, b) => b.d.bal - a.d.bal); if (!R.length) return '';
  return `<div class="card" style="margin-top:18px"><div class="card-h"><h3>المبالغ بذمة الفنيين</h3><small>${fmtN(R.reduce((a, r) => a + r.d.bal, 0))} د.ع</small></div><div class="tw"><table class="tbl"><thead><tr><th>الفني</th><th>بذمته</th><th>آخر تسديد</th><th></th></tr></thead><tbody>${R.map(r => `<tr><td><span class="tech"><span class="av">${esc(initials(r.u.name))}</span>${esc(r.u.name)}</span></td><td><b class="num ${r.d.bal ? 'neg' : ''}">${fmtN(r.d.bal)}</b> د.ع</td><td>${r.last ? `<span class="num">${fmtN(r.last.amt)}</span> · ${dfmt(r.last.at)} · ${esc(U(r.last.by).name)}` : '—'}</td><td>${r.d.bal ? `<button class="btn okb sm" data-pay="${r.u.id}">${ic('ck')}استلام مبلغ</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`; }
function paySheet(tid) { const u = U(tid), d = techDebt(tid);
  const m = modal(`استلام مبلغ من ${esc(u.name)}`, `<div class="dbt-n" style="margin-bottom:10px"><small class="hint">بذمته الآن</small><b class="num neg">${fmtN(d.bal)}</b><span>د.ع</span></div>
    <div class="dbt-l" style="max-height:220px;overflow:auto">${d.open.map(o => `<div><span>${esc(MAT(o.v.mat).name)} <i class="num">× ${nf(o.v.qty)}</i>${o.v.tno ? ` <small class="num">#${o.v.tno}</small>` : ''} <small>${dfmt(o.v.at)}</small></span><b class="num">${fmtN(o.amt)}</b></div>`).join('')}</div>
    <div class="grid2" style="margin-top:12px"><div class="fld"><label>المبلغ المستلم <i>*</i></label><input class="inp num" id="pyA" type="number" inputmode="numeric" min="1" value="${Math.round(d.bal)}" dir="ltr"></div><div class="fld"><label>ملاحظة</label><input class="inp" id="pyN" placeholder="اختياري"></div></div>`,
    `<button class="btn okb" data-ok>${ic('ck')}تأكيد الاستلام</button><button class="btn sec" data-close>إلغاء</button>`);
  m.querySelector('[data-ok]').onclick = () => { const a = Math.round(+$('#pyA').value || 0); if (!(a > 0)) return toast('اكتب المبلغ', 'bad'); if (a > Math.round(d.bal)) return toast('المبلغ أكبر مما بذمته', 'bad');
    let left = a; const items = []; d.open.forEach(o => { if (left <= 0) return; const c = Math.min(left, o.amt); left -= c; items.push({ mat: o.v.mat, qty: o.v.qty, amt: Math.round(c), tk: o.v.tk || '', tno: o.v.tno || '', ...(c < o.amt - 0.5 || o.part ? { part: true } : {}) }); });
    DB.pay.push({ id: uid() + uid(), at: Date.now(), by: ME.id, tid, amt: a, items, note: $('#pyN').value.trim() }); logA(`استلام ${fmtN(a)} د.ع من ${u.name}`); save(); m.remove(); toast(`سجل استلام ${fmtN(a)} د.ع`, 'ok'); renderDesk(); }; }
/* صفحة الحسابات: المبالغ المستلمة وذمم الفنيين بمكان واحد */
let FINP = monthKey(Date.now()), FINU = '', FINT = '';
function pFin(el) { needPer(FINP); const P = DB.pay.filter(p => inPer(p.at, FINP) && (!FINU || p.by === FINU) && (!FINT || p.tid === FINT)).sort((a, b) => b.at - a.at), T = techs(), S = staffUsers();
  const got = P.reduce((a, p) => a + p.amt, 0), owe = T.reduce((a, u) => a + techDebt(u.id).bal, 0), UZ = DB.mov.filter(v => v.kind === 'use' && inPer(v.at, FINP) && (!FINT || v.tid === FINT)), sale = UZ.reduce((a, v) => a + v.qty * sAt(v.mat, v.at), 0), mv = canP() ? movVal(UZ) : null;
  const byU = [...new Set(P.map(p => p.by))].map(id => ({ u: U(id), a: P.filter(p => p.by === id).reduce((s, p) => s + p.amt, 0), n: P.filter(p => p.by === id).length })).sort((a, b) => b.a - a.a);
  const itemsTxt = p => (p.items || []).map(i => `${esc(MAT(i.mat).name)}\u200F ${i.part ? '(جزء)' : '× ' + nf(i.qty)}${i.tno ? ` <small class="hint">تذكرة <span class="num">${i.tno}</span></small>` : ''}`).join('<br>') || '—';
  el.innerHTML = `<div class="ph"><div><h2>الحسابات</h2></div><span class="sp"></span>${perPick('fnP', FINP)}<select class="inp" id="fnU" style="width:auto;height:38px"><option value="">كل الموظفين</option>${S.map(u => `<option value="${u.id}" ${FINU === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select><select class="inp" id="fnT" style="width:auto;height:38px"><option value="">كل الفنيين</option>${T.map(u => `<option value="${u.id}" ${FINT === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select><button class="btn grad" data-finrep>${ic('eye')}التقرير</button></div>
  <div class="kpis"><div class="card kpi k3"><div class="t">المستلم من الفنيين${ic('ck')}</div><b class="num">${fmtN(got)}</b><small>${P.length} تسديد · د.ع</small></div><div class="card kpi k4"><div class="t">بذمة الفنيين الآن${ic('alert')}</div><b class="num">${fmtN(owe)}</b><small>لم يسدد بعد · د.ع</small></div><div class="card kpi k1"><div class="t">قيمة المواد المصروفة${ic('box')}</div><b class="num">${fmtN(sale)}</b><small>بسعر البيع خلال الفترة</small></div>${mv ? `<div class="card kpi k2"><div class="t">الربح${ic('rep')}</div><b class="num">${fmtN(sale - mv.b)}</b><small>الكلفة ${fmtN(mv.b)} د.ع</small></div>` : ''}</div>
  ${debtCard()}
  <div class="cols" style="margin-top:18px"><div class="card"><div class="card-h"><h3>سجل التسديدات</h3><small>${perName(FINP)}</small></div>${P.length ? `<div class="tw"><table class="tbl"><thead><tr><th>الوقت</th><th>الفني</th><th>استلمه</th><th>المبلغ</th><th>عن المواد</th><th></th></tr></thead><tbody>${P.map(p => `<tr><td>${dfmt(p.at)}</td><td>${esc(U(p.tid).name)}</td><td>${esc(U(p.by).name)}</td><td><b class="num">${fmtN(p.amt)}</b></td><td class="fn-i">${itemsTxt(p)}${p.note ? `<small class="hint"> · ${esc(p.note)}</small>` : ''}</td><td>${isAdmin() ? `<button class="ib sm" data-paydel="${p.id}" title="حذف">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد تسديدات في هذه الفترة.</div>'}</div>
   <div class="card"><div class="card-h"><h3>المبالغ عند الموظفين</h3></div>${byU.length ? `<div class="fn-u">${byU.map(r => `<div><span class="av">${esc(initials(r.u.name || ''))}</span><b>${esc(r.u.name || '')}</b><span class="sp"></span><small>${r.n} تسديد</small><b class="num">${fmtN(r.a)}</b></div>`).join('')}</div>` : '<div class="empty">لا يوجد.</div>'}</div></div>`;
  perBind(el, 'fnP', v => { FINP = v; pFin(el); }); $('#fnU').onchange = e => { FINU = e.target.value; pFin(el); }; $('#fnT').onchange = e => { FINT = e.target.value; pFin(el); }; }

/* تقرير المبالغ المستلمة: كل موظف شكد استلم، ومن منو، وعن أي مواد */
function payRep(mk) { const P = DB.pay.filter(p => inPer(p.at, mk)), S = [...new Set(P.map(p => p.by))].map(id => U(id));
  const agg = L => { const o = {}; L.forEach(p => (p.items || []).forEach(i => { const x = o[i.mat] = o[i.mat] || { q: 0, a: 0, pt: 0 }; if (i.part) x.pt++; else x.q += i.qty; x.a += i.amt; })); return Object.entries(o).map(([k, x]) => `${MAT(k).name}\u200F: ${x.q ? nf(x.q) : ''}${x.pt ? (x.q ? ' + ' : '') + 'جزء' : ''} (${fmtN(x.a)})`).join('\n') || '—'; };
  const R = S.map(u => { const L = P.filter(p => p.by === u.id), T = [...new Set(L.map(p => p.tid))]; return { u, amt: L.reduce((a, p) => a + p.amt, 0), from: T.map(t => `${U(t).name}\u200F: ${fmtN(L.filter(p => p.tid === t).reduce((a, p) => a + p.amt, 0))}`).join('\n'), mats: agg(L), n: L.length }; }).sort((a, b) => b.amt - a.amt);
  const out = techs().reduce((a, u) => a + techDebt(u.id).bal, 0);
  return { title: 'المبالغ المستلمة من الفنيين', period: perName(mk), sum: [['المستلم', iqd(P.reduce((a, p) => a + p.amt, 0))], ['عدد التسديدات', P.length], ['بذمة الفنيين الآن', iqd(out)]],
    cols: ['الموظف', 'المبلغ المستلم', 'التسديدات', 'من الفنيين', 'عن المواد'], rows: R.map(r => [r.u.name, fmtN(r.amt), r.n, r.from, r.mats]) }; }
const iqd = n => fmtN(n) + ' د.ع';
function movVal(L) { let b = 0, s = 0, miss = 0; L.forEach(v => { const p = pAt(v.mat, v.at); if (!p) { miss++; return; } b += (p.b || 0) * v.qty; s += (p.s || 0) * v.qty; }); return { b, s, p: s - b, miss }; }
function priceSheet() { const M = ITEMS();
  const m = modal('أسعار المواد', `<p class="hint" style="margin:0 0 12px">السعر الجديد يطبق على الصرف من الآن، والتقارير السابقة تبقى بأسعارها.</p><div class="tw"><table class="tbl pr-t"><thead><tr><th>المادة</th><th>سعر الشراء</th><th>سعر البيع</th><th>الربح</th></tr></thead><tbody>${M.map(x => { const p = pNow(x.id) || {}; return `<tr data-pr="${x.id}"><td><b>${esc(x.name)}</b><small class="hint"> / ${esc(x.unit)}</small></td><td><input class="inp num" type="number" inputmode="numeric" min="0" data-pb value="${p.b != null ? p.b : ''}" placeholder="0" dir="ltr"></td><td><input class="inp num" type="number" inputmode="numeric" min="0" data-ps value="${p.s != null ? p.s : ''}" placeholder="0" dir="ltr"></td><td class="num pr-p"></td></tr>`; }).join('')}</tbody></table></div>`, `<button class="btn grad" data-ok>حفظ الأسعار</button><button class="btn sec" data-close>إلغاء</button>`);
  const calc = () => m.querySelectorAll('[data-pr]').forEach(r => { const b = +r.querySelector('[data-pb]').value || 0, s = +r.querySelector('[data-ps]').value || 0, c = r.querySelector('.pr-p'); c.textContent = b || s ? fmtN(s - b) : '—'; c.style.color = s - b < 0 ? 'var(--bad)' : ''; });
  m.addEventListener('input', calc); calc();
  m.querySelector('[data-ok]').onclick = async () => { const P = JSON.parse(JSON.stringify(PRC())), now = Date.now(), ch = [];
    m.querySelectorAll('[data-pr]').forEach(r => { const id = r.dataset.pr, bi = r.querySelector('[data-pb]').value, si = r.querySelector('[data-ps]').value; if (bi === '' && si === '') return; const b = +bi || 0, s = +si || 0, c = pNow(id);
      if (c && c.b === b && c.s === s) return; (P[id] = P[id] || []).push({ at: now, b, s }); ch.push(MAT(id).name); });
    if (!ch.length) return m.remove();
    const SP = {}; Object.entries(P).forEach(([k, H]) => { SP[k] = H.map(h => ({ at: h.at, s: h.s })); });
    try { await FS.doc('prices/main').set({ items: P, at: now, by: ME.id }); await FS.doc('prices/sale').set({ items: SP, at: now }); DB.prices = { items: P }; DB.sale = { items: SP }; logA(`تعديل أسعار: ${ch.join('، ')}`); save(); m.remove(); toast('تم حفظ الأسعار', 'ok'); renderDesk(); }
    catch (e) { toast(e.code === 'permission-denied' ? 'قواعد Firebase غير محدثة' : 'تعذر الحفظ', 'bad'); } }; }

/* تقرير المواد */
/* تقرير صرف المواد: الفني، كم صرف، وشنو صرف */
const matTxt = L => L.filter(([, q]) => q).map(([x, q]) => `${x.name}\u200F: ${nf(q)}`).join('\n') || '—';
function matsRep(mk) { const M = ITEMS(), P = DB.mov.filter(v => v.kind === 'use' && inPer(v.at, mk)), q = (L, id) => L.filter(v => v.mat === id).reduce((a, v) => a + v.qty, 0);
  const R = techs().map(u => { const X = P.filter(v => v.tid === u.id); return { u, n: X.reduce((a, v) => a + v.qty, 0), tk: new Set(X.map(v => v.tk)).size, L: M.map(x => [x, q(X, x.id)]) }; }).sort((a, b) => b.n - a.n);
  return { title: 'صرف المواد', period: perName(mk), sum: [['المصروف', nf(P.reduce((a, v) => a + v.qty, 0))], ['تذاكر بمواد', new Set(P.map(v => v.tk)).size], ...M.map(x => [x.name, q(P, x.id)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => [n, nf(v)])],
    cols: ['الفني', 'عدد المصروف', 'تذاكر', 'المواد المصروفة'], rows: R.map(r => [r.u.name, nf(r.n), r.tk, matTxt(r.L)]), ...(canP() ? priceCols(P, R) : {}) }; }
function priceCols(P, R) { const t = movVal(P), V = R.map(r => movVal(P.filter(v => v.tid === r.u.id)));
  return { sum: [['المصروف', nf(P.reduce((a, v) => a + v.qty, 0))], ['الكلفة', iqd(t.b)], ['البيع', iqd(t.s)], ['الربح', iqd(t.p)], ...(t.miss ? [['بدون سعر', t.miss + ' حركة']] : [])], cols: ['الفني', 'عدد المصروف', 'تذاكر', 'المواد المصروفة', 'الكلفة', 'البيع', 'الربح'],
    rows: R.map((r, i) => [r.u.name, nf(r.n), r.tk, matTxt(r.L), fmtN(V[i].b), fmtN(V[i].s), fmtN(V[i].p)]) }; }
/* تقرير العهدة: شنو بعهدة كل فني الآن */
function custRep() { const M = ITEMS(), R = techs().map(u => { const L = M.map(x => [x, Math.max(0, bal(u.id, x.id))]); return { u, n: L.reduce((a, [, q]) => a + q, 0), L }; }).sort((a, b) => b.n - a.n);
  return { title: 'عهدة الفنيين', period: `لغاية ${perName(dayKey(Date.now()) + '~' + dayKey(Date.now())).replace('يوم ', '')}`, sum: [['مجموع العهدة', nf(R.reduce((a, r) => a + r.n, 0))], ...M.map(x => [x.name, R.reduce((a, r) => a + Math.max(0, bal(r.u.id, x.id)), 0)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => [n, nf(v)])],
    cols: ['الفني', 'عدد القطع', 'المواد'], rows: R.map(r => [r.u.name, nf(r.n), matTxt(r.L)]), ...(canP() ? (() => { const V = R.map(r => r.L.reduce((a, [x, q]) => a + q * ((pNow(x.id) || {}).b || 0), 0));
      return { sum: [['مجموع العهدة', nf(R.reduce((a, r) => a + r.n, 0))], ['قيمتها بسعر الشراء', iqd(V.reduce((a, v) => a + v, 0))]], cols: ['الفني', 'عدد القطع', 'المواد', 'القيمة'], rows: R.map((r, i) => [r.u.name, nf(r.n), matTxt(r.L), fmtN(V[i])]) }; })() : {}) }; }

/* خانة سيريال لكل جهاز مستخدم (إلزامية على الفني) */
function snFields(row) { const box = row && row.querySelector('.mt-sn'); if (!box) return; const n = Math.min(20, Math.max(0, parseInt(row.querySelector('.mt-q input').value) || 0)), cur = [...box.querySelectorAll('input')].map(i => i.value);
  box.innerHTML = Array.from({ length: n }, (_, k) => `<input class="inp num" dir="ltr" placeholder="سيريال الجهاز ${n > 1 ? k + 1 : ''}" value="${esc(cur[k] || '')}" autocapitalize="characters">`).join(''); }
