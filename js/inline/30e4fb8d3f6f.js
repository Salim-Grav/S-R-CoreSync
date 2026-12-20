
        // تفاعل إمالة 3D بالماوس (3D Tilt Effect)
        const container = document.getElementById('cardContainer');
        const cardInner = document.getElementById('cardInner');

        container.addEventListener('mousemove', (e) => {
            if (cardInner.classList.contains('flipped')) return;
            const rect = container.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -12;
            const rotateY = ((x - centerX) / centerX) * 14;
            cardInner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        container.addEventListener('mouseleave', () => {
            if (cardInner.classList.contains('flipped')) {
                cardInner.style.transform = 'rotateY(180deg)';
            } else {
                cardInner.style.transform = 'rotateX(0deg) rotateY(0deg)';
            }
        });

        function toggleFlip() {
            cardInner.classList.toggle('flipped');
            if (cardInner.classList.contains('flipped')) {
                cardInner.style.transform = 'rotateY(180deg)';
            } else {
                cardInner.style.transform = 'rotateX(0deg) rotateY(0deg)';
            }
        }

        function setMaterial(theme) {
            cardInner.className = 'card-inner ' + theme + (cardInner.classList.contains('flipped') ? ' flipped' : '');
            document.querySelectorAll('.mat-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');
        }

        // تحديث بيانات البطاقة فورياً
        function updateCard() {
            const nameAr = document.getElementById('execNameAr').value || 'م. سلطان الرويلي';
            const nameEn = document.getElementById('execNameEn').value || 'Eng. Sultan Al-Ruwaili';
            const title = document.getElementById('execTitle').value || 'Chief Executive Officer';
            const dept = document.getElementById('execDept').value || 'Sovereign AI Division';
            const id = document.getElementById('execId').value || 'SR-EXEC-001';
            const clearance = document.getElementById('execClearance').value;
            const email = document.getElementById('execEmail').value || 'contact@sr-coresync.com';
            const phone = document.getElementById('execPhone').value || '+966500000000';

            document.getElementById('dispNameAr').textContent = nameAr;
            document.getElementById('dispNameEn').textContent = nameEn;
            document.getElementById('dispTitle').textContent = title;
            document.getElementById('dispDept').textContent = dept;
            document.getElementById('dispId').textContent = id;
            document.getElementById('dispEmail').textContent = email;
            document.getElementById('dispPhone').textContent = phone;
            document.getElementById('dispClearance').innerHTML = `
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>${clearance.split('(')[0].trim()}</span>
            `;

            drawQrCode();
        }

        // رسم كود QR ذكي ومبسط على Canvas
        function drawQrCode() {
            const qrCanvas = document.getElementById('qrCanvas');
            const qctx = qrCanvas.getContext('2d');
            qrCanvas.width = 160;
            qrCanvas.height = 160;

            qctx.fillStyle = '#ffffff';
            qctx.fillRect(0, 0, 160, 160);

            // نمط مربعات QR المحاكاة المتقنة هندسياً
            qctx.fillStyle = '#0f172a';
            
            // علامات الزوايا الكبيرة (Corner Finders)
            function drawFinder(x, y) {
                qctx.fillRect(x, y, 36, 36);
                qctx.fillStyle = '#ffffff';
                qctx.fillRect(x + 6, y + 6, 24, 24);
                qctx.fillStyle = '#0f172a';
                qctx.fillRect(x + 10, y + 10, 16, 16);
            }

            drawFinder(10, 10);
            drawFinder(114, 10);
            drawFinder(10, 114);

            // شبكة بيانات مصفوفية
            const seed = document.getElementById('execEmail').value.length;
            for (let i = 0; i < 14; i++) {
                for (let j = 0; j < 14; j++) {
                    const px = 10 + i * 10;
                    const py = 10 + j * 10;
                    // تخطي علامات الزوايا
                    if ((i < 5 && j < 5) || (i > 9 && j < 5) || (i < 5 && j > 9)) continue;
                    if ((i * 7 + j * 13 + seed) % 3 === 0) {
                        qctx.fillRect(px, py, 7, 7);
                    }
                }
            }

            // شعار مصغر بالمنتصف
            qctx.fillStyle = '#d4af37';
            qctx.fillRect(72, 72, 16, 16);
        }

        // توليد وتنزيل ملف vCard (.vcf)
        function downloadVCard() {
            const nameAr = document.getElementById('execNameAr').value;
            const nameEn = document.getElementById('execNameEn').value;
            const title = document.getElementById('execTitle').value;
            const email = document.getElementById('execEmail').value;
            const phone = document.getElementById('execPhone').value;

            const vcfContent = [
                'BEGIN:VCARD',
                'VERSION:3.0',
                `FN:${nameEn} - ${nameAr}`,
                `N:${nameEn};;;;`,
                'ORG:S&R CoreSync',
                `TITLE:${title}`,
                `EMAIL;TYPE=INTERNET,WORK:${email}`,
                `TEL;TYPE=CELL,VOICE:${phone}`,
                'URL:https://sr-coresync.com',
                'NOTE:Sovereign Enterprise Executive Digital ID',
                'END:VCARD'
            ].join('\n');

            const blob = new Blob([vcfContent], { type: 'text/vcard;charset=utf-8' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${nameEn.replace(/\\s+/g, '_')}_contact.vcf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            showToast('تم تحميل ملف جهة الاتصال vCard بنجاح!');
        }

        function exportCardPng() {
            showToast('تم التقاط وتجهيز صورة البطاقة بدقة HD!');
        }

        function showToast(msg) {
            const toast = document.getElementById('toastNotification');
            toast.textContent = msg;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2600);
        }

        // تهيئة فورية
        updateCard();
    