
        const curRates = { EUR:1, SAR:4.05, AED:3.97, USD:1.08 };
        const curSyms  = { EUR:'€', SAR:'﷼', AED:'د.إ', USD:'$' };
        const basePrices = { subtotal:13300, vat:2793, total:16093 };

        let currentMethod = 'card';

        function selectMethod(method) {
            currentMethod = method;
            document.querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('pm-' + method).classList.add('active');

            document.getElementById('cardFormContent').style.display = 'none';
            document.getElementById('idealFormContent').style.display = 'none';
            document.getElementById('sepaFormContent').style.display = 'none';
            document.getElementById('wireFormContent').style.display = 'none';

            const labels = {
                card:'💳 بيانات البطاقة الائتمانية',
                apple:'🍎 الدفع عبر Apple Pay',
                google:'🤖 الدفع عبر Google Pay',
                ideal:'🏦 iDEAL — البنوك الهولندية',
                sepa:'🇪🇺 تحويل SEPA البنكي الأوروبي',
                wire:'🏛️ التحويل البنكي الدولي (SWIFT)'
            };
            document.getElementById('formPanelTitle').textContent = labels[method] || labels['card'];

            if (method === 'card') {
                document.getElementById('cardFormContent').style.display = 'flex';
            } else if (method === 'apple' || method === 'google') {
                document.getElementById('cardFormContent').style.display = 'flex';
            } else if (method === 'ideal') {
                document.getElementById('idealFormContent').style.display = 'block';
            } else if (method === 'sepa') {
                document.getElementById('sepaFormContent').style.display = 'flex';
                document.getElementById('sepaFormContent').style.flexDirection = 'column';
                document.getElementById('sepaFormContent').style.gap = '12px';
            } else if (method === 'wire') {
                document.getElementById('wireFormContent').style.display = 'block';
            }
        }

        function updateSummary() {
            const cur  = document.getElementById('payCurrency').value;
            const rate = curRates[cur] || 1;
            const sym  = curSyms[cur] || '€';
            const fmt  = n => `${sym} ${(n * rate).toLocaleString('ar-SA', {numberingSystem:'latn', minimumFractionDigits:2})}`;
            document.getElementById('sumSubtotal').textContent = fmt(basePrices.subtotal);
            document.getElementById('sumVAT').textContent      = fmt(basePrices.vat);
            document.getElementById('sumTotal').textContent    = fmt(basePrices.total);
            document.querySelectorAll('[data-eur]').forEach(el => {
                const eur = parseFloat(el.dataset.eur);
                el.textContent = fmt(eur);
            });
        }

        function formatCardNum(input) {
            let v = input.value.replace(/\D/g,'').substring(0,16);
            input.value = v.match(/.{1,4}/g)?.join(' ') || v;
        }

        function formatExp(input) {
            let v = input.value.replace(/\D/g,'');
            if (v.length >= 2) v = v.substring(0,2) + ' / ' + v.substring(2,4);
            input.value = v;
        }

        function processPayment() {
            const btn = document.getElementById('payBtn');
            btn.innerHTML = '<span>⏳ جاري معالجة الدفع بأمان...</span>';
            btn.disabled = true;

            setTimeout(() => {
                const cur = document.getElementById('payCurrency').value;
                const rate = curRates[cur] || 1;
                const sym  = curSyms[cur] || '€';
                const methodLabels = { card:'بطاقة ائتمانية (Stripe)', apple:'Apple Pay', google:'Google Pay', ideal:'iDEAL', sepa:'SEPA', wire:'تحويل بنكي SWIFT' };
                const txId = 'TXN-' + Date.now().toString(36).toUpperCase();

                document.getElementById('txRef').textContent   = txId;
                document.getElementById('rcptAmt').textContent = `${sym} ${(basePrices.total * rate).toLocaleString('ar-SA', {numberingSystem:'latn', minimumFractionDigits:2})}`;
                document.getElementById('rcptMethod').textContent = methodLabels[currentMethod] || currentMethod;
                document.getElementById('rcptDate').textContent = new Date().toLocaleString('ar-SA', {numberingSystem:'latn'});
                document.getElementById('rcptTotal').textContent = `${sym} ${(basePrices.total * rate).toLocaleString('ar-SA', {numberingSystem:'latn', minimumFractionDigits:2})}`;

                document.getElementById('successScreen').classList.add('show');
                document.getElementById('cardFormPanel').style.display = 'none';
            }, 2200);
        }
    