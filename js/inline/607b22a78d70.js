
        // ==========================================
        // مؤثرات صوتية فاخرة وخافتة (Subtle Luxury Audio Synthesizer)
        // ==========================================
        const LuxuryAudio = (function () {
            let audioCtx = null;

            function initContext() {
                if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
                    const AudioCtor = window.AudioContext || window.webkitAudioContext;
                    audioCtx = new AudioCtor();
                }
                if (audioCtx && audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                return audioCtx;
            }

            function play(type = 'open') {
                try {
                    const ctx = initContext();
                    if (!ctx) return;
                    const now = ctx.currentTime;

                    if (type === 'open') {
                        // رنين كريستالي دافئ وفاخر جداً (Chime)
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(587.33, now); // نغمة D5
                        osc.frequency.exponentialRampToValueAtTime(880, now + 0.18); // نغمة A5
                        gain.gain.setValueAtTime(0.035, now);
                        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now);
                        osc.stop(now + 0.55);
                    } else if (type === 'switch') {
                        // نقرة ميكانيكية حريرية ناعمة لتبديل الثيمات
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(340, now);
                        osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
                        gain.gain.setValueAtTime(0.045, now);
                        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now);
                        osc.stop(now + 0.12);
                    } else if (type === 'close') {
                        // نقرة داخستن خافتة
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(420, now);
                        osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
                        gain.gain.setValueAtTime(0.025, now);
                        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now);
                        osc.stop(now + 0.15);
                    }
                } catch (e) {
                    // تجنب أي مقاطعة في حال منع المتصفح للصوت
                }
            }

            return { play };
        })();

        // ==========================================
        // وظائف استعراض الشعار بدقة كاملة (Logo Lightbox)
        // ==========================================
        function openLogoLightbox(e) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            const modal = document.getElementById('brandLogoLightboxModal');
            if (modal) {
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
                LuxuryAudio.play('open');
            }
        }

        function closeLogoLightbox() {
            const modal = document.getElementById('brandLogoLightboxModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                LuxuryAudio.play('close');
            }
        }

        function switchStageTheme(theme, btn) {
            const stage = document.getElementById('srLogoStage');
            if (stage) {
                stage.setAttribute('data-theme', theme);
            }
            document.querySelectorAll('.sr-theme-pill').forEach(p => p.classList.remove('active'));
            if (btn) btn.classList.add('active');
            LuxuryAudio.play('switch');
        }

        function copyLogoAssetPath(btn) {
            const fullUrl = new URL('../assets/sr-badge-official.png', window.location.href).href;
            LuxuryAudio.play('switch');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(fullUrl).then(() => {
                    const txt = document.getElementById('copyAssetBtnText');
                    if (txt) {
                        const oldText = txt.textContent;
                        txt.textContent = 'تم کۆپیکردن رابط الشعار 4K ✓';
                        setTimeout(() => { txt.textContent = oldText; }, 2200);
                    }
                }).catch(() => {
                    prompt('اکۆپیکردن رابط الشعار:', fullUrl);
                });
            } else {
                prompt('اکۆپیکردن رابط الشعار:', fullUrl);
            }
        }

        // ==========================================
        // وظائف نافذة العرض السينمائي المكبر للشريكين المؤسسين (Executive Cinema Lightbox)
        // ==========================================
        const FOUNDER_CINEMA_DATA = {
            salim: {
                name: 'م. محمد سليم عزيزة',
                role: 'المسؤول التقني وهندسة الأنظمة',
                status: 'بث سينمائي مباشر • هندسة النظم والذكاء الاصطناعي',
                bio: 'المطور المسؤول عن بناء وتحديث المنظومات والحلول البرمجية المتكاملة لكبرى الشركات والمؤسسات. نعمل على تقديم بنية رقمية سحابية متقدمة تشمل تطبيقات الهواتف الذكية، المنصات الرقمية السريعة، وأنظمة الذكاء الاصطناعي المخصصة لمساعدة عملائنا على تحقيق أقصى كفاءة تشغيلية.',
                signature: './assets/signature-neon.svg?v=dana_v2',
                contactUrl: 'https://wa.me/31618111116?text=' + encodeURIComponent('مرحباً م. سليم عزيزة، أود مناقشة مشروع برمجيات وحلول سحابية/ذكاء اصطناعي لشركتنا.')
            },
            raed: {
                name: 'أ. رائد كعكة',
                role: 'المدير المالي وشريك مؤسس // CFO',
                status: 'عرض بصري حي عالي الدقة • الأنظمة المحاسبية والـ ERP والضرائب',
                bio: 'متخصص في تصميم وتطوير الأنظمة المحاسبية والمالية للشركات والمؤسسات (ERP)، وإدارة قواعد البيانات ودمج الحلول البرمجية مع الأنظمة والتشريعات المالية لمساعدة الشركات على إدارة حساباتها بدقة وسهولة متناهية وفق أعلى المعايير في هولندا وأوروبا والشرق الأوسط.',
                signature: './assets/signature-neon-raed.svg?v=dana_v2',
                contactUrl: 'https://wa.me/31618111116?text=' + encodeURIComponent('مرحباً أ. رائد كعكة، أود استشارة حول الأنظمة المحاسبية ERP والتشريعات المالية.')
            }
        };

        let currentCinemaFounder = 'salim';

        function openFounderCinema(founder = 'salim') {
            const modal = document.getElementById('founderCinemaModal');
            if (!modal) return;
            currentCinemaFounder = founder;
            applyFounderCinemaData(founder);
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            LuxuryAudio.play('open');

            if (founder === 'salim') {
                const vid = document.getElementById('cinemaVideoSalim');
                if (vid) {
                    vid.currentTime = 0;
                    vid.play().catch(() => {});
                }
            }
        }

        function closeFounderCinema() {
            const modal = document.getElementById('founderCinemaModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                LuxuryAudio.play('close');
                const vid = document.getElementById('cinemaVideoSalim');
                if (vid) {
                    vid.pause();
                }
            }
        }

        function switchFounderCinema(founder) {
            if (founder === currentCinemaFounder) return;
            currentCinemaFounder = founder;
            LuxuryAudio.play('switch');
            applyFounderCinemaData(founder);
        }

        function applyFounderCinemaData(founder) {
            const data = FOUNDER_CINEMA_DATA[founder];
            if (!data) return;

            const nameEl = document.getElementById('cinemaFounderName');
            const roleEl = document.getElementById('cinemaFounderRole');
            const statusEl = document.getElementById('cinemaLiveStatus');
            const bioEl = document.getElementById('cinemaBioText');
            const sigEl = document.getElementById('cinemaSignature');
            const contactBtn = document.getElementById('cinemaContactBtn');

            if (nameEl) nameEl.textContent = data.name;
            if (roleEl) roleEl.textContent = data.role;
            if (statusEl) statusEl.textContent = data.status;
            if (bioEl) bioEl.textContent = data.bio;
            if (sigEl) {
                sigEl.src = data.signature;
                sigEl.alt = data.name;
            }
            if (contactBtn) contactBtn.href = data.contactUrl;

            const btnSalim = document.getElementById('cinemaSwitchSalim');
            const btnRaed = document.getElementById('cinemaSwitchRaed');
            const paneSalim = document.getElementById('cinemaPaneSalim');
            const paneRaed = document.getElementById('cinemaPaneRaed');
            const vid = document.getElementById('cinemaVideoSalim');

            if (vid && !vid.playsInline) {
                vid.playsInline = true;
            }

            if (founder === 'salim') {
                if (btnSalim) btnSalim.classList.add('active');
                if (btnRaed) btnRaed.classList.remove('active');
                if (paneSalim) paneSalim.classList.remove('sr-cinema-pane-hidden');
                if (paneRaed) paneRaed.classList.add('sr-cinema-pane-hidden');
                if (vid) {
                    vid.play().catch(() => {});
                }
            } else {
                if (btnSalim) btnSalim.classList.remove('active');
                if (btnRaed) btnRaed.classList.add('active');
                if (paneSalim) paneSalim.classList.add('sr-cinema-pane-hidden');
                if (paneRaed) paneRaed.classList.remove('sr-cinema-pane-hidden');
                if (vid) {
                    vid.pause();
                }
            }
        }

        function toggleCinemaVideoPlay() {
            const vid = document.getElementById('cinemaVideoSalim');
            const icon = document.getElementById('cinemaPlayIcon');
            if (!vid) return;
            LuxuryAudio.play('switch');
            if (vid.paused) {
                vid.play().catch(() => {});
                if (icon) icon.innerHTML = '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
            } else {
                vid.pause();
                if (icon) icon.innerHTML = '<polygon points="5,3 19,12 5,21"/>';
            }
        }

        function toggleCinemaVideoSound() {
            const vid = document.getElementById('cinemaVideoSalim');
            const icon = document.getElementById('cinemaSoundIcon');
            if (!vid) return;
            LuxuryAudio.play('switch');
            vid.muted = !vid.muted;
            if (icon) {
                if (vid.muted) {
                    icon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
                } else {
                    icon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>';
                }
            }
        }

        let isRaedMotionActive = true;
        function toggleLivingMotion() {
            const img = document.getElementById('cinemaImgRaed');
            if (!img) return;
            LuxuryAudio.play('switch');
            isRaedMotionActive = !isRaedMotionActive;
            img.style.animationPlayState = isRaedMotionActive ? 'running' : 'paused';
        }

        function toggleStageFullscreen() {
            const stage = document.getElementById('cinemaStage');
            if (!stage) return;
            LuxuryAudio.play('switch');
            if (!document.fullscreenElement) {
                if (stage.requestFullscreen) {
                    stage.requestFullscreen();
                } else if (stage.webkitRequestFullscreen) {
                    stage.webkitRequestFullscreen();
                }
            } else {
                if (document.exitFullscreen) {
                    document.exitFullscreen();
                }
            }
        }

        // داخستن النوافذ بزر Esc
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeFounderCinema();
                closeLogoLightbox();
                closeExecutiveBookingModal();
                closeClientPortalModal();
                closeInstallModal();
                if (typeof closeRoiPdfModal === 'function') closeRoiPdfModal();
            }
        });

        // ==========================================
        // محرك حاسبة الجدوى الاستثمارية والوفر المؤسسي (Smart ROI Engine)
        // ==========================================
        function setRoiTeamPreset(size) {
            const slider = document.getElementById('roiCompanySize');
            if (!slider) return;
            slider.value = size;
            document.querySelectorAll('.roi-preset-btn').forEach(btn => {
                btn.classList.toggle('active', btn.textContent.includes(`(${size})`));
            });
            updateROICalculator();
            if (typeof LuxuryAudio !== 'undefined' && LuxuryAudio.play) {
                LuxuryAudio.play('switch');
            }
        }

        function updateSliderTrack(slider) {
            if (!slider) return;
            const min = parseFloat(slider.min) || 0;
            const max = parseFloat(slider.max) || 100;
            const val = parseFloat(slider.value) || 0;
            const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
            slider.style.background = `linear-gradient(to right, #d4af37 0%, #d4af37 ${pct}%, rgba(255, 255, 255, 0.12) ${pct}%, rgba(255, 255, 255, 0.12) 100%)`;
        }

        function updateROICalculator() {
            const teamSlider = document.getElementById('roiCompanySize');
            const hoursSlider = document.getElementById('roiManualHours');
            const salarySlider = document.getElementById('roiAvgSalary');
            const solutionSelect = document.getElementById('roiSolutionType');

            if (!teamSlider || !hoursSlider || !salarySlider || !solutionSelect) return;

            // استعلام العملة النشطة
            const curCode = (typeof window.getActiveCurrency === 'function' ? window.getActiveCurrency() : (localStorage.getItem('coresync_currency') || 'EUR'));
            const cur = (window.CURRENCIES && window.CURRENCIES[curCode]) || { symbol: '€', rate: 1, name: 'Euro' };

            // مزامنة حالة أزرار العملة
            document.querySelectorAll('.roi-currency-pill').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.currency === curCode);
            });

            // تحديث خط السحب الذهبي المتفاعل لكل شريط
            updateSliderTrack(teamSlider);
            updateSliderTrack(hoursSlider);
            updateSliderTrack(salarySlider);

            const teamSize = parseInt(teamSlider.value, 10) || 15;
            const manualHours = parseInt(hoursSlider.value, 10) || 8;
            const hourlyRateEur = parseFloat(salarySlider.value) || 28;
            const convertedHourlyRate = Math.round(hourlyRateEur * cur.rate);
            const efficiencyRate = parseFloat(solutionSelect.value) || 0.75;

            // مزامنة حالة أزرار الخيارات السريعة
            document.querySelectorAll('.roi-preset-btn').forEach(btn => {
                btn.classList.toggle('active', btn.textContent.includes(`(${teamSize})`));
            });

            // تحديث بطاقات القيم اللحظية (Badges)
            const isAr = document.documentElement.lang === 'ar' || !document.documentElement.lang;
            const isNl = document.documentElement.lang === 'nl';

            const teamValBadge = document.getElementById('roiCompanySizeVal');
            if (teamValBadge) {
                if (isAr) {
                    teamValBadge.textContent = teamSize <= 10 ? `${teamSize} موظفين` : `${teamSize} موظفاً`;
                } else if (isNl) {
                    teamValBadge.textContent = `${teamSize} medewerkers`;
                } else {
                    teamValBadge.textContent = `${teamSize} employees`;
                }
            }

            const hoursValBadge = document.getElementById('roiManualHoursVal');
            if (hoursValBadge) {
                if (isAr) {
                    hoursValBadge.textContent = `${manualHours} ساعات / أسبوع`;
                } else if (isNl) {
                    hoursValBadge.textContent = `${manualHours} uur / week`;
                } else {
                    hoursValBadge.textContent = `${manualHours} hrs / week`;
                }
            }

            const salaryValBadge = document.getElementById('roiAvgSalaryVal');
            if (salaryValBadge) {
                salaryValBadge.textContent = isAr ? `${cur.symbol} ${convertedHourlyRate} / ساعة` : (isNl ? `${cur.symbol} ${convertedHourlyRate} / uur` : `${cur.symbol} ${convertedHourlyRate} / hr`);
            }

            // تحديث تدريج شريط التكلفة للعملة المحددة
            const salaryScale = document.getElementById('roiSalaryScaleLabels');
            if (salaryScale) {
                salaryScale.innerHTML = `<span>${cur.symbol} ${Math.round(15 * cur.rate)}</span><span>${cur.symbol} ${Math.round(45 * cur.rate)}</span><span>${cur.symbol} ${Math.round(80 * cur.rate)}+</span>`;
            }

            // الحسابات الرياضية المعتمدة
            const weeksPerYear = 52;
            const totalAnnualManualHours = teamSize * manualHours * weeksPerYear;
            const annualHoursSaved = Math.round(totalAnnualManualHours * efficiencyRate);
            const grossAnnualSavingsEur = Math.round(annualHoursSaved * hourlyRateEur);
            const convertedAnnualSavings = Math.round(grossAnnualSavingsEur * cur.rate);

            // حساب تقديري لفترة استرداد التكلفة (Payback Period)
            let baseCostEur = 10000;
            if (teamSize <= 10) baseCostEur = 7500;
            else if (teamSize <= 30) baseCostEur = 13500;
            else if (teamSize <= 70) baseCostEur = 22000;
            else baseCostEur = 35000;

            const monthlySavingsEur = grossAnnualSavingsEur / 12;
            let paybackMonths = (baseCostEur / (monthlySavingsEur || 1)).toFixed(1);
            if (paybackMonths < 0.8) paybackMonths = "0.8";
            if (paybackMonths > 6.0) paybackMonths = "5.5";

            // عرض النتائج المحدثة في واجهة المستخدم
            const savingsElem = document.getElementById('roiAnnualSavings');
            if (savingsElem) {
                savingsElem.innerHTML = `<span>${cur.symbol}</span>${convertedAnnualSavings.toLocaleString('en-US')}`;
            }

            const hoursSavedElem = document.getElementById('roiHoursSaved');
            if (hoursSavedElem) {
                const isAr = document.documentElement.lang === 'ar';
                const isNl = document.documentElement.lang === 'nl';
                const suffix = isAr ? 'ساعة/سنة' : (isNl ? 'uur/jaar' : 'hrs/year');
                hoursSavedElem.innerHTML = `${annualHoursSaved.toLocaleString('en-US')} <span>${suffix}</span>`;
            }

            const effGainElem = document.getElementById('roiEfficiencyGain');
            if (effGainElem) {
                effGainElem.innerHTML = `+<span>${Math.round(efficiencyRate * 100)}%</span>`;
            }

            const paybackElem = document.getElementById('roiPaybackMonths');
            if (paybackElem) {
                const isAr = document.documentElement.lang === 'ar';
                const isNl = document.documentElement.lang === 'nl';
                const monthSuffix = isAr ? 'شهر' : (isNl ? 'maand' : 'months');
                paybackElem.textContent = `${paybackMonths} ${monthSuffix}`;
            }
        }

        window.updateROICalculator = updateROICalculator;
        window.setRoiTeamPreset = setRoiTeamPreset;

        // تفعيل النقر التلقائي على أي عنصر يحمل كلاس الشعار لفتح المعاينة وتفعيل فيزياء الميلان 3D
        document.addEventListener('DOMContentLoaded', () => {
            updateROICalculator();

            document.querySelectorAll('.brand-logo-preview-trigger').forEach(el => {
                el.addEventListener('click', (e) => {
                    openLogoLightbox(e);
                });
            });

            // 3D Tilt الفيزيائي التفاعلي لشارة الشعار الدوارة
            const centralBadge = document.getElementById('founderCentralBadge');
            if (centralBadge) {
                centralBadge.addEventListener('mousemove', (e) => {
                    const rect = centralBadge.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    const centerX = rect.width / 2;
                    const centerY = rect.height / 2;
                    
                    // حساب زوايا الميلان (بحد أقصى 15 درجة)
                    const rotX = -((y - centerY) / centerY) * 14;
                    const rotY = ((x - centerX) / centerX) * 14;

                    centralBadge.style.transform = `perspective(800px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.06, 1.06, 1.06)`;
                    centralBadge.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
                    centralBadge.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
                });

                centralBadge.addEventListener('mouseleave', () => {
                    centralBadge.style.transform = '';
                    centralBadge.style.removeProperty('--mouse-x');
                    centralBadge.style.removeProperty('--mouse-y');
                });
            }

            // بدء المؤقت التلقائي لمسرح القيادة والحلول
            startExecStageAutoTimer();
        });

        // ==========================================
        // محرك مسرح القيادة التنفيذية وحلول ERP والسحابة
        // ==========================================
        // ==========================================
        // محرك مسرح القيادة التنفيذية وحلول ERP والسحابة
        // ==========================================
        const EXEC_STAGE_CONFIG = {
            salim: {
                badge: 'كبير مهندسي السحابة والذكاء الاصطناعي • متاحون لمشاريع 2026',
                title: 'أنظمة وبرمجيات سحابية <span class="exec-gold-accent">ذكية تقود شركتك</span> نحو القمة',
                desc: 'نبتكر حلولاً برمجية مخصصة، منصات ويب متقدمة، وأتمتة ذكاء اصطناعي لدعم نمو الشركات في أوروبا والشرق الأوسط.',
                cardRole: 'المسؤول التقني • كبير مهندسي السحابة والذكاء الاصطناعي',
                name: 'م. محمد سليم عزيزة',
                roleTitle: 'المسؤول التقني // CTO',
                avatar: 'S',
                chips: [
                    '✓ بنية سحابية متقدمة وآمنة',
                    '✓ حلول ذكاء اصطناعي وأتمتة (AI &amp; Automation)',
                    '✓ تطبيقات ويب ومنصات أعمال فائقة الأداء'
                ]
            },
            raed: {
                badge: 'كبير مستشاري الأنظمة المالية والـ ERP & CFO • متاحون لمشاريع 2026',
                title: 'أنظمة محاسبية متطورة <span class="exec-gold-accent">وتكامل ERP &amp; Cloud</span> شامل',
                desc: 'تكامل مالي دقيق، ربط محاسبي مؤتمت، وتطوير أنظمة إدارة موارد الشركات الممتثلة للأنظمة الأوروبية والخليجية.',
                cardRole: 'المستشار المالي والـ ERP • الشريك التنفيذي',
                name: 'أ. رائد كعكة',
                roleTitle: 'كبير مستشاري الأنظمة المالية والـ ERP & CFO',
                avatar: 'R',
                chips: [
                    '✓ حوكمة وتدقيق محاسبي وأنظمة ERP',
                    '✓ ربط محاسبي مؤتمت (Automated Accounting)',
                    '✓ امتثال مالي كامل للأنظمة الأوروبية والخليجية (IFRS)'
                ]
            }
        };

        let currentExecFounder = 'salim';
        let execStageTimer = null;

        function switchExecStage(target) {
            if (target === currentExecFounder) return;
            currentExecFounder = target;

            const imgSalim = document.getElementById('execVisualImgSalim');
            const imgRaed = document.getElementById('execVisualImgRaed');
            const btnSalim = document.getElementById('execBtnSalim');
            const btnRaed = document.getElementById('execBtnRaed');
            const badgeText = document.getElementById('execStageBadgeText');
            const titleEl = document.getElementById('execStageTitle');
            const descEl = document.getElementById('execStageDesc');
            const cardRole = document.getElementById('execCardRole');
            const chipsEl = document.getElementById('execFocusChips');
            const badgeAvatar = document.getElementById('execVisualBadgeAvatar');
            const badgeName = document.getElementById('execVisualBadgeName');
            const badgeTitle = document.getElementById('execVisualBadgeTitle');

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
                    btnSalim.setAttribute('aria-selected', 'true');
                    btnRaed.classList.remove('active');
                    btnRaed.setAttribute('aria-selected', 'false');
                } else {
                    btnSalim.classList.remove('active');
                    btnSalim.setAttribute('aria-selected', 'false');
                    btnRaed.classList.add('active');
                    btnRaed.setAttribute('aria-selected', 'true');
                }
            }

            const data = EXEC_STAGE_CONFIG[target];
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
                        chipsEl.innerHTML = data.chips.map(chip => `<span class="exec-chip">${chip}</span>`).join('');
                    }
                    titleEl.style.opacity = '1';
                    titleEl.style.transform = 'translateY(0)';
                    descEl.style.opacity = '1';
                }, 180);
            }

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('switch');
            startExecStageAutoTimer();
        }

        function startExecStageAutoTimer() {
            if (execStageTimer) clearInterval(execStageTimer);
            execStageTimer = setInterval(() => {
                switchExecStage(currentExecFounder === 'salim' ? 'raed' : 'salim');
            }, 8000);
        }

        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js')
                    .then(reg => {
                        reg.update();
                        console.log('S&R CoreSync Service Worker Registered:', reg.scope);
                    })
                    .catch(err => console.log('Service Worker Registration error:', err));
            });
        }

        let deferredPrompt;
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            console.log('App ready to install on Windows/Mobile');
        });

        function openInstallModal() {
            document.getElementById('installModal').classList.add('active');
        }

        function closeInstallModal() {
            document.getElementById('installModal').classList.remove('active');
        }

        function triggerPwaInstall() {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                deferredPrompt.userChoice.then((choiceResult) => {
                    if (choiceResult.outcome === 'accepted') {
                        console.log('User accepted app install');
                        closeInstallModal();
                    }
                    deferredPrompt = null;
                });
            } else {
                alert('لتثبيت التطبيق على جهازك:\n- في متصفح Chrome أو Edge على Windows: اضغط على أيقونة التثبيت ⊕ في شريط العنوان أعلى المتصفح.\n- على هواتف iPhone / iPad: اضغط على زر المشاركة ثم "إضافة إلى الشاشة الرئيسية (Add to Home Screen)".\n- على هواتف Android: اضغط على خيارات المتصفح (⋮) ثم "تثبيت التطبيق".');
            }
        }

        // ==========================================
        // 1. نظام حجز استشارات VIP (VIP Executive Booking Modal)
        // ==========================================
        function openExecutiveBookingModal(advisor = 'stage') {
            const modal = document.getElementById('executiveBookingModal');
            if (!modal) return;
            if (advisor === 'stage') {
                advisor = (typeof currentExecFounder !== 'undefined' ? currentExecFounder : 'salim');
            } else if (advisor === 'roi') {
                advisor = 'both';
                const teamSlider = document.getElementById('roiCompanySize');
                const hoursSlider = document.getElementById('roiManualHours');
                const salarySlider = document.getElementById('roiAvgSalary');
                const solutionSelect = document.getElementById('roiSolutionType');

                const curCode = (typeof window.getActiveCurrency === 'function' ? window.getActiveCurrency() : (localStorage.getItem('coresync_currency') || 'EUR'));
                const cur = (window.CURRENCIES && window.CURRENCIES[curCode]) || { symbol: '€', rate: 1 };

                const team = teamSlider ? teamSlider.value : '15';
                const hours = hoursSlider ? hoursSlider.value : '8';
                const rate = salarySlider ? Math.round(parseFloat(salarySlider.value) * cur.rate) : Math.round(28 * cur.rate);
                const solText = solutionSelect && solutionSelect.options[solutionSelect.selectedIndex] ? solutionSelect.options[solutionSelect.selectedIndex].text : 'تكامل ERP وأتمتة محاسبية';

                const savingsEl = document.getElementById('roiAnnualSavings');
                const savingsVal = savingsEl ? savingsEl.textContent.trim().replace(/\s+/g, ' ') : '';
                const paybackEl = document.getElementById('roiPaybackMonths');
                const paybackVal = paybackEl ? paybackEl.textContent.trim() : '1.2 شهر';
                const hoursSavedEl = document.getElementById('roiHoursSaved');
                const hoursSavedVal = hoursSavedEl ? hoursSavedEl.textContent.trim().replace(/\s+/g, ' ') : '';

                const notesField = document.getElementById('bookingNotes');
                if (notesField) {
                    notesField.value = `🎯 بيانات استشارة دراسة الجدوى (Smart ROI Engine):\n• حجم الفريق: ${team} موظفاً\n• ساعات الهدر اليدوي: ${hours} ساعات/أسبوع لكل موظف\n• تكلفة الساعة التقديرية: ${cur.symbol} ${rate}/ساعة\n• الحل المنشود: ${solText}\n• صافي الوفر السنوي المتوقع: ${savingsVal}\n• الساعات المستردة سنوياً: ${hoursSavedVal}\n• فترة استرداد الاستثمار: ${paybackVal}\n\nنود مناقشة تفاصيل وأولويات التنفيذ المالي والتقني مع الشريكين المؤسسين.`;
                }

                const sessionSelect = document.getElementById('bookingSessionType');
                if (sessionSelect) {
                    sessionSelect.value = 'online';
                    togglePackageField();
                }

                let roiNotice = document.getElementById('bookingRoiNotice');
                if (!roiNotice) {
                    roiNotice = document.createElement('div');
                    roiNotice.id = 'bookingRoiNotice';
                    roiNotice.style.cssText = 'background: rgba(var(--sr-gold-rgb, 212, 175, 55), 0.12); border: 1px solid rgba(var(--sr-gold-line-rgb, 216, 178, 94),0.30); border-radius: 10px; padding: 10px 14px; margin-bottom: 16px; font-size: 0.82rem; color: #e6ca9f; display: flex; align-items: center; gap: 8px;';
                    const formGrid = document.querySelector('.sr-exec-form-grid');
                    if (formGrid && formGrid.parentNode) {
                        formGrid.parentNode.insertBefore(roiNotice, formGrid);
                    }
                }
                if (roiNotice) {
                    roiNotice.innerHTML = `<span>✨ تم ربط وتعبئة بيانات دراسة الجدوى التقديرية تلقائياً <strong>(${savingsVal})</strong> لجلسة المراجعة مع الشريكين.</span>`;
                    roiNotice.style.display = 'flex';
                }
            } else {
                const roiNotice = document.getElementById('bookingRoiNotice');
                if (roiNotice) roiNotice.style.display = 'none';
            }
            selectBookingAdvisor(advisor);
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
        }

        function closeExecutiveBookingModal() {
            const modal = document.getElementById('executiveBookingModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('close');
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

            const submitLabel = document.getElementById('bookingSubmitBtnLabel');
            if (submitLabel) {
                if (advisor === 'raed') {
                    submitLabel.textContent = 'إرسال الطلب لواتساب أ. رائد كعكة الشخصي (+31 6 1811 1116)';
                } else if (advisor === 'salim') {
                    submitLabel.textContent = 'إرسال الطلب لواتساب م. سليم عزيزة الشخصي (+31 6 1811 1116)';
                } else {
                    submitLabel.textContent = 'تأكيد وإرسال طلب جلسة الـ VIP عبر الواتساب المباشر';
                }
            }

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('switch');
        }

        function selectAdvisor(type, el) {
            selectBookingAdvisor(type);
        }

        function submitExecutiveBooking(e, channel = 'whatsapp') {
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
            if (advisor === 'raed') advisorName = 'أ. رائد كعكة (CFO)';
            if (advisor === 'both') advisorName = 'كلا الشريكين المؤسسين (جلسة مشتركة سليم & رائد)';

            let sessionLabel = 'اجتماع مرئي مباشر (Google Meet / Teams)';
            if (sessionType === 'phone') sessionLabel = 'اتصال هاتفي مباشر عبر الواتساب';
            if (sessionType === 'creative') sessionLabel = 'استشارة تصميم هوية بصرية / متجر إلكتروني وموقع ويب';

            const pkgMap = {
                identity: 'باقة الهوية البصرية المتكاملة (€590)',
                website: 'باقة المواقع الفاخرة عالية الأداء (€980)',
                store: 'باقة المتاجر الرقمية المتكاملة (€1,450)',
                bundle: 'باقة الانطلاق الرقمي الشاملة (€1,990 بدلاً من €3,020)'
            };
            const pkgEl = document.getElementById('bookingPackage');
            const pkgLabel = (sessionType === 'creative' && pkgEl && pkgMap[pkgEl.value]) ? pkgMap[pkgEl.value] : '';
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
                      (pkgLabel ? `📦 *الباقة المستهدفة:* ${pkgLabel}\n` : '') +
                      `🗓️ *مێژوو المقترح:* ${preferredDate || 'أقرب موعد متاح'}\n` +
                      `⏰ *الفترة الزمنية المفضلة:* ${timeSlotLabel}\n`;

            if (notes) {
                msg += `📝 *محاور الاستشارة:* ${notes}\n`;
            }
            msg += `━━━━━━━━━━━━━━━━━━━━\n` +
                   `_تم إرسال الطلب عبر البوابة التنفيذية المباشرة للموقع_`;

            // 🚀 Webhook Lead Dispatcher: Relay lead to Make.com / Google Sheets / Local Ledger
            const leadPayload = {
                clientName: clientName || '',
                companyName: companyName || '',
                phone: phone || '',
                advisor: advisor || 'salim',
                advisorName: advisorName,
                sessionType: sessionType || 'online',
                sessionLabel: sessionLabel,
                package: (pkgEl && pkgEl.value) || '',
                packageLabel: pkgLabel || '',
                preferredDate: preferredDate || '',
                timeSlot: timeSlot || 'afternoon',
                timeSlotLabel: timeSlotLabel,
                notes: notes || '',
                language: 'ar',
                channel: channel,
                sourceUrl: window.location.href
            };

            if (typeof SRLeadDispatcher !== 'undefined' && SRLeadDispatcher.dispatch) {
                SRLeadDispatcher.dispatch(leadPayload);
            } else {
                try {
                    const leads = JSON.parse(localStorage.getItem('sr_leads_vault') || '[]');
                    leads.unshift(Object.assign({ timestamp: new Date().toISOString(), leadId: 'LEAD-SR-' + Date.now() }, leadPayload));
                    localStorage.setItem('sr_leads_vault', JSON.stringify(leads.slice(0, 100)));
                    const leadEndpoint = (typeof window !== 'undefined' && window.SR_LEAD_ENDPOINT) || 'https://api.sr-coresync.com/lead';
                    fetch(leadEndpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(leadPayload)
                    }).catch((err) => console.error('[LeadCapture] Dispatch failed:', err));
                } catch(err) {}
            }

            // التوجيه الذكي: إذا كان رائد (أو استشارة محاسبية/مالية) -> رقم رائد الشخصي (31618111116)
            // وإذا كان سليم (أو أنظمة وبرمجيات) -> رقم سليم الشخصي (31618111116)
            let targetPhone = '31618111116';
            if (advisor === 'raed' || (notes && /محاسب|ضريب|مالي|btw|vat|فواتير|جدوى/i.test(notes))) {
                targetPhone = '31618111116';
            } else if (advisor === 'salim') {
                targetPhone = '31618111116';
            } else {
                targetPhone = /محاسب|ضريب|مالي/i.test(notes) ? '31618111116' : '31618111116';
            }

            if (channel === 'email') {
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
                const subject = encodeURIComponent(`طلب استشارة تنفيذية VIP - ${clientName || 'عميل'} [${advisorName}]`);
                const body = encodeURIComponent(msg.replace(/\*/g, ''));
                alert('تم تسجيل طلب الموعد وأرشفته بنجاح! سيتم فتح بريدك الإلكتروني الآن لإرسال التفاصيل مباشرة إلى إدارة الشركة (info@sr-coresync.com).');
                closeExecutiveBookingModal();
                window.location.href = `mailto:info@sr-coresync.com?subject=${subject}&body=${body}`;
                return;
            }

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
            alert(`تم تسجيل طلب الموعد بنجاح! سيتم تحويلك الآن إلى واتساب ${advisor === 'raed' ? 'أ. رائد كعكة الشخصي (+31 6 1811 1116)' : (advisor === 'salim' ? 'م. سليم عزيزة الشخصي (+31 6 1811 1116)' : 'الإدارة التنفيذية')} لتأكيد الموعد.`);
            const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(msg)}`;
            closeExecutiveBookingModal();
            window.open(whatsappUrl, '_blank');
        }

        function dispatchVIPBooking(e) {
            submitExecutiveBooking(e);
        }

        // إظهار / إخفاء حقل الباقة حسب نوع الاستشارة
        function togglePackageField() {
            const typeEl = document.getElementById('bookingSessionType');
            const group = document.getElementById('bookingPackageGroup');
            if (!typeEl || !group) return;
            group.classList.toggle('is-hidden', typeEl.value !== 'creative');
        }

        // ==========================================
        // 2. حاسبة التوفير والعائد الاستثماري (Interactive ROI Calculator)
        // ==========================================
        let calculatedRoiData = { annualSavings: 19500, hoursSaved: 96, costMonthly: 6500, teamSize: 12, multiplier: '3.8' };

        function openRoiCalculatorModal() {
            const modal = document.getElementById('roiCalculatorModal');
            if (!modal) return;
            updateRoiCalc();
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
        }

        function closeRoiCalculatorModal() {
            const modal = document.getElementById('roiCalculatorModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('close');
            }
        }

        function updateSliderBubble(rangeEl, bubbleEl, valueText) {
            if (!rangeEl || !bubbleEl) return;
            const min = parseFloat(rangeEl.min) || 0;
            const max = parseFloat(rangeEl.max) || 100;
            const val = parseFloat(rangeEl.value);
            const percent = Math.min(Math.max(((val - min) / (max - min)) * 100, 0), 100);
            const isRTL = document.documentElement.getAttribute('dir') === 'rtl';
            if (isRTL) {
                bubbleEl.style.right = `calc(${percent}% + (${8 - percent * 0.16}px))`;
                bubbleEl.style.left = 'auto';
            } else {
                bubbleEl.style.left = `calc(${percent}% + (${8 - percent * 0.16}px))`;
                bubbleEl.style.right = 'auto';
            }
            bubbleEl.textContent = valueText;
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

            updateSliderBubble(costRange, document.getElementById('roiCostBubble'), `€ ${cost.toLocaleString()}`);
            updateSliderBubble(teamRange, document.getElementById('roiTeamBubble'), `${team} موظف`);

            // الحسابات الذكية
            const annualCost = cost * 12;
            const annualSavings = Math.round(annualCost * factor);
            const hoursMonthly = Math.round(team * 16 * factor);
            const efficiencyGain = Math.round(factor * 115);
            const multiplier = (factor * 11.2).toFixed(1);

            calculatedRoiData = {
                annualSavings,
                hoursSaved: hoursMonthly,
                costMonthly: cost,
                teamSize: team,
                multiplier
            };

            const savingsEl = document.getElementById('roiModalAnnualSavings') || document.getElementById('roiAnnualSavings');
            const hoursEl = document.getElementById('roiModalHoursSaved') || document.getElementById('roiHoursSaved');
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

        // ==========================================
        // 3. نافذة العرض الحي السريع للنظام (Live Demo Quick Showcase Modal)
        // ==========================================
        function openRoiPdfModal() {
            const modal = document.getElementById('roiPdfModal');
            if (!modal) return;

            let teamSize = 15;
            let manualHours = 8;
            let hourlyRateEur = 28;
            let solutionText = 'تكامل ERP كامل + أتمتة محاسبية';
            let efficiencyRate = 0.75;
            let paybackMonths = '1.2 شهر';
            let annualSavings = 131040;
            let hoursSaved = 4680;

            const teamSlider = document.getElementById('roiCompanySize');
            const hoursSlider = document.getElementById('roiManualHours');
            const salarySlider = document.getElementById('roiAvgSalary');
            const solutionSelect = document.getElementById('roiSolutionType');

            if (teamSlider && hoursSlider && salarySlider && solutionSelect) {
                teamSize = parseInt(teamSlider.value, 10) || 15;
                manualHours = parseInt(hoursSlider.value, 10) || 8;
                hourlyRateEur = parseFloat(salarySlider.value) || 28;
                efficiencyRate = parseFloat(solutionSelect.value) || 0.75;
                solutionText = solutionSelect.options[solutionSelect.selectedIndex].text;
                const totalHours = teamSize * manualHours * 52;
                hoursSaved = Math.round(totalHours * efficiencyRate);
                annualSavings = Math.round(hoursSaved * hourlyRateEur);
                const paybackElem = document.getElementById('roiPaybackMonths');
                if (paybackElem) paybackMonths = paybackElem.textContent.trim();
            } else if (typeof calculatedRoiData !== 'undefined' && calculatedRoiData) {
                teamSize = calculatedRoiData.teamSize || 12;
                annualSavings = calculatedRoiData.annualSavings || 19500;
                hoursSaved = (calculatedRoiData.hoursSaved || 96) * 12;
                solutionText = 'أتمتة سحابية وحلول ERP مؤسسية متكاملة';
                paybackMonths = '1.8 شهر';
            }

            const teamValEl = document.getElementById('roiPdfTeamVal');
            const hoursValEl = document.getElementById('roiPdfHoursVal');
            const salaryValEl = document.getElementById('roiPdfSalaryVal');
            const solutionValEl = document.getElementById('roiPdfSolutionVal');
            const hoursSavedValEl = document.getElementById('roiPdfHoursSavedVal');
            const effGainValEl = document.getElementById('roiPdfEffGainVal');
            const paybackValEl = document.getElementById('roiPdfPaybackVal');
            const savingsValEl = document.getElementById('roiPdfSavingsVal');
            const dateEl = document.getElementById('roiPdfDate');
            const refEl = document.getElementById('roiPdfRef');

            if (teamValEl) teamValEl.textContent = `${teamSize} موظفاً`;
            if (hoursValEl) hoursValEl.textContent = `${manualHours} ساعات / أسبوع`;
            if (salaryValEl) salaryValEl.textContent = `€ ${hourlyRateEur} / ساعة`;
            if (solutionValEl) solutionValEl.textContent = solutionText;
            if (hoursSavedValEl) hoursSavedValEl.textContent = `${hoursSaved.toLocaleString()} ساعة/سنة`;
            if (effGainValEl) effGainValEl.textContent = `+${Math.round(efficiencyRate * 100)}%`;
            if (paybackValEl) paybackValEl.textContent = `${paybackMonths} فقط بعد الإطلاق`;
            if (savingsValEl) savingsValEl.textContent = `€ ${annualSavings.toLocaleString()}`;

            if (dateEl) {
                const now = new Date();
                dateEl.textContent = now.toLocaleDateString('ar-NL', { year: 'numeric', month: 'long', day: 'numeric' });
            }
            if (refEl) {
                refEl.textContent = 'REF-CS-ROI-2026-' + Math.floor(1000 + Math.random() * 9000);
            }

            if (typeof closeRoiCalculatorModal === 'function') {
                closeRoiCalculatorModal();
            }

            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
        }

        function closeRoiPdfModal() {
            const modal = document.getElementById('roiPdfModal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('close');
            }
        }

        window.printRoiReport = function() {
            window.print();
        };

        function shareRoiPdfWhatsApp() {
            const clientNameInput = document.getElementById('roiPdfClientName');
            const clientName = clientNameInput ? clientNameInput.value.trim() : 'المؤسسة المستهدفة';
            const savings = document.getElementById('roiPdfSavingsVal') ? document.getElementById('roiPdfSavingsVal').textContent : '';
            const hours = document.getElementById('roiPdfHoursSavedVal') ? document.getElementById('roiPdfHoursSavedVal').textContent : '';
            const team = document.getElementById('roiPdfTeamVal') ? document.getElementById('roiPdfTeamVal').textContent : '';
            const payback = document.getElementById('roiPdfPaybackVal') ? document.getElementById('roiPdfPaybackVal').textContent : '';

            const msg = `*تقرير دراسة الجدوى الاستثمارية والوفر السنوي - S&R CoreSync*\n` +
                        `━━━━━━━━━━━━━━━━━━━━\n` +
                        `🏢 *الشركة:* ${clientName}\n` +
                        `👥 *حجم الفريق:* ${team}\n` +
                        `💰 *صافي الوفر المالي السنوي المتوقع:* ${savings}\n` +
                        `⏱️ *الساعات المستردة سنوياً:* ${hours}\n` +
                        `📈 *فترة استرداد رأس المال:* ${payback}\n` +
                        `━━━━━━━━━━━━━━━━━━━━\n` +
                        `_تم استخراج التقرير عبر Smart ROI Engine المعتمد لشركة S&R CoreSync_`;

            window.open(`https://wa.me/31618111116?text=${encodeURIComponent(msg)}`, '_blank');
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
                metric: 'دقة ترحيل 99.9% • توفير 35+ ساعة عمل إدارية أسبوعياً'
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
                    '✓ کۆپیکردن احتياطي آلي مشفر على خوادم متعددة المناطق الجغرافية لضمان استمرارية کارەکان.',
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
            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
        }

        function closeLiveDemoQuickModal() {
            const modal = document.getElementById('liveDemoQuickModal');
            if (modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('close');
            }
        }

        function switchDemoModalTab(tabKey) {
            const data = DEMO_TAB_CONTENTS[tabKey];
            if (!data) return;

            const btnErp = document.getElementById('demoTabBtnErp');
            const btnCloud = document.getElementById('demoTabBtnCloud');
            const btnGov = document.getElementById('demoTabBtnGov');
            const contentBox = document.getElementById('demoTabContent');

            if (btnErp) btnErp.classList.toggle('active', tabKey === 'erp');
            if (btnCloud) btnCloud.classList.toggle('active', tabKey === 'cloud');
            if (btnGov) btnGov.classList.toggle('active', tabKey === 'gov');

            if (contentBox) {
                contentBox.innerHTML = `
                    <div class="sandbox-card-header">
                        <h4 class="sandbox-card-title">${data.title}</h4>
                        <span class="sandbox-card-pill">جاهز للاختبار</span>
                    </div>
                    <p class="sandbox-card-desc">${data.desc}</p>
                    <ul class="sr-demo-feature-list">
                        ${data.features.map(f => `<li class="sr-demo-feature-item"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg><span>${f}</span></li>`).join('')}
                    </ul>
                    <div class="sandbox-card-metric-box">
                        <span class="sandbox-card-metric-dot"></span>
                        <span class="sandbox-card-metric-text">مؤشر الكفاءة: ${data.metric}</span>
                    </div>
                `;
            }

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('switch');
        }

        // ربط مفتاح Escape لداخستن أي نافذة نشطة
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeExecutiveBookingModal();
                closeRoiCalculatorModal();
                closeLiveDemoQuickModal();
            }
        });

        // ==========================================
        // 3. إدارة نافذة بوابة العملاء (Client Portal Hub)
        // ==========================================
        function openClientPortalModal() {
            const modal = document.getElementById('clientPortalModal');
            if (modal) {
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
            }
        }

        function closeClientPortalModal() {
            const modal = document.getElementById('clientPortalModal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
                if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('close');
            }
        }

        function simulatePortalLogin() {
            const user = document.getElementById('portalUser').value;
            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
            alert(`مرحباً بك (${user})!\nجارٍ تجهيز الاتصال الآمن مع خوادم CoreSync السحابية في أمستردام.\nسيتم تفعيل الرابط المباشر للوحة التذاكر المؤسسية الخاصة بحسابك.`);
            closeClientPortalModal();
        }

        // ضمان تشغيل الفيديو بسلاسة على iOS Safari دون تحذيرات المعايير
        document.querySelectorAll('video').forEach(v => {
            v.setAttribute('playsinline', '');
            v.playsInline = true;
        });

        // داخستن قائمة اللغات تلقائياً عند النقر خارجها
        document.addEventListener('click', (e) => {
            document.querySelectorAll('.header-language').forEach(el => {
                if (el.hasAttribute('open') && !el.contains(e.target)) {
                    el.removeAttribute('open');
                }
            });
        });
    
        // 1. Video Resource Management - Pause offscreen videos to maximize scroll FPS
        const videoObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const vid = entry.target;
                if (entry.isIntersecting) {
                    if (vid.paused) vid.play().catch(() => {});
                } else {
                    if (!vid.paused) vid.pause();
                }
            });
        }, { threshold: 0.15 });

        document.querySelectorAll('video').forEach(vid => {
            vid.setAttribute('playsinline', '');
            vid.playsInline = true;
            videoObserver.observe(vid);
        });

        // 2. Silky smooth paragraph & section navigation with sticky header offset
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', function(e) {
                const hash = this.getAttribute('href');
                if (!hash || hash === '#' || hash === '#!' || hash.startsWith('#javascript')) return;
                const target = document.querySelector(hash);
                if (target) {
                    e.preventDefault();
                    const headerOffset = 75;
                    const top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset;
                    window.scrollTo({
                        top: Math.max(0, top),
                        behavior: 'smooth'
                    });
                    if (history.pushState) {
                        history.pushState(null, null, hash);
                    }
                }
            });
        });
        
    