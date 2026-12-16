
// Feature 2: Live ROI Calculator Logic
function calcPortalRoi() {
    const teamEl = document.getElementById('slideRoiTeam');
    const hoursEl = document.getElementById('slideRoiHours');
    const costEl = document.getElementById('slideRoiCost');
    if (!teamEl || !hoursEl || !costEl) return;

    const team = parseInt(teamEl.value) || 20;
    const hours = parseInt(hoursEl.value) || 18;
    const cost = parseInt(costEl.value) || 45;

    // Display updates
    const dispTeam = document.getElementById('dispRoiTeam');
    if (dispTeam) dispTeam.innerText = team + ' ' + (document.documentElement.lang === 'ar' ? 'موظف' : 'staff');

    const dispHours = document.getElementById('dispRoiHours');
    if (dispHours) dispHours.innerText = hours + ' ' + (document.documentElement.lang === 'ar' ? 'ساعة/أسبوع' : 'hrs/wk');

    const dispCost = document.getElementById('dispRoiCost');
    if (dispCost) dispCost.innerText = '€ ' + cost + ' / ' + (document.documentElement.lang === 'ar' ? 'ساعة' : 'hr');

    // Formulas:
    // CoreSync automates ~75% of manual operational hours
    const hoursSavedYear = Math.round(hours * 52 * 0.75);
    const savingsYear = Math.round(hoursSavedYear * cost);
    const roiPercent = Math.min(1450, Math.max(340, Math.round((savingsYear / 4200) * 100)));

    const resSavings = document.getElementById('resRoiSavings');
    if (resSavings) resSavings.innerText = '€ ' + savingsYear.toLocaleString();

    const resHours = document.getElementById('resRoiHours');
    if (resHours) resHours.innerText = hoursSavedYear.toLocaleString() + ' ' + (document.documentElement.lang === 'ar' ? 'ساعة' : 'hours');

    const resYield = document.getElementById('resRoiYield');
    if (resYield) resYield.innerText = roiPercent + '% Net';
}

// Feature 3: Toggle Hotline Widget & Localize WhatsApp Messages
function toggleHotlineWidget(e) {
    if (e) e.stopPropagation();
    const widget = document.getElementById('sovereignHotlineWidget');
    if (!widget) return;
    widget.classList.toggle('open');
}

document.addEventListener('click', function(e) {
    const widget = document.getElementById('sovereignHotlineWidget');
    if (widget && !widget.contains(e.target)) {
        widget.classList.remove('open');
    }
});

// Configure localized WhatsApp message on load

function openRoiCertModal() {
    const clientNameInput = document.getElementById('quickClientNameInput');
    const name = clientNameInput && clientNameInput.value ? clientNameInput.value.trim() : 'المجموعة الشريكة المؤسسية';
    const dispEl = document.getElementById('certClientNameDisplay');
    if (dispEl) dispEl.innerText = name;

    const resSavings = document.getElementById('resRoiSavings');
    const certSavings = document.getElementById('certRoiSavingsVal');
    if (resSavings && certSavings) certSavings.innerText = resSavings.innerText;

    const resHours = document.getElementById('resRoiHours');
    const certHours = document.getElementById('certRoiHoursVal');
    if (resHours && certHours) certHours.innerText = resHours.innerText;

    const resYield = document.getElementById('resRoiYield');
    const certYield = document.getElementById('certRoiYieldVal');
    if (resYield && certYield) certYield.innerText = resYield.innerText;

    const modal = document.getElementById('roiCertModal');
    if (modal) modal.classList.add('active');
}

function closeRoiCertModal() {
    const modal = document.getElementById('roiCertModal');
    if (modal) modal.classList.remove('active');
}

let selectedBookingTopic = '☁️ معمارية Cloud ERP السحابية';
let selectedBookingHost = 'م. محمد سليم عزيزة (CTO)';
let selectedBookingSlot = '09:30 CET';

function openStrategicBookingModal() {
    const modal = document.getElementById('strategicBookingModal');
    if (modal) modal.classList.add('active');
}

function closeStrategicBookingModal() {
    const modal = document.getElementById('strategicBookingModal');
    if (modal) modal.classList.remove('active');
}

function selectBookingTopic(btn, topic) {
    const pills = btn.parentElement.querySelectorAll('.booking-pill');
    pills.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    selectedBookingTopic = topic;
}

function selectBookingHost(btn, host) {
    const pills = btn.parentElement.querySelectorAll('.booking-pill');
    pills.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    selectedBookingHost = host;
}

function selectBookingSlot(btn, slot) {
    const slots = btn.parentElement.querySelectorAll('.booking-slot-btn');
    slots.forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    selectedBookingSlot = slot;
}

function confirmBookingAndOpenWa() {
    const box = document.getElementById('bookingConfirmBox');
    const summary = document.getElementById('bookingSummaryText');
    if (box) box.classList.add('active');
    if (summary) summary.innerText = `${selectedBookingTopic} | ${selectedBookingHost} | ${selectedBookingSlot}`;

    const phone = selectedBookingHost.includes('Raed') ? '31618111116' : '31618111116';
    const text = encodeURIComponent(`مرحباً، أود تأكيد موعد جلسة استشارية استراتيجية مع S&R CoreSync:\n- ${selectedBookingTopic}\n- ${selectedBookingHost}\n- ${selectedBookingSlot}`);
    setTimeout(() => {
        window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
    }, 600);
}

function runComplianceAuditScanner() {
    const btn = document.getElementById('btnRunAudit');
    const status = document.getElementById('auditStatusText');
    if (!btn || !status) return;
    btn.disabled = true;
    btn.innerText = '⏳ جاري فحص الامتثال والسيادة...';
    setTimeout(() => {
        btn.disabled = false;
        btn.innerText = '✓ اكتمل الفحص التجريبي (محاكاة)';
        status.innerHTML = '🟢 <strong>نتيجة الفحص التجريبي: اجتياز 100%</strong> — محاكاة فحص الامتثال والأمان على الشبكة.';
    }, 800);
}

function selectMigrationSystem(btn, sys) {
    const btns = btn.parentElement.querySelectorAll('.migration-sys-btn');
    btns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    calcMigrationEstimator();
}

function calcMigrationEstimator() {
    const range = document.getElementById('slideMigVolume');
    const vol = range ? parseInt(range.value, 10) : 250;
    const disp = document.getElementById('dispMigVolume');
    if (disp) disp.innerText = `${vol} جيجابايت`;

    const activeSysBtn = document.querySelector('.migration-systems-row .migration-sys-btn.active');
    const sys = activeSysBtn ? activeSysBtn.innerText : 'SAP';

    let hours = Math.round(vol * 0.12 + 12);
    let savings = sys.includes('SAP') || sys.includes('Oracle') ? 44 : 36;

    const valTime = document.getElementById('migValTime');
    if (valTime) valTime.innerText = `${hours} h (Zero-Downtime)`;

    const valIntegrity = document.getElementById('migValIntegrity');
    if (valIntegrity) valIntegrity.innerText = '99.98%';

    const valSavings = document.getElementById('migValSavings');
    if (valSavings) valSavings.innerText = `-${savings}%`;
}

// -------------------------------------------------------------
// Official Contracts Logic (NL bil Arabi - Mudar Abu Fasheh)
// Technical: OF-2026-1021 | Financial: OF-2026-1022-FIN
// -------------------------------------------------------------
function switchContractModal(type) {
    if (type === 'fin') {
        closeContractOf2026Modal();
        openContractOf2026FinModal();
    } else {
        closeContractOf2026FinModal();
        openContractOf2026Modal();
    }
}

function openContractOf2026Modal() {
    const modal = document.getElementById('contractOf2026Modal');
    if (modal) modal.classList.add('active');
}

function closeContractOf2026Modal() {
    const modal = document.getElementById('contractOf2026Modal');
    if (modal) modal.classList.remove('active');
}

let isContractOf2026Signed = false;

function signContractDigitally() {
    isContractOf2026Signed = true;
    const unsignedBox = document.getElementById('clientUnsignedBox');
    const signedBox = document.getElementById('clientSignedBox');
    if (unsignedBox) unsignedBox.classList.add('d-none');
    if (signedBox) signedBox.classList.remove('d-none');

    const statusBadge = document.getElementById('status-badge-inv-1021');
    if (statusBadge) {
        statusBadge.className = 'status-badge status-completed';
        statusBadge.innerText = 'تم التوقيع والاعتماد رقمياً ✓';
    }

    showPortalToast('✓ تم اعتماد وتوقيع العقد التقني رقمياً بنجاح من قبل السيد مضر أبو فاشة!');
}

function getOfficialShareUrl(contractRef) {
    return `https://sr-coresync.com/demo.html?client=mudar&contract=${contractRef}#invoices`;
}

function getOfficialPdfUrl(contractRef) {
    if (contractRef === 'OF-2026-1022-FIN') {
        return `https://sr-coresync.com/contract-of2026-fin-pdf.html?client=mudar&contract=OF-2026-1022-FIN`;
    }
    return `https://sr-coresync.com/contract-of2026-pdf.html?client=mudar&contract=OF-2026-1021`;
}

const CLIENT_MUDAR_EMAIL = 'mudar@nlbilarabi.nl';
const CLIENT_MUDAR_PHONE = '31631069433'; // +31 6 31069433 (السيد مضر أبو فاشة)

function shareContractViaWhatsApp() {
    const portalUrl = getOfficialShareUrl('OF-2026-1021');
    const contractPdfUrl = getOfficialPdfUrl('OF-2026-1021');
    const rawMsg = `السلام عليكم أستاذ مضر،\nأرفق لك وثيقة العقد التجاري الرسمي المعتمد لتطوير منصة NL بالعربي (مرجع: OF-2026-1021) بقيمة 21,000 € عبر بوابة S&R CoreSync في هولندا.\n\n📄 رابط معاينة العقد الرسمي (نسخة A4 موثقة):\n${contractPdfUrl}\n\n✍️ رابط التوقيع الرقمي وسداد الدفعة الأولى عبر iDEAL:\n${portalUrl}\n\nمع أطيب التحيات،\nم. محمد سليم عزيزة - S&R CoreSync`;
    const text = encodeURIComponent(rawMsg);
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(rawMsg).catch(() => {});
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
        window.location.href = `whatsapp://send?phone=${CLIENT_MUDAR_PHONE}&text=${text}`;
        setTimeout(() => {
            window.open(`https://wa.me/${CLIENT_MUDAR_PHONE}?text=${text}`, '_blank');
        }, 600);
    } else {
        const waWebUrl = `https://web.whatsapp.com/send?phone=${CLIENT_MUDAR_PHONE}&text=${text}`;
        const win = window.open(waWebUrl, '_blank');
        if (!win || win.closed) {
            window.open(`https://wa.me/${CLIENT_MUDAR_PHONE}?text=${text}`, '_blank');
        }
    }
    showPortalToast('✓ جاري فتح واتساب مع السيد مضر (+31631069433) وتم نسخ نص الرسالة والرابط للحافظة!');
}

