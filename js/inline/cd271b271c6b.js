
        document.addEventListener('DOMContentLoaded', () => {

            // ── State ──
            const state = {
                platforms: [{ key: 'civicsync', nameAr: 'CivicSync™ — منظومة الجاليات', nameEn: 'CivicSync™ Community OS', base: 2400 }],
                tier: 'starter',
                tierMultiplier: 1.0,
                tierLabel: 'Starter',
                seats: 5,
                seatCost: 60,
                deploy: 'saas',
                deployFee: 0,
                deployLabel: 'SaaS Cloud',
                addons: [
                    { name: 'محرك الذكاء الاصطناعي (AI Engine)', fee: 850 },
                    { name: 'بوابات دفع أوروبية (iDEAL + Stripe)', fee: 450 }
                ],
                support: 'standard',
                supportFee: 0,
                supportLabel: 'Standard',
                currency: 'EUR',
                exchange: { EUR: 1, SAR: 4.12, USD: 1.08, GBP: 0.86 },
                symbols: { EUR: '€', SAR: 'ر.س', USD: '$', GBP: '£' }
            };

            // ── Ref Code Generator ──
            function genRef() {
                const num = Math.floor(1000 + Math.random() * 9000);
                return `WL-LIC-2026-${num}`;
            }
            const refCode = genRef();
            document.getElementById('wlRefCode').textContent = refCode;

            // ── Calculate ──
            function calculate() {
                const sym = state.symbols[state.currency];
                const rate = state.exchange[state.currency];

                // Base: sum of selected platforms * tier multiplier
                let platformsTotal = state.platforms.reduce((s, p) => s + p.base, 0);
                let tiered = platformsTotal * state.tierMultiplier;

                // Seats cost (per-seat pricing)
                let seatsTotal = state.seats * state.seatCost;

                // Addons total
                let addonsTotal = state.addons.reduce((s, a) => s + a.fee, 0);

                // Deploy fee
                let deployTotal = state.deployFee;

                // Support fee
                let supportTotal = state.supportFee;

                // Grand total in EUR
                let grandEUR = tiered + seatsTotal + addonsTotal + deployTotal + supportTotal;
                let converted = Math.round(grandEUR * rate);

                // === Update UI ===
                document.getElementById('wlTotalDisplay').textContent = `${sym}${converted.toLocaleString()}`;

                // KPIs
                const roiBase = Math.round(180 + (state.platforms.length * 60) + (state.seats * 4));
                document.getElementById('wlRoiVal').textContent = `+${roiBase}%`;

                const perSeat = state.seats > 0 ? Math.round((grandEUR / state.seats) * rate) : 0;
                document.getElementById('wlPerSeatVal').textContent = `${sym}${perSeat.toLocaleString()}`;

                document.getElementById('wlPlatCountVal').textContent = state.platforms.length;
                document.getElementById('wlSeatsKpi').textContent = state.seats;

                // Selected pills
                const pillsEl = document.getElementById('wlSelectedPills');
                pillsEl.innerHTML = '';
                const icons = { civicsync: '🌐', healthbridge: '🏥', omnibakery: '🥖' };
                state.platforms.forEach(p => {
                    const pill = document.createElement('span');
                    pill.className = 'wl-sel-pill';
                    pill.textContent = `${icons[p.key] || '📦'} ${p.nameAr.split('—')[0].trim()}`;
                    pillsEl.appendChild(pill);
                });

                if (state.platforms.length === 0) {
                    pillsEl.innerHTML = '<span style="font-size:0.74rem;color:rgba(255,255,255,0.4);">لم يتم اختيار أي منصة بعد</span>';
                }

                // Breakdown
                const list = document.getElementById('wlBreakdownList');
                list.innerHTML = '';

                state.platforms.forEach(p => {
                    const row = document.createElement('div');
                    row.className = 'wl-item-row';
                    const val = Math.round(p.base * state.tierMultiplier * rate);
                    row.innerHTML = `<span>${p.nameAr.split('—')[0].trim()} (${state.tierLabel})</span><span>${sym}${val.toLocaleString()}</span>`;
                    list.appendChild(row);
                });

                if (seatsTotal > 0) {
                    const rowSeats = document.createElement('div');
                    rowSeats.className = 'wl-item-row';
                    rowSeats.innerHTML = `<span>مقاعد المستخدمين (${state.seats} × ${sym}${Math.round(state.seatCost * rate)})</span><span>${sym}${Math.round(seatsTotal * rate).toLocaleString()}</span>`;
                    list.appendChild(rowSeats);
                }

                state.addons.forEach(a => {
                    const row = document.createElement('div');
                    row.className = 'wl-item-row';
                    row.innerHTML = `<span>+ ${a.name}</span><span>+${sym}${Math.round(a.fee * rate).toLocaleString()}</span>`;
                    list.appendChild(row);
                });

                if (deployTotal > 0) {
                    const rowDeploy = document.createElement('div');
                    rowDeploy.className = 'wl-item-row';
                    rowDeploy.innerHTML = `<span>نشر ${state.deployLabel}</span><span>+${sym}${Math.round(deployTotal * rate).toLocaleString()}</span>`;
                    list.appendChild(rowDeploy);
                }

                if (supportTotal > 0) {
                    const rowSupport = document.createElement('div');
                    rowSupport.className = 'wl-item-row';
                    rowSupport.innerHTML = `<span>دعم ${state.supportLabel}</span><span>+${sym}${Math.round(supportTotal * rate).toLocaleString()}</span>`;
                    list.appendChild(rowSupport);
                }

                return { grandEUR, converted, sym, rate };
            }

            // ── Platform Selection (Multi-select) ──
            document.querySelectorAll('.wl-platform-card').forEach(card => {
                card.addEventListener('click', () => {
                    card.classList.toggle('selected');

                    // Rebuild platforms array
                    state.platforms = [];
                    document.querySelectorAll('.wl-platform-card.selected').forEach(c => {
                        state.platforms.push({
                            key: c.dataset.platform,
                            nameAr: c.dataset.nameAr,
                            nameEn: c.dataset.nameEn,
                            base: parseInt(c.dataset.base, 10)
                        });
                    });

                    calculate();
                });
            });

            // ── Tier Selection ──
            document.querySelectorAll('.wl-tier-card').forEach(card => {
                card.addEventListener('click', () => {
                    document.querySelectorAll('.wl-tier-card').forEach(c => c.classList.remove('active'));
                    card.classList.add('active');
                    state.tier = card.dataset.tier;
                    state.tierMultiplier = parseFloat(card.dataset.multiplier);
                    state.tierLabel = card.querySelector('.wl-tier-name').textContent.trim();
                    calculate();
                });
            });

            // ── Seats Slider ──
            const slider = document.getElementById('seatsSlider');
            const seatsDisp = document.getElementById('seatsDisplay');
            slider.addEventListener('input', () => {
                state.seats = parseInt(slider.value, 10);
                seatsDisp.textContent = state.seats;
                calculate();
            });

            // ── Deployment ──
            document.querySelectorAll('.wl-deploy-card').forEach(card => {
                card.addEventListener('click', () => {
                    document.querySelectorAll('.wl-deploy-card').forEach(c => c.classList.remove('active'));
                    card.classList.add('active');
                    state.deploy = card.dataset.deploy;
                    state.deployFee = parseInt(card.dataset.fee, 10);
                    state.deployLabel = card.querySelector('.wl-deploy-name').textContent.trim();
                    calculate();
                });
            });

            // ── Module Toggles ──
            document.querySelectorAll('.wl-module-box').forEach(box => {
                const chk = box.querySelector('.wl-module-chk');
                chk.addEventListener('change', () => {
                    box.classList.toggle('checked', chk.checked);

                    state.addons = [];
                    document.querySelectorAll('.wl-module-chk:checked').forEach(c => {
                        state.addons.push({ name: c.dataset.name, fee: parseInt(c.dataset.fee, 10) });
                    });
                    calculate();
                });
            });

            // ── Support Tier ──
            document.querySelectorAll('.wl-support-card').forEach(card => {
                card.addEventListener('click', () => {
                    document.querySelectorAll('.wl-support-card').forEach(c => c.classList.remove('active'));
                    card.classList.add('active');
                    state.support = card.dataset.support;
                    state.supportFee = parseInt(card.dataset.fee, 10);
                    state.supportLabel = card.querySelector('.wl-support-name').textContent.trim();
                    calculate();
                });
            });

            // ── Currency Switches ──
            document.querySelectorAll('.wl-curr-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.wl-curr-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    state.currency = btn.dataset.curr;
                    calculate();
                });
            });

            // ── Open Quote Modal ──
            document.getElementById('btnOpenWlQuote').addEventListener('click', () => {
                const res = calculate();
                const org = document.getElementById('wlClientOrg').value || 'المؤسسة / الشركة الموقرة';
                const person = document.getElementById('wlClientContact').value || 'المدير المسؤول';

                document.getElementById('sheetWlRef').textContent = refCode;
                document.getElementById('sheetWlOrg').textContent = org;
                document.getElementById('sheetWlPerson').textContent = `عناية: ${person}`;

                // Date
                const now = new Date();
                const dateStr = now.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
                document.getElementById('sheetWlDate').textContent = `التاريخ: ${dateStr}`;

                // Table body
                const tbody = document.getElementById('sheetWlBody');
                tbody.innerHTML = '';

                // Platform rows
                state.platforms.forEach(p => {
                    const unitPrice = Math.round(p.base * state.tierMultiplier * res.rate);
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><strong>${p.nameEn}</strong><br><small class="wl-sheet-muted">${p.nameAr} • باقة ${state.tierLabel}</small></td>
                        <td class="wl-sheet-center">1</td>
                        <td class="wl-sheet-center">${res.sym}${unitPrice.toLocaleString()}</td>
                        <td class="wl-sheet-amount">${res.sym}${unitPrice.toLocaleString()}</td>
                    `;
                    tbody.appendChild(tr);
                });

                // Seats row
                if (state.seats > 0) {
                    const seatUnit = Math.round(state.seatCost * res.rate);
                    const seatTotal = Math.round(state.seats * state.seatCost * res.rate);
                    const trSeats = document.createElement('tr');
                    trSeats.innerHTML = `
                        <td>مقاعد المستخدمين (User Seats)</td>
                        <td class="wl-sheet-center">${state.seats}</td>
                        <td class="wl-sheet-center">${res.sym}${seatUnit.toLocaleString()}</td>
                        <td class="wl-sheet-amount">${res.sym}${seatTotal.toLocaleString()}</td>
                    `;
                    tbody.appendChild(trSeats);
                }

                // Addons rows
                state.addons.forEach(a => {
                    const val = Math.round(a.fee * res.rate);
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>+ ${a.name}</td>
                        <td class="wl-sheet-center">1</td>
                        <td class="wl-sheet-center">${res.sym}${val.toLocaleString()}</td>
                        <td class="wl-sheet-amount">${res.sym}${val.toLocaleString()}</td>
                    `;
                    tbody.appendChild(tr);
                });

                // Deploy row
                if (state.deployFee > 0) {
                    const dVal = Math.round(state.deployFee * res.rate);
                    const trDeploy = document.createElement('tr');
                    trDeploy.innerHTML = `
                        <td>نموذج النشر: ${state.deployLabel}</td>
                        <td class="wl-sheet-center">1</td>
                        <td class="wl-sheet-center">${res.sym}${dVal.toLocaleString()}</td>
                        <td class="wl-sheet-amount">${res.sym}${dVal.toLocaleString()}</td>
                    `;
                    tbody.appendChild(trDeploy);
                }

                // Support row
                if (state.supportFee > 0) {
                    const sVal = Math.round(state.supportFee * res.rate);
                    const trSupport = document.createElement('tr');
                    trSupport.innerHTML = `
                        <td>دعم تقني: ${state.supportLabel}</td>
                        <td class="wl-sheet-center">1</td>
                        <td class="wl-sheet-center">${res.sym}${sVal.toLocaleString()}</td>
                        <td class="wl-sheet-amount">${res.sym}${sVal.toLocaleString()}</td>
                    `;
                    tbody.appendChild(trSupport);
                }

                // Totals
                document.getElementById('sheetWlSubtotal').textContent = `${res.sym}${res.converted.toLocaleString()}`;
                document.getElementById('sheetWlGrand').textContent = `${res.sym}${res.converted.toLocaleString()}`;

                document.getElementById('wlQuoteModal').classList.add('active');
            });

            // Close modal on overlay click
            document.getElementById('wlQuoteModal').addEventListener('click', function(e) {
                if (e.target === this) this.classList.remove('active');
            });

            // ── URL Query Parameters (Deep-linking) ──
            const urlParams = new URLSearchParams(window.location.search);
            const targetPlatform = urlParams.get('platform');
            if (targetPlatform) {
                const targetCard = document.querySelector(`.wl-platform-card[data-platform="${targetPlatform}"]`);
                if (targetCard) {
                    document.querySelectorAll('.wl-platform-card').forEach(c => c.classList.remove('selected'));
                    targetCard.classList.add('selected');
                    state.platforms = [{
                        key: targetCard.dataset.platform,
                        nameAr: targetCard.dataset.nameAr,
                        nameEn: targetCard.dataset.nameEn,
                        base: parseInt(targetCard.dataset.base, 10)
                    }];
                }
            }
            const targetTier = urlParams.get('tier');
            if (targetTier) {
                const targetTierCard = document.querySelector(`.wl-tier-card[data-tier="${targetTier}"]`);
                if (targetTierCard) {
                    document.querySelectorAll('.wl-tier-card').forEach(c => c.classList.remove('active'));
                    targetTierCard.classList.add('active');
                    state.tier = targetTierCard.dataset.tier;
                    state.tierMultiplier = parseFloat(targetTierCard.dataset.multiplier);
                    state.tierLabel = targetTierCard.querySelector('.wl-tier-name').textContent.trim();
                }
            }

            // ── Initial Calculation ──
            calculate();
        });
    