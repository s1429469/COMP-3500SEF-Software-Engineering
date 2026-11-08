/* Customer pages: update original cards and bind original form controls. */
(function (M) {
  'use strict';
  const { main, value: v, text, api, el, bind, button, modal, controls, link, stamp } = M;
  const page = M.pages;

  page[2] = async () => {
    const lines = M.directParagraphs();
    lines[1].textContent = 'Loading parcel overview...'; lines[2].textContent = 'Loading booking...';
    const [parcels, bookings] = await Promise.all([api('/parcels'), api('/bookings')]);
    text(main.querySelector('h1'), 'Welcome back, ' + v(M.me, 'name'));
    text(lines[1], 'You have ' + parcels.filter(p => v(p, 'status') === 'Ready').length + ' parcels ready for pickup.');
    const next = bookings.filter(b => v(b, 'status') === 'Scheduled').sort((a, b) => String(v(a, 'slotTime')).localeCompare(String(v(b, 'slotTime'))))[0];
    text(lines[2], next ? 'Your next pickup slot: ' + stamp(v(next, 'slotTime')) : 'No upcoming booking.');
    const manage = main.querySelector('a[href="c06-book-pickup.html"]');
    if (next && manage) manage.href = 'c14-manage-booking.html';
  };

  async function parcelList(history) {
    const { area, template } = M.cardArea('.parcel');
    const rows = await api('/parcels' + (history ? '?history=true' : ''));
    M.renderCards(area, template, rows, (card, row) => {
      card.dataset.parcelId = v(row, 'parcelId');
      const lines = card.querySelectorAll('p');
      text(lines[0], 'Parcel #' + v(row, 'parcelId'));
      text(lines[1], 'Tracking ID: ' + v(row, 'trackingNumber'));
      text(lines[2], history ? 'Collected Date: ' + stamp(v(row, 'releasedAt')) : 'Status: ' + v(row, 'status'));
      text(lines[3], history ? 'Status: ' + v(row, 'status') : 'Shelf: ' + (v(row, 'location') || '-'));
      let details = card.querySelector('a.btn');
      if (!details) details = link(card, 'View Parcel Details', 'c04-parcel-detail.html', v(row, 'parcelId'));
      details.href = 'c04-parcel-detail.html?id=' + v(row, 'parcelId');
    });
  }
  page[3] = () => parcelList(false);
  page[9] = () => parcelList(true);

  page[4] = async () => {
    const lines = M.directParagraphs();
    lines.forEach(line => text(line, line.textContent.split(':')[0] + ': -'));
    const id = M.query.get('id');
    const report = main.querySelector('a[href="c11-feedback.html"]');
    if (!id) {
      report.setAttribute('aria-disabled', 'true');
      M.message('Choose a parcel from My Parcels first.'); return;
    }
    const row = await api('/parcels/' + encodeURIComponent(id));
    main.dataset.parcelId = v(row, 'parcelId');
    ['Tracking ID: ' + v(row, 'trackingNumber'), 'Sender: ' + (v(row, 'sender') || '-'),
      'Arrival Date: ' + stamp(v(row, 'intakeAt')), 'Status: ' + v(row, 'status'),
      'Shelf: ' + (v(row, 'location') || '-'), 'Recipient: ' + (v(row, 'customerName') || '-')].forEach((content, i) => text(lines[i], content));
    report.href = 'c11-feedback.html?id=' + id;
    if (v(row, 'status') !== 'Being Released') {
      report.setAttribute('aria-disabled', 'true');
      report.title = 'Issues must be reported during pickup, before handover.';
    }
  };

  page[5] = async () => {
    const fields = main.querySelectorAll('.text-input');
    M.input(fields[0], 'trackingNumber', 'Tracking number', 50);
    M.input(fields[1], 'description', 'Parcel description (optional)', 200);
    const submit = main.querySelector('a.btn');
    bind(submit, async () => {
      if (!fields[0].value.trim()) throw new Error('Enter a tracking number.');
      const parcel = await api('/parcels/tracking', 'POST', {
        trackingNumber: fields[0].value.trim(), description: fields[1].value
      });
      location.href = 'c04-parcel-detail.html?id=' + v(parcel, 'parcelId');
    });
    M.enter(Array.from(fields), submit);
  };

  page[6] = async () => {
    const labels = Array.from(main.querySelectorAll('label.check'));
    const template = labels[0].cloneNode(true);
    const parcelArea = el('div'); labels[0].before(parcelArea); labels.forEach(label => label.remove());
    const lines = M.directParagraphs();
    lines.forEach(line => text(line, 'Loading available slots...'));
    const confirm = main.querySelector('a.btn'); confirm.setAttribute('aria-disabled', 'true');
    const [parcels, slots] = await Promise.all([api('/parcels'), api('/slots')]);
    const choices = [];
    for (const parcel of parcels.filter(row => v(row, 'status') !== 'Released')) {
      const label = template.cloneNode(true), checkbox = label.querySelector('input');
      label.replaceChildren(checkbox);
      checkbox.value = v(parcel, 'parcelId'); checkbox.name = 'parcelIds';
      checkbox.disabled = v(parcel, 'status') !== 'Ready' || Boolean(v(parcel, 'bookingId')) || Boolean(v(parcel, 'openIssues'));
      label.appendChild(document.createTextNode(' ' + v(parcel, 'trackingNumber') + ' (' + v(parcel, 'status') + ')'));
      parcelArea.appendChild(label); choices.push(checkbox);
    }
    if (!choices.length) M.empty(parcelArea, 'No parcels registered yet.');
    const usable = slots.filter(slot => v(slot, 'available') && v(slot, 'remaining') > 0
      && String(v(slot, 'slotDate')) + 'T' + v(slot, 'startTime') > M.dateToday() + 'T' + new Date().toTimeString().slice(0, 5));
    const select = el('select', null, null, 'text-input mu-picker');
    select.name = 'slotId'; select.setAttribute('aria-label', 'Pickup slot');
    usable.forEach(slot => {
      const option = el('option', v(slot, 'slotDate') + ' ' + v(slot, 'startTime') + '-' + v(slot, 'endTime') + ' (' + v(slot, 'remaining') + ' remaining)', select);
      option.value = v(slot, 'slotId');
    });
    if (lines[0]) lines[0].after(select);
    function updateSlot() {
      const slot = usable.find(s => String(v(s, 'slotId')) === select.value);
      text(lines[0], slot ? 'Date: ' + v(slot, 'slotDate') : 'No available time slots.');
      text(lines[1], slot ? 'Time: ' + v(slot, 'startTime') + ' - ' + v(slot, 'endTime') : 'Ask the administrator to add a slot.');
    }
    select.onchange = updateSlot; updateSlot();
    if (!usable.length || !choices.some(c => !c.disabled)) return;
    confirm.removeAttribute('aria-disabled');
    bind(confirm, async () => {
      const parcelIds = choices.filter(c => c.checked && !c.disabled).map(c => Number(c.value));
      if (!parcelIds.length) throw new Error('Select at least one Ready parcel.');
      const hold = await api('/bookings/holds', 'POST', { slotId: Number(select.value), parcelIds });
      const dialog = modal('Confirm Booking', [], 'Confirm Booking', async () => {
        const booking = await api('/bookings', 'POST', { holdId: hold.holdId });
        location.href = 'c07-booking-confirmation.html?id=' + v(booking, 'bookingId');
      }, {}, () => api('/bookings/holds/' + encodeURIComponent(hold.holdId), 'DELETE'));
      el('p', 'This selection is held for five minutes. No QR code is generated.', dialog.form);
    });
  };

  page[8] = async () => {
    const box = main.querySelector('.qr-box');
    box.querySelector('canvas').hidden = true;
    text(box.querySelector('span'), 'QR generation is not enabled.');
    text(main.querySelector('.muted'), 'Use booking details and staff-assisted manual pickup.');
    const lines = M.directParagraphs().filter(p => !p.classList.contains('muted'));
    lines.forEach(line => text(line, '-'));
    const bookingId = M.query.get('id');
    bind(main.querySelector('#view-qr'), () => {
      M.message('QR generation is excluded. Please use manual pickup.');
    });
    text(main.querySelector('#view-qr'), 'QR Not Enabled');
    if (bookingId) {
      const booking = await api('/bookings/' + bookingId);
      text(lines[0], 'Booking ID: ' + bookingId);
      text(lines[1], 'Pickup Time: ' + stamp(v(booking, 'slotTime')));
    }
  };

  page[10] = async () => {
    const lines = M.directParagraphs();
    const area = el('div'); lines[0].before(area); lines.forEach(p => p.remove());
    const rows = await api('/notifications');
    if (!rows.length) M.empty(area, 'No notifications.');
    rows.forEach(row => el('p', stamp(v(row, 'sentAt')) + ': ' + v(row, 'message'), area));
  };

  page[11] = async () => {
    const track = M.directParagraphs()[0]; text(track, 'Tracking ID: -');
    const id = M.query.get('id');
    const labels = main.querySelectorAll('label.check');
    const types = ['Damaged', 'Missing', 'Wrong parcel', 'Other'];
    labels.forEach((label, index) => {
      const checkbox = label.querySelector('input'); checkbox.type = 'radio'; checkbox.name = 'issueType'; checkbox.value = types[index];
    });
    const description = M.input(main.querySelector('.text-input'), 'description', 'Describe the issue', 500);
    const submit = main.querySelector('a.btn');
    if (!id) { submit.setAttribute('aria-disabled', 'true'); M.message('Open this page from a parcel being handed over.'); return; }
    const parcel = await api('/parcels/' + id);
    text(track, 'Tracking ID: ' + v(parcel, 'trackingNumber'));
    if (v(parcel, 'status') !== 'Being Released') {
      submit.setAttribute('aria-disabled', 'true'); M.message('Report an issue during pickup, before confirming handover.'); return;
    }
    bind(submit, async () => {
      const selected = main.querySelector('input[name=issueType]:checked');
      if (!selected || !description.value.trim()) throw new Error('Select an issue type and provide a description.');
      const issue = await api('/issues', 'POST', { parcelId: Number(id), type: selected.value, description: description.value.trim() });
      location.href = 'c04-parcel-detail.html?id=' + id;
    });
    main.querySelectorAll('a[href="c04-parcel-detail.html"]').forEach(a => { a.href = 'c04-parcel-detail.html?id=' + id; });
  };

  page[12] = async () => {
    const lines = M.directParagraphs();
    text(lines[0], 'Student ID: ' + v(M.me, 'studentId')); text(lines[1], 'Email: ' + v(M.me, 'email'));
    bind(main.querySelector('button.btn'), M.passwordChange);
    button(controls(main), 'Edit Profile', () => modal('Profile', [['name', 'Name'], ['phone', 'Phone', 'text', null, false]], 'Save', async data => {
      await api('/me', 'PUT', { ...data, language: v(M.me, 'language') }); location.reload();
    }, { name: v(M.me, 'name'), phone: v(M.me, 'phone') || '' }));
  };
  page[13] = async () => {
    const labels = Array.from(main.querySelectorAll('label.check'));
    const codes = ['en', 'zh-CN'];
    labels.forEach((label, index) => {
      const checkbox = label.querySelector('input');
      checkbox.type = 'radio'; checkbox.name = 'language'; checkbox.value = codes[index]; checkbox.checked = v(M.me, 'language') === codes[index];
    });
    bind(main.querySelector('a.btn'), async () => {
      const language = main.querySelector('input[name=language]:checked')?.value;
      if (!language) throw new Error('Select a language.');
      await api('/me', 'PUT', { name: v(M.me, 'name'), phone: v(M.me, 'phone') || '', language }); location.href = 'c12-settings.html';
    });
  };
})(window.Mu88);
