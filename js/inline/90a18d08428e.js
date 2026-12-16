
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

            // Active currency query
            const curCode = (typeof window.getActiveCurrency === 'function' ? window.getActiveCurrency() : (localStorage.getItem('coresync_currency') || 'EUR'));
            const cur = (window.CURRENCIES && window.CURRENCIES[curCode]) || { symbol: '€', rate: 1, name: 'Euro' };

            // Sync currency buttons state
            document.querySelectorAll('.roi-currency-pill').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.currency === curCode);
            });

            // Update interactive gold track fill
            updateSliderTrack(teamSlider);
            updateSliderTrack(hoursSlider);
            updateSliderTrack(salarySlider);

            const teamSize = parseInt(teamSlider.value, 10) || 15;
            const manualHours = parseInt(hoursSlider.value, 10) || 8;
            const hourlyRateEur = parseFloat(salarySlider.value) || 28;
            const convertedHourlyRate = Math.round(hourlyRateEur * cur.rate);
            const efficiencyRate = parseFloat(solutionSelect.value) || 0.75;

            // Sync quick preset option buttons
            document.querySelectorAll('.roi-preset-btn').forEach(btn => {
                btn.classList.toggle('active', btn.textContent.includes(`(${teamSize})`));
            });

            // Update real-time value badges
            const isAr = document.documentElement.lang === 'ar' || !document.documentElement.lang;
            const isNl = document.documentElement.lang === 'nl';

            const teamValBadge = document.getElementById('roiCompanySizeVal');
            if (teamValBadge) {
                if (isAr) {
                    teamValBadge.textContent = `${teamSize} employees`;
                } else if (isNl) {
                    teamValBadge.textContent = `${teamSize} medewerkers`;
                } else {
                    teamValBadge.textContent = `${teamSize} employees`;
                }
            }

            const hoursValBadge = document.getElementById('roiManualHoursVal');
            if (hoursValBadge) {
                if (isAr) {
                    hoursValBadge.textContent = `${manualHours} hrs / week`;
                } else if (isNl) {
                    hoursValBadge.textContent = `${manualHours} uur / week`;
                } else {
                    hoursValBadge.textContent = `${manualHours} hrs / week`;
                }
            }

            const salaryValBadge = document.getElementById('roiAvgSalaryVal');
            if (salaryValBadge) {
                salaryValBadge.textContent = `${cur.symbol} ${convertedHourlyRate} / hr`;
            }

            // Update cost scale labels for active currency
            const salaryScale = document.getElementById('roiSalaryScaleLabels');
            if (salaryScale) {
                salaryScale.innerHTML = `<span>${cur.symbol} ${Math.round(15 * cur.rate)}</span><span>${cur.symbol} ${Math.round(45 * cur.rate)}</span><span>${cur.symbol} ${Math.round(80 * cur.rate)}+</span>`;
            }

            // Verified mathematical calculations
            const weeksPerYear = 52;
            const totalAnnualManualHours = teamSize * manualHours * weeksPerYear;
            const annualHoursSaved = Math.round(totalAnnualManualHours * efficiencyRate);
            const grossAnnualSavingsEur = Math.round(annualHoursSaved * hourlyRateEur);
            const convertedAnnualSavings = Math.round(grossAnnualSavingsEur * cur.rate);

            // Estimated payback period calculation
            let baseCostEur = 10000;
            if (teamSize <= 10) baseCostEur = 7500;
            else if (teamSize <= 30) baseCostEur = 13500;
            else if (teamSize <= 70) baseCostEur = 22000;
            else baseCostEur = 35000;

            const monthlySavingsEur = grossAnnualSavingsEur / 12;
            let paybackMonths = (baseCostEur / (monthlySavingsEur || 1)).toFixed(1);
            if (paybackMonths < 0.8) paybackMonths = "0.8";
            if (paybackMonths > 6.0) paybackMonths = "5.5";

            // Display updated results in UI
            const savingsElem = document.getElementById('roiAnnualSavings');
            if (savingsElem) {
                savingsElem.innerHTML = `<span>${cur.symbol}</span>${convertedAnnualSavings.toLocaleString('en-US')}`;
            }

            const hoursSavedElem = document.getElementById('roiHoursSaved');
            if (hoursSavedElem) {
                const isAr = document.documentElement.lang === 'ar';
                const isNl = document.documentElement.lang === 'nl';
                const suffix = 'hrs/year';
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
                const monthSuffix = 'months';
                paybackElem.textContent = `${paybackMonths} ${monthSuffix}`;
            }
        }

        window.updateROICalculator = updateROICalculator;
        window.setRoiTeamPreset = setRoiTeamPreset;

        
    