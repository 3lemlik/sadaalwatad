/* ===== تطبيق الفني ===== */
let TANIM = '', TP = 'home', TT = null, TKF = 'active', WATCH = null, LOCBAD = 0;
function renderTech() { if (TT) return techTicket(TT);
  const a = attToday(ME.id), mine = DB.tickets.filter(t => t.techId === ME.id), pool = DB.tickets.filter(t => !t.techId && t.status !== 'closed'), act = mine.filter(t => t.status !== 'closed'), s = techStats(ME.id);
  const on = a && a.in && !a.out, h = new Date().getHours();
  let body = '';
  if (TP === 'home') body = `<div class="card att-card"><div class="row att-top ${on ? 'on' : ''}"><div style="flex:1"><div class="st">${on ? 'في الدوام منذ ' + hm(a.in.at) : a && a.out ? 'انتهى دوامك اليوم' : 'لم تسجل حضورك بعد'}</div><div class="clk num" id="tClk">${hm(Date.now())}</div></div>
     ${a && a.out ? `<button class="btn lg pch in" data-t="punch">${ic('fp')}تسجيل حضور</button>` : `<button class="btn lg pch ${on ? 'out' : 'in'}" data-t="punch">${ic('fp')}${on ? 'تسجيل الانصراف' : 'تسجيل الحضور'}</button>`}</div>
     ${attFree(ME) ? `<div class="hint" style="margin-top:10px">${ic('pin')} مسموح لك تسجيل الحضور من خارج المكتب ${ME.attFree.until === 'always' ? 'دائما' : ME.attFree.until === dayKey(Date.now()) ? 'اليوم' : 'لغاية ' + ME.attFree.until.slice(8) + '/' + ME.attFree.until.slice(5, 7)}</div>` : ''}
     ${!on ? leaveRow() : ''}${(() => { const s = swapsOn(ME.id, dayKey(Date.now())).filter(x => lvAp(x) !== 'n')[0]; return s ? `<div class="lv-row" style="${on ? 'width:100%;padding:12px 18px 0;border-top:0' : ''}"><span class="hint">${s.tid === ME.id ? `تداوم اليوم بدل ${esc(U(s.with).name || '')}` : 'داوم زميل بدلك اليوم'} · ${lvAp(s) === 'p' ? 'بانتظار موافقة المدير' : 'وافق المدير'}</span></div>` : on && swapEarly() ? `<div class="lv-row" style="width:100%;padding:12px 18px 0;border-top:0"><span class="hint">سجلت حضورك قبل دوامك بأربع ساعات أو أكثر</span><button class="btn sec sm" data-t="swap">${ic('swap')}الدوام بدل موظف</button></div>` : ''; })()}
     ${LOCBAD && on ? `<div class="warnbox" style="margin-top:12px;background:var(--bad-soft);border-color:color-mix(in srgb,var(--bad) 35%,transparent)">${ic('alert')}<div><b style="color:var(--bad)">خدمة الموقع متوقفة</b><span class="hint">لن يحتسب دوامك حتى تعيد تفعيلها، وقد أبلغت الإدارة.</span></div></div>` : ''}
     <div class="att-steps"><div><b>${t12(shiftOn(ME, dayKey(Date.now())).start)}</b>بداية الدوام</div><div><b>${t12(shiftOn(ME, dayKey(Date.now())).end)}</b>نهاية الدوام</div><div><b class="num">${a && a.in ? durTxt(attDur(a)) : '—'}</b>مدة اليوم</div></div></div>
    ${pushCard('tech')}<div class="stat3 st-ic"><div><i class="si s1">${ic('tk')}</i><b class="num">${act.length}</b><small>تذاكر نشطة</small></div><div><i class="si s2">${ic('ck')}</i><b class="num">${s.net}</b><small>صافي الشهر</small></div><div><i class="si s3">${ic('pin')}</i><b class="num">${s.visits}</b><small>زيارات الشهر</small></div></div>
    ${pool.length ? `<div class="tsec"><h3>تذاكر بانتظار فني</h3><small>${pool.length} بدون إسناد</small></div>${pool.sort((x, y) => (y.prio === 'urgent') - (x.prio === 'urgent') || y.at - x.at).map(tkCard).join('')}` : ''}
    <div class="tsec"><h3>تذاكري النشطة</h3><small>${act.length ? 'الأحدث أولا' : ''}</small></div>${act.length ? act.sort((x, y) => (y.prio === 'urgent') - (x.prio === 'urgent') || y.at - x.at).map(tkCard).join('') : `<div class="card empty">لا توجد تذاكر مسندة إليك حاليا.</div>`}`;
  else if (TP === 'list') { const L = mine.filter(t => TKF === 'active' ? t.status !== 'closed' : t.status === 'closed').sort((x, y) => y.at - x.at); body = `<div class="seg" style="align-self:flex-start"><button data-tkf="active" class="${TKF === 'active' ? 'on' : ''}">النشطة</button><button data-tkf="closed" class="${TKF === 'closed' ? 'on' : ''}">المغلقة</button></div>${L.length ? L.map(tkCard).join('') : '<div class="card empty">لا توجد تذاكر.</div>'}`; }
  else if (TP === 'stats') { body = `<div class="card card-b"><div class="hint">${MON[new Date().getMonth()]} ${new Date().getFullYear()}</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><b class="num" style="font-size:40px;color:var(--brand)">${s.net}</b><span class="hint">تذكرة صافية</span></div><div class="hint">مغلقة <span class="num">${s.closed}</span> · مخصومة <span class="num">${s.ded}</span></div></div>${mySpeed()}${myDebt()}${myCustody()}
    <div class="stat3"><div><b class="num">${s.days}</b><small>أيام الحضور</small></div><div><b class="num">${Math.round(s.workMin / 60)}</b><small>ساعات الدوام · تعادل <span class="num">${dayEq(s)}</span> يوم</small></div><div><b class="num" style="color:var(--ok)">${hmH(s.extraMin)}</b><small>الوقت الإضافي</small></div></div>${s.shortMin >= 1 ? `<div class="card short-c">${ic('clock')}<span>نقص ساعات هذا الشهر: <b class="num">${hmH(s.shortMin)}</b>، تعادل <b class="num">${shortEq(s)}</b> يوم</span></div>` : ''}
    <div class="stat3"><div><b class="num">${s.visits}</b><small>زيارات</small></div><div><b class="num" style="color:var(--warn)">${s.late}</b><small>مرات التأخير</small></div><div><b class="num" style="color:var(--bad)">${s.absent}</b><small>غياب</small></div></div>
    ${DB.ded.filter(d => d.tid === ME.id).length ? `<div class="card"><div class="card-h"><h3>الخصومات</h3></div>${DB.ded.filter(d => d.tid === ME.id).map(d => `<div class="lrow"><span>${esc(d.reason)}</span><span class="sp"></span><b class="num" style="color:var(--bad)">-${d.n}</b></div>`).join('')}</div>` : ''}`; }
  else body = `<div class="card prof"><span class="av">${esc(initials(ME.name))}</span><div><b style="font-size:17px">${esc(ME.name)}</b><div class="hint num">${esc(ME.phone)}</div><div class="hint">فني صيانة</div></div></div>
    <div class="card"><button class="lrow" data-t="theme">${ic('moon')}<span>الوضع الداكن</span><span class="sp"></span><span class="tgl ${document.documentElement.dataset.theme === 'dark' ? 'on' : ''}"></span></button><button class="lrow" data-t="pass">${ic('lock')}<span>تغيير كلمة المرور</span></button><button class="lrow" data-t="logout" style="color:var(--bad)">${ic('out')}<span>تسجيل الخروج</span></button></div>
    <p class="hint" style="text-align:center">صدى الوتد</p>`;
  const msg = TP === 'home' ? (act.length ? `لديك ${act.length} ${act.length > 2 && act.length < 11 ? 'تذاكر' : 'تذكرة'} بانتظارك` : 'لا توجد تذاكر بانتظارك') : { list: 'تذاكري', stats: 'إنجازي هذا الشهر', me: 'حسابي' }[TP];
  setRoot(`<div id="tapp"><header class="th"><div class="thr"><div class="wm"><img src="mark.png" alt="">صدى الوتد</div><span class="th-acts"><button class="ib rules-b" data-t="ann" title="التبليغات">${ic('bell')}${annUnread(ME.id).length ? `<i class="cnt-b num">${annUnread(ME.id).length}</i>` : ''}</button><button class="ib rules-b" data-t="rules" title="تعليمات العمل">${ic('book')}${rulesNew() ? '<i class="dot"></i>' : ''}</button><button class="ib" data-t="theme">${ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button></span></div>
   <h2>${TP === 'home' ? (h < 12 ? 'صباح الخير' : 'مساء الخير') + '، ' + esc(ME.name.split(' ')[0]) : msg}</h2><p>${TP === 'home' ? msg : `${DAYS[new Date().getDay()]}، ${new Date().getDate()} ${MON[new Date().getMonth()]}`}</p></header>
   <div class="tsheet">${body}</div>
   <nav class="tnav"><i class="tn-ind"></i>${[['home', 'home', 'الرئيسية'], ['list', 'tk', 'تذاكري'], ['stats', 'rep', 'إنجازي'], ['me', 'user', 'حسابي']].map(([k, i, n]) => `<button data-tp="${k}" class="${TP === k ? 'on' : ''}">${ic(i)}<span>${n}</span></button>`).join('')}</nav></div>`, !!TANIM);
  placeInd(); if (on) startWatch(); }
