(function () {
  'use strict';
  const root = new URL('../../', document.currentScript.src);
  const auth = window.MU88Auth;
  const i18n = window.MU88I18n;
  // 依index.html導到login.html
  const url = path => new URL(path, root).href;
  const path = location.pathname.replace(/\\/g, '/');
  const role = path.match(/\/(customer|staff|admin)\/[^/]+$/)?.[1];
  const user = auth.current();
  // This is a navigation guard for the static prototype, not server authorization.
  if (role && !user) { location.replace(url('login.html')); return; }
  if (role && user.role !== role) { location.replace(url(auth.routes[user.role])); return; }
  // Re-check when a logged-out page is restored from the browser's back/forward cache.
  window.addEventListener('pageshow', event => {
    if (event.persisted && role) location.reload();
  });
  window.addEventListener('storage', event => {
    if (role && (event.key === 'mu88.accounts.v1' || event.key === null) && !auth.current()) location.replace(url('login.html'));
  });

  // 在指定元素顯示經翻譯的狀態訊息
  function message(element, key, success = false) {
    element.dataset.i18n = key;
    element.textContent = i18n.t(key);
    element.classList.toggle('success', success);
  }
  // 將帳戶或 OTP 錯誤代碼轉為畫面提示
  function errorMessage(element, error) {
    const key = /^(auth|password|otp)\./.test(error.message) ? error.message : 'auth.unavailable';
    message(element, key);
  }
  // 將按鈕設為處理中狀態，避免重複操作
  function busy(button, value, label) {
    button.disabled = value;
    button.dataset.i18n = value ? 'Working…' : label;
    button.textContent = i18n.t(button.dataset.i18n);
  }
  // 語言轉換選擇欄
  function makeLanguageControl() {
    const label = document.createElement('label');
    label.className = 'language-control';
    label.innerHTML = '<span>Language</span><select data-language-select aria-label="Language"><option value="en">English</option><option value="zh-Hant">繁體中文</option><option value="zh-Hans">简体中文</option></select>';
    return label;
  }
  // 建立內頁向上展開的語言選單，主要針對手機頁面，避免超出屏幕範圍
  function makeUpwardLanguageControl() {
    const control = document.createElement('div');
    control.className = 'language-control language-dropdown';
    control.innerHTML = '<span>Language</span><div class="language-dropdown-wrap"><button class="language-dropdown-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="page-language-options"><span data-language-current data-no-i18n></span><span aria-hidden="true">▴</span></button><div class="language-dropdown-menu" id="page-language-options" role="listbox" aria-label="Language" hidden><button type="button" role="option" data-language-option="en" data-no-i18n>English</button><button type="button" role="option" data-language-option="zh-Hant" data-no-i18n>繁體中文</button><button type="button" role="option" data-language-option="zh-Hans" data-no-i18n>简体中文</button></div></div>';
    return control;
  }

  function makeLink(text, target) {
    const link = document.createElement('a');
    link.href = url(target);
    link.textContent = text;
    return link;
  }
  // Menu and toolbar for logged-in users, with logout handling
  function setupNavigation() {
    if (role === 'customer') {
      const original = document.querySelector('.menu-link');
      if (!original) return;
      const container = document.createElement('div');
      container.className = 'customer-menu';
      container.innerHTML = '<button class="menu-link menu-toggle" type="button" aria-expanded="false" aria-controls="customer-navigation"><span>Menu</span><span aria-hidden="true"> ▾</span></button><nav class="menu-panel" id="customer-navigation" aria-label="Menu" hidden></nav>';
      const button = container.querySelector('button');
      const nav = container.querySelector('nav');
      [
        ['Settings', 'c12-settings.html'], ['Home', 'c02-home.html'], ['Notifications', 'c10-notifications.html'], ['Book Pickup', 'c06-book-pickup.html'],
        ['QR Code Display', 'c08-qr-code.html'], ['Pickup History', 'c09-pickup-history.html'], ['Feedback', 'c11-feedback.html']
      ].forEach(([label, file]) => {
        const link = makeLink(label, 'customer/' + file);
        if (file === 'c10-notifications.html') link.dataset.notificationLink = '';
        if (path.endsWith('/' + file)) link.setAttribute('aria-current', 'page');
        nav.append(link);
      });
      original.replaceWith(container);
      
      function toggle(open, focus = false) {
        nav.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        if (focus) (open ? nav.querySelector('a') : button).focus();
      }
      button.addEventListener('click', () => toggle(nav.hidden));
      button.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown') { event.preventDefault(); toggle(true, true); }
      });
      document.addEventListener('click', event => { if (!container.contains(event.target)) toggle(false); });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !nav.hidden) { event.preventDefault(); toggle(false, true); }
      });
      container.addEventListener('focusout', event => { if (!container.contains(event.relatedTarget)) toggle(false); });
    } else if (role) {
      const toolbar = document.createElement('header');
      toolbar.className = 'account-toolbar';
      toolbar.append(makeLink('Settings', role === 'staff' ? 'staff/s10-settings.html' : 'admin/a08-settings.html'));
      const logout = makeLink('Logout', 'login.html');
      logout.dataset.logout = '';
      toolbar.append(logout);
      document.querySelector('.app').prepend(toolbar);
    }
    document.querySelectorAll('a[href$="01-login.html"], [data-logout]').forEach(link => {
      link.href = url('login.html');
      link.addEventListener('click', event => {
        event.preventDefault();
        auth.logout();
        location.assign(url('login.html'));
      });
    });
  }
  // 連接登入、註冊、OTP 輸入及重發表單與 auth.js。
  function setupAuthForms() {
    const login = document.querySelector('#login-form');
    const registration = document.querySelector('#register-form');
    const status = document.querySelector('#auth-message');
    if (login) {
      if (new URLSearchParams(location.search).get('registered') === '1') message(status, 'auth.created', true);
      login.addEventListener('submit', async event => {
        event.preventDefault();
        const button = login.querySelector('[type=submit]');
        busy(button, true, 'Login');
        try {
          const data = new FormData(login);
          const account = await auth.login(data.get('email'), data.get('password'));
          location.assign(url(auth.routes[account.role]));
        } catch (error) { errorMessage(status, error); }
        finally { busy(button, false, 'Login'); }
      });
    }
    if (registration) {
      const otpDialog = document.querySelector('#otp-dialog');
      const otpForm = document.querySelector('#otp-form');
      const otpStatus = document.querySelector('#otp-message');
      const resend = document.querySelector('[data-resend-otp]');
      let otpTimer;
      // 顯示示範 OTP 視窗、電郵和重發倒數。
      function showOtp(state) {
        document.querySelector('[data-otp-email]').textContent = state.email;
        document.querySelector('[data-demo-otp]').textContent = state.demoCode;
        otpForm.reset();
        message(otpStatus, '');
        clearInterval(otpTimer);
        // 更新所在功能的日期或倒數顯示。
        const update = () => {
          const seconds = Math.max(0, Math.ceil((state.resendAt - Date.now()) / 1000));
          resend.disabled = seconds > 0;
          resend.textContent = seconds ? i18n.t('Resend code in') + ' ' + seconds + 's' : i18n.t('Resend code');
        };
        update();
        otpTimer = setInterval(update, 1000);
        if (!otpDialog.open) otpDialog.showModal();
      }
      registration.addEventListener('submit', async event => {
        event.preventDefault();
        const button = registration.querySelector('[type=submit]');
        busy(button, true, 'Register');
        try { showOtp(await auth.beginRegistration(Object.fromEntries(new FormData(registration)))); }
        catch (error) { errorMessage(status, error); }
        finally { busy(button, false, 'Register'); }
      });
      otpForm.addEventListener('submit', async event => {
        event.preventDefault();
        const button = otpForm.querySelector('[type=submit]');
        busy(button, true, 'Verify and Register');
        try {
          await auth.verifyRegistrationOtp(new FormData(otpForm).get('otp').trim());
          clearInterval(otpTimer);
          location.assign(url('login.html?registered=1'));
        } catch (error) { errorMessage(otpStatus, error); }
        finally { busy(button, false, 'Verify and Register'); }
      });
      resend.addEventListener('click', () => {
        try { showOtp(auth.resendRegistrationOtp()); }
        catch (error) { errorMessage(otpStatus, error); }
      });
      document.querySelector('[data-cancel-otp]').addEventListener('click', () => otpDialog.close());
      otpDialog.addEventListener('close', () => { clearInterval(otpTimer); registration.querySelector('[type=submit]').focus(); });
    }
  }
  // 建立修改密碼彈窗，及表單驗證、提交和狀態提示。
  function setupPasswordDialog() {
    const trigger = document.querySelector('[data-change-password]');
    if (!trigger) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'password-dialog';
    dialog.setAttribute('aria-labelledby', 'password-title');
    dialog.innerHTML = '<h2 id="password-title">Change Password</h2><form class="account-form" id="password-form">' +
      '<label for="old-password">Current password</label><input id="old-password" name="oldPassword" type="password" autocomplete="current-password" required autofocus>' +
      '<label for="new-password">New password</label><input id="new-password" name="password" type="password" autocomplete="new-password" minlength="8" required aria-describedby="new-password-hint">' +
      '<p id="new-password-hint" class="field-hint">At least 8 characters.</p>' +
      '<label for="confirm-password">Confirm new password</label><input id="confirm-password" name="confirmation" type="password" autocomplete="new-password" minlength="8" required>' +
      '<p id="password-message" class="form-message" role="status" aria-live="polite"></p><div class="dialog-actions"><button class="btn" type="button" data-cancel>Cancel</button><button class="btn green" type="submit">Save Password</button></div></form>';
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const status = dialog.querySelector('#password-message');
    const result = document.createElement('p');
    result.className = 'form-message settings-message';
    result.setAttribute('role', 'status');
    trigger.after(result);
    trigger.addEventListener('click', () => {
      form.reset();
      message(status, '');
      message(result, '');
      dialog.showModal();
    });
    dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { form.reset(); trigger.focus(); });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      const cancel = form.querySelector('[data-cancel]');
      busy(submit, true, 'Save Password');
      cancel.disabled = true;
      // 提交修改密碼期間阻止關閉彈窗
      const preventClose = event => event.preventDefault();
      dialog.addEventListener('cancel', preventClose);
      try {
        const data = new FormData(form);
        await auth.changePassword(data.get('oldPassword'), data.get('password'), data.get('confirmation'));
        dialog.close();
        message(result, 'password.changed', true);
      } catch (error) { errorMessage(status, error); }
      finally { busy(submit, false, 'Save Password'); cancel.disabled = false; dialog.removeEventListener('cancel', preventClose); }
    });
  }
  // login頁面的的登錄密碼
  function setupAccountInfo() {
    if (!user) return;
    document.querySelectorAll('[data-account]').forEach(element => {
      const value = user[element.dataset.account] || '—';
      if (element.tagName === 'INPUT') element.value = value;
      else element.textContent = value;
      element.dataset.noI18n = '';
    });
  }
  // 設定語言選單及語言偏好的轉換
  function setupLanguages() {
    const languageForm = document.querySelector('#language-form');
    if (languageForm) {
      languageForm.querySelector('[value="' + i18n.language + '"]').checked = true;
      languageForm.addEventListener('submit', event => {
        event.preventDefault();
        try {
          i18n.setLanguage(new FormData(languageForm).get('language'));
          location.assign(url('customer/c12-settings.html'));
        } catch (error) { errorMessage(languageForm.querySelector('[role=status]'), error); }
      });
    }
    if (role) {
      const existing = document.querySelector('[data-settings-language]');
      if (existing) existing.replaceWith(makeLanguageControl());
      // The page-level selector remains at the bottom and opens upward so it stays in view.
      const bar = document.createElement('div');
      bar.className = 'page-language';
      bar.append(makeUpwardLanguageControl());
      document.querySelector('.app').append(bar);
    }
    const names = { en: 'English', 'zh-Hant': '繁體中文', 'zh-Hans': '简体中文' };
    const custom = document.querySelector('.language-dropdown');
    const customTrigger = custom?.querySelector('.language-dropdown-trigger');
    const customMenu = custom?.querySelector('.language-dropdown-menu');
    const customOptions = custom ? [...custom.querySelectorAll('[data-language-option]')] : [];
    // 同步語言選單的選中狀態。
    function updateControls() {
      document.querySelectorAll('[data-language-select]').forEach(select => { select.value = i18n.language; });
      if (languageForm) languageForm.querySelector('[value="' + i18n.language + '"]').checked = true;
      if (custom) {
        custom.querySelector('[data-language-current]').textContent = names[i18n.language];
        customOptions.forEach(option => option.setAttribute('aria-selected', String(option.dataset.languageOption === i18n.language)));
      }
    }
    // 保存選定語言並更新畫面提示。
    function setLanguage(value, statusParent) {
      try {
        i18n.setLanguage(value);
        updateControls();
        document.dispatchEvent(new CustomEvent('mu88:languagechange'));
      } catch {
        updateControls();
        let status = statusParent.querySelector('[role=status]');
        if (!status) { status = document.createElement('span'); status.setAttribute('role', 'status'); statusParent.append(status); }
        message(status, 'auth.unavailable');
      }
    }
    document.querySelectorAll('[data-language-select]').forEach(select => {
      select.addEventListener('change', () => setLanguage(select.value, select.parentElement));
    });
    // 關閉自訂語言選單並按需要恢復焦點。
    function closeCustom(focus = false) {
      if (!customMenu) return;
      customMenu.hidden = true;
      customTrigger.setAttribute('aria-expanded', 'false');
      if (focus) customTrigger.focus();
    }
    // 開啟自訂語言選單並按需要移動焦點。
    function openCustom(focusCurrent = false) {
      customMenu.hidden = false;
      customTrigger.setAttribute('aria-expanded', 'true');
      if (focusCurrent) (customOptions.find(option => option.dataset.languageOption === i18n.language) || customOptions[0]).focus();
    }
    if (custom) {
      customTrigger.addEventListener('click', () => customMenu.hidden ? openCustom(false) : closeCustom(false));
      customTrigger.addEventListener('keydown', event => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); openCustom(true); }
      });
      customOptions.forEach((option, index) => {
        option.addEventListener('click', () => { setLanguage(option.dataset.languageOption, custom); closeCustom(true); });
        option.addEventListener('keydown', event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            customOptions[(index + step + customOptions.length) % customOptions.length].focus();
          } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            customOptions[event.key === 'Home' ? 0 : customOptions.length - 1].focus();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            closeCustom(true);
          }
        });
      });
      document.addEventListener('click', event => { if (!custom.contains(event.target)) closeCustom(false); });
      document.addEventListener('keydown', event => { if (event.key === 'Escape' && !customMenu.hidden) closeCustom(true); });
    }
    updateControls();
  }
  // 設定必填、格式及欄位群組的前端驗證。





  function setupValidation() {
    const fields = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([readonly]), textarea')];
    fields.forEach((field, index) => {
      if (!field.id) field.id = 'required-field-' + index;
      if (!field.labels?.length && !field.hasAttribute('aria-label')) field.setAttribute('aria-label', field.placeholder || 'Description:');
      const hint = document.createElement('p');
      hint.id = field.id + '-error';
      hint.className = 'field-error';
      hint.setAttribute('aria-live', 'polite');
      field.after(hint);
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '));
      field.addEventListener('blur', () => validateField(field));
      field.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
      });
      field.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !field.form && !validateField(field)) event.preventDefault();
      });
    });
    // 檢查inputbox並顯示錯誤。
    function validateField(field) {
      let key = '';
      const value = field.value.trim();
      if (!value && field.required) key = 'validation.required';
      else if (field.type === 'email' && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim()) || field.validity.typeMismatch)) key = 'validation.email';
      else if (field.minLength > 0 && field.value.length < field.minLength) key = 'password.short';
      else if (field.matches('[data-shelf-location]') && value && !validShelfLocation(value)) key = 'validation.shelf';
      field.setCustomValidity(key ? i18n.t(key) : '');
      field.setAttribute('aria-invalid', String(Boolean(key)));
      message(document.getElementById(field.id + '-error'), key);
      return !key;
    }
    // 依次檢查一組欄位並聚焦首個錯誤。
    function validateGroup(group) {
      const invalid = group.filter(field => !validateField(field));
      if (invalid.length) invalid[0].focus();
      return !invalid.length;
    }
    document.querySelectorAll('form').forEach(form => {
      const group = fields.filter(field => field.form === form);
      if (!group.length) return;
      form.noValidate = true;
      form.addEventListener('reset', () => {
        group.forEach(field => {
          field.setCustomValidity('');
          field.removeAttribute('aria-invalid');
          message(document.getElementById(field.id + '-error'), '');
        });
      });
      form.addEventListener('submit', event => {
        if (!validateGroup(group)) { event.preventDefault(); event.stopImmediatePropagation(); }
      }, true);
    });
    document.querySelectorAll('[data-validate]').forEach(button => {
      button.addEventListener('click', event => {
        const group = [...document.querySelectorAll(button.dataset.validate)];
        if (!validateGroup(group)) { event.preventDefault(); event.stopImmediatePropagation(); }
      }, true);
    });
  }

  const shelfStorageKey = 'mu88.shelf.config.v1';
  const defaultShelfConfig = { columns: 6, rows: 5, occupied: ['A-01', 'C-03', 'F-05'] };
  // 讀取本機貨架配置，無資料時使用預設配置。
  function readShelfConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(shelfStorageKey) || 'null');
      const columns = Math.min(26, Math.max(1, Number(saved?.columns) || defaultShelfConfig.columns));
      const rows = Math.min(9, Math.max(1, Number(saved?.rows) || defaultShelfConfig.rows));
      const occupied = Array.isArray(saved?.occupied) ? saved.occupied : defaultShelfConfig.occupied;
      return { columns, rows, occupied: occupied.filter(location => shelfWithinRange(location, columns, rows)) };
    } catch { return { ...defaultShelfConfig, occupied: [...defaultShelfConfig.occupied] }; }
  }
  // 把示範貨架配置存到 localStorage。
  function writeShelfConfig(config) {
    localStorage.setItem(shelfStorageKey, JSON.stringify(config));
  }
  // 檢查貨架編號是否落在目前欄列範圍內。貨架編號 A-Z.1-9
  function shelfWithinRange(location, columns, rows) {
    const match = /^([A-Z])-0([1-9])$/.exec(String(location).toUpperCase());
    return Boolean(match && match[1].charCodeAt(0) - 64 <= columns && Number(match[2]) <= rows);
  }
  // 依目前配置驗證貨架位置。
  function validShelfLocation(value) {
    const config = readShelfConfig();
    return shelfWithinRange(value, config.columns, config.rows);
  }
  // 由欄與列產生 A-01 格式的貨架編號。
  function shelfLocation(column, row) {
    return String.fromCharCode(64 + column) + '-' + String(row).padStart(2, '0');
  }
  // 按配置繪製可用或已佔用的貨架格。
  function renderShelfGrid(container, admin = false) {
    const config = readShelfConfig();
    container.replaceChildren();
    container.style.setProperty('--shelf-columns', config.columns);
    const corner = document.createElement('span');
    corner.className = 'shelf-axis corner';
    corner.setAttribute('aria-hidden', 'true');
    container.append(corner);
    for (let column = 1; column <= config.columns; column++) {
      const label = document.createElement('span');
      label.className = 'shelf-axis';
      label.textContent = String.fromCharCode(64 + column);
      container.append(label);
    }
    for (let row = 1; row <= config.rows; row++) {
      const label = document.createElement('span');
      label.className = 'shelf-axis';
      label.textContent = String(row);
      container.append(label);
      for (let column = 1; column <= config.columns; column++) {
        const location = shelfLocation(column, row);
        const occupied = config.occupied.includes(location);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'shelf-seat ' + (occupied ? 'occupied' : 'available');
        button.dataset.shelf = location;
        button.textContent = location;
        button.setAttribute('aria-label', location + ': ' + i18n.t(occupied ? 'Occupied' : 'Available'));
        button.setAttribute('aria-pressed', 'false');
        if (!admin && occupied) button.disabled = true;
        if (admin) button.addEventListener('click', () => {
          const next = readShelfConfig();
          next.occupied = next.occupied.includes(location) ? next.occupied.filter(item => item !== location) : [...next.occupied, location];
          writeShelfConfig(next);
          renderShelfGrid(container, true);
        });
        container.append(button);
      }
    }
  }
  // 讓職員點選貨架並回填、驗證輸入欄。
  function setupShelfPickers() {
    document.querySelectorAll('[data-shelf-picker]').forEach(container => {
      renderShelfGrid(container);
      const input = document.querySelector('[data-shelf-location]');
      if (!input) return;
      container.addEventListener('click', event => {
        const button = event.target.closest('.shelf-seat.available');
        if (!button) return;
        input.value = button.dataset.shelf;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        container.querySelectorAll('.shelf-seat').forEach(item => item.classList.toggle('selected', item === button));
        container.querySelectorAll('.shelf-seat').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      });
      input.addEventListener('blur', () => { input.value = input.value.trim().toUpperCase(); });
      input.addEventListener('input', () => {
        const value = input.value.trim().toUpperCase();
        container.querySelectorAll('.shelf-seat').forEach(item => {
          const selected = item.dataset.shelf === value;
          item.classList.toggle('selected', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
      });
    });
  }
  // 讓管理員調整本機貨架欄列與示範佔用狀態。
  function setupShelfAdmin() {
    const form = document.querySelector('#shelf-config-form');
    const grid = document.querySelector('[data-shelf-admin-grid]');
    if (!form || !grid) return;
    const columns = form.querySelector('#shelf-columns');
    const rows = form.querySelector('#shelf-rows');
    for (let value = 1; value <= 26; value++) columns.add(new Option('A–' + String.fromCharCode(64 + value), String(value)));
    for (let value = 1; value <= 9; value++) rows.add(new Option('1–' + value, String(value)));
    const config = readShelfConfig();
    columns.value = String(config.columns);
    rows.value = String(config.rows);
    renderShelfGrid(grid, true);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const current = readShelfConfig();
      const next = { columns: Number(columns.value), rows: Number(rows.value), occupied: current.occupied };
      next.occupied = next.occupied.filter(location => shelfWithinRange(location, next.columns, next.rows));
      writeShelfConfig(next);
      renderShelfGrid(grid, true);
      message(document.querySelector('[data-shelf-config-message]'), 'Shelf layout updated.', true);
    });
  }
  // admin選擇摘要日期
  function setupDailySummaryDate() {
    const input = document.querySelector('#summary-date');
    const label = document.querySelector('[data-summary-date-label]');
    if (!input || !label) return;
    const now = new Date();
    input.value = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    // 更新所在功能的日期或倒數顯示。
    const update = () => {
      const date = new Date(input.value + 'T00:00:00');
      label.textContent = input.value ? i18n.t('Summary for:') + ' ' + new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' }).format(date) : '';
    };
    input.addEventListener('change', update);
    document.addEventListener('mu88:languagechange', update);
    update();
  }
  // 按電郵產生本機通知資料的儲存鍵。
  function notificationStorageKey(email = user?.email) { return 'mu88.notifications.v1.' + email; }
  // 建立通知頁的初始示範資料。
  function defaultNotifications() {
    return [
      { id: 'ready-1', title: 'Ready for Pickup', detail: 'Your parcel TP2026001 is ready for collection.', createdAt: Date.now() - 3600000, read: false },
      { id: 'reminder-1', title: 'Booking Reminder', detail: 'Reminder for your upcoming pickup slot.', createdAt: Date.now() - 7200000, read: false },
      { id: 'arrived-1', title: 'Parcel Arrived', detail: 'Parcel TP2026002 arrived at the station.', createdAt: Date.now() - 10800000, read: false }
    ];
  }
  // 讀取指定帳戶在本機儲存的通知。
  function readNotifications(email = user?.email) {
    if (!email) return [];
    try {
      const saved = JSON.parse(localStorage.getItem(notificationStorageKey(email)) || 'null');
      if (Array.isArray(saved)) return saved;
    } catch { /* Initialize demo notifications. */ }
    const initial = defaultNotifications();
    localStorage.setItem(notificationStorageKey(email), JSON.stringify(initial));
    return initial;
  }
  // 將通知清單寫入本機儲存。
  function writeNotifications(items, email = user?.email) {
    if (email) localStorage.setItem(notificationStorageKey(email), JSON.stringify(items));
  }
  // 加入一則前端通知；此處不會發送電郵。
  function pushNotification(title, detail, email = user?.email) {
    const items = readNotifications(email);
    items.unshift({ id: crypto.randomUUID?.() || String(Date.now()), title, detail, createdAt: Date.now(), read: false });
    writeNotifications(items, email);
  }
  // 顯示通知及未讀狀態，並在查看後標為已讀。
  function setupNotifications() {
    if (role !== 'customer' || !user) return;
    const items = readNotifications();
    const list = document.querySelector('[data-notification-list]');
    if (list) {
      list.replaceChildren();
      items.forEach(item => {
        const article = document.createElement('article');
        article.className = 'notification-card' + (item.read ? '' : ' unread');
        const title = document.createElement('h2');
        title.textContent = i18n.t(item.title);
        const detail = document.createElement('p');
        detail.textContent = item.detail;
        const time = document.createElement('time');
        time.dateTime = new Date(item.createdAt).toISOString();
        time.textContent = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt));
        article.append(title, detail, time);
        list.append(article);
      });
      document.querySelector('[data-notification-empty]').hidden = items.length > 0;
    }
    const unread = items.filter(item => !item.read).length;
    document.querySelectorAll('[data-notification-link]').forEach(link => {
      if (!unread) return;
      const dot = document.createElement('span');
      dot.className = 'notification-dot';
      dot.setAttribute('aria-label', i18n.t('Unread notifications'));
      link.append(dot);
    });
    document.querySelectorAll('[data-notification-badge]').forEach(dot => { dot.hidden = !unread; });
    const summary = document.querySelector('[data-notification-summary]');
    if (summary) {
      summary.dataset.i18n = unread ? 'You have new notifications.' : 'You have no unread notifications.';
      summary.textContent = i18n.t(summary.dataset.i18n);
    }
    if (path.endsWith('/c10-notifications.html') && unread) writeNotifications(items.map(item => ({ ...item, read: true })));
  }
  const bookingStorageKey = 'mu88.booking.current.v1';
  const bookingHistoryKey = 'mu88.booking.history.v1';
  const slotStorageKey = 'mu88.slots.v1';
  const defaultBookingCapacity = 50;
  const bookingStartMinutes = 9 * 60;
  const bookingEndMinutes = 20 * 60;
  const bookingSlotMinutes = 15;
  // 讀取目前瀏覽器保存的示範預約。
  function readBooking() {
    try { return JSON.parse(localStorage.getItem(bookingStorageKey) || 'null'); }
    catch { return null; }
  }
  // 儲存或移除目前瀏覽器的示範預約。
  function writeBooking(booking) {
    if (booking) localStorage.setItem(bookingStorageKey, JSON.stringify(booking));
    else localStorage.removeItem(bookingStorageKey);
  }
  // 把預約狀態加入本機歷史紀錄。
  function addBookingHistory(booking) {
    let history = [];
    try { history = JSON.parse(localStorage.getItem(bookingHistoryKey) || '[]'); } catch { /* Start empty. */ }
    localStorage.setItem(bookingHistoryKey, JSON.stringify([booking, ...history]));
  }
  // 將 Date 物件格式化為 YYYY-MM-DD。
  function localDateValue(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }
  // 取得香港時區的 YYYY-MM-DD 日期。
  function hongKongDateValue(value = Date.now()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Hong_Kong', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(value).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
    return parts.year + '-' + parts.month + '-' + parts.day;
  }
  // 在日期字串上增減指定日數。
  function addDateDays(value, days) {
    const date = new Date(value + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }
  // 按目前語言顯示香港時區的預約日期。
  function formatBookingDate(value) {
    if (!value) return '—';
    const locale = { en: 'en-GB', 'zh-Hant': 'zh-Hant-HK', 'zh-Hans': 'zh-Hans-CN' }[i18n.language] || 'en-GB';
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Hong_Kong'
    }).format(new Date(value + 'T00:00:00+08:00'));
  }
  // 把午夜起計分鐘數轉成 24 小時制時間。
  function minutesLabel(minutes) {
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  }
  // 以日期和開始時間組合時段識別碼。
  function slotId(date, start) { return date + 'T' + start; }
  // 讀取本機時段資料；資料無效時回傳空狀態。
  function readSlotState() {
    try {
      const saved = JSON.parse(localStorage.getItem(slotStorageKey) || 'null');
      if (saved && Array.isArray(saved.slots) && Array.isArray(saved.initializedDates)) return saved;
    } catch { /* Invalid prototype data is replaced by a clean state. */ }
    return { initializedDates: [], slots: [] };
  }
  // 將示範時段資料寫入 localStorage。
  function writeSlotState(state) { localStorage.setItem(slotStorageKey, JSON.stringify(state)); }
  // 建立當日 09:00 至 20:00 的預設十五分鐘時段。
  function defaultSlotsForDate(date) {
    const slots = [];
    for (let startMinutes = bookingStartMinutes; startMinutes < bookingEndMinutes; startMinutes += bookingSlotMinutes) {
      const start = minutesLabel(startMinutes);
      slots.push({ id: slotId(date, start), date, start, end: minutesLabel(startMinutes + bookingSlotMinutes), capacity: defaultBookingCapacity, booked: 0, createdAt: Date.now(), updatedAt: Date.now() });
    }
    return slots;
  }
  // 只在首次查看某日時建立其預設時段。
  function ensureSlotsForDate(date) {
    const state = readSlotState();
    if (!date || state.initializedDates.includes(date)) return state;
    state.initializedDates.push(date);
    state.slots.push(...defaultSlotsForDate(date));
    writeSlotState(state);
    return state;
  }
  // 取得指定日期的時段並按開始時間排序。
  function slotsForDate(date) {
    return ensureSlotsForDate(date).slots.filter(slot => slot.date === date).sort((a, b) => a.start.localeCompare(b.start));
  }
  // 計算本機時段的剩餘名額，最低顯示零。
  function slotRemaining(slot) { return Math.max(0, Number(slot.capacity) - Number(slot.booked)); }
  // 按香港時間判斷時段是否已開始。
  function isPastSlot(slot) { return new Date(slot.date + 'T' + slot.start + ':00+08:00').getTime() <= Date.now(); }
  // 在本機時段資料中尋找預約對應的時段。
  function findBookingSlot(state, booking) {
    return state.slots.find(slot => slot.id === booking?.slotId) || state.slots.find(slot => slot.date === booking?.date && slot.start === booking?.start);
  }
  // 提交預約時再次檢查本機名額並增加 booked；不提供跨裝置防超賣。
  function reserveSlot(selection) {
    const state = readSlotState();
    const slot = state.slots.find(item => item.id === selection.id);
    if (!slot || isPastSlot(slot) || slotRemaining(slot) < 1) return null;
    slot.booked = Number(slot.booked) + 1;
    slot.updatedAt = Date.now();
    writeSlotState(state);
    return { ...slot, remaining: slotRemaining(slot) };
  }
  // 取消示範預約時減少原時段的 booked。
  function releaseBookingSlot(booking) {
    if (!booking?.slotReserved) return;
    const state = readSlotState();
    const slot = findBookingSlot(state, booking);
    if (!slot) return;
    slot.booked = Math.max(0, Number(slot.booked) - 1);
    slot.updatedAt = Date.now();
    writeSlotState(state);
  }
  // 改期用。先佔新時段，再釋放舊時段。
  function moveBookingSlot(booking, selection) {
    const state = readSlotState();
    const destination = state.slots.find(slot => slot.id === selection.id);
    if (!destination || isPastSlot(destination) || slotRemaining(destination) < 1) return null;
    const original = findBookingSlot(state, booking);
    destination.booked = Number(destination.booked) + 1;
    destination.updatedAt = Date.now();
    if (booking?.slotReserved && original && original.id !== destination.id) {
      original.booked = Math.max(0, Number(original.booked) - 1);
      original.updatedAt = Date.now();
    }
    writeSlotState(state);
    return { ...destination, remaining: slotRemaining(destination) };
  }
  // render可選時段及已滿、過去時段的狀態。
  function renderBookingSlots(date, grid, onSelect, options = {}) {
    grid.replaceChildren();
    let availableCount = 0;
    for (const slot of slotsForDate(date)) {
      const past = isPastSlot(slot);
      const remaining = slotRemaining(slot);
      const full = remaining === 0;
      const current = options.currentSlotId === slot.id;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.slotId = slot.id;
      button.className = 'time-slot-option' + (past || full || current ? ' unavailable' : '');
      button.disabled = past || full || current;
      button.innerHTML = '<strong>' + slot.start + '–' + slot.end + '</strong><span>' + (current ? i18n.t('Current booking') : past ? i18n.t('Unavailable') : full ? i18n.t('Full') : remaining + ' / ' + slot.capacity + ' ' + i18n.t('places left')) + '</span>';
      if (!button.disabled) {
        availableCount++;s
        button.addEventListener('click', () => onSelect({ ...slot, remaining }));
      }
      grid.append(button);
    }
    return availableCount;
  }
  // 設定admin時段表格和新增,修改,刪除操作。
  function setupSlotAdmin() {
    const tableBody = document.querySelector('[data-slot-table-body]');
    if (!tableBody) return;
    const manageDate = document.querySelector('#slot-management-date');
    const addButton = document.querySelector('[data-add-slot]');
    const empty = document.querySelector('[data-slot-table-empty]');
    const status = document.querySelector('[data-slot-admin-message]');
    const editor = document.querySelector('#slot-editor-dialog');
    const editorTitle = document.querySelector('#slot-editor-title');
    const editorForm = document.querySelector('#slot-editor-form');
    const editorMessage = document.querySelector('[data-slot-editor-message]');
    const slotDateInput = document.querySelector('#slot-date');
    const slotStartInput = document.querySelector('#slot-start');
    const slotEndInput = document.querySelector('#slot-end');
    const capacityInput = document.querySelector('#slot-capacity');
    const capacityWarning = document.querySelector('[data-slot-capacity-warning]');
    const deleteDialog = document.querySelector('#slot-delete-dialog');
    const deleteSummary = document.querySelector('[data-slot-delete-summary]');
    const deleteMessage = document.querySelector('[data-slot-delete-message]');
    const today = hongKongDateValue();
    let editingId = null;
    let deletingId = null;
    let editorTrigger = addButton;
    let deleteTrigger = null;

    manageDate.min = today;
    manageDate.value = today;
    slotDateInput.min = today;
    for (let minutes = bookingStartMinutes; minutes < bookingEndMinutes; minutes += bookingSlotMinutes) {
      slotStartInput.add(new Option(minutesLabel(minutes), minutesLabel(minutes)));
    }
    
    function endForStart(start) {
      const [hours, minutes] = start.split(':').map(Number);
      return minutesLabel(hours * 60 + minutes + bookingSlotMinutes);
    }
    // 更新目前操作區域的狀態或錯誤提示。
    function setStatus(key, success = false) {
      status.dataset.i18n = key;
      status.textContent = key ? i18n.t(key) : '';
      status.classList.toggle('success', success);
    }
  
    function makeCell(text) {
      const cell = document.createElement('td');
      cell.textContent = text;
      return cell;
    }
    // 依目前本機資料重新繪製所在區域。
    function render() {
      const date = manageDate.value;
      const slots = date ? slotsForDate(date) : [];
      tableBody.replaceChildren();
      for (const slot of slots) {
        const row = document.createElement('tr');
        row.dataset.slotId = slot.id;
        if (Number(slot.capacity) < Number(slot.booked)) row.classList.add('over-capacity');
        row.append(makeCell(formatBookingDate(slot.date)), makeCell(slot.start), makeCell(slot.end), makeCell(String(slot.capacity)), makeCell(String(slot.booked)));
        const actions = document.createElement('td');
        actions.className = 'slot-table-actions';
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'slot-action-button';
        edit.dataset.editSlot = slot.id;
        edit.textContent = i18n.t('Edit');
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'slot-action-button danger-outline';
        remove.dataset.deleteSlot = slot.id;
        remove.textContent = i18n.t('Delete');
        actions.append(edit, remove);
        row.append(actions);
        tableBody.append(row);
      }
      empty.hidden = slots.length > 0;
    }
    



    function updateEnd() { slotEndInput.value = endForStart(slotStartInput.value); }
    // 容量低於已預約數量時顯示警告。
    function updateCapacityWarning() {
      const state = readSlotState();
      const current = state.slots.find(slot => slot.id === editingId);
      capacityWarning.hidden = !current || !Number.isInteger(Number(capacityInput.value)) || Number(capacityInput.value) >= Number(current.booked);
    }
    // 打開新增或編輯時段的彈窗
    function openEditor(slot, trigger) {
      editorTrigger = trigger;
      editingId = slot?.id || null;
      editorTitle.dataset.i18n = slot ? 'Edit Slot' : 'Add Slot';
      editorTitle.textContent = i18n.t(editorTitle.dataset.i18n);
      slotDateInput.value = slot?.date || manageDate.value;
      slotStartInput.value = slot?.start || '09:00';
      capacityInput.value = String(slot?.capacity ?? defaultBookingCapacity);
      const hasBookings = Number(slot?.booked || 0) > 0;
      slotDateInput.disabled = hasBookings;
      slotStartInput.disabled = hasBookings;
      editorMessage.dataset.i18n = hasBookings ? 'A booked slot only allows capacity changes.' : '';
      editorMessage.textContent = hasBookings ? i18n.t(editorMessage.dataset.i18n) : '';
      updateEnd();
      updateCapacityWarning();
      editor.showModal();
    }
    addButton.addEventListener('click', () => openEditor(null, addButton));
    manageDate.addEventListener('change', () => {
      if (!manageDate.value || manageDate.value < manageDate.min) { manageDate.value = today; }
      setStatus('');
      render();
    });
    slotStartInput.addEventListener('change', updateEnd);
    capacityInput.addEventListener('input', updateCapacityWarning);
    document.querySelector('[data-close-slot-editor]').addEventListener('click', () => editor.close());
    editor.addEventListener('close', () => { editorForm.reset(); editingId = null; editorTrigger?.focus(); });
    editorForm.addEventListener('submit', event => {
      event.preventDefault();
      const originalState = readSlotState();
      const original = originalState.slots.find(slot => slot.id === editingId);
      const date = original && Number(original.booked) > 0 ? original.date : slotDateInput.value;
      const start = original && Number(original.booked) > 0 ? original.start : slotStartInput.value;
      const capacity = Number(capacityInput.value);
      const candidate = { date, start, end: endForStart(start) };
      if (!date || date < today || !slotStartInput.querySelector('option[value="' + start + '"]') || !Number.isInteger(capacity) || capacity < 0 || isPastSlot(candidate)) {
        editorMessage.dataset.i18n = 'Enter a valid future date, time and non-negative whole-number capacity.';
        editorMessage.textContent = i18n.t(editorMessage.dataset.i18n);
        return;
      }
      const state = ensureSlotsForDate(date);
      const duplicate = state.slots.find(slot => slot.date === date && slot.start === start && slot.id !== editingId);
      if (duplicate) {
        editorMessage.dataset.i18n = 'A time slot already exists for this date and start time.';
        editorMessage.textContent = i18n.t(editorMessage.dataset.i18n);
        return;
      }
      const current = state.slots.find(slot => slot.id === editingId);
      if (editingId && !current) {
        editorMessage.dataset.i18n = 'This time slot no longer exists.';
        editorMessage.textContent = i18n.t(editorMessage.dataset.i18n);
        return;
      }
      const now = Date.now();
      const next = { id: slotId(date, start), date, start, end: endForStart(start), capacity, booked: Number(current?.booked || 0), createdAt: current?.createdAt || now, updatedAt: now };
      if (current) state.slots.splice(state.slots.indexOf(current), 1, next);
      else state.slots.push(next);
      writeSlotState(state);
      manageDate.value = date;
      editor.close();
      setStatus(capacity < next.booked ? 'Slot saved. Existing bookings are kept and customer availability is 0.' : 'Slot saved.', true);
      render();
    });
    tableBody.addEventListener('click', event => {
      const edit = event.target.closest('[data-edit-slot]');
      const remove = event.target.closest('[data-delete-slot]');
      if (edit) {
        const slot = readSlotState().slots.find(item => item.id === edit.dataset.editSlot);
        if (slot) openEditor(slot, edit);
      }
      if (remove) {
        const slot = readSlotState().slots.find(item => item.id === remove.dataset.deleteSlot);
        if (!slot) return;
        deleteTrigger = remove;
        deletingId = slot.id;
        deleteMessage.textContent = '';
        deleteSummary.textContent = formatBookingDate(slot.date) + ' · ' + slot.start + '–' + slot.end + ' · ' + i18n.t('Booked') + ': ' + slot.booked;
        deleteDialog.showModal();
      }
    });
    document.querySelector('[data-cancel-slot-delete]').addEventListener('click', () => deleteDialog.close());
    document.querySelector('[data-confirm-slot-delete]').addEventListener('click', () => {
      const state = readSlotState();
      const slot = state.slots.find(item => item.id === deletingId);
      if (!slot) { deleteDialog.close(); render(); return; }
      if (Number(slot.booked) > 0) {
        deleteMessage.dataset.i18n = 'This time slot cannot be deleted because it has bookings.';
        deleteMessage.textContent = i18n.t(deleteMessage.dataset.i18n);
        return;
      }
      state.slots = state.slots.filter(item => item.id !== deletingId);
      writeSlotState(state);
      deleteDialog.close();
      setStatus('Slot deleted.', true);
      render();
    });
    deleteDialog.addEventListener('close', () => { deletingId = null; deleteTrigger?.focus(); deleteTrigger = null; });
    document.addEventListener('mu88:languagechange', render);
    window.addEventListener('storage', event => { if (event.key === slotStorageKey) render(); });
    render();
  }
  // 設定客戶選日期，選時段
  function setupBookingPicker() {
    const form = document.querySelector('#booking-form');
    if (!form) return;
    const dateInput = form.querySelector('#pickup-date');
    const parcel = form.querySelector('#ready-parcel');
    const trigger = form.querySelector('#choose-time-slot');
    const selectedLabel = form.querySelector('[data-selected-slot]');
    const status = form.querySelector('#booking-message');
    const dialog = document.querySelector('#time-slot-dialog');
    const grid = dialog.querySelector('[data-time-slot-grid]');
    const dialogDate = dialog.querySelector('[data-slot-date]');
    const empty = dialog.querySelector('[data-time-slot-empty]');
    const today = hongKongDateValue();
    dateInput.min = today;
    dateInput.max = addDateDays(today, 6);
    dateInput.value = today;
    let selected = null;

    // 更新目前操作區域的狀態或錯誤提示
    function setStatus(key) {
      status.dataset.i18n = key;
      status.textContent = key ? i18n.t(key) : '';
    }
    // 更新客戶目前選中的預約時段摘要。
    function displaySelection() {
      if (!selected) {
        selectedLabel.dataset.i18n = 'No time slot selected.';
        selectedLabel.textContent = i18n.t('No time slot selected.');
        return;
      }
      selectedLabel.removeAttribute('data-i18n');
      selectedLabel.textContent = formatBookingDate(selected.date) + ' · ' + selected.start + '–' + selected.end + ' · ' + selected.remaining + ' / ' + selected.capacity + ' ' + i18n.t('places left');
    }
    // 根據選擇日期重新繪製可選時段。
    function renderSlots() {
      grid.replaceChildren();
      const chosenDate = dateInput.value;
      dialogDate.textContent = formatBookingDate(chosenDate);
      if (!chosenDate || chosenDate < dateInput.min || chosenDate > dateInput.max) {
        empty.hidden = false;
        return;
      }
      const availableCount = renderBookingSlots(chosenDate, grid, slot => {
        selected = slot;
        setStatus('');
        displaySelection();
        dialog.close();
        trigger.focus();
      });
      empty.hidden = availableCount > 0;
    }
    dateInput.addEventListener('change', () => {
      selected = null;
      setStatus('');
      displaySelection();
    });
    trigger.addEventListener('click', () => {
      if (!dateInput.value || dateInput.value < dateInput.min || dateInput.value > dateInput.max) {
        setStatus('Select a valid pickup date.');
        dateInput.focus();
        return;
      }
      renderSlots();
      dialog.showModal();
    });
    dialog.querySelector('[data-close-time-dialog]').addEventListener('click', () => dialog.close());
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!parcel.checked) {
        setStatus('Select at least one Ready parcel.');
        parcel.focus();
        return;
      }
      if (!selected || selected.date !== dateInput.value) {
        setStatus('Choose an available time slot.');
        trigger.focus();
        return;
      }
      if (readBooking()?.status === 'Scheduled') {
        setStatus('You already have an active booking.');
        return;
      }
      const reserved = reserveSlot(selected);
      if (!reserved) {
        selected = null;
        setStatus('The selected time slot is no longer available.');
        displaySelection();
        renderSlots();
        return;
      }
      const booking = { id: 'BKG-' + Date.now(), customerEmail: user.email, parcel: parcel.value, slotId: reserved.id, slotReserved: true, date: reserved.date, start: reserved.start, end: reserved.end, remainingAtSelection: reserved.remaining, status: 'Scheduled', qrValid: true, createdAt: Date.now() };
      writeBooking(booking);
      pushNotification('Booking Confirmed', 'Pickup ' + formatBookingDate(booking.date) + ', ' + booking.start + '–' + booking.end + '. Details were sent to your email.');
      location.assign(url('customer/c07-booking-confirmation.html'));
    });
    document.addEventListener('mu88:languagechange', () => {
      displaySelection();
      if (dialog.open) renderSlots();
    });
    displaySelection();
  }
  // 在確認及 QR 頁面顯示本機預約詳情。
  function setupBookingSummary() {
    const dateTargets = document.querySelectorAll('[data-booking-date]');
    if (!dateTargets.length) return;
    const booking = readBooking();
    document.querySelectorAll('[data-booking-parcel]').forEach(element => { element.textContent = booking?.parcel || '—'; });
    dateTargets.forEach(element => { element.textContent = formatBookingDate(booking?.date); });
    document.querySelectorAll('[data-booking-time]').forEach(element => { element.textContent = booking ? booking.start + '–' + booking.end : '—'; });
    document.querySelectorAll('[data-qr-status]').forEach(element => { element.textContent = booking?.qrValid ? i18n.t('Active') : i18n.t('Invalid'); });
    document.addEventListener('mu88:languagechange', () => dateTargets.forEach(element => { element.textContent = formatBookingDate(booking?.date); }));
  }
  // 在客戶首頁顯示下一個本機預約。
  function setupHomeBooking() {
    const target = document.querySelector('[data-home-booking]');
    if (!target) return;
    const booking = readBooking();
    // 依目前本機資料重新繪製所在區域。
    function render() {
      if (booking?.status !== 'Scheduled') {
        target.textContent = i18n.t('No active booking.');
        return;
      }
      const dateTime = document.createElement('time');
      dateTime.dateTime = booking.date + 'T' + booking.start + ':00+08:00';
      dateTime.textContent = formatBookingDate(booking.date) + ', ' + booking.start + '–' + booking.end;
      target.replaceChildren(i18n.t('Your next pickup slot:') + ' ', dateTime);
    }
    render();
    document.addEventListener('mu88:languagechange', render);
  }
  // 取消與改期
  function setupManageBooking() {
    const container = document.querySelector('[data-manage-booking]');
    if (!container) return;
    const empty = document.querySelector('[data-no-active-booking]');
    const actions = document.querySelector('#booking-action-dialog');
    const cancelDialog = document.querySelector('#cancel-booking-dialog');
    const changeDialog = document.querySelector('#change-booking-dialog');
    const changeDate = document.querySelector('#change-booking-date');
    const changeGrid = document.querySelector('[data-change-time-slot-grid]');
    const changeSelectedLabel = document.querySelector('[data-change-selected-slot]');
    const confirmChange = document.querySelector('[data-confirm-change]');
    let booking;
    let newSlot = null;
   
    function summary(item) { return item ? item.parcel + ' · ' + formatBookingDate(item.date) + ' · ' + item.start + '–' + item.end : ''; }
    // 讀取預約，render預約卡
    function render() {
      booking = readBooking();
      container.replaceChildren();
      const active = booking?.status === 'Scheduled';
      empty.hidden = active;
      if (!active) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'booking-card-button';
      button.innerHTML = '<strong>' + booking.parcel + '</strong><span>' + formatBookingDate(booking.date) + '</span><span>' + booking.start + '–' + booking.end + '</span><span class="booking-status">' + i18n.t('Scheduled') + '</span>';
      button.addEventListener('click', () => {
        document.querySelector('[data-action-booking-summary]').textContent = summary(booking);
        actions.showModal();
      });
      container.append(button);
    }
    document.querySelector('[data-close-booking-actions]').addEventListener('click', () => actions.close());
    document.querySelector('[data-start-cancel]').addEventListener('click', () => {
      actions.close();
      document.querySelector('[data-cancel-booking-summary]').textContent = summary(booking);
      cancelDialog.showModal();
    });
    document.querySelector('[data-keep-booking]').addEventListener('click', () => cancelDialog.close());
    document.querySelector('[data-confirm-cancel]').addEventListener('click', () => {
      const cancelled = { ...booking, status: 'Cancelled', qrValid: false, cancelledAt: Date.now() };
      addBookingHistory(cancelled);
      releaseBookingSlot(booking);
      writeBooking(null);
      pushNotification('Booking Cancelled', 'Your booking for ' + formatBookingDate(booking.date) + ', ' + booking.start + '–' + booking.end + ' was cancelled.');
      cancelDialog.close();
      render();
    });
    // 重畫新日期的時段
    function renderChangeSlots() {
      newSlot = null;
      confirmChange.disabled = true;
      changeSelectedLabel.textContent = i18n.t('No new time slot selected.');
      renderBookingSlots(changeDate.value, changeGrid, slot => {
        newSlot = slot;
        confirmChange.disabled = false;
        changeSelectedLabel.textContent = formatBookingDate(slot.date) + ' · ' + slot.start + '–' + slot.end + ' · ' + slot.remaining + ' / ' + slot.capacity + ' ' + i18n.t('places left');
      }, { currentSlotId: booking.slotId || slotId(booking.date, booking.start) });
    }
    document.querySelector('[data-start-change]').addEventListener('click', () => {
      actions.close();
      const today = hongKongDateValue();
      changeDate.min = today;
      changeDate.max = addDateDays(today, 6);
      changeDate.value = booking.date >= changeDate.min && booking.date <= changeDate.max ? booking.date : changeDate.min;
      renderChangeSlots();
      changeDialog.showModal();
    });
    changeDate.addEventListener('change', renderChangeSlots);
    document.querySelector('[data-close-change]').addEventListener('click', () => changeDialog.close());
    confirmChange.addEventListener('click', () => {
      if (!newSlot) return;
      const reserved = moveBookingSlot(booking, newSlot);
      if (!reserved) {
        newSlot = null;
        confirmChange.disabled = true;
        renderChangeSlots();
        changeSelectedLabel.textContent = i18n.t('The selected time slot is no longer available.');
        return;
      }
      const original = { ...booking, status: 'Rescheduled', replacedAt: Date.now() };
      const changed = { ...booking, slotId: reserved.id, slotReserved: true, date: reserved.date, start: reserved.start, end: reserved.end, remainingAtSelection: reserved.remaining, status: 'Scheduled', qrValid: true, changedAt: Date.now() };
      addBookingHistory(original);
      writeBooking(changed);
      pushNotification('Booking Changed', 'New pickup: ' + formatBookingDate(changed.date) + ', ' + changed.start + '–' + changed.end + '. Details were sent to your email.');
      changeDialog.close();
      render();
    });
    render();
  }
  // 職員按「確認交收」後，把預約標為 Completed、QR 設為無效、存入歷史、通知該客戶
  function setupHandoverCompletion() {
    const button = document.querySelector('[data-confirm-handover]');
    if (!button) return;
    button.addEventListener('click', () => {
      const booking = readBooking();
      if (!booking) return;
      const completed = { ...booking, status: 'Completed', qrValid: false, completedAt: Date.now() };
      addBookingHistory(completed);
      writeBooking(completed);
      pushNotification('Pickup Completed', 'All parcels were handed over. The booking QR code is now invalid.', booking.customerEmail);
      button.disabled = true;
      button.textContent = i18n.t('Handover Completed');
    });
  }
  // 篩選職員預約列表。
  function setupBookingFilters() {
    const list = document.querySelector('#booking-list');
    if (!list) return;
    const buttons = [...document.querySelectorAll('[data-booking-filter]')];
    // 顯示符合指定狀態的預約列並更新篩選按鈕。
    function filter(status) {
      let visible = 0;
      list.querySelectorAll('[data-booking-status]').forEach(row => {
        row.hidden = status !== 'all' && row.dataset.bookingStatus !== status;
        if (!row.hidden) visible++;
      });
      buttons.forEach(button => {
        const active = button.dataset.bookingFilter === status;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      document.querySelector('#booking-empty').hidden = visible > 0;
    }
    buttons.forEach(button => button.addEventListener('click', () => filter(button.dataset.bookingFilter)));
    filter('all');
  }
  setupBookingFilters();
  setupNavigation();
  setupNotifications();
  setupBookingPicker();
  setupBookingSummary();
  setupHomeBooking();
  setupManageBooking();
  setupHandoverCompletion();
  setupAuthForms();
  setupAccountInfo();
  setupPasswordDialog();
  setupLanguages();
  setupValidation();
  setupShelfPickers();
  setupShelfAdmin();
  setupSlotAdmin();
  setupDailySummaryDate();
  i18n.apply();
})();
