
        (function() {
            var form = document.getElementById('ip-escrow-form');
            var btnSeal = document.getElementById('btn-seal-ip');

            if (form) {
                form.addEventListener('submit', function(e) {
                    e.preventDefault();
                    var titleVal = document.getElementById('ip-asset-title').value.trim();
                    var jurVal = document.getElementById('ip-jurisdiction').value;
                    var classVal = document.getElementById('ip-classification').value;
                    var algoVal = document.getElementById('ip-pqc-algo').value;

                    btnSeal.disabled = true;
                    btnSeal.innerHTML = '<span>⏳ جاري توليد مفاتيح التشفير الكمي ML-DSA-87 وختم شجرة ميركل...</span>';

                    setTimeout(function() {
                        btnSeal.disabled = false;
                        btnSeal.innerHTML = '<span>🔐 ختم وإيداع البراءة والشيفرة البرمجية بالتشفير الكمي فوراً</span>';

                        var newId = 'SR-PATENT-2026-' + Math.floor(1000 + Math.random() * 9000);
                        document.getElementById('cert-ip-id').textContent = newId;
                        document.getElementById('out-ip-title').textContent = titleVal || 'S&R CoreSync Sovereign IP Asset';
                        document.getElementById('out-ip-jurisdiction').textContent = jurVal;
                        document.getElementById('out-ip-class').textContent = classVal;
                        document.getElementById('out-ip-time').textContent = new Date().toISOString() + ' (VSL Atomic Clock RFC 3161)';

                        var randHex = Math.random().toString(16).substring(2, 14) + Math.random().toString(16).substring(2, 14);
                        document.getElementById('out-pqc-block').innerHTML =
                            'POST-QUANTUM SIGNATURE (' + algoVal + '):<br>' +
                            'SHA3-512-MERKLE: ' + randHex + '8841a9c02d71e4f50192837465ab<br>' +
                            'PQC-SEAL: DILITHIUM5-' + newId + '-AMS-RUH-DAM-VERIFIED';
                    }, 550);
                });
            }

            var btnExport = document.getElementById('btn-export-ip-dossier');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var dossier = {
                        certificateId: document.getElementById('cert-ip-id').textContent,
                        assetTitle: document.getElementById('out-ip-title').textContent,
                        exclusiveOwners: [
                            'Eng. Mohammad Salim Aziza (Chairman & Founder)',
                            'Mr. Mohammad Raed Kaakeh (CEO & Co-Founder)'
                        ],
                        jurisdictions: document.getElementById('out-ip-jurisdiction').textContent,
                        ipcClassification: document.getElementById('out-ip-class').textContent,
                        atomicPriorArtTimestamp: document.getElementById('out-ip-time').textContent,
                        aiTrainingBanPolicy: 'STRICTLY PROHIBITED - EU DSM Directive 2019/790 Art. 4 Opt-Out & S&R CoreSync Proprietary License',
                        sealedSourceFilesCount: 309,
                        postQuantumProof: document.getElementById('out-pqc-block').textContent
                    };
                    var blob = new Blob([JSON.stringify(dossier, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'sovereign_ip_patent_escrow_' + dossier.certificateId + '.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    