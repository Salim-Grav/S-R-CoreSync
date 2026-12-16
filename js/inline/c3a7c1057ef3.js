
        (function() {
            var btn = document.getElementById('btn-lock-record');
            var docTypeEl = document.getElementById('doc-type');
            var docRefEl = document.getElementById('doc-ref');
            var retentionEl = document.getElementById('retention-period');
            var legalHoldEl = document.getElementById('legal-hold-toggle');

            var receiptId = document.getElementById('receipt-id');
            var rType = document.getElementById('r-type');
            var rTimestamp = document.getElementById('r-timestamp');
            var rExpiry = document.getElementById('r-expiry');
            var rLegalHold = document.getElementById('r-legal-hold');
            var rHash = document.getElementById('r-hash');

            if (btn && docTypeEl && docRefEl && retentionEl && legalHoldEl) {
                btn.addEventListener('click', function() {
                    var docType = docTypeEl.options[docTypeEl.selectedIndex].text;
                    var docRef = docRefEl.value.trim() || 'SR-WORM-DOC-2026';
                    var years = retentionEl.value;
                    var isLegalHold = legalHoldEl.checked;

                    var now = new Date();
                    var timeStr = now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

                    var expiryText = '';
                    if (years === 'PERMANENT') {
                        expiryText = 'دائم مدى الحياة (No Expiry Date)';
                    } else {
                        var expiryYear = now.getFullYear() + parseInt(years, 10);
                        expiryText = expiryYear + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' (' + years + ' Years Immutable)';
                    }

                    var randHex = Math.random().toString(16).substring(2, 10);
                    receiptId.textContent = 'WORM-SEAL-' + now.getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000);
                    rType.textContent = docType;
                    rTimestamp.textContent = timeStr;
                    rExpiry.textContent = expiryText;
                    rLegalHold.textContent = isLegalHold ? 'مفعل (قفل قضائي احترازي نشط)' : 'غير مفعل (يخضع للمدة المقررة)';

                    rHash.innerHTML = 
                        'Merkle Root: sha256:' + randHex + '9041b38f8812c99a4192b0c399182390a4178ea01923fa8102c918<br>' +
                        'Object Lock: SEC-17A-4-COMPLIANCE-MODE (' + docRef + ')<br>' +
                        'Chain Digest: 0x' + randHex + 'c84b1239aa8e45f918bb0234acfe188204910248abec71a0941829e84b';
                });
            }
        })();
    