const SR_CONTRACT_ENDPOINT = 'https://sr-lead-capture.sr-coresync.workers.dev/contract';

function extractContractBodyText(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return '';
    const card = modal.querySelector('.contract-modal-card') || modal;
    const clone = card.cloneNode(true);
    clone.querySelectorAll('button, .contract-tabs-nav, script, style').forEach(function (node) {
        if (node.parentNode) node.parentNode.removeChild(node);
    });
    return (clone.innerText || clone.textContent || '')
        .replace(/\u00a0/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

async function deliverContractEmail(ref, modalId, heading, subjectLine) {
    const bodyText = extractContractBodyText(modalId);
    if (bodyText.length < 40) {
        showPortalToast('⚠️ تعذّر قراءة نص العقد. افتح تبويب العقد ثم أعد المحاولة.');
        return;
    }

    const fullText = heading + '\n' + '='.repeat(52) + '\n\n' + bodyText +
        '\n\n— — —\nS&R CoreSync\nDen Haag / Rijswijk, The Netherlands\ninfo@sr-coresync.nl';
    const subject = subjectLine + ' (' + ref + ')';
    showPortalToast('⏳ جاري إرسال نص العقد كاملاً إلى ' + CLIENT_MUDAR_EMAIL + ' …');

    let sent = false;
    try {
        const controller = new AbortController();
        const timer = setTimeout(function () { controller.abort(); }, 15000);
        const res = await fetch(SR_CONTRACT_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ to: CLIENT_MUDAR_EMAIL, subject: subject, text: fullText, contractRef: ref, attach: true }),
            signal: controller.signal
        });
        clearTimeout(timer);
        const data = await res.json().catch(function () { return {}; });
        sent = res.ok && data.status === 'success';
        if (!sent) console.warn('Contract email rejected:', res.status, data.reason || data.message);
    } catch (err) {
        console.warn('Contract email failed:', err && err.message);
    }

    if (sent) {
        showPortalToast('✅ تم إرسال نص العقد كاملاً + ملف PDF إلى ' + CLIENT_MUDAR_EMAIL + ' بنجاح.');
        return;
    }

    try {
        if (navigator.clipboard) await navigator.clipboard.writeText(fullText);
    } catch (e) { /* ignore */ }

    const shortBody = 'نص العقد الكامل منسوخ في الحافظة — اضغط Ctrl+V داخل هذا البريد للصقه كاملاً.\n\n' +
        'معاينة العقد: ' + getOfficialPdfUrl(ref) + '\n' +
        'بوابة التوقيع: ' + getOfficialShareUrl(ref);
    const gmailUrl = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(CLIENT_MUDAR_EMAIL) +
        '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(shortBody);
    window.open(gmailUrl, '_blank');
    showPortalToast('📋 نُسخ نص العقد كاملاً. في نافذة Gmail اضغط Ctrl+V ثم أرسل.');
}

function shareContractViaEmail() {
    deliverContractEmail('OF-2026-1021', 'contractOf2026Modal',
        'وثيقة العقد التجاري الرسمي المعتمد — منصة NL بالعربي',
        'وثيقة العقد التجاري الرسمي المعتمد');
}

function printOfficialContractPdf() {
    const signedParam = isContractOf2026Signed ? 'true' : 'false';
    const printUrl = `contract-of2026-pdf.html?client=mudar&contract=OF-2026-1021&signed=${signedParam}&print=true`;
    window.open(printUrl, '_blank', 'width=1000,height=900,menubar=yes,toolbar=yes');
}

