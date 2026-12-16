
        (function() {
            var cards = document.querySelectorAll('.idp-card');
            var selectedIdp = 'Microsoft Entra ID (Azure AD)';
            var triggerBtn = document.getElementById('btn-trigger-sso');
            var claimsBox = document.getElementById('claims-box');
            var claimsOutput = document.getElementById('claims-output');

            cards.forEach(function(card) {
                card.addEventListener('click', function() {
                    cards.forEach(function(c) { c.classList.remove('active'); });
                    this.classList.add('active');
                    selectedIdp = this.getAttribute('data-idp');
                });
            });

            if (triggerBtn && claimsBox && claimsOutput) {
                triggerBtn.addEventListener('click', function() {
                    var email = document.getElementById('sso-email').value || 'executive@company.eu';
                    var tenant = document.getElementById('sso-tenant').value || 'company.eu';
                    var now = new Date().toISOString();
                    
                    claimsOutput.innerHTML = 
                        'IdP Authority: ' + selectedIdp + '<br>' +
                        'NameID (Principal): ' + email + '<br>' +
                        'Tenant Identifier: ' + tenant + '<br>' +
                        'Assertion Issue Instant: ' + now + '<br>' +
                        'Assigned ERP Roles: [ "SUPER_ADMIN", "BTW_TAX_OFFICER", "FINANCE_EXECUTIVE" ]<br>' +
                        'Multi-Factor Authentication (AMR): [ "pwd", "fido2-hardware-token" ]<br>' +
                        'SAML Token Signature: RSA-SHA256 (Valid &amp; Trusted in Amsterdam Root Store)';

                    claimsBox.style.display = 'block';
                });
            }
        })();
    