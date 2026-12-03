/* ===== التبليغات: يكتبها المكتب أو المدير، ويطلع عليها الفنيون مع تأكيد القراءة ===== */
const annFor = uid => DB.ann.filter(a => (a.aud || []).includes('all') || (a.aud || []).includes(uid)).sort((a, b) => b.at - a.at);
const annUnread = uid => annFor(uid).filter(a => !(a.reads || {})[uid]);
const annTargets = a => (a.aud || []).includes('all') ? techs() : techs().filter(u => a.aud.includes(u.id));

/* صفحة التبليغات (المكتب) */
function pAnn(el) { const L = DB.ann.slice().sort((a, b) => b.at - a.at);
  el.innerHTML = `<div class="ph"><div><h2>التبليغات</h2><p>تبليغات رسمية تصل إلى الفنيين، مع معرفة من اطلع عليها.</p></div><span class="sp"></span><button class="btn grad" data-annnew>${ic('plus')}تبليغ جديد</button></div>
  ${L.length ? `<div class="an-l">${L.map(a => { const T = annTargets(a), r = T.filter(u => (a.reads || {})[u.id]).length; return `<div class="card an-c ${a.prio === 'imp' ? 'imp' : ''}" data-anv="${a.id}">
    <div class="an-h">${a.prio === 'imp' ? `<span class="bdg urg">${ic('alert')}مهم</span>` : ''}<b>${esc(a.title)}</b><span class="sp"></span><small>${dfmt(a.at)}</small></div>
    <p>${esc(a.body).replace(/\n/g, '<br>')}</p>
    <div class="an-f"><span>${(a.aud || []).includes('all') ? 'إلى كل الفنيين' : 'إلى ' + T.map(u => esc(u.name)).join('، ')}</span><span class="sp"></span><span class="an-r ${r === T.length && T.length ? 'ok' : ''}">${ic('ck')}اطلع ${r} من ${T.length}</span><small>بواسطة ${esc(U(a.by).name)}</small></div></div>`; }).join('')}</div>`
    : `<div class="card"><div class="drw-empty">${ic('bell')}<b>لا توجد تبليغات بعد</b><span>اكتب تبليغا ليصل إلى الفنيين في تطبيقهم.</span></div></div>`}`; }
function annSheet() { const T = techs();
  const m = modal('تبليغ جديد', `<div class="fld"><label>العنوان <i>*</i></label><input class="inp" id="anT" placeholder="مثال: تغيير موعد الدوام يوم الخميس"></div>
    <div class="fld"><label>نص التبليغ <i>*</i></label><textarea class="inp" id="anB" rows="5" placeholder="اكتب التفاصيل كاملة"></textarea></div>
    <div class="fld"><label>يصل إلى</label><div class="mt-s"><label class="chipc"><input type="checkbox" id="anAll" checked><span>كل الفنيين</span></label>${T.map(u => `<label class="chipc an-u"><input type="checkbox" value="${u.id}" disabled><span>${esc(u.name)}</span></label>`).join('')}</div></div>
    <label class="mt-none"><input type="checkbox" id="anI"> تبليغ مهم: يظهر للفني فور فتح التطبيق ولا يختفي حتى يؤكد الاطلاع</label>`,
    `<button class="btn grad" data-ok>${ic('bell')}إرسال التبليغ</button><button class="btn sec" data-close>إلغاء</button>`);
  $('#anAll').onchange = e => m.querySelectorAll('.an-u input').forEach(i => { i.disabled = e.target.checked; if (e.target.checked) i.checked = false; });
  m.querySelector('[data-ok]').onclick = () => { const t = $('#anT').value.trim(), b = $('#anB').value.trim(); if (!t || !b) return toast('اكتب العنوان والنص', 'bad');
    const aud = $('#anAll').checked ? ['all'] : [...m.querySelectorAll('.an-u input:checked')].map(i => i.value); if (!aud.length) return toast('اختر فنيا واحدا على الأقل', 'bad');
    DB.ann.push({ id: uid() + uid(), at: Date.now(), by: ME.id, title: t, body: b, aud, prio: $('#anI').checked ? 'imp' : 'normal', reads: {} }); logA(`إرسال تبليغ: ${t}`); save(); m.remove(); toast('أُرسل التبليغ', 'ok'); renderDesk(); }; }
