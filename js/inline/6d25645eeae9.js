
        function updateLiveWlPreview() {
            const name = document.getElementById('partnerNameInput').value || 'Van Dijk & Partners Accountants B.V.';
            const domain = document.getElementById('partnerDomainInput').value || 'portal.vandijk-accountants.nl';
            const color = document.getElementById('partnerColorSelect').value;

            const previewName = document.getElementById('previewTenantName');
            const previewDomain = document.getElementById('previewDomainText');
            const previewBox = document.getElementById('previewLogoBox');

            if (previewName) {
                previewName.textContent = name;
                previewName.style.color = color;
            }
            if (previewDomain) {
                previewDomain.textContent = domain;
            }
            if (previewBox) {
                previewBox.style.borderColor = color;
            }
        }

        function updateWaPreview() {
            const rawVal = document.getElementById('waInvoiceSelect').value;
            const [invId, client, amount] = rawVal.split('|');
            const preview = document.getElementById('waPreviewText');

            if (preview) {
                preview.textContent = 
`🔔 *Gecertificeerde financiële vereffeningmelding • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Zakelijke klant:* ${client}
📄 *Factuurnummer:* ${invId}
💶 *Verrekt bedrag:* €${amount} (incl. 21% btw)
🏦 *Betaalmethode:* directe iDEAL-bankoverschrijving (PSD2 Settled)
⚖️ *Grootboek:* boekingen automatisch verwerkt en rekeningen 100% bijgewerkt.
━━━━━━━━━━━━━━━━━━
🔗 *Factuur- en auditlink:* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;
            }
        }

        function dispatchWhatsAppNotification() {
            const rawVal = document.getElementById('waInvoiceSelect').value;
            const [invId, client, amount] = rawVal.split('|');
            const phone = document.getElementById('waPhoneInput').value || '+31636279435';

            const msg = 
`🔔 *Gecertificeerde financiële vereffeningmelding • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Zakelijke klant:* ${client}
📄 *Factuurnummer:* ${invId}
💶 *Verrekt bedrag:* €${amount} (incl. 21% btw)
🏦 *Betaalmethode:* directe iDEAL-bankoverschrijving (PSD2 Settled)
⚖️ *Grootboek:* boekingen automatisch verwerkt en rekeningen 100% bijgewerkt.
━━━━━━━━━━━━━━━━━━
🔗 *Factuur- en auditlink:* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;

            const cleanPhone = phone.replace(/[^0-9]/g, '');
            const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }

        function sendDirectTenantAlert(tenantName, amount) {
            const phone = '31636279435';
            const msg = `🔔 *Klantaccount-opvolging:* ${tenantName}\n💶 *Bedrag:* ${amount}\nAfstemming van rekeningen en btw bevestigd in het S&R CoreSync-platform.`;
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
        }

        function openOnboardModal() {
            const name = prompt('🏢 Voer de naam van de nieuwe boekhoudklant of onderneming in:');
            if (name) {
                alert(`✓ Bedrijf [${name}] geregistreerd in de partneromgeving; grootboek en btw-rekeningen automatisch voorbereid.`);
            }
        }

        // Initialize preview on load
        document.addEventListener('DOMContentLoaded', () => {
            updateLiveWlPreview();
            updateWaPreview();
        });
    