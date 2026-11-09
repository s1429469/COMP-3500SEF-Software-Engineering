/* MU88 Parcel – customer Menu dropdown (mockup 4.png).
 * Turns the inert "Menu" link into a dropdown with the seven entries.
 * Included by every customer page; works from file:// too. */
(function () {
  function init() {
    var link = document.querySelector('.menu-link');
    if (!link || link.dataset.menuBound) return;
    link.dataset.menuBound = '1';

    var wrap = document.createElement('span');
    wrap.className = 'menu-wrap';
    link.parentNode.insertBefore(wrap, link);
    wrap.appendChild(link);
    link.removeAttribute('href');
    link.style.cursor = 'pointer';

    var unread = '';
    try { unread = localStorage.getItem('mu88-unread') || ''; } catch (e) {}
    var dot = unread === '0' ? '' : '<span class="dot"></span>';

    var drop = document.createElement('div');
    drop.className = 'menu-drop';
    drop.innerHTML =
      '<a href="c12-settings.html">Settings</a>' +
      '<a href="c02-home.html">Home</a>' +
      '<a href="c10-notifications.html">Notifications' + dot + '</a>' +
      '<a href="c06-book-pickup.html">Book Pickup</a>' +
      '<a href="c08-qr-code.html">QR Code Display</a>' +
      '<a href="c09-pickup-history.html">Pickup History</a>' +
      '<a href="c11-feedback.html">Feedback</a>';
    wrap.appendChild(drop);

    link.addEventListener('click', function (e) {
      e.stopPropagation();
      drop.classList.toggle('show');
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) drop.classList.remove('show');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') drop.classList.remove('show');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
