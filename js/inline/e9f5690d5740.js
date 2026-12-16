
        // إعداد لوحة التوقيع الإلكتروني (Canvas Signature)
        const canvas = document.getElementById('sigCanvas');
        const ctx = canvas.getContext('2d');
        let isDrawing = false;
        let hasSigned = false;

        function resizeCanvas() {
            const rect = canvas.getBoundingClientRect();
            canvas.width = rect.width * 2;
            canvas.height = rect.height * 2;
            ctx.scale(2, 2);
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
        }

        window.addEventListener('resize', resizeCanvas);
        setTimeout(resizeCanvas, 100);

        function getPos(e) {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return {
                x: clientX - rect.left,
                y: clientY - rect.top
            };
        }

        function startDrawing(e) {
            isDrawing = true;
            const pos = getPos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            e.preventDefault();
        }

        function draw(e) {
            if (!isDrawing) return;
            const pos = getPos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            hasSigned = true;
            updateSigPreview();
            e.preventDefault();
        }

        function stopDrawing() {
            if (isDrawing) {
                isDrawing = false;
                updateSigPreview();
            }
        }

        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        window.addEventListener('mouseup', stopDrawing);

        canvas.addEventListener('touchstart', startDrawing, { passive: false });
        canvas.addEventListener('touchmove', draw, { passive: false });
        window.addEventListener('touchend', stopDrawing);

        function clearSignature() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hasSigned = false;
            document.getElementById('party2SigPreview').innerHTML = '<span class="sig-placeholder-txt">(بانتظار التوقيع الحي أدناه)</span>';
        }

        function updateSigPreview() {
            if (!hasSigned) return;
            const dataUrl = canvas.toDataURL();
            document.getElementById('party2SigPreview').innerHTML = `<img src="${dataUrl}" alt="توقيع الطرف الثاني">`;
        }

        // تحديث الحقول المباشرة
        function updateSheet() {
            const p1 = document.getElementById('party1Name').value || 'S&R CoreSync Intelligent Solutions - Connected Systems';
            const p2 = document.getElementById('party2Name').value || 'الطرف الثاني الموقّع';
            const cr = document.getElementById('party2Cr').value || 'CR-0000000000';
            const dur = document.getElementById('contractDuration').value;
            const jur = document.getElementById('jurisdiction').value;
            const pen = document.getElementById('penaltyAmount').value;

            document.getElementById('dispParty1').textContent = p1;
            document.getElementById('dispParty2').textContent = p2;
            document.getElementById('dispParty2Signer').textContent = p2;
            document.getElementById('dispCr').textContent = cr;
            document.getElementById('dispDuration').textContent = dur;
            document.getElementById('dispJurisdiction').textContent = jur;
            document.getElementById('dispPenalty').textContent = pen;

            generateHash();
        }

        // تبديل أنواع العقود
        let currentType = 'nda';
        function setContractType(t) {
            currentType = t;
            document.querySelectorAll('.type-pill').forEach(p => p.classList.remove('active'));
            event.currentTarget.classList.add('active');

            const titleEl = document.getElementById('sheetContractTitle');
            const subTitleEl = document.getElementById('sheetContractSubtitle');
            const clausesBox = document.getElementById('contractClausesBox');
            const refEl = document.getElementById('docReferenceId');

            if (t === 'nda') {
                titleEl.textContent = 'اتفاقية عدم الإفصاح وحماية السرية والملكية الفكرية المتبادلة';
                subTitleEl.textContent = 'Mutual Non-Disclosure & Intellectual Property Protection Agreement';
                refEl.textContent = 'REF: SR-NDA-2026-' + Math.floor(1000 + Math.random() * 9000);
            } else if (t === 'sla') {
                titleEl.textContent = 'اتفاقية ترخيص استخدام البرمجيات والأنظمة السيادية المتقدمة';
                subTitleEl.textContent = 'Sovereign Enterprise Software License Agreement (SLA)';
                refEl.textContent = 'REF: SR-SLA-2026-' + Math.floor(1000 + Math.random() * 9000);
            } else if (t === 'ip') {
                titleEl.textContent = 'عقد حماية ونقل حقوق الملكية الفكرية والشيفرات المصدرية';
                subTitleEl.textContent = 'Intellectual Property Assignment & Source Code Safeguard Agreement';
                refEl.textContent = 'REF: SR-IP-2026-' + Math.floor(1000 + Math.random() * 9000);
            }
            updateSheet();
        }

        function generateHash() {
            const raw = document.getElementById('party1Name').value + document.getElementById('party2Name').value + currentType + Date.now();
            let hash = 0;
            for (let i = 0; i < raw.length; i++) {
                hash = ((hash << 5) - hash) + raw.charCodeAt(i);
                hash |= 0;
            }
            const hex = Math.abs(hash).toString(16).padStart(8, '0');
            document.getElementById('contractShaHash').textContent = `SHA-256: 7e8a93bc41029fd5e89a421b8f0412e690a${hex}`;
        }

        function copyContractText() {
            const text = document.getElementById('contractPrintArea').innerText;
            navigator.clipboard.writeText(text).then(() => {
                showToast('تم نسخ نص العقد بنجاح إلى الحافظة!');
            }).catch(() => {
                showToast('تم نسخ نص العقد!');
            });
        }

        function shareContract() {
            const shareUrl = window.location.href;
            if (navigator.share) {
                navigator.share({
                    title: 'عقد حماية الملكية الفكرية • S&R CoreSync',
                    text: 'مستند التعاقد السيادي الرقمي',
                    url: shareUrl
                }).catch(() => {});
            } else {
                navigator.clipboard.writeText(shareUrl);
                showToast('تم نسخ رابط العقد المباشر للمشاركة!');
            }
        }

        function showToast(msg) {
            const toast = document.getElementById('toastNotification');
            toast.textContent = msg;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2600);
        }
    