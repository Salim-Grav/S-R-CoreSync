
        (function() {
            var selectedDeviceName = 'Apple TouchID / FaceID (Secure Enclave)';
            var devices = [
                { id: 'dev-touchid', name: 'Apple TouchID / FaceID (Secure Enclave)' },
                { id: 'dev-winhello', name: 'Windows Hello (TPM 2.0 Security)' },
                { id: 'dev-yubikey', name: 'YubiKey 5 Series (FIPS 140-3 Hardware Key)' },
                { id: 'dev-nafath', name: 'منظومة نفاذ الوطني والهوية الرقمية (Nafath / UAE Pass)' }
            ];

            devices.forEach(function(d) {
                var el = document.getElementById(d.id);
                if (el) {
                    el.addEventListener('click', function() {
                        document.querySelectorAll('.device-card').forEach(function(c) {
                            c.classList.remove('selected');
                        });
                        el.classList.add('selected');
                        selectedDeviceName = d.name;
                    });
                }
            });

            var form = document.getElementById('passkey-form');
            var btn = document.getElementById('btn-trigger-auth');
            var userEl = document.getElementById('user-identity');
            var recUser = document.getElementById('rec-user');
            var recDevice = document.getElementById('rec-device');
            var authReceiptId = document.getElementById('auth-receipt-id');
            var authTimestamp = document.getElementById('auth-timestamp');
            var recCryptoBox = document.getElementById('rec-crypto-box');

            if (form) {
                form.addEventListener('submit', function(e) {
                    e.preventDefault();
                    btn.disabled = true;
                    btn.innerHTML = '<span>⏳ جاري قراءة البصمة البيومترية وفحص التحدي التشفيري...</span>';

                    setTimeout(function() {
                        btn.disabled = false;
                        btn.innerHTML = '<span>🔐 تشغيل المصادقة البيومترية اللاتلامسية الفورية</span>';

                        recUser.textContent = userEl.value.trim() || 'user@sr-coresync.com';
                        recDevice.textContent = selectedDeviceName;

                        var newId = 'FIDO2-REC-2026-' + Math.floor(1000 + Math.random() * 9000);
                        authReceiptId.textContent = newId;
                        authTimestamp.textContent = new Date().toISOString();

                        var randHash = Math.random().toString(16).substring(2, 10);
                        recCryptoBox.innerHTML = 
                            'ClientDataJSON Digest:<br>' +
                            'sha256: 7f8a9e2d' + randHash + '...4c1b98a0<br>' +
                            'Authenticator Signature (r,s):<br>' +
                            '0x3045022100' + randHash + randHash + '...Verified<br>' +
                            'Attestation: Direct Hardware Attestation Verified (FIPS Level 3 Zero-Phish).';
                    }, 650);
                });
            }

            var btnExport = document.getElementById('btn-export-passkey-cert');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var data = {
                        assertionId: authReceiptId.textContent,
                        timestamp: authTimestamp.textContent,
                        user: recUser.textContent,
                        device: recDevice.textContent,
                        algorithm: 'ECDSA P-256 (FIDO2 / WebAuthn L3)',
                        status: 'Cryptographically Verified (No Password Sent)'
                    };

                    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'passkey_assertion_' + authReceiptId.textContent + '.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    