/* مؤشر الشريط السفلي: ينزلق من الزر السابق إلى الزر الجديد */
let INDFROM = null, TPOP = 0, INDTP = null;
function placeInd(anim) { const nav = $('.tnav'), ind = nav && nav.querySelector('.tn-ind'), btn = nav && nav.querySelector('button.on'); if (!ind || !btn) return;
  const to = btn.offsetLeft, w = btn.offsetWidth; if (TPOP) { nav.classList.add('pop'); TPOP = 0; } ind.style.width = w + 'px';
  const moved = INDTP !== null && INDTP !== TP; INDTP = TP;
  if (!moved) { ind.style.transition = 'none'; ind.style.transform = `translateX(${to}px)`; void ind.offsetWidth; ind.style.transition = ''; INDFROM = to; return; }
  if (INDFROM !== null && INDFROM !== to) { ind.style.transition = 'none'; ind.style.transform = `translateX(${INDFROM}px)`; void ind.offsetWidth; ind.style.transition = ''; requestAnimationFrame(() => { ind.style.transform = `translateX(${to}px)`; }); }
  else ind.style.transform = `translateX(${to}px)`; INDFROM = to; }
window.addEventListener('resize', () => { INDFROM = null; placeInd(); });
function tkCard(t) { const last = t.updates[t.updates.length - 1];
  return `<button class="tk" data-tt="${t.id}"><div class="r1"><span class="tno num">#${t.no}</span><span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span>${t.prio === 'urgent' ? '<span class="bdg urg plain">عاجلة</span>' : ''}<span class="sp"></span><small class="hint">${since(last.at)}</small></div><b>${esc(t.sub.name)}</b><div class="meta"><span>${ic('alert')}${esc(t.type)}</span><span>${ic('pin')}${esc(t.sub.area)}</span></div></button>`; }
