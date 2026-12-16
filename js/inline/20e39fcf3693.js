
        const catalog = [
            { name: 'قهوة اسبريسو', price: 3.50, vat: 0.09, barcode: '8710400012345' },
            { name: 'شطيرة غداء', price: 7.50, vat: 0.09, barcode: '8710400023456' },
            { name: 'استشارة محاسبية', price: 120.00, vat: 0.21, barcode: '8710400034567' },
            { name: 'محطة كاشير POS', price: 250.00, vat: 0.21, barcode: '8710400045678' }
        ];
        let items = [{ name: 'قهوة اسبريسو', price: 3.50, qty: 2 }];
        let streamObj = null;

        function playBeep(freq = 1200) {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, ctx.currentTime);
                gain.gain.setValueAtTime(0.08, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.12);
            } catch(e) {}
        }

        function render() {
            let tot = 0;
            const container = document.getElementById('slipItems');
            container.innerHTML = items.map(i => {
                tot += i.price * i.qty;
                return `<div class="slip-row"><span>${i.qty}x ${i.name}</span><span>€ ${(i.price * i.qty).toFixed(2)}</span></div>`;
            }).join('');
            document.getElementById('slipTot').innerText = `€ ${tot.toFixed(2)}`;
        }

        function add(n, p, v, barcode) {
            const f = items.find(x => x.name === n);
            if (f) f.qty++;
            else items.push({ name: n, price: p, qty: 1, barcode: barcode });
            render();
        }

        function clearCart() { items = []; render(); }
        function pay() { alert('🎉 تم إتمام الدفع بنجاح وترحيل القيد للـ ERP وطباعة الإيصال!'); }

        function openCamScanner() {
            document.getElementById('camModal').classList.add('active');
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
                    .then(stream => {
                        streamObj = stream;
                        const v = document.getElementById('webcamVideo');
                        v.setAttribute('playsinline', '');
                        v.playsInline = true;
                        v.srcObject = stream;
                        v.play().catch(() => {});
                    }).catch(() => {});
            }
        }

        function closeCamScanner() {
            document.getElementById('camModal').classList.remove('active');
            if (streamObj) {
                streamObj.getTracks().forEach(t => t.stop());
                streamObj = null;
            }
        }

        function scanBarcode(code) {
            playBeep(1200);
            closeCamScanner();
            const prod = catalog.find(p => p.barcode === code) || catalog[0];
            add(prod.name, prod.price, prod.vat, prod.barcode);
            alert(`✓ تم مسح الباركود [${code}] وإضافة [${prod.name}] إلى سلة الكاشير!`);
        }

        render();
    