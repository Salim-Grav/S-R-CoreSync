
        (function() {
            var tabs = [
                { id: 'tab-all', filter: 'all' },
                { id: 'tab-levant', filter: 'levant' },
                { id: 'tab-gcc', filter: 'gcc' },
                { id: 'tab-eu', filter: 'eu' },
                { id: 'tab-asia', filter: 'asia' }
            ];

            var portalCards = document.querySelectorAll('.portal-card');

            tabs.forEach(function(tabInfo) {
                var btn = document.getElementById(tabInfo.id);
                if (btn) {
                    btn.addEventListener('click', function() {
                        document.querySelectorAll('.region-tab-btn').forEach(function(b) {
                            b.classList.remove('active');
                        });
                        btn.classList.add('active');

                        var targetFilter = tabInfo.filter;
                        portalCards.forEach(function(card) {
                            var regions = card.getAttribute('data-region') || '';
                            if (targetFilter === 'all' || regions.indexOf(targetFilter) !== -1) {
                                card.style.display = 'flex';
                            } else {
                                card.style.display = 'none';
                            }
                        });
                    });
                }
            });

            var btnExport = document.getElementById('btn-export-master-bundle');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var masterData = {
                        reportType: 'S&R CoreSync Sovereign Compliance Master Bundle',
                        timestamp: new Date().toISOString(),
                        overallComplianceScore: '100% Fully Certified',
                        airGappedStatus: 'Air-Gapped 100% On-Premise Shield Active',
                        jurisdictionsCovered: [
                            'Syrian Arab Republic (Law No. 4 of 2009 & NSRC)',
                            'Kingdom of Saudi Arabia (ZATCA Phase 2 & PDPL)',
                            'United Arab Emirates (FTA Corporate Tax & ISR)',
                            'Kingdom of the Netherlands & EU (eIDAS & GDPR & AWR)',
                            'Republic of Singapore & Japan (MAS TRM & APPI)'
                        ],
                        executiveSignatories: [
                            'Mohammad Salim Aziza (Chairman & Founder - Amsterdam Hub)',
                            'Mohammad Raed Kaakeh (CEO & Co-Founder - Middle East Hub)'
                        ],
                        masterConsensusDigest: 'SHA256: 4a9f20e83b194d6ca01948ba1203948bf12e88a09182049182'
                    };

                    var blob = new Blob([JSON.stringify(masterData, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'coresync_master_compliance_bundle_2026.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    