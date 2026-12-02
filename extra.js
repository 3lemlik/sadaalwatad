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
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = () => res(window.L); s.onerror = () => { LL = null; rej(new Error('تعذّر تحميل الخريطة، تحقق من الاتصال')); }; document.head.appendChild(s); });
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
  m.innerHTML = `<div class="mbox wide"><div class="mh"><h3>${title}</h3><span class="sp" style="flex:1"></span><button class="btn sec sm" data-me>${ic('pin')}موقعي</button><button class="ib" data-close>${ic('x')}</button></div><div class="mapw"><div class="map" id="mapC"><div class="map-l">جارٍ تحميل الخريطة…</div></div></div>
    <div class="mf map-f">${points.length ? `<a class="btn sec sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${points[0].lat},${points[0].lng}">${ic('map')}الاتجاهات في خرائط Google</a>` : ''}<span class="hint">${points.length ? points.length + ' ' + (points.length === 1 ? 'موقع' : 'مواقع') : 'لا توجد مواقع مسجّلة'}</span></div></div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m);
  let L; try { L = await loadMap(); } catch (x) { m.querySelector('.map-l').textContent = x.message; return; }
  const el = m.querySelector('#mapC'); el.innerHTML = '';
  const map = L.map(el, { zoomControl: true, attributionControl: true }); tiles(L).addTo(map);
  const o = DB.settings.office, all = [];
  if (opts.office !== false && o && o.set) { L.circle([o.lat, o.lng], { radius: o.radius, color: '#0253AC', weight: 1.5, fillOpacity: .08 }).addTo(map); L.marker([o.lat, o.lng], { icon: pinIcon(L, 'office', ic('home')) }).addTo(map).bindPopup('<b>المكتب</b>'); if (!points.length) all.push([o.lat, o.lng]); }
  points.forEach(p => { L.marker([p.lat, p.lng], { icon: pinIcon(L, p.kind || 'tech', p.n || '') }).addTo(map).bindPopup(`<div class="mpop">${p.label || ''}<small>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.acc ? ' · ±' + Math.round(p.acc) + 'م' : ''}</small></div>`); all.push([p.lat, p.lng]); });
  if (all.length > 1) map.fitBounds(all, { padding: [40, 40], maxZoom: 17 }); else if (all.length) map.setView(all[0], 17); else map.setView([31.31, 45.28], 13);
  if (points.length === 1) setTimeout(() => map.eachLayer(l => l.getPopup && l.getPopup() && l.options.icon && l.options.icon.options.html.includes(points[0].kind || 'tech') && l.openPopup()), 300);
  setTimeout(() => map.invalidateSize(), 250);
  m.querySelector('[data-me]').onclick = async () => { try { const p = await getLoc(); L.marker([p.lat, p.lng], { icon: pinIcon(L, 'me', '') }).addTo(map).bindPopup('موقعي الحالي').openPopup(); map.setView([p.lat, p.lng], 17); } catch (x) { toast(x.message, 'bad'); } };
  return map;
}

/* اختيار موقع المكتب على الخريطة */
async function officePicker(cb) {
  const o = DB.settings.office, m = document.createElement('div'); m.className = 'mdl mapm';
  m.innerHTML = `<div class="mbox wide"><div class="mh"><h3>تحديد موقع المكتب</h3><span style="flex:1"></span><button class="ib" data-close>${ic('x')}</button></div><div class="mapw"><div class="map" id="mapC"><div class="map-l">جارٍ تحميل الخريطة…</div></div><div class="map-tip">اضغط على الخريطة أو اسحب الدبوس لتحديد المكتب</div></div>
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

/* كل روابط «موقع» المسجّلة تفتح الخريطة داخل التطبيق */
document.addEventListener('click', e => { const a = e.target.closest('a[href*="maps.google.com/?q="]'); if (!a || !ME) return;
  const mm = a.href.match(/q=(-?[\d.]+),(-?[\d.]+)/); if (!mm) return; e.preventDefault(); e.stopPropagation();
  mapView(a.dataset.title || 'الموقع على الخريطة', [{ lat: +mm[1], lng: +mm[2], label: a.dataset.label || a.textContent.trim(), kind: a.dataset.kind || 'tech' }]); }, true);

/* خريطة التذكرة: كل المواقع التي أرسلها الفني */
function ticketMap(t) { const pts = t.updates.filter(u => u.loc).map((u, i) => ({ lat: u.loc.lat, lng: u.loc.lng, acc: u.loc.acc, n: i + 1, kind: u.kind === 'arr' ? 'sub' : 'tech', label: `<b>${esc(u.text)}</b>${esc(U(u.by).name)} · ${dfmt(u.at)}` }));
  if (!pts.length) return toast('لا توجد مواقع مسجّلة لهذه التذكرة بعد'); mapView(`مواقع التذكرة #${t.no}`, pts, { office: false }); }

/* ===== صورة موثّقة: الختم بالموقع والوقت على الصورة نفسها ===== */
function stampPhoto(file, loc, info) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = async () => { const s = Math.min(1, 1280 / Math.max(im.width, im.height)), W = Math.round(im.width * s), H = Math.round(im.height * s), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(u);
      try { await document.fonts.load('700 20px Almarai'); } catch (e) { }
      const f = Math.max(13, Math.round(W / 46)), pad = Math.round(f * .9), lh = Math.round(f * 1.45), now = new Date();
      const lines = [[`صدى الوتد · تذكرة #${info.no}`, 700, 1.12], [`${DAYS[now.getDay()]} ${now.getDate()} ${MON[now.getMonth()]} ${now.getFullYear()} · ${hm(now).replace(/[⁦-⁩]/g, '')}`, 400, 1],
        [`الموقع: ${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}  (±${Math.round(loc.acc || 0)} م)`, 400, 1], [`الفني: ${info.tech}  ·  ${info.place}`, 400, 1]];
      const bh = pad * 2 + lh * lines.length; const g = x.createLinearGradient(0, H - bh - pad * 2, 0, H); g.addColorStop(0, 'rgba(2,20,50,0)'); g.addColorStop(.35, 'rgba(2,20,50,.72)'); g.addColorStop(1, 'rgba(2,20,50,.88)');
      x.fillStyle = g; x.fillRect(0, H - bh - pad * 2, W, bh + pad * 2);
      x.fillStyle = '#018DE5'; x.fillRect(W - pad - 4, H - bh + pad * .4, 4, lh * lines.length - pad * .3);
      x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'top'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 3;
      lines.forEach(([t, w, k], i) => { x.font = `${w} ${Math.round(f * k)}px Almarai, Dubai, Tahoma, sans-serif`; x.fillStyle = i ? 'rgba(255,255,255,.92)' : '#fff'; x.fillText(t, W - pad - 14, H - bh + i * lh, W - pad * 2 - 14); });
      res(c.toDataURL('image/jpeg', .7)); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('تعذّرت قراءة الصورة')); }; im.src = u; });
}
