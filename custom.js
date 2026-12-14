/* Línea de tiempo del Atlas Histórico de Infraestructura UNAH.
   Muestra solo los edificios construidos hasta el año elegido. */
(function () {
  var capa = layer_Edificos_CU_1965_2027_6;
  var ANIO_INICIO = 1965, ANIO_FIN = 2027, VELOCIDAD = 300; // ms por año

  var edificios = [];
  capa.eachLayer(function (l) { edificios.push(l); });

  var control = L.control({ position: 'bottomleft' });
  control.onAdd = function () {
    var div = L.DomUtil.create('div', 'linea-tiempo');
    div.innerHTML =
      '<div class="lt-fila">' +
        '<button id="lt-play" title="Animar">&#9654;</button>' +
        '<div class="lt-pista"><input type="range" id="lt-anio" min="' + ANIO_INICIO + '" max="' + ANIO_FIN +
        '" step="1" value="' + ANIO_FIN + '" aria-label="Año"><div id="lt-marcas"></div></div>' +
        '<b id="lt-txt">' + ANIO_FIN + '</b>' +
      '</div>' +
      '<small id="lt-cuenta"></small>';
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);
    return div;
  };
  control.addTo(map);

  // Marcas amarillas en los años en que se construyó algún edificio
  var marcas = document.getElementById('lt-marcas'), vistos = {};
  edificios.forEach(function (l) {
    var a = Math.round(l.feature.properties['anio_const']);
    if (!a || vistos[a]) return;
    vistos[a] = true;
    var pct = (a - ANIO_INICIO) / (ANIO_FIN - ANIO_INICIO) * 100;
    marcas.insertAdjacentHTML('beforeend', '<i style="left:' + pct + '%" title="' + a + '"></i>');
  });

  var slider = document.getElementById('lt-anio');
  var texto = document.getElementById('lt-txt');
  var cuenta = document.getElementById('lt-cuenta');
  var boton = document.getElementById('lt-play');

  function aplicar() {
    var anio = Number(slider.value), n = 0;
    edificios.forEach(function (l) {
      var visible = Math.round(l.feature.properties['anio_const']) <= anio;
      if (visible) n++;
      if (visible && !capa.hasLayer(l)) capa.addLayer(l);
      if (!visible && capa.hasLayer(l)) { l.closePopup(); capa.removeLayer(l); }
    });
    texto.textContent = anio;
    cuenta.textContent = n + (n === 1 ? ' edificio construido' : ' edificios construidos') + ' hasta ' + anio;
    if (typeof resetLabels === 'function') resetLabels([capa]);
  }
  slider.addEventListener('input', aplicar);

  var timer = null;
  function parar() { clearInterval(timer); timer = null; boton.innerHTML = '&#9654;'; boton.title = 'Animar'; }
  boton.addEventListener('click', function () {
    if (timer) return parar();
    if (Number(slider.value) >= ANIO_FIN) slider.value = ANIO_INICIO;
    boton.innerHTML = '&#10074;&#10074;'; boton.title = 'Pausar';
    aplicar();
    timer = setInterval(function () {
      slider.value = Number(slider.value) + 1;
      aplicar();
      if (Number(slider.value) >= ANIO_FIN) parar();
    }, VELOCIDAD);
  });

  aplicar();
})();

/* Botón para pasar al mapa 3D */
(function () {
  var boton3d = L.control({ position: 'topleft' });
  boton3d.onAdd = function () {
    var a = L.DomUtil.create('a', 'boton-3d');
    a.href = 'mapa3d.html';
    a.innerHTML = 'Ver en 3D';
    a.title = 'Abrir el mapa 3D con la línea de tiempo';
    L.DomEvent.disableClickPropagation(a);
    return a;
  };
  boton3d.addTo(map);
})();
