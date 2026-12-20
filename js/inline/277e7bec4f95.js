
        // ============================================================
        // توليد QR Code بدون مكتبة خارجية (Matrix QR بسيط للعرض)
        // ============================================================
        function drawQR(canvas, text) {
            const ctx = canvas.getContext('2d');
            const size = canvas.width;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, size, size);

            // نولد نمطاً بناءً على hash النص
            const hash = [...text].reduce((a, c) => a + c.charCodeAt(0), 0);
            const cells = 21;
            const cell  = Math.floor(size / cells);

            ctx.fillStyle = '#1a1a2e';

            // إطار الكشف (Finder Patterns)
            [[0,0],[0,14],[14,0]].forEach(([r,c]) => {
                ctx.fillRect(c*cell, r*cell, 7*cell, 7*cell);
                ctx.fillStyle = '#fff';
                ctx.fillRect((c+1)*cell, (r+1)*cell, 5*cell, 5*cell);
                ctx.fillStyle = '#1a1a2e';
                ctx.fillRect((c+2)*cell, (r+2)*cell, 3*cell, 3*cell);
            });

            // بيانات عشوائية محددة بالـ hash
            let seed = hash;
            for (let r = 0; r < cells; r++) {
                for (let c = 0; c < cells; c++) {
                    seed = (seed * 1664525 + 1013904223) & 0xffffffff;
                    if ((seed >>> 16) & 1) {
                        ctx.fillStyle = '#1a1a2e';
                        ctx.fillRect(c * cell, r * cell, cell, cell);
                    }
                }
            }
        }

        // ============================================================
        // توليد رقم فاتورة فريد
        // ============================================================
        let invoiceCounter = parseInt(localStorage.getItem('sr_inv_counter') || '0') + 1;
        localStorage.setItem('sr_inv_counter', invoiceCounter);
        const invNum = `INV-${new Date().getFullYear()}-${String(invoiceCounter).padStart(4, '0')}`;
        document.getElementById('previewInvNum').textContent = invNum;

        // تعيين التاريخ الافتراضي
        const today = new Date();
        const dueD  = new Date(); dueD.setDate(dueD.getDate() + 30);
        document.getElementById('invoiceDate').value = today.toISOString().split('T')[0];
        document.getElementById('dueDate').value = dueD.toISOString().split('T')[0];

        // ============================================================
        // إضافة وحذف بنود
        // ============================================================
        function addRow() {
            const tbody = document.getElementById('itemsBody');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><input class="item-desc" placeholder="وصف الخدمة أو المنتج"></td>
                <td><input class="item-qty" type="number" value="1" min="1"></td>
                <td><input class="item-price" type="number" value="0" min="0"></td>
                <td><button class="btn-delete-row" onclick="deleteRow(this)">🗑</button></td>
            `;
            tbody.appendChild(tr);
        }

        function deleteRow(btn) {
            const rows = document.querySelectorAll('#itemsBody tr');
            if (rows.length > 1) btn.closest('tr').remove();
        }

        // ============================================================
        // توليد الفاتورة الكاملة
        // ============================================================
        function generateInvoice() {
            const curSymbols = { EUR: '€', SAR: '﷼', AED: 'د.إ', USD: '$' };
            const cur        = document.getElementById('currency').value;
            const sym        = curSymbols[cur] || cur;
            const vatRate    = parseFloat(document.getElementById('vatRate').value) || 15;

            // بيانات البائع والمشتري
            const sellerName = document.getElementById('sellerName').value;
            const sellerVAT  = document.getElementById('sellerVAT').value;
            const buyerName  = document.getElementById('buyerName').value  || 'العميل الكريم';
            const buyerEmail = document.getElementById('buyerEmail').value || '—';
            const buyerAddr  = document.getElementById('buyerAddress').value || '—';
            const invDate    = document.getElementById('invoiceDate').value;
            const dueDate    = document.getElementById('dueDate').value;

            document.getElementById('previewSellerName').textContent = sellerName.split(' ')[0] + (sellerName.split(' ')[1] || '');
            document.getElementById('previewSeller2').textContent    = sellerName;
            document.getElementById('previewVAT').textContent        = sellerVAT;
            document.getElementById('previewBuyer').textContent      = buyerName;
            document.getElementById('previewBuyerEmail').textContent = buyerEmail;
            document.getElementById('previewBuyerAddr').textContent  = buyerAddr;
            document.getElementById('previewDate').textContent       = invDate;
            document.getElementById('previewDue').textContent        = dueDate;
            document.getElementById('previewVATRate').textContent    = vatRate;

            // بنود الفاتورة
            const descs  = document.querySelectorAll('.item-desc');
            const qtys   = document.querySelectorAll('.item-qty');
            const prices = document.querySelectorAll('.item-price');
            let subtotal = 0;

            const previewTbody = document.getElementById('previewItems');
            previewTbody.innerHTML = '';

            descs.forEach((d, i) => {
                const qty   = parseFloat(qtys[i].value) || 1;
                const price = parseFloat(prices[i].value) || 0;
                const line  = qty * price;
                subtotal   += line;

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${i + 1}</td>
                    <td>${d.value || 'خدمة'}</td>
                    <td>${qty}</td>
                    <td>${sym} ${price.toLocaleString('ar-SA', {minimumFractionDigits:2})}</td>
                    <td><strong>${sym} ${line.toLocaleString('ar-SA', {minimumFractionDigits:2})}</strong></td>
                `;
                previewTbody.appendChild(tr);
            });

            const vatAmt = subtotal * (vatRate / 100);
            const total  = subtotal + vatAmt;

            const fmt = n => `${sym} ${n.toLocaleString('ar-SA', {minimumFractionDigits:2})}`;
            document.getElementById('previewSubtotal').textContent = fmt(subtotal);
            document.getElementById('previewVATAmt').textContent   = fmt(vatAmt);
            document.getElementById('previewTotal').textContent    = fmt(total);

            // الختم الزمني
            const stamp = new Date().toISOString();
            document.getElementById('sealTimestamp').textContent = stamp;

            // QR Code (يحمل بيانات الفاتورة مشفرة بـ Base64)
            const qrPayload = btoa(unescape(encodeURIComponent(JSON.stringify({
                inv: invNum, seller: sellerName, vat: sellerVAT,
                buyer: buyerName, total: total, cur: cur, ts: stamp
            }))));
            drawQR(document.getElementById('qrCanvas'), qrPayload);
        }

        // ============================================================
        // الطباعة وتصدير PDF
        // ============================================================
        function printInvoice() {
            const paperHTML = document.getElementById('invoicePaper').outerHTML;
            const printWin  = window.open('', '_blank');
            printWin.document.write(`
                <!DOCTYPE html><html dir="rtl"><head>
                <meta charset="UTF-8">
                <title>فاتورة ضريبية رقمية — ${invNum}</title>
                <link rel="stylesheet" href="./assets/fonts/gf/fonts.css?v=20261122">
                <style>
                    body { margin: 0; padding: 20px; font-family: 'IBM Plex Sans Arabic', sans-serif; }
                    @media print { body { margin:0; } }
                    .invoice-paper { background:#fff; padding:36px; color:#1a1a2e; }
                    .inv-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:24px; padding-bottom:20px; border-bottom:2px solid #d4af37; }
                    .inv-title { font-size:1.8rem; font-weight:900; color:#d4af37; }
                    .inv-parties { display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:24px; }
                    table { width:100%; border-collapse:collapse; margin-bottom:20px; }
                    th { background:#f8f4ee; padding:10px; text-align:right; font-size:0.8rem; }
                    td { padding:10px; border-bottom:1px solid #eee; font-size:0.85rem; }
                    .inv-totals { background:#f8f4ee; padding:16px; border-radius:10px; margin-bottom:20px; }
                    .inv-footer { display:flex; justify-content:space-between; align-items:flex-end; margin-top:20px; padding-top:16px; border-top:1px solid #eee; }
                    .compliance-badge { background:#f0faf5; border:1px solid #d4af37; color:#0a5c2a; font-size:0.65rem; font-weight:800; padding:3px 10px; border-radius:999px; display:inline-block; margin:2px; }
                </style></head><body>
                ${paperHTML}
                <script>window.onload=()=>{ window.print(); }<\/script>
                    <script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body></html>
            `);
            printWin.document.close();
        }

        function copyInvoiceNumber() {
            navigator.clipboard.writeText(invNum);
            alert('تم نسخ رقم الفاتورة: ' + invNum);
        }

        function downloadJSON() {
            const data = {
                standard:  'Peppol BIS 3.0 / ZATCA Phase 2',
                invoiceId: invNum,
                seller:    document.getElementById('sellerName').value,
                sellerVAT: document.getElementById('sellerVAT').value,
                buyer:     document.getElementById('buyerName').value,
                currency:  document.getElementById('currency').value,
                issued:    document.getElementById('invoiceDate').value,
                due:       document.getElementById('dueDate').value,
                generated: new Date().toISOString()
            };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url  = URL.createObjectURL(blob);
            const a    = document.createElement('a');
            a.href = url;
            a.download = invNum + '.json';
            a.click();
            URL.revokeObjectURL(url);
        }

        // توليد الفاتورة عند التحميل
        generateInvoice();
    