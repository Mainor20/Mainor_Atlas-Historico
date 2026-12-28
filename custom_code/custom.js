/* =====================================================================
   GEOPORTAL · ATLAS HISTÓRICO DE INFRAESTRUCTURA UNAH
   Diseño propio inspirado en el Campus Virtual y el sistema DIPP de la UNAH.
   Trabaja sobre el mapa exportado con qgis2web (index.html).
   ===================================================================== */
(function () {
  var EDIF = layer_Edificos_CU_1965_2027_6;
  var LIM = layer_Limite_cu_5;
  var VIAS = layer_Vias_CU_4;
  var ORTO = (typeof layer_Ortofoto !== 'undefined') ? layer_Ortofoto : null;
  var BASES = {
    esri: layer_ESRIGrisclaro_3,
    osm: layer_OSMStandard_1,
    hot: layer_OSMHumanitario_0,
    fr: layer_OSMFrancia_2,
    ninguno: null
  };
  var ANIO_INICIO = 1965, ANIO_FIN = 2027;

  // Mapa base al iniciar: OSM Standard
  if (map.hasLayer(BASES.esri)) map.removeLayer(BASES.esri);
  map.addLayer(BASES.osm);

  var CLASES = [
    { hasta: 1967, nombre: '1965 – 1967', color: '#30123b' },
    { hasta: 1977, nombre: '1968 – 1977', color: '#28bceb' },
    { hasta: 1998, nombre: '1978 – 1998', color: '#a4fc3c' },
    { hasta: 2014, nombre: '1999 – 2014', color: '#fb7e21' },
    { hasta: 9999, nombre: '2015 – 2027', color: '#7a0403' }
  ];
  function claseDe(a) { for (var i = 0; i < CLASES.length; i++) if (a <= CLASES[i].hasta) return CLASES[i]; return CLASES[4]; }
  function limpiar(v) { return (v === null || v === undefined) ? '' : String(v).replace(/\s+/g, ' ').trim(); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v, d) { var n = Number(v); return (v === null || v === '' || isNaN(n)) ? '' : n.toLocaleString('es-HN', { maximumFractionDigits: d || 0 }); }
  function foto(p) { return p.foto ? String(p.foto).trim().replace(/^fotos\//, 'Fotos_UNAH_CU/') : ''; }

  // ---------- Íconos (SVG sencillos) ----------
  var I = {
    edif: '<svg viewBox="0 0 24 24"><path d="M4 21V5l8-3 8 3v16h-6v-5h-4v5H4zm4-12h2V7H8v2zm6 0h2V7h-2v2zm-6 4h2v-2H8v2zm6 0h2v-2h-2v2z"/></svg>',
    orto: '<svg viewBox="0 0 24 24"><path d="M3 5h18v14H3V5zm2 2v8l4-4 3 3 4-5 3 4V7H5z"/></svg>',
    lim: '<svg viewBox="0 0 24 24"><path d="M4 4h4v2H6v2H4V4zm12 0h4v4h-2V6h-2V4zM4 16h2v2h2v2H4v-4zm14 2v-2h2v4h-4v-2h2zM10 4h4v2h-4V4zm0 14h4v2h-4v-2zM4 10h2v4H4v-4zm14 0h2v4h-2v-4z"/></svg>',
    vias: '<svg viewBox="0 0 24 24"><path d="M9 3h2v4H9V3zm4 0h2v4h-2V3zM5 21 9 9h2l-1 12H5zm9 0-1-12h2l4 12h-5z"/></svg>',
    lupa: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>',
    cubo: '<svg viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5zm0 2.3L5.3 8 12 11.7 18.7 8 12 4.3zM5 9.7v6.1l6 3.4v-6.1L5 9.7zm14 0-6 3.4v6.1l6-3.4V9.7z"/></svg>',
    campus: '<svg viewBox="0 0 24 24"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 4v-4h2v6h-6v-2h4z"/></svg>',
    capas: '<svg viewBox="0 0 24 24"><path d="m12 3 10 5-10 5L2 8l10-5zm-7.8 8.9L12 15.8l7.8-3.9L22 13l-10 5-10-5 2.2-1.1zm0 4L12 19.8l7.8-3.9L22 17l-10 5-10-5 2.2-1.1z"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5z"/></svg>'
  };

  // ---------- Datos para el resumen ----------
  var feats = json_Edificos_CU_1965_2027_6.features;
  var areaTotal = feats.reduce(function (s, f) { return s + (Number(f.properties.area_m2) || 0); }, 0);

  // ---------- Encabezado ----------
  var cab = document.createElement('header');
  cab.id = 'gp-cabecera';
  cab.innerHTML =
    '<button id="gp-menu" title="Capas y edificios">' + I.capas + '</button>' +
    '<div class="gp-marca">' +
      '<img src="custom_code/logos/sello-unah.png" alt="UNAH" class="gp-sello">' +
      '<div class="gp-nombre"><span class="gp-atlas">ATLAS <b>HISTÓRICO</b></span>' +
      '<span class="gp-sub">Infraestructura de Ciudad Universitaria · UNAH</span></div>' +
      '<span class="gp-pastilla">1965 – 2027</span>' +
    '</div>' +
    '<div class="gp-buscar">' + I.lupa +
      '<input id="gp-buscar" type="search" placeholder="Buscar edificio por código, nombre o facultad…" autocomplete="off">' +
      '<div id="gp-resultados"></div>' +
    '</div>' +
    '<nav class="gp-acciones">' +
      '<a class="gp-pildora amarilla" href="mapa3d.html">' + I.cubo + '<span>Vista 3D</span></a>' +
      '<button class="gp-pildora" id="gp-campus">' + I.campus + '<span>Campus</span></button>' +
    '</nav>' +
    '<div class="gp-logos">' +
      '<img src="custom_code/logos/faces.png" alt="Facultad de Ciencias Espaciales" title="Facultad de Ciencias Espaciales">' +
      '<img src="custom_code/logos/ctig.png" alt="Ciencia y Tecnologías de la Información Geográfica" title="Carrera de Ciencia y Tecnologías de la Información Geográfica">' +
    '</div>';
  document.body.appendChild(cab);

  // ---------- Panel izquierdo ----------
  var lat = document.createElement('aside');
  lat.id = 'gp-lateral';
  var htmlClases = CLASES.map(function (c) {
    return '<li><i style="background:' + c.color + '"></i>' + c.nombre + '</li>';
  }).join('');
  lat.innerHTML =
    '<section class="gp-resumen">' +
      '<span class="gp-eti">BIENVENIDO AL ATLAS</span>' +
      '<h2>Crecimiento de Ciudad Universitaria</h2>' +
      '<div class="gp-cifras">' +
        '<div><b>' + feats.length + '</b><span>Edificios</span></div>' +
        '<div><b>' + (ANIO_FIN - ANIO_INICIO) + '</b><span>Años</span></div>' +
        '<div><b>' + Math.round(areaTotal / 1000) + 'k</b><span>m² construidos</span></div>' +
      '</div>' +
    '</section>' +

    '<h3 class="gp-titulo"><i></i>Capas del mapa</h3>' +
    '<label class="gp-capa"><span class="gp-ico verde">' + I.edif + '</span>' +
      '<span class="gp-txt"><b>Edificios</b><small>Por año de construcción</small></span>' +
      '<input type="checkbox" data-capa="edif" checked><span class="gp-switch"></span></label>' +
    '<ul class="gp-leyenda">' + htmlClases + '</ul>' +
    (ORTO ? '<label class="gp-capa"><span class="gp-ico celeste">' + I.orto + '</span>' +
      '<span class="gp-txt"><b>Ortofoto</b><small>Vuelo de dron · nov. 2026</small></span>' +
      '<input type="checkbox" data-capa="orto" checked><span class="gp-switch"></span></label>' : '') +
    '<label class="gp-capa"><span class="gp-ico morado">' + I.lim + '</span>' +
      '<span class="gp-txt"><b>Límite de CU</b><small>Perímetro de Ciudad Universitaria</small></span>' +
      '<input type="checkbox" data-capa="lim" checked><span class="gp-switch"></span></label>' +
    '<label class="gp-capa"><span class="gp-ico gris">' + I.vias + '</span>' +
      '<span class="gp-txt"><b>Vías</b><small>Calles internas del campus</small></span>' +
      '<input type="checkbox" data-capa="vias" checked><span class="gp-switch"></span></label>' +

    '<h3 class="gp-titulo"><i></i>Mapa base</h3>' +
    '<div class="gp-bases">' +
      '<button data-base="esri">ESRI Gris claro</button>' +
      '<button data-base="osm" class="activo">OSM Standard</button>' +
      '<button data-base="hot">OSM Humanitario</button>' +
      '<button data-base="fr">OSM Francia</button>' +
      '<button data-base="ninguno" class="ancho">Sin mapa base</button>' +
    '</div>' +

    '<h3 class="gp-titulo"><i></i>Edificios <span class="gp-cuenta" id="gp-cuenta">' + feats.length + '</span></h3>' +
    '<div id="gp-lista"></div>' +

    '<p class="gp-creditos">Departamento de Ciencia y Tecnologías de la Información Geográfica<br>UNAH</p>';
  document.body.appendChild(lat);

  // ---------- Ficha derecha ----------
  var ficha = document.createElement('aside');
  ficha.id = 'gp-ficha';
  document.body.appendChild(ficha);

  // ---------- Línea de tiempo ----------
  var ctrl = L.control({ position: 'bottomleft' });
  ctrl.onAdd = function () {
    var d = L.DomUtil.create('div', 'linea-tiempo');
    d.innerHTML =
      '<div class="lt-fila"><button id="lt-play" title="Animar">&#9654;</button>' +
      '<div class="lt-pista"><input type="range" id="lt-anio" min="' + ANIO_INICIO + '" max="' + ANIO_FIN + '" step="1" value="' + ANIO_FIN + '" aria-label="Año">' +
      '<div id="lt-marcas"></div></div><b id="lt-txt">' + ANIO_FIN + '</b></div>' +
      '<small id="lt-cuenta"></small>';
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.disableScrollPropagation(d);
    return d;
  };
  ctrl.addTo(map);

  // ---------- Capas de edificios: clic abre la ficha ----------
  var todos = [];
  EDIF.eachLayer(function (l) {
    todos.push(l);
    l.unbindPopup();
    l.on('click', function () { abrirFicha(l); });
  });
  todos.sort(function (a, b) {
    return (a.feature.properties.anio_const - b.feature.properties.anio_const) ||
      limpiar(a.feature.properties.codigo).localeCompare(limpiar(b.feature.properties.codigo));
  });

  // Lista de edificios
  var lista = document.getElementById('gp-lista');
  lista.innerHTML = todos.map(function (l, i) {
    var p = l.feature.properties, c = claseDe(Math.round(p.anio_const));
    return '<button class="gp-item" data-i="' + i + '" data-anio="' + Math.round(p.anio_const) + '">' +
      '<span class="gp-punto" style="background:' + c.color + '"></span>' +
      '<span class="gp-item-txt"><b>' + esc(limpiar(p.nombre) || limpiar(p.codigo)) + '</b>' +
      '<small>' + esc(limpiar(p.facultad) || limpiar(p.tipo)) + '</small></span>' +
      '<span class="gp-chip">' + esc(limpiar(p.codigo)) + '</span></button>';
  }).join('');
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('.gp-item'); if (!b) return;
    irA(todos[Number(b.dataset.i)]);
  });

  // ---------- Ficha ----------
  var seleccion = null;
  function marcar(l) {
    if (seleccion) EDIF.resetStyle(seleccion);
    seleccion = l;
    if (l) { l.setStyle({ color: '#ffb81c', weight: 5 }); l.bringToFront(); }
  }
  function abrirFicha(l) {
    var p = l.feature.properties, anio = Math.round(p.anio_const), c = claseDe(anio);
    var f = foto(p);
    var filas = [
      ['Tipo', p.tipo], ['Período histórico', p.Period_his], ['Etapa de expansión', p.Etap_expan],
      ['Estado', p.Esta_Conse], ['Constructora', p.Constructo], ['Cambios', p.Cambios]
    ].filter(function (r) { return limpiar(r[1]) && limpiar(r[1]).toUpperCase() !== 'NULL'; });
    ficha.innerHTML =
      '<div class="gp-ficha-cab">' +
        '<button class="gp-cerrar" title="Cerrar">' + I.cerrar + '</button>' +
        '<span class="gp-eti">FICHA DEL EDIFICIO</span>' +
        '<div class="gp-chips"><span class="gp-chip amarillo">' + esc(limpiar(p.codigo)) + '</span>' +
        '<span class="gp-chip" style="background:' + c.color + ';color:' + (['#a4fc3c', '#28bceb'].indexOf(c.color) >= 0 ? '#1f3870' : '#fff') + '">' + c.nombre + '</span></div>' +
        '<h2>' + esc(limpiar(p.nombre) || limpiar(p.codigo)) + '</h2>' +
        '<p>' + esc(limpiar(p.facultad) && limpiar(p.facultad).toUpperCase() !== 'NULL' ? limpiar(p.facultad) : 'Uso universitario') + '</p>' +
      '</div>' +
      (f ? '<figure class="gp-foto"><img src="' + esc(f) + '" alt="Fotografía de ' + esc(limpiar(p.nombre)) + '" onerror="this.parentNode.remove()">' +
        '<figcaption>Antes y ahora</figcaption></figure>' : '') +
      '<div class="gp-cuadros">' +
        '<div><span>Año</span><b>' + anio + '</b></div>' +
        '<div><span>Área</span><b>' + (num(p.area_m2) || '—') + '<small> m²</small></b></div>' +
        '<div><span>Pisos</span><b>' + (num(p.pisos) || '—') + '</b></div>' +
        '<div><span>Altura</span><b>' + (num(p.altura_m, 1) || '—') + '<small> m</small></b></div>' +
      '</div>' +
      '<dl class="gp-datos">' + filas.map(function (r) {
        return '<div><dt>' + r[0] + '</dt><dd>' + esc(limpiar(r[1])) + '</dd></div>';
      }).join('') + '</dl>' +
      (limpiar(p.Fuente_Doc) ? '<p class="gp-fuente">Fuente: ' + esc(limpiar(p.Fuente_Doc)) + '</p>' : '');
    ficha.querySelector('.gp-cerrar').addEventListener('click', cerrarFicha);
    document.body.classList.add('gp-ficha-abierta');
    marcar(l);
    refrescar();
  }
  function cerrarFicha() {
    document.body.classList.remove('gp-ficha-abierta');
    marcar(null);
    refrescar();
  }
  function irA(l) {
    var a = Math.round(l.feature.properties.anio_const);
    if (a > Number(slider.value)) { slider.value = ANIO_FIN; aplicarAnio(); }
    abrirFicha(l);
    setTimeout(function () { map.flyToBounds(l.getBounds(), { maxZoom: 18, duration: .8 }); }, 330);
    if (window.innerWidth < 900) document.body.classList.remove('gp-lateral-abierto');
  }
  function refrescar() { setTimeout(function () { map.invalidateSize(); }, 320); }

  // ---------- Búsqueda ----------
  var caja = document.getElementById('gp-buscar'), res = document.getElementById('gp-resultados');
  function buscar() {
    var q = caja.value.trim().toLowerCase();
    if (!q) { res.innerHTML = ''; res.classList.remove('visible'); return; }
    var hits = todos.filter(function (l) {
      var p = l.feature.properties;
      return (limpiar(p.codigo) + ' ' + limpiar(p.nombre) + ' ' + limpiar(p.facultad)).toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
    res.innerHTML = hits.length ? hits.map(function (l) {
      var p = l.feature.properties;
      return '<button data-i="' + todos.indexOf(l) + '"><span class="gp-chip">' + esc(limpiar(p.codigo)) + '</span>' +
        esc(limpiar(p.nombre)) + '</button>';
    }).join('') : '<div class="gp-nada">Sin resultados</div>';
    res.classList.add('visible');
  }
  caja.addEventListener('input', buscar);
  caja.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var b = res.querySelector('button'); if (b) b.click(); }
  });
  res.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    irA(todos[Number(b.dataset.i)]);
    caja.value = ''; res.classList.remove('visible');
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.gp-buscar')) res.classList.remove('visible'); });

  // ---------- Capas y mapas base ----------
  lat.querySelectorAll('input[data-capa]').forEach(function (chk) {
    chk.addEventListener('change', function () {
      var capa = { edif: EDIF, orto: ORTO, lim: LIM, vias: VIAS }[chk.dataset.capa];
      if (!capa) return;
      if (chk.checked) map.addLayer(capa); else map.removeLayer(capa);
    });
  });
  lat.querySelectorAll('.gp-bases button').forEach(function (b) {
    b.addEventListener('click', function () {
      Object.keys(BASES).forEach(function (k) { if (BASES[k] && map.hasLayer(BASES[k])) map.removeLayer(BASES[k]); });
      if (BASES[b.dataset.base]) map.addLayer(BASES[b.dataset.base]);
      lat.querySelectorAll('.gp-bases button').forEach(function (x) { x.classList.toggle('activo', x === b); });
    });
  });

  document.getElementById('gp-campus').addEventListener('click', function () {
    map.flyToBounds(LIM.getBounds(), { padding: [30, 30], duration: .8 });
  });
  document.getElementById('gp-menu').addEventListener('click', function () {
    document.body.classList.toggle('gp-lateral-abierto'); refrescar();
  });

  // ---------- Línea de tiempo ----------
  var slider = document.getElementById('lt-anio');
  var marcas = document.getElementById('lt-marcas'), vistos = {};
  todos.forEach(function (l) {
    var a = Math.round(l.feature.properties.anio_const);
    if (vistos[a]) return; vistos[a] = 1;
    marcas.insertAdjacentHTML('beforeend', '<i style="left:' + ((a - ANIO_INICIO) / (ANIO_FIN - ANIO_INICIO) * 100) + '%" title="' + a + '"></i>');
  });
  function aplicarAnio() {
    var a = Number(slider.value), n = 0;
    todos.forEach(function (l) {
      var v = Math.round(l.feature.properties.anio_const) <= a;
      if (v) n++;
      if (v && !EDIF.hasLayer(l)) EDIF.addLayer(l);
      if (!v && EDIF.hasLayer(l)) { if (l === seleccion) cerrarFicha(); EDIF.removeLayer(l); }
    });
    document.getElementById('lt-txt').textContent = a;
    document.getElementById('lt-cuenta').textContent = n + (n === 1 ? ' edificio construido' : ' edificios construidos') + ' hasta ' + a;
    document.getElementById('gp-cuenta').textContent = n;
    lista.querySelectorAll('.gp-item').forEach(function (b) { b.classList.toggle('futuro', Number(b.dataset.anio) > a); });
    if (typeof resetLabels === 'function') resetLabels([EDIF]);
  }
  slider.addEventListener('input', aplicarAnio);
  var timer = null, play = document.getElementById('lt-play');
  function parar() { clearInterval(timer); timer = null; play.innerHTML = '&#9654;'; }
  play.addEventListener('click', function () {
    if (timer) return parar();
    if (Number(slider.value) >= ANIO_FIN) slider.value = ANIO_INICIO;
    play.innerHTML = '&#10074;&#10074;';
    aplicarAnio();
    timer = setInterval(function () {
      slider.value = Number(slider.value) + 1; aplicarAnio();
      if (Number(slider.value) >= ANIO_FIN) parar();
    }, 300);
  });
  aplicarAnio();

  // Panel izquierdo abierto en computadora, cerrado en celular
  if (window.innerWidth >= 900) document.body.classList.add('gp-lateral-abierto');
  document.body.classList.add('gp-listo');
  refrescar();
})();
