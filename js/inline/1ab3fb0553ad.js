
        (function() {
            var slider = document.getElementById('concurrency-slider');
            var valDisplay = document.getElementById('concurrency-val');
            var btnStart = document.getElementById('btn-start-test');
            var btnStop = document.getElementById('btn-stop-test');
            var logFeed = document.getElementById('stress-log-feed');
            var statRps = document.getElementById('stat-rps');
            var vectorBtns = document.querySelectorAll('.vector-btn');
            var isRunning = true;
            var timer = null;

            if (slider && valDisplay) {
                slider.addEventListener('input', function() {
                    valDisplay.textContent = parseInt(this.value, 10).toLocaleString() + ' Req/s';
                });
            }

            vectorBtns.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    vectorBtns.forEach(function(b) { b.classList.remove('active'); });
                    this.classList.add('active');
                    addLog('VECTOR', 'Switched attack profile to: ' + this.querySelector('span').textContent, 'log-msg-info');
                });
            });

            function addLog(type, msg, cssClass) {
                if (!logFeed) return;
                var now = new Date();
                var timeStr = '[' + now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0') + ']';
                var div = document.createElement('div');
                div.className = 'log-entry';
                div.innerHTML = '<span class="log-time">' + timeStr + '</span><span class="' + (cssClass || 'log-msg-info') + '">[' + type + '] ' + msg + '</span>';
                logFeed.insertBefore(div, logFeed.firstChild);
                if (logFeed.children.length > 20) {
                    logFeed.removeChild(logFeed.lastChild);
                }
            }

            if (btnStart) {
                btnStart.addEventListener('click', function() {
                    isRunning = true;
                    addLog('START', 'Sovereign stress testing sequence initiated with 100% capacity.', 'log-msg-block');
                    if (statRps) statRps.textContent = '28,450 /s';
                });
            }

            if (btnStop) {
                btnStop.addEventListener('click', function() {
                    isRunning = false;
                    addLog('HALT', 'Stress test sequence suspended by operator.', 'log-msg-warn');
                    if (statRps) statRps.textContent = '1,200 /s';
                });
            }
        })();
    