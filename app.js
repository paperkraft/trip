'use strict';

(() => {
  const OWNER = 'Vishal Sannake';
  const isAdminRoute = /^\/admin(\/|$)/i.test(location.pathname);
  const KEY = isAdminRoute ? 'trip-ledger-v1' : 'trip-ledger-view-v1';

  const SAMPLE = {
    trip: 'Balaji January 2027',
    date: '2027-01-10',
    endDate: '2027-01-16',
    route: 'Kolhapur → Hubballi → Puri → Tirupati → Kolhapur',
    notes: '- 6 friends group darshan & rail trip\n- Contributions & GST expenses updated live\n- Check Tickets tab for booked vs pending status',
    target: 4000,
    members: [
      ['Nilesh Patil', 33, '10-06-1994', 4000],
      ['Vishal Sannake', 33, '12-10-1993', 4000],
      ['Rohit Chandrakude', 26, '26-02-2001', 4000],
      ['Vidyanand Javalikar', 20, '12-07-2007', 4000],
      ['Sameer Momin', 32, '28-11-1995', 4000],
      ['Pramod Patil', 33, '22-11-1994', 4000],
    ].map(m => ({ name: m[0], age: m[1], dob: m[2], id: '', paid: m[3] })),
    exp: [
      ['Darshan Pass', 300, 1800, '6 members'],
      ['Hubballi to Khurda Road', 655, 4076.39, '3944.50 + 667.25 - 535.36'],
      ['Bhubaneshwar to Tirupati', 600, 3746.39, '3614.50 + 612.25 - 480.36'],
      ['Tirupati to Kolhapur', 480, 3044.09, '2912.20 + 509.95 - 378.06'],
    ].map(e => ({ name: e[0], head: e[1], group: e[2], notes: e[3] })),
    tickets: [
      { title: 'Darshan Pass (6 Members)', mode: 'Pass', from: 'TTD', to: 'Tirumala', when: '14 Jan · Morning', ref: 'Special Entry', status: 'booked', cost: 1800 },
      { title: 'Hubballi → Khurda Road', mode: 'Train', from: 'UBL', to: 'KUR', when: '10 Jan · Departure', ref: '18048 Express', status: 'booked', cost: 4076.39 },
      { title: 'Bhubaneshwar → Tirupati', mode: 'Train', from: 'BBS', to: 'TPTY', when: '12 Jan · Departure', ref: 'SF Express', status: 'booked', cost: 3746.39 },
      { title: 'Tirupati → Kolhapur', mode: 'Train', from: 'TPTY', to: 'KOP', when: '15 Jan · Return', ref: 'Haripriya Exp', status: 'pending', cost: 3044.09 },
    ],
    highlights: [
      { id: 'hl-1', name: 'Jagannath Temple', place: 'Puri, Odisha', lat: 19.8049, lng: 85.8179, photo: 'assets/puri.jpg', note: 'Shree Jagannath Darshan' },
      { id: 'hl-2', name: 'Konark Sun Temple', place: 'Konark, Odisha', lat: 19.8876, lng: 86.0945, photo: 'assets/konark.jpg', note: 'UNESCO Heritage Stone Chariot' },
      { id: 'hl-3', name: 'Tirumala Temple', place: 'Tirupati, Andhra Pradesh', lat: 13.6833, lng: 79.3472, photo: 'assets/tirumala.jpg', note: 'Special Entry Darshan' },
    ],
  };

  const MODE_ICONS = {
    Train: '🚆',
    Flight: '✈️',
    Bus: '🚌',
    Pass: '🎫',
    Stay: '🏨',
    Cab: '🚕',
  };

  const todayISO = () => {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  };

  const fmtDate = iso => {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return iso || '';
    const dt = new Date(+m[1], +m[2] - 1, +m[3]);
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const fmtDateRange = (start, end) => {
    const s = fmtDate(start);
    const e = fmtDate(end);
    if (s && e) return `${s} – ${e}`;
    return s || e || 'Dates TBD';
  };

  const initials = name => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };

  const isUpcomingTrip = t => {
    const d = t.endDate || t.date;
    return !d || String(d) >= todayISO();
  };

  const makeId = () => 'trip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);

  const cloneTrip = (t, id) => ({
    id: id || t.id || makeId(),
    trip: t.trip || 'Untitled Trip',
    date: t.date || '',
    endDate: t.endDate || '',
    route: t.route || '',
    notes: t.notes || '',
    returnMode: t.returnMode || 'auto',
    target: t.target ?? 0,
    members: Array.isArray(t.members) ? t.members.map(m => ({ ...m })) : [],
    exp: Array.isArray(t.exp) ? t.exp.map(e => ({ ...e })) : [],
    tickets: Array.isArray(t.tickets)
      ? t.tickets.map(tk => ({
          title: tk.title || '',
          mode: tk.mode || 'Train',
          from: tk.from || '',
          to: tk.to || '',
          when: tk.when || '',
          ref: tk.ref || '',
          status: tk.status === 'booked' ? 'booked' : 'pending',
          cost: tk.cost ?? 0,
        }))
      : [],
    highlights: Array.isArray(t.highlights)
      ? t.highlights.map((h, i) => ({
          id: h.id || `hl-${i + 1}`,
          name: h.name || '',
          place: h.place || '',
          lat: h.lat === '' || h.lat == null ? '' : Number(h.lat),
          lng: h.lng === '' || h.lng == null ? '' : Number(h.lng),
          photo: h.photo || '',
          note: h.note || '',
          travelMode: h.travelMode || 'auto',
          sameGroup: h.sameGroup || '',
        }))
      : [],
  });

  function normalizeStore(raw, allowEmpty = false) {
    const mapboxToken = raw && typeof raw.mapboxToken === 'string' ? raw.mapboxToken : '';
    if (raw && Array.isArray(raw.trips)) {
      if (raw.trips.length === 0 && allowEmpty) {
        return { activeId: null, trips: [], mapboxToken };
      }
      if (raw.trips.length > 0) {
        const trips = raw.trips.map((t, idx) => cloneTrip(t, t.id || `trip-${idx + 1}`));
        const activeId = trips.some(t => t.id === raw.activeId) ? raw.activeId : trips[0].id;
        return { activeId, trips, mapboxToken };
      }
    }
    if (raw && Array.isArray(raw.members)) {
      const first = cloneTrip(raw, 'trip-initial');
      return { activeId: first.id, trips: [first], mapboxToken };
    }
    if (allowEmpty) return { activeId: null, trips: [], mapboxToken };
    const first = cloneTrip(SAMPLE, 'trip-initial');
    return { activeId: first.id, trips: [first], mapboxToken };
  }

  let rawLocal = null;
  try {
    rawLocal = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {}
  let STORE = normalizeStore(rawLocal, false);
  if (!isAdminRoute) {
    STORE.trips = STORE.trips.filter(isUpcomingTrip);
    if (!STORE.trips.length) STORE.activeId = null;
  }

  const requestedTripId = new URLSearchParams(location.search).get('trip');
  let currentTripId = STORE.trips.some(t => t.id === requestedTripId)
    ? requestedTripId
    : (STORE.activeId || (STORE.trips[0] && STORE.trips[0].id) || null);

  const cur = () => STORE.trips.find(t => t.id === currentTripId) || STORE.trips[0] || null;

  const $ = id => document.getElementById(id);
  const num = v => {
    const n = parseFloat(String(v).replace(/[₹,\s]/g, ''));
    return isNaN(n) ? 0 : n;
  };
  const inr = n => '₹ ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const inrShort = n => '₹ ' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const calcAgeFromDob = s => {
    const str = String(s || '').trim();
    let d, mo, y;
    let m = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (m) {
      d = +m[1];
      mo = +m[2];
      y = +m[3];
    } else {
      m = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
      if (!m) return null;
      y = +m[1];
      mo = +m[2];
      d = +m[3];
    }
    const dt = new Date(y, mo - 1, d);
    if (y < 1900 || dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    const now = new Date();
    let age = now.getFullYear() - y;
    const mDiff = now.getMonth() - (mo - 1);
    if (mDiff < 0 || (mDiff === 0 && now.getDate() < d)) age--;
    return age >= 0 && age <= 150 ? age : null;
  };

  let V = 0;
  let tmr;
  let toastTmr;
  let ready = false;
  let dirty = false;
  let conflict = false;
  let isAdmin = false;
  let authConfigured = true;
  let needsSeed = false;
  let promptedOnce = false;
  let activeTab = 'overview';
  let ticketFilter = 'all';
  let pickingHighlightIdx = null;
  let serverMapboxToken = '';
  const mapState = {
    ov: { map: null, tileLayer: null, tileKey: '', routeLayer: null, markerLayer: null, markers: [], step: 0, showAll: false, token: 0 },
    info: { map: null, tileLayer: null, tileKey: '', routeLayer: null, markerLayer: null, markers: [], step: 0, showAll: false, token: 0 },
  };
  let PIN = isAdminRoute ? (localStorage.getItem('trip-pin') || '') : '';

  function showToast(msg) {
    let el = $('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTmr);
    toastTmr = setTimeout(() => el.classList.remove('show'), 2000);
  }

  const setSt = (t, tone = '') => {
    const el = $('st');
    if (!t) {
      el.hidden = true;
      el.textContent = '';
      el.className = 'badge';
      return;
    }
    el.hidden = false;
    el.textContent = t;
    el.className = 'badge' + (tone ? ' ' + tone : '');
  };

  const cacheLocal = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(STORE));
    } catch (e) {}
  };

  const syncUrl = id => {
    try {
      const u = new URL(location.href);
      if (id) u.searchParams.set('trip', id);
      else u.searchParams.delete('trip');
      history.replaceState(null, '', u);
    } catch (e) {}
  };

  function closeMapFullscreen() {
    document.querySelectorAll('.panel.map-fs').forEach(p => p.classList.remove('map-fs'));
    document.body.classList.remove('fs-open');
    ['ov', 'info'].forEach(k => {
      if (mapState[k] && mapState[k].map) {
        setTimeout(() => mapState[k].map.invalidateSize(), 60);
      }
    });
  }

  function toggleMapFullscreen(key) {
    const panel = $(key === 'ov' ? 'ovMapPanel' : 'highlightsPanel');
    if (!panel) return;
    const entering = !panel.classList.contains('map-fs');
    closeMapFullscreen();
    if (entering) {
      panel.classList.add('map-fs');
      document.body.classList.add('fs-open');
    }
    const st = mapState[key];
    if (st && st.map) {
      setTimeout(() => {
        st.map.invalidateSize();
        const S = cur();
        const valid = (S && S.highlights || []).map((h, idx) => ({ h, idx })).filter(x => validCoords(x.h));
        if (st.showAll && valid.length > 1) {
          st.map.fitBounds(valid.map(x => [Number(x.h.lat), Number(x.h.lng)]), { padding: [46, 46], maxZoom: 13 });
        } else if (valid.length) {
          const target = valid[Math.max(0, Math.min(st.step, valid.length - 1))];
          st.map.setView([Number(target.h.lat), Number(target.h.lng)], Math.max(st.map.getZoom(), 11));
        }
      }, 80);
    }
  }

  function switchTab(tab) {
    closeMapFullscreen();
    activeTab = tab;
    ['overview', 'members', 'expenses', 'info'].forEach(t => {
      const pane = $('pane-' + t);
      if (pane) pane.hidden = t !== tab;
    });
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (tab === 'overview' || tab === 'info') {
      const key = tab === 'overview' ? 'ov' : 'info';
      const elId = tab === 'overview' ? 'ovMap' : 'infoMap';
      requestAnimationFrame(() => {
        const S = cur();
        if (S) syncMap(key, elId, S.highlights);
      });
    }
  }

  function updateAuthUi() {
    const canEdit = isAdminRoute && isAdmin;
    document.body.classList.toggle('viewer', !canEdit);

    $('roleBadge').hidden = !canEdit;
    if (canEdit) $('roleBadge').textContent = `Admin: ${OWNER}`;

    $('adminFooter').hidden = !isAdminRoute;
    $('authBtn').hidden = !isAdminRoute;
    if (isAdminRoute) $('authBtn').textContent = canEdit ? 'Lock admin' : 'Admin login';

    $('settingsBar').hidden = !canEdit || !cur();
    $('tripbar').hidden = !canEdit;
    $('tripAdminActions').hidden = !canEdit;
    $('addm').hidden = !canEdit;
    $('adde').hidden = !canEdit;
    $('addt').hidden = !canEdit;
    $('addh').hidden = !canEdit;
    $('hlReturnBar').hidden = !canEdit;
    $('highlightEditorList').hidden = !canEdit;
    $('rst').hidden = !canEdit;
    $('deltrip').hidden = !canEdit || STORE.trips.length <= 1;
    $('mapSubHint').textContent = canEdit
      ? 'Add locations with photos, search by place name, or tap "Pick on map"'
      : 'Photo pins along your trip route';
    if (!canEdit) setPickMode(null);
    $('ticketSubHint').textContent = canEdit
      ? 'Mark tickets Booked or Pending — updates save straight to the database'
      : 'Live booking status updated by admin';

    const adminLink = $('adminLink');
    if (isAdminRoute) {
      adminLink.href = '/';
      adminLink.textContent = '← Back to viewer';
    } else {
      adminLink.href = '/admin';
      adminLink.textContent = 'Admin';
    }
  }

  function renderTripSelector() {
    const sel = $('tripsel');
    const canEdit = isAdminRoute && isAdmin;
    const S = cur();
    sel.innerHTML = STORE.trips
      .map(t => {
        const tag = canEdit ? (isUpcomingTrip(t) ? ' · Upcoming' : ' · Backdated') : '';
        const label = (t.trip || 'Untitled Trip') + (t.date ? ` (${t.date})` : '') + tag + ` — ${t.members.length} members`;
        return `<option value="${esc(t.id)}">${esc(label)}</option>`;
      })
      .join('');
    if (S) sel.value = S.id;
    $('deltrip').hidden = !canEdit || STORE.trips.length <= 1;
  }

  function syncSettingsInputs() {
    const S = cur();
    if (!S) return;
    $('trip').value = S.trip || '';
    $('tdate').value = S.date || '';
    $('tenddate').value = S.endDate || '';
    $('target').value = S.target ?? 0;
    $('troute').value = S.route || '';
    $('tnotes').value = S.notes || '';
    $('tripReturnMode').value = S.returnMode || 'auto';
    if ($('mapboxTokenInput')) $('mapboxTokenInput').value = STORE.mapboxToken || '';
  }

  const save = (markDirty = true) => {
    cacheLocal();
    if (markDirty) dirty = true;
    if (!ready || !dirty || !(isAdminRoute && isAdmin)) return;
    clearTimeout(tmr);
    setSt('Saving…', 'warn');
    tmr = setTimeout(() => push(false), 700);
  };

  async function push(silent401 = false) {
    if (!(isAdminRoute && isAdmin)) return;
    clearTimeout(tmr);
    try {
      const r = await fetch('/api/trip', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', 'x-pin': PIN },
        body: JSON.stringify({ data: STORE, v: V }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401 || r.status === 403) {
        isAdmin = false;
        updateAuthUi();
        rows(false);
        setSt(!silent401 ? (j.error || 'Admin access required') : '', !silent401 ? 'bad' : '');
        return;
      }
      if (r.status === 409) {
        conflict = true;
        setSt('Updated elsewhere — tap Refresh', 'bad');
        alert('Someone else updated the trips. Tap Refresh to get the latest data.');
        return;
      }
      if (!r.ok) {
        setSt(j.error ? 'DB error: ' + j.error : 'DB save failed', 'bad');
        return;
      }
      V = j.v;
      dirty = false;
      needsSeed = false;
      conflict = false;
      setSt('Saved', 'ok');
    } catch (e) {
      setSt('Offline — cached', 'warn');
    }
  }

  async function loadFromDb(showLoading = true) {
    if (showLoading) setSt('Syncing…', 'warn');
    try {
      const headers = isAdminRoute && PIN ? { 'x-pin': PIN } : {};
      const r = await fetch('/api/trip', { cache: 'no-store', headers });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        ready = true;
        updateAuthUi();
        setSt(j.error ? 'DB error: ' + j.error : 'Database unreachable', 'bad');
        syncSettingsInputs();
        refreshAllMapTiles();
        rows(false);
        return;
      }
      V = j.v || 0;
      authConfigured = j.authConfigured !== false;
      serverMapboxToken = String(j.mapboxToken || '');
      isAdmin = isAdminRoute && Boolean(j.isAdmin);
      if (!isAdmin && PIN) {
        PIN = '';
        localStorage.removeItem('trip-pin');
      }
      updateAuthUi();

      if (j.data && (Array.isArray(j.data.trips) || Array.isArray(j.data.members))) {
        STORE = normalizeStore(j.data, true);
        if (!isAdmin) {
          STORE.trips = STORE.trips.filter(isUpcomingTrip);
        }
        const urlId = new URLSearchParams(location.search).get('trip');
        currentTripId = STORE.trips.some(t => t.id === urlId)
          ? urlId
          : (STORE.trips.some(t => t.id === STORE.activeId)
            ? STORE.activeId
            : (STORE.trips[0] ? STORE.trips[0].id : null));
        cacheLocal();
        dirty = false;
        needsSeed = false;
        conflict = false;
        ready = true;
        syncSettingsInputs();
        refreshAllMapTiles();
        rows(false);
        setSt(isAdmin ? 'Saved' : '', isAdmin ? 'ok' : '');
      } else {
        ready = true;
        needsSeed = true;
        syncSettingsInputs();
        refreshAllMapTiles();
        rows(false);
        if (isAdmin) {
          dirty = true;
          await push(true);
        } else {
          setSt('');
        }
      }

      if (isAdminRoute && !isAdmin && !promptedOnce) {
        promptedOnce = true;
        openAuthModal();
      }
    } catch (e) {
      ready = true;
      updateAuthUi();
      setSt('Offline — cached', 'warn');
      syncSettingsInputs();
      rows(false);
    }
  }

  const ro = v => `<span class="ro-val">${esc(v === '' || v == null ? '—' : v)}</span>`;

  function setEmptyViewerState(empty) {
    const canEdit = isAdminRoute && isAdmin;
    $('emptyViewer').hidden = !empty;
    $('tripHero').hidden = empty;
    $('appBody').hidden = empty;
    $('desktopTabs').hidden = empty;
    $('mobileNav').hidden = empty;
    $('tripbar').hidden = empty || !canEdit;
    $('settingsBar').hidden = empty || !canEdit;
    $('exp').hidden = empty;
    $('share').hidden = empty;
  }

  function renderNotesBullets(notes) {
    const raw = String(notes || '').trim();
    if (!raw) return '<ul class="info-bullets"><li>No extra notes added yet.</li></ul>';
    let items = raw.split(/\r?\n/).map(l => l.replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, '').trim()).filter(Boolean);
    if (items.length === 1) {
      const parts = items[0].split(/\s*[•;]\s*|(?<=[.!?])\s+(?=[A-Z0-9])/).map(s => s.trim()).filter(Boolean);
      if (parts.length > 1) items = parts;
    }
    return `<ul class="info-bullets">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
  }

  function renderInfoBlocks(S) {
    const dates = fmtDateRange(S.date, S.endDate);
    const route = S.route || 'Route not added yet';
    const booked = S.tickets.filter(t => t.status === 'booked').length;
    const totalTk = S.tickets.length;
    const html = `
      <div class="info-item"><small>Trip Dates</small><strong>📅 ${esc(dates)}</strong></div>
      <div class="info-item"><small>Target / Member</small><strong>🎯 ${esc(inrShort(num(S.target)))} (${S.members.length} friends)</strong></div>
      <div class="info-item full"><small>Route / Destinations</small><strong>🗺️ ${esc(route)}</strong></div>
      <div class="info-item full"><small>Group Notes &amp; Plan</small>${renderNotesBullets(S.notes)}</div>
      <div class="info-item full"><small>Ticket Readiness</small><strong>🎫 ${totalTk ? `${booked} of ${totalTk} Booked (${totalTk - booked} Pending)` : 'No tickets added yet'}</strong></div>`;
    $('ovInfoBox').innerHTML = html;
    $('infoDetailBox').innerHTML = html;
  }

  function validCoords(h) {
    const lat = parseFloat(h.lat);
    const lng = parseFloat(h.lng);
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  }

  function setPickMode(idx) {
    pickingHighlightIdx = idx;
    const S = cur();
    const box = $('infoMap');
    const bar = $('mapPickBar');
    if (idx === null || !S || !S.highlights[idx]) {
      box.classList.remove('picking');
      bar.hidden = true;
      return;
    }
    const h = S.highlights[idx];
    $('mapPickMsg').textContent = `Tap anywhere on the map to set pin for "${h.name || h.place || 'Highlight #' + (idx + 1)}"`;
    bar.hidden = false;
    box.classList.add('picking');
  }

  // Indian Railways major junction network for realistic rail corridors
  const RAIL_NODES = {
    KOP: { n: 'Kolhapur', p: [16.7026, 74.2392] },
    HTK: { n: 'Hatkanangale', p: [16.7453, 74.4394] },
    MRJ: { n: 'Miraj Jn', p: [16.826, 74.6485] },
    KUD: { n: 'Kudachi', p: [16.6317, 74.8555] },
    GPB: { n: 'Ghataprabha', p: [16.245, 74.782] },
    BGM: { n: 'Belagavi', p: [15.8476, 74.5133] },
    LD: { n: 'Londa Jn', p: [15.4682, 74.5194] },
    DWR: { n: 'Dharwad', p: [15.4446, 75.0029] },
    UBL: { n: 'Hubballi Jn', p: [15.3458, 75.1494] },
    GDG: { n: 'Gadag Jn', p: [15.4292, 75.6377] },
    KBL: { n: 'Koppal', p: [15.3458, 76.1544] },
    HPT: { n: 'Hosapete Jn', p: [15.2689, 76.3895] },
    BAY: { n: 'Ballari Jn', p: [15.1445, 76.9248] },
    GTL: { n: 'Guntakal Jn', p: [15.167, 77.3672] },
    DNE: { n: 'Dhone Jn', p: [15.3948, 77.8725] },
    NDL: { n: 'Nandyal Jn', p: [15.4754, 78.4775] },
    MRK: { n: 'Markapur Road', p: [15.7366, 79.2707] },
    NRT: { n: 'Narasaraopet', p: [16.2355, 80.0493] },
    GNT: { n: 'Guntur Jn', p: [16.3067, 80.4365] },
    BZA: { n: 'Vijayawada Jn', p: [16.5186, 80.6199] },
    EE: { n: 'Eluru', p: [16.7107, 81.0952] },
    TDD: { n: 'Tadepalligudem', p: [16.8145, 81.5269] },
    RJY: { n: 'Rajahmundry', p: [16.9891, 81.784] },
    SLO: { n: 'Samalkot Jn', p: [17.0531, 82.1677] },
    TUNI: { n: 'Tuni', p: [17.3574, 82.5462] },
    AKP: { n: 'Anakapalle', p: [17.6914, 83.0038] },
    DVD: { n: 'Duvvada', p: [17.701, 83.149] },
    VSKP: { n: 'Visakhapatnam Jn', p: [17.7219, 83.2896] },
    VZM: { n: 'Vizianagaram Jn', p: [18.118, 83.4036] },
    CHE: { n: 'Srikakulam Rd', p: [18.4098, 83.8965] },
    PSA: { n: 'Palasa', p: [18.7726, 84.4106] },
    BAM: { n: 'Brahmapur', p: [19.3095, 84.7938] },
    BALU: { n: 'Balugaon', p: [19.7495, 85.2073] },
    KUR: { n: 'Khurda Road Jn', p: [20.153, 85.7069] },
    BBS: { n: 'Bhubaneswar', p: [20.2669, 85.8434] },
    PURI: { n: 'Puri', p: [19.8077, 85.839] },
    TEL: { n: 'Tenali Jn', p: [16.2428, 80.64] },
    CLX: { n: 'Chirala', p: [15.8239, 80.3522] },
    OGL: { n: 'Ongole', p: [15.5057, 80.0499] },
    KVZ: { n: 'Kavali', p: [14.9132, 79.9944] },
    NLR: { n: 'Nellore', p: [14.4426, 79.9865] },
    GDR: { n: 'Gudur Jn', p: [14.1487, 79.8505] },
    RU: { n: 'Renigunta Jn', p: [13.6366, 79.5122] },
    TPTY: { n: 'Tirupati', p: [13.6288, 79.4198] },
    KOU: { n: 'Koduru', p: [13.9565, 79.3547] },
    RJP: { n: 'Rajampet', p: [14.1954, 79.1583] },
    HX: { n: 'Kadapa', p: [14.4673, 78.8242] },
    YA: { n: 'Yerraguntla Jn', p: [14.6358, 78.5382] },
    TU: { n: 'Tadipatri', p: [14.9091, 78.0092] },
    GY: { n: 'Gooty Jn', p: [15.119, 77.637] },
    PUNE: { n: 'Pune Jn', p: [18.5289, 73.8744] },
    CSMT: { n: 'Mumbai CSMT', p: [18.9398, 72.8355] },
    SUR: { n: 'Solapur Jn', p: [17.6599, 75.9064] },
    SC: { n: 'Secunderabad Jn', p: [17.4344, 78.5013] },
    SBC: { n: 'Bengaluru SBC', p: [12.9781, 77.5697] },
    MAS: { n: 'Chennai Central', p: [13.0827, 80.2755] },
    NGP: { n: 'Nagpur Jn', p: [21.1525, 79.0882] },
    BPL: { n: 'Bhopal Jn', p: [23.2689, 77.4126] },
    NDLS: { n: 'New Delhi', p: [28.6429, 77.2191] },
    HWH: { n: 'Howrah Jn', p: [22.5839, 88.3426] },
    ADI: { n: 'Ahmedabad Jn', p: [23.0268, 72.6009] },
  };

  const RAIL_EDGES = [
    ['KOP', 'HTK'], ['HTK', 'MRJ'], ['MRJ', 'PUNE'], ['PUNE', 'CSMT'], ['PUNE', 'SUR'], ['SUR', 'GTL'], ['SUR', 'SC'],
    ['MRJ', 'KUD'], ['KUD', 'GPB'], ['GPB', 'BGM'], ['BGM', 'LD'], ['LD', 'DWR'], ['DWR', 'UBL'],
    ['UBL', 'SBC'], ['UBL', 'GDG'], ['GDG', 'KBL'], ['KBL', 'HPT'], ['HPT', 'BAY'], ['BAY', 'GTL'],
    ['GTL', 'SBC'], ['GTL', 'SC'], ['GTL', 'GY'], ['GY', 'TU'], ['TU', 'YA'], ['YA', 'HX'],
    ['HX', 'RJP'], ['RJP', 'KOU'], ['KOU', 'RU'], ['RU', 'TPTY'], ['TPTY', 'MAS'], ['RU', 'GDR'], ['GDR', 'MAS'],
    ['GDR', 'NLR'], ['NLR', 'KVZ'], ['KVZ', 'OGL'], ['OGL', 'CLX'], ['CLX', 'TEL'], ['TEL', 'BZA'],
    ['GTL', 'DNE'], ['DNE', 'NDL'], ['NDL', 'MRK'], ['MRK', 'NRT'], ['NRT', 'GNT'], ['GNT', 'BZA'], ['SC', 'BZA'],
    ['BZA', 'EE'], ['EE', 'TDD'], ['TDD', 'RJY'], ['RJY', 'SLO'], ['SLO', 'TUNI'], ['TUNI', 'AKP'], ['AKP', 'DVD'], ['DVD', 'VSKP'],
    ['VSKP', 'VZM'], ['VZM', 'CHE'], ['CHE', 'PSA'], ['PSA', 'BAM'], ['BAM', 'BALU'], ['BALU', 'KUR'],
    ['KUR', 'PURI'], ['KUR', 'BBS'], ['BBS', 'HWH'], ['CSMT', 'ADI'], ['ADI', 'NDLS'],
    ['CSMT', 'NGP'], ['NGP', 'BPL'], ['BPL', 'NDLS'], ['SC', 'NGP'], ['NGP', 'HWH'], ['NGP', 'BZA'],
  ];

  const ROAD_CACHE_KEY = 'sv-trips-road-cache-v2';
  const roadMemCache = new Map();
  const roadInflight = new Map();
  try {
    const savedRoads = JSON.parse(localStorage.getItem(ROAD_CACHE_KEY) || '{}');
    Object.entries(savedRoads).forEach(([k, v]) => {
      if (Array.isArray(v) && v.length >= 2) roadMemCache.set(k, v);
    });
  } catch (e) {}

  function persistRoadCache() {
    try {
      const obj = {};
      const entries = [...roadMemCache.entries()].slice(-50);
      entries.forEach(([k, v]) => { obj[k] = v; });
      localStorage.setItem(ROAD_CACHE_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function haversineKm(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad;
    const dLng = (b[1] - a[1]) * rad;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }

  function nearestRailNode(pt) {
    let best = null;
    let bestKm = Infinity;
    for (const [code, node] of Object.entries(RAIL_NODES)) {
      const km = haversineKm(pt, node.p);
      if (km < bestKm) {
        bestKm = km;
        best = code;
      }
    }
    return { code: best, km: bestKm };
  }

  function buildRailSnapMap(valid) {
    const snap = {};
    const bestScore = {};
    const items = valid || [];
    items.forEach(({ h }, idx) => {
      const pt = [Number(h.lat), Number(h.lng)];
      const near = nearestRailNode(pt);
      if (!near.code || near.km > 15) return;
      const prevTrain = idx > 0 && inferLegMode(items[idx - 1].h, h) === 'train';
      const nextTrain = idx < items.length - 1 && inferLegMode(h, items[idx + 1].h) === 'train';
      const isTrainStop = prevTrain || nextTrain;
      // Only snap a rail junction to a non-train stop if it sits right at the station (< 2.5 km)
      if (!isTrainStop && near.km > 2.5) return;
      const score = (isTrainStop ? 0 : 100) + near.km;
      if (bestScore[near.code] == null || score < bestScore[near.code]) {
        bestScore[near.code] = score;
        snap[near.code] = pt;
      }
    });
    return snap;
  }

  function buildTrainCorridor(a, b, snapMap = {}) {
    const nodePos = code => snapMap[code] || RAIL_NODES[code].p;
    const start = nearestRailNode(a);
    const end = nearestRailNode(b);
    if (!start.code || !end.code || start.km > 180 || end.km > 180 || start.code === end.code) {
      const pIdA = `PT:${a[0].toFixed(4)},${a[1].toFixed(4)}`;
      const pIdB = `PT:${b[0].toFixed(4)},${b[1].toFixed(4)}`;
      return {
        nodes: [{ id: pIdA, p: a }, { id: pIdB, p: b }],
        pts: [a, b],
        viaNodes: [],
      };
    }

    const adj = {};
    RAIL_EDGES.forEach(([u, v]) => {
      const w = haversineKm(RAIL_NODES[u].p, RAIL_NODES[v].p);
      (adj[u] = adj[u] || []).push([v, w]);
      (adj[v] = adj[v] || []).push([u, w]);
    });

    const dist = {};
    const prev = {};
    const visited = new Set();
    Object.keys(RAIL_NODES).forEach(k => { dist[k] = Infinity; });
    dist[start.code] = 0;

    while (true) {
      let u = null;
      let best = Infinity;
      for (const k of Object.keys(RAIL_NODES)) {
        if (!visited.has(k) && dist[k] < best) {
          best = dist[k];
          u = k;
        }
      }
      if (!u || u === end.code) break;
      visited.add(u);
      for (const [v, w] of (adj[u] || [])) {
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          prev[v] = u;
        }
      }
    }

    if (dist[end.code] === Infinity) {
      const pIdA = `PT:${a[0].toFixed(4)},${a[1].toFixed(4)}`;
      const pIdB = `PT:${b[0].toFixed(4)},${b[1].toFixed(4)}`;
      return {
        nodes: [{ id: pIdA, p: a }, { id: pIdB, p: b }],
        pts: [a, b],
        viaNodes: [],
      };
    }

    const chain = [];
    let curCode = end.code;
    while (curCode) {
      chain.unshift(curCode);
      curCode = prev[curCode];
    }

    const nodes = [];
    const viaNodes = [];
    if (start.km > 15) {
      nodes.push({ id: `PT:${a[0].toFixed(4)},${a[1].toFixed(4)}`, p: a });
      nodes.push({ id: `N:${chain[0]}`, p: nodePos(chain[0]), code: chain[0] });
      if (!snapMap[chain[0]]) viaNodes.push({ ...RAIL_NODES[chain[0]], code: chain[0], p: nodePos(chain[0]) });
    } else {
      nodes.push({ id: `N:${chain[0]}`, p: snapMap[chain[0]] || a, code: chain[0] });
    }

    for (let i = 1; i < chain.length - 1; i++) {
      const code = chain[i];
      const p = nodePos(code);
      nodes.push({ id: `N:${code}`, p, code });
      if (!snapMap[code]) viaNodes.push({ ...RAIL_NODES[code], code, p });
    }

    const lastCode = chain[chain.length - 1];
    if (end.km > 15) {
      nodes.push({ id: `N:${lastCode}`, p: nodePos(lastCode), code: lastCode });
      nodes.push({ id: `PT:${b[0].toFixed(4)},${b[1].toFixed(4)}`, p: b });
      if (chain.length > 1 && !snapMap[lastCode]) viaNodes.push({ ...RAIL_NODES[lastCode], code: lastCode, p: nodePos(lastCode) });
    } else {
      nodes.push({ id: `N:${lastCode}`, p: snapMap[lastCode] || b, code: lastCode });
    }

    return { nodes, pts: nodes.map(n => n.p), viaNodes };
  }

  function inferLegMode(fromH, toH) {
    if (fromH.travelMode && fromH.travelMode !== 'auto') return fromH.travelMode;
    const km = haversineKm([Number(fromH.lat), Number(fromH.lng)], [Number(toH.lat), Number(toH.lng)]);
    const stRe = /\b(railway|rail|jn|junction|station|terminus|st\.?)\b/i;
    const bothRail = stRe.test(`${fromH.name} ${fromH.place}`) && stRe.test(`${toH.name} ${toH.place}`);
    if (km > 300 || (bothRail && km > 120)) return 'train';
    return 'road';
  }

  function inferReturnMode(S, valid) {
    const rm = S.returnMode || 'auto';
    if (rm === 'none') return null;
    if (rm === 'train' || rm === 'road') return rm;
    if (valid.length < 3) return null;
    const first = valid[0].h;
    const last = valid[valid.length - 1].h;
    const km = haversineKm([Number(first.lat), Number(first.lng)], [Number(last.lat), Number(last.lng)]);
    if (km <= 250) return null;
    const routeTxt = String(S.route || '').toLowerCase();
    const firstWord = String(first.name || first.place || '').trim().split(/[\s,]+/)[0].toLowerCase();
    const loopsInRoute = firstWord && routeTxt.endsWith(firstWord);
    const hasReturnTicket = (S.tickets || []).some(t =>
      firstWord && String(t.to || t.title || '').toLowerCase().includes(firstWord)
    );
    return (loopsInRoute || hasReturnTicket) ? 'train' : null;
  }

  function roadKey(a, b) {
    return `${a[0].toFixed(4)},${a[1].toFixed(4)}>${b[0].toFixed(4)},${b[1].toFixed(4)}`;
  }

  function fetchRoadRoute(a, b) {
    const k = roadKey(a, b);
    if (roadMemCache.has(k)) return Promise.resolve(roadMemCache.get(k));
    if (roadInflight.has(k)) return roadInflight.get(k);
    const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=simplified&geometries=geojson`;
    const p = fetch(url)
      .then(r => r.json())
      .then(j => {
        const coords = j && j.routes && j.routes[0] && j.routes[0].geometry && j.routes[0].geometry.coordinates;
        if (Array.isArray(coords) && coords.length >= 2) {
          const latLngs = coords.map(c => [c[1], c[0]]);
          if (haversineKm(a, latLngs[0]) > 0.005) latLngs.unshift(a);
          if (haversineKm(b, latLngs[latLngs.length - 1]) > 0.005) latLngs.push(b);
          roadMemCache.set(k, latLngs);
          persistRoadCache();
          return latLngs;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => roadInflight.delete(k));
    roadInflight.set(k, p);
    return p;
  }

  function getActiveMapboxToken() {
    return String(STORE.mapboxToken || serverMapboxToken || '').trim();
  }

  function setCartoLightTiles(st) {
    if (!st.map || st.tileKey === 'carto-light') return;
    if (st.tileLayer) st.map.removeLayer(st.tileLayer);
    st.tileKey = 'carto-light';
    st.tileLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(st.map);
  }

  function applyBaseTiles(st) {
    if (!st || !st.map) return;
    const tok = getActiveMapboxToken();
    const desiredKey = tok ? 'mapbox:' + tok : 'carto-light';
    if (st.tileKey === desiredKey && st.tileLayer) return;
    if (!tok) {
      setCartoLightTiles(st);
      return;
    }
    if (st.tileLayer) st.map.removeLayer(st.tileLayer);
    st.tileKey = desiredKey;
    const mbLayer = L.tileLayer(
      `https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/{z}/{x}/{y}?access_token=${encodeURIComponent(tok)}`,
      {
        tileSize: 512,
        zoomOffset: -1,
        maxZoom: 18,
        attribution: '&copy; Mapbox &copy; OpenStreetMap',
      }
    );
    mbLayer.once('tileerror', () => {
      if (st.tileLayer === mbLayer) setCartoLightTiles(st);
    });
    st.tileLayer = mbLayer.addTo(st.map);
  }

  function refreshAllMapTiles() {
    ['ov', 'info'].forEach(k => {
      if (mapState[k] && mapState[k].map) applyBaseTiles(mapState[k]);
    });
  }

  function ensureMap(key, elId) {
    if (typeof L === 'undefined') return null;
    const st = mapState[key];
    const el = $(elId);
    if (!el) return null;
    if (!st.map) {
      st.map = L.map(el, { zoomControl: true, scrollWheelZoom: false }).setView([18.5, 78.9], 5);
      applyBaseTiles(st);
      st.routeLayer = L.layerGroup().addTo(st.map);
      st.markerLayer = L.layerGroup().addTo(st.map);
      if (key === 'info') {
        st.map.on('click', ev => {
          if (pickingHighlightIdx === null || !(isAdminRoute && isAdmin)) return;
          const S = cur();
          const h = S && S.highlights[pickingHighlightIdx];
          if (!h) return;
          h.lat = +ev.latlng.lat.toFixed(5);
          h.lng = +ev.latlng.lng.toFixed(5);
          h.sameGroup = '';
          const pickedName = h.name || h.place || 'Location';
          setPickMode(null);
          rows(true);
          showToast(`Pinned ${pickedName}`);
        });
      }
    }
    return st;
  }

  function bearingDeg(a, b) {
    const rad = Math.PI / 180;
    const lat1 = a[0] * rad;
    const lat2 = b[0] * rad;
    const dLng = (b[1] - a[1]) * rad;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  function addDirectionArrow(layer, pos, deg, color = '#2563eb') {
    const html = `<div class="map-dir-arrow"><svg viewBox="0 0 24 24" style="transform:rotate(${deg.toFixed(1)}deg);fill:${color}"><path d="M12 2l7 18-7-4-7 4z"/></svg></div>`;
    const icon = L.divIcon({ className: '', html, iconSize: [0, 0], iconAnchor: [0, 0] });
    L.marker(pos, { icon, interactive: false }).addTo(layer);
  }

  function addInOutArrow(layer, pos, deg) {
    const revDeg = (deg + 180) % 360;
    const html = `<div class="map-dir-inout">
      <svg viewBox="0 0 24 24" style="transform:rotate(${deg.toFixed(1)}deg)"><path d="M12 2l7 18-7-4-7 4z"/></svg>
      <svg viewBox="0 0 24 24" style="transform:rotate(${revDeg.toFixed(1)}deg)"><path d="M12 2l7 18-7-4-7 4z"/></svg>
    </div>`;
    const icon = L.divIcon({ className: '', html, iconSize: [0, 0], iconAnchor: [0, 0] });
    L.marker(pos, { icon, interactive: false }).addTo(layer);
  }

  function drawPolylineArrows(layer, pts, color) {
    if (pts.length < 2) return;
    // Place an arrow near the start (visible when zoomed in on stop) and at middle segments
    const a0 = pts[0];
    const b0 = pts[1];
    const d0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
    if (d0 > 0.005) {
      const tNear = Math.min(0.45, 0.03 / d0);
      addDirectionArrow(layer, [a0[0] + (b0[0] - a0[0]) * tNear, a0[1] + (b0[1] - a0[1]) * tNear], bearingDeg(a0, b0), color);
    }
    const step = Math.max(1, Math.floor((pts.length - 1) / 3));
    for (let i = step; i < pts.length - 1; i += step) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.005) {
        addDirectionArrow(layer, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bearingDeg(a, b), color);
      }
    }
  }

  function drawLegs(key, S, valid) {
    const st = mapState[key];
    if (!st || !st.routeLayer) return;
    st.routeLayer.clearLayers();
    const legendEl = $(key + 'MapLegend');
    if (valid.length < 2) {
      if (legendEl) legendEl.hidden = true;
      return;
    }

    const legs = [];
    for (let i = 0; i < valid.length - 1; i++) {
      legs.push({
        from: valid[i].h,
        to: valid[i + 1].h,
        mode: inferLegMode(valid[i].h, valid[i + 1].h),
        isReturn: false,
      });
    }
    const retMode = inferReturnMode(S, valid);
    if (retMode) {
      legs.push({
        from: valid[valid.length - 1].h,
        to: valid[0].h,
        mode: retMode,
        isReturn: true,
      });
    }

    if (legendEl) legendEl.hidden = false;
    const token = ++st.token;
    const pendingFetches = [];
    const railSnapMap = buildRailSnapMap(valid);
    const railEdges = new Map();
    const railJunctions = new Map();

    legs.forEach(leg => {
      const a = [Number(leg.from.lat), Number(leg.from.lng)];
      const b = [Number(leg.to.lat), Number(leg.to.lng)];
      if (sameHighlightPlace(leg.from, leg.to) || haversineKm(a, b) < 0.005) return;
      const label = `${leg.isReturn ? 'Return ' : ''}${leg.mode === 'train' ? '🚆 Train' : leg.mode === 'flight' ? '✈️ Flight' : '🚗 Road'}: ${leg.from.name || 'Stop'} → ${leg.to.name || 'Stop'}`;

      if (leg.mode === 'train') {
        const { nodes, viaNodes } = buildTrainCorridor(a, b, railSnapMap);
        viaNodes.forEach(vn => {
          if (!railJunctions.has(vn.code)) railJunctions.set(vn.code, vn);
        });
        for (let i = 0; i < nodes.length - 1; i++) {
          const u = nodes[i];
          const v = nodes[i + 1];
          if (u.id === v.id) continue;
          const forward = u.id < v.id;
          const keyId = forward ? `${u.id}|${v.id}` : `${v.id}|${u.id}`;
          let edge = railEdges.get(keyId);
          if (!edge) {
            edge = {
              p1: forward ? u.p : v.p,
              p2: forward ? v.p : u.p,
              hasFwd: false,
              hasRev: false,
              labels: new Set(),
            };
            railEdges.set(keyId, edge);
          }
          if (forward) edge.hasFwd = true;
          else edge.hasRev = true;
          edge.labels.add(label);
        }
      } else if (leg.mode === 'flight') {
        const pts = [a, b];
        L.polyline(pts, { color: '#7c3aed', weight: 2.5, dashArray: '4 8', opacity: 0.85 })
          .bindTooltip(label, { sticky: true })
          .addTo(st.routeLayer);
        drawPolylineArrows(st.routeLayer, pts, '#7c3aed');
      } else {
        const cached = roadMemCache.get(roadKey(a, b));
        const pts = cached ? [a, ...cached, b] : [a, b];
        L.polyline(pts, { color: '#2563eb', weight: 4, opacity: 0.85 })
          .bindTooltip(label, { sticky: true })
          .addTo(st.routeLayer);
        drawPolylineArrows(st.routeLayer, pts, '#2563eb');
        if (!cached) {
          pendingFetches.push(fetchRoadRoute(a, b));
        }
      }
    });

    // Draw merged deduplicated railway edges with single or in/out arrows
    railEdges.forEach(edge => {
      const pts = [edge.p1, edge.p2];
      const both = edge.hasFwd && edge.hasRev;
      const tip = (both ? '🚆 Shared Track (In & Out): ' : '') + [...edge.labels].join(' · ');
      L.polyline(pts, { color: '#0f172a', weight: 5, opacity: 0.85 })
        .bindTooltip(tip, { sticky: true })
        .addTo(st.routeLayer);
      L.polyline(pts, { color: '#f8fafc', weight: 2.2, dashArray: '6 8', opacity: 0.95 })
        .bindTooltip(tip, { sticky: true })
        .addTo(st.routeLayer);

      const d = Math.hypot(edge.p2[0] - edge.p1[0], edge.p2[1] - edge.p1[1]);
      if (d > 0.04) {
        const mid = [(edge.p1[0] + edge.p2[0]) / 2, (edge.p1[1] + edge.p2[1]) / 2];
        const degFwd = bearingDeg(edge.p1, edge.p2);
        if (both) {
          addInOutArrow(st.routeLayer, mid, degFwd);
        } else {
          const deg = edge.hasFwd ? degFwd : bearingDeg(edge.p2, edge.p1);
          addDirectionArrow(st.routeLayer, mid, deg, '#0f172a');
        }
      }
    });

    railJunctions.forEach(vn => {
      L.circleMarker(vn.p, { radius: 3.5, color: '#0f172a', weight: 1.5, fillColor: '#fff', fillOpacity: 1 })
        .bindTooltip(`🚆 ${vn.n}`, { direction: 'top' })
        .addTo(st.routeLayer);
    });

    if (pendingFetches.length) {
      Promise.all(pendingFetches).then(results => {
        if (st.token !== token || !results.some(Boolean)) return;
        drawLegs(key, S, valid);
      });
    }
  }

  function panMapForPopup(map, latLng, zoom, animate = true, onDone) {
    if (!map) return;
    const z = zoom ?? map.getZoom();
    const targetPt = map.project(latLng, z);
    const shiftY = map.getSize().y < 310 ? 78 : 90;
    const shiftedCenter = map.unproject(L.point(targetPt.x, targetPt.y - shiftY), z);
    if (animate) {
      if (onDone) map.once('moveend', onDone);
      map.flyTo(shiftedCenter, z, { duration: 0.45 });
    } else {
      map.setView(shiftedCenter, z);
      if (onDone) onDone();
    }
  }

  function updateMapNav(key, highlights) {
    const st = mapState[key];
    const nav = $(key + 'MapNav');
    const lbl = $(key + 'MapStep');
    if (!nav || !lbl) return;
    const S = cur();
    const valid = (highlights || []).map((h, idx) => ({ h, idx })).filter(x => validCoords(x.h));
    if (!valid.length) {
      nav.hidden = true;
      return;
    }
    nav.hidden = false;
    if (st.showAll) {
      lbl.textContent = `Showing all ${valid.length} stops`;
      return;
    }
    const pos = Math.max(0, Math.min(st.step, valid.length - 1));
    st.step = pos;
    const curStop = valid[pos].h;
    const nextStop = valid[pos + 1] ? valid[pos + 1].h : null;
    const curName = curStop.name || curStop.place || `Stop ${pos + 1}`;
    if (nextStop) {
      const sameSpot = sameHighlightPlace(curStop, nextStop);
      const m = inferLegMode(curStop, nextStop);
      const tag = sameSpot ? 'Same stop' : (m === 'train' ? '🚆 Train' : m === 'flight' ? '✈️ Flight' : '🚗 Road');
      lbl.textContent = sameSpot
        ? `${pos + 1}/${valid.length}: ${curName} (Shared with #${pos + 2})`
        : `${pos + 1}/${valid.length}: ${curName} → ${nextStop.name || nextStop.place || `Stop ${pos + 2}`} (${tag})`;
    } else {
      const rm = S ? inferReturnMode(S, valid) : null;
      lbl.textContent = rm
        ? `${pos + 1}/${valid.length}: ${curName} → Back Home: ${valid[0].h.name || 'Start'} (${rm === 'train' ? '🚆 Train' : '🚗 Road'})`
        : `${pos + 1}/${valid.length}: ${curName} (Final stop)`;
    }
  }

  function focusMapStep(key, validIdx, openPopup = true) {
    const S = cur();
    if (!S) return;
    const st = mapState[key];
    const valid = (S.highlights || []).map((h, idx) => ({ h, idx })).filter(x => validCoords(x.h));
    if (!valid.length) return;
    st.showAll = false;
    st.step = Math.max(0, Math.min(validIdx, valid.length - 1));
    const target = valid[st.step];
    const marker = st.markers[target.idx];
    if (st.map && marker) {
      st.map.closePopup();
      panMapForPopup(st.map, marker.getLatLng(), 12, true, () => {
        if (openPopup && st.map && marker) marker.openPopup();
      });
    }
    updateMapNav(key, S.highlights);
    renderHighlightStrip(key === 'ov' ? 'ovHighlightStrip' : 'infoHighlightStrip', S.highlights, key);
  }

  function sameHighlightPlace(a, b) {
    if (!a || !b) return false;
    const lat1 = Number(a.lat);
    const lng1 = Number(a.lng);
    const lat2 = Number(b.lat);
    const lng2 = Number(b.lng);
    if (!Number.isFinite(lat1) || !Number.isFinite(lng1) || !Number.isFinite(lat2) || !Number.isFinite(lng2)) return false;
    // Only merge identical coordinates (< ~1m tolerance); never auto-merge nearby different places
    const exactCoords = Math.abs(lat1 - lat2) < 1e-5 && Math.abs(lng1 - lng2) < 1e-5;
    if (!exactCoords) return false;
    if (a.sameGroup && b.sameGroup && a.sameGroup === b.sameGroup) return true;
    // Preserve merges for existing saved stops created via "Same place as..."
    const n1 = String(a.name || '').trim().toLowerCase();
    const n2 = String(b.name || '').trim().toLowerCase();
    return Boolean(n1 && n1 === n2);
  }

  function groupMapLocations(valid) {
    const groups = [];
    valid.forEach((item, stopPos) => {
      const lat = Number(item.h.lat);
      const lng = Number(item.h.lng);
      const existing = groups.find(g => g.visits.some(v => sameHighlightPlace(v.h, item.h)));
      if (existing) {
        existing.visits.push({ ...item, stopPos });
      } else {
        groups.push({ lat, lng, visits: [{ ...item, stopPos }] });
      }
    });
    return groups;
  }

  function syncMap(key, elId, highlights) {
    const st = ensureMap(key, elId);
    if (!st) return;
    st.markerLayer.clearLayers();
    st.markers = [];

    const S = cur();
    const valid = (highlights || []).map((h, idx) => ({ h, idx })).filter(x => validCoords(x.h));
    if (S) drawLegs(key, S, valid);

    const groups = groupMapLocations(valid);
    const bounds = [];

    groups.forEach(group => {
      const { lat, lng, visits } = group;
      bounds.push([lat, lng]);
      const primary = visits.find(v => v.h.photo) || visits[0];
      const h0 = primary.h;
      const fb = initials(h0.name || h0.place || 'Stop');
      const numLabel = visits.map(v => v.stopPos + 1).join(', ');

      const pinHtml = `<div class="map-pin">
        <div class="map-pin-frame">
          ${h0.photo ? `<img src="${esc(h0.photo)}" alt="${esc(h0.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">` : ''}
          <span class="map-pin-fb" style="${h0.photo ? 'display:none' : 'display:flex'}">${esc(fb)}</span>
        </div>
        <span class="map-pin-num">${esc(numLabel)}</span>
        <span class="map-pin-lbl">${esc(h0.name || h0.place || 'Stop')}</span>
      </div>`;
      const icon = L.divIcon({ className: '', html: pinHtml, iconSize: [0, 0], iconAnchor: [0, 0] });
      const marker = L.marker([lat, lng], { icon }).addTo(st.markerLayer);

      const visitRows = visits
        .map(v => {
          const nextStop = valid[v.stopPos + 1] ? valid[v.stopPos + 1].h : null;
          const retMode = !nextStop && S ? inferReturnMode(S, valid) : null;
          if (nextStop) {
            const sameNext = sameHighlightPlace(v.h, nextStop);
            if (sameNext) {
              return `<small style="color:#64748b;font-weight:700">Stop #${v.stopPos + 1} (same station)</small>`;
            }
            const m = inferLegMode(v.h, nextStop);
            const tag = m === 'train' ? '🚆 Train' : m === 'flight' ? '✈️ Flight' : '🚗 Road';
            return `<small style="color:#2563eb;font-weight:700">#${v.stopPos + 1}: ${tag} &rarr; ${esc(nextStop.name || nextStop.place)}</small>`;
          }
          if (retMode) {
            const tag = retMode === 'train' ? '🚆 Return Train' : '🚗 Return Road';
            return `<small style="color:#0f172a;font-weight:700">#${v.stopPos + 1}: ${tag} &rarr; ${esc(valid[0].h.name || 'Home')}</small>`;
          }
          return `<small style="color:#64748b;font-weight:700">#${v.stopPos + 1}: Final stop</small>`;
        })
        .join('');

      const noteText = visits.map(v => v.h.note).filter(Boolean).join(' · ');
      const popHtml = `<div class="map-popup">
        ${h0.photo ? `<img src="${esc(h0.photo)}" alt="${esc(h0.name)}" onerror="this.style.display='none'">` : ''}
        <strong>${esc(numLabel)}. ${esc(h0.name || 'Highlight')}</strong>
        ${h0.place ? `<small>${esc(h0.place)}</small>` : ''}
        ${noteText ? `<p>${esc(noteText)}</p>` : ''}
        <div class="map-pop-visits">${visitRows}</div>
      </div>`;

      marker.bindPopup(popHtml, {
        offset: [0, -38],
        maxWidth: 220,
        autoPanPaddingTopLeft: [16, 16],
        autoPanPaddingBottomRight: [16, 16],
      });
      marker.on('click', () => {
        st.showAll = false;
        const curVisitIdx = visits.findIndex(v => v.stopPos === st.step);
        const picked = visits.length > 1 && curVisitIdx >= 0
          ? visits[(curVisitIdx + 1) % visits.length]
          : visits[0];
        st.step = picked.stopPos;
        updateMapNav(key, highlights);
        renderHighlightStrip(key === 'ov' ? 'ovHighlightStrip' : 'infoHighlightStrip', highlights, key);
      });
      visits.forEach(v => {
        st.markers[v.idx] = marker;
      });
    });

    if (st.step >= valid.length) st.step = 0;
    updateMapNav(key, highlights);

    setTimeout(() => {
      if (!st.map) return;
      st.map.invalidateSize();
      if (!bounds.length) {
        st.map.setView([18.5, 78.9], 5);
      } else if (st.showAll && bounds.length > 1) {
        st.map.fitBounds(bounds, { padding: [46, 46], maxZoom: 13 });
      } else {
        const targetPos = bounds[Math.max(0, Math.min(st.step, bounds.length - 1))];
        st.map.setView(targetPos, 12);
      }
    }, 60);
  }

  function renderHighlightStrip(elId, highlights, mapKey) {
    const el = $(elId);
    const list = (highlights || []).map((h, idx) => ({ h, idx })).filter(x => x.h.name || x.h.place || validCoords(x.h));
    if (!list.length) {
      el.innerHTML = '<p class="hint" style="margin:4px 0 0">No trip highlights added yet.</p>';
      return;
    }
    const valid = list.filter(x => validCoords(x.h));
    const st = mapState[mapKey || 'ov'];
    const activeValid = !st.showAll && valid[st.step] ? valid[st.step].idx : -1;
    el.innerHTML = list
      .map(({ h, idx }) => {
        const fb = initials(h.name || h.place || 'Stop');
        const vPos = valid.findIndex(v => v.idx === idx);
        const stepNum = vPos >= 0 ? `${vPos + 1}. ` : '';
        return `<button type="button" class="hl-chip${idx === activeValid ? ' active' : ''}" data-hfocus="${idx}">
          ${h.photo
            ? `<img class="hl-chip-img" src="${esc(h.photo)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex'"><span class="hl-chip-fb" style="display:none">${esc(fb)}</span>`
            : `<span class="hl-chip-fb">${esc(fb)}</span>`}
          <span><strong>${esc(stepNum + (h.name || 'Highlight'))}</strong><small>${esc(h.place || (validCoords(h) ? `${h.lat}, ${h.lng}` : 'No coordinates'))}</small></span>
        </button>`;
      })
      .join('');
  }

  function renderHighlightEditor(S, canEdit) {
    const box = $('highlightEditorList');
    if (!canEdit) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    if (!S.highlights.length) {
      box.innerHTML = '<p class="hint" style="margin:0">No map highlights yet. Click "+ Add map highlight" to add places with photos.</p>';
      return;
    }
    box.innerHTML = S.highlights
      .map((h, idx) => {
        const fb = initials(h.name || h.place || 'Stop');
        const sameNums = S.highlights
          .map((other, oi) => (oi !== idx && sameHighlightPlace(h, other) ? `#${oi + 1}` : ''))
          .filter(Boolean);
        const isFirst = idx === 0;
        const isLast = idx === S.highlights.length - 1;
        return `<div class="hl-edit-card">
          <div class="hl-edit-head">
            <span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="badge blue">Stop #${idx + 1}</span>${sameNums.length ? `<span class="badge">Same place as ${sameNums.join(', ')}</span>` : ''}</span>
            <div class="hl-order-acts">
              <button type="button" class="sm-btn" data-hmove="${idx}:-1" title="Move up"${isFirst ? ' disabled' : ''}>&uarr;</button>
              <button type="button" class="sm-btn" data-hmove="${idx}:1" title="Move down"${isLast ? ' disabled' : ''}>&darr;</button>
              <button type="button" class="x" data-dh="${idx}" aria-label="Remove highlight">×</button>
            </div>
          </div>
          <div class="hl-edit-grid">
            <div class="hl-thumb">${h.photo ? `<img src="${esc(h.photo)}" alt="">` : esc(fb)}</div>
            <label class="f">Location name<input data-h="${idx}" data-k="name" value="${esc(h.name)}" placeholder="e.g. Tirumala Temple"></label>
            <label class="f">City / Place<input data-h="${idx}" data-k="place" value="${esc(h.place)}" placeholder="e.g. Tirupati, AP"></label>
            <label class="f">Latitude<input data-h="${idx}" data-k="lat" class="num" type="number" step="any" value="${esc(h.lat)}" placeholder="13.6833"></label>
            <label class="f">Longitude<input data-h="${idx}" data-k="lng" class="num" type="number" step="any" value="${esc(h.lng)}" placeholder="79.3472"></label>
            <label class="f">Next leg travel<select data-h="${idx}" data-k="travelMode"><option value="auto"${(h.travelMode || 'auto') === 'auto' ? ' selected' : ''}>Auto (Road / Train)</option><option value="road"${h.travelMode === 'road' ? ' selected' : ''}>By Road</option><option value="train"${h.travelMode === 'train' ? ' selected' : ''}>By Train</option><option value="flight"${h.travelMode === 'flight' ? ' selected' : ''}>By Flight / Direct</option></select></label>
            <label class="f" style="grid-column:1 / -1">Photo URL or upload below<input data-h="${idx}" data-k="photo" value="${esc(h.photo)}" placeholder="Paste image URL or upload photo"></label>
            <label class="f" style="grid-column:1 / -1">Short highlight note<input data-h="${idx}" data-k="note" value="${esc(h.note)}" placeholder="e.g. Special Entry Darshan / UNESCO Chariot"></label>
            <div class="hl-actions">
              <button type="button" class="sm-btn" data-hfind="${idx}">Find on map</button>
              <button type="button" class="sm-btn" data-hpick="${idx}">Pick on map</button>
              <button type="button" class="sm-btn" data-hup="${idx}">Upload photo</button>
              ${S.highlights.length > 1 ? `<select class="sm-sel" data-hcopy="${idx}" aria-label="Copy location from stop"><option value="">Same place as…</option>${S.highlights.map((other, oi) => oi === idx ? '' : `<option value="${oi}">#${oi + 1} ${esc(other.name || other.place || 'Stop')}</option>`).join('')}</select>` : ''}
              <input type="file" accept="image/*" data-hfile="${idx}" hidden>
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderHighlights(S, canEdit) {
    const hasValid = S.highlights.some(validCoords);
    $('ovMapPanel').hidden = !canEdit && !hasValid;
    renderHighlightStrip('ovHighlightStrip', S.highlights, 'ov');
    renderHighlightStrip('infoHighlightStrip', S.highlights, 'info');
    renderHighlightEditor(S, canEdit);
    if (activeTab === 'overview' && (hasValid || canEdit)) syncMap('ov', 'ovMap', S.highlights);
    if (activeTab === 'info') syncMap('info', 'infoMap', S.highlights);
  }

  function compressImageFile(file, maxSize = 240) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file'));
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function geocodeHighlight(idx) {
    const S = cur();
    const h = S && S.highlights[idx];
    if (!h) return;
    const q = [h.name, h.place].filter(Boolean).join(', ');
    if (!q) {
      alert('Enter a Location name or City first.');
      return;
    }
    showToast('Searching location…');
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const list = await r.json();
      if (!Array.isArray(list) || !list.length) {
        alert('Location not found. Try adding the city/state or use "Pick on map".');
        return;
      }
      h.lat = +Number(list[0].lat).toFixed(5);
      h.lng = +Number(list[0].lon).toFixed(5);
      h.sameGroup = '';
      rows(true);
      showToast('Location pinned on map');
    } catch (e) {
      alert('Could not search location right now. Use "Pick on map" instead.');
    }
  }

  function renderTicketCardView(tk) {
    const icon = MODE_ICONS[tk.mode] || '🎫';
    const fromCode = tk.from || tk.title || 'Start';
    const toCode = tk.to || 'Dest';
    const statusCls = tk.status === 'booked' ? 'booked' : 'pending';
    const statusTxt = tk.status === 'booked' ? '✓ Booked' : '⏳ Pending';
    return `<div class="ticket-card">
      <div class="ticket-route">
        <span class="ticket-code">${esc(fromCode)}</span>
        <span class="ticket-line"><span class="ticket-dot"></span><span class="ticket-mode-ico" aria-hidden="true">${icon}</span><span class="ticket-dot"></span></span>
        <span class="ticket-code">${esc(toCode)}</span>
      </div>
      <div class="ticket-sub">
        <strong>${esc(tk.title || tk.mode)}</strong>
        <span>${esc(tk.when || 'Time TBD')}</span>
      </div>
      <div class="ticket-foot">
        <div class="ticket-tags">
          <span class="badge">${esc(tk.mode)}${tk.ref ? ' · ' + esc(tk.ref) : ''}</span>
          ${num(tk.cost) > 0 ? `<span class="price-chip">${esc(inr(num(tk.cost)))}</span>` : ''}
        </div>
        <span class="status-chip ${statusCls}">${statusTxt}</span>
      </div>
    </div>`;
  }

  function renderTickets(S, canEdit) {
    const list = S.tickets;
    const filtered = list
      .map((tk, idx) => ({ tk, idx }))
      .filter(x => ticketFilter === 'all' || x.tk.status === ticketFilter);

    $('ovTicketList').innerHTML = list.length
      ? list.slice(0, 4).map(renderTicketCardView).join('')
      : '<p class="hint" style="margin:0">No tickets added yet.</p>';

    if (!canEdit) {
      $('ticketList').innerHTML = filtered.length
        ? filtered.map(x => renderTicketCardView(x.tk)).join('')
        : `<p class="hint" style="margin:0">No ${ticketFilter === 'all' ? '' : ticketFilter + ' '}tickets found.</p>`;
      return;
    }

    $('ticketList').innerHTML = filtered.length
      ? filtered
          .map(
            ({ tk, idx }) => `<div class="ticket-card">
          <div class="ticket-edit-grid">
            <label class="f">Title<input data-t="${idx}" data-k="title" value="${esc(tk.title)}" placeholder="e.g. Hubballi → Khurda Road"></label>
            <label class="f">Type<select data-t="${idx}" data-k="mode">${Object.keys(MODE_ICONS).map(m => `<option value="${m}"${tk.mode === m ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
            <label class="f">From<input data-t="${idx}" data-k="from" value="${esc(tk.from)}" placeholder="UBL"></label>
            <label class="f">To<input data-t="${idx}" data-k="to" value="${esc(tk.to)}" placeholder="KUR"></label>
            <label class="f">Date / Time<input data-t="${idx}" data-k="when" value="${esc(tk.when)}" placeholder="10 Jan · 08:30 AM"></label>
            <label class="f">Train / PNR / Ref<input data-t="${idx}" data-k="ref" value="${esc(tk.ref)}" placeholder="18048 Exp"></label>
            <label class="f">Cost (₹)<input data-t="${idx}" data-k="cost" class="num" type="number" inputmode="decimal" step="0.01" value="${num(tk.cost)}"></label>
            <label class="f">Status<select data-t="${idx}" data-k="status"><option value="booked"${tk.status === 'booked' ? ' selected' : ''}>Booked</option><option value="pending"${tk.status !== 'booked' ? ' selected' : ''}>Pending</option></select></label>
            <button type="button" class="x t-del" data-dt="${idx}" aria-label="Remove ticket">×</button>
          </div>
        </div>`
          )
          .join('')
      : '<p class="hint" style="margin:0">No tickets yet. Click "+ Add ticket / booking" below.</p>';
  }

  function rows(markDirty = true) {
    const canEdit = isAdminRoute && isAdmin;
    const S = cur();
    updateAuthUi();

    if (!S) {
      setEmptyViewerState(true);
      $('tripTitle').textContent = 'SV Trips';
      $('tripHeroDates').textContent = '';
      $('heroSub').textContent = '';
      document.title = 'SV Trips';
      return;
    }
    setEmptyViewerState(false);
    renderTripSelector();

    $('mCount').textContent = `${S.members.length}`;
    $('eCount').textContent = `${S.exp.length}`;
    $('tabMCount').textContent = `${S.members.length}`;
    $('tabECount').textContent = `${S.exp.length}`;
    $('tabTCount').textContent = `${S.tickets.length}`;

    $('mb').innerHTML = S.members
      .map((m, i) => {
        if (!canEdit) {
          return `<tr>
   <td class="idx">${i + 1}</td>
   <td class="full m-name" data-label="Name"><span class="m-name-wrap"><span class="m-avatar" aria-hidden="true">${esc(initials(m.name))}</span>${ro(m.name)}</span></td>
   <td class="n" data-label="Age">${ro(m.age)}</td>
   <td data-label="Date of birth">${ro(m.dob)}</td>
   <td class="full" data-label="Identity No.">${ro(m.id)}</td>
   <td class="n" data-label="Contribution">${ro(inr(num(m.paid)))}</td>
   <td class="n m-pend" id="p${i}" data-label="Pending"></td></tr>`;
        }
        return `<tr>
   <td class="idx">${i + 1}</td>
   <td class="full" data-label="Name"><input data-m="${i}" data-k="name" value="${esc(m.name)}" placeholder="Member name" aria-label="Name"></td>
   <td data-label="Age"><input data-m="${i}" data-k="age" class="num" inputmode="numeric" value="${esc(m.age)}" placeholder="Age" aria-label="Age"></td>
   <td data-label="Date of birth"><input data-m="${i}" data-k="dob" value="${esc(m.dob)}" placeholder="DD-MM-YYYY" aria-label="Date of birth"></td>
   <td class="full" data-label="Identity No. (Aadhar / ID)"><input data-m="${i}" data-k="id" value="${esc(m.id)}" placeholder="Aadhar / ID no." aria-label="Identity number"></td>
   <td data-label="Contribution (₹)"><input data-m="${i}" data-k="paid" class="num" type="number" inputmode="decimal" min="0" value="${m.paid}" aria-label="Contribution"></td>
   <td class="n" id="p${i}" data-label="Pending (₹)"></td>
   <td class="act"><button class="x" data-dm="${i}" aria-label="Remove member">×</button></td></tr>`;
      })
      .join('');

    $('eb').innerHTML = S.exp
      .map((e, i) => {
        if (!canEdit) {
          return `<tr>
   <td class="full e-name" data-label="Expense">${ro(e.name)}</td>
   <td class="n" data-label="Per head">${ro(inr(num(e.head)))}</td>
   <td class="n" data-label="Group + GST">${ro(inr(num(e.group)))}</td>
   <td class="full" data-label="Notes">${ro(e.notes)}</td></tr>`;
        }
        return `<tr>
   <td class="full" data-label="Expense"><input data-e="${i}" data-k="name" value="${esc(e.name)}" placeholder="Expense item" aria-label="Expense"></td>
   <td data-label="Per head (₹)"><input data-e="${i}" data-k="head" class="num" type="number" inputmode="decimal" step="0.01" value="${e.head}" aria-label="Per head"></td>
   <td data-label="Group + GST (₹)"><input data-e="${i}" data-k="group" class="num" type="number" inputmode="decimal" step="0.01" value="${e.group}" aria-label="Group plus GST"></td>
   <td class="full" data-label="Notes"><input data-e="${i}" data-k="notes" value="${esc(e.notes)}" placeholder="Optional notes" aria-label="Notes"></td>
   <td class="act"><button class="x" data-de="${i}" aria-label="Remove expense">×</button></td></tr>`;
      })
      .join('');

    renderTickets(S, canEdit);
    renderHighlights(S, canEdit);
    calc(markDirty);
  }

  function calc(markDirty = true) {
    const S = cur();
    if (!S) return;
    const canEdit = isAdminRoute && isAdmin;
    const T = canEdit ? (S.target = num($('target').value)) : num(S.target);
    let tc = 0;
    let tp = 0;
    S.members.forEach((m, i) => {
      const paid = num(m.paid);
      const p = Math.max(T - paid, 0);
      tc += paid;
      tp += p;
      const c = $('p' + i);
      if (c) {
        c.textContent = p > 0 ? (canEdit ? inr(p) : 'Due ' + inrShort(p)) : 'Paid';
        c.className = 'n ' + (canEdit ? '' : 'm-pend ') + (p > 0 ? 'pend' : 'clear');
      }
    });
    const eh = S.exp.reduce((a, e) => a + num(e.head), 0);
    const eg = S.exp.reduce((a, e) => a + num(e.group), 0);
    const bal = tc - eg;
    const n = S.members.length;

    $('mtc').textContent = inr(tc);
    $('mtp').textContent = inr(tp);
    $('eth').textContent = inr(eh);
    $('etg').textContent = inr(eg);
    $('tc').textContent = inr(tc);
    $('te').textContent = inr(eg);
    $('bal').textContent = inr(bal);
    $('refund').textContent = n ? inr(bal / n) : '—';
    $('balbox').className = 'kpi-card' + (bal < 0 ? ' neg' : '');
    $('ovBalBadge').textContent = bal < 0 ? 'Shortfall' : 'Balance';
    $('ovBalBadge').className = 'kpi-pill ' + (bal < 0 ? 'bad' : 'ok');

    // KPI progress & overview cards
    const totalTarget = T * n;
    const collectPct = totalTarget > 0 ? Math.min(Math.round((tc / totalTarget) * 100), 100) : (tc > 0 ? 100 : 0);
    $('ovCollectPct').textContent = `${collectPct}%`;
    $('ovCollectBar').style.width = `${collectPct}%`;
    $('ovTargetNote').textContent = `Target: ${inrShort(totalTarget)} (${n} × ${inrShort(T)})`;

    const spentPct = tc > 0 ? Math.min(Math.round((eg / tc) * 100), 100) : 0;
    $('ovSpentPct').textContent = `${spentPct}% used`;
    $('ovSpentBar').style.width = `${spentPct}%`;
    $('ovExpCountNote').textContent = `${S.exp.length} ${S.exp.length === 1 ? 'expense' : 'expenses'} logged`;

    const booked = S.tickets.filter(t => t.status === 'booked').length;
    const totalTk = S.tickets.length;
    const tkPct = totalTk > 0 ? Math.round((booked / totalTk) * 100) : 0;
    $('ovTickets').textContent = `${booked} / ${totalTk} Booked`;
    $('ovTicketPct').textContent = `${tkPct}%`;
    $('ovTicketBar').style.width = `${tkPct}%`;
    $('ovTicketNote').textContent = totalTk
      ? (totalTk - booked > 0 ? `${totalTk - booked} pending booking` : 'All tickets confirmed')
      : 'No tickets listed';

    // Group Contribution card
    $('rcTarget').textContent = inrShort(T);
    $('rcPending').textContent = tp > 0 ? inrShort(tp) : 'All paid';

    $('ovMemberReceipt').innerHTML = S.members
      .map(m => {
        const paid = num(m.paid);
        const due = Math.max(T - paid, 0);
        const pct = T > 0 ? Math.min(Math.round((paid / T) * 100), 100) : 100;
        return `<div class="rc-row">
          <div class="rc-top">
            <div class="rc-person">
              <span class="m-avatar" aria-hidden="true">${esc(initials(m.name))}</span>
              <strong>${esc(m.name || 'Unnamed')}</strong>
            </div>
            <div class="rc-amt">
              <span>${esc(inrShort(paid))}</span>
              <span class="badge ${due > 0 ? 'bad' : 'ok'}">${due > 0 ? 'Due ' + esc(inrShort(due)) : 'Paid'}</span>
            </div>
          </div>
          <div class="prog"><div class="prog-fill ${due > 0 ? 'amber' : 'green'}" style="width:${pct}%"></div></div>
        </div>`;
      })
      .join('');

    $('ovExpList').innerHTML = S.exp.length
      ? S.exp
          .map(
            e => `<div class="exp-mini-row">
            <div><strong>${esc(e.name || 'Expense')}</strong><small>${esc(e.notes || 'Per head ' + inrShort(num(e.head)))}</small></div>
            <div class="exp-mini-amt">${esc(inr(num(e.group)))}</div>
          </div>`
          )
          .join('')
      : '<p class="hint" style="margin:0">No expenses added yet.</p>';

    // Trip Hero Banner & Page Title (header stays "SV Trips")
    $('tripTitle').textContent = S.trip || 'Untitled Trip';
    $('tripHeroDates').textContent = fmtDateRange(S.date, S.endDate);
    $('heroSub').textContent = S.route || '';
    $('heroSub').hidden = !S.route;
    document.title = S.trip ? `${S.trip} — SV Trips` : 'SV Trips';

    renderInfoBlocks(S);
    renderTripSelector();
    save(markDirty);
  }

  function openAuthModal() {
    const err = $('authErr');
    err.hidden = true;
    err.textContent = '';
    $('authPin').value = '';
    if (!authConfigured) {
      err.textContent = 'Admin PIN (EDIT_PIN) is not configured on the server. Set EDIT_PIN in Vercel Environment Variables and redeploy.';
      err.hidden = false;
    }
    const dlg = $('authModal');
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
      $('authPin').focus();
    } else {
      const p = prompt(`Admin Login (${OWNER}) — Enter Admin PIN:`);
      if (p) verifyAdminPin(p);
    }
  }

  $('authBtn').onclick = () => {
    if (!isAdminRoute) return;
    if (isAdmin) {
      if (dirty && !confirm('You have unsaved changes. Lock admin mode anyway?')) return;
      PIN = '';
      localStorage.removeItem('trip-pin');
      isAdmin = false;
      dirty = false;
      updateAuthUi();
      rows(false);
      setSt('Admin locked', '');
      return;
    }
    openAuthModal();
  };

  $('authCancel').onclick = () => $('authModal').close();

  $('authForm').onsubmit = async e => {
    e.preventDefault();
    await verifyAdminPin($('authPin').value);
  };

  async function verifyAdminPin(pinInput) {
    const err = $('authErr');
    const btn = $('authSubmit');
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Verifying…';
    try {
      const r = await fetch('/api/trip', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        err.textContent = j.error || 'Wrong Admin PIN';
        err.hidden = false;
        return;
      }
      PIN = pinInput;
      localStorage.setItem('trip-pin', PIN);
      isAdmin = true;
      if ($('authModal').open) $('authModal').close();
      await loadFromDb(true);
      if (needsSeed && isAdmin) {
        dirty = true;
        await push(false);
      }
    } catch (e) {
      err.textContent = 'Could not reach server to verify PIN.';
      err.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Unlock editing';
    }
  }

  $('tripsel').onchange = e => {
    currentTripId = e.target.value;
    mapState.ov.step = 0;
    mapState.ov.showAll = false;
    mapState.info.step = 0;
    mapState.info.showAll = false;
    syncUrl(currentTripId);
    syncSettingsInputs();
    rows(false);
  };

  $('newtrip').onclick = () => {
    if (!(isAdminRoute && isAdmin)) return;
    const S = cur();
    const dlg = $('newModal');
    $('ntName').value = '';
    $('ntDate').value = todayISO();
    $('ntEndDate').value = '';
    $('ntTarget').value = S ? S.target || 0 : 0;
    $('ntRoute').value = '';
    $('ntNotes').value = '';
    $('ntCopy').checked = Boolean(S);
    if (typeof dlg.showModal === 'function') {
      dlg.showModal();
      $('ntName').focus();
    } else {
      const name = prompt('Enter new trip name:');
      if (!name || !name.trim()) return;
      createNewTrip(name.trim(), todayISO(), '', S ? S.target || 0 : 0, '', '', Boolean(S));
    }
  };

  $('ntCancel').onclick = () => $('newModal').close();

  $('newForm').onsubmit = e => {
    e.preventDefault();
    if (!(isAdminRoute && isAdmin)) return;
    const name = $('ntName').value.trim();
    if (!name) return;
    createNewTrip(
      name,
      $('ntDate').value,
      $('ntEndDate').value,
      num($('ntTarget').value),
      $('ntRoute').value.trim(),
      $('ntNotes').value.trim(),
      $('ntCopy').checked
    );
    $('newModal').close();
  };

  function createNewTrip(name, date, endDate, target, route, notes, copyMembers) {
    const prev = cur();
    const members = copyMembers && prev
      ? prev.members.map(m => ({ name: m.name, age: m.age, dob: m.dob, id: m.id || '', paid: 0 }))
      : [{ name: '', age: '', dob: '', id: '', paid: 0 }];
    const next = {
      id: makeId(),
      trip: name,
      date: date || todayISO(),
      endDate: endDate || '',
      route: route || '',
      notes: notes || '',
      target,
      members,
      exp: [],
      tickets: [],
      highlights: [],
    };
    STORE.trips.unshift(next);
    STORE.activeId = next.id;
    currentTripId = next.id;
    syncUrl(currentTripId);
    syncSettingsInputs();
    rows(true);
  }

  $('deltrip').onclick = () => {
    if (!(isAdminRoute && isAdmin) || STORE.trips.length <= 1) return;
    const S = cur();
    if (!S || !confirm(`Delete "${S.trip || 'Untitled Trip'}"? This will permanently remove it from the database.`)) return;
    STORE.trips = STORE.trips.filter(t => t.id !== S.id);
    STORE.activeId = STORE.trips[0].id;
    currentTripId = STORE.trips[0].id;
    syncUrl(currentTripId);
    syncSettingsInputs();
    rows(true);
  };

  $('trip').oninput = e => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().trip = e.target.value;
    calc(true);
  };
  $('tdate').oninput = e => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().date = e.target.value;
    calc(true);
  };
  $('tenddate').oninput = e => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().endDate = e.target.value;
    calc(true);
  };
  $('target').oninput = () => {
    if (!(isAdminRoute && isAdmin)) return;
    calc(true);
  };
  $('troute').oninput = e => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().route = e.target.value;
    calc(true);
  };
  $('tnotes').oninput = e => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().notes = e.target.value;
    calc(true);
  };
  $('tripReturnMode').onchange = e => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().returnMode = e.target.value;
    renderHighlights(cur(), true);
    save(true);
  };
  $('mapboxTokenInput').oninput = e => {
    if (!(isAdminRoute && isAdmin)) return;
    STORE.mapboxToken = e.target.value.trim();
    refreshAllMapTiles();
    save(true);
  };

  function handleFieldChange(t) {
    if (!(isAdminRoute && isAdmin)) return;
    const k = t.dataset.k;
    if (!k) return;
    const S = cur();
    if (!S) return;
    if (t.dataset.m != null) {
      const idx = t.dataset.m;
      S.members[idx][k] = t.value;
      if (k === 'dob') {
        const age = calcAgeFromDob(t.value);
        if (age !== null) {
          S.members[idx].age = age;
          const ageInput = document.querySelector(`input[data-m="${idx}"][data-k="age"]`);
          if (ageInput) ageInput.value = age;
        }
      }
      calc(true);
      return;
    }
    if (t.dataset.e != null) {
      S.exp[t.dataset.e][k] = t.value;
      calc(true);
      return;
    }
    if (t.dataset.t != null) {
      S.tickets[t.dataset.t][k] = t.value;
      if (k === 'status') {
        renderTickets(S, true);
      }
      calc(true);
      return;
    }
    if (t.dataset.h != null) {
      const idx = t.dataset.h;
      S.highlights[idx][k] = t.value;
      if (k === 'lat' || k === 'lng') {
        S.highlights[idx].sameGroup = '';
      }
      if (k === 'photo' || k === 'name' || k === 'place') {
        const card = t.closest('.hl-edit-card');
        const thumb = card && card.querySelector('.hl-thumb');
        if (thumb) {
          const h = S.highlights[idx];
          const fb = initials(h.name || h.place || 'Stop');
          thumb.innerHTML = h.photo ? `<img src="${esc(h.photo)}" alt="">` : esc(fb);
        }
      }
      renderHighlightStrip('ovHighlightStrip', S.highlights, 'ov');
      renderHighlightStrip('infoHighlightStrip', S.highlights, 'info');
      if (activeTab === 'info') syncMap('info', 'infoMap', S.highlights);
      save(true);
    }
  }

  document.addEventListener('input', e => handleFieldChange(e.target));
  document.addEventListener('change', async e => {
    if (e.target.matches('select[data-t], select[data-h]')) {
      handleFieldChange(e.target);
      return;
    }
    if (e.target.matches('select[data-hcopy]')) {
      const idx = Number(e.target.dataset.hcopy);
      const srcIdx = Number(e.target.value);
      const S = cur();
      if (S && S.highlights[idx] && S.highlights[srcIdx]) {
        const src = S.highlights[srcIdx];
        if (!src.sameGroup) src.sameGroup = 'sg-' + Date.now().toString(36) + '-' + srcIdx;
        S.highlights[idx].name = src.name;
        S.highlights[idx].place = src.place;
        S.highlights[idx].lat = src.lat;
        S.highlights[idx].lng = src.lng;
        S.highlights[idx].photo = src.photo;
        S.highlights[idx].note = src.note;
        S.highlights[idx].sameGroup = src.sameGroup;
        rows(true);
        showToast(`Merged as same place as #${srcIdx + 1}`);
      }
      e.target.value = '';
      return;
    }
    if (e.target.matches('input[data-hfile]') && e.target.files && e.target.files[0]) {
      const idx = e.target.dataset.hfile;
      const S = cur();
      if (!S || !S.highlights[idx]) return;
      try {
        S.highlights[idx].photo = await compressImageFile(e.target.files[0], 240);
        rows(true);
        showToast('Photo added');
      } catch (err) {
        alert(err.message);
      }
      e.target.value = '';
    }
  });

  document.addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      switchTab(tabBtn.dataset.tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const jumpBtn = e.target.closest('[data-jump]');
    if (jumpBtn) {
      switchTab(jumpBtn.dataset.jump);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const filterBtn = e.target.closest('[data-tfilter]');
    if (filterBtn) {
      ticketFilter = filterBtn.dataset.tfilter;
      document.querySelectorAll('[data-tfilter]').forEach(b => b.classList.toggle('active', b === filterBtn));
      renderTickets(cur(), isAdminRoute && isAdmin);
      return;
    }

    const fsBtn = e.target.closest('[data-mfs]');
    if (fsBtn) {
      toggleMapFullscreen(fsBtn.dataset.mfs);
      return;
    }

    const mnavBtn = e.target.closest('[data-mnav]');
    if (mnavBtn) {
      const [key, act] = mnavBtn.dataset.mnav.split(':');
      const S = cur();
      if (!S) return;
      const valid = (S.highlights || []).map((h, idx) => ({ h, idx })).filter(x => validCoords(x.h));
      if (!valid.length) return;
      const st = mapState[key];
      if (act === 'all') {
        st.showAll = true;
        if (st.map) {
          st.map.closePopup();
          st.map.fitBounds(valid.map(x => [Number(x.h.lat), Number(x.h.lng)]), { padding: [46, 46], maxZoom: 13 });
        }
        updateMapNav(key, S.highlights);
        renderHighlightStrip(key === 'ov' ? 'ovHighlightStrip' : 'infoHighlightStrip', S.highlights, key);
      } else {
        const delta = Number(act);
        const nextIdx = (st.step + delta + valid.length) % valid.length;
        focusMapStep(key, nextIdx, true);
      }
      return;
    }

    const focusChip = e.target.closest('[data-hfocus]');
    if (focusChip) {
      const idx = Number(focusChip.dataset.hfocus);
      const key = activeTab === 'overview' ? 'ov' : 'info';
      const S = cur();
      const valid = (S && S.highlights || []).map((h, i) => ({ h, i })).filter(x => validCoords(x.h));
      const vIdx = valid.findIndex(v => v.i === idx);
      if (vIdx >= 0) focusMapStep(key, vIdx, true);
      return;
    }

    if (!(isAdminRoute && isAdmin)) return;
    const d = e.target.dataset;
    const S = cur();
    if (!S) return;
    if (d.dm != null) {
      S.members.splice(d.dm, 1);
      rows(true);
    }
    if (d.de != null) {
      S.exp.splice(d.de, 1);
      rows(true);
    }
    if (d.dt != null) {
      S.tickets.splice(d.dt, 1);
      rows(true);
    }
    if (d.dh != null) {
      if (pickingHighlightIdx === Number(d.dh)) setPickMode(null);
      S.highlights.splice(d.dh, 1);
      rows(true);
    }
    if (d.hmove != null) {
      const [idxStr, deltaStr] = d.hmove.split(':');
      const idx = Number(idxStr);
      const targetIdx = idx + Number(deltaStr);
      if (idx >= 0 && targetIdx >= 0 && targetIdx < S.highlights.length) {
        const tmp = S.highlights[idx];
        S.highlights[idx] = S.highlights[targetIdx];
        S.highlights[targetIdx] = tmp;
        if (pickingHighlightIdx === idx) setPickMode(targetIdx);
        else if (pickingHighlightIdx === targetIdx) setPickMode(idx);
        rows(true);
      }
    }
    if (d.hfind != null) {
      geocodeHighlight(Number(d.hfind));
    }
    if (d.hpick != null) {
      setPickMode(Number(d.hpick));
      $('infoMap').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (d.hup != null) {
      const inp = document.querySelector(`input[data-hfile="${d.hup}"]`);
      if (inp) inp.click();
    }
  });

  $('addm').onclick = () => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().members.push({ name: '', age: '', dob: '', id: '', paid: 0 });
    rows(true);
  };
  $('adde').onclick = () => {
    if (!(isAdminRoute && isAdmin)) return;
    cur().exp.push({ name: '', head: 0, group: 0, notes: '' });
    rows(true);
  };
  $('addt').onclick = () => {
    if (!(isAdminRoute && isAdmin)) return;
    ticketFilter = 'all';
    document.querySelectorAll('[data-tfilter]').forEach(b => b.classList.toggle('active', b.dataset.tfilter === 'all'));
    cur().tickets.push({ title: '', mode: 'Train', from: '', to: '', when: '', ref: '', status: 'pending', cost: 0 });
    rows(true);
  };
  $('addh').onclick = () => {
    if (!(isAdminRoute && isAdmin)) return;
    const S = cur();
    S.highlights.push({ id: 'hl-' + Date.now().toString(36), name: '', place: '', lat: '', lng: '', photo: '', note: '', travelMode: 'auto', sameGroup: '' });
    rows(true);
  };
  $('mapPickCancel').onclick = () => setPickMode(null);
  $('rst').onclick = () => {
    if (!(isAdminRoute && isAdmin)) return;
    if (confirm('Reset only this trip to the sample data? Other saved trips will not be affected. Export Excel first to keep a backup.')) {
      const idx = STORE.trips.findIndex(t => t.id === cur().id);
      const resetTrip = cloneTrip(SAMPLE, cur().id);
      if (idx >= 0) STORE.trips[idx] = resetTrip;
      syncSettingsInputs();
      rows(true);
    }
  };
  $('sync').onclick = async () => {
    if (isAdminRoute && isAdmin && dirty && !conflict) return push(false);
    conflict = false;
    await loadFromDb(true);
    showToast('Refreshed');
  };
  $('share').onclick = async () => {
    const S = cur();
    if (!S) return;
    const u = new URL('/', location.origin);
    u.searchParams.set('trip', S.id);
    const url = u.toString();
    const title = S.trip || 'Trip Ledger';
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Trip link copied!');
    } catch (e) {
      prompt('Copy this link to share:', url);
    }
  };

  $('exp').onclick = () => {
    const S = cur();
    if (!S) return;
    const T = num(S.target);
    const mLen = S.members.length;
    const eLen = S.exp.length;
    const tc = S.members.reduce((a, m) => a + num(m.paid), 0);
    const tp = S.members.reduce((a, m) => a + Math.max(T - num(m.paid), 0), 0);
    const eh = S.exp.reduce((a, e) => a + num(e.head), 0);
    const eg = S.exp.reduce((a, e) => a + num(e.group), 0);
    const bal = tc - eg;
    const fmt = '#,##0.00';
    const cell = (v, f, useFmt = true) => {
      const c = { t: 'n', v };
      if (f) c.f = f;
      if (useFmt) c.z = fmt;
      return c;
    };

    const r = Math.max(mLen, eLen, 1);
    const a = [
      ['Trip Contribution Expenditure'],
      ['Trip / Month:', S.trip + (S.date ? ` (${fmtDateRange(S.date, S.endDate)})` : ''), '', 'Target per member (₹):', '', cell(T)],
      [],
      ['Sr No.', 'Name', 'Age', 'Date of Birth', 'Identity No.', 'Contribution (₹)', 'Pending (₹)', '', 'Expenditure', 'Per head (₹)', 'Group + GST (₹)', 'Notes'],
    ];

    for (let i = 0; i < r; i++) {
      const m = S.members[i];
      const e = S.exp[i];
      const row = 5 + i;
      const ageVal = m && m.age !== '' && !isNaN(Number(m.age)) ? Number(m.age) : (m ? m.age : '');
      a.push([
        m ? i + 1 : '',
        m ? m.name : '',
        ageVal,
        m ? m.dob : '',
        m ? String(m.id || '') : '',
        m ? cell(num(m.paid)) : '',
        m ? cell(Math.max(T - num(m.paid), 0), `MAX($F$2-F${row},0)`) : '',
        '',
        e ? e.name : '',
        e ? cell(num(e.head)) : '',
        e ? cell(num(e.group)) : '',
        e ? e.notes : '',
      ]);
    }

    const mEnd = 4 + mLen;
    const eEnd = 4 + eLen;
    const sumRow = 6 + r;
    const balRow = sumRow + 1;
    const memRow = sumRow + 2;
    a.push(
      [],
      [
        '', 'Total Contribution', '', '', '',
        mLen ? cell(tc, `SUM(F5:F${mEnd})`) : cell(0),
        mLen ? cell(tp, `SUM(G5:G${mEnd})`) : cell(0),
        '',
        'Total Expenditure',
        eLen ? cell(eh, `SUM(J5:J${eEnd})`) : cell(0),
        eLen ? cell(eg, `SUM(K5:K${eEnd})`) : cell(0),
      ],
      ['', 'Balance (Contribution – Expenditure)', '', '', '', cell(bal, `F${sumRow}-K${sumRow}`)],
      ['', 'Members', '', '', '', mLen ? cell(mLen, `COUNT(A5:A${mEnd})`, false) : cell(0, null, false)],
      ['', 'Balance refund per member', '', '', '', cell(mLen ? +(bal / mLen).toFixed(2) : 0, `IF(F${memRow}>0,ROUND(F${balRow}/F${memRow},2),0)`)]
    );

    const ws = XLSX.utils.aoa_to_sheet(a);
    ws['!cols'] = [
      { wch: 7 }, { wch: 22 }, { wch: 7 }, { wch: 14 }, { wch: 18 }, { wch: 16 }, { wch: 15 },
      { wch: 3 }, { wch: 26 }, { wch: 14 }, { wch: 16 }, { wch: 28 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Trip');

    if (S.tickets.length) {
      const ta = [
        ['Trip Details & Ticket Bookings'],
        ['Route:', S.route || ''],
        ['Notes:', S.notes || ''],
        [],
        ['Title', 'Mode', 'From', 'To', 'Date / Time', 'Ref / PNR', 'Status', 'Cost (₹)'],
        ...S.tickets.map(tk => [tk.title, tk.mode, tk.from, tk.to, tk.when, tk.ref, tk.status === 'booked' ? 'Booked' : 'Pending', num(tk.cost)]),
      ];
      const tws = XLSX.utils.aoa_to_sheet(ta);
      tws['!cols'] = [{ wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 18 }, { wch: 16 }, { wch: 12 }, { wch: 14 }];
      XLSX.utils.book_append_sheet(wb, tws, 'Tickets & Info');
    }

    XLSX.writeFile(wb, (S.trip || 'trip').replace(/[^\w\- ]+/g, '') + '.xlsx');
    showToast('Excel downloaded');
  };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('fs-open')) {
      closeMapFullscreen();
    }
  });

  window.addEventListener('online', () => {
    if (isAdminRoute && isAdmin && dirty) push(false);
    else loadFromDb(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && isAdminRoute && isAdmin && dirty) push(true);
  });

  function hideSplash() {
    const sp = $('splash');
    if (sp && !sp.classList.contains('hide')) sp.classList.add('hide');
  }

  const splashStart = Date.now();
  const dismissSplash = () => {
    const elapsed = Date.now() - splashStart;
    const wait = Math.max(0, 500 - elapsed);
    setTimeout(hideSplash, wait);
  };
  setTimeout(hideSplash, 1200);

  // PWA Service Worker & Install Prompt
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  let deferredInstallPrompt = null;
  const INSTALL_DISMISSED_KEY = 'sv-trips-install-dismissed';
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  function showInstallBanner(isApple) {
    if (isStandalone) return;
    $('installBtn').hidden = false;
    try {
      if (localStorage.getItem(INSTALL_DISMISSED_KEY) === '1') return;
    } catch (e) {}
    if (isApple) {
      $('installMsg').textContent = 'Tap Share (↑) and select "Add to Home Screen"';
      $('installAction').textContent = 'How to';
    } else {
      $('installMsg').textContent = 'Add to your home screen for quick mobile access';
      $('installAction').textContent = 'Install';
    }
    $('installBanner').hidden = false;
  }

  async function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => ({ outcome: 'dismissed' }));
      deferredInstallPrompt = null;
      if (choice.outcome === 'accepted') {
        $('installBanner').hidden = true;
        $('installBtn').hidden = true;
      }
      return;
    }
    if (isIos) {
      alert('To install SV Trips on iPhone/iPad:\n1. Tap the Share button (↑) at the bottom of Safari.\n2. Scroll down and tap "Add to Home Screen".');
    }
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    showInstallBanner(false);
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    $('installBanner').hidden = true;
    $('installBtn').hidden = true;
    showToast('SV Trips installed!');
  });

  $('installBtn').onclick = triggerInstall;
  $('installAction').onclick = triggerInstall;
  $('installClose').onclick = () => {
    $('installBanner').hidden = true;
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    } catch (e) {}
  };

  if (isIos && !isStandalone) {
    showInstallBanner(true);
  }

  switchTab('overview');
  syncSettingsInputs();
  rows(false);
  loadFromDb(true).finally(dismissSplash);
})();
