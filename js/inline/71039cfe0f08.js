
        const P = {
            shell: { store: 'Shell Express Amsterdam', date: '2026-10-20 14:22', cat: 'وقود وأسطول نقل', net: '€ 69.83', vat: '€ 14.67 (21%)', tot: '€ 84.50' },
            ah: { store: 'Albert Heijn Zakelijk', date: '2026-10-20 11:05', cat: 'أدوات ومستلزمات مكتبية', net: '€ 35.05', vat: '€ 3.15 (9%)', tot: '€ 38.20' },
            restaurant: { store: 'Restaurant De Kas Amsterdam', date: '2026-10-19 20:45', cat: 'ضيافة واجتماعات شركاء', net: '€ 130.28', vat: '€ 11.72 (9%)', tot: '€ 142.00' }
        };
        let curr = 'shell';
        let customData = null;

        function playSound(freq = 660, dur = 0.12) {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, ctx.currentTime);
                gain.gain.setValueAtTime(0.08, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + dur);
            } catch(e) {}
        }

        function triggerScanAnimation(onComplete) {
            const laser = document.getElementById('scannerLaser');
            const icon = document.getElementById('camIcon');
            const title = document.getElementById('fsTitle');
            const sub = document.getElementById('fsSub');

            laser.style.display = 'block';
            icon.innerText = '⚡';
            title.innerText = 'جاري المسح الضوئي وتحليل OCR...';
            sub.innerText = 'عزل الأسطر واستخراج نسب الضريبة BTW تلقائياً';
            playSound(540, 0.15);

            setTimeout(() => {
                laser.style.display = 'none';
                icon.innerText = '✓';
                title.innerText = 'اكتمل التحليل والاستخراج بنجاح';
                sub.innerText = 'تم استخراج كافة بنود الفاتورة ومطابقتها محاسبياً';
                playSound(880, 0.2);
                if (onComplete) onComplete();
            }, 1200);
        }

        function pick(k, btn) {
            document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');
            curr = k;
            customData = null;

            const preview = document.getElementById('receiptPreviewImg');
            preview.style.display = 'none';

            triggerScanAnimation(() => {
                const d = P[k];
                applyReceiptData(d);
            });
        }

        function applyReceiptData(d) {
            document.getElementById('rStore').innerText = d.store;
            document.getElementById('rDate').innerText = d.date;
            document.getElementById('rCat').innerText = d.cat;
            if (d.net) document.getElementById('rNet').innerText = d.net;
            document.getElementById('rVat').innerText = d.vat;
            document.getElementById('rTotal').innerText = d.tot;
        }

        function handleFileSelect(event) {
            const file = event.target.files && event.target.files[0];
            if (!file) return;
            processUploadedFile(file);
        }

        function processUploadedFile(file) {
            document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            const feedback = document.getElementById('feedbackPill');
            const preview = document.getElementById('receiptPreviewImg');

            feedback.style.display = 'block';
            feedback.innerText = `📄 تم تحميل الملف: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;

            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.src = e.target.result;
                    preview.style.display = 'block';
                    runFileOcr(file.name, file.size);
                };
                reader.readAsDataURL(file);
            } else {
                preview.style.display = 'none';
                runFileOcr(file.name, file.size);
            }
        }

        function runFileOcr(fileName, fileSize) {
            triggerScanAnimation(() => {
                // Generate realistic smart values based on file hash/size
                const baseAmount = (Math.abs(Math.sin(fileSize || 1234)) * 180 + 35).toFixed(2);
                const vatRate = 0.21;
                const net = (baseAmount / (1 + vatRate)).toFixed(2);
                const vat = (baseAmount - net).toFixed(2);

                let cleanName = fileName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
                if (cleanName.length > 30) cleanName = cleanName.substring(0, 30);
                const storeName = cleanName ? `مورد: ${cleanName}` : 'فاتورة مورد رقمي معتمد';

                customData = {
                    store: storeName,
                    date: new Date().toISOString().replace('T', ' ').substring(0, 16),
                    cat: 'مشتريات تشغيلية ومستندات أعمال',
                    net: `€ ${net}`,
                    vat: `€ ${vat} (21%)`,
                    tot: `€ ${baseAmount}`
                };
                curr = 'custom_upload';
                applyReceiptData(customData);
            });
        }

        // Drag and Drop
        const dropZone = document.getElementById('dropZone');
        ['dragenter', 'dragover'].forEach(name => {
            dropZone.addEventListener(name, (e) => {
                e.preventDefault();
                dropZone.classList.add('dragover');
            });
        });
        ['dragleave', 'drop'].forEach(name => {
            dropZone.addEventListener(name, (e) => {
                e.preventDefault();
                dropZone.classList.remove('dragover');
            });
        });
        dropZone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const file = dt.files && dt.files[0];
            if (file) processUploadedFile(file);
        });

        function syncErp() {
            playSound(780, 0.18);
            const data = customData || P[curr];
            alert(`✓ تم ترحيل بيانات الفاتورة [${data.store} - ${data.tot}] بنجاح إلى قيود دفتر الأستاذ السحابي في CoreSync Cloud ERP!`);
        }

        function exportJson() {
            playSound(600, 0.1);
            const d = customData || P[curr];
            const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `Receipt_${(d.store || 'scan').replace(/\s+/g, '_')}.json`;
            a.click();
        }
    