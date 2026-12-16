
        (function() {
            var btn = document.getElementById('btn-calculate-esg');
            var infraEl = document.getElementById('calc-infra');
            var txEl = document.getElementById('calc-tx');
            var serversEl = document.getElementById('calc-servers');
            var resLegacy = document.getElementById('res-legacy');
            var resCoresync = document.getElementById('res-coresync');
            var resSavings = document.getElementById('res-savings');
            var resPct = document.getElementById('res-pct');
            var resTrees = document.getElementById('res-trees');
            var certBox = document.getElementById('cert-box');

            if (btn && infraEl && txEl && serversEl) {
                btn.addEventListener('click', function() {
                    var infra = infraEl.value;
                    var tx = parseInt(txEl.value, 10) || 250000;
                    var servers = parseInt(serversEl.value, 10) || 8;

                    var factorLegacy = infra === 'onprem' ? 1.85 : (infra === 'hybrid' ? 1.45 : 1.15);
                    var legacyTons = (servers * factorLegacy) + ((tx * 12 * 0.000028));
                    var coresyncTons = legacyTons * 0.064;
                    var savingsTons = legacyTons - coresyncTons;
                    var pct = ((savingsTons / legacyTons) * 100).toFixed(1);
                    var trees = Math.round(savingsTons * 47.6);

                    resLegacy.textContent = legacyTons.toFixed(2) + ' طن CO2e/سنة';
                    resCoresync.textContent = coresyncTons.toFixed(2) + ' طن CO2e/سنة';
                    resSavings.textContent = savingsTons.toFixed(2) + ' طن CO2e';
                    resPct.textContent = pct + '% خفض كربوني';
                    resTrees.textContent = trees.toLocaleString('en-US') + ' شجرة';

                    if (certBox) certBox.style.display = 'block';
                });
            }
        })();
    