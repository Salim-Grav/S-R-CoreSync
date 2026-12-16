
        (function() {
            var btn = document.getElementById('btn-execute-multisig');
            var templateEl = document.getElementById('contract-template');
            var clientNameEl = document.getElementById('client-name');
            var displaySignerEl = document.getElementById('display-client-signer');

            var cId = document.getElementById('c-id');
            var cTitle = document.getElementById('c-template-title');
            var cTimestamp = document.getElementById('c-timestamp');
            var cMultisigHash = document.getElementById('c-multisig-hash');

            if (clientNameEl && displaySignerEl) {
                clientNameEl.addEventListener('input', function() {
                    displaySignerEl.textContent = 'المفوض عن: ' + (clientNameEl.value.trim() || 'الجهة المتعاقدة');
                });
            }

            if (btn && templateEl && clientNameEl) {
                btn.addEventListener('click', function() {
                    var title = templateEl.options[templateEl.selectedIndex].text;
                    var client = clientNameEl.value.trim() || 'الجهة المتعاقدة';
                    var now = new Date();
                    var timeStr = now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

                    var randHex1 = Math.random().toString(16).substring(2, 10);
                    var randHex2 = Math.random().toString(16).substring(2, 10);
                    var randHex3 = Math.random().toString(16).substring(2, 10);

                    cId.textContent = 'SR-CONTRACT-' + now.getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000);
                    cTitle.textContent = title;
                    cTimestamp.textContent = timeStr;

                    cMultisigHash.innerHTML = 
                        'Signer 1 [Amsterdam - M. Salim Aziza]: ed25519:' + randHex1 + '7c20a84d913bf891104eab9001389f419<br>' +
                        'Signer 2 [Riyadh/Dubai - M. Raed Kaakeh]: secp256k1:' + randHex2 + 'fa8819203914a09127810da77c19902ba<br>' +
                        'Signer 3 [' + client + ']: ed25519:' + randHex3 + '8910e54199cb40129841029ba87612304910e0<br>' +
                        'Consensus Root Hash: sha256:' + randHex1 + randHex2 + '9b8e21f450912cb849102c77138ef902b41';
                });
            }
        })();
    