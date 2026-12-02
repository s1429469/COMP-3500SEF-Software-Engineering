/* Appended by the backend to auth.js; the prototype file remains unchanged. */
(function () {
  'use strict';
  function init() {
    const form = document.querySelector('#login-form, #register-form');
    if (!form) return;
    const get = id => document.getElementById(id);
    Object.assign(window.MU88.MSG, {
      loginTitle: { en: 'Login', cn: '登录', tw: '登入' },
      loginSub: { en: 'Customers, staff and administrators use the same login.', cn: '客户、员工和管理员使用同一个登录入口。', tw: '客戶、員工和管理員使用同一個登入入口。' },
      email: { en: 'Email', cn: '邮箱', tw: '郵箱' },
      password: { en: 'Password', cn: '密码', tw: '密碼' },
      newCustomer: { en: 'New customer?', cn: '新客户？', tw: '新客戶？' },
      register: { en: 'Register', cn: '注册', tw: '註冊' },
      demoAccounts: { en: 'Demo accounts', cn: '演示账号', tw: '演示賬號' },
      language: { en: 'Language', cn: '语言', tw: '語言' },
      signInNote: { en: 'Sign in with your MU88 account.', cn: '使用你的 MU88 账号登录。', tw: '使用你的 MU88 賬號登入。' },
      demoPasswordHint: { en: 'Use the backend demo password supplied by your administrator.', cn: '使用管理员提供的后端演示密码。', tw: '使用管理員提供的後端演示密碼。' },
      enterDemoPw: { en: 'Enter the demo password configured for the backend.', cn: '输入后端配置的演示密码。', tw: '輸入後端配置的演示密碼。' }
    });
    const alert = get('form-alert') || document.createElement('p');
    if (!alert.parentNode) form.prepend(alert);
    alert.setAttribute('role', 'status');
    function message(text) { alert.textContent = text; alert.classList.add('show'); }
    async function api(path, data) {
      const response = await fetch('/api/auth/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Request failed (' + response.status + ')');
      return result;
    }
    function capture(node, type, fn) {
      node.addEventListener(type, event => {
        event.preventDefault(); event.stopImmediatePropagation();
        if (node.dataset.busy === 'true') return;
        node.dataset.busy = 'true';
        Promise.resolve().then(fn).catch(error => message(error.message))
          .finally(() => { node.dataset.busy = 'false'; });
      }, true);
    }
    document.querySelectorAll('.auth-note').forEach(node => {
      if (node.textContent.includes('prototype')) { node.setAttribute('data-i18n', 'signInNote'); node.textContent = window.MU88.t('signInNote'); }
    });
    if (form.id === 'login-form') {
      const tag = (sel, key) => { const n = document.querySelector(sel); if (n) n.setAttribute('data-i18n', key); };
      tag('.auth-title', 'loginTitle');
      tag('.auth-sub', 'loginSub');
      tag('label[for="email"]', 'email');
      tag('label[for="password"]', 'password');
      tag('#login-btn', 'loginTitle');
      tag('.lang-row > span', 'language');
      tag('.demo-accounts > summary', 'demoAccounts');
      const sw = document.querySelector('.auth-switch');
      if (sw) {
        const tn = Array.from(sw.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
        if (tn) {
          const span = document.createElement('span');
          span.setAttribute('data-i18n', 'newCustomer');
          tn.replaceWith(span);
          span.insertAdjacentText('afterend', ' ');
        }
        const reg = sw.querySelector('a');
        if (reg) reg.setAttribute('data-i18n', 'register');
      }
      window.MU88.applyLang();
      get('email').addEventListener('change', event => {
        event.stopImmediatePropagation(); get('login-btn').disabled = form.dataset.busy === 'true';
      }, true);
      const demo = document.querySelector('.demo-accounts');
      if (demo) {
        demo.querySelectorAll('[data-fill]').forEach(node => {
          const old = node.dataset.fill;
          const email = old.startsWith('student') ? 'student.demo@example.test'
            : old.startsWith('staff') ? 'staff.demo@example.test' : 'admin.demo@example.test';
          node.previousElementSibling.textContent = email;
          capture(node, 'click', () => {
            get('email').value = email; get('password').value = '';
            get('login-btn').disabled = false;
            message(window.MU88.t('enterDemoPw'));
          });
        });
        const demoNote = demo.querySelector('.auth-note');
        demoNote.setAttribute('data-i18n', 'demoPasswordHint');
        demoNote.textContent = window.MU88.t('demoPasswordHint');
      }
      capture(form, 'submit', async () => {
        if (!form.reportValidity()) return;
        const language = { cn: 'zh-CN', tw: 'zh-TW' }[window.MU88.lang()] || 'en';
        const btn = get('login-btn'); btn.disabled = true;
        try {
          const result = await api('login', { email: get('email').value.trim(), password: get('password').value, language });
          const userRole = Object.keys(result.user).find(key => key.toLowerCase() === 'role');
          const role = String(result.user[userRole]).toLowerCase();
          const homes = { customer: '/customer/c02-home.html', staff: '/staff/s02-dashboard.html', admin: '/admin/a02-reports-logs.html' };
          if (!homes[role]) throw new Error('Unknown account role.');
          ['customer', 'staff', 'admin'].forEach(r => sessionStorage.removeItem('mu88-original-' + r));
          sessionStorage.setItem('mu88-original-' + role, result.token);
          location.href = homes[role];
        } finally { btn.disabled = false; }
      });
    } else {
      let registration, timer, resendAt = 0;
      function countdown() {
        clearInterval(timer);
        const update = () => {
          const left = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
          get('otp-resend-btn').disabled = left > 0;
          get('otp-resend-btn').textContent = 'Resend code';
          get('otp-resend-txt').textContent = left ? 'Resend in ' + left + 's ' : '';
          if (!left) clearInterval(timer);
        };
        update(); timer = setInterval(update, 1000);
      }
      async function send() {
        const result = await api('code', { email: registration.email });
        get('otp-backdrop').classList.add('show');
        document.querySelector('.otp-sent-msg').textContent = result.message +
          ' Delivery requires the email service to be configured.';
        get('otp-input').value = ''; get('otp-error').textContent = '';
        resendAt = Date.now() + 60000; countdown();
      }
      capture(form, 'submit', async () => {
        if (!form.reportValidity()) return;
        registration = {
          name: get('name').value.trim(), studentId: get('student-id').value.trim(),
          email: get('email').value.trim(), password: get('password').value
        };
        if (!registration.name || !registration.studentId || registration.password.length < 8)
          throw new Error('Complete all fields; use a password with at least 8 characters.');
        if (registration.password !== get('confirm').value) throw new Error('Passwords do not match.');
        await send();
      });
      capture(get('otp-resend-btn'), 'click', async () => { if (Date.now() >= resendAt) await send(); });
      async function verify() {
        if (!registration || get('otp-verify').dataset.verifying === 'true') return;
        get('otp-verify').dataset.verifying = 'true';
        get('otp-verify').disabled = true;
        try {
          await api('register', { ...registration, code: get('otp-input').value.trim() });
          clearInterval(timer); registration = null; location.href = '/login.html';
        } catch (error) {
          get('otp-error').textContent = error.message; get('otp-error').classList.add('show');
        } finally { get('otp-verify').disabled = false; get('otp-verify').dataset.verifying = 'false'; }
      }
      capture(get('otp-verify'), 'click', verify);
      get('otp-input').addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); event.stopImmediatePropagation(); verify(); }
      }, true);
      capture(get('otp-cancel'), 'click', () => {
        clearInterval(timer); registration = null; get('otp-backdrop').classList.remove('show');
      });
    }
    document.documentElement.dataset.mu88Ready = 'true';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
