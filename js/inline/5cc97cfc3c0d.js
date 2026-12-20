
        const payloads = {
            'payment.succeeded': {
                event: 'payment.succeeded',
                id: 'evt_' + Math.floor(Date.now() / 1000),
                amount: 16093.00,
                currency: 'EUR',
                client: 'شركة مجموعة الذهب',
                timestamp: new Date().toISOString(),
                signature: 'hmac_sha256_b41a99...'
            },
            'order.created': {
                event: 'order.created',
                order_id: 'ORD-2026-884',
                items_count: 3,
                total: 4500.00,
                store: 'متجر نوفيلا الفاخر',
                timestamp: new Date().toISOString()
            },
            'contract.signed': {
                event: 'contract.signed',
                contract_ref: 'CTRCT-2026-0042',
                signee: 'محمد السالم',
                verified: true,
                timestamp: new Date().toISOString()
            },
            'invoice.issued': {
                event: 'invoice.issued',
                invoice_num: 'INV-2026-0128',
                vat_amount: 2793.00,
                qr_verified: true,
                timestamp: new Date().toISOString()
            }
        };

        function updatePayloadPreview() {
            const ev = document.getElementById('eventTypeSelect').value;
            const data = payloads[ev] || payloads['payment.succeeded'];
            document.getElementById('jsonPayloadDisplay').textContent = JSON.stringify(data, null, 2);
        }

        function dispatchTestWebhook() {
            const ev = document.getElementById('eventTypeSelect').value;
            const toast = document.getElementById('toastNotification');
            toast.textContent = `✅ تم إرسال وتسليم حدث (${ev}) بنجاح (Status: 200 OK)!`;
            toast.style.display = 'block';

            // إضافة السجل للجدول
            const tbody = document.getElementById('logsTableBody');
            const tr = document.createElement('tr');
            const timeStr = new Date().toLocaleTimeString('ar-SA');
            const evtId = 'evt_' + Math.floor(Date.now() / 1000);
            
            tr.innerHTML = `
                <td><strong style="color:#ffffff;">${ev}</strong><br><span style="font-size:0.75rem; color:#94a3b8; font-family:monospace;">${evtId}</span></td>
                <td><span class="status-badge success">200 OK</span></td>
                <td><span style="font-family:monospace;">${Math.floor(Math.random() * 50 + 60)}ms</span></td>
                <td>${timeStr}</td>
                <td><button class="btn-replay" onclick="replayEvent('${evtId}')">إعادة إرسال ↻</button></td>
            `;
            tbody.insertBefore(tr, tbody.firstChild);

            setTimeout(() => { toast.style.display = 'none'; }, 3000);
        }

        function replayEvent(id) {
            const toast = document.getElementById('toastNotification');
            toast.textContent = `↻ تمت إعادة إرسال الحدث [${id}] بنجاح (200 OK)!`;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2500);
        }

        updatePayloadPreview();
    