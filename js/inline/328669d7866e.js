
(function(){
  'use strict';
  /* يقيس ارتفاع الشريط السفلي الفعلي (الموافقة + الرصيف العائم) بعد كل تغيّر */
  function measure(){
    var h = 0;
    ['srPrivacyBannerWrap', 'srQuickDockContainer'].forEach(function(id){
      var el = document.getElementById(id);
      if (!el) { return; }
      var s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') { return; }
      h = Math.max(h, el.getBoundingClientRect().height || 0);
    });
    if (!h || h < 40) { h = 120; }
    document.documentElement.style.setProperty('--chrome-h', Math.round(h + 16) + 'px');
  }
  measure();
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('orientationchange', measure, { passive: true });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(measure);
    ['srPrivacyBannerWrap', 'srQuickDockContainer'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) { ro.observe(el); }
    });
  }
})();
