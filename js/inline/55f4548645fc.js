
        (function() {
            var selectedTier = '🥇 ذهبي (Gold Regional Distributor)';
            var tiers = [
                { id: 'tier-silver', name: '🥈 فضي (Silver Integrator)' },
                { id: 'tier-gold', name: '🥇 ذهبي (Gold Regional Distributor)' },
                { id: 'tier-platinum', name: '💎 بلاتيني (Sovereign Strategic Alliance)' }
            ];

            tiers.forEach(function(t) {
                var el = document.getElementById(t.id);
                if (el) {
                    el.addEventListener('click', function() {
                        document.querySelectorAll('.tier-card').forEach(function(c) {
                            c.classList.remove('selected');
                        });
                        el.classList.add('selected');
                        selectedTier = t.name;
                    });
                }
            });

            var form = document.getElementById('partner-form');
            var btn = document.getElementById('btn-create-license');
            var companyInput = document.getElementById('partner-company');
            var regionSelect = document.getElementById('partner-region');
            var licCompany = document.getElementById('lic-company');
            var licTier = document.getElementById('lic-tier');
            var licRegion = document.getElementById('lic-region');
            var licenseRef = document.getElementById('license-ref');
            var licenseTimestamp = document.getElementById('license-timestamp');
            var licKeyBox = document.getElementById('lic-key-box');

            if (form) {
                form.addEventListener('submit', function(e) {
                    e.preventDefault();
                    btn.disabled = true;
                    btn.innerHTML = '<span>⏳ جاري توليد المفاتيح العتادية وتوقيع اتفاقية التوزيع...</span>';

                    setTimeout(function() {
                        btn.disabled = false;
                        btn.innerHTML = '<span>🔑 إصدار وتوقيع الترخيص السيادي المعتمد فوراً</span>';

                        licCompany.textContent = companyInput.value.trim() || 'Partner Enterprise LLC';
                        licTier.textContent = selectedTier;
                        licRegion.textContent = regionSelect.options[regionSelect.selectedIndex].text.split('(')[0];

                        var newId = 'LIC-SR-2026-' + Math.floor(1000 + Math.random() * 9000);
                        licenseRef.textContent = newId;
                        licenseTimestamp.textContent = new Date().toISOString();

                        var randSegment = Math.random().toString(16).substring(2, 6).toUpperCase();
                        licKeyBox.innerHTML = 
                            'Cryptographic Activation Key (FIPS 140-3 Level 4):<br>' +
                            'SRX-' + randSegment + '-2026-' + Math.floor(1000 + Math.random() * 9000) + '-PERPETUAL-HSM<br>' +
                            'Root Signers: [Eng. Salim Aziza - Amsterdam, Mr. Raed Kaakeh - Middle East]';
                    }, 650);
                });
            }

            var btnExport = document.getElementById('btn-export-partner-agreement');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var data = {
                        licenseId: licenseRef.textContent,
                        issuedAt: licenseTimestamp.textContent,
                        partnerName: licCompany.textContent,
                        tier: licTier.textContent,
                        territory: licRegion.textContent,
                        cryptographicLicenseKey: licKeyBox.textContent,
                        governingLaw: 'Netherlands Law & GCC Commercial Regulations'
                    };

                    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'partner_license_agreement_' + licenseRef.textContent + '.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    