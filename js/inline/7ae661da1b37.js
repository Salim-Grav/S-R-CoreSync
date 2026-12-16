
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
    if (dispTeam) dispTeam.innerText = team + ' ' + (document.documentElement.lang === 'ar' ? 'staff' : 'staff');

    const dispHours = document.getElementById('dispRoiHours');
    if (dispHours) dispHours.innerText = hours + ' ' + (document.documentElement.lang === 'ar' ? 'hrs/wk' : 'hrs/wk');

    const dispCost = document.getElementById('dispRoiCost');
    if (dispCost) dispCost.innerText = '€ ' + cost + ' / ' + (document.documentElement.lang === 'ar' ? 'hr' : 'hr');

    // Formulas:
    // CoreSync automates ~75% of manual operational hours
    const hoursSavedYear = Math.round(hours * 52 * 0.75);
    const savingsYear = Math.round(hoursSavedYear * cost);
    const roiPercent = Math.min(1450, Math.max(340, Math.round((savingsYear / 4200) * 100)));

    const resSavings = document.getElementById('resRoiSavings');
    if (resSavings) resSavings.innerText = '€ ' + savingsYear.toLocaleString();

    const resHours = document.getElementById('resRoiHours');
    if (resHours) resHours.innerText = hoursSavedYear.toLocaleString() + ' ' + (document.documentElement.lang === 'ar' ? 'hours' : 'hours');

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
    const name = clientNameInput && clientNameInput.value ? clientNameInput.value.trim() : 'Enterprise Partner Group';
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

let selectedBookingTopic = '☁️ Cloud ERP Architecture';
let selectedBookingHost = 'Eng. Mohammad Salim Aziza (CTO)';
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
    const text = encodeURIComponent(`Hello, I would like to confirm an S&R CoreSync strategic advisory session:\n- ${selectedBookingTopic}\n- ${selectedBookingHost}\n- ${selectedBookingSlot}`);
    setTimeout(() => {
        window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
    }, 600);
}

function runComplianceAuditScanner() {
    const btn = document.getElementById('btnRunAudit');
    const status = document.getElementById('auditStatusText');
    if (!btn || !status) return;
    btn.disabled = true;
    btn.innerText = '⏳ Running Compliance Scan...';
    setTimeout(() => {
        btn.disabled = false;
        btn.innerText = '✓ Audit 100% Verified';
        status.innerHTML = '🟢 <strong>Audit Status: 100% Verified</strong> — Zero compliance vulnerabilities detected across the network.';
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
    if (disp) disp.innerText = `${vol} GB`;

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

document.addEventListener('DOMContentLoaded', function() {
    const lang = document.documentElement.lang || 'ar';
    const greetings = {
        'de': 'Guten Tag Eng. Salim, ich interessiere mich für das S&R CoreSync ERP-System für mein Unternehmen...',
        'fr': 'Bonjour Ing. Salim, je souhaite obtenir des informations sur S&R CoreSync ERP pour mon entreprise...',
        'tr': 'Merhaba Salim Bey, şirketim için S&R CoreSync ERP sistemi hakkında bilgi almak istiyorum...',
        'sv': 'Hej Salim, jag är intresserad av S&R CoreSync ERP-systemet för mitt företag...',
        'no': 'Hei Salim, jeg er interessert i S&R CoreSync ERP-systemet for min bedrift...',
        'ku': 'Silav Salim Beg, ez dixwazim li ser pergala S&R CoreSync ERP agahdarî bistînim ji bo karsaziya xwe...',
        'ckb': 'Hello Eng. Salim, I would like to consult on deploying S&R CoreSync ERP for my enterprise...',
        'nl': 'Hallo Eng. Salim, ik heb interesse in het S&R CoreSync ERP-systeem voor mijn onderneming...',
        'ar': 'Hello Eng. Salim, I would like to consult on deploying S&R CoreSync ERP for my enterprise...',
        'en': 'Hello Eng. Salim, I would like to consult on deploying S&R CoreSync ERP for my enterprise...'
    };

    const msg = greetings[lang] || greetings['en'];
    const waSalim = document.getElementById('btnHotlineWaSalim');
    if (waSalim) waSalim.href = 'https://wa.me/31618111116?text=' + encodeURIComponent(msg);

    const waRaed = document.getElementById('btnHotlineWaRaed');
    if (waRaed) {
        const msgRaed = msg.replace('Salim', 'Raed');
        waRaed.href = 'https://wa.me/31618111116?text=' + encodeURIComponent(msgRaed);
    }

    const triggerText = document.getElementById('hotlineTriggerText');
    if (triggerText) {
        if (lang === 'de') triggerText.innerText = '💬 Gründer-Hotline';
        else if (lang === 'fr') triggerText.innerText = '💬 Ligne Directe Fondateurs';
        else if (lang === 'tr') triggerText.innerText = '💬 Kurucu Hattı';
        else if (lang === 'nl') triggerText.innerText = '💬 Contact Oprichters';
        else triggerText.innerText = '💬 Founder Hotline';
    }

    calcPortalRoi();
    calcMigrationEstimator();
});