function annDetail(id) { const a = DB.ann.find(x => x.id === id); if (!a) return; const T = annTargets(a), R = T.filter(u => (a.reads || {})[u.id]), N = T.filter(u => !(a.reads || {})[u.id]);
  const m = modal(esc(a.title), `<p class="an-body">${esc(a.body).replace(/\n/g, '<br>')}</p><small class="hint">${dfmt(a.at)} · بواسطة ${esc(U(a.by).name)}</small>
    <div class="an-g"><div><h4>${ic('ck')}اطلع (${R.length})</h4>${R.map(u => `<div class="an-p"><span class="av">${esc(initials(u.name))}</span><b>${esc(u.name)}</b><small>${dfmt(a.reads[u.id])}</small></div>`).join('') || '<p class="hint">لا أحد بعد</p>'}</div>
    <div><h4 class="nr">${ic('clock')}لم يطلع (${N.length})</h4>${N.map(u => `<div class="an-p"><span class="av">${esc(initials(u.name))}</span><b>${esc(u.name)}</b></div>`).join('') || '<p class="hint">اطلع الجميع</p>'}</div></div>`,
    `${isAdmin() ? '<button class="btn dan" data-del>حذف التبليغ</button>' : ''}<button class="btn sec" data-close>إغلاق</button>`);
  const d = m.querySelector('[data-del]'); if (d) d.onclick = async () => { if (!(await ask({ title: 'حذف التبليغ', text: 'سيختفي من تطبيق الفنيين.', tone: 'bad', icon: 'trash', ok: 'حذف' }))) return; DB.ann = DB.ann.filter(x => x !== a); logA(`حذف تبليغ: ${a.title}`); save(); m.remove(); renderDesk(); }; }

/* عند الفني */
function annMark(a) { if ((a.reads || {})[ME.id]) return; a.reads = Object.assign({}, a.reads, { [ME.id]: Date.now() }); save(); }
function annList() { const L = annFor(ME.id);
  const m = modal('التبليغات', L.length ? `<div class="an-tl">${L.map(a => { const nw = !(a.reads || {})[ME.id]; return `<div class="an-ti ${nw ? 'new' : ''} ${a.prio === 'imp' ? 'imp' : ''}"><div class="an-h">${a.prio === 'imp' ? `<span class="bdg urg">مهم</span>` : ''}${nw ? '<span class="bdg res">جديد</span>' : ''}<b>${esc(a.title)}</b></div><p>${esc(a.body).replace(/\n/g, '<br>')}</p><small>${dfmt(a.at)} · ${esc(U(a.by).name)}</small></div>`; }).join('')}</div>` : `<div class="empty">لا توجد تبليغات.</div>`,
    `<button class="btn grad" data-close>${ic('ck')}اطلعت</button>`);
  L.forEach(annMark); m.addEventListener('click', e => { if (e.target.closest('[data-close]') && TP === 'home' && !TT) renderTech(); }); }
/* التبليغ المهم يظهر تلقائيا حتى يؤكد الفني الاطلاع */
let ANNOPEN = false;
function annPop() { if (!ME || ME.role !== 'tech' || ANNOPEN || document.querySelector('.mdl,.dlg,.cam')) return; const a = annUnread(ME.id).find(x => x.prio === 'imp'); if (!a) return; ANNOPEN = true;
  const d = document.createElement('div'); d.className = 'dlg'; d.innerHTML = `<div class="dlg-b an-pop"><span class="dlg-i bad">${ic('bell')}</span><small class="hint">تبليغ مهم من الإدارة</small><h3>${esc(a.title)}</h3><p class="an-body">${esc(a.body).replace(/\n/g, '<br>')}</p><small class="hint">${dfmt(a.at)} · ${esc(U(a.by).name)}</small><div class="dlg-a"><button class="btn grad" data-dok>${ic('ck')}اطلعت على التبليغ</button></div></div>`;
  d.querySelector('[data-dok]').onclick = () => { annMark(a); d.remove(); ANNOPEN = false; if (!TT) renderTech(); setTimeout(annPop, 400); }; document.body.appendChild(d); }
setInterval(annPop, 4000);
