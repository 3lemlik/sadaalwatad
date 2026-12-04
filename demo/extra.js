/* ===== نوافذ التأكيد داخل التطبيق (بدل نوافذ المتصفح) ===== */
/* ask({ title, text, tone: 'brand'|'ok'|'bad'|'warn', icon, ok, cancel, input: { label, value, placeholder, required, chips: [] } })
   ترجع: false عند الإلغاء، true عند التأكيد، أو النص المكتوب إذا كان هناك حقل */
function ask(o) {
  return new Promise(res => {
    const tone = o.tone || 'brand', inp = o.input, d = document.createElement('div');
    d.className = 'dlg'; d.innerHTML = `<div class="dlg-b" role="dialog" aria-modal="true"><span class="dlg-i ${tone}">${ic(o.icon || (tone === 'bad' ? 'alert' : tone === 'ok' ? 'ck' : 'tk'))}</span>
      <h3>${o.title}</h3>${o.text ? `<p>${o.text}</p>` : ''}
      ${inp ? `<div class="dlg-f">${inp.label ? `<label>${inp.label}${inp.required ? ' <i>*</i>' : ''}</label>` : ''}${inp.chips ? `<div class="dlg-chips">${inp.chips.map(c => `<button type="button" data-chip>${esc(c)}</button>`).join('')}</div>` : ''}<textarea class="inp" rows="3" placeholder="${esc(inp.placeholder || '')}">${esc(inp.value || '')}</textarea><small class="dlg-e"></small></div>` : ''}
      <div class="dlg-a"><button class="btn ${tone === 'bad' ? 'dan' : tone === 'ok' ? 'okb' : 'grad'}" data-dok>${o.ok || 'تأكيد'}</button><button class="btn sec" data-dno>${o.cancel || 'إلغاء'}</button></div></div>`;
    const ta = d.querySelector('textarea'), done = v => { d.classList.add('out'); setTimeout(() => d.remove(), 160); document.removeEventListener('keydown', key); res(v); };
    const ok = () => { if (!ta) return done(true); const v = ta.value.trim(); if (inp.required && !v) { d.querySelector('.dlg-e').textContent = 'هذا الحقل مطلوب'; ta.focus(); return; } done(v || ''); };
    const key = e => { if (e.key === 'Escape') done(false); if (e.key === 'Enter' && !ta) ok(); };
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dno]')) return done(false); if (e.target.closest('[data-dok]')) return ok();
      const c = e.target.closest('[data-chip]'); if (c) { ta.value = c.textContent; d.querySelectorAll('[data-chip]').forEach(x => x.classList.toggle('on', x === c)); } });
    document.addEventListener('keydown', key); document.body.appendChild(d);
    setTimeout(() => (ta || d.querySelector('[data-dok]')).focus(), 60);
  });
}

/* ===== الخريطة داخل التطبيق (Leaflet + OpenStreetMap) ===== */
let LL = null;
function loadMap() {
  if (LL) return LL;
  LL = new Promise((res, rej) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(c);
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = () => res(window.L); s.onerror = () => { LL = null; rej(new Error('تعذر تحميل الخريطة، تحقق من الاتصال')); }; document.head.appendChild(s); });
  return LL;
}
/* طبقتان: خريطة الشوارع (OpenStreetMap) والقمر الصناعي (Esri)، بدون مفاتيح */
function tiles(L) { const st = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap', className: 'tl-street' }),
    sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: '&copy; Esri' });
  return { addTo(map) { st.addTo(map); L.control.layers({ 'الخريطة': st, 'قمر صناعي': sat }, null, { position: 'topright' }).addTo(map); return map; } }; }
const pinIcon = (L, cls, txt) => L.divIcon({ className: '', html: `<span class="mpin ${cls}"><b>${txt || ''}</b></span>`, iconSize: [30, 38], iconAnchor: [15, 36], popupAnchor: [0, -32] });

