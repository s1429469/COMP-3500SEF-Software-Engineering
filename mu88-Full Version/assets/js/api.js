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
  function textTpl(node, key, vars) {
    if (!node) return;
    node.dataset.muKey = key;
    if (vars) node.dataset.muVars = JSON.stringify(vars); else node.removeAttribute('data-mu-vars');
    text(node, tr(key, vars));
  }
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
    const node = el('button', label, parent, className); node.type = 'button'; bind(node, fn); return localize(node);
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
  function empty(parent, label = 'No records found.') { return localize(el('p', label, parent, 'mu-empty')); }
  function controls(parent) { return el('div', null, parent, 'mu-controls'); }
  function link(parent, label, file, id, className = 'btn') {
    const a = el('a', label, parent, className); a.href = file + (id == null ? '' : '?id=' + encodeURIComponent(id)); return localize(a);
  }
  function modal(title, fields, submit, handler, defaults = {}, onCancel) {
    const dialog = el('dialog', null, document.body, 'mu-dialog');
    localize(el('h2', title, dialog));
    const localStatus = el('p', '', dialog, 'mu-status'); localStatus.setAttribute('role', 'status');
    const form = el('form', null, dialog), inputs = {};
    let confirmed = false;
    fields.forEach(field => {
      const [name, label, type = 'text', options, required = true] = field;
      const wrapper = localize(el('label', label, form));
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
    const cancel = localize(el('button', 'Cancel', actions)); cancel.type = 'button'; cancel.onclick = () => dialog.close();
    const save = localize(el('button', submit, actions)); save.type = 'submit';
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
    localize(el('h2', title, dialog));
    const dl = el('dl', null, dialog);
    lines.forEach(([label, content]) => { localize(el('dt', label, dl)); el('dd', content == null ? '-' : content, dl); });
    const body = el('div', null, dialog);
    const actions = controls(dialog);
    const close = localize(el('button', 'Close', actions)); close.type = 'button'; close.onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.showModal();
    return { dialog, body, actions };
  }
  function table(parent, rows, columns, actions) {
    if (!rows.length) { empty(parent); return; }
    const wrap = el('div', null, parent, 'mu-table-scroll');
    const table = el('table', null, wrap, 'mu-data-table');
    const head = el('tr', null, el('thead', null, table));
    columns.forEach(([field, label]) => localize(el('th', label || field, head)));
    if (actions) localize(el('th', 'Actions', head));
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
  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url; s.onload = resolve; s.onerror = () => reject(new Error('Failed to load ' + url));
      document.head.appendChild(s);
    });
  }
  async function scanCode(container, formats, onSuccess) {
    await loadScript('/assets/js/zxing-library.min.js');
    await loadScript('/assets/js/zxing-browser.min.js');
    if (!window.isSecureContext) throw new Error('Camera needs HTTPS or localhost.');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Camera not supported in this browser.');
    container.replaceChildren();
    container.style.display = 'block';
    const video = el('video', null, container, 'mu-scan-video');
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.autoplay = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
    } catch (error) {
      video.remove();
      throw new Error(error.name === 'NotAllowedError' ? 'Camera permission denied.' : 'Camera unavailable.');
    }
    video.srcObject = stream;
    const hints = new Map();
    const barcodeFormats = formats.map(name => ZXing.BarcodeFormat[name]).filter(Boolean);
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, barcodeFormats);
    const reader = new ZXingBrowser.BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 200, delayBetweenScanSuccess: 500 });
    return reader.decodeFromStream(stream, video, (result, error, controls) => {
      if (!result) return;
      try { controls.stop(); } catch (e) {}
      stream.getTracks().forEach(t => t.stop());
      video.remove();
      onSuccess(result.getText());
    });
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

  /* ---------- UI i18n (EN / 简体 / 繁體), complements the auth.js helpers ---------- */
  const UI = {
    // navigation menu
    'Home': { cn: '首页', tw: '首頁' }, 'My Parcels': { cn: '我的包裹', tw: '我的包裹' },
    'Register Tracking': { cn: '登记运单', tw: '登記運單' }, 'Book Pickup': { cn: '预约取件', tw: '預約取件' },
    'Bookings': { cn: '预约', tw: '預約' }, 'History': { cn: '历史记录', tw: '歷史記錄' },
    'Notifications': { cn: '通知', tw: '通知' }, 'Settings': { cn: '设置', tw: '設定' },
    'Dashboard': { cn: '仪表盘', tw: '儀表板' }, 'Parcel Check-in': { cn: '包裹入库', tw: '包裹入庫' },
    'Manual Pickup': { cn: '手动取件', tw: '手動取件' }, 'Overdue': { cn: '逾期', tw: '逾期' },
    'Parcel Lookup': { cn: '包裹查询', tw: '包裹查詢' }, 'Issues': { cn: '问题处理', tw: '問題處理' },
    'Reports': { cn: '报表', tw: '報表' }, 'Logs': { cn: '日志', tw: '日誌' }, 'Summary': { cn: '汇总', tw: '匯總' },
    'Metrics': { cn: '指标', tw: '指標' }, 'Slots': { cn: '时段', tw: '時段' }, 'Shelves': { cn: '货架', tw: '貨架' },
    // page titles
    'Welcome back, Student': { cn: '欢迎回来，同学', tw: '歡迎回來，同學' },
    'Parcel Detail': { cn: '包裹详情', tw: '包裹詳情' }, 'Register Tracking Number': { cn: '登记运单号', tw: '登記運單號' },
    'Booking Confirmation': { cn: '预约确认', tw: '預約確認' }, 'QR Code for Pickup': { cn: '取件二维码', tw: '取件二維碼' },
    'Pickup History': { cn: '取件历史', tw: '取件歷史' }, 'Feedback / Issue Report': { cn: '反馈 / 问题报告', tw: '反饋 / 問題報告' },
    'Language Selection': { cn: '语言选择', tw: '語言選擇' }, 'Manage Booking': { cn: '管理预约', tw: '管理預約' },
    'Staff Dashboard': { cn: '员工仪表盘', tw: '員工儀表板' }, "Today's Booking": { cn: '今日预约', tw: '今日預約' },
    'QR Verification': { cn: '二维码验证', tw: '二維碼驗證' }, 'Overdue Parcels': { cn: '逾期包裹', tw: '逾期包裹' },
    'Issue Handling': { cn: '问题处理', tw: '問題處理' }, 'Reports & Logs': { cn: '报表与日志', tw: '報表與日誌' },
    'Audit Log': { cn: '审计日志', tw: '稽核日誌' }, 'Daily Summary': { cn: '每日汇总', tw: '每日匯總' },
    'Performance Metrics': { cn: '绩效指标', tw: '績效指標' }, 'Slot Management': { cn: '时段管理', tw: '時段管理' },
    'Shelf Management': { cn: '货架管理', tw: '貨架管理' },
    // field labels
    'Name': { cn: '姓名', tw: '姓名' }, 'Email': { cn: '邮箱', tw: '郵箱' }, 'Phone': { cn: '电话', tw: '電話' },
    'Language': { cn: '语言', tw: '語言' }, 'Password': { cn: '密码', tw: '密碼' },
    // common controls
    'Menu': { cn: '菜单', tw: '選單' }, 'Logout': { cn: '退出登录', tw: '登出' },
    'Save': { cn: '保存', tw: '儲存' }, 'Cancel': { cn: '取消', tw: '取消' }, 'Close': { cn: '关闭', tw: '關閉' },
    'OK': { cn: '确定', tw: '確定' }, 'Change Password': { cn: '修改密码', tw: '修改密碼' },
    'Save Changes': { cn: '保存更改', tw: '儲存更改' }, 'Save Change': { cn: '保存更改', tw: '儲存更改' },
    // dynamic controls
    'Details': { cn: '详情', tw: '詳情' }, 'Edit': { cn: '编辑', tw: '編輯' }, 'Disable': { cn: '停用', tw: '停用' },
    'Retire': { cn: '停用', tw: '停用' }, 'Refresh': { cn: '刷新', tw: '重新整理' }, 'Register': { cn: '注册', tw: '註冊' },
    'Confirm Handover': { cn: '确认交接', tw: '確認交接' }, 'Report Issue': { cn: '报告问题', tw: '報告問題' },
    'Edit Profile': { cn: '编辑资料', tw: '編輯資料' }, 'Move to Storage': { cn: '移入仓库', tw: '移入倉庫' },
    'Investigation Note': { cn: '调查记录', tw: '調查記錄' }, 'Record Communication': { cn: '记录沟通', tw: '記錄溝通' },
    'Accept Damaged Parcel': { cn: '接受损坏包裹', tw: '接受損壞包裹' }, 'Service Calendar': { cn: '服务日历', tw: '服務日曆' },
    'Create Staff Account': { cn: '创建员工账户', tw: '建立員工帳戶' },
    // table headers
    'ID': { cn: '编号', tw: '編號' }, 'Status': { cn: '状态', tw: '狀態' }, 'Parcels': { cn: '包裹数', tw: '包裹數' },
    'Tracking': { cn: '运单号', tw: '運單號' }, 'Shelf': { cn: '货架', tw: '貨架' }, 'Time': { cn: '时间', tw: '時間' },
    'Actor': { cn: '操作者', tw: '操作者' }, 'Parcel': { cn: '包裹', tw: '包裹' }, 'Action': { cn: '操作', tw: '操作' },
    'Note': { cn: '备注', tw: '備註' }, 'Before': { cn: '之前', tw: '之前' }, 'After': { cn: '之后', tw: '之後' },
    'Staff user': { cn: '员工', tw: '員工' }, 'Recorded actions': { cn: '记录操作数', tw: '記錄操作數' },
    'Actions': { cn: '操作', tw: '操作' }, 'Date': { cn: '日期', tw: '日期' }, 'Working day': { cn: '工作日', tw: '工作日' },
    'Storage location': { cn: '存放位置', tw: '存放位置' }, 'Staff number': { cn: '员工编号', tw: '員工編號' },
    'Progress / findings': { cn: '进展/调查结果', tw: '進展/調查結果' }, 'Evidence reference': { cn: '证据参考', tw: '證據參考' },
    'Record customer acceptance': { cn: '记录客户接受', tw: '記錄客戶接受' }, 'Move': { cn: '移动', tw: '移動' },
    // empty / feedback
    'No records found.': { cn: '未找到记录', tw: '未找到記錄' }, 'No issues found.': { cn: '未发现问题', tw: '未發現問題' },
    'No parcels registered yet.': { cn: '尚未登记包裹', tw: '尚未登記包裹' }, 'No notifications.': { cn: '暂无通知', tw: '暫無通知' },
    // customer home (C-02)
    'Your Parcel Dashboard': { cn: '你的包裹面板', tw: '你的包裹儀表板' },
    'My Parcels Overview': { cn: '我的包裹概览', tw: '我的包裹概覽' },
    'View All Parcels': { cn: '查看全部包裹', tw: '查看全部包裹' },
    'Upcoming Booking': { cn: '即将到来的预约', tw: '即將到來的預約' },
    'Quick Action': { cn: '快捷操作', tw: '快捷操作' },
    'Register your tracking number here': { cn: '在此登记你的运单号', tw: '在此登記你的運單號' },
    'View Notifications': { cn: '查看通知', tw: '查看通知' },
    'You have new notifications.': { cn: '你有新通知。', tw: '你有新通知。' },
    'Welcome back, {name}': { cn: '欢迎回来，{name}', tw: '歡迎回來，{name}' },
    'You have {count} parcels ready for pickup.': { cn: '你有 {count} 个包裹待取件。', tw: '你有 {count} 個包裹待取件。' },
    'Your next pickup slot: {time}': { cn: '你的下一个取件时段：{time}', tw: '你的下一個取件時段：{time}' },
    'No upcoming booking.': { cn: '暂无即将到来的预约。', tw: '暫無即將到來的預約。' },
    'Loading parcel overview...': { cn: '正在加载包裹概览...', tw: '正在載入包裹概覽...' },
    'Loading booking...': { cn: '正在加载预约...', tw: '正在載入預約...' },
    // customer pages (C-03 .. C-14) static text
    'View Parcel Details': { cn: '查看包裹详情', tw: '查看包裹詳情' },
    'Back to My Parcels': { cn: '返回我的包裹', tw: '返回我的包裹' },
    'Back to Home': { cn: '返回首页', tw: '返回首頁' },
    'Back to Booking Confirmation': { cn: '返回预约确认', tw: '返回預約確認' },
    'Enter tracking number': { cn: '输入运单号', tw: '輸入運單號' },
    'Parcel description': { cn: '包裹描述', tw: '包裹描述' },
    'Submit': { cn: '提交', tw: '提交' }, 'Submit Report': { cn: '提交报告', tw: '提交報告' },
    'Select parcel': { cn: '选择包裹', tw: '選擇包裹' },
    'Select date and time slot': { cn: '选择日期和时段', tw: '選擇日期和時段' },
    'Pickup date': { cn: '取件日期', tw: '取件日期' },
    'You can book today and the following 6 days.': { cn: '可预约今天及未来 6 天。', tw: '可預約今天及未來 6 天。' },
    'Choose time slot': { cn: '选择时段', tw: '選擇時段' },
    'Choose new time slot': { cn: '选择新时段', tw: '選擇新時段' },
    'No time slot selected yet.': { cn: '尚未选择时段。', tw: '尚未選擇時段。' },
    'Confirm Booking': { cn: '确认预约', tw: '確認預約' },
    'Not bookable yet': { cn: '暂不可预约', tw: '暫不可預約' },
    'Office hours: 09:00–20:00': { cn: '办公时间：09:00–20:00', tw: '辦公時間：09:00–20:00' },
    'View QR Code': { cn: '查看二维码', tw: '查看二維碼' },
    'Show this QR code to staff to collect your parcel.': { cn: '向员工出示此二维码以领取包裹。', tw: '向員工出示此二維碼以領取包裹。' },
    'Account Information': { cn: '账户信息', tw: '帳戶資訊' },
    'Select your current booking to cancel or change it.': { cn: '选择当前预约进行取消或修改。', tw: '選擇目前預約進行取消或修改。' },
    'You currently have no active booking.': { cn: '你当前没有进行中的预约。', tw: '你目前沒有進行中的預約。' },
    'Manage booking': { cn: '管理预约', tw: '管理預約' }, 'Cancel booking': { cn: '取消预约', tw: '取消預約' },
    'Reschedule': { cn: '改期', tw: '改期' }, 'Back': { cn: '返回', tw: '返回' },
    'Select issue type': { cn: '选择问题类型', tw: '選擇問題類型' }, 'Description': { cn: '描述', tw: '描述' },
    'Parcel damaged': { cn: '包裹损坏', tw: '包裹損壞' }, 'Parcel missing': { cn: '包裹丢失', tw: '包裹遺失' },
    'Wrong parcel': { cn: '拿错包裹', tw: '拿錯包裹' }, 'Other': { cn: '其他', tw: '其他' },
    'Choose your language': { cn: '选择你的语言', tw: '選擇你的語言' }, 'Unavailable': { cn: '不可用', tw: '不可用' },
    // dynamic field templates
    'Parcel #{id}': { cn: '包裹 #{id}', tw: '包裹 #{id}' },
    'Tracking ID: {no}': { cn: '运单号：{no}', tw: '運單號：{no}' },
    'Sender: {name}': { cn: '寄件人：{name}', tw: '寄件人：{name}' },
    'Arrival Date: {date}': { cn: '到达日期：{date}', tw: '到達日期：{date}' },
    'Status: {status}': { cn: '状态：{status}', tw: '狀態：{status}' },
    'Shelf: {shelf}': { cn: '货架：{shelf}', tw: '貨架：{shelf}' },
    'Recipient: {name}': { cn: '收件人：{name}', tw: '收件人：{name}' },
    'Collected Date: {date}': { cn: '取件日期：{date}', tw: '取件日期：{date}' },
    'Booking ID: {id}': { cn: '预约编号：{id}', tw: '預約編號：{id}' },
    'Pickup Time: {time}': { cn: '取件时间：{time}', tw: '取件時間：{time}' },
    'Student ID: {id}': { cn: '学号：{id}', tw: '學號：{id}' },
    'Email: {email}': { cn: '邮箱：{email}', tw: '郵箱：{email}' },
    'Selected: {slot}': { cn: '已选择：{slot}', tw: '已選擇：{slot}' },
    '{remaining} / {capacity} slots': { cn: '{remaining} / {capacity} 个名额', tw: '{remaining} / {capacity} 個名額' },
    'QR generation is not enabled.': { cn: '二维码生成未启用。', tw: '二維碼生成未啟用。' },
    'Use booking details and staff-assisted manual pickup.': { cn: '请使用预约信息和员工协助的手动取件。', tw: '請使用預約資訊和員工協助的手動取件。' },
    'QR Not Enabled': { cn: '二维码未启用', tw: '二維碼未啟用' },
    'Your selected parcels and time slot are held for five minutes.': { cn: '你选择的包裹和时段已为你保留五分钟。', tw: '你選擇的包裹和時段已為你保留五分鐘。' },
    'No QR code available.': { cn: '暂无可用二维码。', tw: '暫無可用二維碼。' }, 'QR Not Available': { cn: '二维码不可用', tw: '二維碼不可用' },
    'Unlock All Slots': { cn: '解锁全天时段', tw: '解鎖全天時段' },
    'Failed to load QR code.': { cn: '二维码加载失败。', tw: '二維碼載入失敗。' }
  };
  function storedLang() { try { return localStorage.getItem('mu88-lang') || ''; } catch (e) { return ''; } }
  function uiLang() { return storedLang() || 'en'; }
  function tr(key, vars) {
    if (!key) return key;
    const code = uiLang();
    let s = code === 'en' ? key : (UI[key] && UI[key][code] ? UI[key][code] : key);
    if (vars) Object.keys(vars).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }
  function setText(el, content) {
    if (el.childElementCount) {
      const t = Array.from(el.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (t) { t.textContent = ' ' + content + ' '; return; }
    }
    el.textContent = content;
  }
  function localize(node) {
    if (!node) return node;
    if (!node.childElementCount) {
      const raw = node.textContent.trim();
      if (!raw) return node;
      if (UI[raw]) { node.dataset.muKey = raw; node.textContent = tr(raw); return node; }
      if (/[:：]$/.test(raw)) {
        const core = raw.slice(0, -1);
        if (UI[core]) { node.dataset.muKey = raw; node.textContent = tr(core) + raw.slice(-1); }
      }
      return node;
    }
    // Has child elements (e.g. "View Notifications <span class=dot>"): translate only its leading text node.
    const t = Array.from(node.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (t) {
      const raw = t.textContent.trim();
      if (raw && UI[raw]) { node.dataset.muKey = raw; t.textContent = ' ' + tr(raw) + ' '; }
    }
    return node;
  }
  function applyUiLang() {
    const code = uiLang();
    const tags = 'h1,h2,h3,h4,h5,button,a,label,span,p,th,dt,dd,summary,legend,b,strong';
    // Re-translate already-tagged nodes so switching back to English restores the original text.
    document.querySelectorAll('[data-mu-key]').forEach(el => {
      const key = el.dataset.muKey;
      if (el.dataset.muVars !== undefined) {
        let vars;
        try { vars = JSON.parse(el.dataset.muVars); } catch (e) { vars = undefined; }
        setText(el, tr(key, vars));
        return;
      }
      const hasColon = /[:：]$/.test(key);
      const core = hasColon ? key.slice(0, -1) : key;
      const entry = UI[core];
      setText(el, (code === 'en' ? core : (entry && entry[code] ? entry[code] : core)) + (hasColon ? key.slice(-1) : ''));
    });
    // Tag and translate any remaining matching leaves (covers dynamically added text).
    document.querySelectorAll(tags).forEach(el => {
      if (el.hasAttribute('data-mu-key')) return;
      localize(el);
    });
  }
  function initLanguage() {
    if (!storedLang() && me) {
      const backend = value(me, 'language');
      const code = backend === 'zh-CN' ? 'cn' : backend === 'zh-TW' ? 'tw' : 'en';
      try { localStorage.setItem('mu88-lang', code); } catch (e) {}
    }
    document.addEventListener('change', event => {
      const sel = event.target;
      if (!sel || !sel.matches || !sel.matches('select[data-i18n-select]')) return;
      const code = sel.value;
      if (code !== 'en' && code !== 'cn' && code !== 'tw') return;
      try { localStorage.setItem('mu88-lang', code); } catch (e) {}
      applyUiLang();
      if (me) {
        const backend = code === 'cn' ? 'zh-CN' : code === 'tw' ? 'zh-TW' : 'en';
        api('/me', 'PUT', { name: value(me, 'name'), phone: value(me, 'phone') || '', language: backend })
          .then(updated => { me = updated; }).catch(() => {});
      }
    });
  }

  async function logout() {
    await api('/auth/logout', 'POST'); sessionStorage.removeItem(key); location.href = loginPage();
  }
  function menu() {
    const view = detail(tr('Menu'), []), grid = el('div', null, view.body, 'mu-menu');
    menuItems[role].forEach(([label, file]) => link(grid, tr(label), file, null, ''));
    button(view.actions, tr('Logout'), logout, '');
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
    tr, textTpl, loadScript, scanCode, pages: {}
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
    initLanguage();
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
    applyUiLang();
    document.documentElement.dataset.mu88Ready = 'true';
  });
})();
