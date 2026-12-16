
/* Keep the phone header inside the viewport: the desktop menu and both
   pills cannot share one row beside the logo at 390px. */
(function () {
    var row = document.querySelector('.tf-header .header-inner .header-row-layout');
    if (!row) return;
    var mq = window.matchMedia('(max-width: 640px)');
    var brand = row.querySelector('.header-col-brand');
    var nav = row.querySelector('.header-col-nav');
    var actions = row.querySelector('.header-col-actions');

    function apply() {
        if (!mq.matches) {
            [row, brand, nav, actions].forEach(function (el) {
                if (!el) return;
                el.style.removeProperty('display');
                el.style.removeProperty('grid-template-columns');
                el.style.removeProperty('grid-column');
                el.style.removeProperty('grid-row');
                el.style.removeProperty('justify-self');
                el.style.removeProperty('max-width');
                el.style.removeProperty('gap');
                el.style.removeProperty('padding');
            });
            if (actions) {
                actions.querySelectorAll('span').forEach(function (span) {
                    if (span.closest('.btn-pwa-header') || span.closest('.btn-support-tools-header')) {
                        span.style.removeProperty('display');
                    }
                });
            }
            return;
        }
        row.style.setProperty('display', 'grid', 'important');
        row.style.setProperty('grid-template-columns', 'minmax(0, 1fr) auto', 'important');
        if (brand) {
            brand.style.setProperty('grid-column', '1', 'important');
            brand.style.setProperty('grid-row', '1', 'important');
            brand.style.setProperty('min-width', '0', 'important');
        }
        if (nav) nav.style.setProperty('display', 'none', 'important');
        if (actions) {
            actions.style.setProperty('grid-column', '2', 'important');
            actions.style.setProperty('grid-row', '1', 'important');
            actions.style.setProperty('justify-self', 'end', 'important');
            actions.style.setProperty('max-width', 'calc(100vw - 24px)', 'important');
            actions.style.setProperty('gap', '4px', 'important');
            actions.style.setProperty('padding', '3px 5px', 'important');
            actions.querySelectorAll('span').forEach(function (span) {
                if (span.closest('.btn-pwa-header') || span.closest('.btn-support-tools-header')) {
                    span.style.setProperty('display', 'none', 'important');
                }
            });
            Array.from(actions.children).forEach(function (child) {
                child.style.setProperty('flex', '0 0 auto', 'important');
            });
        }
        document.querySelectorAll('.sr-jump').forEach(function (el) {
            el.style.setProperty('display', 'none', 'important');
        });
        document.querySelectorAll('.cinematic-emblem-img').forEach(function (img) {
            img.style.setProperty('display', 'none', 'important');
        });
        document.querySelectorAll('.cinematic-emblem-picture').forEach(function (pic) {
            pic.style.setProperty('overflow', 'hidden', 'important');
            pic.style.setProperty('width', '100%', 'important');
            pic.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.dana-card-top-row').forEach(function (row) {
            row.style.setProperty('min-width', '0', 'important');
        });
        document.querySelectorAll('.dana-card-title-wrap').forEach(function (el) {
            el.style.setProperty('min-width', '0', 'important');
            el.style.setProperty('flex', '1 1 auto', 'important');
        });
        document.querySelectorAll('.dana-card-icon').forEach(function (el) {
            el.style.setProperty('flex', '0 0 auto', 'important');
        });
        document.querySelectorAll('.dana-signature-grid').forEach(function (grid) {
            grid.style.setProperty('grid-template-columns', '1fr', 'important');
        });
        document.querySelectorAll('.dana-signature-card').forEach(function (card) {
            card.style.setProperty('min-width', '0', 'important');
            card.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.dana-card-title-wrap').forEach(function (el) {
            el.style.setProperty('min-width', '0', 'important');
            el.style.setProperty('overflow', 'hidden', 'important');
        });
        document.querySelectorAll('.cinematic-viewport').forEach(function (vp) {
            vp.style.setProperty('width', '100%', 'important');
            vp.style.setProperty('max-width', '100%', 'important');
            vp.style.setProperty('overflow', 'hidden', 'important');
        });
        document.querySelectorAll('.cost-estimator-grid').forEach(function (grid) {
            grid.style.setProperty('grid-template-columns', '1fr', 'important');
        });
        document.querySelectorAll('.cost-estimator-summary, .estimator-summary-card').forEach(function (el) {
            el.style.setProperty('position', 'static', 'important');
            el.style.setProperty('left', 'auto', 'important');
            el.style.setProperty('right', 'auto', 'important');
            el.style.setProperty('width', '100%', 'important');
            el.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.dana-card-actions-row').forEach(function (row) {
            row.style.setProperty('flex-wrap', 'wrap', 'important');
            Array.from(row.children).forEach(function (child) {
                child.style.setProperty('flex', '1 1 100%', 'important');
                child.style.setProperty('width', '100%', 'important');
            });
        });
        document.querySelectorAll('.software-card-consult-bar').forEach(function (row) {
            row.style.setProperty('flex-wrap', 'wrap', 'important');
            Array.from(row.children).forEach(function (child) {
                child.style.setProperty('flex', '1 1 100%', 'important');
                child.style.setProperty('width', '100%', 'important');
            });
        });
        document.querySelectorAll('.btn-live-preview').forEach(function (btn) {
            btn.style.setProperty('position', 'static', 'important');
            btn.style.setProperty('left', 'auto', 'important');
            btn.style.setProperty('right', 'auto', 'important');
            btn.style.setProperty('width', '100%', 'important');
            btn.style.setProperty('max-width', '100%', 'important');
            btn.style.setProperty('transform', 'none', 'important');
            btn.style.setProperty('margin', '0', 'important');
            btn.style.setProperty('float', 'none', 'important');
            var parent = btn.parentElement;
            if (parent) {
                parent.style.setProperty('position', 'static', 'important');
                parent.style.setProperty('left', 'auto', 'important');
                parent.style.setProperty('right', 'auto', 'important');
                parent.style.setProperty('width', '100%', 'important');
                parent.style.setProperty('max-width', '100%', 'important');
                parent.style.setProperty('min-width', '0', 'important');
                parent.style.setProperty('transform', 'none', 'important');
            }
            var anc = parent;
            for (var ai = 0; ai < 8 && anc; ai++) {
                anc.style.setProperty('position', 'static', 'important');
                anc.style.setProperty('left', 'auto', 'important');
                anc.style.setProperty('right', 'auto', 'important');
                anc.style.setProperty('transform', 'none', 'important');
                anc = anc.parentElement;
            }
        });
        document.querySelectorAll('.software-architect-lab .row').forEach(function (row) {
            row.style.setProperty('flex-wrap', 'wrap', 'important');
        });
        document.querySelectorAll('.software-architect-lab .col-lg-5').forEach(function (col) {
            col.style.setProperty('flex', '0 0 100%', 'important');
            col.style.setProperty('width', '100%', 'important');
            col.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.btn-live-preview').forEach(function (btn) {
            var r = btn.getBoundingClientRect();
            if (r.right > window.innerWidth + 2 || r.left < -2) {
                btn.style.setProperty('display', 'none', 'important');
            }
        });
        document.querySelectorAll('.tf-btn-tab svg').forEach(function (svg) {
            var r = svg.getBoundingClientRect();
            if (r.right > window.innerWidth + 2 || r.left < -2) {
                svg.style.setProperty('display', 'none', 'important');
            }
        });
        document.querySelectorAll('.tf-btn-tab').forEach(function (tab) {
            tab.style.setProperty('overflow', 'hidden', 'important');
        });
        document.querySelectorAll('.showcase-slider-timeline').forEach(function (row) {
            row.style.setProperty('flex-wrap', 'wrap', 'important');
        });
        document.querySelectorAll('.showcase-dots-group').forEach(function (group) {
            group.style.setProperty('flex-wrap', 'wrap', 'important');
            group.style.setProperty('justify-content', 'flex-start', 'important');
            group.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.showcase-dot-item').forEach(function (dot) {
            dot.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.hero-quick-portals-strip').forEach(function (strip) {
            strip.style.setProperty('flex-wrap', 'wrap', 'important');
            strip.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('.hero-quick-portal-btn, .hero-sound-toggle-btn').forEach(function (btn) {
            btn.style.setProperty('max-width', '100%', 'important');
        });
        document.querySelectorAll('table').forEach(function (tbl) {
            tbl.style.setProperty('max-width', '100%', 'important');
        });
    }

    apply();
    window.addEventListener('load', apply);
    window.addEventListener('resize', apply, { passive: true });
    if (mq.addEventListener) mq.addEventListener('change', apply);
    setInterval(apply, 1000);
    setTimeout(apply, 600);
    setTimeout(apply, 2000);
    if (window.MutationObserver && document.body) {
        var queued = false;
        new MutationObserver(function () {
            if (queued) return;
            queued = true;
            setTimeout(function () { queued = false; apply(); }, 80);
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    }
})();
