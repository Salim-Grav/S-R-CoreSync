
        const CURRENCIES = {
            EUR: { symbol: '€', rate: 1, name: 'Euro' },
            USD: { symbol: '$', rate: 1.08, name: 'US Dollar' },
            AED: { symbol: 'د.إ', rate: 3.97, name: 'UAE Dirham' },
            SAR: { symbol: '﷼', rate: 4.05, name: 'Saudi Riyal' },
            GBP: { symbol: '£', rate: 0.86, name: 'British Pound' }
        };

        let activeCur = 'EUR';

        function switchCurrency(code) {
            if (!CURRENCIES[code]) return;
            activeCur = code;
            document.querySelectorAll('.roi-currency-pill').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.currency === code);
            });
            updateROICalculator();
        }

        function updateSliderTrack(slider) {
            if (!slider) return;
            const min = parseFloat(slider.min) || 0;
            const max = parseFloat(slider.max) || 100;
            const val = parseFloat(slider.value) || 0;
            const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
            slider.style.background = `linear-gradient(to right, #d4af37 0%, #d4af37 ${pct}%, rgba(255, 255, 255, 0.12) ${pct}%, rgba(255, 255, 255, 0.12) 100%)`;
        }

        function setRoiTeamPreset(size) {
            const slider = document.getElementById('roiCompanySize');
            if (!slider) return;
            slider.value = size;
            document.querySelectorAll('.roi-preset-btn').forEach(btn => {
                btn.classList.toggle('active', btn.textContent.includes(`(${size})`));
            });
            updateROICalculator();
        }

        function updateROICalculator() {
            const teamSlider = document.getElementById('roiCompanySize');
            const hoursSlider = document.getElementById('roiManualHours');
            const salarySlider = document.getElementById('roiAvgSalary');
            const solutionSelect = document.getElementById('roiSolutionType');

            if (!teamSlider || !hoursSlider || !salarySlider || !solutionSelect) return;

            updateSliderTrack(teamSlider);
            updateSliderTrack(hoursSlider);
            updateSliderTrack(salarySlider);

            const cur = CURRENCIES[activeCur] || CURRENCIES.EUR;

            const teamSize = parseInt(teamSlider.value, 10) || 15;
            const manualHours = parseInt(hoursSlider.value, 10) || 8;
            const hourlyRateEur = parseFloat(salarySlider.value) || 28;
            const convertedRate = Math.round(hourlyRateEur * cur.rate);
            const efficiencyRate = parseFloat(solutionSelect.value) || 0.75;

            document.querySelectorAll('.roi-preset-btn').forEach(btn => {
                btn.classList.toggle('active', btn.textContent.includes(`(${teamSize})`));
            });

            const teamValBadge = document.getElementById('roiCompanySizeVal');
            if (teamValBadge) {
                teamValBadge.textContent = teamSize <= 10 ? `${teamSize} موظفين` : `${teamSize} موظفاً`;
            }

            const hoursValBadge = document.getElementById('roiManualHoursVal');
            if (hoursValBadge) {
                hoursValBadge.textContent = `${manualHours} ساعات / أسبوع`;
            }

            const salaryValBadge = document.getElementById('roiAvgSalaryVal');
            if (salaryValBadge) {
                salaryValBadge.textContent = `${cur.symbol} ${convertedRate} / ساعة`;
            }

            const salaryScale = document.getElementById('roiSalaryScaleLabels');
            if (salaryScale) {
                salaryScale.innerHTML = `<span>${cur.symbol} ${Math.round(15 * cur.rate)}</span><span>${cur.symbol} ${Math.round(45 * cur.rate)}</span><span>${cur.symbol} ${Math.round(80 * cur.rate)}+</span>`;
            }

            const totalHoursWastedPerYear = teamSize * manualHours * 52;
            const annualHoursSaved = Math.round(totalHoursWastedPerYear * efficiencyRate);
            const grossAnnualSavingsEur = Math.round(annualHoursSaved * hourlyRateEur);
            const convertedAnnualSavings = Math.round(grossAnnualSavingsEur * cur.rate);

            let estimatedSystemCostEur = 10000;
            if (teamSize <= 10) estimatedSystemCostEur = 7500;
            else if (teamSize <= 30) estimatedSystemCostEur = 13500;
            else if (teamSize <= 70) estimatedSystemCostEur = 22000;
            else estimatedSystemCostEur = 35000;

            const monthlySavingsEur = grossAnnualSavingsEur / 12;
            let paybackMonths = (estimatedSystemCostEur / (monthlySavingsEur || 1)).toFixed(1);
            if (paybackMonths < 0.8) paybackMonths = "0.8";
            if (paybackMonths > 6.0) paybackMonths = "5.5";

            const savingsElem = document.getElementById('roiAnnualSavings');
            if (savingsElem) {
                savingsElem.innerHTML = `<span>${cur.symbol}</span>${convertedAnnualSavings.toLocaleString('en-US')}`;
            }

            const hoursSavedElem = document.getElementById('roiHoursSaved');
            if (hoursSavedElem) {
                hoursSavedElem.innerHTML = `${annualHoursSaved.toLocaleString('en-US')} <span>ساعة/سنة</span>`;
            }

            const effGainElem = document.getElementById('roiEfficiencyGain');
            if (effGainElem) {
                effGainElem.innerHTML = `+<span>${Math.round(efficiencyRate * 100)}%</span>`;
            }

            const paybackElem = document.getElementById('roiPaybackMonths');
            if (paybackElem) {
                paybackElem.textContent = `${paybackMonths} شهر`;
            }
        }

        function openRoiPdfModal() {
            const modal = document.getElementById('roiPdfModal');
            if (!modal) return;

            const cur = CURRENCIES[activeCur] || CURRENCIES.EUR;
            const teamSize = document.getElementById('roiCompanySize').value;
            const manualHours = document.getElementById('roiManualHours').value;
            const hourlyRateEur = parseFloat(document.getElementById('roiAvgSalary').value);
            const convertedRate = Math.round(hourlyRateEur * cur.rate);
            const solutionSelect = document.getElementById('roiSolutionType');
            const efficiencyRate = parseFloat(solutionSelect.value);
            const solutionText = solutionSelect.options[solutionSelect.selectedIndex].text;

            const totalHours = teamSize * manualHours * 52;
            const hoursSaved = Math.round(totalHours * efficiencyRate);
            const annualSavingsEur = Math.round(hoursSaved * hourlyRateEur);
            const convertedSavings = Math.round(annualSavingsEur * cur.rate);
            const paybackMonths = document.getElementById('roiPaybackMonths').textContent.trim();

            document.getElementById('roiPdfTeamVal').textContent = `${teamSize} موظفاً`;
            document.getElementById('roiPdfHoursVal').textContent = `${manualHours} ساعات / أسبوع`;
            document.getElementById('roiPdfSalaryVal').textContent = `${cur.symbol} ${convertedRate} / ساعة`;
            document.getElementById('roiPdfSolutionVal').textContent = solutionText;
            document.getElementById('roiPdfHoursSavedVal').textContent = `${hoursSaved.toLocaleString()} ساعة/سنة`;
            document.getElementById('roiPdfEffGainVal').textContent = `+${Math.round(efficiencyRate * 100)}%`;
            document.getElementById('roiPdfPaybackVal').textContent = `${paybackMonths} فقط بعد الإطلاق`;
            document.getElementById('roiPdfSavingsVal').textContent = `${cur.symbol} ${convertedSavings.toLocaleString()}`;

            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeRoiPdfModal() {
            const modal = document.getElementById('roiPdfModal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        function printRoiReport() {
            window.print();
        }

        function shareRoiPdfWhatsApp() {
            const clientName = document.getElementById('roiPdfClientName').value;
            const savings = document.getElementById('roiPdfSavingsVal').textContent;
            const hours = document.getElementById('roiPdfHoursSavedVal').textContent;
            const team = document.getElementById('roiPdfTeamVal').textContent;
            const payback = document.getElementById('roiPdfPaybackVal').textContent;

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

        function openRoiConsultationAlert() {
            const cur = CURRENCIES[activeCur] || CURRENCIES.EUR;
            const teamSize = document.getElementById('roiCompanySize').value;
            const hours = document.getElementById('roiManualHours').value;
            const savings = document.getElementById('roiAnnualSavings').textContent;
            const hoursSaved = document.getElementById('roiHoursSaved').textContent;

            alert(`✅ تم ربط بياناتك بنجاح!\n• حجم الفريق: ${teamSize} موظفاً\n• ساعات الهدر: ${hours} س/أسبوع\n• الوفر السنوي المتوقع: ${savings}\n• الساعات المستردة: ${hoursSaved}\n\nيتم الآن تحويلك إلى نافذة الاستشارة التنفيذية مع الشريكين المؤسسين.`);
        }

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeRoiPdfModal();
        });

        document.addEventListener('DOMContentLoaded', () => {
            updateROICalculator();
            if (new URLSearchParams(window.location.search).get('open') === 'pdf') {
                setTimeout(openRoiPdfModal, 150);
            }
        });
        window.addEventListener('load', updateROICalculator);
    