/* points: [{ lat, lng, label, kind: 'tech'|'office'|'sub'|'me' }] */
async function mapView(title, points, opts = {}) {
  const m = document.createElement('div'); m.className = 'mdl mapm';
  m.innerHTML = `<div class="mbox wide"><div class="mh"><h3>${title}</h3><span class="sp" style="flex:1"></span><button class="btn sec sm" data-me>${ic('pin')}موقعي</button><button class="ib" data-close>${ic('x')}</button></div><div class="mapw"><div class="map" id="mapC"><div class="map-l">جار تحميل الخريطة…</div></div></div>
    <div class="mf map-f">${points.length ? `<a class="btn sec sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${points[0].lat},${points[0].lng}">${ic('map')}الاتجاهات في خرائط Google</a>` : ''}<span class="hint">${points.length ? points.length + ' ' + (points.length === 1 ? 'موقع' : 'مواقع') : 'لا توجد مواقع مسجلة'}</span></div></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m);
  let L; try { L = await loadMap(); } catch (x) { m.querySelector('.map-l').textContent = x.message; return; }
  const el = m.querySelector('#mapC'); el.innerHTML = '';
  const map = L.map(el, { zoomControl: true, attributionControl: true }); tiles(L).addTo(map);
  const o = DB.settings.office, all = []; drawZone(L, map);
  if (opts.office !== false && o && o.set) { L.circle([o.lat, o.lng], { radius: o.radius, color: '#0253AC', weight: 1.5, fillOpacity: .08 }).addTo(map); L.marker([o.lat, o.lng], { icon: pinIcon(L, 'office', ic('home')) }).addTo(map).bindPopup('<b>المكتب</b>'); if (!points.length) all.push([o.lat, o.lng]); }
  points.forEach(p => { L.marker([p.lat, p.lng], { icon: pinIcon(L, p.kind || 'tech', p.n || '') }).addTo(map).bindPopup(`<div class="mpop">${p.label || ''}<small>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.acc ? ' · ±' + Math.round(p.acc) + 'م' : ''}</small></div>`); all.push([p.lat, p.lng]); });
  if (all.length > 1) map.fitBounds(all, { padding: [40, 40], maxZoom: 17 }); else if (all.length) map.setView(all[0], 17); else map.setView([31.31, 45.28], 13);
  if (points.length === 1) setTimeout(() => map.eachLayer(l => l.getPopup && l.getPopup() && l.options.icon && l.options.icon.options.html.includes(points[0].kind || 'tech') && l.openPopup()), 300);
  setTimeout(() => map.invalidateSize(), 250);
  m.querySelector('[data-me]').onclick = async () => { try { const p = await getLoc(); L.marker([p.lat, p.lng], { icon: pinIcon(L, 'me', '') }).addTo(map).bindPopup('موقعي الحالي').openPopup(); map.setView([p.lat, p.lng], 17); } catch (x) { toast(x.message, 'bad'); } };
  if (opts.target && ME && ME.role === 'tech') navLive(L, map, m, opts.target);
  return map;
}

/* منطقة العمل: مضلع يرسمه المدير، والفني اللي يطلع منه ينبه المكتب */
/* النقاط تنحفظ كـ {lat,lng} لأن Firestore ما يقبل مصفوفة داخل مصفوفة */
const zPts = () => ((DB.settings.zone || {}).pts || []).map(p => [p.lat, p.lng]);
const zoneOn = () => { const z = DB.settings.zone; return !!(z && z.on !== false && z.pts && z.pts.length >= 3); };
function inZone(lat, lng) { const P = zPts(); let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [yi, xi] = P[i], [yj, xj] = P[j]; if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; } return c; }
function drawZone(L, map) { if (!zoneOn()) return null; return L.polygon(zPts(), { color: '#E0782B', weight: 2, dashArray: '8 6', fillOpacity: .05, interactive: false }).addTo(map); }
async function zonePicker(cb) {
  const z = DB.settings.zone || {}, m = document.createElement('div'); m.className = 'mdl mapm';
  m.innerHTML = `<div class="mbox wide"><div class="mh"><h3>منطقة العمل</h3><span style="flex:1"></span><button class="ib" data-close>${ic('x')}</button></div><div class="mapw"><div class="map" id="mapC"><div class="map-l">جار تحميل الخريطة…</div></div><div class="map-tip">اضغط على الخريطة حول حدود المنطقة نقطة بعد نقطة، واسحب أي نقطة لتعديلها</div></div>
    <div class="mf"><button class="btn grad" data-ok>${ic('ck')}اعتماد المنطقة</button><button class="btn sec" data-undo>${ic('back')}حذف آخر نقطة</button><button class="btn sec" data-clr>مسح الكل</button><span class="sp" style="flex:1"></span><label class="hint" style="display:flex;align-items:center;gap:8px">الاسم <input class="inp" id="zN" value="${esc(z.name || '')}" placeholder="مثلا قضاء الخضر" style="width:170px;height:38px"></label><span class="hint num" id="zC"></span></div></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m);
  let L; try { L = await loadMap(); } catch (x) { m.querySelector('.map-l').textContent = x.message; return; }
  const el = m.querySelector('#mapC'); el.innerHTML = ''; const map = L.map(el); tiles(L).addTo(map); const o = DB.settings.office;
  let pts = zPts(), mks = []; const poly = L.polygon(pts, { color: '#E0782B', weight: 2, fillOpacity: .12 }).addTo(map);
  if (o && o.set) L.marker([o.lat, o.lng], { icon: pinIcon(L, 'office', ic('home')) }).addTo(map);
  const dot = L.divIcon({ className: '', html: '<span class="zdot"></span>', iconSize: [16, 16], iconAnchor: [8, 8] });
  const draw = () => { mks.forEach(k => k.remove()); mks = pts.map((p, i) => L.marker(p, { draggable: true, icon: dot }).addTo(map).on('drag', e => { const q = e.target.getLatLng(); pts[i] = [+q.lat.toFixed(6), +q.lng.toFixed(6)]; poly.setLatLngs(pts); })); poly.setLatLngs(pts); m.querySelector('#zC').textContent = pts.length + ' نقطة'; };
  map.on('click', e => { pts.push([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]); draw(); });
  m.querySelector('[data-undo]').onclick = () => { pts.pop(); draw(); }; m.querySelector('[data-clr]').onclick = () => { pts = []; draw(); };
  m.querySelector('[data-ok]').onclick = () => { if (pts.length < 3) return toast('حدد 3 نقاط على الأقل', 'bad'); cb({ pts: pts.map(([lat, lng]) => ({ lat, lng })), name: m.querySelector('#zN').value.trim(), on: true }); m.remove(); };
  draw(); if (pts.length >= 3) map.fitBounds(pts, { padding: [30, 30] }); else if (o && o.set) map.setView([o.lat, o.lng], 12); else map.setView([31.31, 45.28], 11);
  setTimeout(() => map.invalidateSize(), 250);
}