setInterval(() => { const c = $('#tClk'); if (c) c.textContent = hm(Date.now()); }, 15000);
/* حالة الاتصال: إشارة كل دقيقة والتطبيق ظاهر، و«غير متصل» عند إخفائه أو إغلاقه */
/* فحص خدمة الموقع: يرسل مع إشارة الاتصال حتى يعرف المكتب إذا أطفأها الفني */
window.GEO = '?';
function geoCheck() { const was = GEO; return new Promise(r => { if (!navigator.geolocation) { GEO = 'off'; return r(); } navigator.geolocation.getCurrentPosition(pos => { GEO = 'on'; GTO = 0; LASTPOS = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy, at: Date.now() }; if (LOCBAD) { LOCBAD = 0; if (TP === 'home' && !TT) renderTech(); } r(); }, e => { if (e.code === 3) { if (++GTO >= 2) GEO = 'off'; } else GEO = 'off'; r(); }, { enableHighAccuracy: false, maximumAge: 0, timeout: 12000 }); }).then(() => { if (GEO === 'off' && was !== 'off') locOff(); }); }
let GTO = 0, LASTPOS = null;
/* تنقلات الفني: يرسل موقعه أثناء الدوام كل نص ساعة، وكل ما يرجع للتطبيق */
const TRK_EVERY = 30 * 6e4, TRK_OPEN = 2 * 6e4;
const onDuty = () => { const a = ME && DB.att.find(x => x.tid === ME.id && x.day === dayKey(Date.now())); return !!(a && a.in && !a.out); };
async function trkTick(src) { if (!ME || ME.role !== 'tech' || document.hidden || !onDuty()) return; const k = 'trk_' + ME.id, last = +(localStorage.getItem(k) || 0), gap = Date.now() - last;
  if (src !== 'req' && gap < (src === 'open' ? TRK_OPEN : TRK_EVERY)) return; localStorage.setItem(k, Date.now());
  try { const p = LASTPOS && Date.now() - LASTPOS.at < 9e4 ? LASTPOS : await getLoc(); const at = Date.now(), id = ME.id + '_' + at;
    const out = zoneOn() && !inZone(p.lat, p.lng);
    await FS.doc('trk/' + id).set({ tid: ME.id, at, day: dayKey(at), lat: p.lat, lng: p.lng, acc: Math.round(p.acc || 0), src: src || 'auto', ...(out ? { out: true } : {}) });
    FS.doc('presence/' + ME.id).set({ loc: { lat: p.lat, lng: p.lng, at, out } }, { merge: true }).catch(() => { }); zoneAlert(out, at); }
  catch (e) { localStorage.setItem(k, last); console.warn('trk', e); return false; } return true; }
/* خروج الفني من منطقة العمل: إشعار واحد للمكتب عند الخروج */
function zoneAlert(out, at) { const k = 'zout_' + ME.id, was = localStorage.getItem(k) === dayKey(at); if (out && !was) { localStorage.setItem(k, dayKey(at)); const z = DB.settings.zone; DB.log.unshift({ id: uid() + uid(), at, by: ME.id, text: `خرج من ${z.name || 'منطقة العمل'}` }); save();
    if (typeof notify === 'function') notify(['@staff'], 'فني خارج منطقة العمل', `${ME.name} خرج من ${z.name || 'منطقة العمل'} الساعة ${hm(at)}`, './', 'zone'); } else if (!out && was) localStorage.removeItem(k); }
/* تبليغ الغياب: ينزل بالحضور والانصراف، وينلغي إذا سجل حضور بنفس اليوم */
function leaveRow() { const today = dayKey(Date.now()), L = DB.alerts.filter(x => x.tid === ME.id && x.type === 'leave' && x.day >= today).sort((a, b) => a.day.localeCompare(b.day));
  return `<div class="lv-row">${L.length ? `<span class="hint">طلبت إجازة ${L.map(x => (x.day === today ? 'اليوم' : x.day === dayKey(Date.now() + 864e5) ? 'غدا' : `يوم ${x.day.slice(8)}/${x.day.slice(5, 7)}`) + (lvAp(x) === 'p' ? ' (بانتظار الموافقة)' : lvAp(x) === 'n' ? ' (مرفوضة)' : '')).join('، ')}</span>` : `<span class="hint">${leaveQ(ME) ? `إجازاتك هذا الشهر ${Math.min(leavesUsed(ME.id, today.slice(0, 7)).length, leaveQ(ME))} من ${leaveQ(ME)}` : 'إذا راح تغيب اطلب إجازة من هنا'}</span>`}<button class="btn sec sm" data-t="leave">${ic('clock')}طلب إجازة</button></div>`; }
