
        // ==========================================
        // Subtle Luxury Audio Synthesizer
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
                        // CoreSync System Controller
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(587.33, now); // CoreSync System Controller
                        osc.frequency.exponentialRampToValueAtTime(880, now + 0.18); // CoreSync System Controller
                        gain.gain.setValueAtTime(0.035, now);
                        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now);
                        osc.stop(now + 0.55);
                    } else if (type === 'switch') {
                        // CoreSync System Controller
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
                        // CoreSync System Controller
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
                    // CoreSync System Controller
                }
            }

            return { play };
        })();

        // ==========================================
        // CoreSync System Controller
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
            const fullUrl = new URL('../assets/i18n/en/sr-emblem-gold-luxury-4k.jpg', window.location.href).href;
            LuxuryAudio.play('switch');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(fullUrl).then(() => {
                    const txt = document.getElementById('copyAssetBtnText');
                    if (txt) {
                        const oldText = txt.textContent;
                        txt.textContent = '4K Emblem URL Copied ✓';
                        setTimeout(() => { txt.textContent = oldText; }, 2200);
                    }
                }).catch(() => {
                    prompt('Copy Emblem URL:', fullUrl);
                });
            } else {
                prompt('Copy Emblem URL:', fullUrl);
            }
        }

        // CoreSync System Controller
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeLogoLightbox();
                closeExecutiveBookingModal();
                closeClientPortalModal();
                closeInstallModal();
            }
        });

        // CoreSync System Controller
        document.addEventListener('DOMContentLoaded', () => {
            updateROICalculator();

            document.querySelectorAll('.brand-logo-preview-trigger').forEach(el => {
                el.addEventListener('click', (e) => {
                    openLogoLightbox(e);
                });
            });

            // Optimized 3D Tilt with cached rect and rAF
            const centralBadge = document.getElementById('founderCentralBadge');
            if (centralBadge) {
                let ticking = false;
                let badgeRect = null;

                centralBadge.addEventListener('mouseenter', () => {
                    badgeRect = centralBadge.getBoundingClientRect();
                }, { passive: true });

                centralBadge.addEventListener('mousemove', (e) => {
                    if (!badgeRect) badgeRect = centralBadge.getBoundingClientRect();
                    if (!ticking) {
                        requestAnimationFrame(() => {
                            const x = e.clientX - badgeRect.left;
                            const y = e.clientY - badgeRect.top;
                            const centerX = badgeRect.width / 2;
                            const centerY = badgeRect.height / 2;
                            const rotX = -((y - centerY) / centerY) * 14;
                            const rotY = ((x - centerX) / centerX) * 14;
                            centralBadge.style.transform = `perspective(800px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.06, 1.06, 1.06)`;
                            ticking = false;
                        });
                        ticking = true;
                    }
                }, { passive: true });

                centralBadge.addEventListener('mouseleave', () => {
                    badgeRect = null;
                    centralBadge.style.transform = '';
                });
            }
        });

        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('../sw.js')
                    .then(reg => console.log('S&R CoreSync Service Worker Registered:', reg.scope))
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
                alert('To install the app on your device:\n- Chrome/Edge on Windows: Click the install icon ⊕ in the browser address bar.\n- iPhone / iPad: Tap Share then "Add to Home Screen".\n- Android: Tap menu (⋮) then "Install App".');
            }
        }

        // ==========================================
        // CoreSync System Controller
        // ==========================================
        // ==========================================
        // 1. VIP Executive Consultation Modal (EN)
        // ==========================================
        function openExecutiveBookingModal(advisor = 'salim') {
            const modal = document.getElementById('executiveBookingModal');
            if (!modal) return;
            if (advisor === 'stage') {
                advisor = (typeof currentExecFounderEn !== 'undefined' ? currentExecFounderEn : 'salim');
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
                const solText = solutionSelect && solutionSelect.options[solutionSelect.selectedIndex] ? solutionSelect.options[solutionSelect.selectedIndex].text : 'Full ERP Integration + Accounting Automation';

                const savingsEl = document.getElementById('roiAnnualSavings');
                const savingsVal = savingsEl ? savingsEl.textContent.trim().replace(/\s+/g, ' ') : '';
                const paybackEl = document.getElementById('roiPaybackMonths');
                const paybackVal = paybackEl ? paybackEl.textContent.trim() : '1.5 months';
                const hoursSavedEl = document.getElementById('roiHoursSaved');
                const hoursSavedVal = hoursSavedEl ? hoursSavedEl.textContent.trim().replace(/\s+/g, ' ') : '';

                const notesField = document.getElementById('bookingNotes');
                if (notesField) {
                    notesField.value = `🎯 Smart ROI Feasibility Parameters:\n• Team size: ${team} employees\n• Manual routine hours: ${hours} hrs/week per person\n• Hourly rate: ${cur.symbol} ${rate}/hr\n• Target Architecture: ${solText}\n• Projected Net Annual Savings: ${savingsVal}\n• Reclaimed Hours: ${hoursSavedVal}\n• Payback Timeline: ${paybackVal}\n\nWe would like to discuss implementation priorities directly with both founders (Salim & Raed).`;
                }

                const sessionSelect = document.getElementById('bookingSessionType');
                if (sessionSelect) {
                    sessionSelect.value = 'online';
                    if (typeof togglePackageField === 'function') togglePackageField();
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
                    roiNotice.innerHTML = `<span>✨ ROI feasibility estimates automatically pre-filled <strong>(${savingsVal})</strong> for your roadmap session.</span>`;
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

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('switch');
        }

        function selectAdvisor(type, el) {
            selectBookingAdvisor(type);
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

            let advisorName = 'Eng. Salim Aziza (CTO - Cloud & AI Architecture)';
            if (advisor === 'raed') advisorName = 'Mr. Raed Kaaka (CFO - Financial Systems & ERP)';
            if (advisor === 'both') advisorName = 'Joint Executive Board (Salim & Raed)';

            let sessionLabel = 'Online Video Conference (Google Meet / Teams)';
            if (sessionType === 'phone') sessionLabel = 'Direct WhatsApp Voice Call';
            if (sessionType === 'creative') sessionLabel = 'Visual Identity / Website / E-Commerce Store Request';
            const pkgMap = {
                identity: 'Complete Visual Identity (€590)',
                website: 'High-Performance Luxury Website (€980)',
                store: 'Complete E-Commerce Store (€1,450)',
                bundle: 'All-in-One Digital Growth Bundle (€1,990 instead of €3,020)'
            };
            const pkgEl = document.getElementById('bookingPackage');
            const pkgLabel = (sessionType === 'creative' && pkgEl && pkgMap[pkgEl.value]) ? pkgMap[pkgEl.value] : '';
            if (sessionType === 'office') sessionLabel = 'In-Person Consultation (Netherlands)';

            let timeSlotLabel = 'Afternoon Window (13:00 - 15:00 CET)';
            if (timeSlot === 'morning') timeSlotLabel = 'Morning Window (10:00 - 12:00 CET)';
            if (timeSlot === 'evening') timeSlotLabel = 'Evening Window (16:00 - 18:00 CET)';
            if (timeSlot === 'flexible') timeSlotLabel = 'Flexible (Next Available Executive Slot)';

            let msg = `*VIP Executive Consultation Request - S&R CoreSync*\n` +
                      `━━━━━━━━━━━━━━━━━━━━\n` +
                      `👤 *Decision Maker:* ${clientName || 'Not specified'}\n` +
                      `🏢 *Company:* ${companyName || 'Not specified'}\n` +
                      `📞 *Direct Phone/WhatsApp:* ${phone || 'Not specified'}\n` +
                      `👔 *Requested Advisor:* ${advisorName}\n` +
                      `📅 *Channel:* ${sessionLabel}\n` +
                      (pkgLabel ? `📦 *Target Package:* ${pkgLabel}\n` : '') +
                      `🗓️ *Proposed Date:* ${preferredDate || 'Earliest Available'}\n` +
                      `⏰ *Preferred Time:* ${timeSlotLabel}\n`;

            if (notes) {
                msg += `📝 *Scope / Challenges:* ${notes}\n`;
            }
            msg += `━━━━━━━━━━━━━━━━━━━━\n` +
                   `_Submitted via Official S&R CoreSync Executive Portal_`;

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
                language: 'en',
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

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('open');
            alert('Your consultation request has been submitted! Redirecting you to our executive WhatsApp desk to verify calendar details.');
            const whatsappUrl = `https://wa.me/31618111116?text=${encodeURIComponent(msg)}`;
            closeExecutiveBookingModal();
            window.open(whatsappUrl, '_blank');
        }

        function dispatchVIPBooking(e) {
            submitExecutiveBooking(e);
        }

        // Show / hide the package selector based on consultation type
        function togglePackageField() {
            const typeEl = document.getElementById('bookingSessionType');
            const group = document.getElementById('bookingPackageGroup');
            if (!typeEl || !group) return;
            group.classList.toggle('is-hidden', typeEl.value !== 'creative');
        }

        // ==========================================
        // 2. Interactive ROI Savings Calculator (EN)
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
            bubbleEl.style.left = `calc(${percent}% + (${8 - percent * 0.16}px))`;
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
            if (teamDisp) teamDisp.textContent = `${team} employees`;

            updateSliderBubble(costRange, document.getElementById('roiCostBubble'), `€ ${cost.toLocaleString()}`);
            updateSliderBubble(teamRange, document.getElementById('roiTeamBubble'), `${team} employees`);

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
            if (hoursEl) hoursEl.textContent = `${hoursMonthly} hrs`;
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
                notesEl.value = `Estimated ROI figures: monthly cost €${calculatedRoiData.costMonthly.toLocaleString()}, team of ${calculatedRoiData.teamSize}, projected annual savings €${calculatedRoiData.annualSavings.toLocaleString()}, saving ${calculatedRoiData.hoursSaved} hrs/month with ${calculatedRoiData.multiplier}x ROI. We would like to review the implementation roadmap.`;
            }
        }

        // ==========================================
        // 3. Live Demo Quick Showcase Modal (EN)
        // ==========================================
        function openRoiPdfModal() {
            const modal = document.getElementById('roiPdfModal');
            if (!modal) return;

            let teamSize = 15;
            let manualHours = 8;
            let hourlyRateEur = 28;
            let solutionText = 'Full ERP Integration + Accounting Automation';
            let efficiencyRate = 0.75;
            let paybackMonths = '1.2 months';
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
                solutionText = 'Enterprise Cloud Architecture & Financial ERP';
                paybackMonths = '1.8 months';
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

            if (teamValEl) teamValEl.textContent = `${teamSize} Employees`;
            if (hoursValEl) hoursValEl.textContent = `${manualHours} hrs / week`;
            if (salaryValEl) salaryValEl.textContent = `€ ${hourlyRateEur} / hour`;
            if (solutionValEl) solutionValEl.textContent = solutionText;
            if (hoursSavedValEl) hoursSavedValEl.textContent = `${hoursSaved.toLocaleString()} hrs/year`;
            if (effGainValEl) effGainValEl.textContent = `+${Math.round(efficiencyRate * 100)}%`;
            if (paybackValEl) paybackValEl.textContent = `${paybackMonths} Post-Launch`;
            if (savingsValEl) savingsValEl.textContent = `€ ${annualSavings.toLocaleString()}`;

            if (dateEl) {
                const now = new Date();
                dateEl.textContent = now.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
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
            const clientName = clientNameInput ? clientNameInput.value.trim() : 'Prospective Enterprise Partner';
            const savings = document.getElementById('roiPdfSavingsVal') ? document.getElementById('roiPdfSavingsVal').textContent : '';
            const hours = document.getElementById('roiPdfHoursSavedVal') ? document.getElementById('roiPdfHoursSavedVal').textContent : '';
            const team = document.getElementById('roiPdfTeamVal') ? document.getElementById('roiPdfTeamVal').textContent : '';
            const payback = document.getElementById('roiPdfPaybackVal') ? document.getElementById('roiPdfPaybackVal').textContent : '';

            const msg = `*Executive ROI Feasibility & Savings Assessment - S&R CoreSync*\n` +
                        `━━━━━━━━━━━━━━━━━━━━\n` +
                        `🏢 *Enterprise:* ${clientName}\n` +
                        `👥 *Team Size:* ${team}\n` +
                        `💰 *Net Projected Annual Savings:* ${savings}\n` +
                        `⏱️ *Hours Recovered Annually:* ${hours}\n` +
                        `📈 *Payback Timeline:* ${payback}\n` +
                        `━━━━━━━━━━━━━━━━━━━━\n` +
                        `_Generated via Verified S&R CoreSync Smart ROI Engine_`;

            window.open(`https://wa.me/31618111116?text=${encodeURIComponent(msg)}`, '_blank');
        }

        const DEMO_TAB_CONTENTS_EN = {
            erp: {
                title: 'Intelligent Accounting & Financial ERP Systems (CFO Hub)',
                desc: 'Comprehensive financial integration fully aligned with European (IFRS) and international tax regulations.',
                features: [
                    '✓ Automated smart e-invoicing compliant with European (EU Peppol) & GCC regulations.',
                    '✓ Real-time predictive cash flow monitoring and dynamic balance sheet forecasting.',
                    '✓ Multi-currency inventory, vendor governance, and zero-defect ledger automation.'
                ],
                metric: '99.9% ledger precision • 35+ hours saved weekly per team'
            },
            cloud: {
                title: 'Cloud Systems Architecture & AI Automation (CTO Core)',
                desc: 'Resilient cloud backbones and high-throughput enterprise platforms running on ultra-secure nodes.',
                features: [
                    '✓ Autonomous AI agents for automated document extraction and continuous pipeline processing.',
                    '✓ Resilient multi-region cloud infrastructure with 99.9% uptime and sub-80ms response latency.',
                    '✓ High-performance web applications and enterprise portals with sleek, modern UI/UX.'
                ],
                metric: 'Response latency < 80ms • Multi-layered SSL/TLS hardware encryption'
            },
            gov: {
                title: 'Digital Governance, Security & Regulatory Compliance',
                desc: 'Enterprise data protection, granular permissions, and tamper-proof financial audit trails.',
                features: [
                    '✓ Role-Based Access Control (RBAC) with cryptographic, immutable audit logs.',
                    '✓ Automated geo-redundant backups across European datacenters for business continuity.',
                    '✓ Instant one-click statutory reporting ready for certified external auditors.'
                ],
                metric: '100% GDPR compliant • Certified financial audit readiness'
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
            const data = DEMO_TAB_CONTENTS_EN[tabKey];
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
                        <span class="sandbox-card-pill">Active Sandbox</span>
                    </div>
                    <p class="sandbox-card-desc">${data.desc}</p>
                    <ul class="sr-demo-feature-list">
                        ${data.features.map(f => `<li class="sr-demo-feature-item"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg><span>${f}</span></li>`).join('')}
                    </ul>
                    <div class="sandbox-card-metric-box">
                        <span class="sandbox-card-metric-dot"></span>
                        <span class="sandbox-card-metric-text">Benchmark: ${data.metric}</span>
                    </div>
                `;
            }

            if (typeof LuxuryAudio !== 'undefined') LuxuryAudio.play('switch');
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeExecutiveBookingModal();
                closeRoiCalculatorModal();
                closeLiveDemoQuickModal();
            }
        });

        // ==========================================
        // CoreSync System Controller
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
            alert(`Welcome (${user})!\nEstablishing authenticated tunnel to CoreSync enterprise clusters in Amsterdam.\nRedirecting to your workspace ticketing board.`);
            closeClientPortalModal();
        }

        // CoreSync System Controller
        document.querySelectorAll('video').forEach(v => {
            v.setAttribute('playsinline', '');
            v.playsInline = true;
        });

        // CoreSync System Controller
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
        // ==========================================
        // Executive Solutions Stage Switcher (EN)
        // ==========================================
        const EXEC_STAGE_CONFIG_EN = {
            salim: {
                badge: 'Chief Cloud & AI Architect & CTO • Available for 2026 Enterprise Projects',
                title: 'Intelligent Cloud Systems <span class="exec-gold-accent">&amp; Custom Architecture</span> Leading Your Enterprise',
                desc: 'Nous concevons des systèmes cloud résilients, des plateformes web haute performance et des architectures ERP automatisées qui portent la croissance des entreprises en Europe et au Moyen-Orient.',
                cardRole: 'Chief Technology Officer • Cloud & AI Architecture',
                name: 'Eng. Salim Aziza',
                roleTitle: 'Chief Technology Officer & Cloud Architect',
                avatar: 'S',
                chips: [
                    '✓ Advanced Cloud Architecture',
                    '✓ AI &amp; Process Automation',
                    '✓ High-Performance Platforms'
                ]
            },
            raed: {
                badge: 'Principal Financial & ERP Systems Consultant • CFO • Available for 2026 Projects',
                title: 'Advanced Financial Systems <span class="exec-gold-accent">&amp; Cloud ERP Integration</span> for Enterprises',
                desc: 'Precise fiscal engineering, automated accounting pipelines, and corporate ERP architectures fully compliant with European (IFRS) and GCC regulations.',
                cardRole: 'Executive Financial Consultant • ERP & Governance Partner',
                name: 'Mr. Raed Kaaka',
                roleTitle: 'Principal Financial Systems & ERP Consultant & CFO',
                avatar: 'R',
                chips: [
                    '✓ ERP Architecture & Accounting Governance',
                    '✓ Automated Accounting Pipelines',
                    '✓ European (IFRS) & GCC Compliance'
                ]
            }
        };

        let currentExecFounderEn = 'salim';
        let execStageTimerEn = null;

        function switchExecStage(target) {
            if (target === currentExecFounderEn) return;
            currentExecFounderEn = target;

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

            const data = EXEC_STAGE_CONFIG_EN[target];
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

            restartExecTimerEn();
        }

        function restartExecTimerEn() {
            if (execStageTimerEn) clearInterval(execStageTimerEn);
            execStageTimerEn = setInterval(() => {
                switchExecStage(currentExecFounderEn === 'salim' ? 'raed' : 'salim');
            }, 8000);
        }

        window.addEventListener('DOMContentLoaded', () => {
            restartExecTimerEn();
        });
    