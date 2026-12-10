/* S&R CoreSync — page-content translator for locale portals.

   The locale pages still carry English blocks (pricing tables, ROI simulator,
   section headings). This layer maps those exact strings to the page language.

   Data: js/sr-content-<lang>.json  ->  { "<English source>": "<localized>" }
   Loaded only when the file exists and <html lang> is not Arabic. */
(function () {
  'use strict';
  if (window.__SRContentI18n) { return; }
  window.__SRContentI18n = true;

  var LANG = (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().split('-')[0];
  if (LANG === 'ar') { return; }

  var ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  var MAP = null;
  var done = typeof WeakSet === 'function' ? new WeakSet() : null;

  function src() {
    var s = document.currentScript;
    return s && s.src ? s.src : '';
  }

  function load() {
    var self = src();
    var ver = (self.match(/[?&]v=([^&]+)/) || [])[1] || '';
    var url = self.replace(/sr-content-i18n\.js.*$/, 'sr-content-' + LANG + '.json') + (ver ? '?v=' + ver : '');
    return fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function core(v) {
    return (v || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  var CORE = null;
  function buildCore() {
    CORE = Object.create(null);
    Object.keys(MAP).forEach(function (k) {
      var c = core(k);
      if (c && !CORE[c]) { CORE[c] = MAP[k]; }
    });
  }

  function hit(value) {
    if (!value) { return null; }
    var t = value.trim();
    if (MAP[t]) { return MAP[t]; }
    if (CORE) { var c = core(t); if (c && CORE[c]) { return CORE[c]; } }
    return null;
  }

  function textNode(n) {
    if (!n || n.nodeType !== 3 || (done && done.has(n))) { return; }
    var raw = n.nodeValue;
    if (!raw || !raw.trim()) { return; }
    var t = hit(raw);
    if (!t && raw.trim().length > 40) { t = sentencePass(raw.trim()); }
    if (!t) { return; }
    var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    n.nodeValue = lead + t + trail;
    if (done) { done.add(n); }
  }

  /* Long sentences are often split across inline tags (<strong>, <em>, <a>).
     If the element's whole text matches a key and it only holds inline markup,
     the translation replaces the fragment wholesale. */
  var INLINE = /^(span|strong|em|b|i|a|small|br|sup|sub|u|mark|cite|q|time|abbr)$/;
  function inlineOnly(el) {
    var kids = el.children;
    if (!kids || !kids.length) { return false; }
    for (var i = 0; i < kids.length; i++) {
      if (!INLINE.test((kids[i].tagName || '').toLowerCase())) { return false; }
    }
    return true;
  }

  /* Several blocks glue two localised sentences into one paragraph. Split the
     text into sentences and translate each one, then rejoin. */
  function sentencePass(text) {
    var parts = text.split(/(?<=[.!?])\s+/);
    var changed = false;
    for (var i = 0; i < parts.length; i++) {
      var t = hit(parts[i]);
      if (t) { parts[i] = t; changed = true; }
    }
    return changed ? parts.join(' ') : null;
  }

  function elementText(el) {
    if (!el.children || !el.children.length || !inlineOnly(el)) { return; }
    var raw = el.textContent || '';
    if (raw.trim().length < 40) { return; }
    var t = hit(raw) || sentencePass(raw);
    if (!t) { return; }
    el.textContent = t;
  }

  function element(el) {
    if (!el || el.nodeType !== 1) { return; }
    var tag = (el.tagName || '').toLowerCase();
    if (tag === 'script' || tag === 'style') { return; }
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute && el.getAttribute(ATTRS[i]);
      if (!v) { continue; }
      var t = hit(v);
      if (!t || t === v) { continue; }
      if (wrote) {
        var rec = wrote.get(el);
        if (rec && rec[ATTRS[i]] === v) { continue; }
      }
      el.setAttribute(ATTRS[i], t);
      if (wrote) {
        var next = wrote.get(el) || {};
        next[ATTRS[i]] = t;
        wrote.set(el, next);
      }
    }
    elementText(el);
  }

  function walk(root) {
    if (!root) { return; }
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType === 1) { element(root); }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { textNode(n); } else { element(n); }
    }
  }

  var wrote = typeof WeakMap === 'function' ? new WeakMap() : null;

  var queued = false;
  function soon(node) {
    if (queued) { return; }
    queued = true;
    requestAnimationFrame(function () { queued = false; walk(node || document.body); });
  }

  function start() {
    load().then(function (map) {
      if (!map || !Object.keys(map).length) { ready(); return; }
      MAP = map;
      buildCore();
      walk(document.body);
      ready();
      if (window.MutationObserver) {
        new MutationObserver(function (recs) {
          for (var i = 0; i < recs.length; i++) {
            var r = recs[i];
            if (r.type === 'childList') {
              for (var j = 0; j < r.addedNodes.length; j++) {
                var a = r.addedNodes[j];
                if (a.nodeType === 1) { soon(a); } else if (a.nodeType === 3) { textNode(a); }
              }
            } else if (r.type === 'attributes' && r.target) {
              element(r.target);
            } else if (r.type === 'characterData' && r.target) {
              /* Do not clear the translated marker: otherwise every text
                 update re-enters the translator and a translation that happens
                 to be a key can oscillate forever (this hung /de/ in the
                 browser audit). */
              if (!done || !done.has(r.target)) { textNode(r.target); }
            }
          }
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ATTRS, characterData: true });
      }
      /* One late pass; the observer covers later DOM. The old 12-second
         interval re-walked the entire body every 500ms and caused the
         switch/delay reports on Turkish/Spanish pages. */
      requestAnimationFrame(function () { walk(document.body); });
    });
  }

  function ready() {
    try { window.dispatchEvent(new Event('sr-i18n-ready')); } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
