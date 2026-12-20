
        // === التهيئة ===
        const curSyms = { EUR:'€', SAR:'﷼', AED:'د.إ', USD:'$' };
        let propCounter = parseInt(localStorage.getItem('sr_prop_cnt') || '0') + 1;
        localStorage.setItem('sr_prop_cnt', propCounter);
        const propNum = `PROP-${new Date().getFullYear()}-${String(propCounter).padStart(4,'0')}`;
        document.getElementById('propNum').textContent = propNum;
        document.getElementById('propDate').textContent = new Date().toLocaleDateString('ar-SA');
        document.getElementById('propSealTS').textContent = new Date().toISOString();

        // === بنود العرض ===
        function addPropRow() {
            const tbody = document.getElementById('propItemsBody');
            const tr = document.createElement('tr');
            tr.innerHTML = `<td><input class="p-desc" placeholder="وصف الخدمة"></td><td><input class="p-qty" type="number" value="1" min="1"></td><td><input class="p-price" type="number" value="0" min="0"></td><td><button class="btn-del" onclick="delPropRow(this)">🗑</button></td>`;
            tbody.appendChild(tr);
        }
        function delPropRow(btn) {
            const rows = document.querySelectorAll('#propItemsBody tr');
            if (rows.length > 1) btn.closest('tr').remove();
        }

        // === توليد العرض ===
        function generateProposal() {
            const sym      = curSyms[document.getElementById('pCurrency').value] || '€';
            const vatRate  = parseFloat(document.getElementById('pVAT').value) || 15;
            const client   = document.getElementById('pClientName').value  || 'العميل الكريم';
            const email    = document.getElementById('pClientEmail').value || '—';
            const subject  = document.getElementById('pSubject').value    || 'خدمات التحول الرقمي';
            const validity = document.getElementById('pValidity').value   || '14';
            const notes    = document.getElementById('pNotes').value;

            document.getElementById('propClientName').textContent  = client;
            document.getElementById('propClientEmail2').textContent = email;
            document.getElementById('propSubject').textContent     = subject;
            document.getElementById('propValid').textContent       = validity;
            document.getElementById('pVATpct').textContent         = vatRate;

            if (notes.trim()) {
                document.getElementById('propNotes').style.display = 'block';
                document.getElementById('propNotesText').textContent = notes;
            }

            const descs  = document.querySelectorAll('.p-desc');
            const qtys   = document.querySelectorAll('.p-qty');
            const prices = document.querySelectorAll('.p-price');
            let sub = 0;
            const tbody = document.getElementById('propPreviewItems');
            tbody.innerHTML = '';
            descs.forEach((d, i) => {
                const qty   = parseFloat(qtys[i].value) || 1;
                const price = parseFloat(prices[i].value) || 0;
                const line  = qty * price;
                sub += line;
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${i+1}</td><td>${d.value||'خدمة'}</td><td>${qty}</td><td>${sym} ${price.toLocaleString('ar-SA',{minimumFractionDigits:2})}</td><td><strong>${sym} ${line.toLocaleString('ar-SA',{minimumFractionDigits:2})}</strong></td>`;
                tbody.appendChild(tr);
            });

            const vatAmt = sub * (vatRate / 100);
            const total  = sub + vatAmt;
            const fmt = n => `${sym} ${n.toLocaleString('ar-SA',{minimumFractionDigits:2})}`;
            document.getElementById('pSubtotal').textContent = fmt(sub);
            document.getElementById('pVATamt').textContent   = fmt(vatAmt);
            document.getElementById('pTotal').textContent    = fmt(total);

            // تحديث مؤشر الخطوات
            document.getElementById('dot1').className = 'step-dot done'; document.getElementById('dot1').textContent = '✓';
            document.getElementById('line1').className = 'step-line done';
            document.getElementById('dot2').className = 'step-dot active';
        }

        // === التوقيع الإلكتروني ===
        const sigCanvas = document.getElementById('sigCanvas');
        const sigCtx    = sigCanvas.getContext('2d');
        const sigBox    = document.getElementById('sigBox');
        let drawing = false;

        function resizeSig() {
            const r = sigBox.getBoundingClientRect();
            sigCanvas.width  = r.width;
            sigCanvas.height = r.height;
            sigCtx.strokeStyle = '#1a1a2e';
            sigCtx.lineWidth   = 2.5;
            sigCtx.lineCap     = 'round';
        }
        resizeSig();
        window.addEventListener('resize', resizeSig);

        function getPos(e, canvas) {
            const r  = canvas.getBoundingClientRect();
            const ev = e.touches ? e.touches[0] : e;
            return { x: ev.clientX - r.left, y: ev.clientY - r.top };
        }

        sigCanvas.addEventListener('mousedown', e => { drawing = true; const p = getPos(e, sigCanvas); sigCtx.beginPath(); sigCtx.moveTo(p.x, p.y); document.getElementById('sigPlaceholder').style.opacity = '0'; });
        sigCanvas.addEventListener('mousemove', e => { if (!drawing) return; const p = getPos(e, sigCanvas); sigCtx.lineTo(p.x, p.y); sigCtx.stroke(); });
        sigCanvas.addEventListener('mouseup', () => { drawing = false; mirrorSig(); });
        sigCanvas.addEventListener('touchstart', e => { e.preventDefault(); drawing = true; const p = getPos(e, sigCanvas); sigCtx.beginPath(); sigCtx.moveTo(p.x, p.y); document.getElementById('sigPlaceholder').style.opacity = '0'; }, { passive: false });
        sigCanvas.addEventListener('touchmove', e => { e.preventDefault(); if (!drawing) return; const p = getPos(e, sigCanvas); sigCtx.lineTo(p.x, p.y); sigCtx.stroke(); }, { passive: false });
        sigCanvas.addEventListener('touchend', () => { drawing = false; mirrorSig(); });

        function mirrorSig() {
            const preview = document.getElementById('sigPreview');
            const pCtx    = preview.getContext('2d');
            pCtx.clearRect(0, 0, preview.width, preview.height);
            pCtx.drawImage(sigCanvas, 0, 0, preview.width, preview.height);
        }

        function clearSig() {
            sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
            document.getElementById('sigPlaceholder').style.opacity = '1';
            const preview = document.getElementById('sigPreview');
            preview.getContext('2d').clearRect(0, 0, preview.width, preview.height);
        }

        // === اعتماد العقد ===
        function finalizeContract() {
            generateProposal();
            const contractId = `CTRCT-${new Date().getFullYear()}-${String(propCounter).padStart(4,'0')}`;
            document.getElementById('contractRef').textContent = contractId;
            document.getElementById('successMsg').classList.add('show');
            document.getElementById('dot2').className = 'step-dot done'; document.getElementById('dot2').textContent = '✓';
            document.getElementById('line2').className = 'step-line done';
            document.getElementById('dot3').className = 'step-dot done'; document.getElementById('dot3').textContent = '✓';
            document.getElementById('proposalSheet').scrollIntoView({ behavior: 'smooth' });
        }

        // === الإجراءات الخارجية ===
        function printProposal() {
            window.print();
        }

        function sendWhatsApp() {
            const wa   = document.getElementById('pClientWA').value.replace(/\D/g,'');
            const name = document.getElementById('pClientName').value || 'العميل الكريم';
            const subj = document.getElementById('pSubject').value   || 'خدماتنا';
            const msg  = encodeURIComponent(`مرحباً ${name}،\n\nتجد مرفقاً عرض السعر الخاص بـ: ${subj}\nالرقم المرجعي: ${propNum}\n\nللمراجعة والتوقيع الرقمي، يرجى التواصل مع فريقنا.\n\nS&R CoreSync\nAmsterdam, Netherlands`);
            if (wa) {
                window.open(`https://wa.me/${wa}?text=${msg}`, '_blank');
            } else {
                window.open(`https://wa.me/?text=${msg}`, '_blank');
            }
        }

        function copyLink() {
            const ref = `${window.location.origin}/smart-proposal-portal.html?ref=${propNum}`;
            navigator.clipboard.writeText(ref);
            alert('تم نسخ رابط العرض: ' + ref);
        }

        // توليد تلقائي عند التحميل
        generateProposal();
    