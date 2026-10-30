/* MU88 Parcel – shared front-end helpers (static demo only) */

/* Draw a decorative (non-scannable) QR-look pattern into a canvas.
 * Deterministic so the picture is stable between clicks. */
function drawFakeQR(canvas) {
  var n = 25;                       // modules per side
  var size = canvas.width;
  var s = size / n;
  var ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#111111';

  var seed = 88;
  function rnd() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  }

  function inFinderZone(x, y) {
    return (x < 9 && y < 9) || (x > n - 10 && y < 9) || (x < 9 && y > n - 10);
  }

  for (var y = 0; y < n; y++) {
    for (var x = 0; x < n; x++) {
      if (!inFinderZone(x, y) && rnd() < 0.45) {
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
  }

  function finder(cx, cy) {
    ctx.fillRect(cx * s, cy * s, 7 * s, 7 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect((cx + 1) * s, (cy + 1) * s, 5 * s, 5 * s);
    ctx.fillStyle = '#111111';
    ctx.fillRect((cx + 2) * s, (cy + 2) * s, 3 * s, 3 * s);
  }
  finder(0, 0);
  finder(n - 7, 0);
  finder(0, n - 7);
}
