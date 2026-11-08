/* MU88 Parcel – shared auth / validation / i18n helpers (static demo only).
 * Backend integration points are marked with TODO(BE): replace local demo
 * logic with fetch() calls once the API exists. */
(function (global) {
  'use strict';

  /* ---------- i18n (EN / 简体 / 繁體) ---------- */
  var LANG_KEY = 'mu88-lang';

  var MSG = {
    // field validation
    empty:        { en: 'This field cannot be empty or contain only whitespace.',
                    cn: '此字段不能为空或只填写空白字符。',
                    tw: '此欄位不能為空或只填寫空白字符。' },
    badEmail:     { en: 'Please enter a valid email address.',
                    cn: '请输入有效的邮箱地址。',
                    tw: '請輸入有效的郵箱地址。' },
    pwShort:      { en: 'Password must be at least 8 characters.',
                    cn: '密码至少需要 8 个字符。',
                    tw: '密碼至少需要 8 個字符。' },
    pwMismatch:   { en: 'The passwords do not match.',
                    cn: '两次输入的密码不一致。',
                    tw: '兩次輸入的密碼不一致。' },
    badOtp:       { en: 'Invalid verification code. Please try again.',
                    cn: '验证码不正确，请重试。',
                    tw: '驗證碼不正確，請重試。' },
    // login
    loginFail:    { en: 'Incorrect email or password.',
                    cn: '邮箱或密码不正确。',
                    tw: '郵箱或密碼不正確。' },
    locked:       { en: 'Account locked after 3 failed attempts. Try again in {min} min {sec} s.',
                    cn: '连续 3 次登录失败，账户已锁定。请在 {min} 分 {sec} 秒后重试。',
                    tw: '連續 3 次登入失敗，賬戶已鎖定。請在 {min} 分 {sec} 秒後重試。' },
    // OTP / register
    otpSent:      { en: 'A verification code has been sent to your email.',
                    cn: '验证码已发送到你的邮箱。',
                    tw: '驗證碼已發送到你的郵箱。' },
    otpResendIn:  { en: 'Resend available in {sec} s',
                    cn: '{sec} 秒后可重新发送',
                    tw: '{sec} 秒後可重新發送' },
    otpResend:    { en: 'Resend code',
                    cn: '重新发送',
                    tw: '重新發送' },
    otpExpire:    { en: 'The code expires in 10 minutes.',
                    cn: '验证码 10 分钟内有效。',
                    tw: '驗證碼 10 分鐘內有效。' },
    registerOk:   { en: 'Account created. Please log in.',
                    cn: '注册成功，请登录。',
                    tw: '註冊成功，請登入。' },
    // change password modal
    curPw:        { en: 'Current password', cn: '现有密码', tw: '現有密碼' },
    newPw:        { en: 'New password', cn: '新密码', tw: '新密碼' },
    confirmPw:    { en: 'Confirm new password', cn: '确认新密码', tw: '確認新密碼' },
    save:         { en: 'Save Password', cn: '保存密码', tw: '保存密碼' },
    cancel:       { en: 'Cancel', cn: '取消', tw: '取消' },
    curPwWrong:   { en: 'Current password is incorrect.',
                    cn: '现有密码不正确。',
                    tw: '現有密碼不正確。' },
    pwChanged:    { en: 'Password updated.', cn: '密码已更新。', tw: '密碼已更新。' },
    // generic
    ok:           { en: 'OK', cn: '确定', tw: '確定' },
    close:        { en: 'Close', cn: '关闭', tw: '關閉' }
  };

  function lang() {
    var v = '';
    try { v = localStorage.getItem(LANG_KEY) || ''; } catch (e) {}
    if (v === 'en' || v === 'cn' || v === 'tw') return v;
    return 'en';
  }

  function setLang(v) {
    try { localStorage.setItem(LANG_KEY, v); } catch (e) {}
    applyLang();
  }

  function t(key, vars) {
    var entry = MSG[key];
    var s = entry ? entry[lang()] : key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.replace('{' + k + '}', vars[k]);
      });
    }
    return s;
  }

  /* Populate every <select class="lang-select" data-i18n-select> on the page
   * and translate [data-i18n] elements + [data-i18n-ph] placeholders. */
  function applyLang() {
    var selects = document.querySelectorAll('select[data-i18n-select]');
    Array.prototype.forEach.call(selects, function (sel) {
      if (sel.options.length === 0) {
        [['en', 'English'], ['cn', '简体中文'], ['tw', '繁體中文']].forEach(function (o) {
          var opt = document.createElement('option');
          opt.value = o[0];
          opt.textContent = o[1];
          sel.appendChild(opt);
        });
      }
      sel.value = lang();
    });
    var nodes = document.querySelectorAll('[data-i18n]');
    Array.prototype.forEach.call(nodes, function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    var phs = document.querySelectorAll('[data-i18n-ph]');
    Array.prototype.forEach.call(phs, function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
    });
  }

  function bindLangSelects() {
    document.addEventListener('change', function (ev) {
      var sel = ev.target;
      if (sel && sel.matches && sel.matches('select[data-i18n-select]')) setLang(sel.value);
    });
  }

  /* ---------- validation ---------- */
  var EMAIL_RE = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i;

  function isBlank(s) { return !s || !/\S/.test(s); }

  function validEmail(s) { return EMAIL_RE.test(String(s || '').trim()); }

  /* Mark a field invalid (adds .invalid to the closest .field) and show a
   * localized message. Returns false so callers can `return setFieldError(...)`. */
  function setFieldError(input, key) {
    var field = input.closest('.field');
    if (!field) return false;
    var err = field.querySelector('.field-error');
    field.classList.add('invalid');
    if (err) err.textContent = t(key);
    return false;
  }

  function clearFieldError(input) {
    var field = input.closest('.field');
    if (field) field.classList.remove('invalid');
  }

  /* Trim-blur helper: whitespace-only input is reported on blur,
   * and typing clears the field's error state. */
  function bindBlankOnBlur(form) {
    form.addEventListener('blur', function (ev) {
      var el = ev.target;
      if (!el.matches || !el.matches('input[type="text"], input[type="email"], input[type="password"]')) return;
      if (isBlank(el.value)) { setFieldError(el, 'empty'); }
    }, true);
    form.addEventListener('input', function (ev) {
      if (ev.target.closest) clearFieldError(ev.target);
    }, true);
  }

  /* Remove every stale error state in a form; call at the top of submit. */
  function resetFormErrors(scope) {
    (scope || document).querySelectorAll('.field.invalid').forEach(function (f) {
      f.classList.remove('invalid');
    });
  }

  /* ---------- login lockout (FR-02): 3 fails -> 15 min, per account ---------- */
  var LOCK_KEY = 'mu88-lock';
  var LOCK_MS = 15 * 60 * 1000;

  function lockState(email) {
    var all = {};
    try { all = JSON.parse(localStorage.getItem(LOCK_KEY) || '{}'); } catch (e) {}
    return all[email] || { fails: 0, until: 0 };
  }

  function saveLockState(email, st) {
    var all = {};
    try { all = JSON.parse(localStorage.getItem(LOCK_KEY) || '{}'); } catch (e) {}
    if (st) all[email] = st; else delete all[email];
    try { localStorage.setItem(LOCK_KEY, JSON.stringify(all)); } catch (e) {}
  }

  function registerFail(email) {
    var st = lockState(email);
    st.fails += 1;
    if (st.fails >= 3) { st.until = Date.now() + LOCK_MS; st.fails = 0; }
    saveLockState(email, st);
    return st;
  }

  function registerSuccess(email) { saveLockState(email, null); }

  function isLocked(email) {
    var st = lockState(email);
    return st.until > Date.now();
  }

  /* Countdown ticker: calls back every second while the account is locked.
   * Returns stop(); auto-stops when the lock expires. */
  function lockCountdown(email, cb) {
    var timer = null;
    function tick() {
      var st = lockState(email);
      var left = st.until - Date.now();
      if (left <= 0) { stop(); cb(0); return; }
      var min = Math.floor(left / 60000);
      var sec = Math.floor((left % 60000) / 1000);
      cb(min, sec);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    tick();
    timer = setInterval(tick, 1000);
    return stop;
  }

  /* ---------- demo credentials (replaced by backend auth later) ---------- */
  var DEMO_PW = 'demo1234';
  var DEMO_ACCOUNTS = {
    'student@mu88.com': { role: 'customer', home: 'customer/c02-home.html' },
    'staff@mu88.com':   { role: 'staff',    home: 'staff/s02-dashboard.html' },
    'admin@mu88.com':   { role: 'admin',    home: 'admin/a02-reports-logs.html' }
  };

  /* ---------- change password modal (S-10 / A-08 / C-12) ---------- */
  /* Builds and opens a Change Password dialog. onOk(curPw, newPw) should
   * return null on success or an i18n key string on failure.
   * TODO(BE): POST {currentPassword, newPassword} to the API inside onOk. */
  function openChangePassword(onOk, onDone) {
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop show';
    backdrop.innerHTML =
      '<div class="modal pw-modal" role="dialog" aria-modal="true">' +
      '  <h2>Change Password</h2>' +
      '  <p class="modal-sub"></p>' +
      '  <div class="field"><label data-i18n="curPw"></label>' +
      '    <input class="text-input" type="password" id="pw-cur" autocomplete="current-password">' +
      '    <p class="field-error"></p></div>' +
      '  <div class="field"><label data-i18n="newPw"></label>' +
      '    <input class="text-input" type="password" id="pw-new" autocomplete="new-password">' +
      '    <p class="field-hint" id="pw-new-hint"></p>' +
      '    <p class="field-error"></p></div>' +
      '  <div class="field"><label data-i18n="confirmPw"></label>' +
      '    <input class="text-input" type="password" id="pw-confirm" autocomplete="new-password">' +
      '    <p class="field-error"></p></div>' +
      '  <div class="modal-actions">' +
      '    <button class="btn" type="button" data-act="cancel"></button>' +
      '    <button class="btn green" type="button" data-act="save"></button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(backdrop);

    var elCur = backdrop.querySelector('#pw-cur');
    var elNew = backdrop.querySelector('#pw-new');
    var elConfirm = backdrop.querySelector('#pw-confirm');
    var hint = backdrop.querySelector('#pw-new-hint');
    hint.textContent = { en: 'At least 8 characters.', cn: '至少 8 个字符。', tw: '至少 8 個字符。' }[lang()];
    backdrop.querySelector('[data-i18n="curPw"]').textContent = t('curPw');
    backdrop.querySelector('[data-i18n="newPw"]').textContent = t('newPw');
    backdrop.querySelector('[data-i18n="confirmPw"]').textContent = t('confirmPw');
    backdrop.querySelector('[data-act="cancel"]').textContent = t('cancel');
    backdrop.querySelector('[data-act="save"]').textContent = t('save');

    function err(input, key) { setFieldError(input, key); }
    backdrop.addEventListener('input', function (ev) {
      var field = ev.target.closest ? ev.target.closest('.field') : null;
      if (field) field.classList.remove('invalid');
    });

    function close() {
      document.removeEventListener('keydown', esc);
      backdrop.remove();
      if (onDone) onDone();
    }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
    backdrop.querySelector('[data-act="cancel"]').addEventListener('click', close);

    backdrop.querySelector('[data-act="save"]').addEventListener('click', function () {
      var bad = false;
      if (isBlank(elCur.value)) bad = err(elCur, 'empty');
      if (isBlank(elNew.value)) bad = err(elNew, 'empty');
      else if (elNew.value.length < 8) bad = err(elNew, 'pwShort');
      if (isBlank(elConfirm.value)) bad = err(elConfirm, 'empty');
      else if (elConfirm.value !== elNew.value) bad = err(elConfirm, 'pwMismatch');
      if (bad) return;
      // TODO(BE): verify current password + update hash in database.
      var failKey = onOk ? onOk(elCur.value, elNew.value) : null;
      if (failKey) { err(elCur, failKey); return; }
      backdrop.querySelector('h2').textContent = t('pwChanged');
      var actions = backdrop.querySelector('.modal-actions');
      actions.innerHTML = '';
      var okBtn = document.createElement('button');
      okBtn.className = 'btn green';
      okBtn.type = 'button';
      okBtn.textContent = t('ok');
      okBtn.addEventListener('click', close);
      actions.appendChild(okBtn);
      elCur.disabled = elNew.disabled = elConfirm.disabled = true;
    });
  }

  global.MU88 = {
    MSG: MSG,
    lang: lang,
    setLang: setLang,
    t: t,
    applyLang: applyLang,
    bindLangSelects: bindLangSelects,
    isBlank: isBlank,
    validEmail: validEmail,
    setFieldError: setFieldError,
    clearFieldError: clearFieldError,
    bindBlankOnBlur: bindBlankOnBlur,
    resetFormErrors: resetFormErrors,
    lockState: lockState,
    registerFail: registerFail,
    registerSuccess: registerSuccess,
    isLocked: isLocked,
    lockCountdown: lockCountdown,
    DEMO_PW: DEMO_PW,
    DEMO_ACCOUNTS: DEMO_ACCOUNTS,
    openChangePassword: openChangePassword
  };
})(window);
