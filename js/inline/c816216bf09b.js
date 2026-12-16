
        (function() {
            var btnVerify = document.getElementById('btn-run-verify');
            var resultDiv = document.getElementById('verify-result');
            var certInput = document.getElementById('cert-input');
            var verifyTitle = document.getElementById('verify-title');
            var verifyDetails = document.getElementById('verify-details');
            var btnExport = document.getElementById('btn-export-audit');

            var certificatesDb = {
                'ZATCA-CSID-KSA-9941': {
                    title: 'سجل تجريبي — لا يمثل اعتماداً أو تحققاً من ZATCA Phase 2',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by ZATCA',
                    subject: 'S&R CoreSync Demo Environment Record',
                    hash: 'sha256:7c20a84d913bf891104eab9001389f4192b0c399182390a4178',
                    csid: 'CSID-ZATCA-DEMO-2026-9941 (Demo Sample)',
                    jurisdiction: 'Demo example only — does not represent ZATCA verification'
                },
                'SAMA-CYBER-KSA-4410': {
                    title: 'سجل تجريبي — لا يمثل تحققاً أو اعتماداً من SAMA أو PDPL',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by SAMA',
                    subject: 'S&R CoreSync Demo Banking & Open Finance Example',
                    hash: 'sha256:51cd39eb8903c714109ba14c0098df2304918e42ab1178201',
                    csid: 'SAMA-CSF-TIER1-VERIFIED-2026',
                    jurisdiction: 'Kingdom of Saudi Arabia (SAMA Cyber Security Framework)'
                },
                'FTA-VAT-UAE-7712': {
                    title: 'سجل تجريبي — لا يمثل اعتماداً أو تحققاً من FTA',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by FTA',
                    subject: 'S&R CoreSync Multi-Tenant Freezone & Mainland Engine',
                    hash: 'sha256:ae4410912bc09138401923ba80194bc8819203914a091278',
                    csid: 'FTA-VAT-CT-9-REGISTERED-2026',
                    jurisdiction: 'United Arab Emirates (Federal Decree-Law on VAT & Corporate Tax)'
                },
                                'SYRIA-LAW4-DIGITAL-SIGN': {
                    title: 'سجل تجريبي — لا يمثل اعتماداً رسمياً أو قبولاً قضائياً',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by NSRC',
                    subject: 'S&R CoreSync Demo ERP Example — data residency not verified',
                    hash: 'sha256:3b99410912bc09138401923ba80194bc8819203914a09127811a0',
                    csid: 'SY-LAW4-ELECTRONIC-TRANSACTIONS-DEMO',
                    jurisdiction: 'Syrian Arab Republic (National Electronic Transactions & Data Sovereignty Law)'
                },
                'AAOIFI-SHARIA-770': {
                    title: 'سجل تجريبي — لا يمثل اعتماداً شرعياً أو تدقيقاً مستقلاً لـ AAOIFI',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by AAOIFI',
                    subject: 'S&R CoreSync Demo Treasury & Murabaha Example — no Sharia review performed',
                    hash: 'sha256:8910e54199cb40129841029ba87612304910e03fc9184201',
                    csid: 'AAOIFI-FIN-GOV-2026-770-DEMO',
                    jurisdiction: 'Global Islamic Financial Institutions Governance'
                },
                'MAS-TRM-SG-8820': {
                    title: 'سجل تجريبي — لا يمثل تحققاً من إرشادات MAS TRM',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by MAS',
                    subject: 'S&R CoreSync Demo Environment — Singapore example',
                    hash: 'sha256:29bb410912cb849102c77138ef902b4198fc1c149afbf4c899',
                    csid: 'MAS-NOTICE-644-CYBER-HYGIENE-DEMO',
                    jurisdiction: 'Demo example only — no MAS verification'
                },
                'APPI-TOKYO-JP-5531': {
                    title: 'سجل تجريبي — لا يمثل تحققاً من PPC Japan أو NTA',
                    signer: 'S&R CoreSync Demo Record — not issued or verified by PPC Japan',
                    subject: 'S&R CoreSync Asia Node (Tokyo Datacenter)',
                    hash: 'sha256:e439bb10491823ab9001389fa12bc0491820cc189914029b',
                    csid: 'JAPAN-APPI-JCT-QUALIFIED-2026',
                    jurisdiction: 'Japan (Act on the Protection of Personal Information)'
                },
                'ISO-98842-NL-AMS-2026': {
                    title: 'سجل تجريبي — لا يمثل شهادة ISO/IEC 27001 أو تدقيقاً مستقلاً',
                    signer: 'S&R CoreSync Demo Certificate Record — not an independent audit',
                    subject: 'S&R CoreSync Global ISMS 93 Operational Controls',
                    hash: 'sha256:4a9f20e83b194d6ca01948ba1203948bf12e88a09182049182',
                    csid: 'ISO-27001-DEMO-RECORD-NL-98842',
                    jurisdiction: 'Demo example only — no legal admissibility assessment'
                }
            };

            function runVerification(tokenId) {
                var token = tokenId || (certInput ? certInput.value.trim() : '');
                var record = certificatesDb[token] || {
                    title: 'تحاكي الواجهة التحقق التشفيري من بيانات العينة',
                    signer: 'S&R CoreSync Demo Certificate Record',
                    subject: 'Enterprise Sovereign Instance #' + token,
                    hash: 'sha256:' + Math.random().toString(16).substring(2, 12) + '...94a02',
                    csid: 'REG-VERIFIED-CERT-' + token,
                    jurisdiction: 'International Sovereign Recognition'
                };

                verifyTitle.textContent = record.title;
                verifyDetails.innerHTML = 
                    'Signer: ' + record.signer + '<br>' +
                    'Certificate Subject: ' + record.subject + '<br>' +
                    'Cryptographic Digest: ' + record.hash + '<br>' +
                    'Identifier / Stamp: ' + record.csid + '<br>' +
                    'Jurisdiction / Legal Scope: ' + record.jurisdiction + '<br>' +
                    'Status: Simulated Demo Verification — Ready for Technical Review.';
                resultDiv.style.display = 'block';
            }

            if (btnVerify) {
                btnVerify.addEventListener('click', function() {
                    runVerification(certInput ? certInput.value.trim() : '');
                });
            }

            var presetButtons = document.querySelectorAll('.btn-preset-token');
            presetButtons.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var token = btn.getAttribute('data-token');
                    if (certInput) {
                        certInput.value = token;
                    }
                    runVerification(token);
                });
            });

            // Region filter switcher logic
            var regionTabs = document.querySelectorAll('.region-tab-btn');
            var pillarCards = document.querySelectorAll('.pillar-card');
            var tableRows = document.querySelectorAll('#compliance-table tbody tr');

            regionTabs.forEach(function(tab) {
                tab.addEventListener('click', function() {
                    regionTabs.forEach(function(t) { t.classList.remove('active'); });
                    tab.classList.add('active');

                    var filter = tab.getAttribute('data-filter');

                    pillarCards.forEach(function(card) {
                        var cardRegion = card.getAttribute('data-region');
                        if (filter === 'all' || cardRegion === filter) {
                            card.classList.remove('hidden');
                        } else {
                            card.classList.add('hidden');
                        }
                    });

                    tableRows.forEach(function(row) {
                        var rowRegion = row.getAttribute('data-region');
                        if (filter === 'all' || rowRegion === filter) {
                            row.classList.remove('hidden-row');
                        } else {
                            row.classList.add('hidden-row');
                        }
                    });
                });
            });

            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    window.print();
                });
            }
        })();
    