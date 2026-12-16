
        const FOUNDERS_CONFIG = {
            salim: {
                badge: 'كبير مهندسي السحابة والذكاء الاصطناعي & CTO • متاحون لمشاريع 2026',
                title: 'أنظمة وبرمجيات سحابية <span class="hero-gold-accent">ذكية تقود شركتك</span> نحو القمة',
                desc: 'نبتكر حلولاً برمجية مخصصة، منصات ويب متقدمة، وأتمتة ذكاء اصطناعي لدعم نمو الشركات في أوروبا والشرق الأوسط.',
                cardRole: 'المسؤول التقني • كبير مهندسي السحابة والذكاء الاصطناعي',
                name: 'م. محمد سليم عزيزة',
                roleTitle: 'كبير مهندسي السحابة والذكاء الاصطناعي & CTO',
                avatar: 'S',
                chips: [
                    '✓ بنية سحابية متقدمة (Cloud Architecture)',
                    '✓ حلول ذكاء اصطناعي وأتمتة (AI &amp; Automation)',
                    '✓ تطبيقات ويب ومنصات أعمال فائقة الأداء'
                ]
            },
            raed: {
                badge: 'كبير مستشاري الأنظمة المالية والـ ERP & CFO • متاحون لمشاريع 2026',
                title: 'أنظمة محاسبية متطورة <span class="hero-gold-accent">وتكامل ERP &amp; Cloud</span> شامل',
                desc: 'تكامل مالي دقيق، ربط محاسبي مؤتمت، وتطوير أنظمة إدارة موارد الشركات الممتثلة للأنظمة الأوروبية والخليجية.',
                cardRole: 'المستشار المالي والـ ERP • الشريك التنفيذي',
                name: 'أ. محمد رائد كعكة',
                roleTitle: 'كبير مستشاري الأنظمة المالية والـ ERP & CFO',
                avatar: 'R',
                chips: [
                    '✓ حوكمة وتدقيق محاسبي وأنظمة ERP',
                    '✓ ربط محاسبي مؤتمت (Automated Accounting)',
                    '✓ امتثال مالي كامل للأنظمة الأوروبية والخليجية (IFRS)'
                ]
            }
        };

        let currentActiveFounder = 'salim';
        let stageAutoTimer = null;

        function switchStage(target) {
            if (target === currentActiveFounder) return;
            currentActiveFounder = target;

            const imgSalim = document.getElementById('visualImgSalim');
            const imgRaed = document.getElementById('visualImgRaed');
            const btnSalim = document.getElementById('btnSwitchSalim');
            const btnRaed = document.getElementById('btnSwitchRaed');
            const badgeText = document.getElementById('stageBadgeText');
            const titleEl = document.getElementById('stageTitle');
            const descEl = document.getElementById('stageDesc');
            const cardRole = document.getElementById('stageCardRole');
            const chipsEl = document.getElementById('stageFocusChips');
            const badgeAvatar = document.getElementById('visualBadgeAvatar');
            const badgeName = document.getElementById('visualBadgeName');
            const badgeTitle = document.getElementById('visualBadgeTitle');

            if (imgSalim && imgRaed) {
                if (target === 'salim') {
                    imgSalim.classList.add('active');
                    imgRaed.classList.remove('active');
                } else {
                    imgSalim.classList.remove('active');
                    imgRaed.classList.add('active');
                }
            }

            if (btnSalim && btnRaed) {
                if (target === 'salim') {
                    btnSalim.classList.add('active');
                    btnRaed.classList.remove('active');
                } else {
                    btnSalim.classList.remove('active');
                    btnRaed.classList.add('active');
                }
            }

            const data = FOUNDERS_CONFIG[target];
            if (data && titleEl && descEl) {
                titleEl.style.opacity = '0';
                titleEl.style.transform = 'translateY(6px)';
                descEl.style.opacity = '0';
                setTimeout(() => {
                    if (badgeText) badgeText.textContent = data.badge;
                    titleEl.innerHTML = data.title;
                    descEl.innerHTML = data.desc;
                    if (cardRole) cardRole.textContent = data.cardRole;
                    if (badgeAvatar) badgeAvatar.textContent = data.avatar;
                    if (badgeName) badgeName.textContent = data.name;
                    if (badgeTitle) badgeTitle.textContent = data.roleTitle;
                    if (chipsEl && Array.isArray(data.chips)) {
                        chipsEl.innerHTML = data.chips.map(chip => `<span class="hero-chip">${chip}</span>`).join('');
                    }
                    titleEl.style.opacity = '1';
                    titleEl.style.transform = 'translateY(0)';
                    descEl.style.opacity = '1';
                }, 180);
            }

            restartTimer();
        }

        function restartTimer() {
            if (stageAutoTimer) clearInterval(stageAutoTimer);
            stageAutoTimer = setInterval(() => {
                switchStage(currentActiveFounder === 'salim' ? 'raed' : 'salim');
            }, 8000);
        }

        // ==========================================
        // وظائف النوافذ التفاعلية (VIP Booking, ROI Calculator, Live Demo)
        // ==========================================
        function openExecutiveBookingModal(advisor = 'stage') {
            const modal = document.getElementById('executiveBookingModal');
            if (!modal) return;
            if (advisor === 'stage') {
                advisor = (typeof currentActiveFounder !== 'undefined' ? currentActiveFounder : 'salim');
            }
            selectBookingAdvisor(advisor);
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeExecutiveBookingModal() {
            const modal = document.getElementById('executiveBookingModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        function selectBookingAdvisor(advisor) {
            const field = document.getElementById('selectedAdvisorField');
            if (field) field.value = advisor;

            const btnSalim = document.getElementById('advisorBtnSalim');
            const btnRaed = document.getElementById('advisorBtnRaed');
            const btnBoth = document.getElementById('advisorBtnBoth');

            if (btnSalim) btnSalim.classList.toggle('active', advisor === 'salim');
            if (btnRaed) btnRaed.classList.toggle('active', advisor === 'raed');
            if (btnBoth) btnBoth.classList.toggle('active', advisor === 'both');
        }

        function submitExecutiveBooking(e) {
            if (e && e.preventDefault) e.preventDefault();
            const advisor = document.getElementById('selectedAdvisorField') ? document.getElementById('selectedAdvisorField').value : 'salim';
            const clientName = document.getElementById('bookingClientName') ? document.getElementById('bookingClientName').value.trim() : '';
            const companyName = document.getElementById('bookingCompanyName') ? document.getElementById('bookingCompanyName').value.trim() : '';
            const phone = document.getElementById('bookingPhone') ? document.getElementById('bookingPhone').value.trim() : '';
            const sessionType = document.getElementById('bookingSessionType') ? document.getElementById('bookingSessionType').value : 'online';
            const preferredDate = document.getElementById('bookingPreferredDate') ? document.getElementById('bookingPreferredDate').value : '';
            const timeSlot = document.getElementById('bookingTimeSlot') ? document.getElementById('bookingTimeSlot').value : 'afternoon';
            const notes = document.getElementById('bookingNotes') ? document.getElementById('bookingNotes').value.trim() : '';

            let advisorName = 'م. محمد سليم عزيزة (CTO)';
            if (advisor === 'raed') advisorName = 'أ. محمد رائد كعكة (CFO)';
            if (advisor === 'both') advisorName = 'كلا الشريكين المؤسسين (جلسة مشتركة سليم & رائد)';

            let sessionLabel = 'اجتماع مرئي مباشر (Google Meet / Teams)';
            if (sessionType === 'phone') sessionLabel = 'اتصال هاتفي مباشر عبر الواتساب';
            if (sessionType === 'creative') sessionLabel = 'استشارة تصميم هوية بصرية / متجر إلكتروني وموقع ويب';
            if (sessionType === 'office') sessionLabel = 'استشارة حضورية بمقر المؤسسة';

            let timeSlotLabel = 'فترة ظهيرة (13:00 - 15:00 CET)';
            if (timeSlot === 'morning') timeSlotLabel = 'فترة صباحية (10:00 - 12:00 CET)';
            if (timeSlot === 'evening') timeSlotLabel = 'فترة مسائية (16:00 - 18:00 CET)';
            if (timeSlot === 'flexible') timeSlotLabel = 'مرن (أقرب موعد متاح لدى المستشار)';

            let msg = `*طلب استشارة تنفيذية VIP - S&R CoreSync*\n` +
                      `━━━━━━━━━━━━━━━━━━━━\n` +
                      `👤 *صاحب القرار:* ${clientName || 'غير محدد'}\n` +
                      `🏢 *الشركة:* ${companyName || 'غير محدد'}\n` +
                      `📞 *رقم الاتصال:* ${phone || 'غير محدد'}\n` +
                      `👔 *المستشار المطلوب:* ${advisorName}\n` +
                      `📅 *نوع الجلسة:* ${sessionLabel}\n` +
                      `🗓️ *التاريخ المقترح:* ${preferredDate || 'أقرب موعد متاح'}\n` +
                      `⏰ *الفترة الزمنية المفضلة:* ${timeSlotLabel}\n`;

            if (notes) {
                msg += `📝 *محاور الاستشارة:* ${notes}\n`;
            }
            msg += `━━━━━━━━━━━━━━━━━━━━\n` +
                   `_تم إرسال الطلب عبر البوابة التنفيذية المباشرة للموقع_`;

            alert('تم تسجيل طلب الموعد بنجاح! سيتم تحويلك الآن إلى واتساب الإدارة التنفيذية المباشرة لتأكيد الموعد وإرسال دعوة التقويم.');
            const whatsappUrl = `https://wa.me/31618111116?text=${encodeURIComponent(msg)}`;
            closeExecutiveBookingModal();
            window.open(whatsappUrl, '_blank');
        }

        let calculatedRoiData = { annualSavings: 19500, hoursSaved: 96, costMonthly: 6500, teamSize: 12, multiplier: '3.8' };

        function openRoiCalculatorModal() {
            const modal = document.getElementById('roiCalculatorModal');
            if (!modal) return;
            updateRoiCalc();
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeRoiCalculatorModal() {
            const modal = document.getElementById('roiCalculatorModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        function updateRoiCalc() {
            const costRange = document.getElementById('roiCostRange');
            const teamRange = document.getElementById('roiTeamRange');
            const systemSelect = document.getElementById('roiSystemLevel');

            if (!costRange || !teamRange || !systemSelect) return;

            const cost = parseInt(costRange.value, 10);
            const team = parseInt(teamRange.value, 10);
            const factor = parseFloat(systemSelect.value);

            const costDisp = document.getElementById('roiCostDisplay');
            const teamDisp = document.getElementById('roiTeamDisplay');
            if (costDisp) costDisp.textContent = `€ ${cost.toLocaleString()}`;
            if (teamDisp) teamDisp.textContent = `${team} موظف`;

            const annualCost = cost * 12;
            const annualSavings = Math.round(annualCost * factor);
            const hoursMonthly = Math.round(team * 16 * factor);
            const efficiencyGain = Math.round(factor * 115);
            const multiplier = (factor * 11.2).toFixed(1);

            calculatedRoiData = { annualSavings, hoursSaved: hoursMonthly, costMonthly: cost, teamSize: team, multiplier };

            const savingsEl = document.getElementById('roiAnnualSavings');
            const hoursEl = document.getElementById('roiHoursSaved');
            const effEl = document.getElementById('roiEfficiency');
            const multiEl = document.getElementById('roiMultiplier');

            if (savingsEl) savingsEl.textContent = `€ ${annualSavings.toLocaleString()}`;
            if (hoursEl) hoursEl.textContent = `${hoursMonthly} ساعة`;
            if (effEl) effEl.textContent = `+ ${efficiencyGain}%`;
            if (multiEl) multiEl.textContent = `${multiplier}x`;
        }

        function sendRoiDirectWhatsApp() {
    const request = 'I used the ROI calculator and would like to discuss the results. Please provide a secure channel before I share business figures.';
    if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
    window.open(`https://wa.me/31618111116?text=${encodeURIComponent(request)}`, '_blank', 'noopener,noreferrer');
}

function sendRoiDirectEmail() {
    const subject = encodeURIComponent('Request to discuss the ROI calculator - S&R CoreSync');
    const body = encodeURIComponent('I used the ROI calculator and would like to discuss the results. Please provide a secure channel before I share business figures.');
    if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
    window.location.href = `mailto:info@sr-coresync.com?subject=${subject}&body=${body}`;
}
function applyRoiToConsultation() {
            closeRoiCalculatorModal();
            openExecutiveBookingModal('both');
            const notesEl = document.getElementById('bookingNotes');
            if (notesEl) {
                notesEl.value = `نتائج حاسبة التوفير ROI التقديرية: تكلفة شهرية €${calculatedRoiData.costMonthly.toLocaleString()}، فريق عمل ${calculatedRoiData.teamSize} موظف، توفير سنوي متوقع €${calculatedRoiData.annualSavings.toLocaleString()}، توفير ${calculatedRoiData.hoursSaved} ساعة شهرياً، عائد ${calculatedRoiData.multiplier}x. نود مناقشة تفاصيل خطة التوفير والأتمتة لشركتنا.`;
            }
        }

        const DEMO_TAB_CONTENTS = {
            erp: {
                title: 'منظومة إدارة الموارد المحاسبية والمالية الذكية (S&R Cloud ERP)',
                desc: 'ربط مالي ومحاسبي شامل متوافق بالكامل مع معايير IFRS والأنظمة الضريبية الأوروبية والخليجية.',
                features: [
                    '✓ فوترة ذكية مؤتمتة متوافقة مع الفاتورة الإلكترونية الأوروبية والخليجية (ZATCA / EU Peppol).',
                    '✓ كشف تدفقات نقدية لحظي (Real-Time Cash Flow) وتقارير أرباح وخسائر تنبؤية.',
                    '✓ إدارة المخزون، الموردين، والمبيعات متعددة العملات مع ترحيل قيود أوتوماتيكي بنسبة خطأ 0%.'
                ],
                metric: 'دقة ترحيل 99.98% • توفير 35+ ساعة عمل إدارية أسبوعياً'
            },
            cloud: {
                title: 'هندسة البنية السحابية وأتمتة الذكاء الاصطناعي (Cloud & AI Core)',
                desc: 'منصات سحابية مرنة وتطبيقات أعمال متطورة تعمل على خوادم فائقة الأمان والسرعة.',
                features: [
                    '✓ وكلاء ذكاء اصطناعي (AI Autonomous Agents) لمعالجة وتحليل الفواتير والمستندات أوتوماتيكياً.',
                    '✓ بنية تحتية سحابية متقدمة مع توافرية 99.9% وزمن استجابة فائق السرعة أقل من 80ms.',
                    '✓ تطبيقات ويب وهواتف ذكية فائقة الأداء بواجهات مستخدم عصرية وسهلة الاستخدام.'
                ],
                metric: 'زمن استجابة < 80ms • أمان مشفر متعدد الطبقات SSL/TLS'
            },
            gov: {
                title: 'الحوكمة الرقمية، الأمان العالي، والامتثال القانوني (Security & Compliance)',
                desc: 'حماية متطورة للبيانات المالية وحوكمة دقيقة للصلاحيات والتدقيق المحاسبي.',
                features: [
                    '✓ نظام إدارة صلاحيات دقيق (Role-Based Access Control) مع سجل تدقيق غير قابل للتلاعب (Audit Logs).',
                    '✓ نسخ احتياطي آلي مشفر على خوادم متعددة المناطق الجغرافية لضمان استمرارية الأعمال.',
                    '✓ تقارير مالية وتدقيق متكاملة وجاهزة للمدققين والمحاسبين القانونيين بضغطة زر.'
                ],
                metric: 'متوافق مع قوانين حماية البيانات العامة GDPR • تدقيق محاسبي معتمد'
            }
        };

        function openLiveDemoQuickModal() {
            const modal = document.getElementById('liveDemoQuickModal');
            if (!modal) return;
            switchDemoModalTab('erp');
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeLiveDemoQuickModal() {
            const modal = document.getElementById('liveDemoQuickModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        function switchDemoModalTab(tabKey) {
            const data = DEMO_TAB_CONTENTS[tabKey];
            if (!data) return;

            const btnErp = document.getElementById('demoTabBtnErp');
            const btnCloud = document.getElementById('demoTabBtnCloud');
            const btnGov = document.getElementById('demoTabBtnGov');
            const contentBox = document.getElementById('demoTabContent');

            if (btnErp) {
                btnErp.classList.toggle('active', tabKey === 'erp');
                btnErp.setAttribute('aria-selected', tabKey === 'erp' ? 'true' : 'false');
            }
            if (btnCloud) {
                btnCloud.classList.toggle('active', tabKey === 'cloud');
                btnCloud.setAttribute('aria-selected', tabKey === 'cloud' ? 'true' : 'false');
            }
            if (btnGov) {
                btnGov.classList.toggle('active', tabKey === 'gov');
                btnGov.setAttribute('aria-selected', tabKey === 'gov' ? 'true' : 'false');
            }

            if (contentBox) {
                contentBox.innerHTML = `
                    <div class="sr-demo-dyn-header">
                        <h4 class="sr-demo-dyn-title">${data.title}</h4>
                        <span class="sr-demo-dyn-badge">جاهز للاختبار</span>
                    </div>
                    <p class="sr-demo-dyn-desc">${data.desc}</p>
                    <ul class="sr-demo-feature-list">
                        ${data.features.map(f => `<li class="sr-demo-feature-item"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg><span>${f}</span></li>`).join('')}
                    </ul>
                    <div class="sr-demo-dyn-metric-box">
                        <span class="sr-demo-dyn-dot"></span>
                        <span class="sr-demo-dyn-metric-text">مؤشر الكفاءة: ${data.metric}</span>
                    </div>
                `;
            }
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeExecutiveBookingModal();
                closeRoiCalculatorModal();
                closeLiveDemoQuickModal();
            }
        });

        window.addEventListener('DOMContentLoaded', () => {
            restartTimer();
        });
    