/* اختيار موقع المكتب على الخريطة */
async function officePicker(cb) {
  const o = DB.settings.office, m = document.createElement('div'); m.className = 'mdl mapm';
  m.innerHTML = `<div class="mbox wide"><div class="mh"><h3>تحديد موقع المكتب</h3><span style="flex:1"></span><button class="ib" data-close>${ic('x')}</button></div><div class="mapw"><div class="map" id="mapC"><div class="map-l">جار تحميل الخريطة…</div></div><div class="map-tip">اضغط على الخريطة أو اسحب الدبوس لتحديد المكتب</div></div>
    <div class="mf"><button class="btn grad" data-ok>${ic('ck')}اعتماد هذا الموقع</button><button class="btn sec" data-me>${ic('pin')}موقعي الحالي</button><span class="sp" style="flex:1"></span><label class="hint" style="display:flex;align-items:center;gap:8px">نصف القطر <input class="inp num" id="pkR" type="number" min="30" max="2000" value="${o.radius || 150}" style="width:90px;height:38px" dir="ltr"> م</label></div></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m);
  let L; try { L = await loadMap(); } catch (x) { m.querySelector('.map-l').textContent = x.message; return; }
  const el = m.querySelector('#mapC'); el.innerHTML = ''; const map = L.map(el); tiles(L).addTo(map);
  let pos = o.set ? [o.lat, o.lng] : [31.31, 45.28]; map.setView(pos, o.set ? 17 : 13);
  const mk = L.marker(pos, { draggable: true, icon: pinIcon(L, 'office', ic('home')) }).addTo(map), cir = L.circle(pos, { radius: +o.radius || 150, color: '#0253AC', weight: 1.5, fillOpacity: .1 }).addTo(map);
  const set = p => { pos = [+p.lat.toFixed(6), +p.lng.toFixed(6)]; mk.setLatLng(pos); cir.setLatLng(pos); };
  map.on('click', e => set(e.latlng)); mk.on('drag', e => set(e.target.getLatLng()));
  m.querySelector('#pkR').oninput = e => cir.setRadius(+e.target.value || 150);
  m.querySelector('[data-me]').onclick = async () => { try { const p = await getLoc(); set(p); map.setView(pos, 18); } catch (x) { toast(x.message, 'bad'); } };
  m.querySelector('[data-ok]').onclick = () => { cb({ lat: pos[0], lng: pos[1], radius: +m.querySelector('#pkR').value || 150 }); m.remove(); };
  setTimeout(() => map.invalidateSize(), 250);
}

/* الفني يشوف موقعه الحي بالنسبة للمشترك: المسافة، الطريق، وإذا هو على المسار أو وصل */
const distTxt = d => d < 1000 ? Math.round(d / 10) * 10 + ' متر' : (d / 1000).toFixed(1) + ' كم';
function offRoute(p, R) { if (!R || R.length < 2) return 0; const k = Math.cos(p.lat * Math.PI / 180) * 111320, X = q => [(q[1] - p.lng) * k, (q[0] - p.lat) * 110540]; let best = Infinity;
  for (let i = 1; i < R.length; i++) { const [ax, ay] = X(R[i - 1]), [bx, by] = X(R[i]), dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0; best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy)); } return best; }
function navLive(L, map, m, tg) { if (!navigator.geolocation) return; const T = { lat: tg.lat, lng: tg.lng }, ARR = 60, OFF = 90;
  const bar = document.createElement('div'); bar.className = 'nav-b'; bar.innerHTML = '<span class="nav-s">جار تحديد موقعك…</span>'; m.querySelector('.mapw').appendChild(bar);
  let me = null, acc = null, line = null, route = null, R = null, rAt = 0, rFrom = null, prev = null, fit = false, wid = null;
  const getRoute = async p => { rAt = Date.now(); rFrom = p; try { const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${p.lng},${p.lat};${T.lng},${T.lat}?overview=full&geometries=geojson`), j = await r.json();
      if (!j.routes || !j.routes[0]) return; R = j.routes[0].geometry.coordinates.map(([x, y]) => [y, x]); if (route) route.remove(); route = L.polyline(R, { color: '#018DE5', weight: 5, opacity: .75 }).addTo(map); if (line) line.setStyle({ opacity: 0 }); } catch (e) { R = null; } };
  const upd = pos => { if (!document.body.contains(m)) { navigator.geolocation.clearWatch(wid); return; } const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }, a = pos.coords.accuracy || 0, d = distM(p, T);
    if (!me) { me = L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#018DE5', fillOpacity: 1 }).addTo(map); acc = L.circle([p.lat, p.lng], { radius: a, color: '#018DE5', weight: 0, fillOpacity: .12, interactive: false }).addTo(map); line = L.polyline([[p.lat, p.lng], [T.lat, T.lng]], { color: '#018DE5', weight: 2, dashArray: '6 8', opacity: .8 }).addTo(map); }
    else { me.setLatLng([p.lat, p.lng]); acc.setLatLng([p.lat, p.lng]).setRadius(a); line.setLatLngs([[p.lat, p.lng], [T.lat, T.lng]]); }
    if (!fit) { fit = true; map.fitBounds([[p.lat, p.lng], [T.lat, T.lng]], { padding: [50, 50], maxZoom: 17 }); }
    if (d > ARR && (!rFrom || (Date.now() - rAt > 6e4 && distM(rFrom, p) > 150) || (R && offRoute(p, R) > OFF * 2 && Date.now() - rAt > 15e3))) getRoute(p);
    const off = R ? offRoute(p, R) : 0, trend = prev == null ? '' : d < prev - 15 ? 'تقترب' : d > prev + 15 ? 'تبتعد' : ''; if (prev == null || Math.abs(d - prev) > 15) prev = d;
    bar.className = 'nav-b ' + (d <= ARR ? 'ok' : off > OFF ? 'bad' : trend === 'تبتعد' ? 'warn' : '');
    bar.innerHTML = d <= ARR ? `<span class="nav-s">${ic('ck')}وصلت إلى موقع المشترك</span><small>على بعد ${distTxt(d)}</small>`
      : `<span class="nav-d num">${distTxt(d)}</span><span class="nav-s">${off > OFF ? 'خارج المسار، ارجع للطريق الأزرق' : R ? 'على المسار الصحيح' : 'المسافة المباشرة إلى المشترك'}${trend ? ' · ' + trend : ''}</span>${a > 60 ? `<small>دقة الموقع ±${Math.round(a)} م</small>` : ''}`; };
  wid = navigator.geolocation.watchPosition(upd, e => { bar.innerHTML = `<span class="nav-s">${e.code === 1 ? 'اسمح للتطبيق بالوصول إلى الموقع' : 'تعذر تحديد موقعك'}</span>`; }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  new MutationObserver((_, o) => { if (!document.body.contains(m)) { navigator.geolocation.clearWatch(wid); o.disconnect(); } }).observe(document.body, { childList: true }); }

