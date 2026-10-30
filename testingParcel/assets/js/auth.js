(function (root) {
  'use strict';
  const ACCOUNTS = 'mu88.accounts.v1';
  const SESSION = 'mu88.session.v1';
  const routes = { customer: 'customer/c02-home.html', staff: 'staff/s02-dashboard.html', admin: 'admin/a02-reports-logs.html' };
  const demos = [
    { email: 'student@mu88.com', name: 'Student', studentId: 'S123456', role: 'customer' },
    { email: 'staff@mu88.com', name: 'Chris Wong', role: 'staff' },
    { email: 'admin@mu88.com', name: 'Admin User', role: 'admin' }
  ];
  // 統一電郵格式，避免大小寫和前後空白造成重複帳戶。
  const normalize = email => email.trim().toLowerCase();
  // 從瀏覽器 localStorage 讀取示範帳戶。
  function read() { return JSON.parse(root.localStorage.getItem(ACCOUNTS) || '[]'); }

  function write(accounts) { root.localStorage.setItem(ACCOUNTS, JSON.stringify(accounts)); }
 
  function fail(key) { throw new Error(key); }
  // 使用指定 salt 和 PBKDF2 計算密碼雜湊。
  async function digest(password, salt) {
    const key = await root.crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await root.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  // 產生隨機salt並建立新密碼的hash資料。
  async function credentials(password) {
    const salt = Array.from(root.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    return { salt, hash: await digest(password, salt) };
  }
  // 只回傳畫面需要的帳戶欄位，不公開密碼明文。
  function publicAccount(account) {
    const { email, name, studentId, role } = account;
    return { email, name, studentId, role };
  }
  // 檢查密碼長度、空白及確認密碼是否一致。
  function validatePassword(password, confirmation) {
    if (password.length < 8 || !password.trim()) fail('password.short');
    if (password !== confirmation) fail('password.mismatch');
  }
  let initialization;
  // 初始化三個示範角色帳戶；資料仍只存在目前瀏覽器。
  function init() {
    if (!initialization) initialization = (async () => {
      if (!root.crypto?.subtle) fail('auth.unavailable');
      for (const demo of demos) {
        if (read().some(account => account.email === demo.email)) continue;
        const secret = await credentials('Demo1234!');
        const accounts = read();
        if (!accounts.some(account => account.email === demo.email)) write([...accounts, { ...demo, ...secret, revision: 1 }]);
      }
    })().catch(error => { initialization = null; throw error; });
    return initialization;
  }
  // 登入帳戶，處理失敗鎖定，成功後建立瀏覽器會話。
  async function login(email, password) {
    await init();
    const accounts = read();
    const index = accounts.findIndex(item => item.email === normalize(email));
    const account = accounts[index];
    if (account?.lockedUntil > Date.now()) fail('auth.locked');
    if (!account || await digest(password, account.salt) !== account.hash) {
      if (account) {
        account.failedAttempts = (account.failedAttempts || 0) + 1;
        if (account.failedAttempts >= 3) {
          account.lockedUntil = Date.now() + 15 * 60 * 1000;
          write(accounts);
          fail('auth.locked');
        }
        write(accounts);
      }
      fail('auth.invalid');
    }
    if (account.failedAttempts || account.lockedUntil) {
      account.failedAttempts = 0;
      account.lockedUntil = 0;
      write(accounts);
    }
    root.sessionStorage.setItem(SESSION, JSON.stringify({ email: account.email, revision: account.revision }));
    return publicAccount(account);
  }
  // 檢查註冊資料格式和電郵，學生編號是否重複。
  async function validateRegistration(data) {
    await init();
    const email = normalize(data.email);
    if (!data.name.trim() || !data.studentId.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('auth.required');
    validatePassword(data.password, data.confirmation);
    const accounts = read();
    if (accounts.some(account => account.email === email)) fail('auth.duplicate');
    if (accounts.some(account => account.studentId?.toLowerCase() === data.studentId.trim().toLowerCase())) fail('auth.studentDuplicate');
    return { ...data, name: data.name.trim(), email, studentId: data.studentId.trim() };
  }
  // 驗證資料後建立 customer 帳戶並寫入local storage。
  async function register({ name, email, studentId, password, confirmation }) {
    ({ name, email, studentId, password, confirmation } = await validateRegistration({ name, email, studentId, password, confirmation }));
    const secret = await credentials(password);
    const accounts = read();
    const account = { name, email, studentId, role: 'customer', ...secret, revision: 1 };
    write([...accounts, account]);
    return publicAccount(account);
  }
  let pendingRegistration = null;
  // 以瀏覽器加密亂數產生六位 OTP
  function createOtp() {
    return String(root.crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  }
  // 提供示範 OTP 的畫面狀態；正式版本不可把驗證碼傳回前端。
  function publicOtp() {
    return pendingRegistration && { email: pendingRegistration.data.email, demoCode: pendingRegistration.code, expiresAt: pendingRegistration.expiresAt, resendAt: pendingRegistration.resendAt };
  }
  // 驗證註冊資料並開始 OTP 流程，設定有效期及重發時間。
  async function beginRegistration(data) {
    const valid = await validateRegistration(data);
    const now = Date.now();
    pendingRegistration = { data: valid, code: createOtp(), expiresAt: now + 10 * 60 * 1000, resendAt: now + 180 * 1000 };
    return publicOtp();
  }
  // 重發示範 OTP，並重新設定有效期與重發限制
  function resendRegistrationOtp() {
    if (!pendingRegistration) fail('otp.restart');
    if (Date.now() < pendingRegistration.resendAt) fail('otp.wait');
    const now = Date.now();
    pendingRegistration.code = createOtp();
    pendingRegistration.expiresAt = now + 10 * 60 * 1000;
    pendingRegistration.resendAt = now + 180 * 1000;
    return publicOtp();
  }
  // 核對本機 OTP 和有效期，成功後建立示範帳戶
  async function verifyRegistrationOtp(code) {
    if (!pendingRegistration) fail('otp.restart');
    if (Date.now() > pendingRegistration.expiresAt) fail('otp.expired');
    if (!/^\d{6}$/.test(code) || code !== pendingRegistration.code) fail('otp.invalid');
    const data = pendingRegistration.data;
    pendingRegistration = null;
    return register(data);
  }
  // 根據 sessionStorage 及帳戶版本取得目前登入者。
  function current() {
    try {
      const session = JSON.parse(root.sessionStorage.getItem(SESSION) || 'null');
      const account = session && read().find(item => item.email === session.email && item.revision === session.revision && routes[item.role]);
      return account ? publicAccount(account) : null;
    } catch { return null; }
  }
  // 核對舊密碼，更新本機雜湊及帳戶版本。
  async function changePassword(oldPassword, password, confirmation) {
    const user = current();
    if (!user) fail('auth.signIn');
    const account = read().find(item => item.email === user.email);
    if (await digest(oldPassword, account.salt) !== account.hash) fail('password.oldIncorrect');
    validatePassword(password, confirmation);
    if (password === oldPassword) fail('password.same');
    const secret = await credentials(password);
    const accounts = read();
    const index = accounts.findIndex(item => item.email === user.email);
    if (index < 0 || accounts[index].revision !== account.revision) fail('auth.signIn');
    accounts[index] = { ...accounts[index], ...secret, revision: account.revision + 1 };
    write(accounts);
    root.sessionStorage.setItem(SESSION, JSON.stringify({ email: user.email, revision: accounts[index].revision }));
  }
  // 對外提供帳戶操作；logout 只移除目前瀏覽器的會話資料。
  root.MU88Auth = { init, login, register, beginRegistration, resendRegistrationOtp, verifyRegistrationOtp, current, changePassword, routes, logout() { root.sessionStorage.removeItem(SESSION); } };
})(globalThis);
