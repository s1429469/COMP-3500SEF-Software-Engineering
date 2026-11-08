/* Original-page adapter. HTML files and existing controls are kept in place. */
(async function () {
  'use strict';
  if (window.Mu88) return;
  const parts = location.pathname.split('/').filter(Boolean);
  const role = parts[0];
  if (!['customer', 'staff', 'admin'].includes(role)) return;
  const page = parts[1] || '';
  const number = Number((page.match(/^[acs](\d+)/) || [])[1]);
  // Keep the previously requested static confirmation page unchanged.
  if (role === 'customer' && number === 7) return;
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  }
  const main = document.querySelector('main');
  const key = 'mu88-original-' + role;
  let token = sessionStorage.getItem(key) || '';
  let me = null;
  const query = new URLSearchParams(location.search);
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/assets/css/api.css'; document.head.appendChild(css);
  const status = document.createElement('p');
  status.className = 'mu-status'; status.setAttribute('role', 'status');
  const heading = main.querySelector('h1');
  (heading || main).insertAdjacentElement(heading ? 'afterend' : 'afterbegin', status);

  function el(tag, text, parent, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = String(text);
    if (className) node.className = className;
    if (parent) parent.appendChild(node);
    return node;
  }
  function value(row, field) {
    if (!row) return null;
    const name = Object.keys(row).find(k => k.toLowerCase() === field.toLowerCase());
    return name == null ? null : row[name];
  }
  function text(node, content) { if (node) node.textContent = content == null ? '-' : String(content); }
  function message(content, error = false, target = status) {
    target.textContent = content; target.dataset.error = String(error);
  }
  function loginPage() { return '/login.html'; }
  async function request(path, method = 'GET', body, multipart = false) {
    const response = await fetch('/api' + path, {
      method, cache: 'no-store',
      headers: { ...(multipart ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      ...(body == null ? {} : { body: multipart ? body : JSON.stringify(body) })
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 && number !== 1) {
        sessionStorage.removeItem(key); location.href = loginPage();
      }
      throw new Error(result.message || 'Request failed (' + response.status + ')');
    }
    return response;
  }
  async function api(path, method, body) { return (await request(path, method, body)).json(); }
  async function run(fn, target = status) {
    message('', false, target);
    try { await fn(); } catch (error) { message(error.message, true, target); }
  }
  function bind(node, fn) {
    if (!node) return;
    node.addEventListener('click', event => {
      event.preventDefault(); event.stopImmediatePropagation();
      if (node.dataset.busy === 'true') return;
      run(async () => {
        node.dataset.busy = 'true'; node.setAttribute('aria-busy', 'true');
        if (node.tagName === 'BUTTON') node.disabled = true;
        try { await fn(); } finally {
          node.dataset.busy = 'false'; node.removeAttribute('aria-busy');
          if (node.tagName === 'BUTTON') node.disabled = false;
        }
      });
    }, true);
  }
  function button(parent, label, fn, className = 'btn') {
    const node = el('button', label, parent, className); node.type = 'button'; bind(node, fn); return node;
  }
  function input(node, name, placeholder, maxLength) {
    node.name = name; node.setAttribute('aria-label', placeholder);
    if (maxLength) node.maxLength = maxLength;
    return node;
  }
  function enter(nodes, button) {
    nodes.forEach(node => node.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); button.click(); }
    }));
  }
  function directParagraphs() { return Array.from(main.children).filter(n => n.tagName === 'P' && n !== status); }
  function empty(parent, label = 'No records found.') { el('p', label, parent, 'mu-empty'); }
  function controls(parent) { return el('div', null, parent, 'mu-controls'); }
  function link(parent, label, file, id, className = 'btn') {
    const a = el('a', label, parent, className); a.href = file + (id == null ? '' : '?id=' + encodeURIComponent(id)); return a;
  }
  function modal(title, fields, submit, handler, defaults = {}, onCancel) {
    const dialog = el('dialog', null, document.body, 'mu-dialog');
    el('h2', title, dialog);
    const localStatus = el('p', '', dialog, 'mu-status'); localStatus.setAttribute('role', 'status');
    const form = el('form', null, dialog), inputs = {};
    let confirmed = false;
    fields.forEach(field => {
      const [name, label, type = 'text', options, required = true] = field;
      const wrapper = el('label', label, form);
      const node = el(type === 'select' ? 'select' : type === 'textarea' ? 'textarea' : 'input', null, wrapper);
      if (type === 'select') {
        (options || []).forEach(option => {
          const item = el('option', Array.isArray(option) ? option[1] : option, node);
          item.value = Array.isArray(option) ? option[0] : option;
        });
      } else if (type !== 'textarea') node.type = type;
      node.name = name; node.required = required && type !== 'checkbox';
      if (type === 'checkbox') node.checked = Boolean(defaults[name]);
      else if (type !== 'file') node.value = defaults[name] == null ? '' : defaults[name];
      if (type === 'number') { node.min = name === 'capacity' ? 0 : 1; node.step = 1; }
      if (type === 'password') { node.minLength = name === 'oldPassword' ? 1 : 8; node.maxLength = 128; }
      if (type === 'file') node.accept = 'image/png,image/jpeg';
      if (type === 'textarea') node.maxLength = 500;
      inputs[name] = node;
    });
    const actions = controls(form);
    const cancel = el('button', 'Cancel', actions); cancel.type = 'button'; cancel.onclick = () => dialog.close();
    const save = el('button', submit, actions); save.type = 'submit';
    form.addEventListener('submit', event => {
      event.preventDefault();
      run(async () => {
        if (!form.reportValidity()) return;
        const values = {};
        for (const [name, node] of Object.entries(inputs)) {
          values[name] = node.type === 'file' ? node.files[0] : node.type === 'checkbox' ? node.checked
            : node.type === 'number' ? Number(node.value) : node.value;
        }
        save.disabled = true;
        try {
          if (await handler(values) !== false) { confirmed = true; dialog.close(); }
        } finally { save.disabled = false; }
      }, localStatus);
    });
    dialog.addEventListener('close', () => {
      if (!confirmed && onCancel) run(onCancel);
      dialog.remove();
    }, { once: true });
    dialog.showModal();
    return { dialog, form, inputs, status: localStatus };
  }
  function detail(title, lines) {
    const dialog = el('dialog', null, document.body, 'mu-dialog');
    el('h2', title, dialog);
    const dl = el('dl', null, dialog);
    lines.forEach(([label, content]) => { el('dt', label, dl); el('dd', content == null ? '-' : content, dl); });
    const body = el('div', null, dialog);
    const actions = controls(dialog);
    const close = el('button', 'Close', actions); close.type = 'button'; close.onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.showModal();
    return { dialog, body, actions };
  }
  function table(parent, rows, columns, actions) {
    if (!rows.length) { empty(parent); return; }
    const wrap = el('div', null, parent, 'mu-table-scroll');
    const table = el('table', null, wrap, 'mu-data-table');
    const head = el('tr', null, el('thead', null, table));
    columns.forEach(([field, label]) => el('th', label || field, head));
    if (actions) el('th', 'Actions', head);
    const body = el('tbody', null, table);
    rows.forEach(row => {
      const tr = el('tr', null, body);
      columns.forEach(([field]) => el('td', value(row, field) == null ? '-' : value(row, field), tr));
      if (actions) actions(el('td', null, tr), row);
    });
  }
  async function download(path, name) {
    const response = await request(path);
    const url = URL.createObjectURL(await response.blob());
    const a = el('a', null, document.body); a.href = url; a.download = name; a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function dateToday(offset = 0) {
    const date = new Date(); date.setDate(date.getDate() + offset);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function stamp(value) { return value ? String(value).replace('T', ' ').slice(0, 19) : '-'; }
  function cardArea(selector) {
    const cards = Array.from(main.querySelectorAll(selector));
    const template = cards[0] ? cards[0].cloneNode(true) : el('div', null, null, selector.slice(1));
    const area = el('div');
    if (cards[0]) cards[0].before(area); else main.appendChild(area);
    cards.forEach(card => { if (card.parentElement !== area) card.remove(); });
    return { area, template };
  }
  function renderCards(area, template, rows, fill) {
    area.replaceChildren();
    if (!rows.length) { empty(area); return; }
    rows.forEach(row => {
      const card = template.cloneNode(true); fill(card, row); area.appendChild(card);
    });
  }
  const menuItems = {
    customer: [['Home', 'c02-home.html'], ['My Parcels', 'c03-my-parcels.html'], ['Register Tracking', 'c05-register-tracking.html'],
      ['Book Pickup', 'c06-book-pickup.html'], ['Bookings', 'c14-manage-booking.html'], ['History', 'c09-pickup-history.html'],
      ['Notifications', 'c10-notifications.html'], ['Settings', 'c12-settings.html']],
    staff: [['Dashboard', 's02-dashboard.html'], ['Parcel Check-in', 's03-parcel-intake.html'], ['Bookings', 's05-todays-bookings.html'],
      ['Manual Pickup', 's06-qr-verification.html'], ['Overdue', 's07-overdue-parcels.html'], ['Parcel Lookup', 's08-parcel-lookup.html'],
      ['Issues', 's09-issue-handling.html'], ['Settings', 's10-settings.html']],
    admin: [['Reports', 'a02-reports-logs.html'], ['Logs', 'a03-audit-log.html'], ['Summary', 'a04-daily-summary.html'],
      ['Metrics', 'a05-performance-metrics.html'], ['Slots', 'a06-slot-management.html'], ['Shelves', 'a07-shelf-management.html'], ['Settings', 'a08-settings.html']]
  };
  async function logout() {
    await api('/auth/logout', 'POST'); sessionStorage.removeItem(key); location.href = loginPage();
  }
  function menu() {
    const view = detail('Menu', []), grid = el('div', null, view.body, 'mu-menu');
    menuItems[role].forEach(([label, file]) => link(grid, label, file, null, ''));
    button(view.actions, 'Logout', logout, '');
  }
  async function showParcel(id) {
    const row = await api('/parcels/' + id);
    const view = detail('Parcel ' + id, [['Tracking', value(row, 'trackingNumber')], ['Status', value(row, 'status')],
      ['Shelf', value(row, 'location')], ['Customer', value(row, 'customerName')], ['Ready', stamp(value(row, 'readyAt'))],
      ['Storage', value(row, 'storageLocation')]]);
    table(view.body, row.history || [], [['createdAt', 'Time'], ['status', 'Status'], ['note', 'Note']]);
    return row;
  }
  async function showBooking(id) {
    const row = await api('/bookings/' + id);
    const openIssues = (await api('/issues')).filter(issue => value(issue, 'status') !== 'Closed');
    const blocked = new Set(openIssues.map(issue => String(value(issue, 'parcelId'))));
    const view = detail('Booking ' + id, [['Status', value(row, 'status')], ['Time', stamp(value(row, 'slotTime'))],
      ['Customer', value(row.customer, 'name')], ['Email', value(row.customer, 'email')]]);
    table(view.body, row.parcels || [], [['trackingNumber', 'Tracking'], ['status', 'Status'], ['location', 'Shelf']], (td, parcel) => {
      if (value(parcel, 'status') === 'Being Released' && !blocked.has(String(value(parcel, 'parcelId'))) && role !== 'admin') {
        button(td, 'Confirm Handover', async () => {
          await api('/bookings/' + id + '/handover', 'POST', { trackingNumber: value(parcel, 'trackingNumber') });
          view.dialog.close(); await showBooking(id);
        }, '');
        if (role === 'customer') link(td, 'Report Issue', 'c11-feedback.html', value(parcel, 'parcelId'), '');
      }
    });
    return row;
  }
  function passwordChange() {
    let changed = false;
    window.MU88.openChangePassword(null, () => {
      if (changed) { sessionStorage.removeItem(key); location.href = loginPage(); }
    });
    const backdrop = document.querySelector('.pw-modal').parentElement;
    const current = backdrop.querySelector('#pw-cur'), next = backdrop.querySelector('#pw-new');
    const confirm = backdrop.querySelector('#pw-confirm'), save = backdrop.querySelector('[data-act=save]');
    save.addEventListener('click', event => {
      event.preventDefault(); event.stopImmediatePropagation();
      if (save.disabled) return;
      let invalid = false;
      for (const field of [current, next, confirm]) {
        window.MU88.clearFieldError(field);
        if (!field.value.trim()) { window.MU88.setFieldError(field, 'empty'); invalid = true; }
      }
      if (next.value.length < 8) { window.MU88.setFieldError(next, 'pwShort'); invalid = true; }
      if (next.value !== confirm.value) { window.MU88.setFieldError(confirm, 'pwMismatch'); invalid = true; }
      if (invalid) return;
      save.disabled = true;
      api('/me/password', 'PUT', { oldPassword: current.value, newPassword: next.value }).then(() => {
        changed = true; text(backdrop.querySelector('h2'), window.MU88.t('pwChanged'));
        const cancel = backdrop.querySelector('[data-act=cancel]');
        text(cancel, window.MU88.t('ok')); save.remove();
        current.disabled = next.disabled = confirm.disabled = true;
      }).catch(error => {
        text(backdrop.querySelector('.modal-sub'), error.message); save.disabled = false;
      });
    }, true);
  }
  const M = window.Mu88 = {
    role, page, number, main, query, status, get me() { return me; }, set me(row) { me = row; },
    el, value, text, api, request, run, bind, button, input, enter, directParagraphs, empty, controls, link,
    modal, detail, table, download, dateToday, stamp, cardArea, renderCards, message, showParcel, showBooking, passwordChange,
    pages: {}
  };
  async function login() {
    const email = input(main.querySelector('input[type=email]'), 'email', 'Email', 100);
    const password = input(main.querySelector('input[type=password]'), 'password', 'Password', 128);
    password.autocomplete = 'current-password'; email.autocomplete = 'username';
    const loginButton = main.querySelector('a[href]');
    bind(loginButton, async () => {
      if (!email.value || !email.checkValidity() || !password.value) throw new Error('Enter a valid email and password.');
      const browser = navigator.language || 'en';
      const language = /^zh.*(TW|HK|Hant)/i.test(browser) ? 'zh-TW' : /^zh/i.test(browser) ? 'zh-CN' : 'en';
      const result = await api('/auth/login', 'POST', { email: email.value, password: password.value, language });
      if (value(result.user, 'role') !== role.toUpperCase()) {
        const old = token; token = result.token;
        await api('/auth/logout', 'POST'); token = old;
        throw new Error('Use the login page for your account role.');
      }
      token = result.token; sessionStorage.setItem(key, token);
      location.href = { customer: 'c02-home.html', staff: 's02-dashboard.html', admin: 'a02-reports-logs.html' }[role];
    });
    enter([email, password], loginButton);
    if (role === 'customer') {
      const actions = controls(main);
      button(actions, 'Register', () => {
        modal('Email Verification', [['email', 'Email', 'email']], 'Send Code', async data => {
          await api('/auth/code', 'POST', data);
          modal('Register Account', [['email', 'Email', 'email'], ['code', 'Email verification code'], ['name', 'Name'],
            ['studentId', 'Student ID'], ['password', 'Password', 'password']], 'Register', async registration => {
            await api('/auth/register', 'POST', registration); message('Registration complete. You can log in now.');
          }, { email: data.email });
        });
      });
    }
  }
  await run(async () => {
    if (number === 1) return login();
    if (!token) { location.replace(loginPage()); return; }
    me = await api('/me');
    if (value(me, 'role') !== role.toUpperCase()) throw new Error('Wrong account role.');
    bind(main.querySelector('.logout-link'), logout);
    const menuLink = document.querySelector('.menu-link');
    if (menuLink && !document.querySelector('.menu-drop')) bind(menuLink, menu);
    await new Promise((resolve, reject) => {
      const script = el('script', null, document.head);
      script.src = '/assets/js/' + role + '-api.js'; script.onload = resolve; script.onerror = () => reject(new Error('Page adapter could not load.'));
    });
    await new Promise((resolve, reject) => {
      const script = el('script', null, document.head);
      script.src = '/assets/js/frontend-update.js'; script.onload = resolve;
      script.onerror = () => reject(new Error('Updated page adapter could not load.'));
    });
    if (!M.pages[number]) throw new Error('This page is not connected yet.');
    await M.pages[number]();
    document.documentElement.dataset.mu88Ready = 'true';
  });
})();
