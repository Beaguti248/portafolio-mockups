// Mockup visual de Cala Neta: menu movil y formulario de contacto (validacion + "Solicitud lista"), sin servidor.
(function () {
  var CERRAR_ICONO = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>';

  // ---------- Menu movil ----------
  var toggle = document.querySelector('button[aria-controls="menu-movil"]');
  var header = document.querySelector('header');
  if (toggle && header) {
    var iconoMenu = toggle.innerHTML;
    var menu = null;

    function paginaActual() { return location.pathname.split('/').pop() || 'index.html'; }

    function construirMenu() {
      var enlaces = header.querySelectorAll('nav a');
      var cta = header.querySelector('div.hidden a');
      var html = '<nav class="flex flex-col gap-1">';
      enlaces.forEach(function (a) {
        var activo = a.getAttribute('href').split('#')[0] === paginaActual();
        html += '<a href="' + a.getAttribute('href') + '" class="rounded-lg px-3 py-3 text-base font-medium ' +
          (activo ? 'bg-mediterraneo/10 text-mediterraneo' : 'text-mares') + '">' + a.textContent + '</a>';
      });
      html += '</nav>';
      var el = document.createElement('div');
      el.id = 'menu-movil';
      el.className = 'border-t border-boira bg-espuma px-5 pb-6 pt-2 md:hidden';
      el.innerHTML = html;
      if (cta) {
        var b = cta.cloneNode(true);
        b.classList.remove('px-5', 'py-2.5', 'text-[15px]');
        b.classList.add('mt-4', 'w-full');
        el.appendChild(b);
      }
      return el;
    }

    function cerrar() {
      if (menu) { menu.remove(); menu = null; }
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Abrir menú');
      toggle.innerHTML = iconoMenu;
    }

    toggle.addEventListener('click', function () {
      if (menu) { cerrar(); return; }
      menu = construirMenu();
      header.appendChild(menu);
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Cerrar menú');
      toggle.innerHTML = CERRAR_ICONO;
    });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 768) cerrar(); });
  }

  // ---------- Formulario de contacto ----------
  var form = document.querySelector('form[novalidate]');
  if (!form) return;
  var contenedor = form.parentElement;
  var CAMPOS = [
    ['nombre', 'Escribe tu nombre.'],
    ['email', 'Escribe un email válido.'],
    ['tipoCliente', 'Selecciona una opción.'],
    ['tipoServicio', 'Selecciona un servicio.']
  ];

  function valor(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }

  function resumen() {
    var lineas = ['Solicitud de presupuesto · Cala Neta', 'Nombre: ' + valor('nombre'), 'Email: ' + valor('email')];
    if (valor('telefono')) lineas.push('Teléfono: ' + valor('telefono'));
    lineas.push('Tipo de cliente: ' + valor('tipoCliente'), 'Servicio: ' + valor('tipoServicio'));
    if (valor('frecuencia')) lineas.push('Frecuencia: ' + valor('frecuencia'));
    if (valor('zona')) lineas.push('Zona: ' + valor('zona'));
    if (valor('mensaje')) lineas.push('Mensaje: ' + valor('mensaje'));
    return lineas.join('\n');
  }

  function escapar(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function mostrarEnviado() {
    var icono = document.querySelector('section p svg');
    var panel = document.createElement('div');
    panel.className = 'rounded-2xl border border-boira bg-espuma-alta p-8';
    panel.innerHTML =
      (icono ? icono.outerHTML.replace('mt-0.5 shrink-0 ', '') : '') +
      '<h2 class="mt-4 text-2xl font-semibold tracking-tight text-mares">Solicitud lista</h2>' +
      '<p class="mt-2 max-w-md text-mares/75">Hemos preparado el resumen de tu solicitud. Cópialo y guárdalo, o envíanoslo por el canal que prefieras.</p>' +
      '<div class="mt-6 whitespace-pre-wrap rounded-lg bg-mares px-4 py-4 font-mono text-xs leading-relaxed text-espuma/85">' + escapar(resumen()) + '</div>' +
      '<button type="button" data-accion="copiar" class="mt-5 inline-flex items-center gap-2 rounded-full border border-mares/25 px-5 py-2.5 text-sm font-medium text-mares transition-transform active:translate-y-[1px] hover:border-mares">Copiar solicitud</button>' +
      '<button type="button" data-accion="otra" class="mt-5 ml-3 text-sm font-medium text-mediterraneo">Enviar otra solicitud</button>';
    form.remove();
    contenedor.appendChild(panel);
    panel.querySelector('[data-accion="copiar"]').addEventListener('click', function (e) {
      var b = e.currentTarget;
      var ok = function () { b.textContent = 'Copiado'; setTimeout(function () { b.textContent = 'Copiar solicitud'; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(resumen()).then(ok, ok); else ok();
    });
    panel.querySelector('[data-accion="otra"]').addEventListener('click', function () {
      form.reset();
      panel.remove();
      contenedor.appendChild(form);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelectorAll('[role="alert"]').forEach(function (p) { p.remove(); });
    var primero = null;
    CAMPOS.forEach(function (c) {
      var id = c[0], msg = c[1], ok;
      if (id === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor(id)); else ok = !!valor(id);
      var campo = document.getElementById(id);
      campo.setAttribute('aria-invalid', String(!ok));
      if (!ok) {
        var p = document.createElement('p');
        p.id = id + '-error'; p.setAttribute('role', 'alert'); p.className = 'mt-1.5 text-sm text-alerta'; p.textContent = msg;
        campo.parentElement.parentElement.appendChild(p);
        if (!primero) primero = campo;
      }
    });
    if (primero) { primero.focus(); return; }
    mostrarEnviado();
  });
})();