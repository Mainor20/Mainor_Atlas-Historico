/* =====================================================================
   GEOPORTAL · ATLAS HISTÓRICO · MAPA 3D (MapLibre)
   Mismo diseño que el mapa 2D: encabezado, panel de capas, ficha y línea de tiempo.
   ===================================================================== */
(function () {
  var ANIO_INICIO = 1965, ANIO_FIN = 2027;
  var EDIF = json_Edificos_CU_1965_2027_6;
  var feats = EDIF.features;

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

  // Altura de cada edificio: altura_m; si falta o es imposible, pisos x 3.5
  feats.forEach(function (f, i) {
    var p = f.properties, h = Number(p.altura_m);
    if (!h || h > 200) h = (Number(p.pisos) || 1) * 3.5;
    p._altura = h; p._anio = Math.round(Number(p.anio_const)); p._id = i;
  });
  function centro(g) {
    var r = g.type === 'MultiPolygon' ? g.coordinates[0][0] : g.coordinates[0], x = 0, y = 0, n = r.length - 1 || 1;
    for (var i = 0; i < n; i++) { x += r[i][0]; y += r[i][1]; }
    return [x / n, y / n];
  }
  function caja(g) {
    var c = [180, 90, -180, -90];
    JSON.stringify(g.coordinates).replace(/\[(-?[\d.]+),(-?[\d.]+)\]/g, function (m, x, y) {
      x = +x; y = +y; if (x < c[0]) c[0] = x; if (y < c[1]) c[1] = y; if (x > c[2]) c[2] = x; if (y > c[3]) c[3] = y;
    });
    return [[c[0], c[1]], [c[2], c[3]]];
  }
  var limiteCaja = caja(json_Limite_cu_5.features[0].geometry);
  var areaTotal = feats.reduce(function (s, f) { return s + (Number(f.properties.area_m2) || 0); }, 0);

  // ---------- Íconos ----------
  var I = {
    edif: '<svg viewBox="0 0 24 24"><path d="M4 21V5l8-3 8 3v16h-6v-5h-4v5H4zm4-12h2V7H8v2zm6 0h2V7h-2v2zm-6 4h2v-2H8v2zm6 0h2v-2h-2v2z"/></svg>',
    orto: '<svg viewBox="0 0 24 24"><path d="M3 5h18v14H3V5zm2 2v8l4-4 3 3 4-5 3 4V7H5z"/></svg>',
    lim: '<svg viewBox="0 0 24 24"><path d="M4 4h4v2H6v2H4V4zm12 0h4v4h-2V6h-2V4zM4 16h2v2h2v2H4v-4zm14 2v-2h2v4h-4v-2h2zM10 4h4v2h-4V4zm0 14h4v2h-4v-2zM4 10h2v4H4v-4zm14 0h2v4h-2v-4z"/></svg>',
    vias: '<svg viewBox="0 0 24 24"><path d="M9 3h2v4H9V3zm4 0h2v4h-2V3zM5 21 9 9h2l-1 12H5zm9 0-1-12h2l4 12h-5z"/></svg>',
    eti: '<svg viewBox="0 0 24 24"><path d="M3 5h18v4H3V5zm0 6h12v4H3v-4zm0 6h8v3H3v-3z"/></svg>',
    lupa: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>',
    mapa: '<svg viewBox="0 0 24 24"><path d="m15 4 6 2v14l-6-2-6 2-6-2V4l6 2 6-2zm-1 2.2-4 1.3v10.3l4-1.3V6.2z"/></svg>',
    vista: '<svg viewBox="0 0 24 24"><path d="M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>',
    campus: '<svg viewBox="0 0 24 24"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 4v-4h2v6h-6v-2h4z"/></svg>',
    capas: '<svg viewBox="0 0 24 24"><path d="m12 3 10 5-10 5L2 8l10-5zm-7.8 8.9L12 15.8l7.8-3.9L22 13l-10 5-10-5 2.2-1.1zm0 4L12 19.8l7.8-3.9L22 17l-10 5-10-5 2.2-1.1z"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5z"/></svg>'
  };

  // ---------- Encabezado ----------
  var cab = document.createElement('header');
  cab.id = 'gp-cabecera';
  cab.innerHTML =
    '<button id="gp-menu" title="Capas y edificios">' + I.capas + '</button>' +
    '<div class="gp-marca">' +
      '<img src="custom_code/logos/sello-unah.png" alt="UNAH" class="gp-sello">' +
      '<div class="gp-nombre"><span class="gp-atlas">ATLAS <b>HISTÓRICO</b></span>' +
      '<span class="gp-sub">Infraestructura de Ciudad Universitaria · Vista 3D</span></div>' +
      '<span class="gp-pastilla">1965 – 2027</span>' +
    '</div>' +
    '<div class="gp-buscar">' + I.lupa +
      '<input id="gp-buscar" type="search" placeholder="Buscar edificio por código, nombre o facultad…" autocomplete="off">' +
      '<div id="gp-resultados"></div>' +
    '</div>' +
    '<nav class="gp-acciones">' +
      '<a class="gp-pildora amarilla" href="index.html">' + I.mapa + '<span>Mapa 2D</span></a>' +
      '<button class="gp-pildora" id="gp-vista">' + I.vista + '<span>Vista desde arriba</span></button>' +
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
  function capaHtml(id, ico, color, titulo, sub) {
    return '<label class="gp-capa"><span class="gp-ico ' + color + '">' + ico + '</span>' +
      '<span class="gp-txt"><b>' + titulo + '</b><small>' + sub + '</small></span>' +
      '<input type="checkbox" data-capa="' + id + '" checked><span class="gp-switch"></span></label>';
  }
  lat.innerHTML =
    '<section class="gp-resumen">' +
      '<span class="gp-eti">BIENVENIDO AL ATLAS · 3D</span>' +
      '<h2>Crecimiento de Ciudad Universitaria</h2>' +
      '<div class="gp-cifras">' +
        '<div><b>' + feats.length + '</b><span>Edificios</span></div>' +
        '<div><b>' + (ANIO_FIN - ANIO_INICIO) + '</b><span>Años</span></div>' +
        '<div><b>' + Math.round(areaTotal / 1000) + 'k</b><span>m² construidos</span></div>' +
      '</div>' +
    '</section>' +
    '<h3 class="gp-titulo"><i></i>Capas del mapa</h3>' +
    capaHtml('edificios', I.edif, 'verde', 'Edificios 3D', 'Volumen según su altura') +
    '<ul class="gp-leyenda">' + CLASES.map(function (c) { return '<li><i style="background:' + c.color + '"></i>' + c.nombre + '</li>'; }).join('') + '</ul>' +
    capaHtml('etiquetas', I.eti, 'gris', 'Códigos', 'Nombre o código de cada edificio') +
    capaHtml('orto', I.orto, 'celeste', 'Ortofoto', 'Vuelo de dron · nov. 2026') +
    capaHtml('limite', I.lim, 'morado', 'Límite de CU', 'Perímetro de Ciudad Universitaria') +
    capaHtml('vias', I.vias, 'gris', 'Vías', 'Calles internas del campus') +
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

  var ficha = document.createElement('aside');
  ficha.id = 'gp-ficha';
  document.body.appendChild(ficha);

  // ---------- Mapa ----------
  var BASES = {
    esri: { tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'], maxzoom: 16, attribution: 'Mapa base © Esri, HERE, Garmin, © OpenStreetMap' },
    osm: { tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], maxzoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' },
    hot: { tiles: ['https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png'], maxzoom: 19, attribution: '© OpenStreetMap contributors, OSM France' },
    fr: { tiles: ['https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png'], maxzoom: 19, attribution: '© OpenStreetMap contributors, OSM France' }
  };
  var fuentes = {}, capas = [];
  Object.keys(BASES).forEach(function (k) {
    var b = BASES[k];
    fuentes[k] = { type: 'raster', tileSize: 256, tiles: b.tiles, maxzoom: b.maxzoom, attribution: b.attribution + ' · QGIS' };
    capas.push({ id: k, type: 'raster', source: k, layout: { visibility: k === 'osm' ? 'visible' : 'none' } }); // OSM Standard al iniciar
  });
  var urlOrto = location.href.replace(/[^\/]*([?#].*)?$/, '') + 'ortofoto/{z}/{x}/{y}.png';
  fuentes.orto = { type: 'raster', tileSize: 256, tiles: [urlOrto], minzoom: 15, maxzoom: 19,
                   bounds: [-87.1760, 14.0770, -87.1560, 14.0930], attribution: 'Ortofoto CU, noviembre 2026' };
  capas.push({ id: 'orto', type: 'raster', source: 'orto' });

  var map = new maplibregl.Map({
    container: 'map',
    style: { version: 8, sources: fuentes, layers: capas },
    bounds: limiteCaja, fitBoundsOptions: { padding: 40 },
    pitch: 0, bearing: 0, maxPitch: 75, minZoom: 13, maxZoom: 20 // empieza plano, como el 2D
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');

  var colorPorAnio = ['case'];
  CLASES.forEach(function (c, i) { if (i < CLASES.length - 1) colorPorAnio.push(['<=', ['get', '_anio'], c.hasta], c.color); });
  colorPorAnio.push(CLASES[4].color);
  var seleccion = -1;
  function pintar() {
    if (map.getLayer('edificios')) map.setPaintProperty('edificios', 'fill-extrusion-color',
      ['case', ['==', ['get', '_id'], seleccion], '#ffb81c', colorPorAnio]);
  }

  map.on('load', function () {
    map.addSource('limite', { type: 'geojson', data: json_Limite_cu_5 });
    map.addSource('vias', { type: 'geojson', data: json_Vias_CU_4 });
    map.addSource('edificios', { type: 'geojson', data: EDIF });
    map.addLayer({ id: 'limite', type: 'line', source: 'limite', paint: { 'line-color': '#ffb81c', 'line-width': 3 } });
    map.addLayer({ id: 'vias', type: 'line', source: 'vias', paint: { 'line-color': '#ffffff', 'line-opacity': .6, 'line-width': 3 } });
    map.addLayer({ id: 'edificios', type: 'fill-extrusion', source: 'edificios',
      paint: { 'fill-extrusion-color': colorPorAnio, 'fill-extrusion-height': ['*', ['get', '_altura'], 0], 'fill-extrusion-opacity': .93 } });
    crearEtiquetas();
    aplicarAnio();
    animarEntrada();
  });
  // ---------- Animación de entrada: el mapa se inclina y los edificios crecen ----------
  function animarEntrada() {
    var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducir) {
      map.jumpTo({ pitch: 55, bearing: -15 });
      map.setPaintProperty('edificios', 'fill-extrusion-height', ['get', '_altura']);
      return;
    }
    setTimeout(function () {
      map.easeTo({ pitch: 55, bearing: -15, duration: 2800, easing: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; } });
      var inicio = null, DURACION = 2200;
      function paso(ahora) {
        if (inicio === null) inicio = ahora;
        var t = Math.min(1, (ahora - inicio) / DURACION);
        var f = 1 - Math.pow(1 - t, 3); // arranca rápido y frena suave
        map.setPaintProperty('edificios', 'fill-extrusion-height', t < 1 ? ['*', ['get', '_altura'], f] : ['get', '_altura']);
        if (t < 1) requestAnimationFrame(paso);
      }
      setTimeout(function () { requestAnimationFrame(paso); }, 500);
    }, 400);
  }

  map.on('click', 'edificios', function (e) { abrirFicha(feats[e.features[0].properties._id]); });
  map.on('mouseenter', 'edificios', function () { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'edificios', function () { map.getCanvas().style.cursor = ''; });

  // ---------- Etiquetas ----------
  var etiquetas = [], verEtiquetas = true, verEdificios = true;
  function crearEtiquetas() {
    feats.forEach(function (f) {
      if (!f.properties.codigo) return;
      var el = document.createElement('div');
      el.className = 'etiqueta3d';
      el.textContent = limpiar(f.properties.codigo);
      new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -4] }).setLngLat(centro(f.geometry)).addTo(map);
      etiquetas.push({ el: el, anio: f.properties._anio });
    });
  }
  function actualizarEtiquetas() {
    var ver = verEdificios && verEtiquetas && map.getZoom() >= 15;
    var a = Number(slider.value);
    etiquetas.forEach(function (t) { t.el.style.display = (ver && t.anio <= a) ? '' : 'none'; });
  }
  map.on('zoomend', actualizarEtiquetas);

  // ---------- Lista ----------
  var orden = feats.slice().sort(function (a, b) {
    return (a.properties._anio - b.properties._anio) || limpiar(a.properties.codigo).localeCompare(limpiar(b.properties.codigo));
  });
  var lista = document.getElementById('gp-lista');
  lista.innerHTML = orden.map(function (f) {
    var p = f.properties, c = claseDe(p._anio);
    return '<button class="gp-item" data-id="' + p._id + '" data-anio="' + p._anio + '">' +
      '<span class="gp-punto" style="background:' + c.color + '"></span>' +
      '<span class="gp-item-txt"><b>' + esc(limpiar(p.nombre) || limpiar(p.codigo)) + '</b>' +
      '<small>' + esc(limpiar(p.facultad) || limpiar(p.tipo)) + '</small></span>' +
      '<span class="gp-chip">' + esc(limpiar(p.codigo)) + '</span></button>';
  }).join('');
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('.gp-item'); if (b) irA(feats[Number(b.dataset.id)]);
  });

  // ---------- Ficha ----------
  function abrirFicha(f) {
    var p = f.properties, c = claseDe(p._anio), fo = foto(p);
    var filas = [
      ['Tipo', p.tipo], ['Período histórico', p.Period_his], ['Etapa de expansión', p.Etap_expan],
      ['Estado', p.Esta_Conse], ['Constructora', p.Constructo], ['Cambios', p.Cambios]
    ].filter(function (r) { return limpiar(r[1]) && limpiar(r[1]).toUpperCase() !== 'NULL'; });
    ficha.innerHTML =
      '<div class="gp-ficha-cab"><button class="gp-cerrar" title="Cerrar">' + I.cerrar + '</button>' +
        '<span class="gp-eti">FICHA DEL EDIFICIO</span>' +
        '<div class="gp-chips"><span class="gp-chip amarillo">' + esc(limpiar(p.codigo)) + '</span>' +
        '<span class="gp-chip" style="background:' + c.color + ';color:' + (['#a4fc3c', '#28bceb'].indexOf(c.color) >= 0 ? '#1f3870' : '#fff') + '">' + c.nombre + '</span></div>' +
        '<h2>' + esc(limpiar(p.nombre) || limpiar(p.codigo)) + '</h2>' +
        '<p>' + esc(limpiar(p.facultad) && limpiar(p.facultad).toUpperCase() !== 'NULL' ? limpiar(p.facultad) : 'Uso universitario') + '</p></div>' +
      (fo ? '<figure class="gp-foto"><img src="' + esc(fo) + '" alt="Fotografía de ' + esc(limpiar(p.nombre)) + '" onerror="this.parentNode.remove()">' +
        '<figcaption>Antes y ahora</figcaption></figure>' : '') +
      '<div class="gp-cuadros">' +
        '<div><span>Año</span><b>' + p._anio + '</b></div>' +
        '<div><span>Área</span><b>' + (num(p.area_m2) || '—') + '<small> m²</small></b></div>' +
        '<div><span>Pisos</span><b>' + (num(p.pisos) || '—') + '</b></div>' +
        '<div><span>Altura</span><b>' + (num(p.altura_m, 1) || '—') + '<small> m</small></b></div>' +
      '</div>' +
      '<dl class="gp-datos">' + filas.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(limpiar(r[1])) + '</dd></div>'; }).join('') + '</dl>' +
      (limpiar(p.Fuente_Doc) ? '<p class="gp-fuente">Fuente: ' + esc(limpiar(p.Fuente_Doc)) + '</p>' : '');
    ficha.querySelector('.gp-cerrar').addEventListener('click', cerrarFicha);
    document.body.classList.add('gp-ficha-abierta');
    seleccion = p._id; pintar(); refrescar();
  }
  function cerrarFicha() {
    document.body.classList.remove('gp-ficha-abierta');
    seleccion = -1; pintar(); refrescar();
  }
  function irA(f) {
    if (f.properties._anio > Number(slider.value)) { slider.value = ANIO_FIN; aplicarAnio(); }
    abrirFicha(f);
    setTimeout(function () { map.flyTo({ center: centro(f.geometry), zoom: 17.5, duration: 1000 }); }, 330);
    if (window.innerWidth < 900) document.body.classList.remove('gp-lateral-abierto');
  }
  function refrescar() { setTimeout(function () { map.resize(); }, 320); }

  // ---------- Búsqueda ----------
  var cajaB = document.getElementById('gp-buscar'), res = document.getElementById('gp-resultados');
  cajaB.addEventListener('input', function () {
    var q = cajaB.value.trim().toLowerCase();
    if (!q) { res.classList.remove('visible'); return; }
    var hits = orden.filter(function (f) {
      var p = f.properties;
      return (limpiar(p.codigo) + ' ' + limpiar(p.nombre) + ' ' + limpiar(p.facultad)).toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
    res.innerHTML = hits.length ? hits.map(function (f) {
      return '<button data-id="' + f.properties._id + '"><span class="gp-chip">' + esc(limpiar(f.properties.codigo)) + '</span>' + esc(limpiar(f.properties.nombre)) + '</button>';
    }).join('') : '<div class="gp-nada">Sin resultados</div>';
    res.classList.add('visible');
  });
  cajaB.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = res.querySelector('button'); if (b) b.click(); } });
  res.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    irA(feats[Number(b.dataset.id)]); cajaB.value = ''; res.classList.remove('visible');
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.gp-buscar')) res.classList.remove('visible'); });

  // ---------- Capas y mapas base ----------
  lat.querySelectorAll('input[data-capa]').forEach(function (chk) {
    chk.addEventListener('change', function () {
      var id = chk.dataset.capa;
      if (id === 'etiquetas') { verEtiquetas = chk.checked; actualizarEtiquetas(); return; }
      if (id === 'edificios') { verEdificios = chk.checked; actualizarEtiquetas(); }
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', chk.checked ? 'visible' : 'none');
    });
  });
  lat.querySelectorAll('.gp-bases button').forEach(function (b) {
    b.addEventListener('click', function () {
      Object.keys(BASES).forEach(function (k) { map.setLayoutProperty(k, 'visibility', b.dataset.base === k ? 'visible' : 'none'); });
      lat.querySelectorAll('.gp-bases button').forEach(function (x) { x.classList.toggle('activo', x === b); });
    });
  });
  document.getElementById('gp-campus').addEventListener('click', function () {
    map.fitBounds(limiteCaja, { padding: 40, pitch: map.getPitch(), duration: 900 });
  });
  var btnVista = document.getElementById('gp-vista');
  btnVista.addEventListener('click', function () {
    var plano = map.getPitch() < 5;
    map.easeTo({ pitch: plano ? 55 : 0, bearing: plano ? -15 : 0, duration: 900 });
    btnVista.querySelector('span').textContent = plano ? 'Vista desde arriba' : 'Vista inclinada';
  });
  document.getElementById('gp-menu').addEventListener('click', function () {
    document.body.classList.toggle('gp-lateral-abierto'); refrescar();
  });

  // ---------- Línea de tiempo ----------
  var lt = document.createElement('div');
  lt.className = 'linea-tiempo gp-lt3d';
  lt.innerHTML =
    '<div class="lt-fila"><button id="lt-play" title="Animar">&#9654;</button>' +
    '<div class="lt-pista"><input type="range" id="lt-anio" min="' + ANIO_INICIO + '" max="' + ANIO_FIN + '" step="1" value="' + ANIO_FIN + '" aria-label="Año">' +
    '<div id="lt-marcas"></div></div><b id="lt-txt">' + ANIO_FIN + '</b></div><small id="lt-cuenta"></small>';
  document.getElementById('map').appendChild(lt);
  var slider = document.getElementById('lt-anio');
  var vistos = {}, marcas = document.getElementById('lt-marcas');
  feats.forEach(function (f) {
    var a = f.properties._anio; if (vistos[a]) return; vistos[a] = 1;
    marcas.insertAdjacentHTML('beforeend', '<i style="left:' + ((a - ANIO_INICIO) / (ANIO_FIN - ANIO_INICIO) * 100) + '%" title="' + a + '"></i>');
  });
  function aplicarAnio() {
    var a = Number(slider.value);
    var n = feats.filter(function (f) { return f.properties._anio <= a; }).length;
    if (map.getLayer('edificios')) map.setFilter('edificios', ['<=', ['get', '_anio'], a]);
    if (seleccion >= 0 && feats[seleccion].properties._anio > a) cerrarFicha();
    document.getElementById('lt-txt').textContent = a;
    document.getElementById('lt-cuenta').textContent = n + (n === 1 ? ' edificio construido' : ' edificios construidos') + ' hasta ' + a;
    document.getElementById('gp-cuenta').textContent = n;
    lista.querySelectorAll('.gp-item').forEach(function (b) { b.classList.toggle('futuro', Number(b.dataset.anio) > a); });
    actualizarEtiquetas();
  }
  slider.addEventListener('input', aplicarAnio);
  var timer = null, play = document.getElementById('lt-play');
  function parar() { clearInterval(timer); timer = null; play.innerHTML = '&#9654;'; }
  play.addEventListener('click', function () {
    if (timer) return parar();
    if (Number(slider.value) >= ANIO_FIN) slider.value = ANIO_INICIO;
    play.innerHTML = '&#10074;&#10074;'; aplicarAnio();
    timer = setInterval(function () {
      slider.value = Number(slider.value) + 1; aplicarAnio();
      if (Number(slider.value) >= ANIO_FIN) parar();
    }, 300);
  });

  if (window.innerWidth >= 900) document.body.classList.add('gp-lateral-abierto');
  refrescar();
})();
