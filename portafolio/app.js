// Portafolio: pinta la página a partir de portafolio/datos.js (PERFIL, PORTADA y PROYECTOS).
(function () {
  document.documentElement.classList.add('js');
  var P = window.PERFIL || {};
  var LISTA = window.PROYECTOS || [];
  var PORTADA = window.PORTADA || {};
  var IMG = 'portafolio/img/';
  var ICONO_EXT = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  var ICONO_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var ICONO_OK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  var reducir = window.matchMedia('(prefers-reduced-motion: reduce)');
  var porId = {};
  LISTA.forEach(function (p) { porId[p.id] = p; });

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'texto') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (hijos || []).forEach(function (h) { if (h) e.appendChild(h); });
    return e;
  }
  function dos(n) { return ('0' + n).slice(-2); }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // ---------- Tema ----------
  var raiz = document.documentElement;
  var temaGuardado = leer('portafolio-tema');
  var claroSistema = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches;
  function ponerTema(t) {
    if (t === 'claro') raiz.setAttribute('data-tema', 'claro'); else raiz.removeAttribute('data-tema');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'claro' ? '#f6f4f0' : '#0c0d10';
  }
  ponerTema(temaGuardado || (claroSistema ? 'claro' : 'oscuro'));
  document.querySelector('.tema').addEventListener('click', function () {
    var t = raiz.getAttribute('data-tema') === 'claro' ? 'oscuro' : 'claro';
    ponerTema(t); guardar('portafolio-tema', t);
  });

  // ---------- Perfil ----------
  document.querySelectorAll('[data-perfil]').forEach(function (n) {
    var v = P[n.getAttribute('data-perfil')];
    if (v) n.textContent = v;
  });
  var h1 = document.querySelector('.hero h1');
  if (P.nombre && h1) {            // el nombre en dos líneas: el apellido con el color de acento
    var partes = P.nombre.split(' ');
    h1.textContent = partes[0];
    if (partes.length > 1) h1.appendChild(el('em', { texto: partes.slice(1).join(' ') }));
  }
  if (P.nombre) document.title = 'Portafolio · ' + P.nombre;
  document.getElementById('anio').textContent = new Date().getFullYear();

  // ---------- Contacto (solo los enlaces rellenados) ----------
  var enlaces = [];
  if (P.email) enlaces.push({ texto: P.email, url: 'mailto:' + P.email, principal: true });
  if (P.github) enlaces.push({ texto: 'GitHub', url: P.github });
  if (P.linkedin) enlaces.push({ texto: 'LinkedIn', url: P.linkedin });
  (P.otros || []).forEach(function (o) { if (o && o.url) enlaces.push(o); });
  var caja = document.getElementById('enlaces');
  enlaces.forEach(function (o) {
    var externo = !/^mailto:/.test(o.url);
    caja.appendChild(el('a', Object.assign({ class: 'btn' + (o.principal ? ' principal' : ''), href: o.url, html: '' },
      externo ? { target: '_blank', rel: 'noopener' } : {}), [document.createTextNode(o.texto)]));
  });
  if (!enlaces.length) document.querySelectorAll('[data-si-contacto]').forEach(function (n) { n.hidden = true; });

  // ---------- Cifras ----------
  var tipos = [], tec = {};
  LISTA.forEach(function (p) {
    if (tipos.indexOf(p.tipo) < 0) tipos.push(p.tipo);
    (p.tecnologias || []).forEach(function (t) { tec[t] = (tec[t] || 0) + 1; });
  });
  document.getElementById('n-proyectos').textContent = LISTA.length;
  document.getElementById('n-tipos').textContent = tipos.length;
  document.getElementById('n-tec').textContent = Object.keys(tec).length;
  var nDemos = LISTA.filter(function (p) { return p.demo; }).length;
  if (nDemos) document.getElementById('sello-texto').textContent = nDemos + ' demos en vivo: pruébalas sin instalar nada';

  // ---------- Marcos con la demo real a escala ----------
  function medidas(p) { return { w: p.ancho || (p.marco === 'telefono' ? 390 : 1440), h: p.alto || (p.marco === 'telefono' ? 844 : 900) }; }
  var ICONO_CANDADO = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  // Estado de carga: la pantalla enseña un esqueleto hasta que la demo ha pintado
  function alCargar(f, caja) {
    f.addEventListener('load', function () {
      if (!f.getAttribute('src') || f.getAttribute('src') === 'about:blank') return;
      caja.classList.add('listo');
    });
  }

  function marcoDemo(p, cargaYa, portatil) {
    var m = medidas(p);
    var frame = el('iframe', { title: 'Vista previa de ' + p.nombre, tabindex: '-1', scrolling: 'no', 'aria-hidden': 'true' });
    var boton = el('button', { type: 'button', class: 'abrir', 'data-abrir': p.id, 'aria-label': 'Abrir la demo de ' + p.nombre + ' a pantalla completa', html: '<span>' + ICONO_PLAY + '<em>Probar la demo</em></span>' });
    var pantalla = el('div', { class: 'pantalla', 'data-w': m.w, 'data-h': m.h, style: '--ar:' + m.w + '/' + m.h }, [frame, boton]);
    alCargar(frame, pantalla);
    frame.setAttribute(cargaYa ? 'src' : 'data-src', p.demo);
    if (p.marco === 'telefono') return el('div', { class: 'telefono', style: '--tinte:' + (p.color || '#ff7a45') }, [pantalla]);
    var barra = el('div', { class: 'ventana-barra', 'aria-hidden': 'true', html: '<i></i><i></i><i></i><b>' + ICONO_CANDADO + '<span></span></b>' });
    barra.querySelector('b span').textContent = p.nombre.toLowerCase() + ' · demo';
    var ventana = el('div', { class: 'ventana' }, [barra, pantalla]);
    if (!portatil) return ventana;
    return el('div', { class: 'portatil' }, [el('div', { class: 'portatil-tapa' }, [ventana]), el('div', { class: 'portatil-base', 'aria-hidden': 'true' })]);
  }

  // Portada: portátil + móvil con demos en vivo
  var escenario = document.getElementById('escenario');
  [PORTADA.escritorio, PORTADA.movil].forEach(function (id, i) {
    if (porId[id] && porId[id].demo) escenario.appendChild(marcoDemo(porId[id], true, i === 0));
  });
  if (!escenario.querySelector('.pantalla')) escenario.hidden = true;

  // ---------- Índice rápido (una tarjeta por proyecto) ----------
  var indice = document.getElementById('indice');
  LISTA.forEach(function (p, i) {
    var a = el('a', { href: '#p-' + p.id, class: 'ind', style: '--tinte:' + (p.color || '#ff7a45') }, [
      el('span', { class: 'ind-cab' }, [el('span', { class: 'ind-num', texto: dos(i + 1) }), el('span', { class: 'ind-tipo', texto: p.tipo })]),
      el('strong', { texto: p.nombre }),
      el('span', { class: 'ind-res', texto: p.resumen || '' })
    ]);
    indice.appendChild(el('li', {}, [a]));
  });

  // ---------- Un bloque por proyecto ----------
  var grid = document.getElementById('grid');
  var tarjetas = LISTA.map(function (p, i) {
    var acciones = el('div', { class: 'p-acciones' }, [
      p.demo ? el('button', { type: 'button', class: 'btn principal', 'data-abrir': p.id, html: ICONO_PLAY + 'Probar la demo' }) : null,
      (p.capturas || []).length ? el('a', { class: 'btn', href: '#proyecto=' + p.id, texto: 'Ver capturas' }) : null,
      p.demo ? el('a', { class: 'btn', href: p.demo, target: '_blank', rel: 'noopener', html: 'Abrir en pestaña ' + ICONO_EXT }) : null,
      (P.repo && p.carpeta) ? el('a', { class: 'btn', href: P.repo.replace(/\/$/, '') + '/tree/main/' + p.carpeta.split('/').map(encodeURIComponent).join('/'), target: '_blank', rel: 'noopener', html: 'Código ' + ICONO_EXT }) : null
    ]);
    var puntos = el('ul', { class: 'p-puntos' }, (p.puntos || []).map(function (t) {
      return el('li', { html: ICONO_OK }, [el('span', { texto: t })]);
    }));
    var visual = el('div', { class: 'p-visual' + (p.marco === 'telefono' ? ' es-telefono' : '') });
    if (p.demo) {
      visual.appendChild(el('span', { class: 'en-vivo', 'aria-hidden': 'true', html: '<span class="punto"></span>Demo en vivo' }));
      visual.appendChild(marcoDemo(p, false));
    }
    else if (p.capturas && p.capturas[0]) visual.appendChild(el('img', { src: IMG + p.capturas[0][0], alt: 'Captura de ' + p.nombre, loading: 'lazy', decoding: 'async' }));
    var card = el('article', { class: 'proyecto rev', id: 'p-' + p.id, 'data-id': p.id, 'aria-labelledby': 'h-' + p.id, style: '--tinte:' + (p.color || '#ff7a45') }, [
      el('div', { class: 'p-texto' }, [
        el('p', { class: 'p-meta' }, [el('span', { class: 'p-num', texto: dos(i + 1) + ' / ' + dos(LISTA.length) }), el('span', { class: 'p-tipo', texto: p.tipo })]),
        el('h3', { id: 'h-' + p.id, texto: p.nombre }),
        p.resumen && p.descripcion ? el('p', { class: 'p-lead', texto: p.resumen }) : null,
        el('p', { class: 'p-desc', texto: p.descripcion || p.resumen }),
        puntos,
        el('ul', { class: 'tags', 'aria-label': 'Tecnologías de ' + p.nombre }, (p.tecnologias || []).map(function (t) { return el('li', { texto: t }); })),
        acciones
      ]),
      visual
    ]);
    grid.appendChild(card);
    return { p: p, card: card };
  });

  // Escala de las vistas previas: la página real a tamaño de dispositivo, reducida al ancho de su marco
  function escalar(caja) {
    var f = caja.querySelector('iframe'); if (!f) return;
    var w = +caja.getAttribute('data-w'), h = +caja.getAttribute('data-h');
    f.style.width = w + 'px'; f.style.height = h + 'px';
    f.style.transform = 'scale(' + (caja.getBoundingClientRect().width / w) + ')'; // ancho exacto: evita una línea fina en el borde
  }
  var pantallas = [].slice.call(document.querySelectorAll('.pantalla[data-w]'));
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { escalar(e.target); }); });
    pantallas.forEach(function (b) { ro.observe(b); });
  } else { window.addEventListener('resize', function () { pantallas.forEach(escalar); }); }
  pantallas.forEach(escalar);

  // Las demos de más abajo se cargan al acercarse: la página abre rápido y gasta poco
  var perezosos = [].slice.call(document.querySelectorAll('iframe[data-src]'));
  function cargarFrame(f) { if (f.getAttribute('data-src')) { f.src = f.getAttribute('data-src'); f.removeAttribute('data-src'); } }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { cargarFrame(e.target); io.unobserve(e.target); } }); }, { rootMargin: '500px 0px' });
    perezosos.forEach(function (f) { io.observe(f); });
  } else { perezosos.forEach(cargarFrame); }

  // Aparición al hacer scroll (una vez)
  var revs = [].slice.call(document.querySelectorAll('.rev'));
  if ('IntersectionObserver' in window && !reducir.matches) {
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io2.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revs.forEach(function (r) { io2.observe(r); });
  } else { revs.forEach(function (r) { r.classList.add('visto'); }); }

  // ---------- Filtros (tipo y tecnología) ----------
  var filtro = { tipo: null, tec: null };
  var cajaFiltros = document.querySelector('.filtros');
  var cajaStack = document.getElementById('lista-stack');
  var estado = document.getElementById('estado');

  function aplicar() {
    var visibles = 0;
    tarjetas.forEach(function (t) {
      var ok = (!filtro.tipo || t.p.tipo === filtro.tipo) && (!filtro.tec || (t.p.tecnologias || []).indexOf(filtro.tec) >= 0);
      t.card.hidden = !ok;
      if (ok) { t.card.classList.toggle('inv', visibles % 2 === 1); visibles++; }
    });
    cajaFiltros.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String((b.dataset.tipo || null) === filtro.tipo && !filtro.tec));
    });
    cajaStack.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.tec === filtro.tec));
    });
    estado.textContent = '';
    if (filtro.tipo || filtro.tec) {
      var que = filtro.tec ? ' con ' + filtro.tec : ' de tipo «' + filtro.tipo + '»';
      estado.appendChild(document.createTextNode('Mostrando ' + visibles + ' de ' + LISTA.length + ' proyectos' + que + '.'));
      estado.appendChild(el('button', { type: 'button', id: 'quitar', texto: 'Ver todos' }));
    }
  }
  function boton(texto, n, datos) {
    return el('button', Object.assign({ type: 'button', 'aria-pressed': 'false' }, datos), [document.createTextNode(texto), el('span', { class: 'n', texto: String(n) })]);
  }
  cajaFiltros.appendChild(boton('Todos', LISTA.length, {}));
  tipos.forEach(function (t) {
    cajaFiltros.appendChild(boton(t, LISTA.filter(function (p) { return p.tipo === t; }).length, { 'data-tipo': t }));
  });
  cajaFiltros.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtro.tipo = b.dataset.tipo || null; filtro.tec = null; aplicar();
  });

  Object.keys(tec).sort(function (a, b) { return tec[b] - tec[a] || a.localeCompare(b); }).forEach(function (t) {
    cajaStack.appendChild(el('li', {}, [boton(t, tec[t], { 'data-tec': t })]));
  });
  cajaStack.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtro.tec = filtro.tec === b.dataset.tec ? null : b.dataset.tec; filtro.tipo = null; aplicar();
    if (filtro.tec) document.getElementById('proyectos').scrollIntoView();
  });
  estado.addEventListener('click', function (e) {
    if (e.target.id !== 'quitar') return;
    filtro = { tipo: null, tec: null }; aplicar();
    cajaFiltros.querySelector('button').focus({ preventScroll: true });
  });
  aplicar();
  // Si el proyecto del índice está oculto por un filtro, se quitan los filtros antes de saltar a él
  indice.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    var destino = document.getElementById(a.getAttribute('href').slice(1));
    if (destino && destino.hidden) { filtro = { tipo: null, tec: null }; aplicar(); }
  });

  // ---------- Sección actual resaltada en la barra ----------
  var navLinks = [].slice.call(document.querySelectorAll('.barra nav a'));
  if ('IntersectionObserver' in window) {
    // la franja central de la ventana decide la sección actual; las secciones sin enlace lo quitan
    var io3 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (e.target.id && a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach(function (s) { io3.observe(s); });
  }

  // ---------- Ficha con capturas ----------
  var dlg = document.getElementById('detalle');
  var dImg = document.getElementById('d-img'), dPie = document.getElementById('d-pie'), dMini = document.getElementById('d-mini');
  var actual = null, idx = 0;

  function verCaptura(i) {
    var c = actual.capturas[i]; if (!c) return;
    idx = i;
    dImg.src = IMG + c[0];
    dImg.alt = actual.nombre + ': ' + c[1];
    dPie.textContent = c[1] + (actual.capturas.length > 1 ? '  ·  ' + (i + 1) + ' / ' + actual.capturas.length : '');
    dMini.querySelectorAll('button').forEach(function (b, j) { b.setAttribute('aria-current', String(j === i)); });
  }

  function abrirDetalle(id) {
    var p = porId[id];
    if (!p) return;
    actual = p;
    document.getElementById('d-tipo').textContent = p.tipo;
    document.getElementById('d-titulo').textContent = p.nombre;
    document.getElementById('d-desc').textContent = p.descripcion || p.resumen;
    var ul = document.getElementById('d-puntos'); ul.innerHTML = '';
    (p.puntos || []).forEach(function (t) { ul.appendChild(el('li', { texto: t })); });
    var tags = document.getElementById('d-tags'); tags.innerHTML = '';
    (p.tecnologias || []).forEach(function (t) { tags.appendChild(el('li', { texto: t })); });

    var acc = document.getElementById('d-acciones'); acc.innerHTML = '';
    if (p.demo) acc.appendChild(el('button', { type: 'button', class: 'btn principal', 'data-abrir': p.id, html: ICONO_PLAY + 'Probar la demo' }));
    if (p.demo) acc.appendChild(el('a', { class: 'btn', href: p.demo, target: '_blank', rel: 'noopener', html: 'Abrir en pestaña ' + ICONO_EXT }));
    if (P.repo && p.carpeta) acc.appendChild(el('a', { class: 'btn', href: P.repo.replace(/\/$/, '') + '/tree/main/' + p.carpeta.split('/').map(encodeURIComponent).join('/'), target: '_blank', rel: 'noopener', html: 'Código ' + ICONO_EXT }));

    dMini.innerHTML = '';
    (p.capturas || []).forEach(function (c, i) {
      var b = el('button', { type: 'button', role: 'listitem', 'aria-label': 'Ver captura: ' + c[1] }, [el('img', { src: IMG + c[0], alt: '', loading: 'lazy' })]);
      b.addEventListener('click', function () { verCaptura(i); });
      dMini.appendChild(b);
    });
    dMini.hidden = (p.capturas || []).length < 2;
    verCaptura(0);

    if (!dlg.open) { dlg.showModal(); document.body.classList.add('bloqueado'); }
    dlg.querySelector('.d-cuerpo').scrollTop = 0;
  }

  function cerrarDetalle() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () {
    document.body.classList.remove('bloqueado');
    if (/^#proyecto=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#proyectos');
  });
  dlg.querySelector('.cerrar').addEventListener('click', cerrarDetalle);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) cerrarDetalle(); }); // clic fuera
  dlg.addEventListener('keydown', function (e) {
    if (!actual || !actual.capturas.length) return;
    if (e.key === 'ArrowRight') verCaptura((idx + 1) % actual.capturas.length);
    if (e.key === 'ArrowLeft') verCaptura((idx - 1 + actual.capturas.length) % actual.capturas.length);
  });

  // ---------- Visor a pantalla completa de la demo ----------
  var visor = document.getElementById('demo-vivo');
  var vIdx = 0, vDisp = 'escritorio', vPag = 0, vFoco = null;
  var TAM = { tableta: [820, 1180], movil: [390, 860] };
  var conDemo = LISTA.filter(function (p) { return p.demo; });

  function vPaginas(p) { return [['Inicio', p.demo]].concat(p.paginas || []); }

  function vAjustar() {
    if (!visor.open) return;
    var p = conDemo[vIdx], esc = document.getElementById('v-esc'), m = document.getElementById('v-marco'), f = document.getElementById('v-iframe');
    var cs = getComputedStyle(esc);
    var aw = esc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var ah = esc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var d = (window.innerWidth <= 700 || p.fijo) ? 'escritorio' : vDisp;
    var borde = d === 'escritorio' ? 0 : 20;
    m.classList.toggle('v-disp', d !== 'escritorio');
    var w, h, med = medidas(p);
    if (d === 'escritorio' && p.fijo) {            // ventana de tamaño fijo (app de escritorio): se escala para que quepa entera
      var s = Math.min(1, aw / med.w, ah / med.h);
      w = med.w * s; h = med.h * s;
      f.style.width = med.w + 'px'; f.style.height = med.h + 'px'; f.style.transform = 'scale(' + s + ')';
    } else {
      if (d === 'escritorio') { w = aw; h = ah; }
      else { w = Math.min(TAM[d][0], aw - borde); h = Math.min(TAM[d][1], ah - borde); }
      f.style.width = '100%'; f.style.height = '100%'; f.style.transform = 'none';
    }
    m.style.width = Math.floor(w) + 'px'; m.style.height = Math.floor(h) + 'px';
  }
  function vPintarDisp() {
    document.querySelectorAll('#v-disp button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-d') === vDisp ? 'true' : 'false'); });
  }
  function vPintarPaginas(p) {
    var g = document.getElementById('v-paginas');
    g.innerHTML = '';
    if (!(p.paginas || []).length) { g.hidden = true; return; }
    g.hidden = false;
    vPaginas(p).forEach(function (x, i) {
      g.appendChild(el('button', { type: 'button', 'data-pag': i, 'aria-pressed': String(i === vPag), texto: x[0] }));
    });
  }
  function vCargar() {
    var p = conDemo[vIdx], url = vPaginas(p)[vPag][1];
    document.getElementById('v-titulo').textContent = p.nombre;
    document.getElementById('v-tipo').textContent = p.tipo;
    document.getElementById('v-iframe').title = 'Demo de ' + p.nombre;
    document.getElementById('v-ext').href = url;
    document.getElementById('v-esc').style.setProperty('--tinte', p.color || '#ff7a45');
    visor.style.setProperty('--tinte', p.color || '#ff7a45');
    document.getElementById('v-pos').textContent = (vIdx + 1) + ' / ' + conDemo.length;
    document.getElementById('v-disp').hidden = !!p.fijo;
    vPintarPaginas(p); vPintarDisp(); vAjustar();
    document.getElementById('v-marco').classList.remove('listo');
    document.getElementById('v-iframe').src = url;
    try { history.replaceState(null, '', location.pathname + location.search + '#demo=' + p.id); } catch (x) {}
  }
  function abrirVisor(id) {
    var i = conDemo.indexOf(porId[id]);
    if (i < 0) return;
    vIdx = i; vPag = 0; vDisp = conDemo[i].dispositivo || 'escritorio';
    vFoco = document.activeElement;
    if (!visor.open) visor.showModal();
    vCargar();
    document.getElementById('v-titulo').focus();   // el foco entra en el visor: el lector de pantalla anuncia la demo y Tab llega a los controles
  }
  function vMover(d) { vIdx = (vIdx + d + conDemo.length) % conDemo.length; vPag = 0; vDisp = conDemo[vIdx].dispositivo || 'escritorio'; vCargar(); }
  function cerrarVisor() { if (visor.open) visor.close(); }

  document.getElementById('v-cerrar').addEventListener('click', cerrarVisor);
  document.getElementById('v-ant').addEventListener('click', function () { vMover(-1); });
  document.getElementById('v-sig').addEventListener('click', function () { vMover(1); });
  document.getElementById('v-disp').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { vDisp = b.getAttribute('data-d'); vPintarDisp(); vAjustar(); } });
  document.getElementById('v-paginas').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    vPag = +b.getAttribute('data-pag'); vCargar();
    document.getElementById('v-paginas').querySelector('[data-pag="' + vPag + '"]').focus();
  });
  visor.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') vMover(1); else if (e.key === 'ArrowLeft') vMover(-1);
  });
  visor.addEventListener('close', function () {
    document.getElementById('v-iframe').src = 'about:blank';   // detiene la demo (temporizadores, etc.)
    if (/^#demo=/.test(location.hash)) {
      history.replaceState(null, '', location.pathname + location.search + (dlg.open && actual ? '#proyecto=' + actual.id : '#proyectos'));
    }
    if (vFoco && vFoco.focus && document.contains(vFoco)) vFoco.focus();
  });
  if (window.ResizeObserver) new ResizeObserver(vAjustar).observe(document.getElementById('v-esc')); else window.addEventListener('resize', vAjustar);
  alCargar(document.getElementById('v-iframe'), document.getElementById('v-marco'));

  // Los botones «Probar la demo» (en la portada, en los bloques y en la ficha)
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-abrir]');
    if (b) abrirVisor(b.getAttribute('data-abrir'));
  });
  document.querySelectorAll('[data-probar]').forEach(function (b) {
    if (!conDemo.length) { b.hidden = true; return; }
    b.addEventListener('click', function () {
      abrirVisor(porId[PORTADA.escritorio] && porId[PORTADA.escritorio].demo ? PORTADA.escritorio : conDemo[0].id);
    });
  });

  // ---------- Dirección: #proyecto=id abre la ficha, #demo=id abre la demo en vivo ----------
  function desdeHash() {
    var d = location.hash.match(/^#demo=([\w-]+)/), m = location.hash.match(/^#proyecto=([\w-]+)/);
    if (d) { cerrarDetalle(); abrirVisor(d[1]); }
    else if (m) { cerrarVisor(); abrirDetalle(m[1]); }
    else { cerrarDetalle(); cerrarVisor(); }
  }
  window.addEventListener('hashchange', desdeHash);
  desdeHash();
})();
