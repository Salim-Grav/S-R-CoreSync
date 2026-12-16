
        (function() {
            var terminal = document.getElementById('log-terminal');
            var feedback = document.getElementById('soar-feedback');
            var soarBtns = document.querySelectorAll('.btn-soar');
            
            var sampleEvents = [
                { sev: 'info', msg: 'WAF Rule #89201: TLS 1.3 handshake verified from NL-AMS client 185.12.94.10' },
                { sev: 'info', msg: 'Postgres KMS: Automatic Envelope key rotation executed on ams-db-01' },
                { sev: 'warn', msg: 'OAuth2 Rate Limit: 120 calls/min detected on /api/v1/invoices from 91.240.118.42' },
                { sev: 'crit', msg: 'IDS Alert [T1110.001]: Brute-force credentials stuffing thwarted on /auth/v2/sso' },
                { sev: 'info', msg: 'BGP Anycast: Clean traffic re-routed via AMS-IX node with latency 0.8ms' },
                { sev: 'warn', msg: 'eIDAS Time-stamp check: Minor clock drift corrected (+0.00002 ms) via VSL' },
                { sev: 'crit', msg: 'SIEM Core: Anomaly score 89/100 detected on worker container srx-calc-04' }
            ];

            function appendLog() {
                if (!terminal) return;
                var evt = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
                var now = new Date().toISOString().substring(11, 19);
                var div = document.createElement('div');
                div.className = 'log-item';
                div.innerHTML = '<span class="log-time">[' + now + ']</span> <span class="log-sev-' + evt.sev + '">[' + evt.sev.toUpperCase() + ']</span> <span>' + evt.msg + '</span>';
                terminal.prepend(div);
                if (terminal.childNodes.length > 25) {
                    terminal.removeChild(terminal.lastChild);
                }
            }

            for (var i = 0; i < 7; i++) {
                appendLog();
            }

            setInterval(appendLog, 2400);

            soarBtns.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var actionName = this.getAttribute('data-action');
                    if (feedback) {
                        feedback.innerHTML = '✓ تم تنفيذ إجراء [' + actionName + '] فورياً عبر SOAR Orchestrator في أمستردام بنجاح (زمن التنفيذ: 32ms).';
                        feedback.style.display = 'block';
                    }
                });
            });
        })();
    