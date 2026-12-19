// Mockup visual: la app original con datos de ejemplo cargados al abrir (sin servidor ni instalacion).

const MONTHS_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAYS_ES   = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

let scheduleData = [];

const SVG_MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const SVG_SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
const SVG_CLIPBOARD = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>';

/* ─── View settings ────────────────────────────────────── */

const DEFAULT_PRESETS = [
  { name: 'M 8-15', mIn: 480, mOut: 900, aIn: 0, aOut: 0 },
  { name: 'T 15-22', mIn: 0, mOut: 0, aIn: 900, aOut: 1320 },
  { name: 'Partido 8-13/15-18', mIn: 480, mOut: 780, aIn: 900, aOut: 1080 },
  { name: 'Intensiva 7-15', mIn: 420, mOut: 900, aIn: 0, aOut: 0 }
];

const DEFAULT_VIEW = { showChart: true, showSummary: true, showAfternoon: true, showNotes: true, showStatus: true };

function loadViewSettings() {
  try {
    const raw = localStorage.getItem('mockup-horario_view');
    return raw ? { ...DEFAULT_VIEW, ...JSON.parse(raw) } : { ...DEFAULT_VIEW };
  } catch(e) { return { ...DEFAULT_VIEW }; }
}

function storeItem(key, value) {
  try { localStorage.setItem(key, value); return true; }
  catch(e) { showToast('No se pudo guardar'); return false; }
}

function saveViewSettings(vs) {
  storeItem('mockup-horario_view', JSON.stringify(vs));
}

// Fuerza tipos válidos: los presets se interpolan en atributos onclick, así que nunca deben ser texto libre
function toDayMins(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 && n < 1440 ? n : 0;
}

function sanitizePresets(list) {
  return list.filter(p => p && typeof p === 'object').map(p => ({
    name: String(p.name == null ? '' : p.name).slice(0, 40),
    mIn: toDayMins(p.mIn), mOut: toDayMins(p.mOut), aIn: toDayMins(p.aIn), aOut: toDayMins(p.aOut)
  }));
}

function loadPresets() {
  try {
    const raw = localStorage.getItem('mockup-horario_presets');
    if (raw) { const p = JSON.parse(raw); if (Array.isArray(p) && p.length) return sanitizePresets(p); }
  } catch(e) {}
  return DEFAULT_PRESETS.map(p => ({...p}));
}

function savePresets(presets) {
  storeItem('mockup-horario_presets', JSON.stringify(presets));
}

// Minutos que computa cada día de festivo o vacaciones
const DEFAULT_WORK = { creditMins: 480 };

function loadWorkSettings() {
  try {
    const raw = localStorage.getItem('mockup-horario_work');
    const w = raw ? JSON.parse(raw) : null;
    const mins = Math.round(Number(w && w.creditMins));
    if (w && Number.isFinite(mins) && mins >= 0 && mins <= 720) return { creditMins: mins };
  } catch(e) {}
  return { ...DEFAULT_WORK };
}

let viewSettings = loadViewSettings();
let userPresets = loadPresets();
let workSettings = loadWorkSettings();
const collapsedWeeks = new Set();

function updateCreditHours(val) {
  const hours = parseFloat(val);
  if (!Number.isFinite(hours) || hours < 0 || hours > 12) {
    showToast('Introduce entre 0 y 12 horas');
    document.getElementById('creditHours').value = workSettings.creditMins / 60;
    return;
  }
  workSettings.creditMins = Math.round(hours * 60);
  storeItem('mockup-horario_work', JSON.stringify(workSettings));
  if (scheduleData.length) renderSchedule();
}

function toggleSetting(key, val) {
  viewSettings[key] = val;
  saveViewSettings(viewSettings);
  if (scheduleData.length) renderSchedule();
}

function isSettingsOpen() {
  return document.getElementById('settingsOverlay').classList.contains('open');
}

// Refleja el estado en memoria en los controles del panel
function syncSettingsPanel() {
  document.getElementById('togChart').checked = viewSettings.showChart;
  document.getElementById('togSummary').checked = viewSettings.showSummary;
  document.getElementById('togAfternoon').checked = viewSettings.showAfternoon;
  document.getElementById('togNotes').checked = viewSettings.showNotes;
  document.getElementById('togStatus').checked = viewSettings.showStatus;
  document.getElementById('creditHours').value = workSettings.creditMins / 60;
  renderAccentPicker();
  renderPresetEditor();
}

function openSettings() {
  if (isSettingsOpen()) return;
  syncSettingsPanel();
  document.getElementById('settingsOverlay').classList.add('open');
  document.querySelector('.settings-close').focus();
  // Entrada de historial para que el botón "atrás" de Android cierre el panel en vez de salir de la app
  try { history.pushState({ settings: true }, ''); } catch(e) {}
}

function closeSettings() {
  if (history.state && history.state.settings) { history.back(); return; }
  hideSettings();
}

function hideSettings() {
  if (!isSettingsOpen()) return;
  document.getElementById('settingsOverlay').classList.remove('open');
  renderPresetChips();
  if (scheduleData.length) renderSchedule();
  document.getElementById('settingsBtn').focus();
}

