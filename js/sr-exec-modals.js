/* S&R CoreSync — shared executive modals for locale portals.
   The root index.html owns the canonical booking/cinema markup. Locale pages
   clone those two nodes at runtime, so structure and hooks stay in one place.
   sr-ui-i18n.js then translates the Arabic literals into the page language. */
(function () {
  'use strict';
  if (window.__SrExecModals) { return; }
  window.__SrExecModals = true;

  var script = document.currentScript;
  var MODAL_IDS = ['founderCinemaModal', 'executiveBookingModal', 'legacyBookingModal', 'srCheckoutModal'];
  var BLOCK_IDS = ['projectModalKpiBox', 'projectModalTechPills', 'srEuropeanComplianceRibbon', 'demo-sync-banner', 'voicePlannerStatus'];
  var INLINE_IDS = ['socialCheckoutItemTitle'];

  // Root-owned modals are cloned into locale pages. Their `./assets/...` URLs
  // resolve against the locale document (e.g. /de/assets/...), so rewrite them
  // to the root document URL before insertion.
  function rewriteAssets(node, baseUrl) {
    if (!node) { return; }
    var selector = 'img[src], source[src], video[poster], audio[src]';
    node.querySelectorAll(selector).forEach(function (el) {
      ['src', 'poster'].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (!value || /^(https?:|mailto:|tel:|#|data:|blob:|\/)/.test(value)) { return; }
        if (value.indexOf('./assets/') === 0 || value.indexOf('assets/') === 0) {
          el.setAttribute(attr, new URL(value, baseUrl).href);
        }
      });
    });
  }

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
          var node = source.cloneNode(true);
          rewriteAssets(node, rootUrl);
          document.body.appendChild(node);
        });

        function placeBlock(id, node) {
          if (id === 'projectModalKpiBox' || id === 'projectModalTechPills') {
            var host = document.getElementById('projectModal');
            if (!host) { document.body.appendChild(node); return; }
            var anchor = document.getElementById('projectModalQuote');
            if (anchor && anchor.parentNode) { anchor.parentNode.insertBefore(node, anchor.nextSibling); }
            else { host.appendChild(node); }
            return;
          }
          if (id === 'voicePlannerStatus') {
            var vm = document.getElementById('aiVoicePlannerModal');
            if (vm) { vm.appendChild(node); return; }
          }
          if (id === 'srEuropeanComplianceRibbon') {
            var about = document.getElementById('about');
            if (about) { about.appendChild(node); return; }
          }
          if (id === 'demo-sync-banner') {
            var contact = document.getElementById('contact');
            if (contact) { contact.insertBefore(node, contact.firstChild); return; }
          }
          document.body.appendChild(node);
        }

        BLOCK_IDS.forEach(function (id) {
          if (document.getElementById(id)) { return; }
          var source = rootDoc.getElementById(id);
          if (!source) { return; }
          var node = source.cloneNode(true);
          if (id === 'projectModalTechPills') {
            var box = source.closest('.project-tech-box');
            if (box) { node = box.cloneNode(true); }
          }
          rewriteAssets(node, rootUrl);
          placeBlock(id, node);
        });

        INLINE_IDS.forEach(function (id) {
          if (document.getElementById(id)) { return; }
          var modal = document.getElementById('srCheckoutModal');
          var source = rootDoc.getElementById(id);
          if (modal && source) { modal.appendChild(source.cloneNode(true)); }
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
