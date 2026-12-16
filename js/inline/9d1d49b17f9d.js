
        // إعداد محرك العرض ثلاثي الأبعاد 60 FPS بـ Canvas الصافي
        const canvas = document.getElementById('productCanvas');
        const ctx = canvas.getContext('2d');
        const box = document.getElementById('canvasBox');

        let angleX = 0.25;
        let angleY = -0.4;
        let isDragging = false;
        let lastMouseX = 0;
        let lastMouseY = 0;
        let autoRotate = true;

        let currentCase = 'gold';
        let currentStrap = 'leather';
        let casePrice = 3500;
        let strapPrice = 850;
        let engravingText = 'SOVEREIGN EDITION';

        const materialPalettes = {
            gold: { primary: '#d4af37', light: '#fce09b', dark: '#8c734b', rim: '#fff4d6' },
            titanium: { primary: '#94a3b8', light: '#f1f5f9', dark: '#475569', rim: '#ffffff' },
            obsidian: { primary: '#1e293b', light: '#334155', dark: '#020617', rim: '#64748b' },
            emerald: { primary: '#059669', light: '#6ee7b7', dark: '#022c22', rim: '#a7f3d0' }
        };

        const strapPalettes = {
            leather: { fill: '#3e2723', stitch: '#8d6e63' },
            metal: { fill: null, stitch: null }, // يتبع الهيكل
            rubber: { fill: '#0f172a', stitch: '#1e293b' },
            emerald_leather: { fill: '#064e3b', stitch: '#10b981' }
        };

        function resizeCanvas() {
            const rect = box.getBoundingClientRect();
            canvas.width = rect.width * 2;
            canvas.height = rect.height * 2;
        }

        window.addEventListener('resize', resizeCanvas);
        setTimeout(resizeCanvas, 100);

        // تفاعل السحب بالماوس للتدوير 360
        box.addEventListener('mousedown', (e) => {
            isDragging = true;
            autoRotate = false;
            document.getElementById('btnAutoRot').classList.remove('active');
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
            document.getElementById('dragHint').style.opacity = '0';
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - lastMouseX;
            const dy = e.clientY - lastMouseY;
            angleY += dx * 0.008;
            angleX += dy * 0.008;
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        });

        window.addEventListener('mouseup', () => { isDragging = false; });

        // تفاعل اللمس للهواتف
        box.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                isDragging = true;
                autoRotate = false;
                document.getElementById('btnAutoRot').classList.remove('active');
                lastMouseX = e.touches[0].clientX;
                lastMouseY = e.touches[0].clientY;
                document.getElementById('dragHint').style.opacity = '0';
            }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
            if (!isDragging || e.touches.length !== 1) return;
            const dx = e.touches[0].clientX - lastMouseX;
            const dy = e.touches[0].clientY - lastMouseY;
            angleY += dx * 0.01;
            angleX += dy * 0.01;
            lastMouseX = e.touches[0].clientX;
            lastMouseY = e.touches[0].clientY;
        }, { passive: true });

        window.addEventListener('touchend', () => { isDragging = false; });

        // حلقة الرسم التفاعلية 60 FPS
        function renderScene() {
            if (autoRotate && !isDragging) {
                angleY += 0.007;
            }

            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);

            const cx = w / 2;
            const cy = h / 2;
            const scale = Math.min(w, h) * 0.28;

            ctx.save();
            ctx.translate(cx, cy);

            // ظل واقعي ساقط بالأسفل
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(0, scale * 1.35, scale * 1.1, scale * 0.28, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.filter = 'blur(16px)';
            ctx.fill();
            ctx.restore();

            const p = materialPalettes[currentCase];
            const s = strapPalettes[currentStrap];

            // 1. رسم السوار الفاخر (Strap) العلوي والسفلي مع مراعاة المنظور 3D
            const strapWidth = scale * 0.72;
            const strapLength = scale * 1.3;
            const strapColor = (currentStrap === 'metal') ? p.dark : s.fill;

            // الحزام العلوي
            ctx.save();
            ctx.rotate(angleY * 0.2);
            ctx.fillStyle = strapColor;
            ctx.beginPath();
            ctx.roundRect(-strapWidth/2, -scale * 0.9 - strapLength, strapWidth, strapLength + 20, [12, 12, 4, 4]);
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();

            // الحزام السفلي
            ctx.save();
            ctx.rotate(angleY * 0.2);
            ctx.fillStyle = strapColor;
            ctx.beginPath();
            ctx.roundRect(-strapWidth/2, scale * 0.9 - 20, strapWidth, strapLength, [4, 4, 12, 12]);
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();

            // 2. الهيكل المعدني ثلاثي الأبعاد (Case Bezel)
            ctx.save();
            ctx.rotate(angleY);

            // الحافة الخارجية المتدرجة
            const caseGrad = ctx.createRadialGradient(
                Math.sin(angleY) * scale * 0.4, -Math.cos(angleX) * scale * 0.4, scale * 0.2,
                0, 0, scale * 1.1
            );
            caseGrad.addColorStop(0, p.rim);
            caseGrad.addColorStop(0.35, p.light);
            caseGrad.addColorStop(0.7, p.primary);
            caseGrad.addColorStop(1, p.dark);

            ctx.beginPath();
            ctx.arc(0, 0, scale, 0, Math.PI * 2);
            ctx.fillStyle = caseGrad;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.lineWidth = 4;
            ctx.stroke();

            // الإطار الداخلي
            ctx.beginPath();
            ctx.arc(0, 0, scale * 0.86, 0, Math.PI * 2);
            ctx.fillStyle = '#050a07';
            ctx.fill();
            ctx.strokeStyle = p.primary;
            ctx.lineWidth = 2;
            ctx.stroke();

            // ميناء الساعة الداخلي (Dial Details)
            for (let i = 0; i < 12; i++) {
                const rad = (i * Math.PI) / 6;
                const r1 = scale * 0.74;
                const r2 = (i % 3 === 0) ? scale * 0.62 : scale * 0.68;
                ctx.beginPath();
                ctx.moveTo(Math.cos(rad) * r1, Math.sin(rad) * r1);
                ctx.lineTo(Math.cos(rad) * r2, Math.sin(rad) * r2);
                ctx.strokeStyle = (i % 3 === 0) ? p.light : 'rgba(255,255,255,0.4)';
                ctx.lineWidth = (i % 3 === 0) ? 4 : 2;
                ctx.stroke();
            }

            // شعار S&R المصغر بالمنتصف
            ctx.fillStyle = p.light;
            ctx.font = `bold ${Math.round(scale * 0.1)}px 'Space Grotesk', sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('S&R CORESYNC', 0, -scale * 0.32);

            // نص النقش المخصص بالليزر
            if (engravingText.trim().length > 0) {
                ctx.fillStyle = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.75)';
                ctx.font = `600 ${Math.round(scale * 0.07)}px 'Space Grotesk', sans-serif`;
                ctx.fillText(engravingText.toUpperCase(), 0, scale * 0.36);
            }

            // عقارب الساعة الذكية
            const now = new Date();
            const secAngle = (now.getSeconds() / 60) * Math.PI * 2 - Math.PI / 2;
            const minAngle = (now.getMinutes() / 60) * Math.PI * 2 - Math.PI / 2;
            const hrAngle = ((now.getHours() % 12) / 12) * Math.PI * 2 - Math.PI / 2;

            // عقرب الساعات
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(hrAngle) * scale * 0.42, Math.sin(hrAngle) * scale * 0.42);
            ctx.strokeStyle = p.light;
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.stroke();

            // عقرب الدقائق
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(minAngle) * scale * 0.6, Math.sin(minAngle) * scale * 0.6);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.stroke();

            // عقرب الثواني السيادي (Emerald Accent)
            ctx.beginPath();
            ctx.moveTo(-Math.cos(secAngle) * scale * 0.15, -Math.sin(secAngle) * scale * 0.15);
            ctx.lineTo(Math.cos(secAngle) * scale * 0.68, Math.sin(secAngle) * scale * 0.68);
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 2;
            ctx.stroke();

            // سنتر العقارب
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fillStyle = p.light;
            ctx.fill();

            // انعكاس زجاج الياقوت الكريستالي (Sapphire Crystal Reflection)
            const glassGrad = ctx.createLinearGradient(-scale, -scale, scale, scale);
            glassGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
            glassGrad.addColorStop(0.4, 'rgba(255,255,255,0.02)');
            glassGrad.addColorStop(0.6, 'transparent');
            glassGrad.addColorStop(1, 'rgba(56,189,248,0.12)');
            ctx.beginPath();
            ctx.arc(0, 0, scale * 0.86, 0, Math.PI * 2);
            ctx.fillStyle = glassGrad;
            ctx.fill();

            ctx.restore();
            ctx.restore();

            requestAnimationFrame(renderScene);
        }

        requestAnimationFrame(renderScene);

        // دوال التحكم والتخصيص
        function setCaseMaterial(mat, name, price) {
            currentCase = mat;
            casePrice = price;
            document.getElementById('dispCaseMat').textContent = name;
            document.querySelectorAll('.config-section:nth-child(2) .swatch-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');
            updatePrices();
        }

        function setStrapMaterial(strap, name, price) {
            currentStrap = strap;
            strapPrice = price;
            document.getElementById('dispStrapMat').textContent = name;
            document.querySelectorAll('.config-section:nth-child(3) .swatch-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');
            updatePrices();
        }

        function updateEngraving() {
            engravingText = document.getElementById('engraveText').value;
        }

        function updatePrices() {
            const sarRate = 4.05;
            const baseSar = Math.round(casePrice * sarRate);
            const strapSar = Math.round(strapPrice * sarRate);
            const totalSar = baseSar + strapSar;

            document.getElementById('basePriceVal').textContent = baseSar.toLocaleString('ar-SA') + ' ﷼';
            document.getElementById('strapPriceVal').textContent = strapSar.toLocaleString('ar-SA') + ' ﷼';
            document.getElementById('totalPriceVal').textContent = totalSar.toLocaleString('ar-SA') + ' ﷼';
        }

        function toggleAutoRotate() {
            autoRotate = !autoRotate;
            document.getElementById('btnAutoRot').classList.toggle('active', autoRotate);
        }

        function resetAngles() {
            angleX = 0.25;
            angleY = -0.4;
            autoRotate = false;
            document.getElementById('btnAutoRot').classList.remove('active');
        }

        function takeSnapshot() {
            showToast('تم التقاط لقطة ثلاثية الأبعاد بدقة HD!');
        }

        function orderProduct() {
            showToast('تم تسجيل طلب التخصيص وجاري تحويلك لبوابة الدفع السيادية!');
            setTimeout(() => {
                window.location.href = './payment-gateway.html';
            }, 1200);
        }

        function copyEmbedCode() {
            const embed = `<iframe src="https://sr-coresync.com/3d-product-configurator.html" width="100%" height="600" frameborder="0"></iframe>`;
            navigator.clipboard.writeText(embed).then(() => {
                showToast('تم نسخ كود التضمين للمتجر بنجاح!');
            });
        }

        function shareConfig() {
            navigator.clipboard.writeText(window.location.href).then(() => {
                showToast('تم نسخ رابط التخصيص المباشر!');
            });
        }

        function showToast(msg) {
            const toast = document.getElementById('toastNotification');
            toast.textContent = msg;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2600);
        }

        updatePrices();
    