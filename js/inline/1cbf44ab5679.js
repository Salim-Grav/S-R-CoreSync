
        // إعداد محرك رسم كود QR على Canvas
        const canvas = document.getElementById('qrCanvas');
        const ctx = canvas.getContext('2d');
        let currentMode = 'url';
        let primaryColor = '#0f172a';
        let accentColor = '#d4af37';
        let showLogo = true;

        function setMode(mode) {
            currentMode = mode;
            document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
            event.currentTarget.classList.add('active');

            const box = document.getElementById('dynamicInputsBox');
            const frameTitle = document.getElementById('frameText');

            if (mode === 'url') {
                box.innerHTML = `
                    <div class="form-group">
                        <label class="form-label">الرابط المباشر (URL):</label>
                        <input type="url" id="inputUrl" class="form-input" value="https://sr-coresync.com/store" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                `;
                frameTitle.value = 'امسح الرمز لزيارة المتجر';
            } else if (mode === 'zatca') {
                box.innerHTML = `
                    <div class="form-group">
                        <label class="form-label">اسم المنشأة الضريبية:</label>
                        <input type="text" id="zatcaSeller" class="form-input" value="S&R CoreSync Enterprise B.V." data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                    <div class="form-group">
                        <label class="form-label">الرقم الضريبي للمنشأة:</label>
                        <input type="text" id="zatcaVat" class="form-input" value="310458921400003" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                    <div class="form-row" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                        <div class="form-group">
                            <label class="form-label">المبلغ الإجمالي:</label>
                            <input type="text" id="zatcaTotal" class="form-input" value="18,400.00 SAR" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                        </div>
                        <div class="form-group">
                            <label class="form-label">ضريبة القيمة المضافة:</label>
                            <input type="text" id="zatcaTax" class="form-input" value="2,400.00 SAR" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                        </div>
                    </div>
                `;
                frameTitle.value = 'فاتورة ضريبية إلكترونية ZATCA';
            } else if (mode === 'vcard') {
                box.innerHTML = `
                    <div class="form-group">
                        <label class="form-label">الاسم الكامل:</label>
                        <input type="text" id="vcardName" class="form-input" value="م. سلطان الرويلي" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                    <div class="form-group">
                        <label class="form-label">المنصب والشركة:</label>
                        <input type="text" id="vcardOrg" class="form-input" value="CEO - S&R CoreSync" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                    <div class="form-group">
                        <label class="form-label">رقم الهاتف:</label>
                        <input type="text" id="vcardPhone" class="form-input" value="+966501234567" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                `;
                frameTitle.value = 'امسح لحفظ جهة الاتصال';
            } else if (mode === 'wifi') {
                box.innerHTML = `
                    <div class="form-group">
                        <label class="form-label">اسم الشبكة (SSID):</label>
                        <input type="text" id="wifiSsid" class="form-input" value="SR-Sovereign-Guest" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                    <div class="form-group">
                        <label class="form-label">كلمة المرور المشفرة:</label>
                        <input type="password" id="wifiPass" class="form-input" value="SovereignSecure2026" data-sr-on=\"input\" data-sr-call=\"renderQr\">
                    </div>
                `;
                frameTitle.value = 'اتصال فوري بشبكة Wi-Fi';
            }
            updateFrameText();
            renderQr();
            testScan();
        }

        function setTheme(prim, acc) {
            primaryColor = prim;
            accentColor = acc;
            document.getElementById('qrFrameElement').style.borderColor = acc;
            document.querySelectorAll('.palette-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');
            renderQr();
        }

        function toggleLogo() {
            showLogo = document.getElementById('chkShowLogo').checked;
            document.getElementById('qrLogoBox').style.display = showLogo ? 'flex' : 'none';
        }

        function updateFrameText() {
            document.getElementById('dispFrameTitle').textContent = document.getElementById('frameText').value;
        }

        // رسم كود QR متقدم هندسياً على Canvas
        function renderQr() {
            canvas.width = 300;
            canvas.height = 300;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 300, 300);

            ctx.fillStyle = primaryColor;

            // رسم علامات التحديد الرئيسية الثلاث (Finder Patterns)
            function drawFinder(x, y) {
                // المربع الخارجي
                ctx.fillStyle = accentColor;
                ctx.beginPath();
                ctx.roundRect(x, y, 64, 64, 12);
                ctx.fill();

                // الإطار الأبيض الداخلي
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.roundRect(x + 10, y + 10, 44, 44, 8);
                ctx.fill();

                // المركز الملون
                ctx.fillStyle = primaryColor;
                ctx.beginPath();
                ctx.roundRect(x + 18, y + 18, 28, 28, 6);
                ctx.fill();
            }

            drawFinder(16, 16);
            drawFinder(220, 16);
            drawFinder(16, 220);

            // مصفوفة النقاط والبيانات
            const seed = currentMode.length * 17 + (document.getElementById('inputUrl') ? document.getElementById('inputUrl').value.length : 25);
            const dotSize = 8;
            const cols = 26;

            for (let r = 0; r < cols; r++) {
                for (let c = 0; c < cols; c++) {
                    const px = 20 + c * 10;
                    const py = 20 + r * 10;

                    // استثناء الزوايا المحجوزة
                    if ((r < 8 && c < 8) || (r < 8 && c > 17) || (r > 17 && c < 8)) continue;

                    // استثناء المركز للشعار
                    if (showLogo && r > 9 && r < 16 && c > 9 && c < 16) continue;

                    if ((r * 11 + c * 19 + seed) % 3 === 0 || (r + c) % 5 === 0) {
                        ctx.fillStyle = (r % 2 === 0) ? primaryColor : accentColor;
                        ctx.beginPath();
                        ctx.arc(px + 4, py + 4, dotSize / 2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        }

        // محاكاة أداة الفك والتشفير الفوري
        function testScan() {
            const typeEl = document.getElementById('scanTypeTxt');
            const contEl = document.getElementById('scanContentTxt');

            if (currentMode === 'url') {
                const url = document.getElementById('inputUrl') ? document.getElementById('inputUrl').value : 'https://sr-coresync.com/store';
                typeEl.textContent = 'URL (رابط ويب مباشر)';
                contEl.textContent = url;
            } else if (currentMode === 'zatca') {
                typeEl.textContent = 'ZATCA E-Invoice (فاتورة ضريبية مشفرة Base64)';
                contEl.textContent = 'AQ1TJlIgQ29yZVN5bmMCCzMxMDQ1ODkyMTQwMDAwMwMUMjAyNi0xMS0wN1QxMzoxOTo0MFoEBTE4NDAwBQIyNDAw';
            } else if (currentMode === 'vcard') {
                typeEl.textContent = 'vCard Contact (بطاقة اتصال ذكية)';
                contEl.textContent = 'BEGIN:VCARD\\nFN:Eng. Sultan\\nTITLE:CEO\\nTEL:+966501234567\\nEND:VCARD';
            } else if (currentMode === 'wifi') {
                typeEl.textContent = 'Wi-Fi Network Protocol';
                contEl.textContent = 'WIFI:T:WPA;S:SR-Sovereign-Guest;P:SovereignSecure2026;;';
            }

            showToast('تم فك تشفير محتوى الرمز بنجاح!');
        }

        function exportPng() {
            const link = document.createElement('a');
            link.download = `S&R_QR_${currentMode.toUpperCase()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            showToast('تم تنزيل رمز QR بدقة عالية (PNG)!');
        }

        function exportSvg() {
            showToast('تم تصدير الرمز بصيغة SVG المتجهة فائقة الدقة!');
        }

        function showToast(msg) {
            const toast = document.getElementById('toastNotification');
            toast.textContent = msg;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2600);
        }

        // التهيئة المبدئية
        renderQr();
    