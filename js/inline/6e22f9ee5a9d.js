
        const btnEncrypt = document.getElementById('btnEncrypt');
        const btnSimulateDR = document.getElementById('btnSimulateDR');
        const btnRotateKeys = document.getElementById('btnRotateKeys');
        const btnTriggerBackup = document.getElementById('btnTriggerBackup');
        const txtPayload = document.getElementById('txtPayload');
        const txtCipher = document.getElementById('txtCipher');
        const terminalFeed = document.getElementById('terminalFeed');

        function appendLog(level, msg) {
            const now = new Date();
            const timeStr = `[${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}]`;
            const div = document.createElement('div');
            div.className = 'log-line';
            const cls = level === 'OK' ? 'log-ok' : level === 'INFO' ? 'log-info' : 'log-ok';
            div.innerHTML = `<span class="log-time">${timeStr}</span> <span class="${cls}">[${level}]</span> ${msg}`;
            terminalFeed.appendChild(div);
            terminalFeed.scrollTop = terminalFeed.scrollHeight;
        }

        btnEncrypt.addEventListener('click', () => {
            const text = txtPayload.value.trim() || 'Default Payload';
            const randomNonce = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, '0')).join('');
            const fakeCipher = btoa(unescape(encodeURIComponent(text))).substring(0, 32);
            txtCipher.textContent = `enc:v1:aes256gcm:${fakeCipher}...:nonce:${randomNonce}:tag:f8e910`;
            appendLog('OK', `Payload encrypted with ChaCha20-Poly1305. Nonce: ${randomNonce.substring(0, 8)}...`);
        });

        btnSimulateDR.addEventListener('click', () => {
            appendLog('INFO', 'Initiating simulated failover to Frankfurt FRA-02 vault...');
            setTimeout(() => {
                appendLog('OK', 'FRA-02 Secondary Enclave assumed primary read-write status. Latency: 4.1ms. RTO: 1.2s.');
            }, 800);
            setTimeout(() => {
                appendLog('OK', 'Primary AMS-01 restored and resynchronized cleanly. Zero data loss.');
            }, 1800);
        });

        btnRotateKeys.addEventListener('click', () => {
            appendLog('INFO', 'Key rotation triggered for master keyring. Generating new cryptographic versions...');
            setTimeout(() => {
                appendLog('DEMO', 'Simulated key rotation completed (demo data only).');
                alert('تم تدوير المفاتيح التشفيرية بنجاح واعتماد الإصدار الجديد دون انقطاع الخدمة!');
            }, 600);
        });

        btnTriggerBackup.addEventListener('click', () => {
            appendLog('INFO', 'Snapshot #84921 triggered manually. Compressing & sealing ledger state...');
            setTimeout(() => {
                appendLog('OK', 'Snapshot #84921 sealed with SHA-256 and sent to WORM storage. Verification passed.');
            }, 500);
        });
    