/* Bind the November prototype controls to authenticated backend operations. */
(function (M) {
  'use strict';
  const { api, bind, value: v, text, el, main, textTpl } = M;
  const get = id => document.getElementById(id);
  const show = id => get(id).classList.add('show');
  const hide = id => get(id).classList.remove('show');
  const active = row => ['Scheduled', 'In Progress'].includes(v(row, 'status'));
  const enabled = value => value === true || Number(value) === 1;
  function change(node, fn) {
    node.addEventListener('change', event => {
      event.stopImmediatePropagation(); M.run(fn);
    }, true);
  }
  function pickupDate(node) {
    node.min = M.dateToday(); node.max = M.dateToday(6); node.value = M.dateToday();
  }
  let slotGeneration = 0;
  async function slots(date, choose) {
    if (!date || date < M.dateToday() || date > M.dateToday(6)) throw new Error('Choose a date within the next seven days.');
    const generation = ++slotGeneration;
    get('slot-grid').replaceChildren();
    const rows = await api('/slots?' + new URLSearchParams({ date, days: 1 }));
    if (generation !== slotGeneration) return;
    get('slot-grid').replaceChildren();
    const configured = new Map(rows.map(row => [v(row, 'startTime'), row]));
    for (let minute = 9 * 60; minute < 20 * 60; minute += 15) {
      const time = value => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
      const start = time(minute), end = time(minute + 15), row = configured.get(start);
      const remaining = row ? Number(v(row, 'remaining')) : 0;
      const off = !row || !enabled(v(row, 'available')) || remaining <= 0 || new Date(date + 'T' + start) <= new Date();
      const cell = el('button', null, get('slot-grid'), 'slot-cell' + (off ? ' off' : ''));
      cell.type = 'button'; cell.disabled = off; cell.dataset.slotId = row ? v(row, 'slotId') : ''; cell.dataset.start = start;
      el('span', start + '–' + end, cell, 't');
      const sEl = el('span', null, cell, 's');
      if (off) textTpl(sEl, 'Unavailable');
      else textTpl(sEl, '{remaining} / {capacity} slots', { remaining, capacity: v(row, 'capacity') });
      if (!off) bind(cell, () => choose(row));
    }
  }
  function dimensions(rows) {
    let cols = 0, count = 0;
    rows.forEach(row => {
      const match = String(v(row, 'location')).match(/^([A-Z])-0([1-9])$/);
      if (match) { cols = Math.max(cols, match[1].charCodeAt(0) - 64); count = Math.max(count, Number(match[2])); }
    });
    return cols ? { cols, rows: count } : { cols: 6, rows: 5 };
  }
  const shelfCode = row => v(row, 'gridCode') || (/^[A-Z]-1-0[1-9]$/.test(v(row, 'location')) ?
    String(v(row, 'location')).replace('-1-', '-') : v(row, 'location'));
  function shelfGrid(host, rows, admin, choose) {
    const dims = dimensions(rows), occupied = [];
    const shelves = new Map();
    rows.forEach(row => {
      const code = shelfCode(row), matches = shelves.get(code) || [];
      matches.push(row); shelves.set(code, matches);
    });
    for (let col = 0; col < dims.cols; col++) for (let row = 1; row <= dims.rows; row++) {
      const code = String.fromCharCode(65 + col) + '-0' + row;
      const matches = shelves.get(code) || [], shelf = matches[0];
      const unavailable = shelf && (!enabled(v(shelf, 'available')) || enabled(v(shelf, 'retired')) ||
        Number(v(shelf, 'currentCount')) > 0 || Number(v(shelf, 'currentCount')) >= Number(v(shelf, 'capacity')));
      if (matches.length > 1 || unavailable) occupied.push(code);
    }
    let grid = host.querySelector('.shelf-grid');
    if (!grid || grid.querySelectorAll('.sg-colhead').length !== dims.cols ||
        grid.querySelectorAll('.sg-rowhead').length !== dims.rows) {
      grid = window.MU88.renderShelfGrid(host, { ...dims, occupied, mode: 'pick' }).grid;
    }
    grid.querySelectorAll('.sg-cell').forEach(cell => {
      const matches = shelves.get(cell.dataset.code) || [], shelf = matches[0];
      cell.classList.toggle('occupied', occupied.includes(cell.dataset.code));
      cell.classList.toggle('selected', !admin && cell.dataset.code === get('shelf').value);
      cell.disabled = !shelf || matches.length !== 1 || enabled(v(shelf, 'retired')) ||
        (!admin && occupied.includes(cell.dataset.code));
      cell.dataset.shelfId = shelf && matches.length === 1 ? v(shelf, 'shelfId') : '';
      cell.title = shelf ? v(shelf, 'currentCount') + ' / ' + v(shelf, 'capacity') +
        (enabled(v(shelf, 'available')) ? ' parcels' : ' parcels · Blocked') : 'Not configured';
      // Capture before the original prototype's localStorage handler. Keep each
      // original grid cell and bind it once; refresh only its live data.
      cell.mu88Shelf = shelf; cell.mu88Choose = choose;
      if (!cell.dataset.mu88Bound) {
        cell.dataset.mu88Bound = 'true';
        cell.addEventListener('click', event => {
          event.preventDefault(); event.stopImmediatePropagation();
          if (cell.disabled) return;
          if (admin) M.run(() => cell.mu88Choose(cell.mu88Shelf));
          else {
            grid.querySelectorAll('.selected').forEach(node => node.classList.remove('selected'));
            cell.classList.add('selected'); cell.mu88Choose(cell.dataset.code);
          }
        }, true);
      }
    });
  }
  if (M.role === 'customer') {
    const oldHome = M.pages[2];
    M.pages[2] = async () => {
      await oldHome();
      main.querySelectorAll('a[href^="c07-"]').forEach(link => { link.href = 'c14-manage-booking.html'; });
    };
    M.pages[6] = async () => {
      const labels = Array.from(main.querySelectorAll('label.check')), template = labels[0].cloneNode(true);
      const area = el('div'); labels[0].before(area); labels.forEach(label => label.remove());
      let selected;
      const checks = [];
      const confirm = get('confirm-booking');
      const update = () => { confirm.disabled = !selected || !checks.some(c => c.checked && !c.disabled); };
      const clear = () => { selected = null; textTpl(get('selected-slot'), 'No time slot selected yet.'); update(); };
      const rows = await api('/parcels');
      rows.filter(row => v(row, 'status') !== 'Released').forEach(row => {
        const label = template.cloneNode(true), checkbox = label.querySelector('input');
        label.replaceChildren(checkbox); checkbox.name = 'parcel'; checkbox.value = v(row, 'parcelId'); checkbox.checked = false;
        checkbox.disabled = v(row, 'status') !== 'Ready' || Boolean(v(row, 'bookingId')) || Number(v(row, 'openIssues')) > 0;
        label.classList.toggle('disabled', checkbox.disabled);
        label.append(document.createTextNode(' ' + v(row, 'trackingNumber') + ' (' + v(row, 'status') + ')'));
        area.append(label); checks.push(checkbox); checkbox.addEventListener('change', update);
      });
      if (!checks.length) M.empty(area, 'No parcels registered yet.');
      pickupDate(get('pickup-date')); clear();
      const load = () => slots(get('pickup-date').value, row => {
        selected = row; textTpl(get('selected-slot'), 'Selected: {slot}', { slot: get('pickup-date').value + ' ' + v(row, 'startTime') + '–' + v(row, 'endTime') });
        update(); hide('slot-backdrop');
      });
      change(get('pickup-date'), async () => { clear(); if (get('slot-backdrop').classList.contains('show')) await load(); });
      bind(get('choose-slot'), async () => {
        if (!checks.some(c => c.checked && !c.disabled)) throw new Error('Select a Ready parcel first.');
        await load(); show('slot-backdrop');
      });
      bind(get('slot-close'), () => hide('slot-backdrop'));
      bind(confirm, async () => {
        if (!selected) throw new Error('Choose a time slot.');
        const parcelIds = checks.filter(c => c.checked && !c.disabled).map(c => Number(c.value));
        if (!parcelIds.length) throw new Error('Select a Ready parcel first.');
        const hold = await api('/bookings/holds', 'POST', { slotId: Number(v(selected, 'slotId')), parcelIds });
        const dialog = M.modal('Confirm Booking', [], 'Confirm Booking', async () => {
          const booking = await api('/bookings', 'POST', { holdId: hold.holdId });
          location.href = 'c07-booking-confirmation.html?id=' + v(booking, 'bookingId');
        }, {}, async () => { await api('/bookings/holds/' + encodeURIComponent(hold.holdId), 'DELETE'); update(); });
        const note = el('p', null, dialog.form);
        textTpl(note, 'Your selected parcels and time slot are held for five minutes.');
      });
    };
    M.pages[14] = async () => {
      const original = get('booking-card'), template = original.cloneNode(true), area = el('div');
      original.before(area); original.remove();
      let selected;
      async function load() {
        const rows = (await api('/bookings')).filter(active);
        area.replaceChildren(); get('no-booking-msg').style.display = rows.length ? 'none' : 'block';
        for (const row of rows) {
          const detail = await api('/bookings/' + v(row, 'bookingId'));
          const card = template.cloneNode(true); card.removeAttribute('id');
          card.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
          card.style.display = 'block'; card.dataset.bookingId = v(row, 'bookingId');
          const line1 = card.querySelector('.row1').children, line2 = card.querySelector('.row2').children;
          text(line1[0], detail.parcels.map(p => v(p, 'trackingNumber')).join(', '));
          text(line1[1], String(v(row, 'slotTime')).slice(0, 10));
          text(line2[0], v(row, 'startTime') + '–' + v(row, 'endTime')); text(line2[1], v(row, 'status'));
          bind(card, () => {
            selected = row; text(get('mb-sub'), line1[0].textContent + ' · ' + line1[1].textContent + ' · ' + line2[0].textContent);
            get('mb-cancel').disabled = get('mb-reschedule').disabled = v(row, 'status') !== 'Scheduled';
            show('mb-backdrop');
          }); area.append(card);
        }
      }
      pickupDate(get('slot-date'));
      const loadSlots = () => slots(get('slot-date').value, async row => {
        await api('/bookings/' + v(selected, 'bookingId') + '/slot', 'PUT', { slotId: Number(v(row, 'slotId')) });
        hide('slot-backdrop'); await load(); M.message('Booking rescheduled.');
      });
      bind(get('go-book'), () => { location.href = 'c06-book-pickup.html'; });
      bind(get('mb-back'), () => hide('mb-backdrop'));
      bind(get('mb-cancel'), async () => {
        await api('/bookings/' + v(selected, 'bookingId') + '/cancel', 'POST'); hide('mb-backdrop'); await load(); M.message('Booking cancelled.');
      });
      bind(get('mb-reschedule'), async () => { hide('mb-backdrop'); await loadSlots(); show('slot-backdrop'); });
      change(get('slot-date'), loadSlots);
      bind(get('slot-close'), () => hide('slot-backdrop'));
      await load();
    };
    M.pages[12] = async () => {
      const lines = M.directParagraphs();
      textTpl(lines[0], 'Student ID: {id}', { id: v(M.me, 'studentId') }); textTpl(lines[1], 'Email: {email}', { email: v(M.me, 'email') });
      bind(get('change-pw'), M.passwordChange);
    };
  }
  if (M.role === 'staff') {
    M.pages[3] = async () => {
      let parcel, rows;
      async function load() { rows = await api('/shelves'); shelfGrid(get('shelf-grid'), rows, false, code => { get('shelf').value = code; }); }
      async function confirmTracking(trackingNumber) {
        parcel = null;
        if (!trackingNumber) throw new Error('Enter a tracking number.');
        parcel = await api('/staff/parcels/intake', 'POST', { trackingNumber });
        get('tracking-result').classList.add('show');
        text(get('tracking-result'), 'Tracking number accepted: ' + v(parcel, 'trackingNumber')); await load();
      }
      get('tracking').addEventListener('input', () => { parcel = null; text(get('tracking-result'), ''); });
      bind(get('confirm-tracking'), async () => { await confirmTracking(get('tracking').value.trim()); });
      bind(get('register-parcel'), async () => {
        if (!parcel) throw new Error('Confirm the tracking number first.');
        rows = await api('/shelves');
        const code = get('shelf').value.trim().toUpperCase();
        const matches = rows.filter(row => shelfCode(row) === code || String(v(row, 'location')).toUpperCase() === code);
        if (matches.length !== 1) throw new Error('Choose a uniquely configured shelf location.');
        const shelf = matches[0];
        if (!enabled(v(shelf, 'available')) || enabled(v(shelf, 'retired')) || Number(v(shelf, 'currentCount')) > 0 ||
            Number(v(shelf, 'currentCount')) >= Number(v(shelf, 'capacity'))) throw new Error(code + ' is occupied. Pick another shelf.');
        await api('/staff/parcels/' + v(parcel, 'parcelId') + '/shelf', 'PUT', { shelfId: Number(v(shelf, 'shelfId')) });
        get('register-result').classList.add('show');
        text(get('register-result'), 'Parcel registered: ' + v(parcel, 'trackingNumber') + ' → ' + shelfCode(shelf));
        parcel = null; get('tracking').value = ''; get('shelf').value = ''; await load();
      });
      await load();
      try {
        const formats = ['CODE_128', 'EAN_13', 'EAN_8', 'CODE_39', 'CODE_93', 'UPC_A', 'UPC_E', 'ITF', 'CODABAR'];
        await M.scanCode(get('scan-zone'), formats, decoded => {
          get('tracking').value = String(decoded).trim();
          M.run(() => confirmTracking(get('tracking').value.trim()));
        });
      } catch (error) {
        // Camera unavailable: manual entry below still works.
      }
    };
  }
  if (M.role === 'admin') {
    M.pages[6] = async () => {
      let editing, deleting;
      const date = get('manage-date'), start = get('slot-start'), end = get('slot-end'), capacity = get('slot-capacity');
      date.value = M.dateToday(); capacity.min = 0;
      function syncEnd() {
        const [h, m] = start.value.split(':').map(Number), total = h * 60 + m + 15;
        end.value = String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
      }
      function edit(row) {
        editing = row; text(get('edit-title'), row ? 'Edit Slot' : 'Add Slot');
        get('slot-date').value = row ? v(row, 'slotDate') : date.value;
        const time = row ? v(row, 'startTime') : '09:00';
        if (!Array.from(start.options).some(option => option.value === time)) {
          const option = el('option', time, start); option.value = time;
        }
        start.value = time; syncEnd(); capacity.value = row ? v(row, 'capacity') : 50;
        show('edit-backdrop');
      }
      async function load() {
        if (!date.value) throw new Error('Choose a date.');
        const rows = await api('/slots?' + new URLSearchParams({ date: date.value, days: 1 }));
        const body = get('slot-table').querySelector('tbody'); body.replaceChildren();
        if (!rows.length) { const tr = el('tr', null, body); const td = el('td', 'No time slots for this date. Use "+ Add Slot".', tr); td.colSpan = 6; }
        rows.forEach(row => {
          const tr = el('tr', null, body); tr.dataset.slotId = v(row, 'slotId');
          [v(row, 'slotDate'), v(row, 'startTime'), v(row, 'endTime'), v(row, 'capacity'), v(row, 'bookedCount')].forEach(value => el('td', value, tr));
          const actions = el('td', null, tr, 'actions');
          M.button(actions, 'Edit' + (enabled(v(row, 'available')) ? '' : ' (disabled)'), () => edit(row), 'btn-outline-green');
          M.button(actions, 'Disable', () => {
            deleting = row; text(get('del-line'), v(row, 'slotDate') + ' ' + v(row, 'startTime') + '–' + v(row, 'endTime')); show('del-backdrop');
          }, 'btn-outline-red');
        });
      }
      text(get('del-backdrop').querySelector('h2'), 'Disable time slot');
      text(get('del-backdrop').querySelector('.modal-sub'), 'Disable new bookings for this time slot? Existing bookings remain valid.');
      text(get('del-confirm'), 'Disable Slot');
      change(date, load); change(start, syncEnd);
      bind(get('add-slot'), () => edit(null));
      M.button(get('add-slot').parentElement, 'Unlock All Slots', async () => {
        if (!date.value) throw new Error('Choose a date.');
        await api('/admin/slots/unlock?' + new URLSearchParams({ date: date.value }), 'POST');
        await load(); M.message('All slots for this date are unlocked.');
      }, 'a-btn-green');
      bind(get('edit-cancel'), () => hide('edit-backdrop'));
      bind(get('edit-save'), async () => {
        if (!get('slot-date').value || !capacity.reportValidity() || capacity.value === '') throw new Error('Enter a date and valid capacity.');
        syncEnd();
        await api('/admin/slots' + (editing ? '/' + v(editing, 'slotId') : ''), editing ? 'PUT' : 'POST', {
          date: get('slot-date').value, startTime: start.value, endTime: end.value, capacity: Number(capacity.value),
          available: editing ? enabled(v(editing, 'available')) : true
        });
        hide('edit-backdrop'); await load(); M.message('Slot saved.');
      });
      bind(get('del-cancel'), () => hide('del-backdrop'));
      bind(get('del-confirm'), async () => { await api('/admin/slots/' + v(deleting, 'slotId'), 'DELETE'); hide('del-backdrop'); await load(); });
      await load();
    };
    M.pages[7] = async () => {
      async function load(rows) {
        rows = rows || await api('/shelves');
        const dims = dimensions(rows); get('cfg-cols').value = dims.cols; get('cfg-rows').value = dims.rows;
        shelfGrid(get('admin-grid'), rows, true, async shelf => {
          await api('/admin/shelves/' + v(shelf, 'shelfId'), 'PUT', {
            location: v(shelf, 'location'), capacity: Number(v(shelf, 'capacity')), available: !enabled(v(shelf, 'available'))
          }); await load();
        });
      }
      bind(get('generate'), async () => {
        const rows = await api('/admin/shelves/layout', 'POST', { cols: Number(get('cfg-cols').value), rows: Number(get('cfg-rows').value) });
        await load(rows); text(get('gen-msg'), 'Shelves generated. Existing parcels and blocked locations are preserved.');
        get('gen-msg').style.display = 'block';
      });
      await load();
    };
  }
  if (M.role === 'staff' || M.role === 'admin') {
    M.pages[M.role === 'staff' ? 10 : 8] = async () => {
      let name, phone;
      if (M.role === 'staff') {
        const values = main.querySelectorAll('.field-box .val');
        text(values[0], v(M.me, 'name')); text(values[1], v(M.me, 'email')); text(values[2], v(M.me, 'phone') || '');
      } else {
        const fields = main.querySelectorAll('.settings-row .a-input');
        [name, , phone] = fields; fields[1].value = v(M.me, 'email'); fields[1].readOnly = true;
        const changePw = get('change-pw'), saveBtn = get('save-changes'), stack = el('div');
        changePw.replaceWith(stack);
        stack.append(changePw, saveBtn);
        saveBtn.style.display = 'block'; saveBtn.style.marginTop = '14px';
        main.querySelector('.settings-save-row').remove();
      }
      if (name) { name.name = 'name'; name.maxLength = 50; name.value = v(M.me, 'name'); }
      if (phone) { phone.name = 'phone'; phone.maxLength = 20; phone.value = v(M.me, 'phone') || ''; }
      const language = main.querySelector('[data-i18n-select]'), map = { 'zh-CN': 'cn', 'zh-TW': 'tw', en: 'en' };
      language.value = map[v(M.me, 'language')] || 'en';
      bind(get('change-pw'), M.passwordChange);
      bind(get('save-changes'), async () => {
        const languageCode = { cn: 'zh-CN', tw: 'zh-TW', en: 'en' }[language.value];
        M.me = await api('/me', 'PUT', { name: name ? name.value : v(M.me, 'name'),
          phone: phone ? phone.value : v(M.me, 'phone') || '', language: languageCode });
        M.message('Settings saved.');
      });
    };
  }
})(window.Mu88);
