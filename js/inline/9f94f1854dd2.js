
        (function () {
            'use strict';
            var rot = document.getElementById('hv2-rot');
            if (rot) {
                var items = Array.prototype.slice.call(rot.children), idx = 0;
                setInterval(function () {
                    items[idx].classList.remove('is-on');
                    idx = (idx + 1) % items.length;
                    items[idx].classList.add('is-on');
                }, 3200);
            }
            var ai = document.getElementById('hv2-ai');
            if (ai) {
                ai.addEventListener('click', function () {
                    if (typeof window.openAiEstimatorModal === 'function') { window.openAiEstimatorModal(''); }
                    else { var t = document.getElementById('services'); if (t) { t.scrollIntoView({ behavior: 'smooth' }); } }
                });
            }
        })();
    