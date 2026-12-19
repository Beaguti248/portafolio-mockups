// Mockup visual: replica los estados de la app (vacio, error, convirtiendo, listo) sin servidor.
(function () {
  var form = document.querySelector('form');
  var input = form.querySelector('input');
  var go = form.querySelector('.go');
  var paste = form.querySelector('.paste');
  var feedback = document.querySelector('.feedback');
  var wave = document.getElementById('wave');
  var HOST = /^(?:[a-z0-9-]+\.)*tiktok\.com$/i;
  var busy = false;

  var ICO_OK = '<svg class="ico" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8 12.5 3 3 5-6"/></svg>';
  var ICO_ERR = '<svg class="ico" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17.5v.01"/></svg>';

  function isTikTokUrl(v) {
    try { var u = new URL(v.trim()); return /^https?:$/.test(u.protocol) && HOST.test(u.hostname); }
    catch (e) { return false; }
  }
  function show(cls, html) { feedback.innerHTML = html ? '<p class="msg ' + cls + '">' + html + '</p>' : ''; }
  function sync() { go.disabled = busy || !input.value.trim(); paste.disabled = busy; }

  function download() {
    if (busy) return;
    if (!isTikTokUrl(input.value)) {
      show('error', ICO_ERR + '<span>Pega un enlace válido de TikTok (por ejemplo https://www.tiktok.com/@usuario/video/123…).</span>');
      return;
    }
    busy = true; input.disabled = true; sync();
    wave.classList.add('busy');
    go.textContent = 'Convirtiendo…';
    show('info', '<span class="spinner" aria-hidden="true"></span><span>Descargando y extrayendo el audio. Puede tardar unos segundos, no cierres esta ventana.</span>');
    setTimeout(function () {
      busy = false; input.disabled = false; sync();
      // el foco se perdió al desactivar la casilla: se devuelve para seguir con el teclado
      if (!document.activeElement || document.activeElement === document.body) input.focus({ preventScroll: true });
      wave.classList.remove('busy');
      go.textContent = 'Descargar MP3';
      show('success', ICO_OK + '<span><b>¡Listo!</b> Tu audio se ha guardado en Descargas.<small>tiktok.mp3</small></span>');
    }, 1800);
  }

  input.addEventListener('input', sync);
  input.addEventListener('paste', function (e) {
    var t = (e.clipboardData || window.clipboardData).getData('text');
    if (isTikTokUrl(t)) { e.preventDefault(); input.value = t.trim(); sync(); download(); }
  });
  paste.addEventListener('click', function () {
    input.value = 'https://www.tiktok.com/@usuario/video/7300000000000000000';
    sync(); download();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); download(); });
  sync();
})();
