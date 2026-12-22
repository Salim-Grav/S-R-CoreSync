/* Online payment is off until a real payment provider is connected. */
(function () {
  'use strict';
  var NAMES = ['openSoftwareCheckoutModal', 'processSoftwareCheckout', 'processLiveCheckout',
    'processPayment', 'executeCheckoutPayment', 'executeIdealPayment', 'triggerSoftwareCheckout'];
  var TEXT = {
    ar: ['الدفع الإلكتروني غير مفعّل حالياً. لم يتم سحب أي مبلغ. للطلب راسلنا:', 'إغلاق'],
    en: ['Online payment is not available yet. Nothing has been charged. To order, email us:', 'Close'],
    de: ['Online-Zahlung ist noch nicht verfügbar. Es wurde nichts abgebucht. Bestellen Sie per E-Mail:', 'Schließen'],
    nl: ['Online betalen is nog niet beschikbaar. Er is niets afgeschreven. Bestel via e-mail:', 'Sluiten'],
    tr: ['Çevrimiçi ödeme henüz aktif değil. Hiçbir ücret alınmadı. Sipariş için e-posta gönderin:', 'Kapat']
  };

  function notice() {
    if (document.getElementById('srPayOff')) { return; }
    var lang = (document.documentElement.lang || 'en').slice(0, 2);
    var t = TEXT[lang] || TEXT.en;
    var wrap = document.createElement('div');
    wrap.id = 'srPayOff';
    wrap.setAttribute('role', 'alertdialog');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;' +
      'justify-content:center;padding:16px;background:rgba(0,0,0,.75)';
    var box = document.createElement('div');
    box.dir = lang === 'ar' ? 'rtl' : 'auto';
    box.style.cssText = 'max-width:420px;background:#0c1410;color:#fff;border:1px solid #d4af37;' +
      'border-radius:14px;padding:24px;text-align:center;line-height:1.8';
    var p = document.createElement('p');
    p.textContent = t[0];
    var a = document.createElement('a');
    a.href = 'mailto:info@sr-coresync.com';
    a.textContent = 'info@sr-coresync.com';
    a.style.cssText = 'display:block;color:#e6ca9f;margin:8px 0 16px';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = t[1];
    b.style.cssText = 'padding:8px 24px;border-radius:8px;border:0;background:#d4af37;color:#000;cursor:pointer';
    b.onclick = function () { wrap.remove(); };
    box.appendChild(p); box.appendChild(a); box.appendChild(b);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    b.focus();
  }

  function block(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    notice();
  }

  function guarded(e, selector) {
    var el = e.target && e.target.closest ? e.target.closest(selector) : null;
    return el && NAMES.indexOf(el.getAttribute('data-sr-call')) !== -1;
  }

  // window capture runs before every page handler
  window.addEventListener('click', function (e) {
    if (guarded(e, '[data-sr-call]:not(form)')) { block(e); }
  }, true);
  window.addEventListener('submit', function (e) {
    if (guarded(e, 'form[data-sr-call]')) { block(e); }
  }, true);

  // also cover calls made from scripts
  function replace() { NAMES.forEach(function (n) { window[n] = block.bind(null, { preventDefault: function () {}, stopImmediatePropagation: function () {} }); }); }
  document.addEventListener('DOMContentLoaded', replace);
  window.addEventListener('load', replace);
})();
