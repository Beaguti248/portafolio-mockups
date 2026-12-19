// Mockup visual: la app original con datos de ejemplo cargados al abrir (sin servidor ni instalacion).
/* ─── Datos de ejemplo (solo mockup): se crean la primera vez en el mes actual ─── */
(function sembrarDemo() {
  try {
    var hay = Object.keys(localStorage).some(function (k) { return /^mockup-ingresos_\d+_\d+$/.test(k); });
    if (hay) return;
    var hoy = new Date(), euros = [55, 70, 62.5, 48, 80, 66, 72, 58, 90, 64, 75, 68, 52, 84], i = 0, datos = {};
    var hasta = Math.max(20, hoy.getDate());
    for (var d = 1; d <= hasta; d++) {
      var dow = new Date(hoy.getFullYear(), hoy.getMonth(), d).getDay();
      if (dow === 0 || d % 7 === 6) datos[d] = { trabajado: false };
      else datos[d] = { trabajado: true, euro: euros[i++ % euros.length] };
    }
    if (datos[12] && datos[12].trabajado) datos[12].nota = 'Turno de fin de semana';
    localStorage.setItem('mockup-ingresos_' + hoy.getFullYear() + '_' + hoy.getMonth(), JSON.stringify(datos));
    localStorage.setItem('mockup-precio_hora_default', '12');
  } catch (e) {}
})();
// ── Estado global ────────────────────────────────────────
let hoy        = new Date();
let anioActual = hoy.getFullYear();
let mesActual  = hoy.getMonth(); // 0-11
let diaEditando = null;
let ayudaActiva = false;
let modoEntrada = 'directo'; // 'directo' | 'horas'
let animarMes = false;  // true tras cambiar de mes: las celdas entran en cascada (una vez)
let animarDia = null;   // día recién guardado: su insignia hace 'pop' y dibuja el trazo
let deshacerPendiente = null; // { clave, datos } tras borrar un mes

const LIMITE_AVISO_EURO = 10000;
const clavesCorruptasAvisadas = new Set();

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DIAS_SEM = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];

function claveStorage(anio, mes) {
  return `mockup-ingresos_${anio}_${mes}`;
}

function cargarDatos() {
  const clave = claveStorage(anioActual, mesActual);
  const raw = localStorage.getItem(clave);
  if (raw === null) return {};
  try {
    return JSON.parse(raw) || {};
  } catch {
    if (!clavesCorruptasAvisadas.has(clave)) {
      clavesCorruptasAvisadas.add(clave);
      mostrarAyudaBar('No se han podido leer los datos de este mes; puede que estén dañados. Evita borrar este mes hasta revisarlo.');
    }
    return {};
  }
}