async function leaveSheet() { const today = dayKey(Date.now()), tom = dayKey(Date.now() + 864e5), stf = true, q = leaveQ(ME), used = stf ? leavesUsed(ME.id, today.slice(0, 7)).length : 0;
  const m = modal(stf ? 'طلب إجازة' : 'تبليغ غياب', `<div class="fld"><label>${stf ? 'يوم الإجازة' : 'يوم الغياب'}</label><div class="seg" id="lvD"><button type="button" data-d="${today}" class="on">اليوم</button><button type="button" data-d="${tom}">غدا</button><button type="button" data-d="x">يوم آخر</button></div><input class="inp num" type="date" id="lvX" min="${today}" value="${tom}" style="display:none;margin-top:8px"></div>
    <div class="fld"><label>السبب <i>*</i></label><textarea class="inp" id="lvR" rows="3" placeholder="مثال: مراجعة طبية"></textarea></div><p class="hint">${stf ? `${q ? `إجازاتك هذا الشهر ${Math.min(used, q)} من ${q}، وما زاد عليها يحسب غيابا.` : 'لم تحدد لك إجازات شهرية، فتحسب غيابا.'} ` : ''}${isAdmin() ? '' : 'الطلب يحتاج موافقة المدير. '}إذا سجلت حضورك بنفس اليوم يلغى ${stf ? 'الطلب' : 'البلاغ'} تلقائيا.</p>`, `<button class="btn grad" data-ok>${stf ? 'إرسال الطلب' : 'إرسال البلاغ'}</button><button class="btn sec" data-close>إلغاء</button>`);
  let D = today; m.querySelector('#lvD').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; m.querySelectorAll('#lvD button').forEach(x => x.classList.toggle('on', x === b)); const x = b.dataset.d === 'x'; m.querySelector('#lvX').style.display = x ? '' : 'none'; D = x ? m.querySelector('#lvX').value : b.dataset.d; };
  m.querySelector('#lvX').onchange = e => { D = e.target.value; };
  m.querySelector('[data-ok]').onclick = () => { const r = $('#lvR').value.trim(); if (!r) return toast('اكتب السبب', 'bad'); if (!D || D < today) return toast('اختر يوما صحيحا', 'bad'); if (DB.alerts.some(x => x.tid === ME.id && x.type === 'leave' && x.day === D)) return toast('بلغت عن هذا اليوم سابقا', 'bad');
    DB.alerts.push({ id: 'lv_' + ME.id + '_' + D, tid: ME.id, at: Date.now(), day: D, type: 'leave', status: 'leave', note: r, appr: isAdmin() ? 'y' : 'p', ...(isAdmin() ? { apprBy: ME.id, apprAt: Date.now() } : {}) }); save(); m.remove(); const pend = !isAdmin(), vk = vacOf(ME.id, D); toast(pend ? 'أرسل الطلب، بانتظار موافقة المدير' : vk ? 'سجلت الإجازة' : 'سجلت، وهي خارج رصيد الإجازات فتحسب غيابا', pend || vk ? 'ok' : 'bad');
    if (typeof notify === 'function') notify(pend ? admins().map(u => u.id) : ['@staff'], pend ? `طلب إجازة من ${ME.name}` : `إجازة ${ME.name}`, `${D === today ? 'اليوم' : D === tom ? 'غدا' : D}: ${r}`.slice(0, 200), './', 'lv' + ME.id); if (ME.role === 'tech') renderTech(); else renderDesk(); }; }
/* تبديل الشفت: يظهر إذا سجل حضوره قبل بداية دوامه بـ 4 ساعات أو أكثر */
function swapEarly() { const a = attToday(ME.id), [h, mi] = ((ME.shift) || SH0).start.split(':').map(Number), d = a && a.in && new Date(a.in.at); return !!(d && (h * 60 + mi) - (d.getHours() * 60 + d.getMinutes()) >= 240); }
async function swapSheet() { const today = dayKey(Date.now()), mine = swapsOn(ME.id, today).find(x => lvAp(x) !== 'n'); if (mine) return toast(mine.tid === ME.id ? `طلبت التبديل بدل ${U(mine.with).name}` : `${U(mine.tid).name} داوم بدلك اليوم`, 'bad');
  const L = DB.users.filter(u => u.id !== ME.id && !u.off && (u.role === 'tech') === (ME.role === 'tech') && !swapsOn(u.id, today).some(x => lvAp(x) !== 'n')); if (!L.length) return toast('لا يوجد موظف تكدر تداوم بداله', 'bad');
  const m = modal('الدوام بدل موظف آخر', `<p class="hint" style="margin:0 0 12px">سجلت حضورك قبل دوامك بأربع ساعات أو أكثر. إذا انت تداوم بدل زميل، اختره: تاخذ وقت دوامه اليوم وهو ياخذ وقتك.</p><div class="fld"><label>الموظف</label><select class="inp" id="swW">${L.map(u => `<option value="${u.id}">${esc(u.name)} · ${t12(((u.shift) || SH0).start)} - ${t12(((u.shift) || SH0).end)}</option>`).join('')}</select></div><p class="hint">التبديل يحتاج موافقة المدير.</p>`, `<button class="btn grad" data-ok>إرسال الطلب</button><button class="btn sec" data-close>ليس الآن</button>`);
  m.querySelector('[data-ok]').onclick = () => { const w = m.querySelector('#swW').value, u = U(w); if (!u || !u.id) return; const ad = isAdmin();
    DB.alerts.push({ id: 'sw_' + ME.id + '_' + today, tid: ME.id, with: w, at: Date.now(), day: today, type: 'swap', status: 'swap', appr: ad ? 'y' : 'p', ...(ad ? { apprBy: ME.id, apprAt: Date.now() } : {}) }); save(); m.remove(); toast(ad ? `سجل التبديل بدل ${u.name}` : 'أرسل طلب التبديل، بانتظار موافقة المدير', 'ok');
    if (typeof notify === 'function') notify(ad ? [w] : admins().map(x => x.id), ad ? 'تبديل شفت' : `طلب تبديل شفت من ${ME.name}`, `${ME.name} يداوم بدل ${u.name} اليوم`, './', 'sw' + ME.id); if (ME.role === 'tech') renderTech(); else renderDesk(); }; }
/* طلب الموقع من المكتب: يسجل موقعه تلقائيا إذا التطبيق مفتوح، وإذا مسدود يسجله أول ما يفتحه */
let LRBUSY = false;
const lrPending = () => ME ? DB.locreq.filter(r => (r.techs || []).includes(ME.id) && !(r.resp || {})[ME.id] && Date.now() - r.at < 3 * 36e5) : [];
async function lrAnswer() { if (LRBUSY || !ME || ME.role !== 'tech' || document.hidden) return; const P = lrPending(); if (!P.length) return; LRBUSY = true;
  try { const ok = await trkTick('req'); if (ok) { const at = Date.now(); P.forEach(r => { r.resp = Object.assign({}, r.resp, { [ME.id]: at }); }); save(); toast('تم تسجيل موقعك', 'ok'); try { navigator.vibrate && navigator.vibrate(120); } catch (e) { } }
    else toast('تعذر تحديد موقعك، فعل خدمة الموقع', 'bad'); } finally { LRBUSY = false; } }
