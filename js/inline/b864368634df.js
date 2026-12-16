
        document.addEventListener('DOMContentLoaded', () => {
            const state = {
                cat: 'erp',
                catPrice: 3400,
                catName: 'منظومة CoreSync ERP والمالية السحابية',
                scope: 'startup',
                scopeFee: 0,
                scopeName: 'شركة ناشئة / فرع واحد',
                addons: [
                    { name: 'محرك الذكاء الاصطناعي والأتمتة', fee: 850 },
                    { name: 'بوابات الدفع (Stripe & iDEAL & Mada)', fee: 450 },
                    { name: 'دعم اللغات الثلاث (AR/NL/EN)', fee: 350 }
                ],
                timeline: 'standard',
                multiplier: 1.0,
                currency: 'EUR',
                exchange: { EUR: 1, SAR: 4.12, USD: 1.08 },
                symbols: { EUR: '€', SAR: 'ر.س', USD: '$' }
            };

            function calculate() {
                let base = state.catPrice + state.scopeFee;
                let addonsTotal = state.addons.reduce((acc, a) => acc + a.fee, 0);
                let rawTotal = (base + addonsTotal) * state.multiplier;
                let converted = Math.round(rawTotal * state.exchange[state.currency]);

                // Update UI
                const display = document.getElementById('estTotalDisplay');
                const sym = state.symbols[state.currency];
                display.textContent = `${sym}${converted.toLocaleString()}`;

                // Update breakdown
                const list = document.getElementById('estBreakdownList');
                list.innerHTML = '';

                // Main Cat
                const row1 = document.createElement('div');
                row1.className = 'est-item-row';
                row1.innerHTML = `<span>${state.catName}</span><span>${sym}${Math.round(state.catPrice * state.exchange[state.currency]).toLocaleString()}</span>`;
                list.appendChild(row1);

                // Scope
                if (state.scopeFee > 0) {
                    const rowScope = document.createElement('div');
                    rowScope.className = 'est-item-row';
                    rowScope.innerHTML = `<span>نطاق العمليات (${state.scopeName})</span><span>+${sym}${Math.round(state.scopeFee * state.exchange[state.currency]).toLocaleString()}</span>`;
                    list.appendChild(rowScope);
                }

                // Addons
                state.addons.forEach(a => {
                    const rowAddon = document.createElement('div');
                    rowAddon.className = 'est-item-row';
                    rowAddon.innerHTML = `<span>+ ${a.name}</span><span>+${sym}${Math.round(a.fee * state.exchange[state.currency]).toLocaleString()}</span>`;
                    list.appendChild(rowAddon);
                });

                // Timeline Lift
                if (state.multiplier > 1.0) {
                    const rushPercent = Math.round((state.multiplier - 1.0) * 100);
                    const rowRush = document.createElement('div');
                    rowRush.className = 'est-item-row';
                    rowRush.style.color = '#38bdf8';
                    rowRush.innerHTML = `<span>تسريع التسليم VIP (+${rushPercent}%)</span><span>مشمول</span>`;
                    list.appendChild(rowRush);
                }

                return { rawTotal, converted, sym };
            }

            // Category Clicks
            document.querySelectorAll('.est-cat-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.est-cat-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    state.cat = btn.dataset.cat;
                    state.catPrice = parseInt(btn.dataset.price, 10);
                    state.catName = btn.querySelector('.est-cat-title').textContent.trim();
                    calculate();
                });
            });

            // Scope Clicks
            document.querySelectorAll('.est-scope-card').forEach(card => {
                card.addEventListener('click', () => {
                    document.querySelectorAll('.est-scope-card').forEach(c => c.classList.remove('active'));
                    card.classList.add('active');
                    state.scope = card.dataset.scope;
                    state.scopeFee = parseInt(card.dataset.fee, 10);
                    state.scopeName = card.querySelector('.est-scope-title').textContent.trim();
                    calculate();
                });
            });

            // Addon Toggles
            document.querySelectorAll('.est-addon-box').forEach(box => {
                const chk = box.querySelector('.est-addon-chk');
                chk.addEventListener('change', () => {
                    if (chk.checked) {
                        box.classList.add('checked');
                    } else {
                        box.classList.remove('checked');
                    }
                    // Rebuild addons array
                    state.addons = [];
                    document.querySelectorAll('.est-addon-chk:checked').forEach(c => {
                        state.addons.push({
                            name: c.dataset.name,
                            fee: parseInt(c.dataset.fee, 10)
                        });
                    });
                    calculate();
                });
            });

            // Timeline clicks
            document.querySelectorAll('.est-timeline-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.est-timeline-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    state.timeline = btn.dataset.speed;
                    state.multiplier = parseFloat(btn.dataset.multiplier);
                    const timeEl = document.getElementById('estTimeVal');
                    if (state.timeline === 'vip') timeEl.textContent = '7 - 10 أيام';
                    else if (state.timeline === 'fast') timeEl.textContent = '2 - 3 أسابيع';
                    else timeEl.textContent = '4 - 5 أسابيع';
                    calculate();
                });
            });

            // Currency switches
            document.querySelectorAll('.est-curr-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.est-curr-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    state.currency = btn.dataset.curr;
                    calculate();
                });
            });

            // Open Quote Modal
            document.getElementById('btnOpenQuoteModal').addEventListener('click', () => {
                const res = calculate();
                const org = document.getElementById('clientOrgName').value || 'السادة الكرام';
                const person = document.getElementById('clientContactName').value || 'المدير العام';

                document.getElementById('sheetClientOrg').textContent = org;
                document.getElementById('sheetClientPerson').textContent = `عناية: ${person}`;

                const tbody = document.getElementById('sheetTableBody');
                tbody.innerHTML = `
                    <tr>
                        <td><strong>${state.catName}</strong><br><small class="est-sheet-muted">النطاق: ${state.scopeName}</small></td>
                        <td class="est-sheet-center">${document.getElementById('estTimeVal').textContent}</td>
                        <td class="est-sheet-amount">${res.sym}${Math.round((state.catPrice + state.scopeFee) * state.exchange[state.currency]).toLocaleString()}</td>
                    </tr>
                `;

                state.addons.forEach(a => {
                    tbody.innerHTML += `
                        <tr>
                            <td>+ ${a.name}</td>
                            <td class="est-sheet-center">مضمن</td>
                            <td class="est-sheet-amount">+${res.sym}${Math.round(a.fee * state.exchange[state.currency]).toLocaleString()}</td>
                        </tr>
                    `;
                });

                document.getElementById('sheetSubtotal').textContent = `${res.sym}${res.converted.toLocaleString()}`;
                document.getElementById('sheetGrandTotal').textContent = `${res.sym}${res.converted.toLocaleString()}`;
                document.getElementById('estQuoteModal').classList.add('active');
            });

            // Initial calc
            calculate();
        });
    