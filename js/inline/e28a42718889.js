
        (function () {
            function track(name, params) {
                try {
                    if (typeof gtag === 'function') { gtag('event', name, params || {}); }
                    else if (window.dataLayer) { window.dataLayer.push(Object.assign({ event: name }, params || {})); }
                    else { console.debug('[track]', name, params); }
                } catch (e) { /* noop */ }
            }
            document.addEventListener('click', function (e) {
                var el = e.target.closest('[data-track]');
                if (!el) return;
                track('pricing_cta_click', {
                    plan: el.getAttribute('data-plan'),
                    action: el.getAttribute('data-action'),
                    section: 'pricing'
                });
            }, true);
            // Track pricing tab switches
            document.addEventListener('click', function (e) {
                var btn = e.target.closest('[data-sr-call="switchPricingTab"]');
                if (!btn) return;
                track('pricing_tab_switch', { tab: (btn.getAttribute('data-sr-args') || '').replace(/[^a-z]/gi, '') });
            }, true);
        })();
    