/* كل روابط «موقع» المسجلة تفتح الخريطة داخل التطبيق */
document.addEventListener('click', e => { const a = e.target.closest('a[href*="maps.google.com/?q="]'); if (!a || !ME) return;
  const mm = a.href.match(/q=(-?[\d.]+),(-?[\d.]+)/); if (!mm) return; e.preventDefault(); e.stopPropagation();
  const pt = { lat: +mm[1], lng: +mm[2], label: a.dataset.label || a.textContent.trim(), kind: a.dataset.kind || 'tech' }; mapView(a.dataset.title || 'الموقع على الخريطة', [pt], { target: pt }); }, true);

/* خريطة التذكرة: كل المواقع التي أرسلها الفني */
function ticketMap(t) { const pts = (t.sub && t.sub.loc ? [{ lat: t.sub.loc.lat, lng: t.sub.loc.lng, acc: t.sub.loc.acc, n: '', kind: 'office', label: `<b>موقع المشترك المحفوظ</b>${esc(t.sub.name)}` }] : []).concat(t.updates.filter(u => u.loc).map((u, i) => ({ lat: u.loc.lat, lng: u.loc.lng, acc: u.loc.acc, n: i + 1, kind: u.kind === 'arr' ? 'sub' : 'tech', label: `<b>${esc(u.text)}</b>${esc(U(u.by).name)} · ${dfmt(u.at)}` })));
  if (!pts.length) return toast('لا توجد مواقع مسجلة لهذه التذكرة بعد'); mapView(`مواقع التذكرة #${t.no}`, pts, { office: false, target: t.sub && t.sub.loc ? t.sub.loc : null }); }

