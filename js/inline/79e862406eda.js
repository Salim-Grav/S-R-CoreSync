
(function(){
  'use strict';


  /* sticky floor: the toggle pins a compact clone once the real floor leaves */
  (function stickyFloor(){
    var floor = document.querySelector('.hero-floor');
    var toggle = document.getElementById('pinToggle');
    if (!floor || !toggle) { return; }
    var clone = floor.cloneNode(true);
    clone.classList.add('pinned-floor');
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('id');
    Array.prototype.forEach.call(clone.querySelectorAll('[id]'), function(n){ n.removeAttribute('id'); });
    var cloneToggle = clone.querySelector('.pin-toggle');
    if (cloneToggle) { cloneToggle.remove(); }
    document.body.appendChild(clone);

    function onScroll(){
      var rect = floor.getBoundingClientRect();
      document.body.classList.toggle('floor-pinned', rect.bottom < 0);
    }
    toggle.addEventListener('click', function(){
      var on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      toggle.textContent = on ? 'أرضية ثابتة' : 'أرضية لاصقة';
      document.body.classList.toggle('allow-pin', on);
      if (!on) { document.body.classList.remove('floor-pinned'); }
      else { onScroll(); }
    });
    addEventListener('scroll', function(){
      if (document.body.classList.contains('allow-pin')) { onScroll(); }
    }, { passive: true });
  })();

  /* ── headline rotator ── */
  var rot = document.getElementById('rotator');
  var items = rot ? Array.prototype.slice.call(rot.children) : [];
  var idx = 0;
  if (items.length > 1) {
    setInterval(function(){
      items[idx].classList.remove('is-on');
      idx = (idx + 1) % items.length;
      items[idx].classList.add('is-on');
    }, 3200);
  }

  /* ── ticker: duplicate the list so the loop is seamless ── */
  var ticker = document.getElementById('ticker');
  if (ticker) { ticker.innerHTML += ticker.innerHTML; }

  /* ── dock ── */
  var dock = document.getElementById('dock');
  document.getElementById('dockToggle').addEventListener('click', function(){
    dock.classList.toggle('is-open');
  });

  /* ── 29 markets: language, place, VAT label, currency, lat/lon ── */
  var MARKETS = [
    {code:'ar', lang:'العربية',   country:'السعودية',      city:'الرياض',    vat:'15%',  cur:'SAR', lat:24.7, lon:46.7},
    {code:'nl', lang:'Nederlands',country:'هولندا',        city:'أمستردام',  vat:'21%',  cur:'EUR', lat:52.4, lon:4.9},
    {code:'de', lang:'Deutsch',   country:'ألمانيا',       city:'برلين',     vat:'19%',  cur:'EUR', lat:52.5, lon:13.4},
    {code:'fr', lang:'Français',  country:'فرنسا',         city:'باريس',     vat:'20%',  cur:'EUR', lat:48.9, lon:2.3},
    {code:'es', lang:'Español',   country:'إسبانيا',       city:'مدريد',     vat:'21%',  cur:'EUR', lat:40.4, lon:-3.7},
    {code:'it', lang:'Italiano',  country:'إيطاليا',       city:'روما',      vat:'22%',  cur:'EUR', lat:41.9, lon:12.5},
    {code:'pt', lang:'Português', country:'البرتغال',      city:'لشبونة',    vat:'23%',  cur:'EUR', lat:38.7, lon:-9.1},
    {code:'en', lang:'English (UK)', country:'المملكة المتحدة', city:'لندن', vat:'20%', cur:'GBP', flag:'🇬🇧', lat:51.5, lon:-0.1},
    {code:'en', lang:'English (US)', country:'الولايات المتحدة', city:'نيويورك', vat:'—', cur:'USD', flag:'🇺🇸', lat:40.71, lon:-74.01},
    {code:'en', lang:'English (CA)', country:'كندا', city:'تورونتو', vat:'13% HST', cur:'CAD', flag:'🇨🇦', lat:43.65, lon:-79.38},
    {code:'en', lang:'English (AU)', country:'أستراليا', city:'سيدني', vat:'10% GST', cur:'AUD', flag:'🇦🇺', lat:-33.87, lon:151.21},
    {code:'en', lang:'English (SG)', country:'سنغافورة', city:'سنغافورة', vat:'9% GST', cur:'SGD', flag:'🇸🇬', lat:1.35, lon:103.82},
    {code:'ar', lang:'العربية (الإمارات)', country:'الإمارات العربية المتحدة', city:'دبي', vat:'5% VAT', cur:'AED', flag:'🇦🇪', lat:25.2, lon:55.27},
    {code:'ga', lang:'Gaeilge',   country:'أيرلندا',       city:'دبلن',      vat:'23%',  cur:'EUR', lat:53.3, lon:-6.3},
    {code:'da', lang:'Dansk',     country:'الدنمارك',      city:'كوبنهاغن',  vat:'25%',  cur:'DKK', lat:55.7, lon:12.6},
    {code:'no', lang:'Norsk',     country:'النرويج',       city:'أوسلو',     vat:'25%',  cur:'NOK', lat:59.9, lon:10.7},
    {code:'sv', lang:'Svenska',   country:'السويد',        city:'ستوكهولم',  vat:'25%',  cur:'SEK', lat:59.3, lon:18.1},
    {code:'fi', lang:'Suomi',     country:'فنلندا',        city:'هلسنكي',    vat:'25.5%',cur:'EUR', lat:60.2, lon:24.9},
    {code:'et', lang:'Eesti',     country:'إستونيا',       city:'تالين',     vat:'22%',  cur:'EUR', lat:59.4, lon:24.7},
    {code:'lv', lang:'Latviešu',  country:'لاتفيا',        city:'ريغا',      vat:'21%',  cur:'EUR', lat:56.9, lon:24.1},
    {code:'lt', lang:'Lietuvių',  country:'ليتوانيا',      city:'فيلنيوس',   vat:'21%',  cur:'EUR', lat:54.7, lon:25.3},
    {code:'pl', lang:'Polski',    country:'بولندا',        city:'وارسو',     vat:'23%',  cur:'PLN', lat:52.2, lon:21.0},
    {code:'cs', lang:'Čeština',   country:'التشيك',        city:'براغ',      vat:'21%',  cur:'CZK', lat:50.1, lon:14.4},
    {code:'sk', lang:'Slovenčina',country:'سلوفاكيا',      city:'براتيسلافا',vat:'23%',  cur:'EUR', lat:48.1, lon:17.1},
    {code:'hu', lang:'Magyar',    country:'المجر',         city:'بودابست',   vat:'27%',  cur:'HUF', lat:47.5, lon:19.0},
    {code:'ro', lang:'Română',    country:'رومانيا',       city:'بوخارست',   vat:'21%',  cur:'RON', lat:44.4, lon:26.1},
    {code:'bg', lang:'Български', country:'بلغاريا',       city:'صوفيا',     vat:'20%',  cur:'BGN', lat:42.7, lon:23.3},
    {code:'hr', lang:'Hrvatski',  country:'كرواتيا',       city:'زغرب',      vat:'25%',  cur:'EUR', lat:45.8, lon:16.0},
    {code:'sl', lang:'Slovenščina',country:'سلوفينيا',     city:'ليوبليانا', vat:'22%',  cur:'EUR', lat:46.1, lon:14.5},
    {code:'el', lang:'Ελληνικά',  country:'اليونان',       city:'أثينا',     vat:'24%',  cur:'EUR', lat:38.0, lon:23.7},
    {code:'mt', lang:'Malti',     country:'مالطا',         city:'فاليتا',    vat:'18%',  cur:'EUR', lat:35.9, lon:14.5},
    {code:'tr', lang:'Türkçe',    country:'تركيا',         city:'إسطنبول',   vat:'20%',  cur:'TRY', lat:41.0, lon:29.0},
    {code:'ku', lang:'Kurmancî (كرمانجية)', country:'سوريا', city:'القامشلي', vat:'0%', cur:'SYP', lat:37.05, lon:41.2},
    {code:'ckb',lang:'کوردیی ناوەندی (سۆرانی)', country:'العراق — إقليم كردستان', city:'أربيل', vat:'0%', cur:'IQD', lat:36.2, lon:44.0}
  ];

  /* Coarse land mask: rectangles of [lonMin, latMin, lonMax, latMax]. The dots
     read as a stylised world map without shipping a 300 KB SVG. */
  var LAND = [
    [-168,55,-140,72],[-140,50,-62,72],[-126,25,-70,50],[-105,10,-84,25],[-84,8,-76,22],
    [-80,-20,-36,12],[-76,-55,-50,-20],[-10,36,40,60],[5,55,30,71],[-17,15,35,35],
    [-17,5,15,15],[10,-5,40,16],[12,-35,35,-5],[36,40,140,70],[35,12,60,40],
    [68,8,90,30],[95,0,140,25],[75,25,135,45],[113,-40,154,-10],[130,31,146,46],
    [166,-47,178,-35],[-64,-56,-52,-50]
  ];

  var map = document.getElementById('map');
  var W = 1000, H = 560, LAT_TOP = 78, LAT_BOTTOM = -58;

  function proj(lat, lon){
    return {
      x: (lon + 180) / 360 * W,
      y: (LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM) * H
    };
  }

  function isLand(lat, lon){
    for (var i = 0; i < LAND.length; i++){
      var r = LAND[i];
      if (lon >= r[0] && lon <= r[2] && lat >= r[1] && lat <= r[3]) { return true; }
    }
    return false;
  }

  function buildMap(){
    var frag = [];
    var box = (document.getElementById('map').getAttribute('viewBox') || '0 0 1000 560')
      .split(/[\s,]+/).map(Number);
    /* radii are in map units, so they must shrink as the window narrows:
       a pin should stay ~5px on screen at any zoom level */
    var k = (box[2] || 1000) / 1000;
    var rPin = 5.6 * k, rHalo = 12 * k;
    MARKETS.forEach(function(m, i){
      var p = proj(m.lat, m.lon);
      frag.push('<circle class="pin-halo" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + rHalo.toFixed(2) + '"/>');
      frag.push('<circle class="pin" data-i="' + i + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + rPin.toFixed(2) + '"><title>' + m.country + ' — ' + m.lang + ' — VAT ' + m.vat + ' — ' + m.cur + '</title></circle>');
    });
    var layer = document.getElementById('pinLayer'); if (layer) { layer.innerHTML = frag.join(''); }
    drawGraticule();
  }
  window.__mapBuildPins = buildMap;

  function drawGraticule(){
    var g = document.getElementById('graticule');
    if (!g) { return; }
    var out = [];
    for (var lat = -30; lat <= 60; lat += 30){
      var y = (LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM) * H;
      out.push('<line x1="0" y1="' + y.toFixed(1) + '" x2="' + W + '" y2="' + y.toFixed(1) + '" class="grat"/>');
    }
    for (var lon = -150; lon <= 150; lon += 30){
      var x = (lon + 180) / 360 * W;
      out.push('<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + H + '" class="grat"/>');
    }
    g.innerHTML = out.join('');
  }

  var card = document.getElementById('lmCard');
  var list = document.getElementById('lmList');
  var current = -1;

  function renderCard(i){
    var m = MARKETS[i];
    if (!m) { return; }
    card.innerHTML =
      '<div class="flag">' + flag(m) + '</div>' +
      '<h3>' + m.country + ' — ' + m.city + '</h3>' +
      '<dl>' +
        '<dt>اللغة</dt><dd>' + m.lang + ' <span class="mono">(' + m.code + ')</span></dd>' +
        '<dt>ضريبة القيمة المضافة</dt><dd>' + m.vat + '</dd>' +
        '<dt>العملة</dt><dd><span class="mono">' + m.cur + '</span></dd>' +
        '<dt>المنطقة الزمنية</dt><dd class="mono">' + tz(m.lon) + '</dd>' +
      '</dl>' +
      '<p style="margin-top:12px;font-size:.72rem;color:#8fa0b5">البيانات للعرض التوضيحي — تُثبَّت نهائياً من مصدر ضريبي رسمي قبل النشر.</p>';
  }

  function flag(m){
    if (m && m.flag) { return m.flag; }
    var code = (m && m.code) || m;
    var map2 = {ar:'🇸🇦',nl:'🇳🇱',de:'🇩🇪',fr:'🇫🇷',es:'🇪🇸',it:'🇮🇹',pt:'🇵🇹',en:'🇬🇧',ga:'🇮🇪',da:'🇩🇰',no:'🇳🇴',sv:'🇸🇪',fi:'🇫🇮',et:'🇪🇪',lv:'🇱🇻',lt:'🇱🇹',pl:'🇵🇱',cs:'🇨🇿',sk:'🇸🇰',hu:'🇭🇺',ro:'🇷🇴',bg:'🇧🇬',hr:'🇭🇷',sl:'🇸🇮',el:'🇬🇷',mt:'🇲🇹',tr:'🇹🇷',ku:'🇸🇾',ckb:'🇮🇶'};
    return map2[code] || '🌐';
  }

  function tz(lon){
    var off = Math.round(lon / 15);
    return 'UTC' + (off >= 0 ? '+' : '') + off;
  }

  var REGION = { lonMin: -30, lonMax: 65, latMin: 2, latMax: 62 };
  function select(i){
    current = i;
    var m = MARKETS[i];
    if (m && window.__mapSetView){
      var outside = m.lon < REGION.lonMin || m.lon > REGION.lonMax ||
                    m.lat < REGION.latMin || m.lat > REGION.latMax;
      window.__mapSetView(outside ? 'world' : 'emea');
    }
    renderCard(i);
    Array.prototype.forEach.call(map.querySelectorAll('.pin'), function(p){
      p.classList.toggle('is-on', Number(p.dataset.i) === i);
    });
    Array.prototype.forEach.call(list.querySelectorAll('.lm-item'), function(b){
      b.classList.toggle('is-on', Number(b.dataset.i) === i);
    });
  }

  function buildList(filter){
    var q = (filter || '').trim().toLowerCase();
    list.innerHTML = '';
    MARKETS.forEach(function(m, i){
      var hay = (m.country + ' ' + m.lang + ' ' + m.city + ' ' + m.code + ' ' + m.cur).toLowerCase();
      if (q && hay.indexOf(q) === -1) { return; }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lm-item';
      b.dataset.i = i;
      b.innerHTML = '<span>' + m.country + '</span><span class="code">' + m.code.toUpperCase() + ' · ' + m.cur + '</span>';
      b.addEventListener('click', function(){ select(i); });
      list.appendChild(b);
    });
  }

  buildMap();
  buildList('');
  select(1);

  map.addEventListener('click', function(e){
    var t = e.target;
    if (t && t.classList && t.classList.contains('pin')) { select(Number(t.dataset.i)); }
  });

  var overlay = document.getElementById('langmap');
  function openMap(){
    overlay.classList.add('is-on');
    document.body.style.overflow = 'hidden';
    document.getElementById('lmSearch').focus();
  }
  function closeMap(){
    overlay.classList.remove('is-on');
    document.body.style.overflow = '';
  }
  document.getElementById('openLang').addEventListener('click', openMap);
  document.getElementById('lmClose').addEventListener('click', closeMap);
  overlay.addEventListener('click', function(e){ if (e.target === overlay) { closeMap(); } });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { closeMap(); } });

  /* floor flags open the map on that market */
  Array.prototype.forEach.call(document.querySelectorAll('.flag'), function (btn) {
    btn.addEventListener('click', function () {
      openMap();
      var i = btn.dataset.mkt;
      if (i !== undefined) { select(Number(i)); }
    });
  });
  var more = document.getElementById('floorMore');
  if (more) { more.addEventListener('click', openMap); }

  document.getElementById('lmSearch').addEventListener('input', function(e){
    buildList(e.target.value);
    if (current > -1) { select(current); }
  });

  /* ── market network: each market joins its three nearest neighbours ── */
  (function marketNetwork(){
    var wrap = document.querySelector('.map-wrap');
    var canvas = document.getElementById('mapConstellation');
    if (!wrap || !canvas) { return; }
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, S = 1, OX = 0, OY = 0;
    var WORLD_W = 1000, WORLD_H = 560;
    var VB_W = WORLD_W, VB_H = WORLD_H, LAT_TOP = 78, LAT_BOTTOM = -58;
    var EDGES = [];
    var mouse = { x: -9999, y: -9999 };
    var raf = null;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function vb(lat, lon){
      /* world units, independent of the current view window */
      return { x: (lon + 180) / 360 * WORLD_W, y: (LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM) * WORLD_H };
    }
    var VB_X = 0, VB_Y = 0;
    function px(p){
      return { x: (p.x - VB_X) * S + OX, y: (p.y - VB_Y) * S + OY };
    }
    function fit(){
      /* align the canvas to the SVG element itself: the wrapper has padding, and
         a canvas pinned to the padding box would sit above and outside the map. */
      var wr = wrap.getBoundingClientRect();
      var sr = document.getElementById('map').getBoundingClientRect();
      W = canvas.width = Math.max(1, Math.round(sr.width));
      H = canvas.height = Math.max(1, Math.round(sr.height));
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      canvas.style.left = Math.round(sr.left - wr.left) + 'px';
      canvas.style.top = Math.round(sr.top - wr.top) + 'px';
      var box = (document.getElementById('map').getAttribute('viewBox') || '0 0 1000 560')
        .split(/[\s,]+/).map(Number);
      VB_X = box[0]; VB_Y = box[1]; VB_W = box[2]; VB_H = box[3];
      S = Math.min(W / VB_W, H / VB_H);
      OX = (W - VB_W * S) / 2;
      OY = (H - VB_H * S) / 2;
    }
    function buildEdges(){
      EDGES = [];
      var pts = MARKETS.map(function(m){ return px(vb(m.lat, m.lon)); });
      for (var i = 0; i < pts.length; i++){
        var near = [];
        for (var j = 0; j < pts.length; j++){
          if (i === j) { continue; }
          var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          near.push({ j: j, d: Math.sqrt(dx * dx + dy * dy) });
        }
        near.sort(function(a, b){ return a.d - b.d; });
        for (var k = 0; k < 3 && k < near.length; k++){ addEdge(i, near[k].j, near[k].d); }
        /* one long-haul link per market: the arc that makes the map read as trade
           routes instead of a tight European ball */
        var far = near[near.length - 1];
        if (far && far.d > 55) { addEdge(i, far.j, far.d); }
      }
    }
    function addEdge(i, j, d){
      var a1 = Math.min(i, j), b1 = Math.max(i, j);
      for (var x = 0; x < EDGES.length; x++){
        if (EDGES[x].a === a1 && EDGES[x].b === b1) { return; }
      }
      EDGES.push({ a: a1, b: b1, d: d });
    }
    function draw(){
      if (!W || !H) { return; }
      if (!document.getElementById('langmap').classList.contains('is-on')) { raf = null; return; }
      ctx.clearRect(0, 0, W, H);
      var pts = MARKETS.map(function(m){ return px(vb(m.lat, m.lon)); });

      EDGES.forEach(function(e){
        var p1 = pts[e.a], p2 = pts[e.b];
        var mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        var dx = p2.x - p1.x, dy = p2.y - p1.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var bend = Math.min(46, len * 0.20) * ((e.a + e.b) % 2 ? 1 : -1);
        var cx = mx + (-dy / len) * bend;
        var cy = my + (dx / len) * bend;

        var dmx = mx - mouse.x, dmy = my - mouse.y;
        var dm = Math.sqrt(dmx * dmx + dmy * dmy);
        var tear = dm < 150 ? dm / 150 : 1;
        if (dm < 150){
          cx += (dmx / (dm || 1)) * (1 - tear) * 34;
          cy += (dmy / (dm || 1)) * (1 - tear) * 34;
        }

        var highlighted = (current === e.a || current === e.b);
        var baseAlpha = highlighted ? 0.55 : 0.10 + 0.16 * (1 - Math.min(1, e.d / (Math.max(W, H) * 0.55)));
        var alpha = baseAlpha * tear;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
        ctx.strokeStyle = highlighted
          ? 'rgba(247, 223, 148, ' + alpha + ')'
          : 'rgba(var(--sr-gold-rgb, 212, 175, 55), ' + alpha + ')';
        ctx.lineWidth = highlighted ? 1.5 : 0.85;
        ctx.stroke();
      });

      if (!reduce){ raf = requestAnimationFrame(draw); }
    }
    function start(){
      fit();
      buildEdges();
      if (raf) { cancelAnimationFrame(raf); }
      draw();
    }

    wrap.addEventListener('mousemove', function(e){
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      if (reduce) { draw(); }
    }, { passive: true });
    wrap.addEventListener('mouseleave', function(){
      mouse.x = -9999; mouse.y = -9999;
      if (reduce) { draw(); }
    }, { passive: true });

    window.addEventListener('resize', function(){
      if (document.getElementById('langmap').classList.contains('is-on')) { start(); }
    }, { passive: true });

    /* every entry point that opens the map also boots the network */
    document.addEventListener('click', function(e){
      var t = e.target;
      if (!t || !t.closest) { return; }
      if (t.closest('#openLang') || t.closest('.flag') || t.closest('#floorMore')){
        setTimeout(start, 90);
      }
    }, { passive: true });

    window.__mapNetworkStart = start;
    if (document.getElementById('langmap').classList.contains('is-on')) { start(); }
  })();

  /* map scope switch: the region window or the whole world */
  (function scopeSwitch(){
    var VIEWS = { emea: '416.7 65.9 263.9 247', world: '0 0 1000 560' };
    var svg = document.getElementById('map');
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.vs'));
    window.__mapSetView = function(v){
      if (!VIEWS[v]) { return; }
      svg.setAttribute('viewBox', VIEWS[v]);
      buttons.forEach(function(b){ b.classList.toggle('is-on', b.getAttribute('data-view') === v); });
      if (window.__mapBuildPins) { window.__mapBuildPins(); }
      if (window.__mapNetworkStart) { window.__mapNetworkStart(); }
    };
    buttons.forEach(function(btn){
      btn.addEventListener('click', function(){
        var v = btn.getAttribute('data-view');
        if (!VIEWS[v]) { return; }
        svg.setAttribute('viewBox', VIEWS[v]);
        buttons.forEach(function(b){ b.classList.toggle('is-on', b === btn); });
        if (window.__mapBuildPins) { window.__mapBuildPins(); }
        if (window.__mapNetworkStart) { window.__mapNetworkStart(); }
      });
    });
  })();
})();
