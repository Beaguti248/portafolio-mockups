// Mockup de Ahorro: calcula de verdad. Usa el MISMO motor que la app (motor.js, empaquetado desde
// Ahorro/src) y repinta el reparto con lo que escribes. Solo HTML, CSS y JS planos.
(function () {
  var M = window.AhorroMotor;
  var form = M.createDefaultForm();
  form.incomeText = '1850';
  form.rentText = '520';
  var attempts = 0; // intentos fallidos de continuar en el paso actual
  var customOpen = false;

  var $ = function (id) { return document.getElementById(id); };
  var pasos = document.querySelectorAll('.paso');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- Iconos SVG (los mismos que Ahorro/src/components/Icons.jsx) ----------
  function svg(inner, size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    alert: svg('<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5.5M12 16.6v.01"/>', 24),
    checkCircle: svg('<circle cx="12" cy="12" r="9.5"/><path d="m8 12.4 2.9 2.9L16.4 9.6"/>', 24),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 24),
    right: svg('<path d="M4 12h15M13 6l6 6-6 6"/>', 24),
    left: svg('<path d="M20 12H5M11 6l-6 6 6 6"/>', 24),
    print: svg('<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8.5" rx="2"/><path d="M7 14.5h10V21H7z"/>', 24),
    copy: svg('<rect x="9" y="9" width="11.5" height="11.5" rx="2"/><path d="M5.5 15.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h9A1.5 1.5 0 0 1 15.5 5v.5"/>', 24)
  };
  var BUCKET_IC = {
    rent: '<path d="m3 11 9-7.5 9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    fixed: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9.5 8h5M9.5 12h5"/>',
    essentials: '<path d="M3.5 9.5h17l-1.7 9a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6l-1.7-9Z"/><path d="m8 9.5 3-5.5M16 9.5 13 4"/>',
    savings: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6"/><path d="M5 12v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-6"/>',
    wants: '<path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5.5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5A2.5 2.5 0 0 0 3 9Z"/><path d="M14.5 5v2.5M14.5 10.8v2.4M14.5 16.5V19"/>'
  };
  var fmt = function (n) { return M.formatMoney(n, form.currency); };
  var digits = function () { return M.currencyDigits(form.currency); };
  var validate = function () { return M.validateForm(form); };

  // ---------- Navegación entre pasos ----------
  var current = 0;
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Al cambiar de paso el foco pasa al título del paso nuevo (WCAG 2.4.3): quien usa teclado o lector
  // de pantalla sabe dónde está, y no se queda en un botón que ya no existe.
  function focusTitle() {
    var h = document.querySelector('.paso:not([hidden]) h2');
    if (h) h.focus({ preventScroll: true });
  }

  function ir(n) {
    var back = n < current;
    var apply = function () {
      current = n;
      attempts = 0;
      pasos.forEach(function (p) { p.hidden = p.getAttribute('data-paso') !== String(n + 1); });
      if (n === 2) buildResults();
      window.scrollTo(0, 0);
    };
    // View Transitions (mismo documento): transición nativa, solo opacity/transform y una vez.
    // Si el navegador no lo soporta o hay «reducir movimiento», el cambio es instantáneo.
    if (document.startViewTransition && !reduceMotion.matches) {
      root.dataset.vt = back ? 'atras' : 'adelante';
      root.classList.add('vt');
      var t = document.startViewTransition(apply);
      var fin = function () { root.classList.remove('vt'); };
      t.updateCallbackDone.then(focusTitle, focusTitle);
      t.finished.then(fin, fin);
    } else {
      apply();
      focusTitle();
    }
  }

  // ---------- Campo de dinero: error / "Entendido" / pista ----------
  function paintMoney(boxId, helpId, text, res, hint, opts) {
    opts = opts || {};
    var hasText = text.trim() !== '';
    var showError = !opts.disabled && !res.ok && (hasText || attempts > 0);
    var showEcho = !opts.disabled && res.ok && hasText;
    var box = $(boxId), help = $(helpId);
    if (!box || !help) return;
    box.classList.toggle('has-error', showError);
    var input = box.querySelector('input');
    input.setAttribute('aria-invalid', showError ? 'true' : 'false');
    var html = '';
    if (showError) html = '<p role="alert" class="error">' + IC.alert + esc(M.validationMessage(res, { digits: digits(), currency: form.currency })) + '</p>';
    else if (showEcho) html = '<p class="echo" aria-live="polite">' + IC.checkCircle + 'Entendido: <strong>' + fmt(res.minor) + '</strong></p>';
    else if (hint) html = '<p class="hint">' + esc(hint) + '</p>';
    help.innerHTML = html;
  }

  function paintSymbols() {
    var sym = M.currencySymbol(form.currency);
    document.querySelectorAll('.suffix').forEach(function (s) { s.textContent = sym; });
    document.querySelectorAll('input[inputmode="decimal"]').forEach(function (i) { i.placeholder = digits() > 0 ? '0,00' : '0'; });
  }

  function paintStep1() {
    paintMoney('income-box', 'income-help', form.incomeText, validate().income, 'Por ejemplo: 1800 o 1.800,50');
  }

  function paintStep2() {
    var v = validate();
    paintMoney('rent-box', 'rent-help', form.rentText, v.rent, 'Por ejemplo: 650', { disabled: form.noRent });
    $('rent').disabled = form.noRent;
    v.fixed.items.forEach(function (item) {
      paintMoney('fixed-box-' + item.id, 'fixed-help-' + item.id, (form.fixedExpenses.filter(function (f) { return f.id === item.id; })[0] || {}).amountText || '', item.result, '');
    });
    var err = $('fixed-error');
    if (err) {
      err.innerHTML = v.fixed.error ? '<p role="alert" class="error">' + IC.alert + esc(M.commitmentsMessage(v.fixed.error.shortfall, form.currency)) + '</p>' : '';
    }
  }

  // ---------- Otros gastos fijos ----------
  function renderFixed() {
    var items = form.fixedExpenses;
    var html = '';
    if (items.length) {
      html += '<ul class="fixed-list">' + items.map(function (it, i) {
        return '<li><div class="fixed-name"><label for="fixed-name-' + it.id + '" class="sr-only">Nombre del gasto ' + (i + 1) + '</label>' +
          '<input id="fixed-name-' + it.id + '" type="text" maxlength="' + M.MAX_NAME_LENGTH + '" autocomplete="off" placeholder="Nombre (p. ej. Internet)" value="' + esc(it.name) + '" data-fixed="name" data-id="' + it.id + '"></div>' +
          '<div class="field"><label for="fixed-amount-' + it.id + '" class="sr-only">Importe del gasto ' + (i + 1) + '</label>' +
          '<div class="money-input" id="fixed-box-' + it.id + '"><input id="fixed-amount-' + it.id + '" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="40" placeholder="0,00" type="text" value="' + esc(it.amountText) + '" data-fixed="amount" data-id="' + it.id + '"><span class="suffix" aria-hidden="true">' + esc(M.currencySymbol(form.currency)) + '</span></div>' +
          '<div id="fixed-help-' + it.id + '" class="help"></div></div>' +
          '<button type="button" class="btn ghost remove" aria-label="Quitar gasto ' + (i + 1) + '" data-remove="' + it.id + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>';
      }).join('') + '</ul>';
    }
    html += '<div id="fixed-error"></div>';
    var full = items.length >= M.MAX_FIXED_EXPENSES;
    html += '<button type="button" class="btn with-icon" id="add-fixed"' + (full ? ' disabled' : '') + '>' + IC.plus + 'Añadir gasto fijo</button>';
    if (full) html += '<p class="hint">Máximo ' + M.MAX_FIXED_EXPENSES + ' gastos fijos.</p>';
    $('fixed-box').innerHTML = html;
    paintSymbols();
    paintStep2();
  }

  $('fixed-box').addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'add-fixed') {
      form.fixedExpenses.push({ id: M.nextFixedId(form.fixedExpenses), name: '', amountText: '' });
      renderFixed();
      var last = form.fixedExpenses[form.fixedExpenses.length - 1];
      $('fixed-name-' + last.id).focus();
    } else if (t.hasAttribute('data-remove')) {
      var id = t.getAttribute('data-remove');
      form.fixedExpenses = form.fixedExpenses.filter(function (f) { return f.id !== id; });
      renderFixed();
    }
  });
  $('fixed-box').addEventListener('input', function (e) {
    var el = e.target, id = el.getAttribute('data-id');
    if (!id) return;
    var item = form.fixedExpenses.filter(function (f) { return f.id === id; })[0];
    if (!item) return;
    if (el.getAttribute('data-fixed') === 'name') item.name = el.value;
    else item.amountText = el.value;
    paintStep2();
  });

  // ---------- Pasos 1 y 2 ----------
  $('income').addEventListener('input', function (e) { form.incomeText = e.target.value; paintStep1(); });
  $('currency').addEventListener('change', function (e) {
    form.currency = e.target.value;
    paintSymbols(); paintStep1(); renderFixed();
  });
  $('rent').addEventListener('input', function (e) { form.rentText = e.target.value; paintStep2(); });
  $('no-rent').addEventListener('change', function (e) { form.noRent = e.target.checked; paintStep2(); });
  $('back-1').addEventListener('click', function () { ir(0); });

  pasos[0].querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = validate();
    if (v.step >= 1) { ir(1); paintStep2(); return; }
    attempts++;
    paintStep1();
    $('income').focus();
  });

  pasos[1].querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = validate();
    if (v.step >= 2) { ir(2); return; }
    attempts++;
    if (!v.fixed.ok) $('fixed-details').open = true;
    paintStep2();
    var bad = v.fixed.items.filter(function (i) { return !i.result.ok; })[0];
    var target = !v.rent.ok ? $('rent') : bad ? $('fixed-amount-' + bad.id) : null;
    if (target) target.focus();
  });

  // ---------- Paso 3: reparto ----------
  function plan() {
    var v = validate();
    var rules = M.rulesFor(form.preset, form.custom);
    return M.computePlan({
      income: v.income.minor,
      rent: v.rent.minor,
      fixed: v.fixed.items.map(function (i) { return { id: i.id, name: i.name, amount: i.result.minor }; }),
      rules: rules,
      emergency: { months: form.emergency.months, saved: v.emergencySaved.ok ? v.emergencySaved.minor : 0 },
    });
  }

  function topHtml(p) {
    var h = '<div class="locked-rent"><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path class="shackle" d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span><div><strong>Primero, lo seguro: alquiler ' + fmt(p.rent) + '</strong>';
    if (p.fixedTotal > 0) h += '<p>Y otros gastos fijos: ' + fmt(p.fixedTotal) + '.</p>';
    h += '<p>' + (p.committed === 0 ? 'Sin alquiler: todo el dinero se reparte.' : 'Te quedan ' + fmt(p.remaining) + ' para repartir.') + '</p></div></div>';
    p.warnings.forEach(function (w) { h += '<p class="notice" role="note">' + IC.alert + esc(M.WARNING_LABELS[w]) + '</p>'; });
    // Barra al 100 % con etiquetas directas (icono + %) dentro de cada franja, y leyenda con nombre e importe:
    // el significado no depende solo del color (WCAG 1.4.1). El lector de pantalla recibe el resumen completo.
    var shown = p.buckets.filter(function (b) { return b.amount > 0; });
    var summary = p.buckets.map(function (b) { return M.BUCKET_LABELS[b.id].name + ' ' + fmt(b.amount) + ' (' + b.percent + ' %)'; }).join(', ');
    h += '<div class="bar" role="img" aria-label="Reparto del dinero: ' + esc(summary) + '">' +
      shown.map(function (b) {
        return '<span class="seg seg-' + b.id + '" style="flex-grow: ' + b.amount + ';"><span class="seg-in">' + svg(BUCKET_IC[b.id], 22) + '<b>' + b.percent + ' %</b></span></span>';
      }).join('') + '</div>';
    h += '<ul class="legend" aria-hidden="true">' + shown.map(function (b) {
      return '<li><span class="sw dot-' + b.id + '"></span>' + esc(M.BUCKET_LABELS[b.id].name) + ' <strong>' + fmt(b.amount) + '</strong> <span class="pct">' + b.percent + ' %</span></li>';
    }).join('') + '</ul>';
    h += '<ul class="buckets">' + p.buckets.map(function (b) {
      var s = '<li class="bucket bucket-' + b.id + '"><div class="bucket-head"><span class="b-icon dot-' + b.id + '" aria-hidden="true">' + svg(BUCKET_IC[b.id], 30) + '</span>' +
        '<div class="bucket-title"><strong>' + esc(M.BUCKET_LABELS[b.id].name) + '</strong><small>' + esc(M.BUCKET_LABELS[b.id].hint) + '</small></div>' +
        '<div class="bucket-amount"><strong>' + fmt(b.amount) + '</strong><small>' + b.percent + ' %</small></div></div>';
      if (b.children && b.amount > 0) {
        s += '<ul class="children">' + b.children.filter(function (c) { return c.amount > 0; }).map(function (c) {
          return '<li><span>' + esc(b.id === 'fixed' ? c.name : M.CHILD_LABELS[c.id]) + '</span><span>' + fmt(c.amount) + '</span></li>';
        }).join('') + '</ul>';
      }
      return s + '</li>';
    }).join('') + '</ul>';
    return h;
  }

  function emergencyHtml(info) {
    if (info.complete) return '<p>¡Fondo completo! Todo tu ahorro de este mes va a metas e inversión.</p>';
    var meses = info.monthsToGoal === null
      ? 'Con este reparto no destinas nada al fondo este mes, así que no hay fecha estimada.'
      : 'Aportando ' + fmt(info.contribution) + ' al mes llegas en ' + info.monthsToGoal + (info.monthsToGoal === 1 ? ' mes' : ' meses') + '.';
    return '<p>Objetivo: <strong>' + fmt(info.target) + '</strong> (' + info.months + ' meses × ' + fmt(info.monthlyNeeds) + ' de gastos básicos al mes). Te faltan <strong>' + fmt(info.missing) + '</strong>.</p><p class="hint">' + esc(meses) + '</p>';
  }

  var liveTimer;
  function paintResults() {
    var p = plan();
    $('res-title').innerHTML = 'Así reparto tus ' + fmt(p.income);
    $('res-top').innerHTML = topHtml(p);
    // Aviso para lectores de pantalla (con pausa, para no leer cada paso del deslizador).
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      var live = $('res-live');
      if (live) {
        live.textContent = 'Reparto actualizado. ' + p.buckets.filter(function (b) { return b.amount > 0; }).map(function (b) {
          return M.BUCKET_LABELS[b.id].name + ' ' + fmt(b.amount) + ', ' + b.percent + ' por ciento';
        }).join('. ') + '.';
      }
    }, 700);
    var info = p.emergency;
    var progress = info.complete || info.target === 0 ? 100 : Math.min(100, Math.floor((info.saved * 100) / info.target));
    var meter = $('em-meter');
    meter.setAttribute('aria-valuenow', progress);
    meter.firstChild.style.width = progress + '%';
    $('em-info').innerHTML = emergencyHtml(info);
  }

  function paintPresets() {
    var rules = M.rulesFor(form.preset, form.custom);
    document.querySelectorAll('.preset').forEach(function (l) {
      var on = l.querySelector('input').value === form.preset;
      l.classList.toggle('selected', on);
      l.querySelector('input').checked = on;
    });
    M.RULE_KEYS.forEach(function (k) {
      $('rule-' + k).value = rules[k];
      $('rule-' + k).setAttribute('aria-valuetext', rules[k] + ' por ciento');
      $('rule-out-' + k).textContent = rules[k] + ' %';
    });
    $('custom-sum').textContent = 'Personalizar' + (form.preset === M.CUSTOM_PRESET ? ' (activo)' : '');
    if (form.preset === M.CUSTOM_PRESET) $('custom-details').open = true;
  }

  function buildResults() {
    var rules = M.rulesFor(form.preset, form.custom);
    var host = pasos[2];
    host.innerHTML =
      '<nav aria-label="Pasos"><ol class="steps"><li class="done"><span class="num"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>Tu dinero</li><li class="done"><span class="num"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>Alquiler</li><li class="active" aria-current="step"><span class="num">3</span>Reparto</li></ol></nav>' +
      '<section class="card results" aria-labelledby="res-title"><h2 id="res-title" tabindex="-1"></h2><div id="res-top"></div>' +
      '<section class="panel" aria-labelledby="adjust-title"><h3 id="adjust-title">¿Cómo quieres repartir?</h3>' +
      '<div class="presets" role="radiogroup" aria-labelledby="adjust-title">' + M.PRESETS.map(function (p) {
        return '<label class="preset"><input type="radio" value="' + p.id + '" name="preset"><strong>' + esc(p.name) + '</strong><span class="ratio">' + p.rules.needs + '/' + p.rules.wants + '/' + p.rules.savings + '</span><small>' + esc(p.hint) + '</small></label>';
      }).join('') + '</div><p class="hint">Necesidades / ocio / ahorro, sobre tu dinero total.</p>' +
      '<details class="custom" id="custom-details"' + (customOpen ? ' open' : '') + '><summary id="custom-sum">Personalizar</summary>' + M.RULE_KEYS.map(function (k) {
        return '<div class="slider"><label for="rule-' + k + '">' + esc(M.RULE_LABELS[k]) + '</label><input id="rule-' + k + '" min="0" max="100" step="1" type="range" value="' + rules[k] + '"><output id="rule-out-' + k + '" for="rule-' + k + '"></output></div>';
      }).join('') + '<p class="hint">Los tres siempre suman 100 %: al mover uno, los otros se ajustan. Si tus gastos seguros son altos, el reparto real se adapta (primero se recorta el ocio).</p><button type="button" class="btn ghost" id="reset-rules">Volver al 50/30/20</button></details></section>' +
      '<section class="panel" aria-labelledby="emergency-title"><h3 id="emergency-title">Fondo de emergencia</h3><div class="emergency-fields">' +
      '<div class="field"><label for="emergency-months">Quiero cubrir</label><select id="emergency-months">' + M.EMERGENCY_MONTHS.map(function (m) {
        return '<option value="' + m + '"' + (m === form.emergency.months ? ' selected' : '') + '>' + m + ' meses de gastos básicos</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label for="emergency-saved">Ya tengo ahorrado (opcional)</label><div class="money-input" id="em-box"><input id="emergency-saved" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="40" placeholder="0,00" type="text" value="' + esc(form.emergency.savedText) + '"><span class="suffix" aria-hidden="true"></span></div><div id="em-help" class="help"></div></div></div>' +
      '<div class="meter" id="em-meter" role="progressbar" aria-label="Progreso del fondo de emergencia" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span style="width: 0%;"></span></div><div id="em-info"></div></section>' +
      '<p class="disclaimer">Cantidades mensuales. Es una guía orientativa basada en la regla 50/30/20, no asesoramiento financiero.</p>' +
      '<div class="actions save-row"><button type="button" class="btn with-icon" id="print">' + IC.print + 'Imprimir mi reparto</button><button type="button" class="btn with-icon" id="copy">' + IC.copy + 'Copiar resumen</button></div>' +
      '<p class="save-status" id="save-status" role="status"></p>' +
      '<p class="sr-only" id="res-live" role="status"></p>' +
      '<div class="actions"><button type="button" class="btn" id="edit-data">Cambiar mis datos</button><button type="button" class="btn ghost" id="start-over">Empezar de nuevo</button></div></section>';
    paintSymbols();
    paintPresets();
    paintEmergencySaved();
    paintResults();
    // Las animaciones de entrada solo corren la primera vez (el reparto se repinta entero al mover controles).
    var card = host.querySelector('.card.results');
    card.classList.add('entrando');
    setTimeout(function () { card.classList.remove('entrando'); }, 1500);
  }

  // ---------- Guardar el reparto: imprimir y copiar un resumen en texto ----------
  function summaryText() {
    var p = plan();
    var lines = ['Mi reparto de ' + fmt(p.income) + ' al mes'];
    p.buckets.forEach(function (b) {
      if (b.amount > 0) lines.push('- ' + M.BUCKET_LABELS[b.id].name + ': ' + fmt(b.amount) + ' (' + b.percent + ' %)');
    });
    lines.push('Guía orientativa basada en la regla 50/30/20.');
    return lines.join('\n');
  }
  var statusTimer;
  function say(msg) {
    var s = $('save-status');
    if (!s) return;
    s.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { s.textContent = ''; }, 5000);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta); ta.select();
      var done = false;
      try { done = document.execCommand('copy'); } catch (x) { done = false; }
      ta.remove();
      done ? ok() : fail(new Error('copy'));
    });
  }

  function paintEmergencySaved() {
    paintMoney('em-box', 'em-help', form.emergency.savedText, validate().emergencySaved, 'Déjalo vacío si empiezas de cero.');
  }

  var results = pasos[2];
  results.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'preset') { form.preset = t.value; paintPresets(); paintResults(); }
    else if (t.id === 'emergency-months') { form.emergency.months = Number(t.value); paintResults(); }
  });
  results.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id && t.id.indexOf('rule-') === 0 && t.type === 'range') {
      var key = t.id.slice(5);
      form.custom = M.adjustRules(M.rulesFor(form.preset, form.custom), key, Number(t.value));
      form.preset = M.CUSTOM_PRESET;
      // No se toca el slider que se arrastra; solo se actualizan los otros y el reparto.
      var rules = M.rulesFor(form.preset, form.custom);
      M.RULE_KEYS.forEach(function (k) {
        if (k !== key) $('rule-' + k).value = rules[k];
        $('rule-out-' + k).textContent = rules[k] + ' %';
        $('rule-' + k).setAttribute('aria-valuetext', rules[k] + ' por ciento');
      });
      document.querySelectorAll('.preset').forEach(function (l) { l.classList.remove('selected'); l.querySelector('input').checked = false; });
      $('custom-sum').textContent = 'Personalizar (activo)';
      paintResults();
    } else if (t.id === 'emergency-saved') {
      form.emergency.savedText = t.value;
      paintEmergencySaved();
      paintResults();
    }
  });
  results.addEventListener('toggle', function (e) {
    if (e.target.id === 'custom-details') customOpen = e.target.open;
  }, true);
  results.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'reset-rules') { form.preset = 'balanced'; paintPresets(); paintResults(); }
    else if (t.id === 'print') { window.print(); }
    else if (t.id === 'copy') {
      copyText(summaryText()).then(
        function () { say('Copiado. Ya puedes pegarlo en un mensaje o en una nota.'); },
        function () { say('No se pudo copiar. Prueba con «Imprimir mi reparto».'); }
      );
    }
    else if (t.id === 'edit-data') { ir(1); paintStep2(); }
    else if (t.id === 'start-over') {
      form = M.createDefaultForm();
      customOpen = false;
      $('income').value = '';
      $('rent').value = '';
      $('no-rent').checked = false;
      $('currency').value = form.currency;
      renderFixed(); paintSymbols(); paintStep1();
      ir(0);
    }
  });

  // ---------- Copia de seguridad ----------
  $('export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify({ app: 'ahorro', form: form }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ahorro-copia.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  });
  $('import').addEventListener('change', function (e) {
    var file = e.target.files[0], err = $('backup-error');
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        var f = data && data.form;
        if (!f || typeof f.incomeText !== 'string') throw new Error('no');
        var base = M.createDefaultForm();
        form = {
          currency: M.CURRENCIES.some(function (c) { return c.code === f.currency; }) ? f.currency : base.currency,
          incomeText: String(f.incomeText).slice(0, 40),
          rentText: String(f.rentText || '').slice(0, 40),
          noRent: !!f.noRent,
          fixedExpenses: (Array.isArray(f.fixedExpenses) ? f.fixedExpenses : []).slice(0, M.MAX_FIXED_EXPENSES).map(function (x, i) {
            return { id: String(i + 1), name: String(x.name || '').slice(0, M.MAX_NAME_LENGTH), amountText: String(x.amountText || '').slice(0, 40) };
          }),
          preset: f.preset === M.CUSTOM_PRESET || M.PRESETS.some(function (p) { return p.id === f.preset; }) ? f.preset : base.preset,
          custom: base.custom,
          emergency: { months: M.EMERGENCY_MONTHS.indexOf(f.emergency && f.emergency.months) >= 0 ? f.emergency.months : base.emergency.months, savedText: String((f.emergency && f.emergency.savedText) || '').slice(0, 40) },
        };
        if (f.custom && M.RULE_KEYS.every(function (k) { return Number.isInteger(f.custom[k]); })) form.custom = { needs: f.custom.needs, savings: f.custom.savings, wants: f.custom.wants };
        $('income').value = form.incomeText; $('rent').value = form.rentText; $('no-rent').checked = form.noRent; $('currency').value = form.currency;
        err.hidden = true;
        renderFixed(); paintSymbols(); paintStep1();
        var v = validate();
        ir(v.step);
        if (v.step === 1) paintStep2();
      } catch (x) {
        err.textContent = 'Ese archivo no parece una copia de Ahorro.';
        err.hidden = false;
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  // ---------- Arranque ----------
  renderFixed();
  paintSymbols();
  paintStep1();
})();
