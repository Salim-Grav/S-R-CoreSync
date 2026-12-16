
        function calculate() {
            const b21 = parseFloat(document.getElementById('base21').value) || 0;
            const b9 = parseFloat(document.getElementById('base9').value) || 0;
            const inVat = parseFloat(document.getElementById('inputVat').value) || 0;

            const vat21 = b21 * 0.21;
            const vat9 = b9 * 0.09;
            const net = (vat21 + vat9) - inVat;

            const fmt = v => `€ ${v.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            document.getElementById('dispVat21').innerText = fmt(vat21);
            document.getElementById('dispVat9').innerText = fmt(vat9);
            document.getElementById('dispInputVat').innerText = `- ${fmt(inVat)}`;
            document.getElementById('dispNetVat').innerText = fmt(net);
        }

        function exportXml() {
            const client = document.getElementById('clientName').value;
            const taxId = document.getElementById('taxId').value;
            const b21 = parseFloat(document.getElementById('base21').value) || 0;
            const b9 = parseFloat(document.getElementById('base9').value) || 0;
            const inVat = parseFloat(document.getElementById('inputVat').value) || 0;
            const net = ((b21 * 0.21) + (b9 * 0.09) - inVat).toFixed(2);

            const xml = `<?xml version="1.0" encoding="UTF-8"?>
<BelastingdienstAangifte xmlns="http://xml.coresync.eu/tax/2026/btw">
    <Header>
        <Vendor>S&amp;R CoreSync</Vendor>
        <Product>TaxSync Desktop / Web v2.4 Pro</Product>
        <Timestamp>${new Date().toISOString()}</Timestamp>
    </Header>
    <Declarant>
        <CompanyName>${client}</CompanyName>
        <FiscalNumber>${taxId}</FiscalNumber>
        <Period>2026-Q4</Period>
    </Declarant>
    <Rubrieken>
        <Rubriek1aOmzet>${b21.toFixed(2)}</Rubriek1aOmzet>
        <Rubriek1aBTW>${(b21 * 0.21).toFixed(2)}</Rubriek1aBTW>
        <Rubriek1bOmzet>${b9.toFixed(2)}</Rubriek1bOmzet>
        <Rubriek1bBTW>${(b9 * 0.09).toFixed(2)}</Rubriek1bBTW>
        <Rubriek5bVoorbelasting>${inVat.toFixed(2)}</Rubriek5bVoorbelasting>
        <Rubriek5TotalTebetalen>${net}</Rubriek5TotalTebetalen>
    </Rubrieken>
</BelastingdienstAangifte>`;

            const blob = new Blob([xml], { type: 'application/xml' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `BTW_Aangifte_${taxId}_2026.xml`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            alert('✅ تم تصدير وتنزيل إقرار الـ XML بنجاح!');
        }
        calculate();
    