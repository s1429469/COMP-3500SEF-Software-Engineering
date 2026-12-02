/* Staff pages reuse the original check-in fields, cards, tabs and action buttons. */
(function (M) {
  'use strict';
  const { main, value: v, text, api, el, bind, button, modal, controls } = M;
  const page = M.pages;
  page[2] = async () => {
    text(main.querySelector('.dash-welcome'), 'Welcome, ' + v(M.me, 'name'));
    const wrap = main.querySelector('.dash-wrap');
    if (wrap) {
      const logout = wrap.querySelector('.logout-link');
      const settings = el('a', 'Settings', null, 'dash-btn');
      settings.href = 's10-settings.html';
      wrap.insertBefore(settings, logout);
    }
  };

  async function intake() {
    text(main.querySelector('.scan-panel'), 'Scanning is not enabled. Enter the tracking number below.');
    const fields = main.querySelectorAll('.s-input');
    M.input(fields[0], 'trackingNumber', 'Tracking number', 50);
    M.input(fields[1], 'shelfLocation', 'Shelf location, e.g. A-1-01', 50);
    const buttons = main.querySelectorAll(':scope > .btn-green');
    let current;
    const shelves = await api('/shelves');
    const list = el('datalist', null, document.body); list.id = 'mu-shelf-locations'; fields[1].setAttribute('list', list.id);
    shelves.filter(s => v(s, 'available') && !v(s, 'retired')).forEach(s => {
      const option = el('option', null, list); option.value = v(s, 'location');
    });
    bind(buttons[0], async () => {
      if (!fields[0].value.trim()) throw new Error('Enter a tracking number.');
      current = await api('/staff/parcels/intake', 'POST', { trackingNumber: fields[0].value.trim() });
      main.dataset.parcelId = v(current, 'parcelId');
      M.message('Parcel #' + v(current, 'parcelId') + ': ' + v(current, 'status') + (v(current, 'unmatched') ? ' (unmatched customer)' : ''));
    });
    bind(buttons[1], async () => {
      if (!current || fields[0].value.trim() !== v(current, 'trackingNumber')) throw new Error('Confirm the tracking number first.');
      const shelf = (await api('/shelves')).find(s => v(s, 'location') === fields[1].value.trim());
      if (!shelf) throw new Error('Choose an existing shelf location.');
      current = await api('/staff/parcels/' + v(current, 'parcelId') + '/shelf', 'PUT', { shelfId: v(shelf, 'shelfId') });
      M.message('Parcel #' + v(current, 'parcelId') + ' is Ready. Shelf: ' + v(current, 'location'));
    });
    M.enter([fields[0]], buttons[0]); M.enter([fields[1]], buttons[1]);
  }
  page[3] = intake; page[4] = intake;

  page[5] = async () => {
    const list = main.querySelector('.slot-list');
    const template = list.querySelector('.slot-row').cloneNode(true); list.replaceChildren();
    const tabs = Array.from(main.querySelectorAll('.tab'));
    const filters = ['', 'Scheduled', 'In Progress', 'Completed'];
    const date = el('input', null, null, 's-input'); date.type = 'date'; date.name = 'date'; date.value = M.dateToday(); date.setAttribute('aria-label', 'Booking date');
    main.querySelector('.tabs').before(date);
    let selected = '';
    const allBookings = new Map();
    async function load() {
      const query = new URLSearchParams({ date: date.value, status: selected });
      const [groups, bookings] = await Promise.all([api('/staff/bookings/slots?' + query), api('/bookings?' + query)]);
      allBookings.clear(); bookings.forEach(b => allBookings.set(v(b, 'bookingId'), b));
      M.renderCards(list, template, groups, (row, group) => {
        text(row.querySelector('.time'), group.startTime + '-' + group.endTime);
        text(row.querySelector('.sub'), group.bookings + ' bookings, ' + group.parcelCount + ' parcels');
        const states = group.bookingIds.map(id => v(allBookings.get(id), 'status'));
        const state = states.includes('In Progress') ? 'In Progress' : states.includes('Scheduled') ? 'Upcoming'
          : states.every(s => s === 'Completed') ? 'Completed' : states.includes('Expired') ? 'No-show' : 'Cancelled';
        const badge = row.querySelector('.badge');
        badge.className = 'badge ' + ({ 'In Progress': 'inprogress', Upcoming: 'upcoming', Completed: 'completed' }[state] || 'noshow');
        text(badge, state);
        const card = row.querySelector('.slot-card');
        card.tabIndex = 0; card.classList.add('mu-card-link'); card.setAttribute('role', 'button');
        el('p', 'Customers: ' + group.customers.join(', '), card, 'sub');
        bind(card, () => {
          const view = M.detail('Bookings ' + group.startTime, []);
          M.table(view.body, group.bookingIds.map(id => allBookings.get(id)), [['bookingId', 'ID'], ['status', 'Status'], ['parcelCount', 'Parcels']], (td, booking) => {
            button(td, 'Details', () => M.showBooking(v(booking, 'bookingId')), '');
            if (v(booking, 'status') === 'Scheduled') M.link(td, 'Manual Pickup', 's06-qr-verification.html', v(booking, 'bookingId'), '');
          });
        });
        card.onkeydown = e => { if (e.key === 'Enter') card.click(); };
      });
    }
    tabs.forEach((tab, index) => {
      tab.tabIndex = 0; tab.setAttribute('role', 'button');
      bind(tab, async () => { selected = filters[index]; tabs.forEach(t => t.classList.toggle('active', t === tab)); await load(); });
      tab.onkeydown = e => { if (e.key === 'Enter') tab.click(); };
    });
    date.onchange = () => M.run(load);
    await load(); setInterval(() => M.run(load), 30000);
  };

  page[6] = async () => {
    const list = main.querySelector('.card-list'), template = list.querySelector('.info-card').cloneNode(true);
    const confirmBtn = main.querySelector(':scope > .btn-green');
    const scanPanel = main.querySelector('.scan-panel');
    let current;
    function render() {
      list.replaceChildren();
      const card = template.cloneNode(true), lines = card.querySelectorAll('p');
      if (!current) {
        text(lines[0], 'No booking scanned.'); text(lines[1], ''); text(lines[2], '');
        list.appendChild(card); return;
      }
      text(lines[0], 'Booking #' + v(current, 'bookingId') + ': ' + v(current, 'status'));
      text(lines[1], 'Customer: ' + v(current.customer, 'name'));
      text(lines[2], 'Parcels: ' + current.parcels.length);
      list.appendChild(card);
      M.table(list, current.parcels, [['trackingNumber', 'Tracking'], ['status', 'Status'], ['location', 'Shelf']]);
    }
    function applyScan(decodedText) {
      const match = String(decodedText).match(/MU88-BOOKING-(\d+)/);
      if (!match) { M.message('Scanned code is not a valid MU88 booking.'); return; }
      M.run(async () => { current = await api('/bookings/' + Number(match[1])); render(); });
    }
    bind(confirmBtn, async () => {
      if (!current) throw new Error('No booking scanned. Open this page from Today\'s Bookings.');
      const id = v(current, 'bookingId');
      if (v(current, 'status') === 'Scheduled') {
        current = await api('/staff/bookings/' + id + '/start', 'POST', { email: v(current.customer, 'email') }); render();
      }
      const pending = current.parcels.filter(p => v(p, 'status') === 'Being Released');
      if (!pending.length) throw new Error('No parcels awaiting handover.');
      modal('Confirm Handover', [['trackingNumber', 'Tracking number', 'select', pending.map(p => [v(p, 'trackingNumber'), v(p, 'trackingNumber')])]],
        'Confirm Handover', async data => {
          await api('/bookings/' + id + '/handover', 'POST', data);
          current = await api('/bookings/' + id); render();
        });
    });
    render();
    const scanned = M.query.get('id');
    if (scanned) { await M.run(async () => { current = await api('/bookings/' + Number(scanned)); render(); }); return; }
    try {
      await M.scanCode(scanPanel, ['QR_CODE'], applyScan);
    } catch (error) {
      M.message(error.message || 'Camera unavailable.');
    }
  };

  async function parcelCards(overdue) {
    const list = main.querySelector('.card-list'), template = list.querySelector('.info-card').cloneNode(true);
    list.replaceChildren();
    const search = main.querySelector('.search-input');
    if (search) M.input(search, 'tracking', 'Search by tracking number');
    let sequence = 0;
    async function load() {
      const current = ++sequence;
      const rows = await api('/parcels?' + new URLSearchParams({ overdue, tracking: search ? search.value : '' }));
      if (sequence !== current) return;
      M.renderCards(list, template, rows, (card, row) => {
        const id = v(row, 'parcelId'); card.dataset.parcelId = id;
        const lines = card.querySelectorAll('p'); text(lines[0], v(row, 'trackingNumber'));
        if (overdue) {
          text(lines[1], 'Shelf: ' + (v(row, 'location') || v(row, 'storageLocation') || '-'));
          const hours = Math.max(0, Math.floor((Date.now() - new Date(v(row, 'readyAt')).getTime()) / 3600000) - 72);
          text(lines[2], 'Overdue: ' + hours + ' hours'); text(lines[3], 'Contact history: view details');
          bind(card.querySelector('.btn-contact'), () => modal('Contact Customer', [['message', 'Contact note', 'textarea'], ['responded', 'Customer responded', 'checkbox']],
            'Save Contact', async data => { await api('/staff/parcels/' + id + '/contacts', 'POST', data); }));
        } else {
          text(lines[1], 'Status: ' + v(row, 'status') + (v(row, 'unmatched') ? ' (Unmatched)' : ''));
          lines[1].className = 'line ' + (v(row, 'unmatched') ? 'status-unmatched' : v(row, 'status') === 'Released' ? 'status-released' : 'status-ready');
          text(lines[2], 'Shelf: ' + (v(row, 'location') || '-')); text(lines[3], 'Customer: ' + (v(row, 'customerName') || '-'));
        }
        const actions = el('div', null, card, 'mu-card-actions');
        button(actions, 'Details', () => M.showParcel(id), '');
        if (overdue) button(actions, 'Move to Storage', () => modal('Storage Location', [['location', 'Storage location']], 'Move',
          async data => { await api('/staff/parcels/' + id + '/storage', 'POST', data); await load(); }), '');
      });
    }
    if (search) {
      let timer;
      search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => M.run(load), 250); });
      search.onkeydown = e => { if (e.key === 'Enter') { clearTimeout(timer); M.run(load); } };
    }
    await load();
  }
  page[7] = () => parcelCards(true); page[8] = () => parcelCards(false);

  page[9] = async () => {
    const lines = main.querySelector('.issue-lines');
    const headings = lines.querySelectorAll('p'); headings.forEach(line => text(line, '-'));
    const description = main.querySelector('.desc-card p:last-child'); text(description, '-');
    const notes = main.querySelector('.notes-card'); text(notes, '');
    const resolved = main.querySelector('.btn-resolved'), close = main.querySelector('.btn-close-issue');
    resolved.disabled = close.disabled = true;
    const issues = await api('/issues');
    const select = el('select', null, lines, 's-input'); select.name = 'issueId'; select.setAttribute('aria-label', 'Issue');
    issues.forEach(issue => { const option = el('option', '#' + v(issue, 'issueId') + ' / ' + v(issue, 'status'), select); option.value = v(issue, 'issueId'); });
    let current;
    async function load() {
      if (!select.value) { M.empty(notes, 'No issues found.'); return; }
      current = await api('/issues/' + select.value);
      text(headings[0], 'Issue ID: ISS-' + v(current, 'issueId')); text(headings[1], 'Type: ' + v(current, 'type'));
      text(headings[2], 'Parcel ID: ' + v(current, 'parcelId')); text(description, v(current, 'description'));
      notes.replaceChildren();
      (current.notes || []).forEach(note => el('p', M.stamp(v(note, 'createdAt')) + ': ' + v(note, 'message'), notes));
      (current.attachments || []).forEach(file => button(notes, 'Download ' + v(file, 'fileName'), () => M.download('/issues/' + select.value + '/attachments/' + v(file, 'attachmentId'), v(file, 'fileName')), 'btn'));
      resolved.disabled = !['Open', 'Under Investigation'].includes(v(current, 'status'));
      close.disabled = v(current, 'status') !== 'Resolved';
    }
    const actions = controls(notes.parentElement);
    button(actions, 'Investigation Note', () => modal('Investigation', [['message', 'Progress / findings', 'textarea'], ['evidence', 'Evidence reference', 'text', null, false]],
      'Save', async data => { await api('/staff/issues/' + select.value + '/notes', 'POST', data); await load(); }));
    button(actions, 'Record Communication', async () => {
      if (!confirm('Confirm the resolution has been communicated directly to the customer?')) return;
      await api('/staff/issues/' + select.value + '/communicate', 'POST'); await load();
    });
    button(actions, 'Accept Damaged Parcel', () => modal('Customer Decision', [['decision', 'Record customer acceptance', 'textarea']], 'Save',
      async data => { await api('/staff/issues/' + select.value + '/accept-damage', 'POST', data); await load(); }));
    bind(resolved, () => modal('Resolve Issue', [['outcome', 'Resolution outcome', 'textarea']], 'Save',
      async data => { await api('/staff/issues/' + select.value + '/resolve', 'POST', data); await load(); }));
    bind(close, async () => { await api('/staff/issues/' + select.value + '/close', 'POST'); await load(); });
    select.onchange = () => M.run(load); await load();
  };

  page[10] = async () => {
    const boxes = main.querySelectorAll('.field-box');
    const name = el('input', null, null, 'mu-inline-input'); M.input(name, 'name', 'Name', 50); name.value = v(M.me, 'name');
    boxes[0].querySelector('.val').replaceChildren(name);
    text(boxes[1].querySelector('.val'), v(M.me, 'email'));
    const phone = el('input', null, null, 'mu-inline-input'); M.input(phone, 'phone', 'Phone', 20); phone.value = v(M.me, 'phone') || '';
    boxes[2].querySelector('.val').replaceChildren(phone);
    const language = el('select', null, null, 'mu-inline-input'); language.name = 'language'; language.setAttribute('aria-label', 'Language');
    [['en', 'English'], ['zh-CN', '简体中文'], ['zh-TW', '繁體中文']].forEach(([code, label]) => { const option = el('option', label, language); option.value = code; });
    language.value = v(M.me, 'language'); boxes[3].querySelector('select').replaceWith(language);
    bind(main.querySelector(':scope > .btn-green'), async () => {
      await api('/me', 'PUT', { name: name.value, phone: phone.value, language: language.value }); M.message('Settings saved.');
    });
    const changePw = main.querySelector('#change-pw');
    if (changePw) {
      const real = button(null, 'Change Password', M.passwordChange, 'btn-green');
      real.style.cssText = changePw.style.cssText;
      changePw.replaceWith(real);
    } else {
      button(controls(main), 'Change Password', M.passwordChange, 'btn-green');
    }
  };
})(window.Mu88);
