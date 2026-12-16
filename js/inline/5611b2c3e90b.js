
        function calculateTax() {
            const base = parseFloat(document.getElementById('baseAmount').value) || 0;
            const rate = parseFloat(document.getElementById('taxRate').value) || 0;
            const inputVat = parseFloat(document.getElementById('inputVat').value) || 0;

            const vat = base * rate;
            const netVat = Math.max(0, vat - inputVat);

            document.getElementById('dispBase').innerText = `€ ${base.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            document.getElementById('dispVat').innerText = `€ ${vat.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            document.getElementById('dispInputVat').innerText = `- € ${inputVat.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            document.getElementById('dispNetVat').innerText = `€ ${netVat.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        }

        function exportBelastingdienstXml() {
            const client = document.getElementById('clientName').value;
            const taxId = document.getElementById('taxId').value;
            const base = document.getElementById('baseAmount').value;
            const vat = (parseFloat(base) * parseFloat(document.getElementById('taxRate').value)).toFixed(2);
            const net = (parseFloat(vat) - parseFloat(document.getElementById('inputVat').value)).toFixed(2);

            const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<!-- S&R CoreSync TaxSync Desktop v2.4 Pro Generated XML Declaration -->
<BelastingdienstAangifte xmlns="http://xml.coresync.eu/tax/2026/btw">
    <Header>
        <SoftwareVendor>S&amp;R CoreSync</SoftwareVendor>
        <SoftwareVersion>2.4.2</SoftwareVersion>
        <Timestamp>${new Date().toISOString()}</Timestamp>
        <LicenseKey>SRTX-PRO-2026-X892-OFFLINE</LicenseKey>
    </Header>
    <Declarant>
        <CompanyName>${client}</CompanyName>
        <FiscalNumber>${taxId}</FiscalNumber>
        <Period>2026-Q4</Period>
    </Declarant>
    <Rubrieken>
        <Rubriek1aOmzet>${base}</Rubriek1aOmzet>
        <Rubriek1aBTW>${vat}</Rubriek1aBTW>
        <Rubriek5bVoorbelasting>${document.getElementById('inputVat').value}</Rubriek5bVoorbelasting>
        <Rubriek5TotalTebetalen>${net}</Rubriek5TotalTebetalen>
    </Rubrieken>
</BelastingdienstAangifte>`;

            const blob = new Blob([xmlContent], { type: 'application/xml' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `BTW_Aangifte_${taxId}_2026.xml`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            alert('✅ تم تصدير وتنزيل ملف إقرار الـ XML بنجاح على جهازكم!');
        }

        calculateTax();
    