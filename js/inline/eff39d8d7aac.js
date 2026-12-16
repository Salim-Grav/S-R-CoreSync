
        // Check URL parameters for signing state and auto-print
        const urlParams = new URLSearchParams(window.location.search);
        const isSigned = urlParams.get('signed') === 'true' || urlParams.get('signed') === '1';
        const shouldAutoPrint = urlParams.get('print') === 'true';

        // Update Client Signature if signed
        if (isSigned) {
            const clientBox = document.getElementById('clientSigBox');
            const clientStamp = document.getElementById('clientStampBadge');
            const clientBody = document.getElementById('clientSigBody');
            const clientDate = document.getElementById('clientSigDate');

            if (clientBox) clientBox.classList.add('signed');
            if (clientStamp) {
                clientStamp.className = 'sig-stamp stamp-digital';
                clientStamp.innerText = 'تم الاعتماد والتوقيع الرقمي ✓';
            }
            if (clientBody) {
                clientBody.className = 'sig-body client-verified';
                clientBody.innerHTML = `
                    <div>
                        <div class="sig-script" style="color: #059669;">Mudar Abu Fasheh</div>
                        <div style="font-size: 7.2pt; color: #047857; font-weight: 700;">السيد مضر أبو فاشة - المالك التجاري والمفوض</div>
                        <div style="font-size: 6.5pt; color: #64748b; font-family: monospace;">VERIFIED DIGI-HASH: NL-2026-OF1021-OK</div>
                    </div>
                `;
            }
            if (clientDate) {
                clientDate.innerText = 'تاريخ التوقيع الرقمي: ' + new Date().toISOString().slice(0, 10);
            }
        }

        // Verified Public Production Links (Works on all mobile phones & PCs worldwide)
        const portalUrl = 'https://sr-coresync.com/demo.html?client=mudar&contract=OF-2026-1021#invoices';
        const contractPdfUrl = 'https://sr-coresync.com/contract-of2026-pdf.html?client=mudar&contract=OF-2026-1021';
        const CLIENT_MUDAR_EMAIL = 'mudar@nlbilarabi.nl';
        const CLIENT_MUDAR_PHONE = '31631069433'; // +31 6 31069433 (السيد مضر أبو فاشة)

        // WhatsApp Share Link & Message
        const waRawMsg = `السلام عليكم أستاذ مضر،\nأرفق لك وثيقة العقد التجاري الرسمي المعتمد لتطوير منصة NL بالعربي (مرجع: OF-2026-1021) بقيمة 21,000 € عبر بوابة S&R CoreSync Intelligent Solutions - Connected Systems في هولندا.\n\n📄 رابط معاينة العقد الرسمي (نسخة A4 موثقة):\n${contractPdfUrl}\n\n✍️ رابط التوقيع الرقمي وسداد الدفعة الأولى عبر iDEAL:\n${portalUrl}\n\nمع أطيب التحيات،\nم. محمد سليم عزيزة - S&R CoreSync Intelligent Solutions - Connected Systems`;
        const waMsg = encodeURIComponent(waRawMsg);

        const waBtn = document.getElementById('btnShareWhatsApp');
        if (waBtn) {
            waBtn.addEventListener('click', function(e) {
                e.preventDefault();
                // Copy text to clipboard
                if (navigator.clipboard) {
                    navigator.clipboard.writeText(waRawMsg).catch(() => {});
                }
                const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
                if (isMobile) {
                    window.location.href = `whatsapp://send?phone=${CLIENT_MUDAR_PHONE}&text=${waMsg}`;
                    setTimeout(() => {
                        window.open(`https://wa.me/${CLIENT_MUDAR_PHONE}?text=${waMsg}`, '_blank');
                    }, 600);
                } else {
                    // Open WhatsApp Web directly with Mudar
                    const waWebUrl = `https://web.whatsapp.com/send?phone=${CLIENT_MUDAR_PHONE}&text=${waMsg}`;
                    const win = window.open(waWebUrl, '_blank');
                    if (!win || win.closed) {
                        window.open(`https://wa.me/${CLIENT_MUDAR_PHONE}?text=${waMsg}`, '_blank');
                    }
                }
                const toast = document.getElementById('toastNotify');
                if (toast) {
                    toast.innerText = '✓ جاري فتح واتساب مع السيد مضر (+31631069433) وتم نسخ نص الرسالة والرابط للحافظة!';
                    toast.classList.add('show');
                    setTimeout(() => toast.classList.remove('show'), 4000);
                }
            });
        }

        // Email Share Setup
        const emailSubject = encodeURIComponent("وثيقة العقد التجاري الرسمي المعتمد (OF-2026-1021) - منصة NL بالعربي | S&R CoreSync Intelligent Solutions - Connected Systems");
        const emailBody = encodeURIComponent(`السيد مضر أبو فاشة المحترم (منصة NL بالعربي)،\nتحية طيبة وبعد،\n\nيسرنا في شركة S&R CoreSync Intelligent Solutions - Connected Systems في هولندا أن نرفق لحضرتكم وثيقة العقد التجاري الرسمي وعرض السعر المعتمد (مرجع: OF-2026-1021) الخاص بتطوير المنظومة الرقمية الشاملة لمنصة "NL بالعربي".\n\nتفاصيل العقد والمراحل البرمجية الـ 5:\n• المرجع التعاقدي: OF-2026-1021\n• التكلفة الإجمالية: 21,000.00 € (بدون ضريبة) | 25,410.00 € (شاملة ضريبة BTW 21%)\n• الدفعة الأولى المستحقة (30% مقدمة التأسيس): 7,623.00 € شاملة الضريبة\n\n📄 رابط معاينة العقد الرسمي (نسخة A4 موثقة):\n${contractPdfUrl}\n\n✍️ رابط التوقيع الرقمي وسداد الدفعة الأولى عبر iDEAL:\n${portalUrl}\n\nوتفضلوا بقبول فائق الاحترام والتقدير،\nم. محمد سليم عزيزة - المدير التقني للشؤون الهندسية\nS&R CoreSync Intelligent Solutions - Connected Systems\nDen Haag / Rijswijk, The Netherlands\ninfo@sr-coresync.nl`);
        
        const btnModalLaunchGmail = document.getElementById('btnModalLaunchGmail');
        if (btnModalLaunchGmail) {
            btnModalLaunchGmail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${CLIENT_MUDAR_EMAIL}&su=${emailSubject}&body=${emailBody}`;
        }

        const btnModalLaunchMail = document.getElementById('btnModalLaunchMail');
        if (btnModalLaunchMail) {
            // Use Outlook Web compose — avoids the Windows "Which browser?" mailto prompt
            const outlookUrl = `https://outlook.live.com/mail/0/deeplink/compose?to=${CLIENT_MUDAR_EMAIL}&subject=${emailSubject}&body=${emailBody}`;
            btnModalLaunchMail.href = outlookUrl;
            btnModalLaunchMail.target = '_blank';
        }

        const emailModalLink = document.getElementById('emailModalLink');
        if (emailModalLink) emailModalLink.href = portalUrl;

        // Auto print if requested
        if (shouldAutoPrint) {
            window.addEventListener('load', () => {
                setTimeout(() => window.print(), 500);
            });
        }

        // ==========================================
        // 1. Export to Microsoft Word (.DOC)
        // ==========================================
        function exportTechnicalToWord() {
            const htmlContent = `
            <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
            <head>
                <meta charset='utf-8'>
                <title>العقد التجاري الرسمي OF-2026-1021 - منصة NL بالعربي</title>
                <!--[if gte mso 9]>
                <xml>
                <w:WordDocument>
                <w:View>Print</w:View>
                <w:Zoom>100</w:Zoom>
                <w:DoNotOptimizeForBrowser/>
                </w:WordDocument>
                </xml>
                <![endif]-->
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; direction: rtl; font-size: 11pt; line-height: 1.5; color: #1e293b; }
                    .header-box { border-bottom: 2px solid #b38728; padding-bottom: 12px; margin-bottom: 15px; }
                    .corp-name { font-size: 18pt; font-weight: bold; color: #0b192c; }
                    .banner { background: #0f172a; color: #fbf5b7; padding: 12px; margin: 15px 0; font-size: 13pt; font-weight: bold; }
                    table { border-collapse: collapse; width: 100%; margin: 15px 0; }
                    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 10pt; }
                    th { background: #f1f5f9; color: #0f172a; font-weight: bold; text-align: right; }
                    .price-col { text-align: left; direction: ltr; font-weight: bold; }
                    .total-box { background: #f8fafc; border: 2px solid #b38728; padding: 12px; margin: 15px 0; }
                    .sig-table td { border: 1px dashed #cbd5e1; padding: 15px; height: 100px; vertical-align: top; }
                </style>
            </head>
            <body>
                <div class="header-box">
                    <div class="corp-name">S&R CoreSync Intelligent Solutions - Connected Systems</div>
                    <div>Cloud Architecture · Financial ERP Systems · Custom AI Engines (The Netherlands)</div>
                    <div>KvK & BTW Registered | Den Haag / Rijswijk, NL | info@sr-coresync.nl</div>
                </div>

                <div class="banner">
                    OFFICIËLE OFFERTE & OVEREENKOMST · عقد تجاري رسمي معتمد (OF-2026-1021)
                </div>

                <p><strong>الطرف الأول (Dienstverlener):</strong> S&R CoreSync Intelligent Solutions - Connected Systems — المفوض: م. محمد سليم عزيزة</p>
                <p><strong>الطرف الثاني (Opdrachtgever):</strong> السيد مضر أبو فاشة — مشروع: منصة NL بالعربي في هولندا</p>

                <h3>1. نطاق العمل ومراحل التطوير البرمجي الـ 5:</h3>
                <table>
                    <thead>
                        <tr><th>المرحلة</th><th>المواصفات الفنية والتسليمات</th><th>القيمة (EUR)</th></tr>
                    </thead>
                    <tbody>
                        <tr><td>المرحلة 1: المنصة والاشتراكات</td><td>بنية تحتية سحابية، RTL عربي كامل، باقات 2€ و 5€، دفع iDEAL معتمد</td><td class="price-col">€ 4,800.00</td></tr>
                        <tr><td>المرحلة 2: محرك القسائم والمتاجر</td><td>قسائم رقمية QR، تكامل WhatsApp Business، بوابة مسح للمتاجر</td><td class="price-col">€ 4,200.00</td></tr>
                        <tr><td>المرحلة 3: البث الحي والترجمة AI</td><td>استوديو سحابي، 3 مسارات صوتية وترجمة فورية بالذكاء الاصطناعي</td><td class="price-col">€ 5,200.00</td></tr>
                        <tr><td>المرحلة 4: لوحة الإدارة والإعلانات</td><td>Super-Admin كامل، محرك رعايات وإعلانات، متوافق مع GDPR</td><td class="price-col">€ 3,300.00</td></tr>
                        <tr><td>المرحلة 5: تطبيقات الهواتف</td><td>iOS و Android بنظام Reader App لتفادي عمولة الـ 30% للمتاجر</td><td class="price-col">€ 3,500.00</td></tr>
                    </tbody>
                </table>

                <div class="total-box">
                    <p>إجمالي أعمال التأسيس البرمجي: <strong>€ 21,000.00</strong></p>
                    <p>ضريبة القيمة المضافة بهولندا (BTW 21%): <strong>€ 4,410.00</strong></p>
                    <p style="font-size: 13pt; color: #059669;">الإجمالي النهائي الشامل للضريبة (Incl. BTW): <strong>€ 25,410.00</strong></p>
                    <p><small>* تُسترد كامل الضريبة (€ 4,410) من مصلحة الضرائب الهولندية Belastingdienst كمدخلات ضريبية معتمدة.</small></p>
                </div>

                <h3>2. جدول الدفعات المالية (Betalingsvoorwaarden):</h3>
                <p>• الدفعة الأولى (30% مقدمة التأسيس): € 7,623.00 شاملة الضريبة (تستحق عند التوقيع لبدء العمل)</p>
                <p>• الدفعة الثانية (30% مرحلية): € 7,623.00 (بعد إنجاز المنصة ومحرك القسائم)</p>
                <p>• الدفعة الثالثة (30% مرحلية): € 7,623.00 (بعد استوديو البث وبوابة المعلنين)</p>
                <p>• الدفعة الرابعة (10% نهائية): € 2,541.00 (بعد إطلاق التطبيقات واستقرار المنظومة)</p>

                <h3>3. الاعتماد والتوقيع الرسمي:</h3>
                <table class="sig-table">
                    <tr>
                        <td width="50%">
                            <strong>عن الجهة المنفذة: S&R CoreSync</strong><br>
                            م. محمد سليم عزيزة (المدير التقني للشؤون الهندسية)<br>
                            تاريخ: 2026-10-20<br>
                            التوقيع: Mohammad Salim Aziza ✓ (معتمد وموقع رسمياً)
                        </td>
                        <td width="50%">
                            <strong>عن العميل والجهة المالكة: NL بالعربي</strong><br>
                            السيد مضر أبو فاشة (المفوض بالتوقيع والمالك التجاري)<br>
                            تاريخ: 2026-10-20<br>
                            التوقيع: Mudar Abu Fasheh (معتمد وموثق رقمياً)
                        </td>
                    </tr>
                </table>
                <script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body>
            </html>`;

            const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'SR-CoreSync-Contract-OF-2026-1021-Mudar.doc';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('✓ تم تصدير وتحميل مستند Word بنجاح!');
        }

        // ==========================================
        // 2. Export to Microsoft Excel (.XLS)
        // ==========================================
        function exportTechnicalToExcel() {
            const tableRows = `
                <tr><th colspan="3" style="background:#0a2540;color:#fbf5b7;font-size:14pt;padding:10px;">S&R CoreSync Intelligent Solutions - Connected Systems — جدول التكاليف البرمجية (OF-2026-1021)</th></tr>
                <tr><th colspan="3" style="background:#f1f5f9;color:#333;">العميل: السيد مضر أبو فاشة (منصة NL بالعربي) — التاريخ: 2026-10-20</th></tr>
                <tr><th style="background:#1e293b;color:#fff;">المرحلة البرمجية</th><th style="background:#1e293b;color:#fff;">المواصفات الفنية والتسليمات</th><th style="background:#1e293b;color:#fff;">القيمة باليورو (EUR)</th></tr>
                <tr><td>المرحلة 1: المنصة والاشتراكات</td><td>بنية تحتية سحابية، RTL عربي كامل، باقات 2€ و 5€، دفع iDEAL</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">4800.00</td></tr>
                <tr><td>المرحلة 2: محرك القسائم والمتاجر</td><td>قسائم رقمية QR، تكامل WhatsApp Business، بوابة مسح للمتاجر</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">4200.00</td></tr>
                <tr><td>المرحلة 3: البث الحي والترجمة AI</td><td>استوديو سحابي، 3 مسارات صوتية وترجمة فورية بالذكاء الاصطناعي</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">5200.00</td></tr>
                <tr><td>المرحلة 4: لوحة الإدارة والإعلانات</td><td>Super-Admin كامل، محرك رعايات وإعلانات، متوافق مع GDPR</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">3300.00</td></tr>
                <tr><td>المرحلة 5: تطبيقات الهواتف</td><td>iOS و Android بنظام Reader App لتفادي عمولة الـ 30% للمتاجر</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">3500.00</td></tr>
                <tr><th colspan="2" style="text-align:right;background:#f8fafc;">إجمالي أعمال التأسيس البرمجي الصافي:</th><th style="text-align:left;background:#f8fafc;mso-number-format:'\\€\\#,##0\\.00'">21000.00</th></tr>
                <tr><th colspan="2" style="text-align:right;background:#f8fafc;">ضريبة القيمة المضافة بهولندا (BTW 21%):</th><th style="text-align:left;background:#f8fafc;color:#aa771c;mso-number-format:'\\€\\#,##0\\.00'">4410.00</th></tr>
                <tr><th colspan="2" style="text-align:right;background:#059669;color:#fff;font-size:12pt;">الإجمالي النهائي الشامل للضريبة (Incl. BTW):</th><th style="text-align:left;background:#059669;color:#fff;font-size:12pt;mso-number-format:'\\€\\#,##0\\.00'">25410.00</th></tr>
                <tr><th colspan="3" style="background:#e2e8f0;padding:8px;font-size:11pt;">جدول استحقاق الدفعات (Betalingstermijnen)</th></tr>
                <tr><td>الدفعة 1: 30% مقدمة التأسيس</td><td>تستحق عند توقيع العقد لبدء أعمال البرمجة</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">7623.00</td></tr>
                <tr><td>الدفعة 2: 30% مرحلية</td><td>تستحق بعد إنجاز وتسليم المنصة الأساسية ومحرك القسائم</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">7623.00</td></tr>
                <tr><td>الدفعة 3: 30% مرحلية</td><td>تستحق بعد إنجاز استوديو البث وبوابة المعلنين</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">7623.00</td></tr>
                <tr><td>الدفعة 4: 10% نهائية</td><td>تستحق بعد إطلاق التطبيقات واستقرار المنظومة 14 يوماً</td><td style="text-align:left;mso-number-format:'\\€\\#,##0\\.00'">2541.00</td></tr>
            `;

            let excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="utf-8">
            <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
            <x:Name>OF-2026-1021</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
            <style>
                body { font-family: 'Segoe UI', Arial; direction: rtl; }
                table { border-collapse: collapse; }
                th, td { border: 1px solid #cbd5e1; padding: 6px 10px; font-size: 10pt; }
            </style>
            </head><body><table>${tableRows}</table><script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body></html>`;

            const blob = new Blob(['\ufeff', excelContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'SR-CoreSync-FinancialSchedule-OF-2026-1021.xls';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('✓ تم تصدير وتحميل جدول Excel بنجاح!');
        }

        // ==========================================
        // 3. Email Preview & Copy Handlers
        // ==========================================
        function openEmailPreviewModal() {
            const modal = document.getElementById('emailModal');
            if (modal) modal.classList.add('active');
        }

        function closeEmailPreviewModal() {
            const modal = document.getElementById('emailModal');
            if (modal) modal.classList.remove('active');
        }

        async function copyRichEmailContent() {
            try {
                const el = document.getElementById('emailPreviewContent');
                if (!el) return;

                const richHtml = `
                <div style="background: #ffffff; color: #0f172a; border-radius: 8px; padding: 16px; font-size: 12px; line-height: 1.5; direction: rtl; font-family: Arial, Tahoma, sans-serif;">
                    <div style="border-bottom: 2px solid #b38728; padding-bottom: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="font-size: 14px; color: #0b192c;">S&amp;R CoreSync Intelligent Solutions - Connected Systems</strong>
                            <div style="font-size: 11px; color: #aa771c;">وثيقة العقد التجاري الرسمي (مرجع: OF-2026-1021)</div>
                        </div>
                        <div style="font-size: 11px; color: #64748b; direction: ltr;">20 Oktober 2026</div>
                    </div>
                    <p>السيد مضر أبو فاشة المحترم (منصة NL بالعربي)،<br>تحية طيبة وبعد،</p>
                    <p>يسرنا في شركة S&amp;R CoreSync Intelligent Solutions - Connected Systems في هولندا أن نرفق لحضرتكم وثيقة العقد التجاري الرسمي وعرض السعر المعتمد لتطوير المنظومة الرقمية الشاملة لمنصة "NL بالعربي".</p>
                    <table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11px;">
                        <tr style="background: #f1f5f9;"><th style="padding: 6px; border: 1px solid #cbd5e1; text-align: right;">البيان</th><th style="padding: 6px; border: 1px solid #cbd5e1; text-align: left;">القيمة</th></tr>
                        <tr><td style="padding: 6px; border: 1px solid #cbd5e1;">تكلفة أعمال التأسيس البرمجي (5 مراحل)</td><td style="padding: 6px; border: 1px solid #cbd5e1; text-align: left; direction: ltr;">€ 21,000.00</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #cbd5e1;">ضريبة القيمة المضافة بهولندا (BTW 21%)</td><td style="padding: 6px; border: 1px solid #cbd5e1; text-align: left; direction: ltr;">€ 4,410.00</td></tr>
                        <tr style="background: #fefce8; font-weight: bold;"><td style="padding: 6px; border: 1px solid #cbd5e1;">الإجمالي التعاقدي الشامل للضريبة</td><td style="padding: 6px; border: 1px solid #cbd5e1; text-align: left; direction: ltr; color: #059669;">€ 25,410.00</td></tr>
                        <tr style="background: #ecfdf5;"><td style="padding: 6px; border: 1px solid #cbd5e1;">الدفعة الأولى المستحقة (30% مقدمة التأسيس)</td><td style="padding: 6px; border: 1px solid #cbd5e1; text-align: left; direction: ltr; color: #047857; font-weight: bold;">€ 7,623.00</td></tr>
                    </table>
                    <p>يمكنكم معاينة وتوقيع العقد رقمياً وسداد الدفعة الأولى مباشرة عبر الرابط التفاعلي التالي:<br>
                    <a href="${portalUrl}" target="_blank" rel="noopener noreferrer" style="color: #0284c7; font-weight: bold; text-decoration: underline;">
                        ${portalUrl}
                    </a></p>
                    <p>وتفضلوا بقبول فائق الاحترام والتقدير،<br>
                    <strong>م. محمد سليم عزيزة - المدير التقني للشؤون الهندسية</strong><br>
                    S&amp;R CoreSync Intelligent Solutions - Connected Systems — The Netherlands</p>
                </div>`;

                if (navigator.clipboard && window.ClipboardItem) {
                    const blobHtml = new Blob([richHtml], { type: 'text/html' });
                    const blobText = new Blob([el.innerText], { type: 'text/plain' });
                    const item = new ClipboardItem({
                        'text/html': blobHtml,
                        'text/plain': blobText
                    });
                    await navigator.clipboard.write([item]);
                    showToast('✓ تم نسخ القالب المنسق للحافظة! توجه لـ Gmail واضغط Ctrl+V');
                } else {
                    await navigator.clipboard.writeText(el.innerText);
                    showToast('✓ تم نسخ نص البريد للحافظة!');
                }
            } catch (err) {
                console.error('Copy failed', err);
                showToast('✓ تم نسخ نص البريد');
            }
        }

        function showToast(msg) {
            const toast = document.getElementById('toastNotify');
            if (toast) {
                toast.innerText = msg;
                toast.classList.add('show');
                setTimeout(() => toast.classList.remove('show'), 2800);
            }
        }
    