/* ===== التعليقات داخل التذكرة: محادثة بين الفني والمكتب مع إشعار للطرف الثاني ===== */
const CMTD = {};
const cmtsOf = id => DB.cmts.filter(c => c.tk === id).sort((a, b) => a.at - b.at);
function cmtList(t) { const L = cmtsOf(t.id); return L.length ? L.map(c => { const mine = c.by === ME.id, u = U(c.by); return `<div class="cm ${mine ? 'me' : ''} ${u.role === 'tech' ? 'tc' : 'of'}"><div class="cm-h"><b>${esc(u.name || '')}</b><small>${u.role === 'tech' ? 'الفني' : 'المكتب'} · ${dfmt(c.at)}</small></div><p>${esc(c.text).replace(/\n/g, '<br>')}</p></div>`; }).join('') : '<p class="hint cm-e">لا توجد تعليقات بعد.</p>'; }
function cmtBox(t) { const can = ME.role !== 'tech' || t.techId === ME.id;
  return `<div class="cmt"><div class="sect"><span>التعليقات</span></div><div class="cmt-l" data-cmtk="${t.id}" data-n="${cmtsOf(t.id).length}">${cmtList(t)}</div>
    ${can ? `<div class="cmt-f"><textarea class="inp" id="cmT" rows="1" placeholder="${ME.role === 'tech' ? 'اكتب تعليقا للمكتب…' : 'اكتب تعليقا للفني…'}" data-cmtd="${t.id}">${esc(CMTD[t.id] || '')}</textarea><button class="btn grad" data-cmt="${t.id}">إرسال</button></div>` : ''}</div>`; }
function cmtSend(id) { const t = DB.tickets.find(x => x.id === id), el = $('#cmT'); if (!t || !el) return; const v = el.value.trim(); if (!v) return; if (v.length > 1000) return toast('التعليق طويل', 'bad');
  DB.cmts.push({ id: uid() + uid(), tk: t.id, tno: t.no, techId: t.techId || '', by: ME.id, at: Date.now(), text: v }); CMTD[id] = ''; el.value = ''; save(); cmtRefresh(true); }
