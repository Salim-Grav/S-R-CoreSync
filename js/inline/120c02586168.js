
        // Global Executive Routing Engine
        let currentExecCategory = 'accounting';
        let currentExecAdvisor = 'raed';
        let currentExecSoftware = 'S&R TaxSync Desktop';

        const RAED_WHATSAPP = '31618111116';
        const RAED_FMT = '+31 6 1811 1116';
        const SALIM_WHATSAPP = '31618111116';
        const SALIM_FMT = '+31 6 1811 1116';
        const COMPANY_EMAIL = 'info@sr-coresync.com';

        window.openExecutiveContactModal = function(category = 'accounting', softwareName = '') {
            currentExecCategory = category;
            currentExecSoftware = softwareName || (category === 'accounting' ? 'الأنظمة والحلول المحاسبية' : 'الأنظمة والبرمجيات السحابية');
            currentExecAdvisor = (category === 'accounting') ? 'raed' : 'salim';

            const modal = document.getElementById('executiveContactModal');
            const prodLabel = document.getElementById('execTargetProductLabel');
            const routingNotice = document.getElementById('execRoutingNotice');

            if (prodLabel) prodLabel.textContent = currentExecSoftware;
            if (routingNotice) {
                routingNotice.textContent = (currentExecAdvisor === 'raed') ? '✓ موجه للمستشار المالي (أ. رائد كعكة)' : '✓ موجه لكبير مهندسي الأنظمة (م. سليم عزيزة)';
                routingNotice.style.color = (currentExecAdvisor === 'raed') ? '#10b981' : '#38bdf8';
            }

            updateExecutiveAdvisorUI();

            if (modal) {
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
                if (typeof LuxuryAudio !== 'undefined' && LuxuryAudio.play) LuxuryAudio.play('open');
            }
        };

        window.closeExecutiveContactModal = function() {
            const modal = document.getElementById('executiveContactModal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                if (typeof LuxuryAudio !== 'undefined' && LuxuryAudio.play) LuxuryAudio.play('close');
            }
        };

        window.setExecutiveContactAdvisor = function(advisor) {
            currentExecAdvisor = advisor;
            updateExecutiveAdvisorUI();
            if (typeof LuxuryAudio !== 'undefined' && LuxuryAudio.play) LuxuryAudio.play('switch');
        };

        function updateExecutiveAdvisorUI() {
            const cardRaed = document.getElementById('execCardRaed');
            const cardSalim = document.getElementById('execCardSalim');
            const btn = document.getElementById('execDynamicWhatsappBtn');
            const btnText = document.getElementById('execWhatsappBtnText');

            if (cardRaed && cardSalim) {
                if (currentExecAdvisor === 'raed') {
                    cardRaed.classList.add('active');
                    cardSalim.classList.remove('active');
                } else {
                    cardRaed.classList.remove('active');
                    cardSalim.classList.add('active');
                }
            }

            if (btn && btnText) {
                if (currentExecAdvisor === 'raed') {
                    btn.className = 'exec-btn-action exec-btn-whatsapp-raed';
                    btnText.textContent = `التحدث فوراً عبر واتساب أ. رائد كعكة الشخصي (${RAED_FMT})`;
                } else {
                    btn.className = 'exec-btn-action exec-btn-whatsapp-salim';
                    btnText.textContent = `التحدث فوراً عبر واتساب م. سليم عزيزة الشخصي (${SALIM_FMT})`;
                }
            }
        }

        window.dispatchExecutiveWhatsapp = function() {
            const notes = document.getElementById('execQuickUserNotes')?.value.trim() || '';
            const phone = (currentExecAdvisor === 'raed') ? RAED_WHATSAPP : SALIM_WHATSAPP;
            const advisorName = (currentExecAdvisor === 'raed') ? 'أ. محمد رائد كعكة (المستشار المالي وCFO)' : 'م. محمد سليم عزيزة (كبير مهندسي الأنظمة وCTO)';

            let msg = `*طلب تواصل واستشارة تنفيذية خاصة - S&R CoreSync*\n` +
                      `━━━━━━━━━━━━━━━━━━━━\n` +
                      `👔 *المستشار المطلوب:* ${advisorName}\n` +
                      `🎯 *البرنامج / النظام المستهدف:* ${currentExecSoftware}\n`;
            if (notes) {
                msg += `📝 *ملاحظات الاستفسار:* ${notes}\n`;
            }
            msg += `━━━━━━━━━━━━━━━━━━━━\n` +
                   `_تم الإرسال عبر سوق وبوابة البرمجيات الرسمية_`;

            try {
                const leads = JSON.parse(localStorage.getItem('sr_leads_vault') || '[]');
                leads.unshift({
                    timestamp: new Date().toISOString(),
                    leadId: 'LEAD-SW-' + Date.now(),
                    advisor: currentExecAdvisor,
                    advisorName: advisorName,
                    software: currentExecSoftware,
                    notes: notes,
                    channel: 'whatsapp',
                    recipientNumber: phone
                });
                localStorage.setItem('sr_leads_vault', JSON.stringify(leads.slice(0, 100)));
            } catch(e) {}

            const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
            closeExecutiveContactModal();
            window.open(url, '_blank');
        };

        window.dispatchExecutiveEmail = function() {
            const notes = document.getElementById('execQuickUserNotes')?.value.trim() || '';
            const advisorName = (currentExecAdvisor === 'raed') ? 'أ. محمد رائد كعكة (المستشار المالي وCFO)' : 'م. محمد سليم عزيزة (كبير مهندسي الأنظمة وCTO)';

            const subject = encodeURIComponent(`طلب استشارة واستفسار حول [${currentExecSoftware}] - S&R CoreSync`);
            let body = `السادة إدارة S&R CoreSync المحترمين،\nتحية طيبة وبعد،\n\n` +
                       `أود الاستفسار والتواصل بخصوص: ${currentExecSoftware}\n` +
                       `المستشار المرغوب بالتواصل معه: ${advisorName}\n`;
            if (notes) {
                body += `تفاصيل الاستفسار:\n${notes}\n\n`;
            } else {
                body += `يرجى تزويدي بتفاصيل التراخيص، إمكانيات التكامل والربط، والعروض المتاحة.\n\n`;
            }
            body += `بيانات الاتصال:\nالاسم:\nاسم المنشأة:\nرقم الهاتف:\n\nمع الشكر والتقدير.`;

            try {
                const leads = JSON.parse(localStorage.getItem('sr_leads_vault') || '[]');
                leads.unshift({
                    timestamp: new Date().toISOString(),
                    leadId: 'LEAD-SW-EMAIL-' + Date.now(),
                    advisor: currentExecAdvisor,
                    advisorName: advisorName,
                    software: currentExecSoftware,
                    notes: notes,
                    channel: 'email',
                    recipientEmail: COMPANY_EMAIL
                });
                localStorage.setItem('sr_leads_vault', JSON.stringify(leads.slice(0, 100)));
            } catch(e) {}

            closeExecutiveContactModal();
            window.location.href = `mailto:${COMPANY_EMAIL}?subject=${subject}&body=${encodeURIComponent(body)}`;
        };

        window.sendDirectInfoEmail = function(softwareName = '') {
            const subject = encodeURIComponent(`استفسار رسمي حول [${softwareName || 'برمجيات وأنظمة S&R CoreSync'}]`);
            const body = encodeURIComponent(
                `السادة إدارة S&R CoreSync المحترمين،\n\n` +
                `أود الاستفسار والتواصل بخصوص: ${softwareName || 'برمجيات المنصة'}.\n\n` +
                `الاسم الكامل:\nالشركة:\nرقم الواتساب / الهاتف:\nتفاصيل الاستفسار المطلوب:\n\nمع فائق الاحترام والتقدير.`
            );
            window.location.href = `mailto:${COMPANY_EMAIL}?subject=${subject}&body=${body}`;
        };
    