setInterval(lrAnswer, 15000);
async function tPing() { if (!ME || ME.role !== 'tech' || document.hidden) return; await geoCheck(); STORE.ping('on'); trkTick('auto'); }
try { navigator.permissions && navigator.permissions.query({ name: 'geolocation' }).then(p => { p.onchange = () => { if (p.state === 'denied') { GEO = 'off'; STORE.ping(document.hidden ? 'bg' : 'on'); } else tPing(); }; }); } catch (e) { }
setInterval(tPing, 30000);
document.addEventListener('visibilitychange', () => { if (!ME || ME.role !== 'tech') return; if (document.hidden) STORE.ping('bg'); else { tPing(); setTimeout(() => lrPending().length ? lrAnswer() : trkTick('open'), 1500); } });

/* الموقع */
function getLoc() { return new Promise((res, rej) => { if (!navigator.geolocation) return rej(new Error('المتصفح لا يدعم تحديد الموقع'));
  navigator.geolocation.getCurrentPosition(p => res({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }), e => rej(new Error(e.code === 1 ? 'يجب السماح للتطبيق باستخدام الموقع' : 'تعذر تحديد موقعك، تأكد من تفعيل خدمة الموقع')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); }); }
function startWatch() { if (WATCH !== null || !navigator.geolocation) return; WATCH = navigator.geolocation.watchPosition(() => { if (GEO !== 'on') { GEO = 'on'; STORE.ping('on'); } if (LOCBAD) { LOCBAD = 0; if (TP === 'home' && !TT) renderTech(); } }, e => { if (e.code === 1 || e.code === 2) locOff(); }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 120000 }); }
function stopWatch() { if (WATCH !== null && navigator.geolocation) navigator.geolocation.clearWatch(WATCH); WATCH = null; }
function locOff() { if (GEO !== 'off') { GEO = 'off'; STORE.ping(document.hidden ? 'bg' : 'on'); } if (LOCBAD) return; LOCBAD = Date.now(); const a = attToday(ME.id); if (!a || !a.in || a.out) return; if (!DB.alerts.some(x => x.tid === ME.id && x.status === 'pending' && dayKey(x.at) === dayKey(Date.now()))) { DB.alerts.push({ id: uid(), tid: ME.id, at: Date.now(), type: 'locoff', status: 'pending', note: 'أوقف خدمة الموقع أثناء الدوام' }); save(); } if (TP === 'home' && !TT) renderTech(); }
async function punch() { const a = attToday(ME.id), out = a && a.in && !a.out, resume = a && a.in && a.out;
  if (out && !(await ask({ title: 'تسجيل الانصراف', text: 'يمكنك تسجيل الحضور مرة أخرى إذا رجعت للدوام.', tone: 'bad', icon: 'fp', ok: 'تسجيل الانصراف', cancel: 'البقاء في الدوام' }))) return; toast('جار التحقق من موقعك…');
  let loc; try { loc = await getLoc(); } catch (e) { return toast(e.message, 'bad'); }
  const d = distM(loc, DB.settings.office), far = d > DB.settings.office.radius + Math.min(loc.acc || 0, 60); if (far && !attFree(ME)) return toast(`لا يمكن التسجيل خارج المكتب، أنت على بعد ${fmtN(d)} م`, 'bad'); if (far) loc.free = true;
  if (resume) { (a.gaps = a.gaps || []).push({ from: a.out.at, to: Date.now() }); a.out = null; LOCBAD = 0; toast('تم تسجيل الحضور من جديد', 'ok'); }
  else if (out) { a.out = { at: Date.now(), loc }; stopWatch(); toast('تم تسجيل الانصراف، يعطيك العافية', 'ok'); } else { DB.att.push({ id: uid(), tid: ME.id, day: dayKey(Date.now()), in: { at: Date.now(), loc }, out: null }); LOCBAD = 0; toast('تم تسجيل الحضور', 'ok'); }
  save(); renderTech(); if (!out && !resume && swapEarly()) swapSheet(); }

