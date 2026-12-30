
        function updateArtboard() {
            document.getElementById('artboardHeadline').textContent = document.getElementById('headlineInput').value || 'عنوان صفحة الهبوط';
            document.getElementById('artboardSub').textContent = document.getElementById('subheadlineInput').value || 'الوصف الترويجي';
            document.getElementById('artboardCta').textContent = document.getElementById('ctaInput').value || 'احجز الآن';
        }

        function calculateROI() {
            const team = parseInt(document.getElementById('teamSlider').value);
            document.getElementById('teamSizeDisplay').textContent = team + ' موظفاً';
            
            const savings = team * 1500;
            const hours = team * 168;

            document.getElementById('savingsAmount').textContent = '€ ' + savings.toLocaleString('ar-SA', {numberingSystem:'latn'});
            document.getElementById('hoursAmount').textContent = hours.toLocaleString('ar-SA', {numberingSystem:'latn'}) + ' ساعة';
        }

        function selectPlan(plan) {
            document.getElementById('clientNameInput').scrollIntoView({ behavior: 'smooth' });
            document.getElementById('clientNameInput').focus();
        }

        function sendWhatsAppBooking() {
            const name = document.getElementById('clientNameInput').value || 'العميل الكريم';
            const phone = document.getElementById('clientPhoneInput').value || '';
            const targetPhone = document.getElementById('whatsappInput').value.replace(/\D/g, '');

            const msg = encodeURIComponent(`مرحباً S&R CoreSync،\nأنا ${name}، أرغب في حجز جلسة استشارية لمناقشة حلول صفحة الهبوط والأنظمة السيادية.\nرقم هاتفي: ${phone}`);
            window.open(`https://wa.me/${targetPhone}?text=${msg}`, '_blank');
        }

        function exportPageCode() {
            const html = document.getElementById('artboardRoot').innerHTML;
            navigator.clipboard.writeText(html);
            const toast = document.getElementById('toastNotification');
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2500);
        }

        function setTheme(t) {
            document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');

            if (t === 'emerald') {
                document.documentElement.style.setProperty('--sr-gold', '#10b981');
                document.documentElement.style.setProperty('--sr-gold-light', '#6ee7b7');
            } else if (t === 'cyan') {
                document.documentElement.style.setProperty('--sr-gold', '#38bdf8');
                document.documentElement.style.setProperty('--sr-gold-light', '#7dd3fc');
            } else {
                document.documentElement.style.setProperty('--sr-gold', '#d4af37');
                document.documentElement.style.setProperty('--sr-gold-light', '#f3dfba');
            }
        }

        calculateROI();
    