
        function handleNewsletterSubmitEn(e) {
            e.preventDefault();
            var emailInput = document.getElementById('subscriberEmailEn');
            var email = emailInput ? emailInput.value.trim() : '';
            if (!email) return;

            try {
                var leads = JSON.parse(localStorage.getItem('sr_newsletter_leads') || '[]');
                if (leads.indexOf(email) === -1) leads.push(email);
                localStorage.setItem('sr_newsletter_leads', JSON.stringify(leads));
            } catch(err) {}

            var btn = document.getElementById('newsletterBtnSubmitEn');
            if (btn) {
                btn.innerHTML = '<span>Subscribed Successfully ✓</span>';
                btn.style.background = '#10b981';
                btn.style.color = '#ffffff';
            }

            setTimeout(function() {
                alert('🎉 Welcome to S&R CoreSync!\n\nYour executive onboarding briefing has been queued for: ' + email + '\n\nYou may now explore the live cloud sandbox or book an executive advisory session.');
                if (emailInput) emailInput.value = '';
                if (btn) {
                    btn.innerHTML = '<span>Subscribe Free ←</span>';
                    btn.style.background = '';
                    btn.style.color = '';
                }
            }, 300);
        }
    