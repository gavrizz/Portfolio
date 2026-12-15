// The page is composed on a 1440px canvas, like the Paper file it comes from.
// On narrower screens, zoom the whole page down so the composition holds.
(function () {
  var DESIGN_WIDTH = 1440;
  function fit() {
    var w = document.documentElement.clientWidth || window.innerWidth;
    var z = Math.min(1, w / DESIGN_WIDTH);
    document.documentElement.style.zoom = z < 1 ? String(z) : '';
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('beforeprint', function () { document.documentElement.style.zoom = ''; });
  window.addEventListener('afterprint', fit);
})();