function renderPresetEditor() {
  let html = '';
  userPresets.forEach((p, i) => {
    html += `<div class="preset-item">
      <div class="preset-name-row">
        <input type="text" value="${escapeHTMLAttr(p.name)}" placeholder="Nombre del turno" aria-label="Nombre del turno" onchange="updatePresetName(${i},this.value)">
        <button class="preset-del" onclick="deletePreset(${i})" aria-label="Eliminar preset" title="Eliminar">&times;</button>
      </div>
      <div class="preset-times-row">
        <div><label for="pt-${i}-mIn">Ent. M</label><input type="time" id="pt-${i}-mIn" value="${minsToTime(p.mIn)}" onchange="updatePresetField(${i},'mIn',this.value)"></div>
        <div><label for="pt-${i}-mOut">Sal. M</label><input type="time" id="pt-${i}-mOut" value="${minsToTime(p.mOut)}" onchange="updatePresetField(${i},'mOut',this.value)"></div>
        <div><label for="pt-${i}-aIn">Ent. T</label><input type="time" id="pt-${i}-aIn" value="${minsToTime(p.aIn)}" onchange="updatePresetField(${i},'aIn',this.value)"></div>
        <div><label for="pt-${i}-aOut">Sal. T</label><input type="time" id="pt-${i}-aOut" value="${minsToTime(p.aOut)}" onchange="updatePresetField(${i},'aOut',this.value)"></div>
      </div>
    </div>`;
  });
  html += `<button class="preset-add-btn" onclick="addPreset()">+ Añadir turno</button>`;
  document.getElementById('presetEditor').innerHTML = html;
}

function updatePresetName(i, val) { userPresets[i].name = val; savePresets(userPresets); }
function updatePresetField(i, field, val) { userPresets[i][field] = timeToMins(val); savePresets(userPresets); }
function deletePreset(i) { userPresets.splice(i, 1); savePresets(userPresets); renderPresetEditor(); }
function addPreset() { userPresets.push({ name: 'Nuevo', mIn: 480, mOut: 900, aIn: 0, aOut: 0 }); savePresets(userPresets); renderPresetEditor(); }

