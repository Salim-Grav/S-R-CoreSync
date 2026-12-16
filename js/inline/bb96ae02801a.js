
        const CLIENTS_DATA = [
            {
                name: "Demo Client 1",
                addr: "Demo Address",
                tax: "DEMO-TAX-001",
                contact: "Demo Contact",
                pkg: "Business Pro Suite (ERP + Autonomous AI)",
                sku: "SRC-AI-PRO-2026",
                price: 2890.00,
                method: "Demo Payment Method 1"
            },
            {
                name: "Demo Client 2",
                addr: "Demo Address",
                tax: "DEMO-TAX-002",
                contact: "Demo Contact",
                pkg: "Sovereign Enterprise Cloud & Private AI",
                sku: "SRC-SOV-ENT-2026",
                price: 5400.00,
                method: "Demo Payment Method 2"
            },
            {
                name: "Demo Client 3",
                addr: "Demo Address",
                tax: "DEMO-TAX-003",
                contact: "Demo Contact",
                pkg: "Core Starter ERP Cloud Suite",
                sku: "SRC-ERP-START-2026",
                price: 1490.00,
                method: "Demo Payment Method 3"
            },
            {
                name: "Demo Client 4",
                addr: "Demo Address",
                tax: "DEMO-TAX-004",
                contact: "Demo Contact",
                pkg: "Sovereign Enterprise Cloud & Private AI",
                sku: "SRC-SOV-ENT-2026",
                price: 5400.00,
                method: "Demo Payment Method 4"
            },
            {
                name: "Demo Client 5",
                addr: "Demo Address",
                tax: "DEMO-TAX-005",
                contact: "Demo Contact",
                pkg: "Business Pro Suite (ERP + Autonomous AI)",
                sku: "SRC-AI-PRO-2026",
                price: 2890.00,
                method: "Demo Payment Method 5"
            },
            {
                name: "Demo Client 6",
                addr: "Demo Address",
                tax: "DEMO-TAX-006",
                contact: "Demo Contact",
                pkg: "Sovereign Enterprise Cloud & Private AI",
                sku: "SRC-SOV-ENT-2026",
                price: 5400.00,
                method: "Demo Payment Method 6"
            }
        ];

        function selectClientForInvoice(index) {
            const c = CLIENTS_DATA[index];
            if (!c) return;

            document.getElementById('inv-client-name').textContent = c.name;
            document.getElementById('inv-client-addr').textContent = c.addr;
            document.getElementById('inv-client-tax').textContent = c.tax;
            document.getElementById('inv-client-contact').textContent = c.contact;
            document.getElementById('inv-method').textContent = c.method;

            const subtotal = c.price;
            const btwRate = c.addr.includes('Netherlands') ? 0.21 : 0.0;
            const tax = subtotal * btwRate;
            const total = subtotal + tax;

            document.getElementById('inv-items-body').innerHTML = `
                <tr>
                    <td>
                        <strong>${c.pkg}</strong>
                        <div class="inv-item-sku">SKU: ${c.sku} • Monthly Sovereign Cloud Subscription & Support</div>
                    </td>
                    <td>1</td>
                    <td>€${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td><strong>€${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></td>
                </tr>
            `;

            document.getElementById('inv-subtotal').textContent = '€' + subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 });
            document.getElementById('inv-tax').textContent = (btwRate > 0 ? '€' + tax.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '€0.00 (EU Reverse Charge / 0%)');
            document.getElementById('inv-total').textContent = '€' + total.toLocaleString('en-US', { minimumFractionDigits: 2 });
            document.getElementById('inv-num').textContent = 'INV-SRC-2026-' + (1040 + index);
        }

        function simulatePaymentSettlement() {
            const stream = document.getElementById('ledger-stream');
            const now = new Date();
            const timeStr = now.toISOString().slice(0, 16).replace('T', ' ');
            const randId = Math.floor(10000 + Math.random() * 90000);
            
            const newRow = document.createElement('div');
            newRow.className = 'ledger-row confirmed';
            newRow.innerHTML = `
                <span>[${timeStr}] DEMO-TXN-${randId}</span>
                <span>€2,890.00 EUR (Simulated Settlement)</span>
                <span>SIMULATED (Demo Settlement — Not PSD2 Verified)</span>
            `;
            stream.insertBefore(newRow, stream.firstChild);
        }

        function copyInvoiceSummary() {
            const name = document.getElementById('inv-client-name').textContent;
            const total = document.getElementById('inv-total').textContent;
            const num = document.getElementById('inv-num').textContent;
            const text = `فاتورة رقم: ${num}\nالعميل: ${name}\nالإجمالي: ${total}\nحالة الدفع: مدفوعة ومؤكدة بنظام التحصيل اللحظي S&R CoreSync.`;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text);
            }
        }

        document.querySelectorAll('.js-select-invoice').forEach(function (btn) {
            btn.addEventListener('click', function () {
                selectClientForInvoice(Number(btn.getAttribute('data-client-index')) || 0);
            });
        });

        const printBtn = document.getElementById('btn-print-invoice');
        if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

        const settleBtn = document.getElementById('btn-simulate-settlement');
        if (settleBtn) settleBtn.addEventListener('click', simulatePaymentSettlement);

        const copyBtn = document.getElementById('btn-copy-invoice');
        if (copyBtn) copyBtn.addEventListener('click', copyInvoiceSummary);

        // Support deep-linked invoice numbers (?invoice=INV-2601&supplier=...)
        (function initFromQuery() {
            const params = new URLSearchParams(window.location.search);
            const inv = params.get('invoice');
            const sup = params.get('supplier');
            const net = parseFloat(params.get('net') || '0');
            const vat = parseFloat(params.get('vat') || '0');
            if (inv) {
                document.getElementById('inv-num').textContent = inv;
                if (sup) document.getElementById('inv-client-name').textContent = sup;
                if (net > 0) {
                    const gross = net + vat;
                    document.getElementById('inv-subtotal').textContent = '€' + net.toLocaleString('en-US', { minimumFractionDigits: 2 });
                    document.getElementById('inv-tax').textContent = '€' + vat.toLocaleString('en-US', { minimumFractionDigits: 2 });
                    document.getElementById('inv-total').textContent = '€' + gross.toLocaleString('en-US', { minimumFractionDigits: 2 });
                }
            }
        })();
    