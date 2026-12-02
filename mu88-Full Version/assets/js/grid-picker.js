/* MU88 Parcel – shelf grid picker (shared by Staff intake S-03 and Admin
 * Shelf Management A-07).
 *
 * MU88.renderShelfGrid(container, opts) with:
 *   cols      number of letter columns, A.. (max 26)        default 6
 *   rows      number of number rows, 01.. (max 9)           default 5
 *   occupied  ['A-01', ...] occupied / blocked locations    default []
 *   selected  currently selected location or null
 *   mode      'pick'   – click an available cell -> onSelect(code)
 *             'block'  – click any cell -> toggles occupied (admin)
 *   onSelect  callback (code, wasOccupied)
 *
 * The layout can be persisted with MU88.saveShelfLayout / loadShelfLayout so
 * Staff sees what Admin configured. TODO(BE): replace localStorage with the
 * database-backed shelf configuration API. */
(function (global) {
  'use strict';

  var LAYOUT_KEY = 'mu88-shelf-layout';

  function code(colIdx, rowIdx) {
    return String.fromCharCode(65 + colIdx) + '-' + pad(rowIdx + 1);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function saveShelfLayout(layout) {
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (e) {}
  }

  function loadShelfLayout() {
    try { return JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); } catch (e) { return null; }
  }

  function renderShelfGrid(container, opts) {
    opts = opts || {};
    var cols = Math.min(Math.max(opts.cols || 6, 1), 26);
    var rows = Math.min(Math.max(opts.rows || 5, 1), 9);
    var occupied = {};
    (opts.occupied || []).forEach(function (c) { occupied[c] = true; });
    var selected = opts.selected || null;
    var mode = opts.mode === 'block' ? 'block' : 'pick';

    container.classList.add('shelf-block');
    container.innerHTML =
      '<div class="grid-legend">' +
      '  <span><span class="chip occupied"></span>' + (opts.legendOccupied || 'Occupied') + '</span>' +
      '  <span><span class="chip available"></span>' + (opts.legendAvailable || 'Available') + '</span>' +
      '</div>';

    var grid = document.createElement('div');
    grid.className = 'shelf-grid';
    grid.style.gridTemplateColumns = '28px repeat(' + cols + ', minmax(52px, 1fr))';

    /* header row: corner + A, B, C ... */
    grid.appendChild(_el('div', 'sg-corner'));
    for (var c = 0; c < cols; c++) {
      grid.appendChild(_el('div', 'sg-colhead', String.fromCharCode(65 + c)));
    }

    /* one row per number */
    for (var r = 0; r < rows; r++) {
      grid.appendChild(_el('div', 'sg-rowhead', pad(r + 1)));
      for (var c2 = 0; c2 < cols; c2++) {
        var cd = code(c2, r);
        var cell = _el('button', 'sg-cell', cd);
        cell.type = 'button';
        cell.dataset.code = cd;
        if (occupied[cd]) cell.classList.add('occupied');
        if (cd === selected) cell.classList.add('selected');
        grid.appendChild(cell);
      }
    }

    grid.addEventListener('click', function (ev) {
      var cell = ev.target.closest('.sg-cell');
      if (!cell) return;
      var cd = cell.dataset.code;
      var isOcc = cell.classList.contains('occupied');
      if (mode === 'pick') {
        if (isOcc) return;                       // occupied cells are not selectable
        var prev = grid.querySelector('.sg-cell.selected');
        if (prev) prev.classList.remove('selected');
        cell.classList.add('selected');
        if (opts.onSelect) opts.onSelect(cd, false);
      } else {                                   // admin block/unblock mode
        cell.classList.toggle('occupied');
        var nowOcc = cell.classList.contains('occupied');
        if (opts.onSelect) opts.onSelect(cd, nowOcc);
      }
    });

    container.appendChild(grid);
    return {
      grid: grid,
      selectedCode: function () {
        var s = grid.querySelector('.sg-cell.selected');
        return s ? s.dataset.code : null;
      }
    };
  }

  function _el(tag, cls, text) {
    var e = document.createElement(tag);
    e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  global.MU88 = global.MU88 || {};
  global.MU88.renderShelfGrid = renderShelfGrid;
  global.MU88.saveShelfLayout = saveShelfLayout;
  global.MU88.loadShelfLayout = loadShelfLayout;
})(window);