function exportTechnicalContractWord() {
    const html = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>العقد التجاري الرسمي OF-2026-1021</title>
    <style>body{font-family:'Segoe UI',Arial,sans-serif;direction:rtl;font-size:11pt;line-height:1.5;color:#1e293b;}table{border-collapse:collapse;width:100%;margin:15px 0;}th,td{border:1px solid #cbd5e1;padding:8px 10px;font-size:10pt;}th{background:#f1f5f9;font-weight:bold;text-align:right;}.price{direction:ltr;text-align:left;font-weight:bold;}.banner{background:#0f172a;color:#fbf5b7;padding:10px;font-weight:bold;font-size:13pt;}.total{background:#f8fafc;border:2px solid #b38728;padding:12px;margin:15px 0;}</style>
    </head><body>
    <h2>S&R CoreSync (The Netherlands)</h2>
    <div class='banner'>OFFICIËLE OFFERTE & OVEREENKOMST · عقد تجاري رسمي معتمد (OF-2026-1021)</div>
    <p><strong>الطرف الأول:</strong> S&R CoreSync — المفوض: م. محمد سليم عزيزة</p>
    <p><strong>الطرف الثاني:</strong> السيد مضر أبو فاشة — مشروع: منصة NL بالعربي في هولندا</p>
    <h3>مراحل التطوير البرمجي الـ 5:</h3>
    <table>
    <tr><th>المرحلة</th><th>التسليمات الفنية</th><th>القيمة (EUR)</th></tr>
    <tr><td>المرحلة 1: المنصة والاشتراكات</td><td>بنية تحتية سحابية، باقات 2€ و 5€، بوابة iDEAL</td><td class='price'>€ 4,800.00</td></tr>
    <tr><td>المرحلة 2: محرك القسائم والمتاجر</td><td>قسائم QR، ربط WhatsApp، بوابة مسح للمتاجر</td><td class='price'>€ 4,200.00</td></tr>
    <tr><td>المرحلة 3: البث الحي والترجمة AI</td><td>استوديو سحابي، 3 مسارات صوتية، ترجمة فورية AI</td><td class='price'>€ 5,200.00</td></tr>
    <tr><td>المرحلة 4: لوحة الإدارة والإعلانات</td><td>Super-Admin كامل، محرك رعايات، معايير GDPR</td><td class='price'>€ 3,300.00</td></tr>
    <tr><td>المرحلة 5: تطبيقات الهواتف</td><td>iOS و Android بنظام Reader App لتفادي عمولة الـ 30%</td><td class='price'>€ 3,500.00</td></tr>
    </table>
    <div class='total'>
    <p>صافي التأسيس البرمجي: <strong>€ 21,000.00</strong> | ضريبة BTW 21%: <strong>€ 4,410.00</strong></p>
    <p style='font-size:13pt;color:#059669;'>الإجمالي التعاقدي الشامل للضريبة: <strong>€ 25,410.00</strong></p>
    <p><small>* تسترد كامل الضريبة (4,410 €) كاش من Belastingdienst.</small></p>
    </div>
    <p><strong>الاعتماد والتوقيع:</strong> معتمد وموقع رسمياً من م. محمد سليم عزيزة والسيد مضر أبو فاشة.</p>
    
    <!-- Apple macOS Sovereign Language & Flags Dock -->
<aside class="apple-macos-dock-wrapper" id="appleMacosDockWrapper" aria-label="Sovereign Language Quick Dock">
    <div class="apple-macos-dock" id="appleMacosDock">
        <a href="./de/demo.html" class="apple-dock-item" data-sr-lang="de" data-tooltip="Deutsch (German)" aria-label="Deutsch (German)">
            <img src="./assets/flags/de.png" alt="DE" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./fr/demo.html" class="apple-dock-item" data-sr-lang="fr" data-tooltip="Français (French)" aria-label="Français (French)">
            <img src="./assets/flags/fr.png" alt="FR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./nl/demo.html" class="apple-dock-item" data-sr-lang="nl" data-tooltip="Nederlands (Dutch)" aria-label="Nederlands (Dutch)">
            <img src="./assets/flags/nl.png" alt="NL" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./en/demo.html" class="apple-dock-item" data-sr-lang="en" data-tooltip="English (English)" aria-label="English (English)">
            <img src="./assets/flags/gb.png" alt="EN" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./es/demo.html" class="apple-dock-item" data-sr-lang="es" data-tooltip="Español (Spanish)" aria-label="Español (Spanish)">
            <img src="./assets/flags/es.png" alt="ES" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./demo.html" class="apple-dock-item active" data-sr-lang="ar" data-tooltip="العربية (Arabic (HQ Master))" aria-label="العربية (Arabic (HQ Master))">
            <img src="./assets/flags/sa.png" alt="AR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./tr/demo.html" class="apple-dock-item" data-sr-lang="tr" data-tooltip="Türkçe (Turkish)" aria-label="Türkçe (Turkish)">
            <img src="./assets/flags/tr.png" alt="TR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <div class="apple-dock-separator"></div>
        <button type="button" class="apple-dock-item apple-dock-launchpad-btn" id="appleDockLaunchpadBtn" data-tooltip="جميع اللغات الـ 29 (Launchpad)" aria-label="Open Full 29 Languages Menu" data-sr-call="toggleAppleDockLaunchpad" data-sr-event>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span class="apple-dock-badge">29</span>
        </button>
    </div>
</aside>
<!-- Apple macOS Launchpad Modal (29 Sovereign Languages Grid) -->
<div class="apple-launchpad-overlay" id="appleMacosLaunchpadOverlay" aria-modal="true" role="dialog" aria-label="Apple Launchpad - All 29 Languages">
    <div class="apple-launchpad-backdrop" data-sr-call="toggleAppleDockLaunchpad" data-sr-event></div>
    <div class="apple-launchpad-window">
        <div class="apple-launchpad-header">
            <div class="apple-launchpad-title-wrap">
                <div class="apple-launchpad-dots">
                    <span class="apple-dot apple-dot-red" data-sr-call="toggleAppleDockLaunchpad" data-sr-event title="Close"></span>
                    <span class="apple-dot apple-dot-yellow"></span>
                    <span class="apple-dot apple-dot-green"></span>
                </div>
                <h3 class="apple-launchpad-title">🌐 اللغات السيادية المعتمدة (29 لغة ونظاماً ضريبياً)</h3>
            </div>
            <button type="button" class="apple-launchpad-close-btn" data-sr-call="toggleAppleDockLaunchpad" data-sr-event aria-label="Close">✕</button>
        </div>
        <div class="apple-launchpad-search-wrap">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input type="text" id="appleLaunchpadSearchInput" class="apple-launchpad-search-input" placeholder="ابحث عن دولة، لغة، أو نسبة الضريبة... / Search language, country, VAT..." autocomplete="off">
        </div>
        <div class="apple-launchpad-body">
            <div class="apple-launchpad-grid" id="appleLaunchpadGrid">
                <a href="./de/demo.html" class="apple-launchpad-card" data-code="de" data-name="deutsch german" data-sr-lang="de">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/de.png" alt="DE" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Deutsch</span>
                            <span class="apple-launchpad-sub">German</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MwSt 19%</span>
                </a>
                <a href="./fr/demo.html" class="apple-launchpad-card" data-code="fr" data-name="français french" data-sr-lang="fr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fr.png" alt="FR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Français</span>
                            <span class="apple-launchpad-sub">French</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 20%</span>
                </a>
                <a href="./nl/demo.html" class="apple-launchpad-card" data-code="nl" data-name="nederlands dutch" data-sr-lang="nl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/nl.png" alt="NL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Nederlands</span>
                            <span class="apple-launchpad-sub">Dutch</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">BTW 21%</span>
                </a>
                <a href="./en/demo.html" class="apple-launchpad-card" data-code="en" data-name="english english" data-sr-lang="en">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gb.png" alt="EN" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">English</span>
                            <span class="apple-launchpad-sub">English</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 20%</span>
                </a>
                <a href="./es/demo.html" class="apple-launchpad-card" data-code="es" data-name="español spanish" data-sr-lang="es">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/es.png" alt="ES" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Español</span>
                            <span class="apple-launchpad-sub">Spanish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 21%</span>
                </a>
                <a href="./it/demo.html" class="apple-launchpad-card" data-code="it" data-name="italiano italian" data-sr-lang="it">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/it.png" alt="IT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Italiano</span>
                            <span class="apple-launchpad-sub">Italian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 22%</span>
                </a>
                <a href="./sv/demo.html" class="apple-launchpad-card" data-code="sv" data-name="svenska swedish" data-sr-lang="sv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/se.png" alt="SV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Svenska</span>
                            <span class="apple-launchpad-sub">Swedish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./no/demo.html" class="apple-launchpad-card" data-code="no" data-name="norsk norwegian" data-sr-lang="no">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/no.png" alt="NO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Norsk</span>
                            <span class="apple-launchpad-sub">Norwegian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MVA 25%</span>
                </a>
                <a href="./da/demo.html" class="apple-launchpad-card" data-code="da" data-name="dansk danish" data-sr-lang="da">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/dk.png" alt="DA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Dansk</span>
                            <span class="apple-launchpad-sub">Danish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./fi/demo.html" class="apple-launchpad-card" data-code="fi" data-name="suomi finnish" data-sr-lang="fi">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fi.png" alt="FI" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Suomi</span>
                            <span class="apple-launchpad-sub">Finnish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ALV 25.5%</span>
                </a>
                <a href="./pl/demo.html" class="apple-launchpad-card" data-code="pl" data-name="polski polish" data-sr-lang="pl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pl.png" alt="PL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Polski</span>
                            <span class="apple-launchpad-sub">Polish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 23%</span>
                </a>
                <a href="./pt/demo.html" class="apple-launchpad-card" data-code="pt" data-name="português portuguese" data-sr-lang="pt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pt.png" alt="PT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Português</span>
                            <span class="apple-launchpad-sub">Portuguese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 23%</span>
                </a>
                <a href="./el/demo.html" class="apple-launchpad-card" data-code="el" data-name="ελληνικά greek" data-sr-lang="el">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gr.png" alt="EL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Ελληνικά</span>
                            <span class="apple-launchpad-sub">Greek</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ΦΠΑ 24%</span>
                </a>
                <a href="./cs/demo.html" class="apple-launchpad-card" data-code="cs" data-name="čeština czech" data-sr-lang="cs">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/cz.png" alt="CS" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Čeština</span>
                            <span class="apple-launchpad-sub">Czech</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 21%</span>
                </a>
                <a href="./ro/demo.html" class="apple-launchpad-card" data-code="ro" data-name="română romanian" data-sr-lang="ro">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ro.png" alt="RO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Română</span>
                            <span class="apple-launchpad-sub">Romanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 19%</span>
                </a>
                <a href="./hu/demo.html" class="apple-launchpad-card" data-code="hu" data-name="magyar hungarian" data-sr-lang="hu">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hu.png" alt="HU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Magyar</span>
                            <span class="apple-launchpad-sub">Hungarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ÁFA 27%</span>
                </a>
                <a href="./bg/demo.html" class="apple-launchpad-card" data-code="bg" data-name="български bulgarian" data-sr-lang="bg">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/bg.png" alt="BG" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Български</span>
                            <span class="apple-launchpad-sub">Bulgarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ДДС 20%</span>
                </a>
                <a href="./sk/demo.html" class="apple-launchpad-card" data-code="sk" data-name="slovenčina slovak" data-sr-lang="sk">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sk.png" alt="SK" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenčina</span>
                            <span class="apple-launchpad-sub">Slovak</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 20%</span>
                </a>
                <a href="./hr/demo.html" class="apple-launchpad-card" data-code="hr" data-name="hrvatski croatian" data-sr-lang="hr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hr.png" alt="HR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Hrvatski</span>
                            <span class="apple-launchpad-sub">Croatian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PDV 25%</span>
                </a>
                <a href="./lt/demo.html" class="apple-launchpad-card" data-code="lt" data-name="lietuvių lithuanian" data-sr-lang="lt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lt.png" alt="LT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Lietuvių</span>
                            <span class="apple-launchpad-sub">Lithuanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVM 21%</span>
                </a>
                <a href="./sl/demo.html" class="apple-launchpad-card" data-code="sl" data-name="slovenščina slovenian" data-sr-lang="sl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/si.png" alt="SL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenščina</span>
                            <span class="apple-launchpad-sub">Slovenian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DDV 22%</span>
                </a>
                <a href="./lv/demo.html" class="apple-launchpad-card" data-code="lv" data-name="latviešu latvian" data-sr-lang="lv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lv.png" alt="LV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Latviešu</span>
                            <span class="apple-launchpad-sub">Latvian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVN 21%</span>
                </a>
                <a href="./et/demo.html" class="apple-launchpad-card" data-code="et" data-name="eesti estonian" data-sr-lang="et">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ee.png" alt="ET" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Eesti</span>
                            <span class="apple-launchpad-sub">Estonian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KM 22%</span>
                </a>
                <a href="./ga/demo.html" class="apple-launchpad-card" data-code="ga" data-name="gaeilge irish" data-sr-lang="ga">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ie.png" alt="GA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Gaeilge</span>
                            <span class="apple-launchpad-sub">Irish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">CBL 23%</span>
                </a>
                <a href="./mt/demo.html" class="apple-launchpad-card" data-code="mt" data-name="malti maltese" data-sr-lang="mt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/mt.png" alt="MT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Malti</span>
                            <span class="apple-launchpad-sub">Maltese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 18%</span>
                </a>
                <a href="./demo.html" class="apple-launchpad-card active" data-code="ar" data-name="العربية arabic (hq master)" data-sr-lang="ar">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sa.png" alt="AR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">العربية</span>
                            <span class="apple-launchpad-sub">Arabic (HQ Master)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 15%</span>
                </a>
                <a href="./tr/demo.html" class="apple-launchpad-card" data-code="tr" data-name="türkçe turkish" data-sr-lang="tr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/tr.png" alt="TR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Türkçe</span>
                            <span class="apple-launchpad-sub">Turkish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KDV 20%</span>
                </a>
                <a href="./ku/demo.html" class="apple-launchpad-card" data-code="ku" data-name="kurdî (kurmancî) kurdish (kurmanji)" data-sr-lang="ku">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="KU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Kurdî (Kurmancî)</span>
                            <span class="apple-launchpad-sub">Kurdish (Kurmanji)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
                <a href="./ckb/demo.html" class="apple-launchpad-card" data-code="ckb" data-name="کوردی (سۆرانی) kurdish (sorani)" data-sr-lang="ckb">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="CKB" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">کوردی (سۆرانی)</span>
                            <span class="apple-launchpad-sub">Kurdish (Sorani)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">باج ٥٪</span>
                </a>
            </div>
        </div>
    </div>
</div>











<script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body></html>`;
    const blob = new Blob(['\\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SR-CoreSync-Contract-OF-2026-1021-Mudar.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showPortalToast('✓ تم تصدير مستند Word (.doc) بنجاح!');
}

function exportTechnicalContractExcel() {
    const rows = `
    <tr><th colspan="3" style="background:#0a2540;color:#fbf5b7;font-size:13pt;padding:10px;">S&R CoreSync — جدول التكاليف البرمجية (OF-2026-1021)</th></tr>
    <tr><th colspan="3" style="background:#f1f5f9;">العميل: السيد مضر أبو فاشة (NL بالعربي) — التاريخ: 2026-10-20</th></tr>
    <tr><th style="background:#1e293b;color:#fff;">المرحلة البرمجية</th><th style="background:#1e293b;color:#fff;">التسليمات الفنية</th><th style="background:#1e293b;color:#fff;">القيمة باليورو (EUR)</th></tr>
    <tr><td>المرحلة 1: المنصة والاشتراكات</td><td>بنية سحابية، باقات 2€ و 5€، دفع iDEAL</td><td style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">4800.00</td></tr>
    <tr><td>المرحلة 2: محرك القسائم والمتاجر</td><td>قسائم QR، ربط WhatsApp، بوابة مسح للمتاجر</td><td style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">4200.00</td></tr>
    <tr><td>المرحلة 3: البث الحي والترجمة AI</td><td>استوديو سحابي، ترجمة AI فورية 3 لغات</td><td style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">5200.00</td></tr>
    <tr><td>المرحلة 4: لوحة الإدارة والإعلانات</td><td>Super-Admin كامل، محرك رعايات، GDPR</td><td style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">3300.00</td></tr>
    <tr><td>المرحلة 5: تطبيقات الهواتف</td><td>iOS و Android بدون عمولة 30% للمتاجر</td><td style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">3500.00</td></tr>
    <tr><th colspan="2" style="text-align:right;">صافي أعمال التأسيس البرمجي:</th><th style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">21000.00</th></tr>
    <tr><th colspan="2" style="text-align:right;">ضريبة القيمة المضافة بهولندا (BTW 21%):</th><th style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">4410.00</th></tr>
    <tr><th colspan="2" style="text-align:right;background:#059669;color:#fff;">الإجمالي الشامل للضريبة (Incl. BTW):</th><th style="text-align:left;background:#059669;color:#fff;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">25410.00</th></tr>
    `;
    const excel = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8">
    <style>body{font-family:Segoe UI,Arial;direction:rtl;}table{border-collapse:collapse;}th,td{border:1px solid #cbd5e1;padding:6px 10px;font-size:10pt;}</style></head><body><table>${rows}</table><!-- Apple macOS Sovereign Language & Flags Dock -->
<aside class="apple-macos-dock-wrapper" id="appleMacosDockWrapper" aria-label="Sovereign Language Quick Dock">
    <div class="apple-macos-dock" id="appleMacosDock">
        <a href="./de/demo.html" class="apple-dock-item" data-sr-lang="de" data-tooltip="Deutsch (German)" aria-label="Deutsch (German)">
            <img src="./assets/flags/de.png" alt="DE" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./fr/demo.html" class="apple-dock-item" data-sr-lang="fr" data-tooltip="Français (French)" aria-label="Français (French)">
            <img src="./assets/flags/fr.png" alt="FR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./nl/demo.html" class="apple-dock-item" data-sr-lang="nl" data-tooltip="Nederlands (Dutch)" aria-label="Nederlands (Dutch)">
            <img src="./assets/flags/nl.png" alt="NL" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./en/demo.html" class="apple-dock-item" data-sr-lang="en" data-tooltip="English (English)" aria-label="English (English)">
            <img src="./assets/flags/gb.png" alt="EN" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./es/demo.html" class="apple-dock-item" data-sr-lang="es" data-tooltip="Español (Spanish)" aria-label="Español (Spanish)">
            <img src="./assets/flags/es.png" alt="ES" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./demo.html" class="apple-dock-item active" data-sr-lang="ar" data-tooltip="العربية (Arabic (HQ Master))" aria-label="العربية (Arabic (HQ Master))">
            <img src="./assets/flags/sa.png" alt="AR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./tr/demo.html" class="apple-dock-item" data-sr-lang="tr" data-tooltip="Türkçe (Turkish)" aria-label="Türkçe (Turkish)">
            <img src="./assets/flags/tr.png" alt="TR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <div class="apple-dock-separator"></div>
        <button type="button" class="apple-dock-item apple-dock-launchpad-btn" id="appleDockLaunchpadBtn" data-tooltip="جميع اللغات الـ 29 (Launchpad)" aria-label="Open Full 29 Languages Menu" data-sr-call="toggleAppleDockLaunchpad" data-sr-event>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span class="apple-dock-badge">29</span>
        </button>
    </div>
</aside>
<!-- Apple macOS Launchpad Modal (29 Sovereign Languages Grid) -->
<div class="apple-launchpad-overlay" id="appleMacosLaunchpadOverlay" aria-modal="true" role="dialog" aria-label="Apple Launchpad - All 29 Languages">
    <div class="apple-launchpad-backdrop" data-sr-call="toggleAppleDockLaunchpad" data-sr-event></div>
    <div class="apple-launchpad-window">
        <div class="apple-launchpad-header">
            <div class="apple-launchpad-title-wrap">
                <div class="apple-launchpad-dots">
                    <span class="apple-dot apple-dot-red" data-sr-call="toggleAppleDockLaunchpad" data-sr-event title="Close"></span>
                    <span class="apple-dot apple-dot-yellow"></span>
                    <span class="apple-dot apple-dot-green"></span>
                </div>
                <h3 class="apple-launchpad-title">🌐 اللغات السيادية المعتمدة (29 لغة ونظاماً ضريبياً)</h3>
            </div>
            <button type="button" class="apple-launchpad-close-btn" data-sr-call="toggleAppleDockLaunchpad" data-sr-event aria-label="Close">✕</button>
        </div>
        <div class="apple-launchpad-search-wrap">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input type="text" id="appleLaunchpadSearchInput" class="apple-launchpad-search-input" placeholder="ابحث عن دولة، لغة، أو نسبة الضريبة... / Search language, country, VAT..." autocomplete="off">
        </div>
        <div class="apple-launchpad-body">
            <div class="apple-launchpad-grid" id="appleLaunchpadGrid">
                <a href="./de/demo.html" class="apple-launchpad-card" data-code="de" data-name="deutsch german" data-sr-lang="de">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/de.png" alt="DE" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Deutsch</span>
                            <span class="apple-launchpad-sub">German</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MwSt 19%</span>
                </a>
                <a href="./fr/demo.html" class="apple-launchpad-card" data-code="fr" data-name="français french" data-sr-lang="fr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fr.png" alt="FR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Français</span>
                            <span class="apple-launchpad-sub">French</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 20%</span>
                </a>
                <a href="./nl/demo.html" class="apple-launchpad-card" data-code="nl" data-name="nederlands dutch" data-sr-lang="nl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/nl.png" alt="NL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Nederlands</span>
                            <span class="apple-launchpad-sub">Dutch</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">BTW 21%</span>
                </a>
                <a href="./en/demo.html" class="apple-launchpad-card" data-code="en" data-name="english english" data-sr-lang="en">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gb.png" alt="EN" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">English</span>
                            <span class="apple-launchpad-sub">English</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 20%</span>
                </a>
                <a href="./es/demo.html" class="apple-launchpad-card" data-code="es" data-name="español spanish" data-sr-lang="es">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/es.png" alt="ES" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Español</span>
                            <span class="apple-launchpad-sub">Spanish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 21%</span>
                </a>
                <a href="./it/demo.html" class="apple-launchpad-card" data-code="it" data-name="italiano italian" data-sr-lang="it">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/it.png" alt="IT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Italiano</span>
                            <span class="apple-launchpad-sub">Italian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 22%</span>
                </a>
                <a href="./sv/demo.html" class="apple-launchpad-card" data-code="sv" data-name="svenska swedish" data-sr-lang="sv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/se.png" alt="SV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Svenska</span>
                            <span class="apple-launchpad-sub">Swedish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./no/demo.html" class="apple-launchpad-card" data-code="no" data-name="norsk norwegian" data-sr-lang="no">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/no.png" alt="NO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Norsk</span>
                            <span class="apple-launchpad-sub">Norwegian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MVA 25%</span>
                </a>
                <a href="./da/demo.html" class="apple-launchpad-card" data-code="da" data-name="dansk danish" data-sr-lang="da">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/dk.png" alt="DA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Dansk</span>
                            <span class="apple-launchpad-sub">Danish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./fi/demo.html" class="apple-launchpad-card" data-code="fi" data-name="suomi finnish" data-sr-lang="fi">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fi.png" alt="FI" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Suomi</span>
                            <span class="apple-launchpad-sub">Finnish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ALV 25.5%</span>
                </a>
                <a href="./pl/demo.html" class="apple-launchpad-card" data-code="pl" data-name="polski polish" data-sr-lang="pl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pl.png" alt="PL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Polski</span>
                            <span class="apple-launchpad-sub">Polish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 23%</span>
                </a>
                <a href="./pt/demo.html" class="apple-launchpad-card" data-code="pt" data-name="português portuguese" data-sr-lang="pt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pt.png" alt="PT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Português</span>
                            <span class="apple-launchpad-sub">Portuguese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 23%</span>
                </a>
                <a href="./el/demo.html" class="apple-launchpad-card" data-code="el" data-name="ελληνικά greek" data-sr-lang="el">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gr.png" alt="EL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Ελληνικά</span>
                            <span class="apple-launchpad-sub">Greek</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ΦΠΑ 24%</span>
                </a>
                <a href="./cs/demo.html" class="apple-launchpad-card" data-code="cs" data-name="čeština czech" data-sr-lang="cs">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/cz.png" alt="CS" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Čeština</span>
                            <span class="apple-launchpad-sub">Czech</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 21%</span>
                </a>
                <a href="./ro/demo.html" class="apple-launchpad-card" data-code="ro" data-name="română romanian" data-sr-lang="ro">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ro.png" alt="RO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Română</span>
                            <span class="apple-launchpad-sub">Romanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 19%</span>
                </a>
                <a href="./hu/demo.html" class="apple-launchpad-card" data-code="hu" data-name="magyar hungarian" data-sr-lang="hu">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hu.png" alt="HU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Magyar</span>
                            <span class="apple-launchpad-sub">Hungarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ÁFA 27%</span>
                </a>
                <a href="./bg/demo.html" class="apple-launchpad-card" data-code="bg" data-name="български bulgarian" data-sr-lang="bg">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/bg.png" alt="BG" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Български</span>
                            <span class="apple-launchpad-sub">Bulgarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ДДС 20%</span>
                </a>
                <a href="./sk/demo.html" class="apple-launchpad-card" data-code="sk" data-name="slovenčina slovak" data-sr-lang="sk">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sk.png" alt="SK" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenčina</span>
                            <span class="apple-launchpad-sub">Slovak</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 20%</span>
                </a>
                <a href="./hr/demo.html" class="apple-launchpad-card" data-code="hr" data-name="hrvatski croatian" data-sr-lang="hr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hr.png" alt="HR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Hrvatski</span>
                            <span class="apple-launchpad-sub">Croatian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PDV 25%</span>
                </a>
                <a href="./lt/demo.html" class="apple-launchpad-card" data-code="lt" data-name="lietuvių lithuanian" data-sr-lang="lt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lt.png" alt="LT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Lietuvių</span>
                            <span class="apple-launchpad-sub">Lithuanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVM 21%</span>
                </a>
                <a href="./sl/demo.html" class="apple-launchpad-card" data-code="sl" data-name="slovenščina slovenian" data-sr-lang="sl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/si.png" alt="SL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenščina</span>
                            <span class="apple-launchpad-sub">Slovenian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DDV 22%</span>
                </a>
                <a href="./lv/demo.html" class="apple-launchpad-card" data-code="lv" data-name="latviešu latvian" data-sr-lang="lv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lv.png" alt="LV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Latviešu</span>
                            <span class="apple-launchpad-sub">Latvian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVN 21%</span>
                </a>
                <a href="./et/demo.html" class="apple-launchpad-card" data-code="et" data-name="eesti estonian" data-sr-lang="et">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ee.png" alt="ET" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Eesti</span>
                            <span class="apple-launchpad-sub">Estonian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KM 22%</span>
                </a>
                <a href="./ga/demo.html" class="apple-launchpad-card" data-code="ga" data-name="gaeilge irish" data-sr-lang="ga">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ie.png" alt="GA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Gaeilge</span>
                            <span class="apple-launchpad-sub">Irish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">CBL 23%</span>
                </a>
                <a href="./mt/demo.html" class="apple-launchpad-card" data-code="mt" data-name="malti maltese" data-sr-lang="mt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/mt.png" alt="MT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Malti</span>
                            <span class="apple-launchpad-sub">Maltese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 18%</span>
                </a>
                <a href="./demo.html" class="apple-launchpad-card active" data-code="ar" data-name="العربية arabic (hq master)" data-sr-lang="ar">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sa.png" alt="AR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">العربية</span>
                            <span class="apple-launchpad-sub">Arabic (HQ Master)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 15%</span>
                </a>
                <a href="./tr/demo.html" class="apple-launchpad-card" data-code="tr" data-name="türkçe turkish" data-sr-lang="tr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/tr.png" alt="TR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Türkçe</span>
                            <span class="apple-launchpad-sub">Turkish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KDV 20%</span>
                </a>
                <a href="./ku/demo.html" class="apple-launchpad-card" data-code="ku" data-name="kurdî (kurmancî) kurdish (kurmanji)" data-sr-lang="ku">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="KU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Kurdî (Kurmancî)</span>
                            <span class="apple-launchpad-sub">Kurdish (Kurmanji)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
                <a href="./ckb/demo.html" class="apple-launchpad-card" data-code="ckb" data-name="کوردی (سۆرانی) kurdish (sorani)" data-sr-lang="ckb">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="CKB" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">کوردی (سۆرانی)</span>
                            <span class="apple-launchpad-sub">Kurdish (Sorani)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
            </div>
        </div>
    </div>
</div>
<script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body></html>`;
    const blob = new Blob(['\\ufeff', excel], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SR-CoreSync-FinancialSchedule-OF-2026-1021.xls';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showPortalToast('✓ تم تصدير جدول Excel (.xls) بنجاح!');
}

function exportFinancialContractWord() {
    const html = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>العقد المالي والضريبي الرسمي OF-2026-1022-FIN</title>
    <style>body{font-family:'Segoe UI',Arial,sans-serif;direction:rtl;font-size:11pt;line-height:1.5;color:#1e293b;}table{border-collapse:collapse;width:100%;margin:15px 0;}th,td{border:1px solid #cbd5e1;padding:8px 10px;font-size:10pt;}th{background:#f1f5f9;font-weight:bold;text-align:right;}.price{direction:ltr;text-align:left;font-weight:bold;color:#059669;}.tax{background:#fffbeb;border:2px solid #f59e0b;padding:12px;margin:15px 0;}.total{background:#f8fafc;border:2px solid #059669;padding:12px;margin:15px 0;}</style>
    </head><body>
    <h2>S&R CoreSync (The Netherlands)</h2>
    <div style='background:#0f172a;color:#fbf5b7;padding:10px;font-weight:bold;font-size:13pt;'>OFFICIËLE OFFERTE · عقد الإدارة المحاسبية والضريبية الرسمي (OF-2026-1022-FIN)</div>
    <div class='tax'>
    <h3 style='color:#b45309;margin-top:0;'>💎 استرداد كامل ضريبة العقد البرمجي: 4,410.00 € كاش في حسابكم</h3>
    <p>ملف الاسترداد الضريبي لدى مصلحة الضرائب الهولندية Belastingdienst يغطي كامل تكلفة المحاسبة السنوية ويوفر فائضاً نقدياً مباشراً!</p>
    </div>
    <p><strong>الجهة الاستشارية:</strong> S&R CoreSync — المفوض المالي: أ. محمد رائد كعكة</p>
    <p><strong>الجهة المالكة والعميل:</strong> السيد مضر أبو فاشة — مشروع: منصة NL بالعربي في هولندا</p>
    <h3>الخدمات المالية والمحاسبية المعتمدة:</h3>
    <table>
    <tr><th>محور الخدمة</th><th>التفاصيل الفنية بهولندا</th><th>القيمة المستردة</th></tr>
    <tr><td>1. استرداد ضريبة BTW</td><td>تقديم ملف الإقرار لدى Belastingdienst لاسترداد 4,410 € كاش</td><td class='price'>€ 4,410.00 مسترد</td></tr>
    <tr><td>2. أتمتة حسابات الاشتراكات</td><td>ربط سحابي عبر CoreSync ERP لدفعات iDEAL لباقات 2€ و 5€</td><td class='price'>مشمول بالكامل</td></tr>
    <tr><td>3. تسويات فواتير المتاجر</td><td>تقارير تسوية شهرية PDF لتمكين المتاجر من خصم القسائم ضريبياً</td><td class='price'>مشمول بالكامل</td></tr>
    <tr><td>4. الإقرارات والميزانية السنوية</td><td>تقديم الإقرارات الـ 4 والميزانية الختامية لدى KvK والضرائب</td><td class='price'>مشمول بالكامل</td></tr>
    </table>
    <div class='total'>
    <p>تكلفة الحزمة السنوية (بعد خصم 50% شريك استراتيجي): <strong>€ 3,900.00 / سنة</strong> (325 € شهرياً)</p>
    <p>ضريبة BTW 21%: <strong>€ 819.00</strong> | الإجمالي الشامل: <strong>€ 4,719.00</strong></p>
    <p><strong style='color:#b45309;'>* التكلفة الفعلية الصافية: بعد خصم استرداد الضريبة (4,410 €)، لا يدفع مشروعكم سوى 309 € فقط للسنة بأكملها!</strong></p>
    </div>
    <p><strong>الاعتماد والتوقيع:</strong> معتمد وموقع رسمياً من أ. محمد رائد كعكة والسيد مضر أبو فاشة.</p>
    <!-- Apple macOS Sovereign Language & Flags Dock -->
<aside class="apple-macos-dock-wrapper" id="appleMacosDockWrapper" aria-label="Sovereign Language Quick Dock">
    <div class="apple-macos-dock" id="appleMacosDock">
        <a href="./de/demo.html" class="apple-dock-item" data-sr-lang="de" data-tooltip="Deutsch (German)" aria-label="Deutsch (German)">
            <img src="./assets/flags/de.png" alt="DE" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./fr/demo.html" class="apple-dock-item" data-sr-lang="fr" data-tooltip="Français (French)" aria-label="Français (French)">
            <img src="./assets/flags/fr.png" alt="FR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./nl/demo.html" class="apple-dock-item" data-sr-lang="nl" data-tooltip="Nederlands (Dutch)" aria-label="Nederlands (Dutch)">
            <img src="./assets/flags/nl.png" alt="NL" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./en/demo.html" class="apple-dock-item" data-sr-lang="en" data-tooltip="English (English)" aria-label="English (English)">
            <img src="./assets/flags/gb.png" alt="EN" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./es/demo.html" class="apple-dock-item" data-sr-lang="es" data-tooltip="Español (Spanish)" aria-label="Español (Spanish)">
            <img src="./assets/flags/es.png" alt="ES" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./demo.html" class="apple-dock-item active" data-sr-lang="ar" data-tooltip="العربية (Arabic (HQ Master))" aria-label="العربية (Arabic (HQ Master))">
            <img src="./assets/flags/sa.png" alt="AR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./tr/demo.html" class="apple-dock-item" data-sr-lang="tr" data-tooltip="Türkçe (Turkish)" aria-label="Türkçe (Turkish)">
            <img src="./assets/flags/tr.png" alt="TR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <div class="apple-dock-separator"></div>
        <button type="button" class="apple-dock-item apple-dock-launchpad-btn" id="appleDockLaunchpadBtn" data-tooltip="جميع اللغات الـ 29 (Launchpad)" aria-label="Open Full 29 Languages Menu" data-sr-call="toggleAppleDockLaunchpad" data-sr-event>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span class="apple-dock-badge">29</span>
        </button>
    </div>
</aside>
<!-- Apple macOS Launchpad Modal (29 Sovereign Languages Grid) -->
<div class="apple-launchpad-overlay" id="appleMacosLaunchpadOverlay" aria-modal="true" role="dialog" aria-label="Apple Launchpad - All 29 Languages">
    <div class="apple-launchpad-backdrop" data-sr-call="toggleAppleDockLaunchpad" data-sr-event></div>
    <div class="apple-launchpad-window">
        <div class="apple-launchpad-header">
            <div class="apple-launchpad-title-wrap">
                <div class="apple-launchpad-dots">
                    <span class="apple-dot apple-dot-red" data-sr-call="toggleAppleDockLaunchpad" data-sr-event title="Close"></span>
                    <span class="apple-dot apple-dot-yellow"></span>
                    <span class="apple-dot apple-dot-green"></span>
                </div>
                <h3 class="apple-launchpad-title">🌐 اللغات السيادية المعتمدة (29 لغة ونظاماً ضريبياً)</h3>
            </div>
            <button type="button" class="apple-launchpad-close-btn" data-sr-call="toggleAppleDockLaunchpad" data-sr-event aria-label="Close">✕</button>
        </div>
        <div class="apple-launchpad-search-wrap">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input type="text" id="appleLaunchpadSearchInput" class="apple-launchpad-search-input" placeholder="ابحث عن دولة، لغة، أو نسبة الضريبة... / Search language, country, VAT..." autocomplete="off">
        </div>
        <div class="apple-launchpad-body">
            <div class="apple-launchpad-grid" id="appleLaunchpadGrid">
                <a href="./de/demo.html" class="apple-launchpad-card" data-code="de" data-name="deutsch german" data-sr-lang="de">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/de.png" alt="DE" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Deutsch</span>
                            <span class="apple-launchpad-sub">German</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MwSt 19%</span>
                </a>
                <a href="./fr/demo.html" class="apple-launchpad-card" data-code="fr" data-name="français french" data-sr-lang="fr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fr.png" alt="FR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Français</span>
                            <span class="apple-launchpad-sub">French</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 20%</span>
                </a>
                <a href="./nl/demo.html" class="apple-launchpad-card" data-code="nl" data-name="nederlands dutch" data-sr-lang="nl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/nl.png" alt="NL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Nederlands</span>
                            <span class="apple-launchpad-sub">Dutch</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">BTW 21%</span>
                </a>
                <a href="./en/demo.html" class="apple-launchpad-card" data-code="en" data-name="english english" data-sr-lang="en">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gb.png" alt="EN" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">English</span>
                            <span class="apple-launchpad-sub">English</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 20%</span>
                </a>
                <a href="./es/demo.html" class="apple-launchpad-card" data-code="es" data-name="español spanish" data-sr-lang="es">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/es.png" alt="ES" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Español</span>
                            <span class="apple-launchpad-sub">Spanish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 21%</span>
                </a>
                <a href="./it/demo.html" class="apple-launchpad-card" data-code="it" data-name="italiano italian" data-sr-lang="it">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/it.png" alt="IT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Italiano</span>
                            <span class="apple-launchpad-sub">Italian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 22%</span>
                </a>
                <a href="./sv/demo.html" class="apple-launchpad-card" data-code="sv" data-name="svenska swedish" data-sr-lang="sv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/se.png" alt="SV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Svenska</span>
                            <span class="apple-launchpad-sub">Swedish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./no/demo.html" class="apple-launchpad-card" data-code="no" data-name="norsk norwegian" data-sr-lang="no">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/no.png" alt="NO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Norsk</span>
                            <span class="apple-launchpad-sub">Norwegian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MVA 25%</span>
                </a>
                <a href="./da/demo.html" class="apple-launchpad-card" data-code="da" data-name="dansk danish" data-sr-lang="da">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/dk.png" alt="DA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Dansk</span>
                            <span class="apple-launchpad-sub">Danish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./fi/demo.html" class="apple-launchpad-card" data-code="fi" data-name="suomi finnish" data-sr-lang="fi">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fi.png" alt="FI" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Suomi</span>
                            <span class="apple-launchpad-sub">Finnish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ALV 25.5%</span>
                </a>
                <a href="./pl/demo.html" class="apple-launchpad-card" data-code="pl" data-name="polski polish" data-sr-lang="pl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pl.png" alt="PL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Polski</span>
                            <span class="apple-launchpad-sub">Polish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 23%</span>
                </a>
                <a href="./pt/demo.html" class="apple-launchpad-card" data-code="pt" data-name="português portuguese" data-sr-lang="pt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pt.png" alt="PT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Português</span>
                            <span class="apple-launchpad-sub">Portuguese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 23%</span>
                </a>
                <a href="./el/demo.html" class="apple-launchpad-card" data-code="el" data-name="ελληνικά greek" data-sr-lang="el">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gr.png" alt="EL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Ελληνικά</span>
                            <span class="apple-launchpad-sub">Greek</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ΦΠΑ 24%</span>
                </a>
                <a href="./cs/demo.html" class="apple-launchpad-card" data-code="cs" data-name="čeština czech" data-sr-lang="cs">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/cz.png" alt="CS" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Čeština</span>
                            <span class="apple-launchpad-sub">Czech</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 21%</span>
                </a>
                <a href="./ro/demo.html" class="apple-launchpad-card" data-code="ro" data-name="română romanian" data-sr-lang="ro">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ro.png" alt="RO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Română</span>
                            <span class="apple-launchpad-sub">Romanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 19%</span>
                </a>
                <a href="./hu/demo.html" class="apple-launchpad-card" data-code="hu" data-name="magyar hungarian" data-sr-lang="hu">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hu.png" alt="HU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Magyar</span>
                            <span class="apple-launchpad-sub">Hungarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ÁFA 27%</span>
                </a>
                <a href="./bg/demo.html" class="apple-launchpad-card" data-code="bg" data-name="български bulgarian" data-sr-lang="bg">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/bg.png" alt="BG" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Български</span>
                            <span class="apple-launchpad-sub">Bulgarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ДДС 20%</span>
                </a>
                <a href="./sk/demo.html" class="apple-launchpad-card" data-code="sk" data-name="slovenčina slovak" data-sr-lang="sk">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sk.png" alt="SK" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenčina</span>
                            <span class="apple-launchpad-sub">Slovak</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 20%</span>
                </a>
                <a href="./hr/demo.html" class="apple-launchpad-card" data-code="hr" data-name="hrvatski croatian" data-sr-lang="hr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hr.png" alt="HR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Hrvatski</span>
                            <span class="apple-launchpad-sub">Croatian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PDV 25%</span>
                </a>
                <a href="./lt/demo.html" class="apple-launchpad-card" data-code="lt" data-name="lietuvių lithuanian" data-sr-lang="lt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lt.png" alt="LT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Lietuvių</span>
                            <span class="apple-launchpad-sub">Lithuanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVM 21%</span>
                </a>
                <a href="./sl/demo.html" class="apple-launchpad-card" data-code="sl" data-name="slovenščina slovenian" data-sr-lang="sl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/si.png" alt="SL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenščina</span>
                            <span class="apple-launchpad-sub">Slovenian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DDV 22%</span>
                </a>
                <a href="./lv/demo.html" class="apple-launchpad-card" data-code="lv" data-name="latviešu latvian" data-sr-lang="lv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lv.png" alt="LV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Latviešu</span>
                            <span class="apple-launchpad-sub">Latvian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVN 21%</span>
                </a>
                <a href="./et/demo.html" class="apple-launchpad-card" data-code="et" data-name="eesti estonian" data-sr-lang="et">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ee.png" alt="ET" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Eesti</span>
                            <span class="apple-launchpad-sub">Estonian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KM 22%</span>
                </a>
                <a href="./ga/demo.html" class="apple-launchpad-card" data-code="ga" data-name="gaeilge irish" data-sr-lang="ga">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ie.png" alt="GA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Gaeilge</span>
                            <span class="apple-launchpad-sub">Irish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">CBL 23%</span>
                </a>
                <a href="./mt/demo.html" class="apple-launchpad-card" data-code="mt" data-name="malti maltese" data-sr-lang="mt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/mt.png" alt="MT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Malti</span>
                            <span class="apple-launchpad-sub">Maltese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 18%</span>
                </a>
                <a href="./demo.html" class="apple-launchpad-card active" data-code="ar" data-name="العربية arabic (hq master)" data-sr-lang="ar">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sa.png" alt="AR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">العربية</span>
                            <span class="apple-launchpad-sub">Arabic (HQ Master)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 15%</span>
                </a>
                <a href="./tr/demo.html" class="apple-launchpad-card" data-code="tr" data-name="türkçe turkish" data-sr-lang="tr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/tr.png" alt="TR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Türkçe</span>
                            <span class="apple-launchpad-sub">Turkish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KDV 20%</span>
                </a>
                <a href="./ku/demo.html" class="apple-launchpad-card" data-code="ku" data-name="kurdî (kurmancî) kurdish (kurmanji)" data-sr-lang="ku">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="KU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Kurdî (Kurmancî)</span>
                            <span class="apple-launchpad-sub">Kurdish (Kurmanji)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
                <a href="./ckb/demo.html" class="apple-launchpad-card" data-code="ckb" data-name="کوردی (سۆرانی) kurdish (sorani)" data-sr-lang="ckb">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="CKB" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">کوردی (سۆرانی)</span>
                            <span class="apple-launchpad-sub">Kurdish (Sorani)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
            </div>
        </div>
    </div>
</div>
<script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body></html>`;
    const blob = new Blob(['\\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SR-CoreSync-FinancialContract-OF-2026-1022-FIN.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showPortalToast('✓ تم تصدير عقد Word (.doc) المالي بنجاح!');
}

function exportFinancialContractExcel() {
    const rows = `
    <tr><th colspan="3" style="background:#0a2540;color:#fbf5b7;font-size:13pt;padding:10px;">S&R CoreSync — العرض المالي والضريبي الرسمي (OF-2026-1022-FIN)</th></tr>
    <tr><th colspan="3" style="background:#f1f5f9;">العميل: السيد مضر أبو فاشة (NL بالعربي) — التاريخ: 2026-10-20</th></tr>
    <tr><th style="background:#1e293b;color:#fff;">محور الخدمة المالية والمحاسبية</th><th style="background:#1e293b;color:#fff;">المعايير المعتمدة بهولندا</th><th style="background:#1e293b;color:#fff;">القيمة باليورو (EUR)</th></tr>
    <tr><td>1. استرداد ضريبة القيمة المضافة (BTW Teruggave)</td><td>استرداد فوري كاش من Belastingdienst لضريبة العقد التقني</td><td style="text-align:left;color:#059669;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">4410.00</td></tr>
    <tr><td>2. أتمتة حسابات الاشتراكات الرقمية</td><td>معالجة سحابية لآلاف عمليات iDEAL شهرياً</td><td style="text-align:left;">مشمول بالكامل</td></tr>
    <tr><td>3. تسويات فواتير المتاجر والقسائم QR</td><td>تقارير تسوية شهرية PDF لخصمها ضريبياً للمتاجر</td><td style="text-align:left;">مشمول بالكامل</td></tr>
    <tr><td>4. إقرارات BTW الـ 4 والميزانية السنوية</td><td>تقديم رسمي لغرفة التجارة KvK ومصلحة الضرائب</td><td style="text-align:left;">مشمول بالكامل</td></tr>
    <tr><th colspan="2" style="text-align:right;">تكلفة الحزمة السنوية المخفضة (خصم 50%):</th><th style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">3900.00</th></tr>
    <tr><th colspan="2" style="text-align:right;">ضريبة القيمة المضافة بهولندا (BTW 21%):</th><th style="text-align:left;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">819.00</th></tr>
    <tr><th colspan="2" style="text-align:right;background:#059669;color:#fff;">الإجمالي السنوي النهائي الشامل للضريبة:</th><th style="text-align:left;background:#059669;color:#fff;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">4719.00</th></tr>
    <tr><th colspan="2" style="text-align:right;background:#fef3c7;color:#92400e;">استرداد ضريبة العقد التقني الكاش المودع بحسابكم:</th><th style="text-align:left;background:#fef3c7;color:#047857;font-weight:bold;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">-4410.00</th></tr>
    <tr><th colspan="2" style="text-align:right;background:#ecfdf5;color:#065f46;font-size:11pt;">التكلفة الفعلية الصافية السنوية على المشروع:</th><th style="text-align:left;background:#ecfdf5;color:#065f46;font-size:11pt;font-weight:bold;mso-number-format:'\\\\€\\\\#,##0\\\\.00'">309.00</th></tr>
    `;
    const excel = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><style>body{font-family:Segoe UI,Arial;direction:rtl;}table{border-collapse:collapse;}th,td{border:1px solid #cbd5e1;padding:6px 10px;font-size:10pt;}</style></head><body><table>${rows}</table><!-- Apple macOS Sovereign Language & Flags Dock -->
<aside class="apple-macos-dock-wrapper" id="appleMacosDockWrapper" aria-label="Sovereign Language Quick Dock">
    <div class="apple-macos-dock" id="appleMacosDock">
        <a href="./de/demo.html" class="apple-dock-item" data-sr-lang="de" data-tooltip="Deutsch (German)" aria-label="Deutsch (German)">
            <img src="./assets/flags/de.png" alt="DE" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./fr/demo.html" class="apple-dock-item" data-sr-lang="fr" data-tooltip="Français (French)" aria-label="Français (French)">
            <img src="./assets/flags/fr.png" alt="FR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./nl/demo.html" class="apple-dock-item" data-sr-lang="nl" data-tooltip="Nederlands (Dutch)" aria-label="Nederlands (Dutch)">
            <img src="./assets/flags/nl.png" alt="NL" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./en/demo.html" class="apple-dock-item" data-sr-lang="en" data-tooltip="English (English)" aria-label="English (English)">
            <img src="./assets/flags/gb.png" alt="EN" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./es/demo.html" class="apple-dock-item" data-sr-lang="es" data-tooltip="Español (Spanish)" aria-label="Español (Spanish)">
            <img src="./assets/flags/es.png" alt="ES" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./demo.html" class="apple-dock-item active" data-sr-lang="ar" data-tooltip="العربية (Arabic (HQ Master))" aria-label="العربية (Arabic (HQ Master))">
            <img src="./assets/flags/sa.png" alt="AR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <a href="./tr/demo.html" class="apple-dock-item" data-sr-lang="tr" data-tooltip="Türkçe (Turkish)" aria-label="Türkçe (Turkish)">
            <img src="./assets/flags/tr.png" alt="TR" class="apple-dock-flag" width="28" height="19">
            <span class="apple-dock-dot"></span>
        </a>
        <div class="apple-dock-separator"></div>
        <button type="button" class="apple-dock-item apple-dock-launchpad-btn" id="appleDockLaunchpadBtn" data-tooltip="جميع اللغات الـ 29 (Launchpad)" aria-label="Open Full 29 Languages Menu" data-sr-call="toggleAppleDockLaunchpad" data-sr-event>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="2" y1="12" x2="22" y2="12"></line>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            <span class="apple-dock-badge">29</span>
        </button>
    </div>
</aside>
<!-- Apple macOS Launchpad Modal (29 Sovereign Languages Grid) -->
<div class="apple-launchpad-overlay" id="appleMacosLaunchpadOverlay" aria-modal="true" role="dialog" aria-label="Apple Launchpad - All 29 Languages">
    <div class="apple-launchpad-backdrop" data-sr-call="toggleAppleDockLaunchpad" data-sr-event></div>
    <div class="apple-launchpad-window">
        <div class="apple-launchpad-header">
            <div class="apple-launchpad-title-wrap">
                <div class="apple-launchpad-dots">
                    <span class="apple-dot apple-dot-red" data-sr-call="toggleAppleDockLaunchpad" data-sr-event title="Close"></span>
                    <span class="apple-dot apple-dot-yellow"></span>
                    <span class="apple-dot apple-dot-green"></span>
                </div>
                <h3 class="apple-launchpad-title">🌐 اللغات السيادية المعتمدة (29 لغة ونظاماً ضريبياً)</h3>
            </div>
            <button type="button" class="apple-launchpad-close-btn" data-sr-call="toggleAppleDockLaunchpad" data-sr-event aria-label="Close">✕</button>
        </div>
        <div class="apple-launchpad-search-wrap">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input type="text" id="appleLaunchpadSearchInput" class="apple-launchpad-search-input" placeholder="ابحث عن دولة، لغة، أو نسبة الضريبة... / Search language, country, VAT..." autocomplete="off">
        </div>
        <div class="apple-launchpad-body">
            <div class="apple-launchpad-grid" id="appleLaunchpadGrid">
                <a href="./de/demo.html" class="apple-launchpad-card" data-code="de" data-name="deutsch german" data-sr-lang="de">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/de.png" alt="DE" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Deutsch</span>
                            <span class="apple-launchpad-sub">German</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MwSt 19%</span>
                </a>
                <a href="./fr/demo.html" class="apple-launchpad-card" data-code="fr" data-name="français french" data-sr-lang="fr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fr.png" alt="FR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Français</span>
                            <span class="apple-launchpad-sub">French</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 20%</span>
                </a>
                <a href="./nl/demo.html" class="apple-launchpad-card" data-code="nl" data-name="nederlands dutch" data-sr-lang="nl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/nl.png" alt="NL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Nederlands</span>
                            <span class="apple-launchpad-sub">Dutch</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">BTW 21%</span>
                </a>
                <a href="./en/demo.html" class="apple-launchpad-card" data-code="en" data-name="english english" data-sr-lang="en">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gb.png" alt="EN" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">English</span>
                            <span class="apple-launchpad-sub">English</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 20%</span>
                </a>
                <a href="./es/demo.html" class="apple-launchpad-card" data-code="es" data-name="español spanish" data-sr-lang="es">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/es.png" alt="ES" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Español</span>
                            <span class="apple-launchpad-sub">Spanish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 21%</span>
                </a>
                <a href="./it/demo.html" class="apple-launchpad-card" data-code="it" data-name="italiano italian" data-sr-lang="it">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/it.png" alt="IT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Italiano</span>
                            <span class="apple-launchpad-sub">Italian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 22%</span>
                </a>
                <a href="./sv/demo.html" class="apple-launchpad-card" data-code="sv" data-name="svenska swedish" data-sr-lang="sv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/se.png" alt="SV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Svenska</span>
                            <span class="apple-launchpad-sub">Swedish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./no/demo.html" class="apple-launchpad-card" data-code="no" data-name="norsk norwegian" data-sr-lang="no">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/no.png" alt="NO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Norsk</span>
                            <span class="apple-launchpad-sub">Norwegian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MVA 25%</span>
                </a>
                <a href="./da/demo.html" class="apple-launchpad-card" data-code="da" data-name="dansk danish" data-sr-lang="da">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/dk.png" alt="DA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Dansk</span>
                            <span class="apple-launchpad-sub">Danish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">MOMS 25%</span>
                </a>
                <a href="./fi/demo.html" class="apple-launchpad-card" data-code="fi" data-name="suomi finnish" data-sr-lang="fi">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/fi.png" alt="FI" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Suomi</span>
                            <span class="apple-launchpad-sub">Finnish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ALV 25.5%</span>
                </a>
                <a href="./pl/demo.html" class="apple-launchpad-card" data-code="pl" data-name="polski polish" data-sr-lang="pl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pl.png" alt="PL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Polski</span>
                            <span class="apple-launchpad-sub">Polish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 23%</span>
                </a>
                <a href="./pt/demo.html" class="apple-launchpad-card" data-code="pt" data-name="português portuguese" data-sr-lang="pt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/pt.png" alt="PT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Português</span>
                            <span class="apple-launchpad-sub">Portuguese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">IVA 23%</span>
                </a>
                <a href="./el/demo.html" class="apple-launchpad-card" data-code="el" data-name="ελληνικά greek" data-sr-lang="el">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/gr.png" alt="EL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Ελληνικά</span>
                            <span class="apple-launchpad-sub">Greek</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ΦΠΑ 24%</span>
                </a>
                <a href="./cs/demo.html" class="apple-launchpad-card" data-code="cs" data-name="čeština czech" data-sr-lang="cs">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/cz.png" alt="CS" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Čeština</span>
                            <span class="apple-launchpad-sub">Czech</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 21%</span>
                </a>
                <a href="./ro/demo.html" class="apple-launchpad-card" data-code="ro" data-name="română romanian" data-sr-lang="ro">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ro.png" alt="RO" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Română</span>
                            <span class="apple-launchpad-sub">Romanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">TVA 19%</span>
                </a>
                <a href="./hu/demo.html" class="apple-launchpad-card" data-code="hu" data-name="magyar hungarian" data-sr-lang="hu">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hu.png" alt="HU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Magyar</span>
                            <span class="apple-launchpad-sub">Hungarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ÁFA 27%</span>
                </a>
                <a href="./bg/demo.html" class="apple-launchpad-card" data-code="bg" data-name="български bulgarian" data-sr-lang="bg">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/bg.png" alt="BG" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Български</span>
                            <span class="apple-launchpad-sub">Bulgarian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">ДДС 20%</span>
                </a>
                <a href="./sk/demo.html" class="apple-launchpad-card" data-code="sk" data-name="slovenčina slovak" data-sr-lang="sk">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sk.png" alt="SK" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenčina</span>
                            <span class="apple-launchpad-sub">Slovak</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DPH 20%</span>
                </a>
                <a href="./hr/demo.html" class="apple-launchpad-card" data-code="hr" data-name="hrvatski croatian" data-sr-lang="hr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/hr.png" alt="HR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Hrvatski</span>
                            <span class="apple-launchpad-sub">Croatian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PDV 25%</span>
                </a>
                <a href="./lt/demo.html" class="apple-launchpad-card" data-code="lt" data-name="lietuvių lithuanian" data-sr-lang="lt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lt.png" alt="LT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Lietuvių</span>
                            <span class="apple-launchpad-sub">Lithuanian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVM 21%</span>
                </a>
                <a href="./sl/demo.html" class="apple-launchpad-card" data-code="sl" data-name="slovenščina slovenian" data-sr-lang="sl">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/si.png" alt="SL" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Slovenščina</span>
                            <span class="apple-launchpad-sub">Slovenian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">DDV 22%</span>
                </a>
                <a href="./lv/demo.html" class="apple-launchpad-card" data-code="lv" data-name="latviešu latvian" data-sr-lang="lv">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/lv.png" alt="LV" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Latviešu</span>
                            <span class="apple-launchpad-sub">Latvian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">PVN 21%</span>
                </a>
                <a href="./et/demo.html" class="apple-launchpad-card" data-code="et" data-name="eesti estonian" data-sr-lang="et">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ee.png" alt="ET" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Eesti</span>
                            <span class="apple-launchpad-sub">Estonian</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KM 22%</span>
                </a>
                <a href="./ga/demo.html" class="apple-launchpad-card" data-code="ga" data-name="gaeilge irish" data-sr-lang="ga">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/ie.png" alt="GA" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Gaeilge</span>
                            <span class="apple-launchpad-sub">Irish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">CBL 23%</span>
                </a>
                <a href="./mt/demo.html" class="apple-launchpad-card" data-code="mt" data-name="malti maltese" data-sr-lang="mt">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/mt.png" alt="MT" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Malti</span>
                            <span class="apple-launchpad-sub">Maltese</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 18%</span>
                </a>
                <a href="./demo.html" class="apple-launchpad-card active" data-code="ar" data-name="العربية arabic (hq master)" data-sr-lang="ar">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/sa.png" alt="AR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">العربية</span>
                            <span class="apple-launchpad-sub">Arabic (HQ Master)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">VAT 15%</span>
                </a>
                <a href="./tr/demo.html" class="apple-launchpad-card" data-code="tr" data-name="türkçe turkish" data-sr-lang="tr">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/tr.png" alt="TR" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Türkçe</span>
                            <span class="apple-launchpad-sub">Turkish</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">KDV 20%</span>
                </a>
                <a href="./ku/demo.html" class="apple-launchpad-card" data-code="ku" data-name="kurdî (kurmancî) kurdish (kurmanji)" data-sr-lang="ku">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="KU" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">Kurdî (Kurmancî)</span>
                            <span class="apple-launchpad-sub">Kurdish (Kurmanji)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
                <a href="./ckb/demo.html" class="apple-launchpad-card" data-code="ckb" data-name="کوردی (سۆرانی) kurdish (sorani)" data-sr-lang="ckb">
                    <div class="apple-launchpad-card-left">
                        <img src="./assets/flags/iq.png" alt="CKB" class="apple-launchpad-flag" width="28" height="19">
                        <div class="apple-launchpad-text">
                            <span class="apple-launchpad-native">کوردی (سۆرانی)</span>
                            <span class="apple-launchpad-sub">Kurdish (Sorani)</span>
                        </div>
                    </div>
                    <span class="apple-launchpad-vat">Tax 5%</span>
                </a>
            </div>
        </div>
    </div>
</div>
<script src="js/sr-ar-numerals.js?v=20261120" defer><\/script>
</body></html>`;
    const blob = new Blob(['\\ufeff', excel], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SR-CoreSync-FinancialSchedule-OF-2026-1022-FIN.xls';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showPortalToast('✓ تم تصدير جدول Excel (.xls) المالي بنجاح!');
}

// -------------------------------------------------------------
// Official Financial Contract OF-2026-1022-FIN Logic
// -------------------------------------------------------------
function openContractOf2026FinModal() {
    const modal = document.getElementById('contractOf2026FinModal');
    if (modal) modal.classList.add('active');
}

function closeContractOf2026FinModal() {
    const modal = document.getElementById('contractOf2026FinModal');
    if (modal) modal.classList.remove('active');
}

let isContractOf2026FinSigned = false;

function signContractFinDigitally() {
    isContractOf2026FinSigned = true;
    const unsignedBox = document.getElementById('clientFinUnsignedBox');
    const signedBox = document.getElementById('clientFinSignedBox');
    if (unsignedBox) unsignedBox.classList.add('d-none');
    if (signedBox) signedBox.classList.remove('d-none');

    const statusBadge = document.getElementById('status-badge-inv-1022');
    if (statusBadge) {
        statusBadge.className = 'status-badge status-completed';
        statusBadge.innerText = 'تم التوقيع والاعتماد رقمياً ✓';
    }

    showPortalToast('✓ تم اعتماد وتوقيع العقد المالي والضريبي رقمياً بنجاح من قبل السيد مضر أبو فاشة!');
}

function shareContractFinViaWhatsApp() {
    const portalUrl = getOfficialShareUrl('OF-2026-1022-FIN');
    const contractPdfUrl = getOfficialPdfUrl('OF-2026-1022-FIN');
    const rawMsg = `السلام عليكم أستاذ مضر،\nأرفق لك وثيقة العرض المالي والمحاسبي المعتمد (مرجع: OF-2026-1022-FIN) الخاص بإدارة حسابات منصة NL بالعربي واسترداد كامل ضريبة الـ BTW (4,410 €) كاش من Belastingdienst بتخفيض شريك استثنائي 50%.\n\n📄 رابط معاينة العقد المالي والضريبي الرسمي:\n${contractPdfUrl}\n\n✍️ رابط التوقيع والاعتماد الإلكتروني وسداد الحزمة:\n${portalUrl}\n\nمع أطيب التحيات،\nأ. محمد رائد كعكة - المدير العام والشؤون المالية\nS&R CoreSync\n+31 6 1811 1116`;
    const text = encodeURIComponent(rawMsg);
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(rawMsg).catch(() => {});
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
        window.location.href = `whatsapp://send?phone=${CLIENT_MUDAR_PHONE}&text=${text}`;
        setTimeout(() => {
            window.open(`https://wa.me/${CLIENT_MUDAR_PHONE}?text=${text}`, '_blank');
        }, 600);
    } else {
        const waWebUrl = `https://web.whatsapp.com/send?phone=${CLIENT_MUDAR_PHONE}&text=${text}`;
        const win = window.open(waWebUrl, '_blank');
        if (!win || win.closed) {
            window.open(`https://wa.me/${CLIENT_MUDAR_PHONE}?text=${text}`, '_blank');
        }
    }
    showPortalToast('✓ جاري فتح واتساب مع السيد مضر (+31631069433) وتم نسخ نص الرسالة والرابط للحافظة!');
}

function shareContractFinViaEmail() {
    deliverContractEmail('OF-2026-1022-FIN', 'contractOf2026FinModal',
        'وثيقة العقد المالي والضريبي الرسمي — منصة NL بالعربي',
        'وثيقة العقد المالي والضريبي الرسمي');
}

function printOfficialContractFinPdf() {
    const signedParam = isContractOf2026FinSigned ? 'true' : 'false';
    const printUrl = `contract-of2026-fin-pdf.html?client=mudar&contract=OF-2026-1022-FIN&signed=${signedParam}&print=true`;
    window.open(printUrl, '_blank', 'width=1000,height=900,menubar=yes,toolbar=yes');
}

document.addEventListener('DOMContentLoaded', function() {
    const lang = document.documentElement.lang || 'ar';
    const greetings = {
        'de': 'Guten Tag Eng. Salim, ich interessiere mich für das S&R CoreSync ERP-System für mein Unternehmen...',
        'fr': 'Bonjour Ing. Salim, je souhaite obtenir des informations sur S&R CoreSync ERP pour mon entreprise...',
        'tr': 'Merhaba Salim Bey, şirketim için S&R CoreSync ERP sistemi hakkında bilgi almak istiyorum...',
        'sv': 'Hej Salim, jag är intresserad av S&R CoreSync ERP-systemet för mitt företag...',
        'no': 'Hei Salim, jeg er interessert i S&R CoreSync ERP-systemet for min bedrift...',
        'ku': 'Silav Salim Beg, ez dixwazim li ser pergala S&R CoreSync ERP agahdarî bistînim ji bo karsaziya xwe...',
        'ckb': 'سڵاو ئەندازیار سەلیم، ئارەزووی وەرگرتنی زانیاریم هەیە سەبارەت بە سیستەمی S&R CoreSync ERP بۆ کۆمپانیاکەمان...',
        'nl': 'Hallo Eng. Salim, ik heb interesse in het S&R CoreSync ERP-systeem voor mijn onderneming...',
        'ar': 'مرحباً م. سليم، أود مناقشة اعتماد بنية S&R CoreSync ERP وحجز استشارة تنفيذية لشركتنا...',
        'en': 'Hello Eng. Salim, I would like to consult on deploying S&R CoreSync ERP for my enterprise...'
    };

    const msg = greetings[lang] || greetings['en'];
    const waSalim = document.getElementById('btnHotlineWaSalim');
    if (waSalim) waSalim.href = 'https://wa.me/31618111116?text=' + encodeURIComponent(msg);

    const waRaed = document.getElementById('btnHotlineWaRaed');
    if (waRaed) {
        const msgRaed = msg.replace('Salim', 'Raed').replace('سليم', 'رائد');
        waRaed.href = 'https://wa.me/31618111116?text=' + encodeURIComponent(msgRaed);
    }

    const triggerText = document.getElementById('hotlineTriggerText');
    if (triggerText) {
        if (lang === 'ar') triggerText.innerText = '💬 تواصل مع المؤسسين';
        else if (lang === 'ckb') triggerText.innerText = '💬 پەیوەندی بە دامەزرێنەران';
        else if (lang === 'de') triggerText.innerText = '💬 Gründer-Hotline';
        else if (lang === 'fr') triggerText.innerText = '💬 Ligne Directe Fondateurs';
        else if (lang === 'tr') triggerText.innerText = '💬 Kurucu Hattı';
        else if (lang === 'nl') triggerText.innerText = '💬 Contact Oprichters';
        else triggerText.innerText = '💬 Founder Hotline';
    }

    calcPortalRoi();
    calcMigrationEstimator();
    calcCloudSizing();

    // Check URL parameters for contract activation
    const urlParams = new URLSearchParams(window.location.search);
    const contractParam = urlParams.get('contract');
    if (contractParam === 'OF-2026-1022-FIN') {
        const clientInput = document.getElementById('quickClientNameInput');
        if (clientInput) clientInput.value = 'منصة NL بالعربي (السيد مضر أبو فاشة - العقد المالي)';
        if (typeof switchPortalTab === 'function') switchPortalTab('invoices');
        setTimeout(openContractOf2026FinModal, 400);
    } else if (contractParam === 'OF-2026-1021' || urlParams.get('client') === 'mudar' || urlParams.get('client') === 'NL_bil_Arabi') {
        const clientInput = document.getElementById('quickClientNameInput');
        if (clientInput) clientInput.value = 'منصة NL بالعربي (السيد مضر أبو فاشة)';
        if (typeof switchPortalTab === 'function') switchPortalTab('invoices');
        setTimeout(openContractOf2026Modal, 400);
    }
});

function calcCloudSizing() {
    const subRange = document.getElementById('slideSubscribersCount');
    const hrRange = document.getElementById('slideStreamHours');
    if (!subRange || !hrRange) return;

    const subs = parseInt(subRange.value, 10) || 5000;
    const hours = parseInt(hrRange.value, 10) || 10;

    const dispSubs = document.getElementById('dispSubscribersCount');
    if (dispSubs) dispSubs.innerText = subs.toLocaleString() + ' مشترك';

    const dispHours = document.getElementById('dispStreamHours');
    if (dispHours) dispHours.innerText = hours + ' ساعات/أسبوع';

    let vCpu = subs > 20000 ? 16 : subs > 8000 ? 8 : 4;
    let ram = subs > 20000 ? 64 : subs > 8000 ? 32 : 16;
    let serverSpec = `Cloud Dedicated (${vCpu} vCPU / ${ram} GB)`;

    let bwTb = ((subs * 0.25 * hours * 4 * 0.45) / 1000).toFixed(1);
    if (parseFloat(bwTb) < 1.0) bwTb = '1.2';

    let cost = Math.round(vCpu * 8 + ram * 1.2 + parseFloat(bwTb) * 4);

    const specEl = document.getElementById('resCloudServerSpec');
    if (specEl) specEl.innerText = serverSpec;

    const bwEl = document.getElementById('resCloudBandwidth');
    if (bwEl) bwEl.innerText = `${bwTb} TB / شهر`;

    const costEl = document.getElementById('resCloudCost');
    if (costEl) costEl.innerText = `€ ${cost} / شهر`;
}
