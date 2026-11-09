/* MU88 Parcel – demo autoplay chain.
 * Inactive in normal use: the script only runs when the page URL
 * contains ?demo=1. Open demo-start.html to start the guided tour.
 * Top-level navigation only, so it also works from file:// with no server. */
(function () {
  if (location.search.indexOf('demo=1') === -1) return;
  /* fast=1: shorter dwell times so the whole tour fits a 90 s recording */
  var SCALE = location.search.indexOf('fast=1') !== -1 ? 0.65 : 1;

  /* [page path relative to site root, dwell ms before moving on] */
  var FLOW = [
    ['login.html', 3000],
    ['customer/c02-home.html', 3000],
    ['customer/c14-manage-booking.html', 3000],
    ['customer/c06-book-pickup.html', 3600],
    ['customer/c07-booking-confirmation.html', 2900],
    ['customer/c08-qr-code.html', 3600],
    ['customer/c07-booking-confirmation.html', 2300],
    ['customer/c02-home.html', 2300],
    ['customer/c05-register-tracking.html', 2800],
    ['customer/c03-my-parcels.html', 2800],
    ['customer/c04-parcel-detail.html', 2900],
    ['customer/c11-feedback.html', 2800],
    ['customer/c04-parcel-detail.html', 2300],
    ['customer/c03-my-parcels.html', 2300],
    ['customer/c02-home.html', 2300],
    ['customer/c09-pickup-history.html', 2700],
    ['customer/c10-notifications.html', 2700],
    ['customer/c12-settings.html', 2700],
    ['customer/c13-language.html', 2900],
    ['login.html', 2500],
    ['staff/s02-dashboard.html', 3100],
    ['staff/s03-parcel-intake.html', 3600],
    ['staff/s02-dashboard.html', 2300],
    ['staff/s05-todays-bookings.html', 3100],
    ['staff/s02-dashboard.html', 2300],
    ['staff/s07-overdue-parcels.html', 2900],
    ['staff/s02-dashboard.html', 2300],
    ['staff/s09-issue-handling.html', 2900],
    ['staff/s02-dashboard.html', 2300],
    ['staff/s06-qr-verification.html', 2900],
    ['staff/s08-parcel-lookup.html', 2900],
    ['staff/s10-settings.html', 2900],
    ['login.html', 2500],
    ['admin/a02-reports-logs.html', 3100],
    ['admin/a03-audit-log.html', 2900],
    ['admin/a04-daily-summary.html', 2900],
    ['admin/a05-performance-metrics.html', 2900],
    ['admin/a06-slot-management.html', 3600],
    ['admin/a07-shelf-management.html', 3400],
    ['admin/a08-settings.html', 3400]
  ];

  /* current position: explicit &step=N wins (pages may repeat in the flow),
   * otherwise locate by path (entry from demo-start.html) */
  var here = location.pathname.replace(/\\/g, '/');
  var idx = -1;
  var m = location.search.match(/step=(\d+)/);
  if (m && FLOW[parseInt(m[1], 10)] && here.indexOf(FLOW[parseInt(m[1], 10)][0]) !== -1) {
    idx = parseInt(m[1], 10);
  } else {
    for (var i = 0; i < FLOW.length; i++) {
      if (here.indexOf(FLOW[i][0]) !== -1) { idx = i; break; }
    }
  }
  if (idx === -1) return;

  var page = FLOW[idx][0];

  /* small visual touches so the demo does not look fully static */
  setTimeout(function () {
    try {
      if (page.indexOf('c06-book-pickup') !== -1) {
        var boxes = document.querySelectorAll('label.check input');
        if (boxes[0]) boxes[0].checked = true;
      } else if (page.indexOf('c08-qr-code') !== -1) {
        var qr = document.getElementById('view-qr');
        if (qr) qr.click();
      } else if (page.indexOf('c13-language') !== -1) {
        var eng = document.querySelectorAll('label.check input')[0];
        if (eng) eng.checked = true;
      }
    } catch (e) { /* demo-only, never break the page */ }
  }, 900);

  var next = FLOW[idx + 1];
  if (!next) return; /* last screen: hold */

  setTimeout(function () {
    var root = location.href.split('?')[0];
    var m2 = root.match(/(.*\/(?:customer|staff|admin)\/)[^/]*$/);
    root = m2 ? m2[1] : root.replace(/[^/]*$/, '');
    var fast = SCALE !== 1 ? '&fast=1' : '';
    location.href = root + next[0] + '?demo=1' + fast + '&step=' + (idx + 1);
  }, FLOW[idx][1] * SCALE);
})();
