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
  });

  function normalizeStore(raw, allowEmpty = false) {
    if (raw && Array.isArray(raw.trips)) {
      if (raw.trips.length === 0 && allowEmpty) {
        return { activeId: null, trips: [] };
      }
      if (raw.trips.length > 0) {
        const trips = raw.trips.map((t, idx) => cloneTrip(t, t.id || `trip-${idx + 1}`));
        const activeId = trips.some(t => t.id === raw.activeId) ? raw.activeId : trips[0].id;
        return { activeId, trips };
      }
    }
    if (raw && Array.isArray(raw.members)) {
      const first = cloneTrip(raw, 'trip-initial');
      return { activeId: first.id, trips: [first] };
    }
    if (allowEmpty) return { activeId: null, trips: [] };
    const first = cloneTrip(SAMPLE, 'trip-initial');
    return { activeId: first.id, trips: [first] };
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

  function switchTab(tab) {
    activeTab = tab;
    ['overview', 'members', 'expenses', 'info'].forEach(t => {
      const pane = $('pane-' + t);
      if (pane) pane.hidden = t !== tab;
    });
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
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
    $('rst').hidden = !canEdit;
    $('deltrip').hidden = !canEdit || STORE.trips.length <= 1;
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
        rows(false);
        return;
      }
      V = j.v || 0;
      authConfigured = j.authConfigured !== false;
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
        rows(false);
        setSt(isAdmin ? 'Saved' : '', isAdmin ? 'ok' : '');
      } else {
        ready = true;
        needsSeed = true;
        syncSettingsInputs();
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

    // Receipt card
    $('rcTrip').textContent = S.trip || 'Trip Ledger';
    $('rcTarget').textContent = inrShort(T);
    $('rcCollected').textContent = inrShort(tc);
    $('rcSpent').textContent = inrShort(eg);
    $('rcRefund').textContent = n ? inrShort(bal / n) : '—';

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
    }
  }

  document.addEventListener('input', e => handleFieldChange(e.target));
  document.addEventListener('change', e => {
    if (e.target.matches('select[data-t]')) handleFieldChange(e.target);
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
