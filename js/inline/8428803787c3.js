
(function(){
  'use strict';
  function apply(){
    /* 1) الشعار إلى اليسار: نقله ليكون آخر عمود في صف الهيدر (RTL: الأخير = يسار) */
    var row = document.querySelector('.header-row-layout');
    var brand = row && row.querySelector('.header-col-brand');
    if (row && brand && row.lastElementChild !== brand) {
      row.appendChild(brand);
      /* الصفحة تفرض order في ورقتها، فنفرض ترتيبنا مضمّناً بـ!important */
      var navCol = row.querySelector('.header-col-nav');
      var actCol = row.querySelector('.header-col-actions');
      brand.style.setProperty('order', '3', 'important');
      if (navCol) { navCol.style.setProperty('order', '1', 'important'); }
      if (actCol) { actCol.style.setProperty('order', '2', 'important'); }
      var heroEl = document.getElementById('hero');
      if (heroEl) { heroEl.style.setProperty('padding-bottom', 'var(--chrome-h, 132px)', 'important'); }
    }
    /* 2) رصيف التواصل إلى الحافة اليمنى — نمط مضمّن بـ!important يتفوّق على أي ورقة */
    var rail = document.querySelector('.floating-follow');
    if (rail) {
      rail.style.setProperty('left', 'auto', 'important');
      rail.style.setProperty('right', '14px', 'important');
    }
    /* 3) زر تثبيت التطبيق: من أسفل يسار إلى الحافة اليمنى (نفس حافة الدوك) */
    var pwa = document.getElementById('srPwaFloatingWidget');
    if (pwa) {
      pwa.style.setProperty('left', 'auto', 'important');
      pwa.style.setProperty('right', '24px', 'important');
      pwa.style.setProperty('bottom', '24px', 'important');
    }
    /* 4) قياس الحزام السفلي بعد ظهور شريط الموافقة */
    measureBelt();
  }

  function measureBelt(){
    var h = 0;
    ['srPrivacyBannerWrap', 'srQuickDockContainer'].forEach(function(id){
      var el = document.getElementById(id);
      if (!el) { return; }
      var s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') { return; }
      h = Math.max(h, el.getBoundingClientRect().height || 0);
    });
    if (!h || h < 40) { h = 120; }
    document.documentElement.style.setProperty('--chrome-h', Math.round(h + 16) + 'px');
  }

  window.__hv2Belt = measureBelt;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
  window.addEventListener('load', apply);
  setTimeout(apply, 600);
  setTimeout(apply, 1800);
  window.addEventListener('resize', measureBelt, { passive: true });
})();