/* صفحة التذكرة للفني */
let UPD = { photo: null, loc: null };
function techTicket(id) { const t = DB.tickets.find(x => x.id === id); if (!t) { TT = null; return renderTech(); } TT = id; const arrived = t.updates.some(u => u.kind === 'arr' && u.by === ME.id && dayKey(u.at) === dayKey(Date.now()));
  setRoot(`<div id="tapp"><div class="tdh"><button class="ib" data-t="back">${ic('back')}</button><h3>التذكرة <span class="num" style="color:var(--brand)">#${t.no}</span></h3><span class="bdg ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span></div><div class="tdh-sp"></div>
   <div class="tpage" style="display:flex;flex-direction:column;gap:12px">
   <div class="card card-b"><b style="font-size:18px">${esc(t.sub.name)}</b><div class="hint">${esc(t.sub.area)}</div><div style="display:flex;gap:8px;margin-top:12px"><a class="btn soft" href="tel:${esc(t.sub.phone)}" style="flex:1">${ic('call')}اتصال</a><button class="btn sec" data-tmapt style="flex:1">${ic('map')}الخريطة</button></div>
    <dl class="kv" style="margin-top:14px"><dt>العطل</dt><dd>${esc(t.type)}${t.prio === 'urgent' ? ' <span class="bdg urg plain">عاجلة</span>' : ''}</dd><dt>الموضع</dt><dd>${FAULT[t.fault][0]}</dd><dt>اليوزر</dt><dd dir="ltr" style="text-align:right">${esc(t.sub.user || '—')}</dd><dt>السيريال</dt><dd>${tkSerialDd(t)}</dd>${t.mats || t.noMats ? `<dt>المواد</dt><dd>${esc(matsLine(t)) || '—'}</dd>` : ''}</dl>${t.desc ? `<p style="margin-top:12px;font-size:14px;color:var(--ink2);background:var(--card2);padding:10px 12px;border-radius:10px">${esc(t.desc)}</p>` : ''}</div>
   ${t.status === 'res' ? `<div class="warnbox" style="background:var(--ok-soft);border-color:color-mix(in srgb,var(--ok) 35%,transparent)">${ic('ck')}<div><b style="color:var(--ok)">بانتظار تأكيد المكتب</b><span class="hint">سيتواصل المكتب مع المشترك ويغلق التذكرة.</span></div></div>` : ''}
   ${isPost(t) ? `<div class="warnbox post">${ic('clock')}<div style="flex:1"><b>التذكرة مؤجلة</b><span class="hint">${esc(t.postponed.reason)} · يعاد فتحها تلقائيا ${hm(postUntil(t))}</span></div><button class="btn sec sm" data-t="resume">استئناف</button></div>` : ''}
   ${t.status !== 'closed' && t.status !== 'res' && !onDuty() ? `<div class="warnbox">${ic('clock')}<div><b>لم تسجل حضورك</b><span class="hint">سجل حضورك من الصفحة الرئيسية حتى تستلم التذكرة وتعمل عليها.</span></div></div>` : ''}${!t.techId ? `<div class="warnbox">${ic('tk')}<div><b>التذكرة غير مسندة</b><span class="hint">استلمها حتى تسجل باسمك وتظهر ضمن تذاكرك.</span></div></div><button class="btn grad lg blk" data-t="claim">${ic('ck')}استلام التذكرة</button>` : t.status !== 'closed' && t.status !== 'res' ? `${!arrived ? `<div class="arr-row"><button class="btn grad lg" data-t="arrive" style="flex:1">${ic('pin')}وصلت إلى موقع المشترك</button>${isPost(t) ? '' : `<button class="btn lg pst-btn" data-t="postpone">${ic('clock')}تأجيل</button>`}</div>` : ''}
    <div class="card card-b upbox"><b>إضافة تحديث</b><textarea class="inp" id="uT" placeholder="اكتب ما قمت به أو ما لاحظته…"></textarea>
     <div class="attach"><button data-t="photo" class="${UPD.photo ? 'on' : ''}">${ic('cam')}<span>${UPD.photo ? 'تم إرفاق صورة' : 'إرفاق صورة'}</span></button><button data-t="loc" class="${UPD.loc ? 'on' : ''}">${ic('pin')}<span>${UPD.loc ? 'تم إرفاق الموقع' : 'إرفاق الموقع'}</span></button></div>
     ${UPD.photo ? `<div class="prev"><img src="${UPD.photo}" alt=""><button class="btn sec sm" data-t="rmphoto">إزالة</button></div>` : ''}
     <p class="hint">لا يحتسب أي تحديث دون صورة أو موقع.</p>
     ${t.fault === 'fiber' || t.type === 'ضعف الإشارة' || t.type === 'بور عالي' ? `<div class="grid2"><div class="fld"><label>الإشارة قبل (dBm)</label><input class="inp num" id="rB" inputmode="decimal" placeholder="-27.5" dir="ltr"></div><div class="fld"><label>الإشارة بعد (dBm)</label><input class="inp num" id="rA" inputmode="decimal" placeholder="-19.7" dir="ltr"></div></div>` : ''}
     <div style="display:flex;gap:8px"><button class="btn sec" data-t="upd" style="flex:1">إرسال التحديث</button><button class="btn okb" data-t="solve" style="flex:1">${ic('ck')}تم حل المشكلة</button></div>${isPost(t) || !arrived ? '' : `<button class="btn soft blk" data-t="postpone" style="margin-top:8px">${ic('clock')}تأجيل التذكرة</button>`}</div>` : ''}
   ${t.rx ? sigCard(t.rx) : ''}
   ${t.techId ? `<div class="card card-b">${cmtBox(t)}</div>` : ''}${t.mats || t.noMats ? `<div class="card card-b">${matsBlock(t)}</div>` : ''}<div class="card card-b"><b style="display:block;margin-bottom:12px">سجل التذكرة</b><div class="tl">${t.updates.slice().reverse().map(u => `<div class="tli ${u.kind}"><div class="h"><b>${esc(U(u.by).name)}</b><small>${dfmt(u.at)}</small></div><p>${esc(u.text)}</p>${u.photo || u.loc || u.phDel ? `<div class="att">${u.photo ? phImg(u.photo) : u.phDel ? '<span class="ph-del">حذفت الصورة</span>' : ''}${u.loc ? `<span class="loc">${ic('pin')}موقع مرفق</span>` : ''}</div>` : ''}</div>`).join('')}</div></div></div>
   <input type="file" id="phF" accept="image/*" capture="environment" class="hide"></div>`, !!TANIM);
  $('#phF').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if ($('#uT')) draft = $('#uT').value;
    if (f.lastModified && Date.now() - f.lastModified > 5 * 6e4) return ask({ title: 'الصورة قديمة', text: 'يجب التقاط الصورة الآن بالكاميرا من موقع العمل، ولا تقبل صور محفوظة مسبقا في الهاتف.', tone: 'bad', icon: 'cam', ok: 'حسنا', cancel: 'إغلاق' });
    toast('جار تحديد موقعك وختم الصورة…'); let loc; try { loc = await getLoc(); } catch (x) { return toast(x.message + '. لا تقبل الصورة دون موقع', 'bad'); }
    try { UPD.photo = await stampPhoto(f, loc, { no: t.no, tech: ME.name, place: `${t.sub.name} — ${t.sub.area}` }); UPD.loc = loc; toast('أرفقت الصورة مع الموقع', 'ok'); techTicket(id); restoreText(); } catch (x) { toast('تعذرت قراءة الصورة', 'bad'); } }; }
let draft = ''; const restoreText = () => { const el = $('#uT'); if (el) el.value = draft; };
function shrink(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .6)); }; im.onerror = rej; im.src = u; }); }

