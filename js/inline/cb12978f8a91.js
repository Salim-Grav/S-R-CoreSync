
        (function() {
            var btn = document.getElementById('btn-execute-settle');
            var amountEl = document.getElementById('settle-amount');
            var srcCurrEl = document.getElementById('settle-src-curr');
            var tgtCurrEl = document.getElementById('settle-tgt-curr');
            var jurisEl = document.getElementById('settle-jurisdiction');

            var vBase = document.getElementById('v-base');
            var vRate = document.getElementById('v-rate');
            var vFee = document.getElementById('v-fee');
            var vTax = document.getElementById('v-tax');
            var vTotal = document.getElementById('v-total');
            var vChannel = document.getElementById('v-channel');
            var vHash = document.getElementById('v-hash');
            var vRef = document.getElementById('voucher-ref');

            var fxRatesToEur = {
                'EUR': 1.0,
                'USD': 0.9223,
                'SAR': 0.2458,
                'AED': 0.2511,
                'KWD': 2.9940,
                'QAR': 0.2533,
                'SGD': 0.6858,
                'JPY': 0.00609,
                'GBP': 1.1709,
                'SYP': 0.000072
            };

            var eurToTarget = {
                'EUR': 1.0,
                'USD': 1.0842,
                'SAR': 4.0680,
                'AED': 3.9825,
                'KWD': 0.3340,
                'QAR': 3.9480,
                'SGD': 1.4580,
                'JPY': 164.20,
                'SYP': 13850.0
            };

            if (btn && amountEl && srcCurrEl && tgtCurrEl && jurisEl) {
                btn.addEventListener('click', function() {
                    var amount = parseFloat(amountEl.value) || 10000;
                    var src = srcCurrEl.value;
                    var tgt = tgtCurrEl.value;
                    var juris = jurisEl.value;

                    var amountInEur = amount * (fxRatesToEur[src] || 1.0);
                    var rate = (eurToTarget[tgt] || 1.0) / (eurToTarget[src] || 1.0);
                    var fee = amountInEur * 0.0015;

                    var taxLabel = '€0.00 (Zero-Rated / Exempt)';
                    if (juris === 'NL_BTW') {
                        taxLabel = '€' + (amountInEur * 0.21).toFixed(2) + ' (BTW 21%)';
                    } else if (juris === 'SA_ZATCA') {
                        taxLabel = (amountInEur * 0.15 * (eurToTarget['SAR'] || 4.068)).toFixed(2) + ' SAR (ZATCA 15% + CSID)';
                    } else if (juris === 'AE_FTA') {
                        taxLabel = (amountInEur * 0.05 * (eurToTarget['AED'] || 3.9825)).toFixed(2) + ' AED (FTA VAT 5% & CT 9%)';
                    } else if (juris === 'SG_GST') {
                        taxLabel = (amountInEur * 0.09 * (eurToTarget['SGD'] || 1.458)).toFixed(2) + ' SGD (Singapore GST 9% InvoiceNow)';
                    } else if (juris === 'JP_JCT') {
                        taxLabel = Math.round(amountInEur * 0.10 * (eurToTarget['JPY'] || 164.2)) + ' JPY (Japan JCT 10% Qualified)';
                    } else if (juris === 'SY_TAX') {
                        taxLabel = (amountInEur * 0.10 * (eurToTarget['SYP'] || 13850)).toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' SYP (ضريبة الأرباح السورية 10%)';
                    } else if (juris === 'EU_REVERSE') {
                        taxLabel = '€0.00 (EU B2B Reverse Charge Art. 194)';
                    }

                    var netEur = amountInEur - fee;
                    var finalTargetAmount = netEur * (eurToTarget[tgt] || 1.0);

                    vBase.textContent = src + ' ' + amount.toLocaleString('en-US', { minimumFractionDigits: 2 });
                    vRate.textContent = '1 ' + src + ' = ' + rate.toFixed(4) + ' ' + tgt;
                    vFee.textContent = '€' + fee.toFixed(2) + ' (0.15% Interbank)';
                    vTax.textContent = taxLabel;
                    vTotal.textContent = finalTargetAmount.toLocaleString('en-US', { minimumFractionDigits: (tgt === 'JPY' ? 0 : 2) }) + ' ' + tgt;

                    // Channel routing
                    if (tgt === 'EUR') {
                        vChannel.textContent = 'SEPA Instant Credit Transfer (SCT Inst < 3s / Target2)';
                    } else if (tgt === 'SAR') {
                        vChannel.textContent = 'SARIE Instant Settlement System (Saudi Central Bank SAMA)';
                    } else if (tgt === 'AED') {
                        vChannel.textContent = 'IPP Instant Payment Platform / CBUAE Aani Network';
                    } else if (tgt === 'SGD') {
                        vChannel.textContent = 'FAST / PayNow Direct Corridor (MAS Singapore)';
                    } else if (tgt === 'JPY') {
                        vChannel.textContent = 'BOJ-NET / Zengin Real-Time Gross Settlement (Japan)';
                    } else if (tgt === 'SYP') {
                        vChannel.textContent = 'CBS RTGS / مقاصة مصرف سورية المركزي المباشرة';
                    } else {
                        vChannel.textContent = 'SWIFT GPI Cross-Border Sovereign Priority Corridor';
                    }

                    var randHex = Math.random().toString(16).substring(2, 10);
                    vRef.textContent = 'S&R-SETTLE-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000);
                    
                    if (juris === 'SA_ZATCA') {
                        vHash.textContent = 'ZATCA Stamp: zatca-csid:ecdsa-secp256k1:' + randHex + '98fc1c149afbf4c8996fb92427ae';
                    } else if (juris === 'SG_GST') {
                        vHash.textContent = 'InvoiceNow SG: peppol-pint:sha256:' + randHex + '10da77c19902ba401923fa';
                    } else if (juris === 'JP_JCT') {
                        vHash.textContent = 'NTA Japan Seal: jct-qualified:sha256:' + randHex + 'e439bb10491823ab90013';
                    } else {
                        vHash.textContent = 'Clearing Seal: sha256:' + randHex + '98fc1c149afbf4c8996fb92427ae41e4649b934ca49599';
                    }
                });
            }
        })();
    