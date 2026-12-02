/* Administrator pages populate original log boxes, stat tiles and table bars. */
(function (M) {
  'use strict';
  const { main, value: v, text, api, el, bind, button, modal, controls } = M;
  const page = M.pages;

  async function logs(filtering) {
    const box = main.querySelector('.log-box'); box.replaceChildren();
    const filter = {};
    if (filtering) {
      const cells = main.querySelectorAll('.filter-cell');
      const range = el('div', null, null, 'mu-date-range');
      for (const [key, label] of [['from', 'From'], ['to', 'To']]) {
        const node = el('input', null, range, 'mu-inline-input'); node.type = 'date';
        node.name = key; node.setAttribute('aria-label', label); node.value = M.dateToday(); filter[key] = node;
      }
      cells[0].replaceChildren(range);
      const actor = el('select', null, null, 'mu-inline-input'); actor.name = 'actor'; actor.setAttribute('aria-label', 'Actor');
      ['', 'CUSTOMER', 'STAFF', 'ADMIN', 'SYSTEM'].forEach(code => { const option = el('option', code || 'All actors', actor); option.value = code; });
      cells[1].replaceChildren(actor); filter.actor = actor;
      const action = el('input', null, null, 'mu-inline-input'); M.input(action, 'action', 'Action contains');
      cells[2].replaceChildren(action); filter.action = action;
    }
    function query() {
      const params = new URLSearchParams();
      Object.entries(filter).forEach(([key, node]) => { if (node.value) params.set(key, node.value); });
      return params;
    }
    async function load() {
      const rows = await api('/admin/logs?' + query()); box.replaceChildren();
      M.table(box, rows, [['timestamp', 'Time'], ['actor', 'Actor'], ['parcelId', 'Parcel'], ['action', 'Action'],
        ['beforeStatus', 'Before'], ['afterStatus', 'After'], ['shelfLocation', 'Shelf']]);
    }
    if (filtering) bind(main.querySelector('.filter-row button'), load);
    bind(main.querySelector('.export-row button'), () => M.download('/admin/logs.csv?' + query(), 'mu88-audit.csv'));
    await load();
  }
  page[2] = () => logs(false); page[3] = () => logs(true);

  page[4] = async () => {
    const tiles = main.querySelectorAll('.stat-tile'); tiles.forEach(tile => text(tile, 'Loading...'));
    const date = el('input', null, null, 'mu-inline-input');
    date.type = 'date'; date.name = 'date'; date.value = M.dateToday(); date.setAttribute('aria-label', 'Summary date');
    const picker = main.querySelector('.select-date-btn'); picker.after(date);
    async function load() {
      const rows = await api('/admin/summary?' + new URLSearchParams({ from: date.value, to: date.value }));
      const row = rows[0];
      const values = ['Total Parcels: ' + row.intake, 'Total Bookings: ' + row.bookings,
        'No-show Rate: ' + (row.noShowRate * 100).toFixed(1) + '%',
        'Average Pickup Time: ' + row.averagePickupMinutes.toFixed(1) + ' mins',
        'Overdue Count: ' + row.overdueCount, 'Incidents: ' + row.incidents];
      values.forEach((value, index) => text(tiles[index], value));
    }
    bind(picker, load); date.onchange = () => M.run(load); await load();
  };

  page[5] = async () => {
    const values = main.querySelectorAll('.stat-tile .val');
    values.forEach(node => text(node, 'Loading...'));
    const chart = main.querySelector('.chart-box'); chart.replaceChildren();
    const data = await api('/admin/metrics');
    text(values[0], data.busiestSlots.length ? v(data.busiestSlots[0], 'startTime') : 'No bookings yet');
    text(values[1], data.busiestSlots.length ? v(data.busiestSlots[0], 'startTime') : '-');
    text(values[2], 'Not available: shift hours are not recorded');
    text(values[3], Math.floor(data.uptimeSeconds / 60) + ' minutes (current process)');
    el('p', 'Bookings by popular start time', chart);
    const peak = Math.max(1, ...data.busiestSlots.map(row => v(row, 'bookings')));
    data.busiestSlots.forEach(row => {
      const bar = el('div', null, chart, 'mu-bar');
      el('span', v(row, 'startTime'), bar);
      const graphic = el('div', null, bar, 'mu-bar-value'); graphic.style.width = Math.max(1, 65 * v(row, 'bookings') / peak) + '%';
      el('span', v(row, 'bookings'), bar);
    });
    M.table(chart, data.staffActivity, [['userId', 'Staff user'], ['actions', 'Recorded actions']]);
  };

  async function management(shelf) {
    const container = main.querySelector('.admin-table');
    const header = container.querySelector('.header');
    const template = container.querySelector('.table-bar:not(.header)').cloneNode(true);
    container.querySelectorAll('.table-bar:not(.header)').forEach(row => row.remove());
    const add = main.querySelector('.admin-head-row button');
    if (shelf) text(add, '+ Add Shelf');
    const rowArea = el('div', null, container);
    let date;
    if (!shelf) {
      const actions = controls(main); container.before(actions);
      date = el('input', null, actions, 'mu-inline-input'); date.type = 'date'; date.name = 'filterDate'; date.value = M.dateToday();
      date.setAttribute('aria-label', 'List from date');
      button(actions, 'Refresh', () => load(), 'a-btn-green');
      button(actions, 'Service Calendar', () => modal('Service Calendar', [['date', 'Date', 'date'], ['working', 'Working day', 'checkbox']],
        'Save', async data => { await api('/admin/calendar', 'PUT', data); await load(); },
        { date: M.dateToday(), working: true }), 'a-btn-green');
    }
    const fields = shelf
      ? [['location', 'Shelf location'], ['capacity', 'Capacity', 'number'], ['available', 'Available', 'checkbox']]
      : [['date', 'Date', 'date'], ['startTime', 'Start time', 'time'], ['endTime', 'End time', 'time'],
        ['capacity', 'Capacity', 'number'], ['available', 'Available', 'checkbox']];
    function edit(row) {
      const id = row ? v(row, shelf ? 'shelfId' : 'slotId') : null;
      const defaults = row ? shelf
        ? { location: v(row, 'location'), capacity: v(row, 'capacity'), available: Boolean(v(row, 'available')) }
        : { date: v(row, 'slotDate'), startTime: v(row, 'startTime'), endTime: v(row, 'endTime'), capacity: v(row, 'capacity'), available: Boolean(v(row, 'available')) }
        : shelf ? { capacity: 5, available: true }
          : { date: M.dateToday(1), startTime: '10:00', endTime: '10:15', capacity: 5, available: true };
      modal((id ? 'Edit ' : 'Add ') + (shelf ? 'Shelf' : 'Slot'), fields, 'Save', async data => {
        await api('/admin/' + (shelf ? 'shelves' : 'slots') + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data);
        await load();
      }, defaults);
    }
    async function load() {
      const rows = await api(shelf ? '/shelves' : '/slots?' + new URLSearchParams({ date: date.value, days: 7 }));
      rowArea.replaceChildren();
      if (!rows.length) { M.empty(rowArea); return; }
      rows.forEach(row => {
        const bar = template.cloneNode(true); bar.replaceChildren();
        const id = v(row, shelf ? 'shelfId' : 'slotId');
        bar.dataset.id = id;
        if (!shelf) { bar.dataset.date = v(row, 'slotDate'); bar.dataset.startTime = v(row, 'startTime'); }
        const values = shelf
          ? [v(row, 'location'), v(row, 'capacity'), v(row, 'currentCount'), v(row, 'retired') ? 'Retired' : v(row, 'available') ? 'Available' : 'Unavailable']
          : [v(row, 'slotDate'), v(row, 'startTime'), v(row, 'endTime'), v(row, 'capacity'), v(row, 'bookedCount')];
        el('span', values.join(' | ') + ' | ', bar);
        const actions = el('span', null, bar, 'mu-card-actions');
        button(actions, 'Edit', () => edit(row), '');
        button(actions, shelf ? 'Retire' : 'Disable', async () => {
          if (!confirm(shelf ? 'Retire this empty shelf?' : 'Disable this slot? Existing bookings remain valid.')) return;
          await api('/admin/' + (shelf ? 'shelves/' : 'slots/') + id, 'DELETE'); await load();
        }, '');
        rowArea.appendChild(bar);
      });
    }
    text(header, shelf ? 'Location | Capacity | Current | Status | Actions' : 'Date | Start Time | End Time | Capacity | Booked | Actions');
    bind(add, () => edit(null));
    if (date) date.onchange = () => M.run(load);
    await load();
  }
  page[6] = () => management(false); page[7] = () => management(true);

  page[8] = async () => {
    const fields = main.querySelectorAll('.settings-row .a-input');
    M.input(fields[0], 'name', 'Name', 50); fields[0].value = v(M.me, 'name');
    fields[1].value = v(M.me, 'email'); fields[1].readOnly = true; fields[1].setAttribute('aria-label', 'Email');
    M.input(fields[2], 'phone', 'Phone', 20); fields[2].value = v(M.me, 'phone') || '';
    const language = el('select', null, null, 'a-input'); language.name = 'language'; language.setAttribute('aria-label', 'Language');
    [['en', 'English'], ['zh-CN', '简体中文'], ['zh-TW', '繁體中文']].forEach(([code, label]) => { const option = el('option', label, language); option.value = code; });
    language.value = v(M.me, 'language'); fields[3].replaceWith(language);
    bind(main.querySelector('.settings-save-row button'), async () => {
      await api('/me', 'PUT', { name: fields[0].value, phone: fields[2].value, language: language.value }); M.message('Settings saved.');
    });
    const actions = controls(main);
    button(actions, 'Change Password', M.passwordChange, 'a-btn-green');
    button(actions, 'Create Staff Account', () => modal('Staff Account', [['email', 'Email', 'email'], ['name', 'Name'], ['staffNumber', 'Staff number'],
      ['password', 'Password', 'password']], 'Create', data => api('/admin/staff', 'POST', data)), 'a-btn-green');
  };
})(window.Mu88);