function escapeHTMLAttr(s) { return (s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;'); }

function renderPresetChips() {
  const container = document.getElementById('presetChipsContainer');
  if (!container) return;
  container.innerHTML = userPresets.map(p =>
    `<button class="preset-chip" onclick="applyPreset(${p.mIn},${p.mOut},${p.aIn},${p.aOut})">${escapeHTML(p.name)}</button>`
  ).join('');
}

/* ─── Dark mode ────────────────────────────────────────── */

function applyThemeChrome() {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') === 'dark';
  document.getElementById('darkToggle').innerHTML = isDark ? SVG_SUN : SVG_MOON;
  document.querySelector('meta[name="theme-color"]').content = isDark ? '#1a1a2e' : getComputedStyle(root).getPropertyValue('--accent-deep').trim();
}

function toggleDark() {
  const html = document.documentElement;
  const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  storeItem('mockup-horario_theme', next);
  applyThemeChrome();
}

/* ─── Color de acento ──────────────────────────────────── */

// Paletas cerradas: los colores de cada una (claro y oscuro) están en el CSS como [data-accent="id"]
const ACCENTS = [
  { id: 'naranja', name: 'Naranja' },
  { id: 'azul', name: 'Azul' },
  { id: 'verde', name: 'Verde' },
  { id: 'violeta', name: 'Violeta' }
];

function loadAccent() {
  try {
    const id = localStorage.getItem('mockup-horario_accent');
    if (ACCENTS.some(a => a.id === id)) return id;
  } catch(e) {}
  return ACCENTS[0].id;
}

let accentId = loadAccent();

function applyAccent() {
  document.documentElement.setAttribute('data-accent', accentId);
  document.getElementById('accentName').textContent = ACCENTS.find(a => a.id === accentId).name;
  applyThemeChrome();
}

function setAccent(id) {
  if (!ACCENTS.some(a => a.id === id)) return;
  accentId = id;
  storeItem('mockup-horario_accent', id);
  applyAccent();
}

function renderAccentPicker() {
  document.getElementById('accentPicker').innerHTML = ACCENTS.map(a =>
    `<label class="accent-option" title="${a.name}"><input type="radio" name="accent" value="${a.id}" aria-label="${a.name}"${a.id === accentId ? ' checked' : ''} onchange="setAccent('${a.id}')"><span class="accent-swatch" data-accent="${a.id}"></span></label>`
  ).join('');
}

/* ─── Toast ────────────────────────────────────────────── */

let toastTimer = null;

function showToast(msg, ms = 2200) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ─── Platform detection ───────────────────────────────── */

function checkNative() {
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
    document.body.classList.add('native-app');
  }
}

/* ─── Time helpers ──────────────────────────────────────── */

function minsToTime(mins) {
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0');
}
function timeToMins(str) {
  if (!str) return 0;
  const [h, m] = str.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
function fmtDuration(totalMins) {
  if (!totalMins) return '0h';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

/* ─── Data helpers ──────────────────────────────────────── */

function buildDays(year, month) {
  const days = [];
  const d = new Date(year, month, 1);
  while (d.getMonth() === month) {
    const dow = d.getDay();
    days.push({
      date: new Date(d), dayName: DAYS_ES[dow], dow,
      morningIn: 0, morningOut: 0, afternoonIn: 0, afternoonOut: 0,
      status: 'NORMAL', note: ''
    });
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function isLockedStatus(status) { return status === 'FESTIVO' || status === 'VACACIONES'; }

// Minutos realmente trabajados según las franjas (sin los festivos/vacaciones, que se computan aparte)
function workedMins(d) {
  let mins = 0;
  if (d.morningIn > 0 && d.morningOut > d.morningIn) mins += d.morningOut - d.morningIn;
  if (d.afternoonIn > 0 && d.afternoonOut > d.afternoonIn) mins += d.afternoonOut - d.afternoonIn;
  return mins;
}

function calcHours(d) {
  return isLockedStatus(d.status) ? workSettings.creditMins : workedMins(d);
}

// Franjas que no se están contando (campo -> motivo), para marcarlas en rojo
function invalidFields(d) {
  const bad = {};
  if (isLockedStatus(d.status)) return bad;
  [['morningIn', 'morningOut'], ['afternoonIn', 'afternoonOut']].forEach(([inF, outF]) => {
    const i = d[inF] || 0, o = d[outF] || 0;
    if (i > 0 && o > 0 && o <= i) { bad[inF] = bad[outF] = 'La salida debe ser posterior a la entrada'; }
    else if (i > 0 && !o) bad[outF] = 'Falta la hora de salida';
    else if (!i && o > 0) bad[inF] = 'Falta la hora de entrada';
  });
  if (d.afternoonIn > 0 && d.morningOut > 0 && d.afternoonIn < d.morningOut && !bad.afternoonIn && !bad.morningOut) {
    bad.afternoonIn = 'La tarde empieza antes de que acabe la mañana';
  }
  return bad;
}

function daysText(n) { return n + (n === 1 ? ' día' : ' días'); }
function workedDaysLabel(n) { return n + (n === 1 ? ' día trabajado' : ' días trabajados'); }

function monthStats(data) {
  const s = { totalH: 0, hExtraM: 0, hExtraT: 0, nFestivo: 0, nWorked: 0, nVac: countVacacionesNaturales(data) };
  data.forEach(d => {
    s.totalH += calcHours(d);
    if (d.status === 'EXTRA_M' && d.morningIn > 0 && d.morningOut > d.morningIn) s.hExtraM += d.morningOut - d.morningIn;
    if (d.status === 'EXTRA_T' && d.afternoonIn > 0 && d.afternoonOut > d.afternoonIn) s.hExtraT += d.afternoonOut - d.afternoonIn;
    if (d.status === 'FESTIVO') s.nFestivo++;
    if (!isLockedStatus(d.status) && workedMins(d) > 0) s.nWorked++;
  });
  return s;
}

function countVacacionesNaturales(data) {
  let total = 0, blockStart = null, blockEnd = null;
  data.forEach(d => {
    if (d.status === 'VACACIONES') {
      if (!blockStart) blockStart = new Date(d.date);
      blockEnd = new Date(d.date);
    } else if (blockStart) {
      total += Math.round((blockEnd - blockStart) / 86400000) + 1;
      blockStart = null; blockEnd = null;
    }
  });
  if (blockStart) total += Math.round((blockEnd - blockStart) / 86400000) + 1;
  return total;
}

function groupByWeeks(days) {
  const weeks = [];
  let week = [];
  days.forEach(d => {
    if (d.dow === 1 && week.length > 0) { weeks.push(week); week = []; }
    week.push(d);
  });
  if (week.length > 0) weeks.push(week);
  return weeks;
}

/* ─── Persistence ──────────────────────────────────────── */

// Mes y año seleccionados; si el año está vacío o no es válido vuelve al año actual
function readSelection() {
  const yearInp = document.getElementById('yearInput');
  let year = parseInt(yearInp.value);
  if (!Number.isFinite(year)) { year = new Date().getFullYear(); yearInp.value = year; }
  return { year, month: parseInt(document.getElementById('monthSelect').value) };
}

function saveSchedule() {
  const { year, month } = readSelection();
  if (!scheduleData.length) return;
  storeItem('mockup-horario_' + year + '_' + month, JSON.stringify(scheduleData));
}

function loadSchedule(year, month) {
  const raw = localStorage.getItem('mockup-horario_' + year + '_' + month);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const tf = ['morningIn','morningOut','afternoonIn','afternoonOut'];
    // Migrar horas enteras a minutos
    data.forEach(d => {
      const mx = Math.max(...tf.map(f => d[f] || 0));
      if (mx > 0 && mx <= 23) tf.forEach(f => { if (d[f]) d[f] = d[f] * 60; });
    });
    const saved = data.map(d => Object.assign({}, d, { date: new Date(d.date), note: d.note ? String(d.note) : '' }));
    if (saved.some(d => isNaN(d.date))) return null;
    // Migrar datos sin domingos: insertar dias que falten
    const allDays = buildDays(year, month);
    if (saved.length < allDays.length) {
      const savedDates = new Set(saved.map(d => d.date.getDate()));
      allDays.forEach(day => {
        if (!savedDates.has(day.date.getDate())) {
          saved.push(day);
        }
      });
      saved.sort((a, b) => a.date - b.date);
    }
    return saved;
  } catch(e) { return null; }
}

function saveSettings() {
  const { year, month } = readSelection();
  storeItem('mockup-horario_settings', JSON.stringify({ year, month }));
}

function onSelectorChange() {
  saveSettings();
  collapsedWeeks.clear();
  const { year, month } = readSelection();
  const saved = loadSchedule(year, month);
  if (saved) {
    scheduleData = saved;
    renderSchedule();
  } else {
    scheduleData = [];
    document.getElementById('scheduleContainer').innerHTML =
      `<div class="empty-state"><div class="icon">${SVG_CLIPBOARD}</div><p>Selecciona mes y año, luego haz clic en <strong>Cargar Mes</strong></p></div>`;
    document.getElementById('headerMonthLabel').textContent = '';
    document.getElementById('secondaryControls').style.display = 'none';
  }
}

function initApp() {
  checkNative();
  applyAccent();
  // Tras recargar, descarta la entrada de historial del panel de ajustes si quedó guardada
  if (history.state && history.state.settings) history.replaceState(null, '');

  const raw = localStorage.getItem('mockup-horario_settings');
  if (raw) {
    try {
      const s = JSON.parse(raw);
      if (s.year) document.getElementById('yearInput').value = s.year;
      if (s.month !== undefined) document.getElementById('monthSelect').value = s.month;
    } catch(e) {}
  } else {
    const now = new Date();
    document.getElementById('monthSelect').value = now.getMonth();
    document.getElementById('yearInput').value = now.getFullYear();
  }

  renderPresetChips();
  const { year, month } = readSelection();
  const saved = loadSchedule(year, month);
  if (saved) { scheduleData = saved; renderSchedule(); }
}

/* ─── Render ────────────────────────────────────────────── */

function fmtDate(date) {
  return String(date.getDate()).padStart(2,'0') + '/' + String(date.getMonth()+1).padStart(2,'0');
}

function badgeHTML(status) {
  const m = { EXTRA_M:'badge-extra-m', EXTRA_T:'badge-extra-t', FESTIVO:'badge-festivo', VACACIONES:'badge-vacaciones' };
  const l = { EXTRA_M:'EXTRA M', EXTRA_T:'EXTRA T', FESTIVO:'FESTIVO', VACACIONES:'VACACIONES' };
  return m[status] ? `<span class="badge ${m[status]}">${l[status]}</span>` : '';
}

function rowClass(status) {
  const m = { EXTRA_M:'row-extra', EXTRA_T:'row-extra', FESTIVO:'row-festivo', VACACIONES:'row-vacaciones' };
  return m[status] || 'row-normal';
}

function hourInputHTML(idx, field, val, disabled, issue) {
  const dis = disabled ? 'disabled' : '';
  const timeStr = val > 0 ? minsToTime(val) : '';
  const labels = { morningIn:'Entrada mañana', morningOut:'Salida mañana', afternoonIn:'Entrada tarde', afternoonOut:'Salida tarde' };
  const label = labels[field] || field;
  const cls = issue ? 'hour-input invalid' : 'hour-input';
  const flag = issue ? ` aria-invalid="true" title="${issue}"` : '';
  return `<input type="time" class="${cls}" data-field="${field}" value="${timeStr}" ${dis} aria-label="${label}"${flag} onchange="updateField(${idx},'${field}',this.value)">`;
}

function escapeHTML(s) {
  return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function renderSchedule() {
  const container = document.getElementById('scheduleContainer');
  if (!scheduleData.length) {
    container.innerHTML = `<div class="empty-state"><div class="icon">${SVG_CLIPBOARD}</div><p>Selecciona mes y año, luego haz clic en <strong>Cargar Mes</strong></p></div>`;
    document.getElementById('secondaryControls').style.display = 'none';
    return;
  }

  document.getElementById('secondaryControls').style.display = 'flex';
  renderPresetChips();
  const { year, month } = readSelection();
  document.getElementById('headerMonthLabel').textContent = MONTHS_ES[month] + ' ' + year;

  const vs = viewSettings;
  const weeks = groupByWeeks(scheduleData);
  const st = monthStats(scheduleData);

  let html = `
  <div class="month-total-row" id="monthTotalRow">
    <div>${MONTHS_ES[month]} ${year}</div>
    <div>Total de horas del mes: <span id="totalMonthHours">${fmtDuration(st.totalH)}</span><span id="monthDelta">${deltaHTML(getMonthDelta())}</span> &nbsp;|&nbsp; <span id="monthWorked">${workedDaysLabel(st.nWorked)}</span></div>
  </div>`;

  if (vs.showSummary) {
    html += `
    <div class="summary-bar">
      <div class="summary-bar-title">Resumen</div>
      <div class="summary-item"><div class="value" id="sumTotalH">${fmtDuration(st.totalH)}</div><div class="label">Horas Totales</div></div>
      <div class="summary-item"><div class="value" id="sumWorked">${st.nWorked}</div><div class="label">Días Trabajados</div></div>
      <div class="summary-item extra-m"><div class="value" id="sumExtraM">${fmtDuration(st.hExtraM)}</div><div class="label">H. Extra Mañanas</div></div>
      <div class="summary-item extra-t"><div class="value" id="sumExtraT">${fmtDuration(st.hExtraT)}</div><div class="label">H. Extra Tardes</div></div>
      <div class="summary-item festivo"><div class="value" id="sumFestivo">${st.nFestivo}</div><div class="label">Festivos</div></div>
      <div class="summary-item vacaciones"><div class="value" id="sumVac">${st.nVac}</div><div class="label">Días Nat. Vac.</div></div>
      <div class="legend-wrap">
        <div class="legend-item"><div class="legend-dot" style="background:#fffbf0;border:1px solid #ffc107"></div>Extra M</div>
        <div class="legend-item"><div class="legend-dot" style="background:#fff5ec;border:1px solid #c05800"></div>Extra T</div>
        <div class="legend-item"><div class="legend-dot" style="background:#f5eef8;border:1px solid #d7bfe8"></div>Festivo</div>
        <div class="legend-item"><div class="legend-dot" style="background:#f0fff4;border:1px solid #a5d6a7"></div>Vacaciones</div>
      </div>
    </div>`;
  }

  if (vs.showChart) {
    const weekHours = weeks.map((w, i) => ({ label: `Sem ${i+1}`, mins: w.reduce((s, d) => s + calcHours(d), 0) }));
    const maxMins = Math.max(...weekHours.map(w => w.mins), 1);
    html += `<div class="chart-section"><div class="chart-title">Horas por semana</div>`;
    weekHours.forEach(w => {
      const pct = (w.mins / maxMins * 100).toFixed(1);
      html += `<div class="chart-bar-wrap">
        <span class="chart-label">${w.label}</span>
        <div class="chart-bar-bg"><div class="chart-bar" style="width:${pct}%"></div></div>
        <span class="chart-value">${fmtDuration(w.mins)}</span>
      </div>`;
    });
    html += '</div>';
  }

  // Weeks — section divider
  const today = new Date();
  const isCurrentMonth = (year === today.getFullYear() && month === today.getMonth());
  const todayDate = today.getDate();
  html += '<div class="section-gap"></div>';
  weeks.forEach((week, wi) => {
    const wh = week.reduce((s, d) => s + calcHours(d), 0);
    const weekId = 'week-' + wi;
    const collapsed = collapsedWeeks.has(wi);
    html += `
    <div class="week-block">
      <div class="week-header${collapsed ? ' collapsed' : ''}" id="wh-${wi}" role="button" tabindex="0" aria-expanded="${!collapsed}" aria-controls="wb-${wi}" onclick="toggleWeek(${wi})" onkeydown="onWeekKey(event,${wi})">
        <h2>Semana ${wi + 1} <span class="collapse-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg></span></h2>
        <span class="week-total-badge" id="${weekId}-total">Total: ${fmtDuration(wh)}</span>
      </div>
      <div class="week-body${collapsed ? ' collapsed' : ''}" id="wb-${wi}">
      <div class="table-scroll-wrap">
      <table>
        <thead><tr>
          <th>Día</th><th>Fecha</th><th>Ent. M</th><th>Sal. M</th>${vs.showAfternoon ? '<th>Ent. T</th><th>Sal. T</th>' : ''}<th>Total</th>${vs.showStatus ? '<th>Estado</th>' : ''}${vs.showNotes ? '<th>Notas</th>' : ''}
        </tr></thead>
        <tbody>`;

    week.forEach(d => {
      const gi = scheduleData.indexOf(d);
      const m = calcHours(d);
      const locked = isLockedStatus(d.status);
      const issues = invalidFields(d);
      const isToday = isCurrentMonth && d.date.getDate() === todayDate;
      html += `
      <tr class="${rowClass(d.status)}${isToday ? ' row-today' : ''}" id="tr-${gi}">
        <td class="day-name-cell">${escapeHTML(d.dayName)}</td>
        <td class="day-date-cell">${fmtDate(d.date)}</td>
        <td data-label="Ent.M">${hourInputHTML(gi, 'morningIn', d.morningIn, locked, issues.morningIn)}</td>
        <td data-label="Sal.M">${hourInputHTML(gi, 'morningOut', d.morningOut, locked, issues.morningOut)}</td>
        ${vs.showAfternoon ? `<td data-label="Ent.T">${hourInputHTML(gi, 'afternoonIn', d.afternoonIn, locked, issues.afternoonIn)}</td>
        <td data-label="Sal.T">${hourInputHTML(gi, 'afternoonOut', d.afternoonOut, locked, issues.afternoonOut)}</td>` : ''}
        <td class="total-cell ${m === 0 ? 'zero' : ''}" id="tc-${gi}" data-label="Total">${fmtDuration(m)}</td>
        ${vs.showStatus ? `<td class="status-cell" data-label="Estado">
          <select class="status-select" aria-label="Estado del día" onchange="updateStatus(${gi},this.value)">
            <option value="NORMAL" ${d.status==='NORMAL'?'selected':''}>Normal</option>
            <option value="EXTRA_M" ${d.status==='EXTRA_M'?'selected':''}>EXTRA Mañana</option>
            <option value="EXTRA_T" ${d.status==='EXTRA_T'?'selected':''}>EXTRA Tarde</option>
            <option value="FESTIVO" ${d.status==='FESTIVO'?'selected':''}>FESTIVO</option>
            <option value="VACACIONES" ${d.status==='VACACIONES'?'selected':''}>VACACIONES</option>
          </select>
          ${badgeHTML(d.status)}
        </td>` : ''}
        ${vs.showNotes ? `<td data-label="Notas"><input type="text" class="note-input" placeholder="..." value="${escapeHTML(d.note||'')}" onchange="updateNote(${gi},this.value)"></td>` : ''}
      </tr>`;
    });
    html += '</tbody></table></div></div></div>';
  });

  container.innerHTML = html;
}

/* ─── Update handlers ───────────────────────────────────── */

function updateField(idx, field, val) {
  scheduleData[idx][field] = timeToMins(val);
  refreshRow(idx);
  refreshWeekAndTotal();
  saveSchedule();
}

function updateNote(idx, val) {
  scheduleData[idx].note = val;
  saveSchedule();
}

function updateStatus(idx, status) {
  scheduleData[idx].status = status;
  const locked = isLockedStatus(status);

  if (locked) {
    scheduleData[idx].morningIn = 0; scheduleData[idx].morningOut = 0;
    scheduleData[idx].afternoonIn = 0; scheduleData[idx].afternoonOut = 0;
  }

  const row = document.getElementById('tr-' + idx);
  if (!row) return;

  row.className = rowClass(status);
  row.querySelectorAll('input[type="time"].hour-input').forEach(inp => {
    inp.disabled = locked;
    if (locked) inp.value = '';
  });

  row.querySelectorAll('.badge').forEach(b => b.remove());
  const bhtml = badgeHTML(status);
  if (bhtml) row.querySelector('.status-cell').insertAdjacentHTML('beforeend', bhtml);

  refreshRow(idx);
  refreshWeekAndTotal();
  saveSchedule();
}

function refreshRow(idx) {
  const d = scheduleData[idx];
  const m = calcHours(d);
  const tc = document.getElementById('tc-' + idx);
  if (tc) { tc.textContent = fmtDuration(m); tc.className = 'total-cell ' + (m === 0 ? 'zero' : ''); }

  const issues = invalidFields(d);
  document.querySelectorAll('#tr-' + idx + ' input.hour-input').forEach(inp => {
    const msg = issues[inp.dataset.field];
    inp.classList.toggle('invalid', !!msg);
    if (msg) { inp.setAttribute('aria-invalid', 'true'); inp.title = msg; }
    else { inp.removeAttribute('aria-invalid'); inp.removeAttribute('title'); }
  });
}

function refreshWeekAndTotal() {
  groupByWeeks(scheduleData).forEach((week, wi) => {
    const wh = week.reduce((s, d) => s + calcHours(d), 0);
    const el = document.getElementById('week-' + wi + '-total');
    if (el) el.textContent = 'Total: ' + fmtDuration(wh);
  });

  const st = monthStats(scheduleData);
  function set(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }
  set('sumTotalH', fmtDuration(st.totalH)); set('totalMonthHours', fmtDuration(st.totalH));
  set('sumExtraM', fmtDuration(st.hExtraM)); set('sumExtraT', fmtDuration(st.hExtraT));
  set('sumFestivo', st.nFestivo); set('sumVac', st.nVac);
  set('sumWorked', st.nWorked); set('monthWorked', workedDaysLabel(st.nWorked));
  const delta = document.getElementById('monthDelta');
  if (delta) delta.innerHTML = deltaHTML(getMonthDelta());
}

/* ─── Presets ───────────────────────────────────────────── */

function applyPreset(mIn, mOut, aIn, aOut) {
  if (!scheduleData.length) return;
  let count = 0;
  scheduleData.forEach(d => {
    if (d.status !== 'NORMAL') return;
    if (d.morningIn + d.morningOut + d.afternoonIn + d.afternoonOut > 0) return;
    d.morningIn = mIn; d.morningOut = mOut;
    d.afternoonIn = aIn; d.afternoonOut = aOut;
    count++;
  });
  if (count > 0) {
    saveSchedule();
    renderSchedule();
    showToast(`Turno aplicado a ${daysText(count)}`);
  } else {
    showToast('No hay días vacíos para aplicar');
  }
}

/* ─── Copy previous month ──────────────────────────────── */

function copyPreviousMonth() {
  if (!scheduleData.length) { showToast('Primero carga el mes actual'); return; }
  const { year, month } = readSelection();
  let prevMonth = month - 1, prevYear = year;
  if (prevMonth < 0) { prevMonth = 11; prevYear--; }

  const prevData = loadSchedule(prevYear, prevMonth);
  if (!prevData || !prevData.length) {
    showToast('No hay datos de ' + MONTHS_ES[prevMonth] + ' ' + prevYear);
    return;
  }

  let count = 0;
  scheduleData.forEach(d => {
    if (d.status !== 'NORMAL') return;
    if (d.morningIn + d.morningOut + d.afternoonIn + d.afternoonOut > 0) return;
    const match = prevData.find(p => p.dow === d.dow && p.status === 'NORMAL' &&
      (p.morningIn + p.morningOut + p.afternoonIn + p.afternoonOut) > 0);
    if (match) {
      d.morningIn = match.morningIn; d.morningOut = match.morningOut;
      d.afternoonIn = match.afternoonIn; d.afternoonOut = match.afternoonOut;
      count++;
    }
  });

  if (count > 0) {
    saveSchedule();
    renderSchedule();
    showToast(`Horario copiado a ${daysText(count)}`);
  } else {
    showToast('No se encontraron días para copiar');
  }
}

/* ─── Export CSV ────────────────────────────────────────── */

// Entrega un archivo de texto: hoja de compartir en la app nativa, descarga en el navegador.
// El WebView de Android no gestiona descargas blob:, así que en la app se comparte como archivo.
async function saveFile(text, filename, mime) {
  if (document.body.classList.contains('native-app') && await shareFileNative(text, filename, mime)) return 'share';
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'download';
}

async function shareFileNative(text, filename, mime) {
  const plugins = (window.Capacitor && window.Capacitor.Plugins) || {};
  try {
    if (plugins.Filesystem && plugins.Share) {
      const { uri } = await plugins.Filesystem.writeFile({ path: filename, data: text, directory: 'CACHE', encoding: 'utf8' });
      await plugins.Share.share({ title: filename, url: uri });
      return true;
    }
    const file = new File([text], filename, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      return true;
    }
  } catch(e) {
    // Cerrar la hoja de compartir sin elegir destino no es un error
    if (/cancel|abort/i.test(String(e && (e.message || e.name)))) return true;
  }
  return false;
}

function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function exportCSV() {
  if (!scheduleData.length) return;
  const { year, month } = readSelection();

  let csv = '\uFEFF'; // BOM for Excel
  csv += 'Día,Fecha,Ent. Mañana,Sal. Mañana,Ent. Tarde,Sal. Tarde,Total,Estado,Notas\n';
  scheduleData.forEach(d => {
    csv += [d.dayName, fmtDate(d.date), minsToTime(d.morningIn), minsToTime(d.morningOut),
      minsToTime(d.afternoonIn), minsToTime(d.afternoonOut), fmtDuration(calcHours(d)), d.status, d.note
    ].map(csvCell).join(',') + '\n';
  });

  const how = await saveFile(csv, `horario_${MONTHS_ES[month]}_${year}.csv`, 'text/csv');
  if (how === 'download') showToast('CSV descargado');
}

/* ─── Share ─────────────────────────────────────────────── */

async function shareSchedule() {
  if (!scheduleData.length) return;
  const { year, month } = readSelection();
  const st = monthStats(scheduleData);

  let text = `Horario ${MONTHS_ES[month]} ${year}\n`;
  text += `Total: ${fmtDuration(st.totalH)} (${workedDaysLabel(st.nWorked)})\n`;
  if (st.hExtraM) text += `Extras mañana: ${fmtDuration(st.hExtraM)}\n`;
  if (st.hExtraT) text += `Extras tarde: ${fmtDuration(st.hExtraT)}\n`;
  if (st.nFestivo) text += `Festivos: ${st.nFestivo}\n`;
  if (st.nVac) text += `Vacaciones: ${st.nVac} días nat.\n`;

  const sharePlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  if (sharePlugin) {
    try { await sharePlugin.share({ title: `Horario ${MONTHS_ES[month]} ${year}`, text }); } catch(e) {}
  } else if (navigator.share) {
    try {
      await navigator.share({ title: `Horario ${MONTHS_ES[month]} ${year}`, text });
    } catch(e) {}
  } else {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copiado al portapapeles');
    } catch(e) {
      showToast('No se pudo compartir');
    }
  }
}

/* ─── Actions ───────────────────────────────────────────── */

function loadMonth(afterRender) {
  const { year, month } = readSelection();
  const doRender = () => {
    const saved = loadSchedule(year, month);
    if (saved && saved.length) {
      scheduleData = saved;
    } else {
      scheduleData = buildDays(year, month);
    }
    collapsedWeeks.clear();
    saveSettings();
    saveSchedule();
    renderSchedule();
    if (afterRender) afterRender();
  };
  // Use View Transitions API if available
  if (document.startViewTransition) {
    document.startViewTransition(doRender);
  } else {
    doRender();
  }
}

// Salta al mes actual y deja a la vista la fila de hoy
function goToday() {
  const now = new Date();
  document.getElementById('monthSelect').value = now.getMonth();
  document.getElementById('yearInput').value = now.getFullYear();
  loadMonth(() => {
    const row = document.querySelector('.row-today');
    if (row) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}

function clearSchedule() {
  if (!confirm('¿Seguro que quieres borrar todo el horario del mes? Esta acción no se puede deshacer.')) return;
  const { year, month } = readSelection();
  localStorage.removeItem('mockup-horario_' + year + '_' + month);
  scheduleData = buildDays(year, month);
  saveSchedule();
  renderSchedule();
}

/* ─── Month navigation ─────────────────────────────────── */

function navMonth(dir) {
  const sel = document.getElementById('monthSelect');
  const yearInp = document.getElementById('yearInput');
  let m = parseInt(sel.value) + dir;
  let y = readSelection().year;
  if (m > 11) { m = 0; y++; } else if (m < 0) { m = 11; y--; }
  sel.value = m;
  yearInp.value = y;
  loadMonth();
}

/* ─── Collapsible weeks ────────────────────────────────── */

function toggleWeek(wi) {
  const header = document.getElementById('wh-' + wi);
  const body = document.getElementById('wb-' + wi);
  if (!header || !body) return;
  const collapsed = header.classList.toggle('collapsed');
  body.classList.toggle('collapsed', collapsed);
  header.setAttribute('aria-expanded', String(!collapsed));
  if (collapsed) collapsedWeeks.add(wi); else collapsedWeeks.delete(wi);
}

function onWeekKey(e, wi) {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleWeek(wi); }
}

/* ─── Swipe gesture for month nav ──────────────────────── */

let touchStartX = 0, touchStartY = 0, swiping = false;

function initSwipe() {
  const el = document.getElementById('scheduleContainer');
  if (!el) return;
  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    swiping = true;
  }, { passive: true });

  el.addEventListener('touchend', e => {
    if (!swiping) return;
    swiping = false;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) {
      navMonth(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}

/* ─── Keyboard shortcuts ───────────────────────────────── */

// Mantiene el foco dentro del panel de ajustes mientras está abierto
function trapFocus(e) {
  const panel = document.querySelector('.settings-panel');
  const focusable = [...panel.querySelectorAll('button, input, select')].filter(el => !el.disabled && el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (!panel.contains(document.activeElement) || (e.shiftKey && document.activeElement === first)) {
    (e.shiftKey ? last : first).focus(); e.preventDefault();
  } else if (!e.shiftKey && document.activeElement === last) {
    first.focus(); e.preventDefault();
  }
}

function initKeyboard() {
  document.addEventListener('keydown', e => {
    if (isSettingsOpen()) {
      if (e.key === 'Escape') { closeSettings(); e.preventDefault(); }
      else if (e.key === 'Tab') trapFocus(e);
      return;
    }
    // Don't capture when typing in inputs, ni atajos del navegador como Alt+←
    if (['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    if (e.key === 'ArrowLeft') { navMonth(-1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { navMonth(1); e.preventDefault(); }
  });
  // Botón "atrás" de Android (o history.back()) cierra el panel de ajustes
  window.addEventListener('popstate', hideSettings);
}

/* ─── Month comparison (delta vs previous) ─────────────── */

function getMonthDelta() {
  const { year, month } = readSelection();
  let prevMonth = month - 1, prevYear = year;
  if (prevMonth < 0) { prevMonth = 11; prevYear--; }
  const prevData = loadSchedule(prevYear, prevMonth);
  if (!prevData || !prevData.length) return null;
  const prevTotal = prevData.reduce((s, d) => s + calcHours(d), 0);
  const curTotal = scheduleData.reduce((s, d) => s + calcHours(d), 0);
  return curTotal - prevTotal;
}

function deltaHTML(deltaMins) {
  if (deltaMins === null) return '';
  if (deltaMins === 0) return '<span class="delta-badge delta-same">=</span>';
  const sign = deltaMins > 0 ? '+' : '';
  const cls = deltaMins > 0 ? 'delta-up' : 'delta-down';
  return `<span class="delta-badge ${cls}">${sign}${fmtDuration(Math.abs(deltaMins))}</span>`;
}

/* ─── JSON backup/restore ──────────────────────────────── */

// Solo se guardan y restauran los datos propios (meses, presets, vista y jornada); el resto del archivo se ignora
const BACKUP_KEY_RE = /^mockup-horario_(\d{4}_\d{1,2}|presets|view|work)$/;

function parseJSONSafe(text) {
  try { return JSON.parse(text); } catch(e) { return undefined; }
}

function isValidBackupEntry(key, val) {
  if (typeof val !== 'string') return false;
  const parsed = parseJSONSafe(val);
  if (key === 'mockup-horario_presets') return Array.isArray(parsed);
  if (key === 'mockup-horario_view' || key === 'mockup-horario_work') return !!parsed && typeof parsed === 'object' && !Array.isArray(parsed);
  const month = Number(key.split('_')[2]);
  return month <= 11 && Array.isArray(parsed) && parsed.length > 0 &&
    parsed.every(d => d && typeof d === 'object' && !isNaN(new Date(d.date)));
}

async function exportJSON() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (BACKUP_KEY_RE.test(key)) data[key] = localStorage.getItem(key);
  }
  const filename = 'horario_backup_' + new Date().toISOString().slice(0,10) + '.json';
  const how = await saveFile(JSON.stringify(data, null, 2), filename, 'application/json');
  if (how === 'download') showToast('Backup descargado');
}

function importJSON(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = function() {
    showToast('No se pudo leer el archivo');
    input.value = '';
  };
  reader.onload = function(e) {
    const data = parseJSONSafe(e.target.result);
    input.value = '';
    if (!data || typeof data !== 'object' || Array.isArray(data)) { showToast('Error: archivo JSON inválido'); return; }

    const entries = Object.entries(data).filter(([key]) => BACKUP_KEY_RE.test(key));
    const valid = entries.filter(([key, val]) => isValidBackupEntry(key, val));
    if (!valid.length) { showToast('El archivo no contiene datos válidos'); return; }

    const overwrites = valid.filter(([key, val]) => {
      const current = localStorage.getItem(key);
      return current !== null && current !== val;
    }).length;
    if (overwrites && !confirm(`Se sobrescribirán ${overwrites} registros existentes con los del archivo. ¿Continuar?`)) return;

    valid.forEach(([key, val]) => storeItem(key, val));
    // Recarga el estado en memoria para que lo importado no se pise con valores antiguos
    viewSettings = loadViewSettings();
    userPresets = loadPresets();
    workSettings = loadWorkSettings();
    syncSettingsPanel();
    renderPresetChips();
    const { year, month } = readSelection();
    const saved = loadSchedule(year, month);
    if (saved) { scheduleData = saved; renderSchedule(); }
    const skipped = entries.length - valid.length;
    showToast(`Importados ${valid.length} registros` + (skipped ? ` (${skipped} ignorados)` : ''));
  };
  reader.readAsText(file);
}

/* ─── Init ─────────────────────────────────────────────── */

/* ─── Datos de ejemplo (solo mockup): se crean la primera vez en el mes actual ─── */
function sembrarDemo() {
  try {
    var ahora = new Date(), y = ahora.getFullYear(), m = ahora.getMonth();
    if (localStorage.getItem('mockup-horario_' + y + '_' + m)) return;
    var dias = buildDays(y, m);
    dias.forEach(function (d) {
      var g = d.date.getDate(), w = d.date.getDay();
      function turno(a, b, c, e) { d.morningIn = a; d.morningOut = b; d.afternoonIn = c; d.afternoonOut = e; }
      if (g === 1) { d.status = 'FESTIVO'; return; }
      if (g >= 23 && g <= 25) { d.status = 'VACACIONES'; return; }
      if (w === 0) return;
      if (w === 6) { turno(480, 780, 0, 0); return; }
      if (Math.floor((g + 5) / 7) % 2 === 0) turno(900, 1320, 0, 0); else turno(480, 900, 0, 0);
      if (g === 12) { d.status = 'EXTRA_M'; turno(420, 900, 0, 0); d.note = 'Cobertura baja'; }
      if (g === 19) { d.status = 'EXTRA_T'; turno(480, 900, 900, 1200); d.note = 'Inventario'; }
    });
    localStorage.setItem('mockup-horario_' + y + '_' + m, JSON.stringify(dias));
    localStorage.setItem('mockup-horario_settings', JSON.stringify({ year: y, month: m }));
  } catch (e) {}
}
sembrarDemo();
initApp();
initSwipe();
initKeyboard();