document.addEventListener('click', async e => { if (!ME || ME.role !== 'tech') return; const q = s => e.target.closest(s); let b;
  if ((b = q('[data-zoom]'))) { const lb = document.createElement('div'); lb.className = 'lb'; lb.innerHTML = `<img src="${b.src}">`; lb.onclick = () => lb.remove(); document.body.appendChild(lb); return; }
  if ((b = q('[data-tp]'))) { const ord = ['home', 'list', 'stats', 'me'], from = ord.indexOf(TP), to = ord.indexOf(b.dataset.tp); if (from === to && !TT) return; TANIM = TT ? 'back' : to > from ? 'next' : 'prev'; TPOP = 1; TP = b.dataset.tp; TT = null; renderTech(); window.scrollTo(0, 0); return; }
  if ((b = q('[data-tkf]'))) { TKF = b.dataset.tkf; renderTech(); return; }
  if ((b = q('[data-tt]'))) { TANIM = 'open'; UPD = { photo: null, loc: null }; draft = ''; techTicket(b.dataset.tt); window.scrollTo(0, 0); return; }
  if (e.target.closest('.dlg')) return;
  if ((b = q('[data-tmapt]'))) { const t = DB.tickets.find(x => x.id === TT); if (t && (t.updates.some(u => u.loc) || (t.sub && t.sub.loc))) return ticketMap(t); window.open('https://www.google.com/maps/search/' + encodeURIComponent(t ? t.sub.area : ''), '_blank'); return; }
  if (!(b = q('[data-t]'))) return; const a = b.dataset.t, t = DB.tickets.find(x => x.id === TT);
  if ($('#uT')) draft = $('#uT').value;
  if (a === 'theme') { toggleTheme(); return TT ? techTicket(TT) : renderTech(); }
  if (a === 'logout') return logout();
  if (a === 'pass') return passSheet();
  if (a === 'rules') return rulesView();
  if (a === 'ann') return annList();
  if (a === 'leave') return leaveSheet();
  if (a === 'swap') return swapSheet();
  if (['claim', 'arrive', 'postpone', 'resume', 'upd', 'solve', 'photo', 'loc'].includes(a) && !onDuty()) { const x = attToday(ME.id); return toast(x && x.out ? 'انتهى دوامك اليوم، لا يمكن العمل على التذاكر' : 'سجل حضورك أولا حتى تستلم التذاكر وتعمل عليها', 'bad'); }
  if (a === 'postpone') { const why = await ask({ title: `تأجيل التذكرة #${t.no}`, text: 'ستبقى التذكرة باسمك، ويراها المكتب مؤجلة مع السبب، وتعاد فتحها تلقائيا بعد ساعة.', tone: 'warn', icon: 'clock', ok: 'تأجيل', input: { label: 'سبب التأجيل', required: true, chips: ['المشترك لا يرد على الاتصال', 'طلب المشترك التأجيل هاتفيا', 'المشترك غير متواجد', 'بحاجة إلى مواد أو جهاز', 'ظروف جوية'] } }); if (why === false) return;
    t.postponed = { at: Date.now(), until: Date.now() + POSTH, reason: why }; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: 'أجلت التذكرة: ' + why }); await save(); toast('أجلت التذكرة'); techTicket(TT); return restoreText(); }
  if (a === 'resume') { delete t.postponed; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: 'استؤنف العمل على التذكرة' }); await save(); toast('عدت للعمل على التذكرة', 'ok'); techTicket(TT); return restoreText(); }
  if (a === 'claim') { if (!t || t.techId) return toast('استلمها فني آخر', 'bad'); if (!(await ask({ title: `استلام التذكرة #${t.no}`, text: `${esc(t.sub.name)} · ${esc(t.sub.area)}<br>ستصبح التذكرة باسمك وتختفي من بقية الفنيين.`, tone: 'brand', icon: 'tk', ok: 'استلام التذكرة' }))) return; t.techId = ME.id; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'sys', text: `استلم ${ME.name} التذكرة` }); await save(); toast('أصبحت التذكرة باسمك', 'ok'); return techTicket(TT); }
  if (a === 'punch') return punch();
  if (a === 'back') { TANIM = 'back'; TT = null; return renderTech(); }
  if (a === 'photo') { if (!t) return; try { const r = await openCam({ no: t.no, tech: ME.name, place: `${t.sub.name} — ${t.sub.area}` }); if (!r) return; UPD.photo = r.photo; UPD.loc = r.loc; toast('أرفقت الصورة مع الموقع', 'ok'); techTicket(TT); return restoreText(); }
    catch (x) { if (x && x.name === 'NotAllowedError') toast('اسمح للتطبيق باستخدام الكاميرا، أو التقط الصورة من كاميرا الهاتف', 'bad'); return $('#phF').click(); } }
  if (a === 'rmphoto') { UPD.photo = null; techTicket(TT); return restoreText(); }
  if (a === 'loc') { toast('جار تحديد موقعك…'); try { UPD.loc = await getLoc(); toast('تم إرفاق الموقع', 'ok'); } catch (x) { toast(x.message, 'bad'); } techTicket(TT); return restoreText(); }
  if (a === 'arrive') { toast('جار تحديد موقعك…'); let loc; try { loc = await getLoc(); } catch (x) { return toast(x.message, 'bad'); } t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: 'arr', text: 'وصلت إلى موقع المشترك', loc }); delete t.postponed; if (t.status === 'open') t.status = 'prog'; save(); toast('سجلت الزيارة', 'ok'); techTicket(TT); return restoreText(); }
  if (a === 'upd' || a === 'solve') { const txt = draft.trim(); if (!UPD.photo && !UPD.loc) return toast('أرفق صورة أو موقعا قبل الإرسال', 'bad'); if (a === 'upd' && !txt) return toast('اكتب نص التحديث', 'bad');
    let rx = null; const rb = $('#rB'), ra = $('#rA'); if (a === 'solve' && rb) { const B = parseFloat(rb.value), A = parseFloat(ra.value); if (isNaN(A)) return toast('أدخل قوة الإشارة بعد الإصلاح', 'bad'); rx = { b: isNaN(B) ? null : -Math.abs(B), a: -Math.abs(A) }; }
    let MR = null; if (a === 'solve') { MR = await matsSheet(t); if (!MR) return; }
    delete t.postponed; t.updates.push({ id: uid(), at: Date.now(), by: ME.id, kind: a === 'solve' ? 'res' : 'note', text: txt || 'تم حل المشكلة', photo: UPD.photo, loc: UPD.loc }); if (rx) t.rx = rx; if (MR) applyUse(t, MR); t.status = a === 'solve' ? 'res' : (t.status === 'open' ? 'prog' : t.status);
    save(); UPD = { photo: null, loc: null }; draft = ''; toast(a === 'solve' ? 'أرسل للمكتب لتأكيد الإغلاق' : 'أرسل التحديث', 'ok'); techTicket(TT); } });