function cmtRefresh(force) { document.querySelectorAll('.cmt-l[data-cmtk]').forEach(l => { const t = DB.tickets.find(x => x.id === l.dataset.cmtk); if (!t) return; const n = cmtsOf(t.id).length; if (!force && +l.dataset.n === n) return; l.dataset.n = n; l.innerHTML = cmtList(t); l.scrollTop = l.scrollHeight; }); }
setInterval(() => cmtRefresh(false), 2000);
document.addEventListener('click', e => { const b = e.target.closest('[data-cmt]'); if (b) cmtSend(b.dataset.cmt); });
document.addEventListener('input', e => { if (e.target.matches('[data-cmtd]')) { CMTD[e.target.dataset.cmtd] = e.target.value; e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches('[data-cmtd]') && matchMedia('(pointer:fine)').matches) { e.preventDefault(); cmtSend(e.target.dataset.cmtd); } });

/* ===== صورة موثقة: الختم بالموقع والوقت على الصورة نفسها ===== */
const LOGO_W = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'mark-d.png'; });
/* يرسم الختم أسفل الصورة: شريط متدرج، وخط أزرق، وسطور الشركة والتذكرة والوقت والموقع والفني */
async function drawStamp(x, W, H, loc, info) {
  try { await document.fonts.load('700 20px Almarai'); } catch (e) { }
  const now = new Date(), f = Math.max(11, Math.round(Math.min(W, H * 1.3) / 46)), lh = Math.round(f * 1.5), pad = Math.round(f * 1.1), lines = stampLines(loc, info, now);
  const th = lh * lines.length, band = th + pad * 2 + Math.round(f * 3), g = x.createLinearGradient(0, H - band, 0, H);
  g.addColorStop(0, 'rgba(4,22,52,0)'); g.addColorStop(.45, 'rgba(4,22,52,.55)'); g.addColorStop(1, 'rgba(4,22,52,.88)'); x.fillStyle = g; x.fillRect(0, H - band, W, band);
  const top = H - pad - th, R = W - pad - Math.round(f * .7); x.fillStyle = '#018DE5'; x.fillRect(W - pad, top + 2, Math.max(3, Math.round(f * .22)), th - 4);
  x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'top'; x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = Math.max(2, f * .25);
  lines.forEach((t, i) => { x.font = `${i ? 400 : 700} ${Math.round(f * (i ? 1 : 1.12))}px Almarai, Dubai, Tahoma, sans-serif`; x.fillStyle = i ? 'rgba(255,255,255,.9)' : '#fff'; x.fillText(t, R, top + i * lh + (i ? 0 : -Math.round(f * .05)), W - pad * 3); });
  x.restore();
}
function stampLines(loc, info, now) { return [`صدى الوتد · تذكرة #${info.no}`, `${DAYS[now.getDay()]} ${now.getDate()} ${MON[now.getMonth()]} ${now.getFullYear()} · ${hm(now).replace(/[⁦-⁩]/g, '')}`,
  loc ? `الموقع: ⁦${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}⁩ (±${Math.round(loc.acc || 0)} م)` : 'الموقع: جار التحديد…', `الفني: ${info.tech} · ${info.place}`]; }
function stampPhoto(file, loc, info) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = async () => { const s = Math.min(1, 1024 / Math.max(im.width, im.height)), W = Math.round(im.width * s), H = Math.round(im.height * s), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(u); await drawStamp(x, W, H, loc, info); res(c.toDataURL('image/jpeg', .6)); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('تعذرت قراءة الصورة')); }; im.src = u; });
}

