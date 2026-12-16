
(function () {
    'use strict';
    function q(id) { return document.getElementById(id); }
    function apply() {
        var row = document.querySelector('.header-row-layout');
        var brand = row && row.querySelector('.header-col-brand');
        var nav = row && row.querySelector('.header-col-nav');
        var actions = row && row.querySelector('.header-col-actions');
        if (row && brand) {
            brand.style.setProperty('order', '1', 'important');
            if (nav) { nav.style.setProperty('order', '2', 'important'); }
            if (actions) { actions.style.setProperty('order', '3', 'important'); }
        }
        var rail = document.querySelector('.floating-follow');
        if (rail) {
            rail.style.setProperty('left', 'auto', 'important');
            rail.style.setProperty('right', '14px', 'important');
        }
        var pwa = q('srPwaFloatingWidget');
        if (pwa) {
            pwa.style.setProperty('left', 'auto', 'important');
            pwa.style.setProperty('right', '24px', 'important');
            pwa.style.setProperty('bottom', '24px', 'important');
        }
        measure();
    }
    function measure() {
        var h = 0;
        ['srPrivacyBannerWrap', 'srQuickDockContainer'].forEach(function (id) {
            var el = q(id);
            if (!el) { return; }
            var s = getComputedStyle(el);
            if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') { return; }
            var r = el.getBoundingClientRect();
            if (r.height > 4) { h = Math.max(h, r.height); }
        });
        if (!h || h < 40) { h = 120; }
        document.documentElement.style.setProperty('--chrome-h', Math.round(h + 16) + 'px');
        var pb = q('srPrivacyBannerWrap'), ph = 0;
        if (pb) {
            var ps = getComputedStyle(pb);
            if (ps.display !== 'none' && ps.visibility !== 'hidden') {
                var pr = pb.getBoundingClientRect();
                if (pr.height > 4) { ph = Math.max(pr.height, window.innerHeight - pr.top); }
            }
        }
        document.documentElement.style.setProperty('--privacy-h', Math.round(ph) + 'px');
        var c = document.querySelector('.sr-consent'), ch = 0;
        if (c) {
            var cs = getComputedStyle(c);
            if (cs.display !== 'none' && cs.visibility !== 'hidden') {
                var cr = c.getBoundingClientRect();
                ch = Math.max(cr.height || 0, window.innerHeight - cr.top);
            }
        }
        document.documentElement.style.setProperty('--consent-h', Math.round(ch) + 'px');
        var hero = q('hero');
        if (hero) {
            var budget = Math.round(window.innerHeight - 142 - ch - ph);
            hero.style.setProperty('min-height', Math.max(460, budget) + 'px', 'important');
        }
    }
    var timer = 0, passes = 0;
    function schedule() {
        if (timer) { return; }
        timer = setTimeout(function () {
            timer = 0;
            passes += 1;
            if (passes > 40) { return; }
            apply();
        }, 400);
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', apply, { once: true });
    } else {
        apply();
    }
    window.addEventListener('load', apply, { once: true });
    setTimeout(apply, 600);
    setTimeout(apply, 1800);
    window.addEventListener('resize', apply, { passive: true });
    if (window.MutationObserver) {
        new MutationObserver(schedule).observe(document.body, {
            childList: true, attributes: true, attributeFilter: ['class', 'style']
        });
    }
})();
