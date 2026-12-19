// Mockup visual del chat unificado: filtros por plataforma, tamaño de texto y mensajes que van llegando.
(function () {
  var feed = document.getElementById('chat-feed');
  var list = feed.querySelector('ul');
  var count = feed.querySelector('.count');
  var chips = feed.querySelectorAll('.feed-tools .chip');
  var PLATAFORMAS = ['twitch', 'youtube', 'kick', 'tiktok'];
  var ocultas = {};
  var fmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  function plataformaDe(li) {
    var tag = li.querySelector('.tag');
    return PLATAFORMAS.filter(function (p) { return tag.classList.contains(p); })[0];
  }

  function refrescar() {
    var n = 0;
    list.querySelectorAll('li.msg').forEach(function (li) {
      var oculto = !!ocultas[plataformaDe(li)];
      li.style.display = oculto ? 'none' : '';
      if (!oculto) n++;
    });
    count.textContent = String(n);
  }

  // Los 4 primeros chips filtran plataformas; los 3 siguientes cambian el tamaño del texto
  chips.forEach(function (chip, i) {
    chip.addEventListener('click', function () {
      if (i < 4) {
        var p = PLATAFORMAS[i];
        ocultas[p] = !ocultas[p];
        chip.classList.toggle('off', ocultas[p]);
        chip.setAttribute('aria-pressed', String(!ocultas[p]));
        refrescar();
      } else {
        var s = String(i - 3);
        list.className = 'feed fs' + s;
        for (var k = 4; k < chips.length; k++) {
          var on = k === i;
          chips[k].classList.toggle('on', on);
          chips[k].setAttribute('aria-pressed', String(on));
        }
      }
    });
  });

  // Mensajes de ejemplo que van entrando como si el chat estuviera en directo
  var nuevos = [
    ['Sara_dev', '¿alguien ha probado el modo lectura en voz alta?'],
    ['ElTioPaco', 'qué buen ambiente hoy 🙌'],
    ['VeroMoon', 'jajaja el último clip es oro'],
    ['Pixel_Rojo', 'gracias por el directo!'],
    ['DaniKatana', '+1 a lo que ha dicho Sara'],
    ['Carlitos_TV', 'mañana más, no os lo perdáis 🔥']
  ];
  var plantilla = list.querySelector('li.msg');
  var k = 0;
  if (plantilla) {
    setInterval(function () {
      var d = nuevos[k++ % nuevos.length];
      var li = plantilla.cloneNode(true);
      li.querySelector('.time').textContent = fmt.format(new Date());
      li.querySelector('.who').textContent = d[0] + ': ';
      li.querySelector('.said').textContent = d[1];
      list.appendChild(li);
      while (list.querySelectorAll('li.msg').length > 40) list.querySelector('li.msg').remove();
      refrescar();
      list.scrollTop = list.scrollHeight;
    }, 2800);
  }
})();