/* كاميرا داخل التطبيق: الختم ظاهر مباشرة أثناء التصوير */
function openCam(info) {
  return new Promise(async (res, rej) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return rej(new Error('unsupported'));
    let facing = 'environment', stream = null, loc = null, wid = null, tick = null;
    const d = document.createElement('div'); d.className = 'cam';
    d.innerHTML = `<video playsinline autoplay muted></video><div class="cam-st"><div class="cam-l"></div></div>
      <div class="cam-msg">جار تشغيل الكاميرا…</div><div class="cam-bar"><button class="cam-x" data-cx>${ic('x')}</button><button class="cam-sh" data-cs aria-label="التقاط"><span></span></button><button class="cam-x" data-cf>${ic('swap')}</button></div>`;
    document.body.appendChild(d); const v = d.querySelector('video'), L = d.querySelector('.cam-l'), msg = d.querySelector('.cam-msg');
    const draw = () => { L.innerHTML = stampLines(loc, info, new Date()).map((t, i) => `<div class="${i ? '' : 'b'}">${esc(t)}</div>`).join(''); };
    const stop = () => { stream && stream.getTracks().forEach(t => t.stop()); stream = null; };
    const close = r => { stop(); clearInterval(tick); if (wid !== null) navigator.geolocation.clearWatch(wid); d.remove(); res(r); };
    const start = async () => { stop(); try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }); v.srcObject = stream; await v.play().catch(() => { }); msg.style.display = loc ? 'none' : ''; msg.textContent = loc ? '' : 'جار تحديد الموقع…'; v.classList.toggle('mir', facing === 'user'); }
      catch (e) { d.remove(); clearInterval(tick); if (wid !== null) navigator.geolocation.clearWatch(wid); rej(e); } };
    draw(); tick = setInterval(draw, 1000);
    if (navigator.geolocation) wid = navigator.geolocation.watchPosition(p => { loc = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }; msg.style.display = 'none'; draw(); }, e => { msg.style.display = ''; msg.textContent = e.code === 1 ? 'يجب السماح باستخدام الموقع' : 'شغل خدمة الموقع لالتقاط الصورة'; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    await start();
    d.addEventListener('click', async e => {
      if (e.target.closest('[data-cx]')) return close(null);
      if (e.target.closest('[data-cf]')) { facing = facing === 'environment' ? 'user' : 'environment'; return start(); }
      if (e.target.closest('[data-cs]')) { if (!loc) return toast('انتظر حتى يتحدد موقعك', 'bad'); if (!v.videoWidth) return;
        const s = Math.min(1, 1024 / Math.max(v.videoWidth, v.videoHeight)), W = Math.round(v.videoWidth * s), H = Math.round(v.videoHeight * s), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
        if (facing === 'user') { x.translate(W, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
        d.classList.add('flash'); const shot = { ...loc }; await drawStamp(x, W, H, shot, info); close({ photo: c.toDataURL('image/jpeg', .6), loc: shot }); }
    });
  });
}

