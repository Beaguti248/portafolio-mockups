// Mockup visual de FrameAnim: inicio + editor con una animacion de ejemplo (pelota que rebota, 5 cuadros).
// El lienzo, las miniaturas y la piel de cebolla se dibujan con canvas; no hay archivos ni servidor.
(function () {
  var FONDO = '#121316', PAPEL = '#ffffff', SUELO = '#1f6f78', BOLA = '#ff6b4a';
  var PIEL_ANT1 = '#ffc1c1', PIEL_ANT2 = '#ffe9e9', PIEL_SIG = '#b9f1d1';
  var BOLAS = [[161, 572], [404, 385], [647, 237], [891, 385], [1134, 572]];   // coordenadas del proyecto (1280x720)
  var RADIO = 51, SUELO_Y = 635, SUELO_X1 = 26, SUELO_X2 = 1255, FPS = 12;
  var ICONO_PAUSA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="none"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>';

  var home = document.getElementById('home');
  var editor = document.getElementById('editor');
  var vista = document.getElementById('view');
  var cuadros = [].slice.call(document.querySelectorAll('#editor .tl-frames .fcard:not(.add)'));
  var info = document.querySelector('#editor .tl-info');
  var play = document.querySelector('#editor .icon-btn.play');
  var iconoPlay = play ? play.innerHTML : '';
  var actual = Math.max(0, cuadros.findIndex(function (c) { return c.classList.contains('sel'); }));
  var timer = null;

  function suelo(ctx, s) {
    ctx.beginPath(); ctx.moveTo(SUELO_X1 * s, SUELO_Y * s); ctx.lineTo(SUELO_X2 * s, SUELO_Y * s);
    ctx.strokeStyle = SUELO; ctx.lineWidth = Math.max(1, 6 * s); ctx.lineCap = 'round'; ctx.stroke();
  }
  function bola(ctx, i, color, s) {
    ctx.beginPath(); ctx.arc(BOLAS[i][0] * s, BOLAS[i][1] * s, RADIO * s, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }

  // El lienzo toma el tamaño de su contenedor (como hace la app al abrir el editor) y centra la hoja 1280x720
  function ajustarVista() {
    var caja = vista.parentElement, dpr = window.devicePixelRatio || 1;
    var w = caja.clientWidth, h = caja.clientHeight;
    if (!w || !h) return false;
    vista.style.width = w + 'px'; vista.style.height = h + 'px';
    vista.width = Math.round(w * dpr); vista.height = Math.round(h * dpr);
    return true;
  }
  function pintarVista(conPiel) {
    if (vista.width < 10 && !ajustarVista()) return;
    var ctx = vista.getContext('2d'), dpr = window.devicePixelRatio || 1;
    var w = vista.width / dpr, h = vista.height / dpr;
    var s = Math.min((w - 32) / 1280, (h - 32) / 720);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = FONDO; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate((w - 1280 * s) / 2, (h - 720 * s) / 2);
    ctx.fillStyle = PAPEL; ctx.fillRect(0, 0, 1280 * s, 720 * s);
    if (conPiel) {
      if (actual > 1) bola(ctx, actual - 2, PIEL_ANT2, s);
      if (actual > 0) bola(ctx, actual - 1, PIEL_ANT1, s);
      if (actual < BOLAS.length - 1) bola(ctx, actual + 1, PIEL_SIG, s);
    }
    suelo(ctx, s); bola(ctx, actual, BOLA, s);
    ctx.restore();
  }
  function pintarMiniaturas() {
    cuadros.forEach(function (c, i) {
      var cv = c.querySelector('canvas'), ctx = cv.getContext('2d'), s = cv.width / 1280;
      ctx.fillStyle = PAPEL; ctx.fillRect(0, 0, cv.width, cv.height);
      suelo(ctx, s); bola(ctx, i, BOLA, s);
    });
  }
  function pintarCapa() {
    var cv = document.querySelector('#editor .lthumb canvas');
    if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    var s = cv.width / 1280; suelo(ctx, s); bola(ctx, actual, BOLA, s);
  }
  function pintarPincel() {
    var cv = document.querySelector('#editor canvas.brush-prev'); if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#e8eaed'; ctx.lineCap = 'round'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(24, 62); ctx.bezierCurveTo(90, 8, 160, 92, 276, 26); ctx.stroke();
  }

  function seleccionar(i) {
    actual = i;
    cuadros.forEach(function (c, k) { c.classList.toggle('sel', k === i); });
    if (info) info.textContent = (i + 1) + ' / ' + cuadros.length + ' · ' + (cuadros.length / FPS).toFixed(1) + 's';
    pintarVista(!timer); pintarCapa();
  }
  function detener() {
    if (!timer) return;
    clearInterval(timer); timer = null;
    if (play) { play.classList.remove('on'); play.innerHTML = iconoPlay; }
    seleccionar(actual);
  }
  function alternarReproduccion() {
    if (timer) { detener(); return; }
    if (play) { play.classList.add('on'); play.innerHTML = ICONO_PAUSA; }
    timer = setInterval(function () { seleccionar((actual + 1) % cuadros.length); }, 1000 / FPS);
  }

  cuadros.forEach(function (c, i) { c.addEventListener('click', function () { detener(); seleccionar(i); }); });
  if (play) play.addEventListener('click', alternarReproduccion);
  document.addEventListener('keydown', function (e) {
    if (editor.classList.contains('hidden')) return;
    if (e.key === 'ArrowRight') { detener(); seleccionar(Math.min(cuadros.length - 1, actual + 1)); }
    if (e.key === 'ArrowLeft') { detener(); seleccionar(Math.max(0, actual - 1)); }
    if (e.key === 'Enter' && !/INPUT|BUTTON|SELECT/.test(document.activeElement.tagName)) alternarReproduccion();
  });

  // ---- Navegacion inicio <-> editor ----
  function abrirEditor() { home.classList.add('hidden'); editor.classList.remove('hidden'); ajustarVista(); pintarVista(!timer); }
  function abrirInicio() { detener(); editor.classList.add('hidden'); home.classList.remove('hidden'); }
  document.querySelectorAll('#home .proj-card').forEach(function (c) {
    c.addEventListener('click', abrirEditor);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter') abrirEditor(); });
  });
  var kebab = document.querySelector('#home .kebab');
  if (kebab) kebab.addEventListener('click', function (e) { e.stopPropagation(); });
  var volver = document.querySelector('#editor button[title="Proyectos"]');
  if (volver) volver.addEventListener('click', abrirInicio);

  window.addEventListener('resize', function () { if (!editor.classList.contains('hidden')) { ajustarVista(); pintarVista(!timer); } });
  pintarMiniaturas(); pintarCapa(); pintarPincel(); pintarVista(true);
})();