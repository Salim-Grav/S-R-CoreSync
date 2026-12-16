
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
`🔔 *Zertifizierte Finanzverrechnungsmitteilung • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Unternehmensmandant:* ${client}
📄 *Rechnungsnummer:* ${invId}
💶 *Verrechneter Betrag:* €${amount} (inkl. 21 % BTW)
🏦 *Zahlungsmethode:* sofortige iDEAL-Banküberweisung (PSD2 Settled)
⚖️ *Hauptbuch:* Buchungssätze automatisch gebucht und Konten zu 100 % aktualisiert.
━━━━━━━━━━━━━━━━━━
🔗 *Rechnungs- und Audit-Link:* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;
            }
        }

        function dispatchWhatsAppNotification() {
            const rawVal = document.getElementById('waInvoiceSelect').value;
            const [invId, client, amount] = rawVal.split('|');
            const phone = document.getElementById('waPhoneInput').value || '+31636279435';

            const msg = 
`🔔 *Zertifizierte Finanzverrechnungsmitteilung • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Unternehmensmandant:* ${client}
📄 *Rechnungsnummer:* ${invId}
💶 *Verrechneter Betrag:* €${amount} (inkl. 21 % BTW)
🏦 *Zahlungsmethode:* sofortige iDEAL-Banküberweisung (PSD2 Settled)
⚖️ *Hauptbuch:* Buchungssätze automatisch gebucht und Konten zu 100 % aktualisiert.
━━━━━━━━━━━━━━━━━━
🔗 *Rechnungs- und Audit-Link:* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;

            const cleanPhone = phone.replace(/[^0-9]/g, '');
            const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }

        function sendDirectTenantAlert(tenantName, amount) {
            const phone = '31636279435';
            const msg = `🔔 *Mandanten-Follow-up:* ${tenantName}\n💶 *Betrag:* ${amount}\nKonten- und BTW-Abstimmung in der S&R-CoreSync-Plattform bestätigt.`;
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
        }

        function openOnboardModal() {
            const name = prompt('🏢 Namen des neuen Mandanten oder Unternehmens eingeben:');
            if (name) {
                alert(`✓ Unternehmen [${name}] in der Partnerumgebung registriert; Hauptbuch und BTW-Konten automatisch vorbereitet.`);
            }
        }

        // Initialize preview on load
        document.addEventListener('DOMContentLoaded', () => {
            updateLiveWlPreview();
            updateWaPreview();
        });
    