/* ===== تنقلات الفني خلال يوم: نقاط التتبع + مواقع الحضور والتذاكر، مع الفترات اللي ما وصل بيها موقع ===== */
const TRK_SRC = { auto: 'موقع تلقائي', open: 'فتح التطبيق', req: 'رد على طلب الموقع' };
async function trailView(tid, day) { const u = U(tid), m = document.createElement('div'); m.className = 'mdl mapm';
  m.innerHTML = `<div class="mbox wide trl"><div class="mh"><h3>تنقلات ${esc(u.name)}</h3><span class="sp" style="flex:1"></span><input class="inp num" type="date" id="trD" value="${day}" max="${dayKey(Date.now())}" style="width:auto;height:36px"><button class="ib" data-close>${ic('x')}</button></div>
    <div class="trl-b"><div class="mapw"><div class="map" id="mapC"><div class="map-l">جار تحميل الخريطة…</div></div></div><div class="trl-l" id="trL"><div class="empty">جار التحميل…</div></div></div></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); }); document.body.appendChild(m);
  m.querySelector('#trD').onchange = e => { m.remove(); trailView(tid, e.target.value || day); };
  let pts = []; try { const s = await FS.collection('trk').where('tid', '==', tid).where('day', '==', day).get(); s.docs.forEach(d => { const x = d.data(); pts.push({ at: x.at, lat: x.lat, lng: x.lng, acc: x.acc, t: (TRK_SRC[x.src] || 'موقع') + (x.out ? ' · خارج المنطقة' : ''), k: x.out ? 'out' : 'trk' }); }); }
  catch (x) { console.warn(x); m.querySelector('#trL').innerHTML = `<div class="empty">${x.code === 'permission-denied' ? 'قواعد Firebase غير محدثة' : 'تعذر تحميل التنقلات'}</div>`; }
  const a = DB.att.find(x => x.tid === tid && x.day === day);
  if (a && a.in && a.in.loc) pts.push({ at: a.in.at, ...a.in.loc, t: 'تسجيل حضور', k: 'att' }); if (a && a.out && a.out.loc) pts.push({ at: a.out.at, ...a.out.loc, t: 'تسجيل انصراف', k: 'att' });
  (a && a.gaps || []).forEach(g => { if (g.out && g.out.loc) pts.push({ at: g.out.at, ...g.out.loc, t: 'تسجيل انصراف', k: 'att' }); if (g.in && g.in.loc) pts.push({ at: g.in.at, ...g.in.loc, t: 'تسجيل حضور', k: 'att' }); });
  DB.tickets.forEach(t => t.updates.forEach(x => { if (x.by === tid && x.loc && dayKey(x.at) === day) pts.push({ at: x.at, lat: x.loc.lat, lng: x.loc.lng, acc: x.loc.acc, t: `${x.kind === 'arr' ? 'وصل إلى المشترك' : x.kind === 'res' ? 'حل التذكرة' : 'تحديث'} #${t.no}`, k: 'tk', sub: t.sub.name }); }));
  pts = pts.filter(p => isFinite(p.lat) && isFinite(p.lng)).sort((x, y) => x.at - y.at);
  const end = a && a.in ? (a.out ? a.out.at : day === dayKey(Date.now()) ? Date.now() : null) : null, GAP = 40 * 6e4, rows = [];
  pts.forEach((p, i) => { if (i && p.at - pts[i - 1].at > GAP) rows.push({ gap: [pts[i - 1].at, p.at] }); rows.push(p); });
  if (pts.length && end && end - pts[pts.length - 1].at > GAP) rows.push({ gap: [pts[pts.length - 1].at, end], open: !a.out });
  const gaps = rows.filter(r => r.gap).length; let n = 0;
  m.querySelector('#trL').innerHTML = `<div class="trl-s"><span><b class="num">${pts.length}</b> موقع</span><span><b class="num" style="color:${gaps ? 'var(--bad)' : 'var(--ok)'}">${gaps}</b> فترة بدون موقع</span>${a && a.in ? `<span>${hm(a.in.at)} ← ${a.out ? hm(a.out.at) : 'الآن'}</span>` : '<span>لم يسجل حضور</span>'}</div>` +
    (rows.length ? rows.map(r => r.gap ? `<div class="trl-g">${ic('alert')}<span>لا يوجد موقع من <b class="num">${hm(r.gap[0])}</b> إلى <b class="num">${r.open ? 'الآن' : hm(r.gap[1])}</b><small>${durTxt(r.gap[1] - r.gap[0])}</small></span></div>`
      : `<div class="trl-i k-${r.k}" data-pi="${n}"><span class="trl-n num">${++n}</span><span class="trl-t"><b>${r.t}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="num trl-h">${hm(r.at)}</span></div>`).join('') : '<div class="empty">لا توجد مواقع لهذا اليوم.</div>');
  let L; try { L = await loadMap(); } catch (x) { m.querySelector('.map-l').textContent = x.message; return; }
  const el = m.querySelector('#mapC'); el.innerHTML = ''; const map = L.map(el); tiles(L).addTo(map); const o = DB.settings.office, mk = []; drawZone(L, map);
  if (o && o.set) L.marker([o.lat, o.lng], { icon: pinIcon(L, 'office', ic('home')) }).addTo(map).bindPopup('<b>المكتب</b>');
  if (pts.length > 1) L.polyline(pts.map(p => [p.lat, p.lng]), { color: '#018DE5', weight: 3, opacity: .7, dashArray: '6 6' }).addTo(map);
  pts.forEach((p, i) => mk.push(L.marker([p.lat, p.lng], { icon: pinIcon(L, p.k === 'tk' ? 'sub' : 'tech', i + 1) }).addTo(map).bindPopup(`<div class="mpop"><b>${p.t}</b>${p.sub ? esc(p.sub) + '<br>' : ''}${hm(p.at)}<small>±${Math.round(p.acc || 0)}م</small></div>`)));
  if (pts.length > 1) map.fitBounds(pts.map(p => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 16 }); else if (pts.length) map.setView([pts[0].lat, pts[0].lng], 16); else if (o && o.set) map.setView([o.lat, o.lng], 14); else map.setView([31.31, 45.28], 13);
  setTimeout(() => map.invalidateSize(), 250);
  m.querySelector('#trL').addEventListener('click', e => { const r = e.target.closest('[data-pi]'); if (!r) return; const i = +r.dataset.pi; map.setView([pts[i].lat, pts[i].lng], 17); mk[i].openPopup(); }); }
