/* S&R CoreSync — shared executive modals for locale portals.
   The root index.html owns the canonical booking/cinema markup. Locale pages
   clone those two nodes at runtime, so structure and hooks stay in one place.
   sr-ui-i18n.js then translates the Arabic literals into the page language. */
(function () {
  'use strict';
  if (window.__SrExecModals) { return; }
  window.__SrExecModals = true;

  var script = document.currentScript;
  var MODAL_IDS = ['founderCinemaModal', 'executiveBookingModal'];

  function inject() {
    if (!script) { return; }
    var rootUrl = new URL('../../index.html', script.src).href;
    fetch(rootUrl, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) { throw new Error('root unavailable'); }
        return response.text();
      })
      .then(function (html) {
        var rootDoc = new DOMParser().parseFromString(html, 'text/html');
        MODAL_IDS.forEach(function (id) {
          if (document.getElementById(id)) { return; }
          var source = rootDoc.getElementById(id);
          if (!source) { return; }
          document.body.appendChild(source.cloneNode(true));
        });
        window.dispatchEvent(new CustomEvent('sr-exec-modals-ready'));
      })
      .catch(function () { /* keep the locale static shell; no false failure */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
