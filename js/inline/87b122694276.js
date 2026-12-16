
        (function() {
            var sliderClients = document.getElementById('slider-clients');
            var sliderSpend = document.getElementById('slider-spend');
            var dispClients = document.getElementById('clients-count-disp');
            var dispSpend = document.getElementById('avg-spend-disp');
            var calcMonthly = document.getElementById('calc-monthly-val');
            var calcAnnual = document.getElementById('calc-annual-val');
            var provForm = document.getElementById('prov-form');
            var provStatus = document.getElementById('prov-status');
            var outDomain = document.getElementById('out-domain');
            var provDomain = document.getElementById('prov-domain');

            function updateCalc() {
                if (!sliderClients || !sliderSpend) return;
                var clients = parseInt(sliderClients.value, 10);
                var spend = parseInt(sliderSpend.value, 10);
                var margin = 0.28; // Platinum 28%
                if (clients >= 30) margin = 0.38;
                else if (clients < 10) margin = 0.18;

                var totalMonthly = clients * spend;
                var partnerMonthly = Math.round(totalMonthly * margin);
                var partnerAnnual = partnerMonthly * 12;

                dispClients.textContent = clients + ' عميل';
                dispSpend.textContent = '€' + spend.toLocaleString() + ' / شهرياً';
                calcMonthly.textContent = '€' + partnerMonthly.toLocaleString();
                calcAnnual.textContent = '€' + partnerAnnual.toLocaleString();
            }

            if (sliderClients) sliderClients.addEventListener('input', updateCalc);
            if (sliderSpend) sliderSpend.addEventListener('input', updateCalc);

            if (provForm) {
                provForm.addEventListener('submit', function(e) {
                    e.preventDefault();
                    if (provStatus && provDomain) {
                        outDomain.textContent = provDomain.value || 'portal.yourcompany.eu';
                        provStatus.style.display = 'block';
                    }
                });
            }
        })();
    