function guardarDatos(datos) {
  try {
    localStorage.setItem(claveStorage(anioActual, mesActual), JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}

function parsearNumero(str) {
  return parseFloat(String(str).trim().replace(',', '.'));
}

// ── Renderizado principal ────────────────────────────────
function renderizar() {
  const datos = cargarDatos();
  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';
  grid.classList.toggle('anim-mes', animarMes);

  DIAS_SEM.forEach(d => {
    const cell = document.createElement('div');
    cell.className = 'cal-header-cell';
    cell.textContent = d;
    grid.appendChild(cell);
  });

  let offset = new Date(anioActual, mesActual, 1).getDay();
  offset = offset === 0 ? 6 : offset - 1;
  for (let i = 0; i < offset; i++) {
    const vacia = document.createElement('div');
    vacia.className = 'dia vacio';
    grid.appendChild(vacia);
  }

  const totalDias = new Date(anioActual, mesActual + 1, 0).getDate();
  for (let d = 1; d <= totalDias; d++) {
    const info = datos[d];
    const esHoy = anioActual === hoy.getFullYear() && mesActual === hoy.getMonth() && d === hoy.getDate();

    const cell = document.createElement('div');
    cell.className = 'dia';
    if (esHoy) cell.classList.add('hoy');
    if (animarMes) cell.style.setProperty('--i', d - 1);
    if (animarDia === d) cell.classList.add('recien');
    if (info && info.trabajado) cell.classList.add('trabajado');
    else if (info && info.trabajado === false) cell.classList.add('no-trabajado');

    const numEl = document.createElement('div');
    numEl.className = 'dia-num';
    numEl.textContent = d;
    cell.appendChild(numEl);

    if (info && info.trabajado && typeof info.euro === 'number') {
      const euroEl = document.createElement('div');
      euroEl.className = 'dia-euro';
      euroEl.textContent = formatEuro(info.euro);
      cell.appendChild(euroEl);
    }

    if (info && info.trabajado === false) {
      const libreEl = document.createElement('div');
      libreEl.className = 'dia-libre';
      libreEl.textContent = 'Libre';
      cell.appendChild(libreEl);
    }

    if (info && info.modo === 'horas' && typeof info.horas === 'number') {
      const horasEl = document.createElement('div');
      horasEl.className = 'dia-horas';
      horasEl.textContent = `${info.horas}h×${info.precioPorHora}€`;
      cell.appendChild(horasEl);
    }

    if (info) {
      const badge = document.createElement('div');
      badge.className = 'dia-badge ' + (info.trabajado ? 'badge-trabajado' : 'badge-no');
      badge.setAttribute('role', 'img');
      badge.setAttribute('aria-label', info.trabajado ? 'Trabajado' : 'No trabajado');
      badge.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#' + (info.trabajado ? 'i-moneda' : 'i-no') + '"/></svg>';
      cell.appendChild(badge);
    }

    if (info && info.nota) {
      const notaEl = document.createElement('div');
      notaEl.className = 'dia-nota';
      notaEl.setAttribute('role', 'img');
      notaEl.setAttribute('aria-label', 'Este día tiene una nota');
      notaEl.title = info.nota;
      cell.appendChild(notaEl);
    }

    cell.addEventListener('click', () => abrirDia(d));
    grid.appendChild(cell);
  }

  actualizarTotal(datos);
  document.getElementById('mes-label').textContent = `${MESES[mesActual]} ${anioActual}`;
  animarMes = false;
  animarDia = null;
}

// ── Total y conteo (única fuente de verdad) ──────────────
function calcularTotal(datos) {
  return Object.values(datos).reduce((acc, v) => acc + (v && v.trabajado ? (v.euro || 0) : 0), 0);
}

function contarDiasTrabajados(datos) {
  return Object.values(datos).filter(v => v && v.trabajado).length;
}

function actualizarTotal(datos) {
  const total = calcularTotal(datos);
  const dias = contarDiasTrabajados(datos);
  document.getElementById('total-amount').textContent = formatEuro(total);
  document.getElementById('dias-info').textContent =
    dias === 0 ? 'Ningún día registrado todavía' :
    dias === 1 ? '1 día trabajado este mes' :
    `${dias} días trabajados este mes`;
}

function formatEuro(n) {
  return n % 1 === 0 ? `${n} €` : `${n.toFixed(2)} €`;
}

function cambiarMes(delta) {
  mesActual += delta;
  if (mesActual < 0)  { mesActual = 11; anioActual--; }
  if (mesActual > 11) { mesActual = 0;  anioActual++; }
  animarMes = true;
  renderizar();
}

function setModoEntrada(modo) {
  modoEntrada = modo;
  document.getElementById('btn-modo-directo').classList.toggle('activo', modo === 'directo');
  document.getElementById('btn-modo-horas').classList.toggle('activo', modo === 'horas');
  document.getElementById('seccion-directo').style.display = modo === 'directo' ? '' : 'none';
  document.getElementById('seccion-horas').style.display = modo === 'horas' ? '' : 'none';
}

function calcularPreview() {
  const horas = parsearNumero(document.getElementById('input-horas').value) || 0;
  const precio = parsearNumero(document.getElementById('input-precio-hora').value) || 0;
  document.getElementById('preview-calculo').textContent = `= ${(horas * precio).toFixed(2)} €`;
}

function abrirDia(dia) {
  diaEditando = dia;
  const info = cargarDatos()[dia];
  document.getElementById('modal-dia-titulo').textContent = `${dia} de ${MESES[mesActual]} ${anioActual}`;

  if (info && info.modo === 'horas') {
    setModoEntrada('horas');
    document.getElementById('input-horas').value = info.horas ?? '';
    document.getElementById('input-precio-hora').value = info.precioPorHora ?? '';
    calcularPreview();
  } else {
    setModoEntrada('directo');
    document.getElementById('input-euro').value = (info && info.trabajado && typeof info.euro === 'number') ? info.euro : '';
  }

  document.getElementById('input-nota').value = (info && info.nota) || '';

  const pistaPrecio = document.getElementById('pista-precio-recordado');
  pistaPrecio.classList.remove('visible');
  const inputPrecio = document.getElementById('input-precio-hora');
  if (!inputPrecio.value) {
    const precioGuardado = localStorage.getItem('mockup-precio_hora_default');
    if (precioGuardado) {
      inputPrecio.value = precioGuardado;
      pistaPrecio.classList.add('visible');
      if (modoEntrada === 'horas') calcularPreview();
    }
  }

  abrirModal('modal-dia');
  setTimeout(() => {
    const focusTarget = modoEntrada === 'horas' ? document.getElementById('input-horas') : document.getElementById('input-euro');
    focusTarget.focus();
  }, 300);

  if (ayudaActiva) {
    mostrarAyudaBar(`Estás editando el día ${dia}. Escribe el dinero ganado y pulsa "Guardar como trabajado".`);
  }
}

function guardarDia() {
  const datos = cargarDatos();
  let euro, registro;

  if (modoEntrada === 'horas') {
    const horasRaw = document.getElementById('input-horas').value.trim();
    const precioRaw = document.getElementById('input-precio-hora').value.trim();
    const horas = parsearNumero(horasRaw);
    const precio = parsearNumero(precioRaw);

    if (horasRaw === '' || isNaN(horas) || horas < 0) {
      notificar('Escribe las horas trabajadas (ej: 8)');
      document.getElementById('input-horas').focus();
      return;
    }
    if (precioRaw === '' || isNaN(precio) || precio < 0) {
      notificar('Escribe el precio por hora (ej: 12,50)');
      document.getElementById('input-precio-hora').focus();
      return;
    }

    euro = Math.round(horas * precio * 100) / 100;
    registro = { trabajado: true, euro, modo: 'horas', horas, precioPorHora: precio };
  } else {
    const raw = document.getElementById('input-euro').value.trim();
    euro = parsearNumero(raw);
    if (raw === '' || isNaN(euro) || euro < 0) {
      notificar('Escribe una cantidad válida (ej: 50)');
      document.getElementById('input-euro').focus();
      return;
    }
    registro = { trabajado: true, euro };
  }

  if (euro > LIMITE_AVISO_EURO && !confirm(`Has escrito ${formatEuro(euro)} para este día. ¿Es correcto?`)) {
    return;
  }

  const nota = document.getElementById('input-nota').value.trim();
  if (nota) registro.nota = nota;

  const yaExistia = !!(datos[diaEditando] && datos[diaEditando].trabajado);
  datos[diaEditando] = registro;

  if (!guardarDatos(datos)) {
    notificar('No se pudo guardar. Cierra y abre la app, o libera espacio, e inténtalo de nuevo.');
    return;
  }

  if (modoEntrada === 'horas') {
    localStorage.setItem('mockup-precio_hora_default', registro.precioPorHora);
  }

  animarDia = diaEditando;
  cerrarModal('modal-dia');
  renderizar();

  const total = calcularTotal(datos);
  const verbo = yaExistia ? 'actualizado a' : 'guardado';
  notificar(`Día ${diaEditando}: ${verbo} ${formatEuro(euro)}. Total: ${formatEuro(total)}`);

  if (ayudaActiva) {
    mostrarAyudaBar(`Has registrado ${formatEuro(euro)} el día ${diaEditando}. El total se actualizó.`);
  }
}

function marcarNoTrabajado() {
  const datos = cargarDatos();
  const previo = datos[diaEditando];

  if (previo && previo.trabajado && previo.euro > 0) {
    if (!confirm(`El día ${diaEditando} tiene ${formatEuro(previo.euro)} registrados. Se borrarán. ¿Seguro?`)) return;
  }

  const nota = document.getElementById('input-nota').value.trim();
  datos[diaEditando] = nota ? { trabajado: false, euro: 0, nota } : { trabajado: false, euro: 0 };
  if (!guardarDatos(datos)) {
    notificar('No se pudo guardar. Inténtalo de nuevo.');
    return;
  }
  animarDia = diaEditando;
  cerrarModal('modal-dia');
  renderizar();
  notificar(`Día ${diaEditando} marcado como libre`);

  if (ayudaActiva) {
    mostrarAyudaBar(`El día ${diaEditando} se ha marcado como libre. No se suma dinero ese día.`);
  }
}

function abrirCalculo() {
  const datos = cargarDatos();
  const lista = document.getElementById('calculo-lista');
  const totalEl = document.getElementById('calculo-total-val');
  lista.innerHTML = '';

  const diasTrabajados = Object.entries(datos)
    .filter(([, v]) => v && v.trabajado)
    .map(([dia, v]) => ({ dia: parseInt(dia), euro: v.euro || 0, modo: v.modo, horas: v.horas, precioPorHora: v.precioPorHora, nota: v.nota }))
    .sort((a, b) => a.dia - b.dia);

  if (diasTrabajados.length) {
    let acumulado = 0;
    diasTrabajados.forEach(({ dia, euro, modo, horas, precioPorHora, nota }) => {
      acumulado += euro;
      const li = document.createElement('li');
      li.style.display = 'block';
      const lbl = modo === 'horas' ? `Día ${dia} · ${horas}h × ${precioPorHora}€` : `Día ${dia}`;
      li.innerHTML = `<div style="display:flex;justify-content:space-between"><span class="dia-calc">${lbl}</span><span class="euro-calc">+${formatEuro(euro)}</span></div>${nota ? `<span class="calc-nota">Nota: ${nota}</span>` : ''}`;
      lista.appendChild(li);
    });
    totalEl.textContent = formatEuro(acumulado);
  } else {
    const li = document.createElement('li');
    li.style.cssText = 'color:#aaa;font-style:italic;padding:10px 12px';
    li.textContent = 'Todavía no hay días registrados.';
    lista.appendChild(li);
    totalEl.textContent = '0 €';
  }

  abrirModal('modal-calculo');
}

function abrirTotalAnio() {
  document.getElementById('anio-titulo').textContent = anioActual;
  const lista = document.getElementById('anio-lista');
  lista.innerHTML = '';

  let totalAnio = 0;
  for (let m = 0; m < 12; m++) {
    let datosMes = {};
    try { datosMes = JSON.parse(localStorage.getItem(claveStorage(anioActual, m))) || {}; } catch { datosMes = {}; }
    const totalMes = calcularTotal(datosMes);
    totalAnio += totalMes;
    const li = document.createElement('li');
    li.style.background = m % 2 === 0 ? '#f0faf4' : '#fff';
    li.innerHTML = `<span class="dia-calc">${MESES[m]}</span><span class="euro-calc" style="color:${totalMes > 0 ? '#146b34' : '#52605a'}">${formatEuro(totalMes)}</span>`;
    lista.appendChild(li);
  }
  document.getElementById('anio-total-val').textContent = formatEuro(totalAnio);
  abrirModal('modal-anio');
}

// ── Copia de seguridad ────────────────────────────────────
function todasLasClavesIngresos() {
  return Object.keys(localStorage).filter(k => /^mockup-ingresos_\d+_\d+$/.test(k));
}

function exportarDatos() {
  const backup = { app: 'Mi Calendario de Ingresos', version: 1, exportadoEl: new Date().toISOString(), datos: {} };
  todasLasClavesIngresos().forEach(clave => {
    try { backup.datos[clave] = JSON.parse(localStorage.getItem(clave)); } catch {}
  });
  const precioDefault = localStorage.getItem('mockup-precio_hora_default');
  if (precioDefault) backup.precioPorHoraDefault = precioDefault;

  const totalMeses = Object.keys(backup.datos).length;
  if (totalMeses === 0) {
    notificar('Todavía no hay ningún dato guardado que exportar');
    return;
  }

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `copia-ingresos-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  cerrarModal('modal-backup');
  notificar(`Copia de seguridad descargada (${totalMeses} mes(es))`);
}

function importarDatos(evento) {
  const file = evento.target.files[0];
  evento.target.value = '';
  if (!file) return;

  const lector = new FileReader();
  lector.onload = () => {
    let backup;
    try { backup = JSON.parse(lector.result); } catch {
      notificar('Ese archivo no es una copia de seguridad válida');
      return;
    }
    if (!backup || typeof backup.datos !== 'object' || backup.datos === null) {
      notificar('Ese archivo no es una copia de seguridad válida');
      return;
    }
    const meses = Object.keys(backup.datos).filter(k => /^mockup-ingresos_\d+_\d+$/.test(k));
    if (!meses.length) {
      notificar('El archivo no contiene ningún mes reconocible');
      return;
    }
    if (!confirm(`Se van a restaurar ${meses.length} mes(es). Si ya tienes datos en esos meses, se sobrescribirán. ¿Continuar?`)) return;

    let importados = 0;
    meses.forEach(clave => {
      try { localStorage.setItem(clave, JSON.stringify(backup.datos[clave])); importados++; } catch {}
    });
    if (backup.precioPorHoraDefault) {
      try { localStorage.setItem('mockup-precio_hora_default', backup.precioPorHoraDefault); } catch {}
    }

    cerrarModal('modal-backup');
    renderizar();
    notificar(`Copia importada: ${importados} de ${meses.length} mes(es) restaurado(s)`);
  };
  lector.readAsText(file);
}

function confirmarBorrar() {
  abrirModal('modal-borrar');
}

function borrarMes() {
  const clave = claveStorage(anioActual, mesActual);
  const datosBorrados = cargarDatos();
  try {
    localStorage.removeItem(clave);
  } catch {
    cerrarModal('modal-borrar');
    notificar('No se pudo borrar. Inténtalo de nuevo.');
    return;
  }
  cerrarModal('modal-borrar');
  renderizar();
  deshacerPendiente = { clave, datos: datosBorrados };
  notificarConDeshacer(`Datos de ${MESES[mesActual]} eliminados. Toca para deshacer.`);
}

function deshacerBorrado() {
  if (!deshacerPendiente) return;
  const { clave, datos } = deshacerPendiente;
  deshacerPendiente = null;
  try {
    localStorage.setItem(clave, JSON.stringify(datos));
  } catch {
    notificar('No se pudo deshacer el borrado.');
    return;
  }
  renderizar();
  notificar('Borrado deshecho');
}

function toggleAyuda() {
  ayudaActiva = !ayudaActiva;
  const btn = document.getElementById('btn-ayuda');
  const bar = document.getElementById('ayuda-bar');
  document.getElementById('btn-ayuda-label').textContent = ayudaActiva ? 'Ocultar ayuda' : 'Ayuda';
  btn.setAttribute('aria-pressed', String(ayudaActiva));
  bar.classList.toggle('visible', ayudaActiva);
}

function mostrarAyudaBar(texto) {
  const bar = document.getElementById('ayuda-bar');
  bar.innerHTML = `<b>Ayuda:</b> ${texto}`;
  bar.classList.add('visible');
}

function abrirModal(id) { document.getElementById(id).classList.add('visible'); }
function cerrarModal(id) { document.getElementById(id).classList.remove('visible'); }

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.classList.remove('visible'); });
});

document.getElementById('input-euro').addEventListener('keydown', e => { if (e.key === 'Enter') guardarDia(); });
document.getElementById('input-horas').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('input-precio-hora').focus(); }
});
document.getElementById('input-precio-hora').addEventListener('keydown', e => { if (e.key === 'Enter') guardarDia(); });
document.getElementById('input-horas').addEventListener('input', calcularPreview);
document.getElementById('input-precio-hora').addEventListener('input', () => {
  document.getElementById('pista-precio-recordado').classList.remove('visible');
  calcularPreview();
});

let notifTimer = null;
function notificar(msg) {
  deshacerPendiente = null;
  const el = document.getElementById('notif');
  el.onclick = null;
  el.style.cursor = '';
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function notificarConDeshacer(msg) {
  const el = document.getElementById('notif');
  el.textContent = msg;
  el.style.cursor = 'pointer';
  el.onclick = () => { el.classList.remove('show'); el.onclick = null; el.style.cursor = ''; deshacerBorrado(); };
  el.classList.add('show');
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => { el.classList.remove('show'); el.onclick = null; el.style.cursor = ''; }, 8000);
}

window.addEventListener('load', () => {
  renderizar();
  setTimeout(() => {
    const splash = document.getElementById('splash');
    splash.classList.add('hidden');
    setTimeout(() => splash.remove(), 500);
  }, 600);
});
