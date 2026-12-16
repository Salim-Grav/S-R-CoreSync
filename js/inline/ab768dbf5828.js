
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
`🔔 *Certified financial settlement notice • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Enterprise client:* ${client}
📄 *Invoice number:* ${invId}
💶 *Settled amount:* €${amount} (including 21% BTW)
🏦 *Payment method:* instant iDEAL bank transfer (PSD2 Settled)
⚖️ *General ledger:* entries posted and accounts updated automatically, 100% complete.
━━━━━━━━━━━━━━━━━━
🔗 *Invoice and audit link:* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;
            }
        }

        function dispatchWhatsAppNotification() {
            const rawVal = document.getElementById('waInvoiceSelect').value;
            const [invId, client, amount] = rawVal.split('|');
            const phone = document.getElementById('waPhoneInput').value || '+31636279435';

            const msg = 
`🔔 *Certified financial settlement notice • S&R CoreSync ERP*
━━━━━━━━━━━━━━━━━━
🏢 *Enterprise client:* ${client}
📄 *Invoice number:* ${invId}
💶 *Settled amount:* €${amount} (including 21% BTW)
🏦 *Payment method:* instant iDEAL bank transfer (PSD2 Settled)
⚖️ *General ledger:* entries posted and accounts updated automatically, 100% complete.
━━━━━━━━━━━━━━━━━━
🔗 *Invoice and audit link:* https://sr-coresync.com/api/v1/invoices/${invId}.pdf`;

            const cleanPhone = phone.replace(/[^0-9]/g, '');
            const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }

        function sendDirectTenantAlert(tenantName, amount) {
            const phone = '31636279435';
            const msg = `🔔 *Client account follow-up notice:* ${tenantName}\n💶 *Amount:* ${amount}\nAccounts and BTW reconciliation confirmed in the S&R CoreSync platform.`;
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
        }

        function openOnboardModal() {
            const name = prompt('🏢 Enter the new accounting client or company name:');
            if (name) {
                alert(`✓ Company [${name}] registered in the partner environment; ledger and BTW accounts prepared automatically.`);
            }
        }

        // Initialize preview on load
        document.addEventListener('DOMContentLoaded', () => {
            updateLiveWlPreview();
            updateWaPreview();
        });
    