/* تعليمات وقوانين العمل: يكتبها المدير ويقرأها الفني */
const rulesNew = () => { const r = DB.settings.rules; return !!(r && r.text && r.at && +(localStorage.getItem('sat_rules_' + (ME && ME.id)) || 0) < r.at); };
function rulesView() { const r = DB.settings.rules || {}, items = String(r.text || '').split('\n').map(x => x.trim()).filter(Boolean);
  try { localStorage.setItem('sat_rules_' + ME.id, String(r.at || Date.now())); } catch (e) { }
  const m = modal('تعليمات وقوانين العمل', items.length ? `<div class="rules">${r.at ? `<p class="hint">آخر تحديث: ${dfmt(r.at)}</p>` : ''}<ol>${items.map(x => /^#/.test(x) ? `</ol><h4>${esc(x.replace(/^#+\s*/, ''))}</h4><ol>` : `<li>${esc(x.replace(/^[-•*\d.)\s]+/, ''))}</li>`).join('')}</ol></div>` : `<div class="empty">لم تضف الإدارة تعليمات بعد.</div>`, `<button class="btn grad" data-close>${ic('ck')}قرأت التعليمات</button>`);
  m.addEventListener('click', e => { if (e.target.closest('[data-close]') && TP === 'home' && !TT) renderTech(); }); }

/* سرعة إنجاز الفني نفسه: متوسط الوقت من الإسناد حتى الحل، ومقارنته بالشهر السابق */
function speedOf(mk) { const done = DB.tickets.filter(t => t.techId === ME.id && t.status === 'closed' && !t.noCount && t.closedAt && monthKey(t.closedAt) === mk);
  const T = done.map(t => { const r = resAt(t, ME.id); return r ? r - assignAt(t, ME.id) : 0; }).filter(x => x > 0);
  const reop = DB.tickets.filter(t => t.techId === ME.id && t.updates.some(x => x.kind === 'sys' && noH(x.text).startsWith('أعيدت التذكرة') && monthKey(x.at) === mk)).length;
  return { n: done.length, avg: T.length ? T.reduce((a, b) => a + b, 0) / T.length : 0, fast: T.length ? Math.min(...T) : 0, slow: T.length ? Math.max(...T) : 0, reop }; }
function mySpeed() { const d = new Date(), mk = monthKey(d), pv = monthKey(new Date(d.getFullYear(), d.getMonth() - 1, 15)), c = speedOf(mk), p = speedOf(pv);
  const diff = c.avg && p.avg ? Math.round((p.avg - c.avg) / p.avg * 100) : null, q = c.n ? Math.max(0, Math.round((1 - c.reop / c.n) * 100)) : null;
  const lvl = !c.avg ? null : c.avg <= 2 * 36e5 ? ['سريع جدا', 'var(--ok)'] : c.avg <= 4 * 36e5 ? ['جيد', 'var(--brand)'] : c.avg <= 8 * 36e5 ? ['متوسط', 'var(--warn)'] : ['بطيء', 'var(--bad)'];
  return `<div class="card card-b spd"><div class="spd-h"><span class="spd-ic">${ic('clock')}</span><div><b>متوسط سرعة الإنجاز</b><small>من إسناد التذكرة إليك حتى إرسال الحل</small></div></div>
   ${c.avg ? `<div class="spd-v"><b>${durTxt(c.avg)}</b>${lvl ? `<span class="bdg plain" style="background:color-mix(in srgb,${lvl[1]} 14%,transparent);color:${lvl[1]}">${lvl[0]}</span>` : ''}</div>
   ${diff !== null ? `<div class="spd-t" style="color:${diff >= 0 ? 'var(--ok)' : 'var(--bad)'}">${diff >= 0 ? '▲ أسرع' : '▼ أبطأ'} بنسبة <span class="num">${Math.abs(diff)}%</span> من الشهر الماضي (${durTxt(p.avg)})</div>` : ''}
   <div class="spd-g"><div><small>أسرع تذكرة</small><b>${durTxt(c.fast)}</b></div><div><small>أبطأ تذكرة</small><b>${durTxt(c.slow)}</b></div><div><small>حلت من أول مرة</small><b class="num">${q}%</b></div></div>` : ``}</div>`; }

/* حركة الانتقال بين الصفحات: تطبق فقط عند ضغط الفني، لا عند تحديث البيانات */
new MutationObserver(() => { if (!TANIM) return; const k = TANIM; TANIM = ''; const el = document.querySelector('#tapp .tsheet, #tapp .tpage'); const hd = document.querySelector('#tapp .th h2, #tapp .th p');
  if (el) { el.classList.remove('tv-next', 'tv-prev', 'tv-open', 'tv-back'); void el.offsetWidth; el.classList.add('tv-' + k); }
  document.querySelectorAll('#tapp .th h2, #tapp .th p, #tapp .tdh').forEach(h => { h.classList.add('tv-fade'); }); }).observe(document.getElementById('root'), { childList: true });
