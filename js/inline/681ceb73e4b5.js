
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
`🔔 *Avis de règlement financier certifié • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Client entreprise :* ${client}
📄 *Numéro de facture :* ${invId}
💶 *Montant réglé :* €${amount} (TVA BTW 21 % incluse)
🏦 *Mode de paiement :* virement bancaire instantané iDEAL (PSD2 Settled)
⚖️ *Grand livre :* écritures validées et comptes mis à jour automatiquement à 100 %.
━━━━━━━━━━━━━━━━━━
🔗 *Lien facture et audit :* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;
            }
        }

        function dispatchWhatsAppNotification() {
            const rawVal = document.getElementById('waInvoiceSelect').value;
            const [invId, client, amount] = rawVal.split('|');
            const phone = document.getElementById('waPhoneInput').value || '+31636279435';

            const msg = 
`🔔 *Avis de règlement financier certifié • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Client entreprise :* ${client}
📄 *Numéro de facture :* ${invId}
💶 *Montant réglé :* €${amount} (TVA BTW 21 % incluse)
🏦 *Mode de paiement :* virement bancaire instantané iDEAL (PSD2 Settled)
⚖️ *Grand livre :* écritures validées et comptes mis à jour automatiquement à 100 %.
━━━━━━━━━━━━━━━━━━
🔗 *Lien facture et audit :* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;

            const cleanPhone = phone.replace(/[^0-9]/g, '');
            const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }

        function sendDirectTenantAlert(tenantName, amount) {
            const phone = '31636279435';
            const msg = `🔔 *Suivi de compte client :* ${tenantName}\n💶 *Montant :* ${amount}\nRapprochement des comptes et de la BTW confirmé dans la plateforme S&R CoreSync.`;
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
        }

        function openOnboardModal() {
            const name = prompt('🏢 Saisissez le nom du nouveau client comptable ou de la société :');
            if (name) {
                alert(`✓ Société [${name}] enregistrée dans l'environnement partenaire ; grand livre et comptes BTW préparés automatiquement.`);
            }
        }

        // Initialize preview on load
        document.addEventListener('DOMContentLoaded', () => {
            updateLiveWlPreview();
            updateWaPreview();
        });
    