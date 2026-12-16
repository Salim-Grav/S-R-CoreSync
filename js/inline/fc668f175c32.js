
        let currentExecCategory = 'accounting';

        window.openExecutiveContactModal = function(category, topicName) {
            currentExecCategory = category || 'accounting';
            const modal = document.getElementById('executiveContactModal');
            if (modal) {
                modal.style.display = 'flex';
                selectExecAdvisor(currentExecCategory);
                if (topicName) {
                    const subj = document.getElementById('execContactSubject');
                    if (subj) subj.value = topicName;
                }
            }
        };

        window.openExecutiveBookingModal = function(topic) {
            const isAccounting = (topic === 'tax' || topic === 'accounting' || topic === 'finance' || topic === 'erp');
            openExecutiveContactModal(isAccounting ? 'accounting' : 'systems', 'استشارة حجز: ' + (topic || 'خدمات S&R'));
        };

        window.closeExecutiveContactModal = function() {
            const modal = document.getElementById('executiveContactModal');
            if (modal) modal.style.display = 'none';
        };

        window.selectExecAdvisor = function(category) {
            currentExecCategory = category;
            const raedOpt = document.getElementById('advisorOptionRaed');
            const salimOpt = document.getElementById('advisorOptionSalim');
            const submitBtn = document.getElementById('execSubmitWaBtn');

            if (category === 'accounting') {
                if (raedOpt) raedOpt.classList.add('active');
                if (salimOpt) salimOpt.classList.remove('active');
                if (submitBtn) submitBtn.querySelector('span').textContent = 'محادثة واتساب مع أ. رائد كعكة (المحاسبة)';
            } else {
                if (salimOpt) salimOpt.classList.add('active');
                if (raedOpt) raedOpt.classList.remove('active');
                if (submitBtn) submitBtn.querySelector('span').textContent = 'محادثة واتساب مع م. سليم عزيزة (الأنظمة)';
            }
        };

        window.dispatchExecutiveWhatsapp = function() {
            const subject = document.getElementById('execContactSubject')?.value || 'استفسار عام';
            const name = document.getElementById('execContactName')?.value || '';
            const phone = document.getElementById('execContactPhone')?.value || '';
            const notes = document.getElementById('execContactNotes')?.value || '';

            const phoneTarget = (currentExecCategory === 'accounting') ? '31618111116' : '31618111116';
            const advisorName = (currentExecCategory === 'accounting') ? 'أ. محمد رائد كعكة' : 'م. محمد سليم عزيزة';

            const lines = [
                `مرحباً ${advisorName}، لدي استفسار خاص من موقع S&R CoreSync:`,
                `• الخدمة / الموضوع: ${subject}`,
            ];
            if (name) lines.push(`• جهة الاتصال: ${name}`);
            if (phone) lines.push(`• رقم الهاتف / البريد: ${phone}`);
            if (notes) lines.push(`• التفاصيل: ${notes}`);

            const text = encodeURIComponent(lines.join('\n'));
            window.open(`https://wa.me/${phoneTarget}?text=${text}`, '_blank');
            closeExecutiveContactModal();
        };

        window.dispatchExecutiveEmail = function() {
            const subject = document.getElementById('execContactSubject')?.value || 'استفسار خدمات S&R CoreSync';
            const name = document.getElementById('execContactName')?.value || '';
            const phone = document.getElementById('execContactPhone')?.value || '';
            const notes = document.getElementById('execContactNotes')?.value || '';

            const mailSubject = encodeURIComponent(`طلب استشارة وخدمات: ${subject} - S&R CoreSync`);
            const mailBody = encodeURIComponent(
                `السلام عليكم ورحمة الله،\n\nأود الاستفسار والتواصل بخصوص الخدمة التالية:\n\n• الموضوع: ${subject}\n• الاسم: ${name}\n• هاتف/تواصل: ${phone}\n• التفاصيل: ${notes}\n\nتحياتي.`
            );

            window.location.href = `mailto:info@sr-coresync.com?subject=${mailSubject}&body=${mailBody}`;
            closeExecutiveContactModal();
        };

        window.sendDirectInfoEmail = function(productOrService) {
            const subject = encodeURIComponent(`طلب استفسار: ${productOrService || 'خدمات وحلول'} - S&R CoreSync`);
            const body = encodeURIComponent(
                `السلام عليكم ورحمة الله،\n\nأرغب بالاستفسار عن:\n${productOrService || 'خدمات S&R CoreSync'}\n\nيرجى تزويدي بالتفاصيل وعرض السعر المناسب.\n\nمع الشكر.`
            );
            window.location.href = `mailto:info@sr-coresync.com?subject=${subject}&body=${body}`;
        };
    