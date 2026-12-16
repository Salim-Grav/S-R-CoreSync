
        (function() {
            var btn = document.getElementById('btn-run-simulation');
            var endpointEl = document.getElementById('sim-endpoint');
            var tierEl = document.getElementById('sim-tier');
            var rateEl = document.getElementById('sim-rate');
            var statusBadge = document.getElementById('response-status-badge');
            var responseBody = document.getElementById('response-body');

            if (btn && endpointEl && tierEl && rateEl && statusBadge && responseBody) {
                btn.addEventListener('click', function() {
                    var endpoint = endpointEl.value;
                    var tier = tierEl.value;
                    var rate = rateEl.value;
                    var now = new Date().toISOString();

                    if (rate === 'flood' && tier === 'standard') {
                        statusBadge.className = 'status-pill status-429';
                        statusBadge.textContent = 'HTTP 429 TOO MANY REQUESTS';
                        responseBody.innerHTML = 
                            'HTTP/2 429 Too Many Requests\n' +
                            'Date: ' + now + '\n' +
                            'Server: SR-CoreSync-Gateway/3.4\n' +
                            'X-RateLimit-Limit: 1000\n' +
                            'X-RateLimit-Remaining: 0\n' +
                            'X-RateLimit-Reset: 42\n' +
                            'Retry-After: 42\n' +
                            'Content-Type: application/json; charset=utf-8\n\n' +
                            '{\n' +
                            '  "error": "rate_limit_exceeded",\n' +
                            '  "message": "Token bucket empty. High traffic burst throttled to protect Sovereign ERP services.",\n' +
                            '  "tier": "' + tier + '",\n' +
                            '  "policy": "leaky_bucket_strict",\n' +
                            '  "action": "Upgrade to Enterprise VIP or wait for bucket refill."\n' +
                            '}';
                    } else {
                        statusBadge.className = 'status-pill status-200';
                        statusBadge.textContent = 'HTTP 200 OK';
                        var remaining = tier === 'sovereign' ? 999999 : (tier === 'enterprise' ? 9840 : 420);
                        responseBody.innerHTML = 
                            'HTTP/2 200 OK\n' +
                            'Date: ' + now + '\n' +
                            'Server: SR-CoreSync-Gateway/3.4\n' +
                            'X-RateLimit-Limit: ' + (tier === 'sovereign' ? 'UNLIMITED' : (tier === 'enterprise' ? 10000 : 1000)) + '\n' +
                            'X-RateLimit-Remaining: ' + remaining + '\n' +
                            'X-RateLimit-Reset: 60\n' +
                            'X-Gateway-Latency: 1.08ms\n' +
                            'X-Signature-HMAC: sha256=e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\n' +
                            'Content-Type: application/json; charset=utf-8\n\n' +
                            '{\n' +
                            '  "success": true,\n' +
                            '  "endpoint": "' + endpoint + '",\n' +
                            '  "tier": "' + tier + '",\n' +
                            '  "auth_principal": "sovereign_client_78912",\n' +
                            '  "edge_node": "ams-01.coresync.eu",\n' +
                            '  "data": {\n' +
                            '    "transaction_verified": true,\n' +
                            '    "timestamp": "' + now + '"\n' +
                            '  }\n' +
                            '}';
                    }
                });
            }
        })();
    