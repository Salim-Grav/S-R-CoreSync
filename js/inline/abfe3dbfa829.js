
        (function() {
            var btnGen = document.getElementById('btn-generate-stamp');
            var stampRes = document.getElementById('stamp-result');
            var stampDetails = document.getElementById('stamp-details');
            var btnVerify = document.getElementById('btn-verify-stamp');
            var verifyRes = document.getElementById('verify-result');

            if (btnGen && stampRes && stampDetails) {
                btnGen.addEventListener('click', function() {
                    var docType = document.getElementById('doc-type').value;
                    var docId = document.getElementById('doc-id').value || 'DOC-AUTO-2026';
                    var now = new Date().toISOString();
                    var randomSerial = Math.floor(Math.random() * 900000000 + 100000000);
                    var mockHash = '0x' + Array.from(crypto.getRandomValues(new Uint8Array(32)))
                        .map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');

                    stampDetails.innerHTML = 
                        'Token Serial Number: ' + randomSerial + '<br>' +
                        'Document Identifier: ' + docId + ' (' + docType + ')<br>' +
                        'Sample Timestamp: ' + now + '<br>' +
                        'SHA-256 Digest: ' + mockHash + '<br>' +
                        'Demo Signer: S&R CoreSync Local Simulator (Not a QTSA)<br>' +
                        'Policy: Demo Simulation Only — No QTSA or Legal Admissibility';
                    
                    stampRes.style.display = 'block';
                });
            }

            if (btnVerify && verifyRes) {
                btnVerify.addEventListener('click', function() {
                    verifyRes.style.display = 'block';
                });
            }
        })();
    