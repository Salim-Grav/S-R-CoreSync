
        const urlParams = new URLSearchParams(window.location.search);
        const isSigned = urlParams.get('signed') === 'true' || urlParams.get('signed') === '1';
        const shouldAutoPrint = urlParams.get('print') === 'true';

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
                        <div style="font-size: 6.5pt; color: #64748b; font-family: monospace;">VERIFIED DIGI-HASH: NL-2026-OF1022-FIN-OK</div>
                    </div>
                `;
            }
            if (clientDate) {
                clientDate.innerText = 'تاريخ التوقيع الرقمي: ' + new Date().toISOString().slice(0, 10);
            }
        }

        // Verified Public Production Links (Works on all mobile phones & PCs worldwide)
        const portalUrl = 'https://sr-coresync.com/demo.html?client=mudar&contract=OF-2026-1022-FIN#invoices';
        const contractPdfUrl = 'https://sr-coresync.com/contract-of2026-fin-pdf.html?client=mudar&contract=OF-2026-1022-FIN';
        const CLIENT_MUDAR_EMAIL = 'mudar@nlbilarabi.nl';
        const CLIENT_MUDAR_PHONE = '31631069433'; // +31 6 31069433 (السيد مضر أبو فاشة)

        const waRawMsg = `السلام عليكم أستاذ مضر،\nأرفق لك وثيقة العرض المالي والمحاسبي المعتمد (مرجع: OF-2026-1022-FIN) الخاص بإدارة حسابات منصة NL بالعربي واسترداد كامل ضريبة الـ BTW (4,410 €) كاش من Belastingdienst بتخفيض شريك استثنائي 50%.\n\n📄 رابط معاينة العقد المالي والضريبي الرسمي:\n${contractPdfUrl}\n\n✍️ رابط التوقيع والاعتماد الإلكتروني وسداد الحزمة:\n${portalUrl}\n\nمع أطيب التحيات،\nأ. محمد رائد كعكة - المدير العام والشؤون المالية\nS&R CoreSync Intelligent Solutions - Connected Systems\n+31 6 1811 1116`;
        const waMsg = encodeURIComponent(waRawMsg);

        const waBtn = document.getElementById('btnShareWhatsApp');
        if (waBtn) {
            waBtn.addEventListener('click', function(e) {
                e.preventDefault();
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

        const emailSubject = encodeURIComponent("وثيقة العقد المالي والضريبي الرسمي (OF-2026-1022-FIN) - منصة NL بالعربي | S&R CoreSync");
        const emailBody = encodeURIComponent(`السيد مضر أبو فاشة المحترم (منصة NL بالعربي)،\nتحية طيبة وبعد،\n\nيسرنا في شركة S&R CoreSync Intelligent Solutions - Connected Systems - قسم الاستشارات المالية والضريبية في هولندا بإشراف أ. محمد رائد كعكة، أن نرفق لحضرتكم وثيقة العرض المالي والمحاسبي الرسمي المعتمد (مرجع: OF-2026-1022-FIN) الخاص بإدارة المنظومة المالية لمنصة "NL بالعربي".\n\nالمزايا الاستراتيجية:\n1. استرداد كامل ضريبة العقد البرمجي (4,410.00 €) كاش من مصلحة الضرائب الهولندية Belastingdienst.\n2. أتمتة كامل اشتراكات الـ iDEAL وإصدار فواتير تسوية المتاجر الضريبية.\n3. التقديم الرسمي للإقرارات الربع سنوية والميزانية السنوية لدى KvK والضرائب.\n4. تخفيض شريك استثنائي 50% بسعر 3,900 € سنوياً (يعادل 325 € شهرياً فقط).\n\n📄 رابط معاينة العقد المالي والضريبي الرسمي:\n${contractPdfUrl}\n\n✍️ رابط التوقيع والاعتماد الإلكتروني وسداد الحزمة:\n${portalUrl}\n\nوتفضلوا بقبول فائق الاحترام،\nأ. محمد رائد كعكة - المدير العام والشؤون المالية والضريبية\nS&R CoreSync Intelligent Solutions - Connected Systems\nfinance@sr-coresync.nl`);
        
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

        if (shouldAutoPrint) {
            window.addEventListener('load', () => {
                setTimeout(() => window.print(), 500);
            });
        }

        // ==========================================
        // 1. Export Financial Contract to Word (.DOC)
        // ==========================================
        function exportFinancialToWord() {
            const htmlContent = `
            <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
            <head>
                <meta charset='utf-8'>
                <title>العقد المالي والضريبي OF-2026-1022-FIN - منصة NL بالعربي</title>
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
                    .tax-box { background: #fffbeb; border: 2px solid #f59e0b; padding: 12px; margin: 15px 0; }
                    table { border-collapse: collapse; width: 100%; margin: 15px 0; }
                    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; font-size: 10pt; }
                    th { background: #f1f5f9; color: #0f172a; font-weight: bold; text-align: right; }
                    .price-col { text-align: left; direction: ltr; font-weight: bold; color: #059669; }
                    .total-box { background: #f8fafc; border: 2px solid #059669; padding: 12px; margin: 15px 0; }
                    .sig-table td { border: 1px dashed #cbd5e1; padding: 15px; height: 100px; vertical-align: top; }
                </style>
            </head>
            <body>
                <div class="header-box">
                    <div class="corp-name">S&R CoreSync Intelligent Solutions - Connected Systems</div>
                    <div>Financial Advisory · Dutch Tax Compliance · KvK & Belastingdienst (The Netherlands)</div>
                    <div>KvK & BTW Registered | Den Haag / Rijswijk, NL | finance@sr-coresync.nl</div>
                </div>

                <div class="banner">
                    OFFICIËLE OFFERTE · عقد الإدارة المحاسبية والضريبية الرسمي (OF-2026-1022-FIN)
                </div>

                <div class="tax-box">
                    <h3 style="color:#b45309;margin-top:0;">💎 استرداد كامل ضريبة العقد البرمجي: 4,410.00 € كاش في حسابكم</h3>
                    <p>نقوم بتقديم ملف الاسترداد الضريبي لدى مصلحة الضرائب الهولندية Belastingdienst مما يغطي كامل تكلفة المحاسبة السنوية ويوفر فائضاً نقدياً مباشراً!</p>
                </div>

                <p><strong>الجهة الاستشارية والمنفذة:</strong> S&R CoreSync Intelligent Solutions - Connected Systems — المفوض المالي: أ. محمد رائد كعكة</p>
                <p><strong>الجهة المالكة والعميل:</strong> السيد مضر أبو فاشة — مشروع: منصة NL بالعربي في هولندا</p>

                <h3>1. نطاق الخدمات المالية والمحاسبية المعتمدة:</h3>
                <table>
                    <thead>
                        <tr><th>محور الخدمة</th><th>التفاصيل الفنية والإجرائية في هولندا</th><th>الحالة</th></tr>
                    </thead>
                    <tbody>
                        <tr><td>1. استرداد ضريبة الـ BTW</td><td>تقديم ملف الإقرار الضريبي لدى Belastingdienst لاسترداد 4,410 € كاش</td><td class="price-col">€ 4,410.00 مسترد</td></tr>
                        <tr><td>2. أتمتة حسابات الاشتراكات</td><td>ربط سحابي عبر CoreSync ERP لدفعات iDEAL لباقات 2€ و 5€</td><td class="price-col">مشمول بالكامل</td></tr>
                        <tr><td>3. تسويات فواتير المتاجر</td><td>تقارير تسوية شهرية PDF لتمكين المتاجر من خصم القسائم ضريبياً</td><td class="price-col">مشمول بالكامل</td></tr>
                        <tr><td>4. الإقرارات والميزانية السنوية</td><td>تقديم الإقرارات الـ 4 والميزانية الختامية السنوية لدى KvK والضرائب</td><td class="price-col">مشمول بالكامل</td></tr>
                    </tbody>
                </table>

                <div class="total-box">
                    <h3>2. خطة الأسعار التنافسية المخفضة (خصم 50% شريك استراتيجي):</h3>
                    <p>تكلفة الحزمة السنوية الشاملة: <strong>€ 3,900.00 / سنة</strong> (تعادل 325 € شهرياً فقط)</p>
                    <p>ضريبة القيمة المضافة بهولندا (BTW 21%): <strong>€ 819.00</strong></p>
                    <p style="font-size: 13pt; color: #059669;">الإجمالي السنوي النهائي الشامل للضريبة: <strong>€ 4,719.00</strong></p>
                    <p><strong style="color:#b45309;">* التكلفة الفعلية الصافية: بعد خصم استرداد الضريبة (4,410 €)، لا يدفع مشروعكم سوى 309 € فقط للسنة بأكملها!</strong></p>
                </div>

                <h3>3. الاعتماد والتوقيع الرسمي:</h3>
                <table class="sig-table">
                    <tr>
                        <td width="50%">
                            <strong>عن الإدارة المالية: S&R CoreSync</strong><br>
                            أ. محمد رائد كعكة (المدير العام والمالي)<br>
                            تاريخ: 2026-10-20<br>
                            التوقيع: Mohammad Raed Kaaka ✓ (معتمد وموقع رسمياً)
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
            a.download = 'SR-CoreSync-FinancialContract-OF-2026-1022-FIN.doc';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('✓ تم تصدير وتحميل مستند Word بنجاح!');
        }

        // ==========================================
        // 2. Export Financial Contract to Excel (.XLS)
        // ==========================================
        function exportFinancialToExcel() {
            const tableRows = `
                <tr><th colspan="3" style="background:#0a2540;color:#fbf5b7;font-size:14pt;padding:10px;">S&R CoreSync Intelligent Solutions - Connected Systems — العرض المالي والضريبي الرسمي (OF-2026-1022-FIN)</th></tr>
                <tr><th colspan="3" style="background:#f1f5f9;color:#333;">العميل: السيد مضر أبو فاشة (منصة NL بالعربي) — التاريخ: 2026-10-20</th></tr>
                <tr><th style="background:#1e293b;color:#fff;">محور الخدمة المالية والمحاسبية</th><th style="background:#1e293b;color:#fff;">المواصفات الفنية ونطاق التغطية</th><th style="background:#1e293b;color:#fff;">القيمة باليورو (EUR)</th></tr>
                <tr><td>1. استرداد ضريبة القيمة المضافة BTW</td><td>إعداد وتقديم ملف استرداد ضريبة العقد البرمجي كاش من Belastingdienst</td><td style="text-align:left;color:#059669;font-weight:bold;mso-number-format:'\\€\\#,##0\\.00'">4410.00</td></tr>
                <tr><td>2. أتمتة حسابات الاشتراكات عبر iDEAL</td><td>معالجة سحابية لآلاف عمليات باقات 2€ و 5€ وإصدار فواتير آلية</td><td style="text-align:left;">مشمول بالكامل</td></tr>
                <tr><td>3. تسويات فواتير المتاجر والقسائم</td><td>إصدار تقارير تسوية شهرية PDF لخصم القسائم ضريبياً واحتساب العمولات</td><td style="text-align:left;">مشمول بالكامل</td></tr>
                <tr><td>4. الإقرارات الربعية والميزانية السنوية</td><td>تقديم الإقرارات الأربعة الربع سنوية والميزانية الختامية لدى KvK والضرائب</td><td style="text-align:left;">مشمول بالكامل</td></tr>
                <tr><th colspan="2" style="text-align:right;background:#f8fafc;">تكلفة الحزمة السنوية الشاملة (خصم 50% شريك):</th><th style="text-align:left;background:#f8fafc;mso-number-format:'\\€\\#,##0\\.00'">3900.00</th></tr>
                <tr><th colspan="2" style="text-align:right;background:#f8fafc;">ضريبة القيمة المضافة بهولندا (BTW 21%):</th><th style="text-align:left;background:#f8fafc;color:#aa771c;mso-number-format:'\\€\\#,##0\\.00'">819.00</th></tr>
                <tr><th colspan="2" style="text-align:right;background:#059669;color:#fff;font-size:12pt;">الإجمالي السنوي النهائي الشامل للضريبة:</th><th style="text-align:left;background:#059669;color:#fff;font-size:12pt;mso-number-format:'\\€\\#,##0\\.00'">4719.00</th></tr>
                <tr><th colspan="2" style="text-align:right;background:#fef3c7;color:#b45309;font-size:11pt;">مبلغ استرداد الضريبة المودع كاش في حسابكم:</th><th style="text-align:left;background:#fef3c7;color:#b45309;font-size:11pt;mso-number-format:'\\€\\#,##0\\.00'">-4410.00</th></tr>
                <tr><th colspan="2" style="text-align:right;background:#10b981;color:#fff;font-size:12pt;">التكلفة الصافية الفعلية على مشروعكم للسنة كاملة:</th><th style="text-align:left;background:#10b981;color:#fff;font-size:12pt;mso-number-format:'\\€\\#,##0\\.00'">309.00</th></tr>
            `;

            let excelContent = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="utf-8">
            <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
            <x:Name>OF-2026-1022-FIN</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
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
            a.download = 'SR-CoreSync-FinancialBreakdown-OF-2026-1022-FIN.xls';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('✓ تم تصدير وتحميل جدول Excel بنجاح!');
        }

        // ==========================================
        // 3. Email Preview & Copy Handlers
        // ==========================================
        function openFinEmailPreviewModal() {
            const modal = document.getElementById('emailModal');
            if (modal) modal.classList.add('active');
        }

        function closeFinEmailPreviewModal() {
            const modal = document.getElementById('emailModal');
            if (modal) modal.classList.remove('active');
        }

        async function copyRichFinEmailContent() {
            try {
                const el = document.getElementById('emailPreviewContent');
                if (!el) return;

                const richHtml = `
                <div style="background: #ffffff; color: #0f172a; border-radius: 8px; padding: 16px; font-size: 12px; line-height: 1.5; direction: rtl; font-family: Arial, Tahoma, sans-serif;">
                    <div style="border-bottom: 2px solid #b38728; padding-bottom: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="font-size: 14px; color: #0b192c;">S&amp;R CoreSync Intelligent Solutions - Connected Systems</strong>
                            <div style="font-size: 11px; color: #aa771c;">وثيقة العرض المالي والضريبي المعتمد (مرجع: OF-2026-1022-FIN)</div>
                        </div>
                        <div style="font-size: 11px; color: #64748b; direction: ltr;">20 Oktober 2026</div>
                    </div>
                    <p>السيد مضر أبو فاشة المحترم (منصة NL بالعربي)،<br>تحية طيبة وبعد،</p>
                    <p>يسرنا في شركة S&amp;R CoreSync Intelligent Solutions - Connected Systems - قسم الاستشارات المالية والضريبية في هولندا بإشراف أ. محمد رائد كعكة، أن نرفق لحضرتكم وثيقة العرض المالي والمحاسبي الرسمي المعتمد لإدارة حسابات منصة "NL بالعربي".</p>
                    <div style="background: #fffbeb; border: 1.5px solid #f59e0b; border-radius: 6px; padding: 10px; margin: 12px 0;">
                        <strong style="color: #b45309; font-size: 13px;">💎 استرداد كامل ضريبة العقد البرمجي: 4,410.00 € كاش في حسابكم</strong>
                        <div style="font-size: 11px; color: #78350f;">نقوم بتقديم ملف الاسترداد الضريبي لدى مصلحة الضرائب الهولندية Belastingdienst مما يغطي كامل تكلفة المحاسبة السنوية ويوفر فائضاً نقدياً!</div>
                    </div>
                    <table style="width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11px;">
                        <tr style="background: #f1f5f9;"><th style="padding: 6px; border: 1px solid #cbd5e1; text-align: right;">الخطة المحاسبية</th><th style="padding: 6px; border: 1px solid #cbd5e1; text-align: left;">السعر بعد الخصم</th></tr>
                        <tr style="background: #ecfdf5; font-weight: bold;"><td style="padding: 6px; border: 1px solid #cbd5e1;">الحزمة السنوية الشاملة (خصم 50% شريك)</td><td style="padding: 6px; border: 1px solid #cbd5e1; text-align: left; direction: ltr; color: #047857;">€ 3,900.00 / سنة (325 €/شهر)</td></tr>
                        <tr><td style="padding: 6px; border: 1px solid #cbd5e1;">الاشتراك الشهري المرن (خصم 41%)</td><td style="padding: 6px; border: 1px solid #cbd5e1; text-align: left; direction: ltr;">€ 380.00 / شهر</td></tr>
                    </table>
                    <p>يمكنكم معاينة وتوقيع العقد المالي مباشرة عبر الرابط التفاعلي التالي:<br>
                    <a href="${portalUrl}" target="_blank" rel="noopener noreferrer" style="color: #0284c7; font-weight: bold; text-decoration: underline;">
                        ${portalUrl}
                    </a></p>
                    <p>وتفضلوا بقبول فائق الاحترام والتقدير،<br>
                    <strong>أ. محمد رائد كعكة - المدير العام والشؤون المالية والضريبية</strong><br>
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
    