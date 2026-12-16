
        // Enterprise CoreSync Engine Logic
        function switchPortalTab(tabId, el) {
            document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
            if (el) {
                el.classList.add('active');
            } else {
                const targetNav = document.querySelector(`.nav-item[onclick*="'${tabId}'"]`);
                if (targetNav) targetNav.classList.add('active');
            }

            document.querySelectorAll('.tab-section').forEach(sec => sec.classList.remove('active'));
            const target = document.getElementById('tab-' + tabId);
            if (target) {
                target.classList.add('active');
            }
        }

        // Enterprise CoreSync Engine Logic
        let revenueChartInstance;
        let categoryChartInstance;

        document.addEventListener('DOMContentLoaded', function () {
            // Enterprise CoreSync Engine Logic
            if (window.location.hash) {
                const tabName = window.location.hash.replace('#', '');
                const targetNav = document.querySelector(`.nav-item[onclick*="'${tabName}'"]`);
                if (targetNav) {
                    switchPortalTab(tabName, targetNav);
                }
            }

            // Enterprise CoreSync Engine Logic
            const ctxRev = document.getElementById('revenueChart').getContext('2d');
            revenueChartInstance = new Chart(ctxRev, {
                type: 'line',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
                    datasets: [
                        {
                            label: 'Gross Revenue (€)',
                            data: [54000, 62000, 71000, 79000, 85000, 92000, 88000, 105000, 122000, 144500],
                            borderColor: '#d4af37',
                            backgroundColor: 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.1)',
                            fill: true,
                            tension: 0.35,
                            borderWidth: 3,
                            pointBackgroundColor: '#d4af37',
                            pointRadius: 4
                        },
                        {
                            label: 'Net Cash Flow (€)',
                            data: [22000, 26000, 31000, 34000, 39000, 42000, 38000, 49000, 56000, 68000],
                            borderColor: '#10b981',
                            borderDash: [5, 5],
                            tension: 0.35,
                            borderWidth: 2,
                            pointRadius: 0
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: {
                                color: 'rgba(255, 255, 255, 0.75)',
                                font: { family: 'Alexandria', size: 12 }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: 'rgba(255, 255, 255, 0.05)' },
                            ticks: { color: 'rgba(255, 255, 255, 0.6)', font: { family: 'Alexandria' } }
                        },
                        y: {
                            grid: { color: 'rgba(255, 255, 255, 0.05)' },
                            ticks: { color: 'rgba(255, 255, 255, 0.6)', font: { family: 'Figtree' } }
                        }
                    }
                }
            });

            // Enterprise CoreSync Engine Logic
            const ctxCat = document.getElementById('categoryChart').getContext('2d');
            categoryChartInstance = new Chart(ctxCat, {
                type: 'doughnut',
                data: {
                    labels: ['ERP & Financial Bridges', 'Cloud Software & Mobile', 'AI & Autonomous Automation', 'Governance & Consulting'],
                    datasets: [{
                        data: [45, 30, 15, 10],
                        backgroundColor: ['#d4af37', '#38bdf8', '#10b981', '#f59e0b'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: 'rgba(255, 255, 255, 0.7)',
                                font: { family: 'Alexandria', size: 11 },
                                boxWidth: 12
                            }
                        }
                    }
                }
            });
        });

        // Enterprise CoreSync Engine Logic
        function askAiPrompt(text) {
            document.getElementById('aiInput').value = text;
            sendAiMessage();
        }

        function sendAiMessage() {
            const input = document.getElementById('aiInput');
            const query = input.value.trim();
            if (!query) return;

            const chat = document.getElementById('aiChatMessages');

            // Enterprise CoreSync Engine Logic
            const userMsg = document.createElement('div');
            userMsg.className = 'chat-bubble chat-user';
            userMsg.innerText = query;
            chat.appendChild(userMsg);
            input.value = '';
            chat.scrollTop = chat.scrollHeight;

            // Enterprise CoreSync Engine Logic
            setTimeout(() => {
                let aiResponse = "";
                if (query.toLowerCase().includes('october') || query.toLowerCase().includes('cash') ) {
                    aiResponse = `Based on October general ledgers and Cloud ERP records:
- Gross Realized Revenue: €144,500 (+18% record quarterly growth).
- Operating Margin: 27.4%, outperforming Dutch benchmarks.
- Recommendation: Accelerate €42,000 receivable collection due October 10 to boost liquidity.`;
                } else if (query.toLowerCase().includes('invoice') || query.toLowerCase().includes('overdue') ) {
                    aiResponse = "There is 1 pending invoice of €35,000 due within 14 days with verified Reverse Charge tax compliance. Zero overdue receivables beyond 30 days thanks to automated dispatch alerts.";
                } else {
                    aiResponse = "Your inquiry was analyzed by the S&R CoreSync Financial Engine. Accounting and operations are synchronized. RPA automation is projected to save 35 work hours next month via instant document archiving.";
                }

                const aiMsg = document.createElement('div');
                aiMsg.className = 'chat-bubble chat-ai';
                aiMsg.innerText = aiResponse;
                chat.appendChild(aiMsg);
                chat.scrollTop = chat.scrollHeight;
            }, 600);
        }

        // Enterprise CoreSync Engine Logic
        function openNewTxModal() {
            document.getElementById('newTxModal').classList.add('active');
        }

        function closeNewTxModal() {
            document.getElementById('newTxModal').classList.remove('active');
        }

        function saveNewTx() {
            const client = document.getElementById('txClient').value;
            const amount = parseFloat(document.getElementById('txAmount').value) || 0;
            const type = document.getElementById('txType').value;

            // Enterprise CoreSync Engine Logic
            const tbody = document.querySelector('#transactionsTable tbody');
            const tr = document.createElement('tr');
            const randomId = '#CS-' + Math.floor(1000 + Math.random() * 9000);

            tr.innerHTML = `
                <td class="font-num">${randomId}</td>
                <td>${client}</td>
                <td class="font-num">2026-10-01</td>
                <td class="font-num tx-amount-highlight">€ ${amount.toLocaleString()}</td>
                <td>${type}</td>
                <td><span class="status-badge status-completed">Synchronized Instantly</span></td>
            `;

            tbody.prepend(tr);

            // Enterprise CoreSync Engine Logic
            const revEl = document.getElementById('stat-revenue');
            revEl.innerText = `€ ${(842500 + amount).toLocaleString()}`;

            // Enterprise CoreSync Engine Logic
            if (revenueChartInstance) {
                const dataArr = revenueChartInstance.data.datasets[0].data;
                dataArr[dataArr.length - 1] += amount;
                revenueChartInstance.update();
            }

            closeNewTxModal();
            alert('Transaction added successfully. ERP ledger and analytics updated!');
        }

        // ==========================================
        // Enterprise CoreSync Engine Logic
        // ==========================================
        function openInvoiceGeneratorModal() {
            document.getElementById('newInvoiceModal').classList.add('active');
        }

        function closeInvoiceGeneratorModal() {
            document.getElementById('newInvoiceModal').classList.remove('active');
        }

        function generateNewInvoice() {
            const client = document.getElementById('invClient').value || 'Rotterdam Tech BV';
            const netAmount = parseFloat(document.getElementById('invAmount').value) || 10000;
            const taxPct = parseFloat(document.getElementById('invTaxRegime').value) || 0;
            const vatAmount = Math.round(netAmount * (taxPct / 100));
            const total = netAmount + vatAmount;
            const invNum = 'INV-2026-0' + Math.floor(83 + Math.random() * 20);
            const dateStr = '2026-10-06';
            const taxLabel = taxPct > 0 ? `${taxPct}% BTW` : 'Reverse Charge 0%';

            const tbody = document.getElementById('invoicesTableBody');
            const tr = document.createElement('tr');
            tr.setAttribute('data-status', 'pending');
            tr.id = 'inv-row-' + invNum;

            tr.innerHTML = `
                <td class="font-num">${invNum}</td>
                <td>${client}</td>
                <td class="font-num">€ ${netAmount.toLocaleString()}</td>
                <td class="font-num">€ ${vatAmount.toLocaleString()} (${taxLabel})</td>
                <td class="font-num tx-amount-highlight">€ ${total.toLocaleString()}</td>
                <td><span class="status-badge status-processing" id="status-badge-${invNum}">New - Due</span></td>
                <td>
                    <button type="button" class="table-action-btn pay-action-btn" id="btn-pay-${invNum}" onclick="openIdealSimulatorModal('${invNum}', '${client}', ${total})">Pay via iDEAL</button>
                    <button type="button" class="table-action-btn" onclick="previewInvoiceModal('${invNum}', '${client}', ${netAmount}, ${vatAmount}, ${total}, 'Pending', '${dateStr}', '${taxLabel}')">View Invoice</button>
                </td>
            `;

            tbody.prepend(tr);

            // Enterprise CoreSync Engine Logic
            const pendingEl = document.getElementById('inv-stat-pending');
            const currentPending = 35000 + total;
            pendingEl.innerText = `€ ${currentPending.toLocaleString()}`;

            updateInvoiceCounters();
            closeInvoiceGeneratorModal();
            previewInvoiceModal(invNum, client, netAmount, vatAmount, total, 'Pending', dateStr, taxLabel);
        }

        function previewInvoiceModal(num, client, net, vat, total, status, date, taxType, customIssuerName = null) {
            document.getElementById('pvNumber').innerText = num;
            document.getElementById('pvClient').innerText = client;
            document.getElementById('pvNet').innerText = `€ ${net.toLocaleString()}`;
            document.getElementById('pvVat').innerText = `€ ${vat.toLocaleString()} (${taxType || 'BTW'})`;
            document.getElementById('pvTotal').innerText = `€ ${total.toLocaleString()}`;
            document.getElementById('pvGrandTotal').innerText = `€ ${total.toLocaleString()}`;
            document.getElementById('pvStatus').innerText = status;
            document.getElementById('pvDate').innerText = date || '2026-10-06';

            // Enterprise CoreSync Engine Logic
            const savedBrand = localStorage.getItem('sr_custom_brand_name');
            const savedLogo = localStorage.getItem('sr_custom_brand_logo') || uploadedLogoDataUrl;
            const effectiveIssuer = customIssuerName || savedBrand || 'S&R CoreSync';
            
            const issuerNameEl = document.getElementById('invIssuerName');
            const issuerEmblemEl = document.getElementById('invModalHeaderEmblem');
            const wlBadge = document.getElementById('invWhiteLabelBadge');

            if (issuerNameEl) issuerNameEl.innerText = effectiveIssuer;
            if (issuerEmblemEl && savedLogo) issuerEmblemEl.src = savedLogo;
            
            if (wlBadge) {
                if (customIssuerName || (savedBrand && savedBrand !== 'S&R CORESYNC')) {
                    wlBadge.style.display = 'inline-block';
                    wlBadge.innerText = `Custom Brand: ${effectiveIssuer}`;
                } else {
                    wlBadge.style.display = 'none';
                }
            }

            document.getElementById('invoicePreviewModal').classList.add('active');
        }

        function openBrandedInvoicePreview() {
            const currentName = document.getElementById('clientBrandNameInput')?.value || localStorage.getItem('sr_custom_brand_name') || 'Riyadh Logistics Group BV';
            previewInvoiceModal(
                'INV-WL-2026-099',
                'Global Enterprise Client BV (Rotterdam)',
                28500,
                5985,
                34485,
                'Certified Invoice - Ready for Collection ✓',
                '2026-10-06',
                '21% BTW',
                currentName
            );
            showPortalToast(`✨ Generated official branded invoice for [${currentName}] ready for print & preview!`);
        }

        function closeInvoicePreviewModal() {
            document.getElementById('invoicePreviewModal').classList.remove('active');
        }

        function updateInvoiceCounters() {
            const all = document.querySelectorAll('#invoicesTableBody tr').length;
            const paid = document.querySelectorAll('#invoicesTableBody tr[data-status="paid"]').length;
            const pending = document.querySelectorAll('#invoicesTableBody tr[data-status="pending"]').length;
            if (document.getElementById('count-all')) document.getElementById('count-all').innerText = all;
            if (document.getElementById('count-paid')) document.getElementById('count-paid').innerText = paid;
            if (document.getElementById('count-pending')) document.getElementById('count-pending').innerText = pending;
        }

        function filterInvoices(status, el) {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            el.classList.add('active');
            const rows = document.querySelectorAll('#invoicesTableBody tr');
            rows.forEach(r => {
                if (status === 'all' || r.getAttribute('data-status') === status) {
                    r.style.display = '';
                } else {
                    r.style.display = 'none';
                }
            });
        }

        // ==========================================
        // 2. Dutch iDEAL Instant Payment Simulator
        // ==========================================
        let currentPayingInv = { num: '', client: '', amount: 0 };

        function openIdealSimulatorModal(invNum, client, amount) {
            currentPayingInv = { num: invNum, client: client, amount: amount };
            document.getElementById('idealInvNum').innerText = invNum;
            document.getElementById('idealClientName').innerText = client;
            document.getElementById('idealTotalAmount').innerText = `€ ${amount.toLocaleString()}`;
            document.getElementById('idealProgressFill').style.width = '0%';
            document.getElementById('idealStatusText').innerText = 'Select your bank and click Confirm Instant Payment';
            document.getElementById('btnConfirmIdeal').disabled = false;
            document.getElementById('btnConfirmIdeal').innerText = 'Confirm Instant Demo Settlement';
            document.getElementById('idealSimulatorModal').classList.add('active');
        }

        function closeIdealSimulatorModal() {
            document.getElementById('idealSimulatorModal').classList.remove('active');
        }

        function selectBank(el) {
            document.querySelectorAll('.bank-option').forEach(b => b.classList.remove('selected'));
            el.classList.add('selected');
        }

        function executeIdealPayment() {
            const btn = document.getElementById('btnConfirmIdeal');
            const progress = document.getElementById('idealProgressFill');
            const statusText = document.getElementById('idealStatusText');
            btn.disabled = true;
            btn.innerText = 'Processing bank transaction...';

            progress.style.width = '45%';
            statusText.innerText = 'Secure handshake via iDEAL 2.0 and SEPA Instant rails...';

            setTimeout(() => {
                progress.style.width = '100%';
                statusText.innerHTML = '<span class="ideal-success-msg">✓ Amount successfully settled and deposited into the corporate bank account!</span>';

                // Enterprise CoreSync Engine Logic
                const badge = document.getElementById('status-badge-' + currentPayingInv.num) || document.getElementById('status-badge-inv-82');
                if (badge) {
                    badge.className = 'status-badge status-completed';
                    badge.innerText = 'Paid via iDEAL ✓';
                }
                const payBtn = document.getElementById('btn-pay-' + currentPayingInv.num) || document.getElementById('btn-pay-inv-82');
                if (payBtn) {
                    payBtn.style.display = 'none';
                }

                const targetRow = document.getElementById('inv-row-' + currentPayingInv.num) || document.getElementById('inv-row-2');
                if (targetRow) {
                    targetRow.setAttribute('data-status', 'paid');
                }

                // Enterprise CoreSync Engine Logic
                const paidStat = document.getElementById('inv-stat-paid');
                if (paidStat) paidStat.innerText = `€ ${(142500 + currentPayingInv.amount).toLocaleString()}`;
                
                const revStat = document.getElementById('stat-revenue');
                if (revStat) revStat.innerText = `€ ${(842500 + currentPayingInv.amount).toLocaleString()}`;

                if (revenueChartInstance) {
                    const dataArr = revenueChartInstance.data.datasets[0].data;
                    dataArr[dataArr.length - 1] += currentPayingInv.amount;
                    revenueChartInstance.update();
                }

                updateInvoiceCounters();

                setTimeout(() => {
                    closeIdealSimulatorModal();
                }, 1200);
            }, 900);
        }

        // ==========================================
        // Enterprise CoreSync Engine Logic
        // ==========================================
        let isPresentationActive = false;

        function togglePresentationMode() {
            const btn = document.getElementById('btnPresentationToggle');
            isPresentationActive = !isPresentationActive;
            if (isPresentationActive) {
                if (document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().catch(() => {});
                }
                btn.classList.add('active');
                btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14h6m0 0v6m0-6L3 21m17-7h-6m0 0v6m0-6l7 7M14 4h6m-6 0v6m0-6l7-7M4 10h6m0 0V4m0 6L3 3"></path></svg> <span>Exit Presentation</span>`;
            } else {
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                }
                btn.classList.remove('active');
                btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg> <span>Vista del cliente [P]</span>`;
            }
        }

        // ==========================================
        // Enterprise CoreSync Engine Logic
        // ==========================================
        function syncDemoToConsultation() {
            const activeTab = document.querySelector('.nav-item.active span')?.innerText || 'Cloud ERP';
            let service = 'erp';
            if (activeTab.includes('ERP')) service = 'erp';
            else if (activeTab.toLowerCase().includes('finance') || activeTab.toLowerCase().includes('overview')) service = 'erp';
            else if (activeTab.toLowerCase().includes('ai')) service = 'ai';
            else if (activeTab.toLowerCase().includes('cloud') || activeTab.toLowerCase().includes('server')) service = 'software';
            else if (activeTab.toLowerCase().includes('invoice')) service = 'erp';

            const revText = document.getElementById('stat-revenue')?.innerText || '€ 842,500';
            const note = encodeURIComponent(`Consultation request from Interactive Demo: Target Module (${activeTab}), Estimated Volume: ${revText}`);
            window.location.href = `index.html?service=${service}&budget=3&source=demo&notes=${note}#contact`;
        }
    

        // ==========================================
        // Enterprise CoreSync Engine Logic
        // ==========================================
        const themePalette = {
            gold: { name: 'gold', gold: '#d4af37', hover: '#e0c59e', glow: 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.25)', border: 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.18)' },
            cyan: { name: 'cyan', gold: '#38bdf8', hover: '#7dd3fc', glow: 'rgba(56, 189, 248, 0.25)', border: 'rgba(56, 189, 248, 0.2)' },
            emerald: { name: 'emerald', gold: '#10b981', hover: '#34d399', glow: 'rgba(16, 185, 129, 0.25)', border: 'rgba(16, 185, 129, 0.2)' },
            violet: { name: 'violet', gold: '#a855f7', hover: '#c084fc', glow: 'rgba(168, 85, 247, 0.25)', border: 'rgba(168, 85, 247, 0.2)' }
        };

        let currentActiveTheme = 'gold';
        let uploadedLogoDataUrl = null;

        function showPortalToast(msg) {
            const toast = document.getElementById('portal-toast');
            const msgEl = document.getElementById('portal-toast-msg');
            if (!toast || !msgEl) return;
            msgEl.textContent = msg;
            toast.style.transform = 'translateY(0)';
            toast.style.opacity = '1';
            clearTimeout(window.__toastTimeout);
            window.__toastTimeout = setTimeout(() => {
                toast.style.transform = 'translateY(100px)';
                toast.style.opacity = '0';
            }, 3500);
        }

        function updateStorageStatusBadge() {
            const badge = document.getElementById('storageBadge');
            if (!badge) return;
            const hasCustomBrand = localStorage.getItem('sr_custom_brand_name');
            const hasCustomTheme = localStorage.getItem('sr_custom_theme');
            if (hasCustomBrand || (hasCustomTheme && hasCustomTheme !== 'gold')) {
                badge.style.display = 'inline-flex';
                badge.textContent = `● Custom (${hasCustomBrand || hasCustomTheme}) Saved Locally`;
            } else {
                badge.style.display = 'none';
            }
        }

        function applyThemeColor(themeName, el, saveToStorage = true) {
            currentActiveTheme = themeName;
            document.querySelectorAll('.theme-preset-card').forEach(c => c.classList.remove('active'));
            if (el) {
                el.classList.add('active');
            } else {
                const targetCard = document.querySelector(`.theme-preset-card[onclick*="'${themeName}'"]`);
                if (targetCard) targetCard.classList.add('active');
            }

            const p = themePalette[themeName] || themePalette.gold;
            document.documentElement.style.setProperty('--gold', p.gold);
            document.documentElement.style.setProperty('--gold-hover', p.hover);
            document.documentElement.style.setProperty('--gold-glow', p.glow);
            document.documentElement.style.setProperty('--border-glass', p.border);

            if (revenueChartInstance) {
                revenueChartInstance.data.datasets[0].borderColor = p.gold;
                revenueChartInstance.data.datasets[0].pointBackgroundColor = p.gold;
                revenueChartInstance.update();
            }

            if (saveToStorage) {
                try {
                    localStorage.setItem('sr_custom_theme', themeName);
                    updateStorageStatusBadge();
                    showPortalToast(`Applied and saved [${themeName.toUpperCase()}] theme in browser!`);
                } catch(e) {}
            }
        }

        function handleClientLogoUpload(e) {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(evt) {
                uploadedLogoDataUrl = evt.target.result;
                showPortalToast('Emblem uploaded successfully! Click Apply Custom Brand to activate.');
            };
            reader.readAsDataURL(file);
        }

        function applySampleClientBrand(name, iconChar) {
            const input = document.getElementById('clientBrandNameInput');
            if (input) input.value = name;
            uploadedLogoDataUrl = null;
            applyClientBrand(name, iconChar, true, false);
        }

        function applyClientBrand(customName, customIcon, saveToStorage = true, isSilent = false) {
            const name = customName || document.getElementById('clientBrandNameInput')?.value || 'S&R CORESYNC';
            
            // 1. Update brand text in header
            const brandTitle = document.querySelector('.brand-logo-site-logo');
            if (brandTitle) {
                brandTitle.innerHTML = `<span class="brand-sr-text">${name}</span> <span class="brand-sub-text">ERP</span>`;
            }

            // 2. Update user card
            const userNameEl = document.querySelector('.sidebar-user-card .user-name');
            if (userNameEl) userNameEl.innerText = name;
            const userAvatar = document.querySelector('.sidebar-user-card .user-avatar');
            if (userAvatar) {
                userAvatar.innerText = customIcon || name.substring(0, 2).toUpperCase();
            }

            // 3. Update emblem if uploaded
            if (uploadedLogoDataUrl) {
                const emblem = document.querySelector('.portal-brand-emblem');
                if (emblem) emblem.src = uploadedLogoDataUrl;
            }

            // 4. Save to LocalStorage
            if (saveToStorage) {
                try {
                    localStorage.setItem('sr_custom_brand_name', name);
                    if (customIcon) localStorage.setItem('sr_custom_brand_icon', customIcon);
                    if (uploadedLogoDataUrl) localStorage.setItem('sr_custom_brand_logo', uploadedLogoDataUrl);
                } catch(e) {}
            }

            updateStorageStatusBadge();

            if (!isSilent) {
                showPortalToast(`✨ Brand identity for [${name}] successfully saved and applied!`);
            }
        }

        function resetBrandIdentity() {
            try {
                localStorage.removeItem('sr_custom_theme');
                localStorage.removeItem('sr_custom_brand_name');
                localStorage.removeItem('sr_custom_brand_icon');
                localStorage.removeItem('sr_custom_brand_logo');
            } catch(e) {}

            uploadedLogoDataUrl = null;
            const input = document.getElementById('clientBrandNameInput');
            if (input) input.value = 'Riyadh Logistics Group BV';

            applyThemeColor('gold', null, false);
            const brandTitle = document.querySelector('.brand-logo-site-logo');
            if (brandTitle) {
                brandTitle.innerHTML = `<span class="brand-sr-text">S&amp;R</span> <span class="brand-sub-text">CoreSync</span>`;
            }
            document.querySelector('.sidebar-user-card .user-name').innerText = 'Interactive Preview Session';
            document.querySelector('.sidebar-user-card .user-avatar').innerText = 'SR';
            document.querySelector('.portal-brand-emblem').src = '../assets/i18n/intl/sr-core-emblem-official.png';

            updateStorageStatusBadge();
            showPortalToast('Restored original S&R CoreSync identity and cleared custom configuration.');
        }

        function restoreSavedBrandSettings() {
            try {
                const savedTheme = localStorage.getItem('sr_custom_theme');
                if (savedTheme && themePalette[savedTheme]) {
                    applyThemeColor(savedTheme, null, false);
                }

                const savedName = localStorage.getItem('sr_custom_brand_name');
                const savedIcon = localStorage.getItem('sr_custom_brand_icon');
                const savedLogo = localStorage.getItem('sr_custom_brand_logo');

                if (savedName) {
                    if (savedLogo) uploadedLogoDataUrl = savedLogo;
                    const input = document.getElementById('clientBrandNameInput');
                    if (input) input.value = savedName;
                    applyClientBrand(savedName, savedIcon, false, true);
                }
                updateStorageStatusBadge();
            } catch(e) {
                console.warn('LocalStorage error:', e);
            }
        }

        
        // ==========================================
        // Enterprise CoreSync Engine Logic
        // ==========================================
        const softwareCatalog = {
            taxsync: {
                title: 'S&R TaxSync Desktop',
                icon: '💻',
                version: 'v2.4 Pro (Build 2026.10)',
                price: 189,
                desc: 'Standalone desktop accounting & tax engine (Offline-First) calculating 21% Dutch BTW and generating validated XML filings for the Belastingdienst and GCC tax authorities.',
                category: 'desktop',
                os: 'Win 11/10 (64-bit) & macOS'
            },
            flowscan: {
                title: 'S&R FlowScan AI Mobile',
                icon: '📱',
                version: 'v1.8 AI Engine',
                price: 9.99,
                desc: 'Enterprise smartphone app for high-precision OCR scanning of paper receipts and invoices, extracting tax telemetry and syncing in real time with CoreSync ERP.',
                category: 'mobile',
                os: 'iOS 17+ & Android 14+'
            },
            cloudpos: {
                title: 'S&R CloudPOS Connector',
                icon: '⚡',
                version: 'v3.1 Agent Service',
                price: 25,
                desc: 'Lightweight bridge daemon running in the background of legacy POS terminals, synchronizing store sales and cash registers with CoreSync Cloud ERP without replacing hardware.',
                category: 'pos',
                os: 'Windows POS Agent'
            },
            vault: {
                title: 'S&R SecureVault B2B',
                icon: '🛡️',
                version: 'v2.0 Enterprise Encrypted',
                price: 49,
                desc: 'Enterprise backup encryption software securing sensitive financial ledgers with military-grade AES-256 encryption and 100% GDPR-compliant immutable storage.',
                category: 'desktop',
                os: 'Win / Linux / Mac Server'
            },
            sdk: {
                title: 'S&R Financial AI SDK',
                icon: '🧩',
                version: 'v1.2 Developer Kit',
                price: 99,
                desc: 'Developer SDK for software engineers to embed financial AI algorithms, e-invoicing, and accounting compliance directly into custom applications via REST APIs.',
                category: 'sdk',
                os: 'Python / Node.js / C#'
            }
        };

        let currentActiveSoftware = null;

        function filterSoftwareCategory(cat, btn) {
            document.querySelectorAll('#tab-software .filter-btn').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');

            const cards = document.querySelectorAll('#softwareGridContainer .software-card');
            cards.forEach(card => {
                if (cat === 'all' || card.getAttribute('data-category') === cat) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        }

        function generateCryptoLicenseKey(prefix = 'SR') {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            function part(len) {
                let res = '';
                for (let i = 0; i < len; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
                return res;
            }
            return `${prefix}-${part(4)}-${part(4)}-${part(4)}-2026`;
        }

        function openSoftwareModal(id, mode = 'trial') {
            const sw = softwareCatalog[id] || softwareCatalog.taxsync;
            sw.id = id;
            currentActiveSoftware = sw;

            document.getElementById('modalSwTitle').innerText = sw.title;
            document.getElementById('modalSwIcon').innerText = sw.icon;
            document.getElementById('modalSwVersion').innerText = `${sw.version} • ${sw.os}`;
            document.getElementById('modalSwDesc').innerText = sw.desc;

            const badge = document.getElementById('modalSwLicBadge');
            const keyEl = document.getElementById('modalSwKey');
            const btnBuy = document.getElementById('modalBtnBuy');

            if (mode === 'trial') {
                badge.innerText = '14-Day Free Trial';
                badge.className = 'status-badge status-processing';
                keyEl.innerText = generateCryptoLicenseKey(`TRIAL-${id.toUpperCase()}`);
                btnBuy.innerText = `Upgrade to Full Suite (€ ${sw.price})`;
            } else {
                badge.innerText = 'Commercial Enterprise (Pro)';
                badge.className = 'status-badge status-completed';
                keyEl.innerText = generateCryptoLicenseKey(`PRO-${id.toUpperCase()}`);
                btnBuy.innerText = `Checkout & License (€ ${sw.price})`;
            }

            document.getElementById('softwareModal').classList.add('active');
        }

        function closeSoftwareModal() {
            document.getElementById('softwareModal').classList.remove('active');
        }

        function copySoftwareLicenseKey() {
            const key = document.getElementById('modalSwKey').innerText;
            navigator.clipboard.writeText(key).then(() => {
                showPortalToast(`🔑 License key copied: ${key}`);
            }).catch(() => {
                showPortalToast(`🔑 License key copied: ${key}`);
            });
        }

        // Enterprise CoreSync Engine Logic
        function calcQuickTax() {
            const amountInput = document.getElementById('quickTaxAmount');
            const rateSelect = document.getElementById('quickTaxRate');
            if (!amountInput || !rateSelect) return;
            const amount = parseFloat(amountInput.value) || 0;
            const rate = parseFloat(rateSelect.value) || 0.21;
            const vat = amount * rate;
            const total = amount + vat;
            const vatEl = document.getElementById('quickTaxVat');
            const totalEl = document.getElementById('quickTaxTotal');
            if (vatEl) vatEl.innerText = `€ ${vat.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (totalEl) totalEl.innerText = `€ ${total.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        }

        // Enterprise CoreSync Engine Logic
        function generateNewQuickKey() {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            const randomPart = () => Array.from({length: 4}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
            const newKey = `SRTX-2026-TRIAL-${randomPart()}`;
            const keyEl = document.getElementById('quickTrialKeyDisplay');
            if (keyEl) {
                keyEl.innerText = newKey;
                keyEl.style.color = 'var(--gold)';
                setTimeout(() => { if (keyEl) keyEl.style.color = '#fff'; }, 350);
            }
            showPortalToast(`✨ Generated new trial license key: ${newKey}`);
        }

        // Enterprise CoreSync Engine Logic
        function copyQuickTrialKey() {
            const keyEl = document.getElementById('quickTrialKeyDisplay');
            const key = keyEl ? keyEl.innerText : 'SRTX-2026-TRIAL-8849';
            navigator.clipboard.writeText(key).then(() => {
                showPortalToast(`🔑 License key copied: ${key}`);
            }).catch(() => {
                showPortalToast(`🔑 License key copied: ${key}`);
            });
        }

        // -----------------------------------------------------====================
        // Enterprise CoreSync Engine Logic
        // -----------------------------------------------------====================
        let currentCurrency = 'EUR';
        let currentVatRate = 0.21;
        const currencyConfig = {
            EUR: { symbol: '€', rate: 1.0, label: 'Euro (EUR)' },
            USD: { symbol: '$', rate: 1.08, label: 'US Dollar (USD)' },
            SAR: { symbol: 'SR', rate: 4.05, label: 'Saudi Riyal (SAR)' }
        };
        const baseFinancials = {
            revenue: 842500,
            cashflow: 318920
        };

        function setCurrency(cur) {
            if (!currencyConfig[cur]) return;
            currentCurrency = cur;
            document.querySelectorAll('.cur-pill').forEach(btn => btn.classList.remove('active'));
            const activeBtn = document.getElementById(`curPill-${cur}`);
            if (activeBtn) activeBtn.classList.add('active');
            updateGlobalFinancials();
            showPortalToast(`💱 Switched currency to: ${currencyConfig[cur].label}`);
        }

        function setGlobalVat(rate) {
            currentVatRate = parseFloat(rate) || 0;
            updateGlobalFinancials();
            const vatText = currentVatRate === 0.21 ? 'Dutch BTW (21%)' :
                            currentVatRate === 0.09 ? 'Reduced BTW (9%)' :
                            currentVatRate === 0.15 ? 'GCC VAT (15%)' : 'Exempt (0%)';
            showPortalToast(`🏛️ Tax model updated: ${vatText}`);
        }

        function updateGlobalFinancials() {
            const conf = currencyConfig[currentCurrency];
            const rev = baseFinancials.revenue * conf.rate;
            const cash = baseFinancials.cashflow * conf.rate;
            const vatEst = rev * currentVatRate;

            const revEl = document.getElementById('stat-revenue');
            const cashEl = document.getElementById('stat-cashflow');
            const vatEstEl = document.getElementById('globalVatEst');
            const sym1 = document.getElementById('stat-currency-sym1');

            if (revEl) revEl.innerText = `${conf.symbol} ${rev.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (cashEl) cashEl.innerText = `${conf.symbol} ${cash.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (vatEstEl) vatEstEl.innerText = `${conf.symbol} ${vatEst.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (sym1) sym1.innerText = conf.symbol;

            // Enterprise CoreSync Engine Logic
            const pdfRev = document.getElementById('pdfRevVal');
            const pdfCash = document.getElementById('pdfCashVal');
            const pdfVat = document.getElementById('pdfVatVal');
            const pdfVatScheme = document.getElementById('pdfVatScheme');
            if (pdfRev) pdfRev.innerText = `${conf.symbol} ${rev.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (pdfCash) pdfCash.innerText = `${conf.symbol} ${cash.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (pdfVat) pdfVat.innerText = `${conf.symbol} ${vatEst.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (pdfVatScheme) {
                pdfVatScheme.innerText = currentVatRate === 0.21 ? 'Dutch BTW (21%)' :
                                         currentVatRate === 0.09 ? 'Reduced BTW (9%)' :
                                         currentVatRate === 0.15 ? 'GCC VAT (15%)' : 'Zero-Rated VAT / Tax Exempt (0%)';
            }
        }

        // -----------------------------------------------------====================
        // Enterprise CoreSync Engine Logic
        // -----------------------------------------------------====================
        const tourSteps = [
            {
                targetId: 'currencyVatSimulatorBar',
                tab: 'overview',
                title: '⚡ Live Currency & Tax Simulator Bar',
                desc: 'Enables real-time switching between EUR, USD, and SAR with dynamic 21% Dutch BTW and 15% GCC VAT recalculation across all widgets.'
            },
            {
                targetId: 'tourStatsGrid',
                tab: 'overview',
                title: '📊 Executive Financial Dashboard (Financial KPIs)',
                desc: 'Accurate real-time metrics for annual revenue, operating cash flow, and cloud automation hours saved.'
            },
            {
                targetId: 'tourNav-erp',
                tab: 'erp',
                title: '📦 Smart Cloud ERP & Logistics',
                desc: 'Distributed multi-branch inventory tracking, real-time dispatch monitoring, and AI reorder predictions.'
            },
            {
                targetId: 'tourNav-invoices',
                tab: 'invoices',
                title: '🧾 E-Invoicing & European Tax Compliance',
                desc: 'Encrypted invoices compliant with EU EN 16931 standards, integrated with iDEAL and SEPA instant bank rails.'
            },
            {
                targetId: 'softwareGridContainer',
                tab: 'software',
                title: '💻 Software Marketplace & S&R TaxSync Vault',
                desc: 'Instant trial key generation, automated 14-day licenses, and verified Windows desktop installers.'
            }
        ];
        let currentTourStep = 0;

        function startGuidedTour() {
            currentTourStep = 0;
            const backdrop = document.getElementById('tourBackdrop');
            const card = document.getElementById('tourCard');
            if (backdrop) backdrop.style.display = 'block';
            if (card) card.style.display = 'block';
            renderTourStep();
            showPortalToast('🚀 Welcome to the Interactive Guided Tour!');
        }

        function renderTourStep() {
            document.querySelectorAll('.tour-highlight-target').forEach(el => el.classList.remove('tour-highlight-target'));

            const step = tourSteps[currentTourStep];
            if (!step) return;

            // Enterprise CoreSync Engine Logic
            const tabBtn = document.querySelector(`.nav-item[onclick*="'${step.tab}'"]`);
            if (tabBtn) {
                switchPortalTab(step.tab, tabBtn);
            }

            document.getElementById('tourStepBadge').innerText = `Step ${currentTourStep + 1} of ${tourSteps.length}`;
            document.getElementById('tourStepTitle').innerText = step.title;
            document.getElementById('tourStepDesc').innerText = step.desc;

            const prevBtn = document.getElementById('tourPrevBtn');
            const nextBtn = document.getElementById('tourNextBtn');
            if (prevBtn) prevBtn.style.visibility = currentTourStep === 0 ? 'hidden' : 'visible';
            if (nextBtn) nextBtn.innerText = currentTourStep === tourSteps.length - 1 ? 'Finish Tour ✓' : 'Next ➡️';

            // Enterprise CoreSync Engine Logic
            setTimeout(() => {
                const target = document.getElementById(step.targetId);
                const card = document.getElementById('tourCard');
                if (target) {
                    target.classList.add('tour-highlight-target');
                    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    
                    if (card) {
                        const rect = target.getBoundingClientRect();
                        const cardWidth = 360;
                        let topPos = rect.bottom + 15;
                        let leftPos = rect.left + (rect.width / 2) - (cardWidth / 2);

                        if (topPos + 220 > window.innerHeight) {
                            topPos = Math.max(20, rect.top - 230);
                        }
                        if (leftPos < 20) leftPos = 20;
                        if (leftPos + cardWidth > window.innerWidth) leftPos = window.innerWidth - cardWidth - 20;

                        card.style.top = `${topPos}px`;
                        card.style.left = `${leftPos}px`;
                    }
                } else if (card) {
                    card.style.top = '35%';
                    card.style.left = 'calc(50% - 180px)';
                }
            }, 150);
        }

        function nextTourStep() {
            if (currentTourStep < tourSteps.length - 1) {
                currentTourStep++;
                renderTourStep();
            } else {
                endGuidedTour();
                showPortalToast('🎉 Guided tour completed successfully!');
            }
        }

        function prevTourStep() {
            if (currentTourStep > 0) {
                currentTourStep--;
                renderTourStep();
            }
        }

        function endGuidedTour() {
            document.querySelectorAll('.tour-highlight-target').forEach(el => el.classList.remove('tour-highlight-target'));
            const backdrop = document.getElementById('tourBackdrop');
            const card = document.getElementById('tourCard');
            if (backdrop) backdrop.style.display = 'none';
            if (card) card.style.display = 'none';
        }

        // -----------------------------------------------------====================
        // Enterprise CoreSync Engine Logic
        // -----------------------------------------------------====================
        function openExecutivePdfModal() {
            updateGlobalFinancials();
            const dateEl = document.getElementById('pdfDateDisplay');
            if (dateEl) dateEl.innerText = new Date().toISOString().split('T')[0];
            const modal = document.getElementById('executivePdfModal');
            if (modal) modal.classList.add('active');
        }

        function closeExecutivePdfModal() {
            const modal = document.getElementById('executivePdfModal');
            if (modal) modal.classList.remove('active');
        }

        function printExecutiveBrief() {
            window.print();
        }

        // Enterprise CoreSync Engine Logic
        function updatePdfClientName(name) {
            const displayEl = document.getElementById('pdfClientNameDisplay');
            if (displayEl) {
                displayEl.innerText = name && name.trim() ? name.trim() : 'Enterprise Client Partner Group';
            }
        }

        function triggerSoftwareDownload() {
            if (!currentActiveSoftware) return;
            const title = currentActiveSoftware.title;
            const key = document.getElementById('modalSwKey').innerText;

            // Enterprise CoreSync Engine Logic
            const fileContent = `-----------------------------------------------------
${title.toUpperCase()} — OFFICIAL SOFTWARE PACKAGE
-----------------------------------------------------
Publisher: S&R CoreSync (Amsterdam, Netherlands)
License Key: ${key}
Issued: 2026-10-06
Status: Verified Digital Signature (SHA-256)

INSTALLATION INSTRUCTIONS:
1. Run the installer matching your OS (Windows .msi or macOS .dmg).
2. Enter the License Key provided above when prompted during first launch.
3. For enterprise cloud sync, configure your CoreSync Tenant API URL.

Support & Documentation: https://coresync.cloud/docs
Direct Founders Contact: info@coresync.cloud
-----------------------------------------------------
(c) 2026 S&R CoreSync All rights reserved.
`;
            const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${title.replace(/\s+/g, '_')}_QuickStart_Package.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            showPortalToast(`⚡ Downloading official quick-start package for [${title}]...`);
        }

        function triggerSoftwareCheckout() {
            if (!currentActiveSoftware) return;
            const swId = currentActiveSoftware.id || 'taxsync';
            closeSoftwareModal();
            openSoftwareCheckoutModal(swId);
        }

        function openPublishSoftwareModal() {
            document.getElementById('publishSoftwareModal').classList.add('active');
        }

        function closePublishSoftwareModal() {
            document.getElementById('publishSoftwareModal').classList.remove('active');
        }

        function handlePublishSoftwareSubmit(e) {
            e.preventDefault();
            const title = document.getElementById('pubTitle').value;
            const cat = document.getElementById('pubCategory').value;
            const ver = document.getElementById('pubVersion').value;
            const price = parseFloat(document.getElementById('pubPrice').value) || 99;
            const desc = document.getElementById('pubDesc').value;

            // Enterprise CoreSync Engine Logic
            const id = 'custom_' + Date.now();
            softwareCatalog[id] = {
                title: title,
                icon: cat === 'mobile' ? '📱' : cat === 'sdk' ? '🧩' : cat === 'pos' ? '⚡' : '💻',
                version: ver,
                price: price,
                desc: desc,
                category: cat,
                os: cat === 'mobile' ? 'iOS / Android' : 'Cross-Platform'
            };

            const newCard = document.createElement('div');
            newCard.className = 'software-card';
            newCard.setAttribute('data-category', cat);
            newCard.innerHTML = `
                <span class="software-card-badge ds-u22">New Founder Release ★</span>
                <div>
                    <div class="software-card-top">
                        <div class="software-icon-wrap">${softwareCatalog[id].icon}</div>
                        <div>
                            <div class="software-info-title">${title}</div>
                            <div class="software-info-version">
                                <span>${ver}</span>
                                <span class="platform-pill">${softwareCatalog[id].os}</span>
                            </div>
                        </div>
                    </div>
                    <p class="software-desc">${desc}</p>
                    <ul class="software-features-list">
                        <li class="software-feature-item">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            Encrypted Digital License with Live Updates
                        </li>
                        <li class="software-feature-item">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            Direct Gateway & Automated Invoicing Integration
                        </li>
                    </ul>
                </div>
                <div class="software-card-bottom">
                    <div class="software-price-wrap">
                        <span class="software-price-amount">€ ${price}</span>
                        <span class="software-price-unit">Certified License</span>
                    </div>
                    <div class="software-btn-group">
                        <button type="button" class="btn-software-trial" onclick="openSoftwareModal('${id}', 'trial')">Try Free</button>
                        <button type="button" class="btn-software-buy" onclick="openSoftwareModal('${id}', 'buy')">Buy License</button>
                    </div>
                </div>
            `;

            const grid = document.getElementById('softwareGridContainer');
            grid.insertBefore(newCard, grid.firstChild);

            closePublishSoftwareModal();
            showPortalToast(`🚀 Successfully published [${title}] to the Software Hub!`);
        }

        
        /* -----------------------------------------------------====
           Desktop Software Interactive OS Simulator
           -----------------------------------------------------==== */
        let currentSimApp = 'taxsync';
        let generatedDigipoortXml = '';

        function openDesktopSimulatorModal(appId = 'taxsync') {
            currentSimApp = appId;
            const sw = softwareCatalog[appId] || softwareCatalog.taxsync;
            const titleEl = document.getElementById('simAppTitle');
            if (titleEl) titleEl.innerText = `${sw.title} ${sw.version}`;

            switchSimulatorTab('app');
            recalcTaxSyncSimulator();
            document.getElementById('desktopSimulatorModal').classList.add('active');
            showPortalToast(`💻 Interactive sandbox launched for [${sw.title}]!`);
        }

        function closeDesktopSimulatorModal() {
            document.getElementById('desktopSimulatorModal').classList.remove('active');
        }

        function switchSimulatorTab(tab) {
            const btnApp = document.getElementById('simTabBtn-app');
            const btnSpecs = document.getElementById('simTabBtn-specs');
            const contentApp = document.getElementById('simContent-app');
            const contentSpecs = document.getElementById('simContent-specs');

            if (tab === 'app') {
                btnApp.classList.add('active');
                btnSpecs.classList.remove('active');
                contentApp.style.display = 'grid';
                contentSpecs.style.display = 'none';
            } else {
                btnApp.classList.remove('active');
                btnSpecs.classList.add('active');
                contentApp.style.display = 'none';
                contentSpecs.style.display = 'grid';
            }
        }

        function switchSimSidebar(item) {
            document.querySelectorAll('.os-sidebar-btn').forEach(btn => btn.classList.remove('active'));
            const target = document.getElementById(`simSide-${item}`);
            if (target) target.classList.add('active');
        }

        function recalcTaxSyncSimulator() {
            const omzet21 = parseFloat(document.getElementById('simOmzet21').value) || 0;
            const omzet9 = parseFloat(document.getElementById('simOmzet9').value) || 0;
            const voorb = parseFloat(document.getElementById('simVoorbelasting').value) || 0;

            const btw21 = omzet21 * 0.21;
            const btw9 = omzet9 * 0.09;
            const netPay = (btw21 + btw9) - voorb;

            document.getElementById('simResBtw21').innerText = `€ ${btw21.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            document.getElementById('simResBtw9').innerText = `€ ${btw9.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            document.getElementById('simResDeduct').innerText = `- € ${voorb.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            
            const netEl = document.getElementById('simResNetPay');
            netEl.innerText = `€ ${netPay.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            if (netPay < 0) {
                netEl.style.color = '#34d399';
                netEl.innerText = `Refund: € ${Math.abs(netPay).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            } else {
                netEl.style.color = 'var(--gold)';
            }
        }

        function runAiComplianceAudit() {
            switchSimSidebar('audit');
            const consoleBox = document.getElementById('simConsoleBox');
            const titleEl = document.getElementById('simConsoleTitle');
            const contentEl = document.getElementById('simXmlContent');

            consoleBox.style.display = 'block';
            titleEl.innerText = '🛡️ Smart Tax Compliance Audit Report (AWR Art. 52):';
            
            contentEl.innerText = `[S&R AUDIT ENGINE v2.4 - EXECUTION TIME: 2026-10-06 12:45:00]
----------------------------------------------------------------------
[DEMO] AWR Article 52 Ledger Check: Simulated (Not submitted to Belastingdienst)
[DEMO] BTW (21% & 9%): Cálculo fiscal de demostración ilustrativo; resultado no verificado de forma independiente
[DEMO] PEPPOL BIS Billing 3.0 Format Check: Simulated (Integration not verified)
[DEMO] Local Encryption Check: Simulated (Security not independently audited)
----------------------------------------------------------------------
STATUS: DEMO — SAMPLE XML GENERATED FOR REVIEW; NOT VERIFIED BY BELASTINGDIENST`;
            
            showPortalToast('🛡️ Simulación de demostración completada (no enviado a Belastingdienst; sin auditoría independiente).');
        }

        function exportDigipoortXml() {
            switchSimSidebar('xml');
            const consoleBox = document.getElementById('simConsoleBox');
            const titleEl = document.getElementById('simConsoleTitle');
            const contentEl = document.getElementById('simXmlContent');

            const omzet21 = parseFloat(document.getElementById('simOmzet21').value) || 0;
            const omzet9 = parseFloat(document.getElementById('simOmzet9').value) || 0;
            const voorb = parseFloat(document.getElementById('simVoorbelasting').value) || 0;
            const btw21 = (omzet21 * 0.21).toFixed(2);
            const btw9 = (omzet9 * 0.09).toFixed(2);
            const netPay = ((omzet21 * 0.21 + omzet9 * 0.09) - voorb).toFixed(2);

            generatedDigipoortXml = `<?xml version="1.0" encoding="UTF-8"?>
<AangifteOmzetbelasting xmlns="http://www.nltaxonomie.nl/sbr/2026/bd" period="2026-Q3">
  <Header>
    <SoftwareVendor>S&R CoreSync</SoftwareVendor>
    <SoftwarePackage>S&R TaxSync Desktop</SoftwarePackage>
    <SoftwareVersion>2.4 Pro</SoftwareVersion>
    <MessageTimestamp>2026-10-06T12:45:00</MessageTimestamp>
  </Header>
  <Belastingplichtige>
    <Handelsnaam>S&R CoreSync</Handelsnaam>
  </Belastingplichtige>
  <Rubrieken>
    <!-- 1a. Leveringen/diensten belast met hoog tarief (21%) -->
    <Rubriek1a>
      <Omzet>${omzet21}</Omzet>
      <Omzetbelasting>${btw21}</Omzetbelasting>
    </Rubriek1a>
    <!-- 1b. Leveringen/diensten belast met laag tarief (9%) -->
    <Rubriek1b>
      <Omzet>${omzet9}</Omzet>
      <Omzetbelasting>${btw9}</Omzetbelasting>
    </Rubriek1b>
    <!-- 5b. Voorbelasting -->
    <Rubriek5b>
      <Voorbelasting>${voorb}</Voorbelasting>
    </Rubriek5b>
    <!-- 5g. Totaal te betalen / terug te vragen -->
    <Rubriek5g>
      <Totaal>${netPay}</Totaal>
    </Rubriek5g>
  </Rubrieken>
</AangifteOmzetbelasting>`;

            consoleBox.style.display = 'block';
            titleEl.innerText = '📄 Official Tax Return File (Digipoort SBR XML):';
            contentEl.innerText = generatedDigipoortXml;
            showPortalToast('⚡ Digipoort XML audit payload generated and signed successfully!');
        }

        function downloadGeneratedTaxXml() {
            if (!generatedDigipoortXml) {
                exportDigipoortXml();
            }
            const blob = new Blob([generatedDigipoortXml], { type: 'application/xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Belastingdienst_Aangifte_Q3_2026.xml`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showPortalToast('📁 Official Digipoort XML file downloaded to your device!');
        }

        /* -----------------------------------------------------====
           International Payment Gateway & Digital Licensing (Mollie iDEAL & Stripe)
           -----------------------------------------------------==== */
        let currentCheckoutApp = 'taxsync';
        let selectedGateway = 'ideal';

        function openSoftwareCheckoutModal(appId = 'taxsync') {
            currentCheckoutApp = appId;
            const sw = softwareCatalog[appId] || softwareCatalog.taxsync;

            document.getElementById('chkAppTitle').innerText = sw.title;
            document.getElementById('chkAppIcon').innerText = sw.icon;
            document.getElementById('chkAppLicenseType').innerText = `Full Commercial License (${sw.version}) • Includes Official VAT Invoice`;

            const netPrice = sw.price;
            const vat = Math.round(netPrice * 0.21 * 100) / 100;
            const total = Math.round((netPrice + vat) * 100) / 100;

            document.getElementById('chkNetPrice').innerText = `€ ${netPrice.toFixed(2)}`;
            document.getElementById('chkVatAmount').innerText = `€ ${vat.toFixed(2)}`;
            document.getElementById('chkTotalPrice').innerText = `€ ${total.toFixed(2)}`;
            document.getElementById('chkBtnText').innerText = `Confirm Secure Payment & Issue Invoice (€ ${total.toFixed(2)})`;

            // Enterprise CoreSync Engine Logic
            document.getElementById('chkSuccessBox').style.display = 'none';
            document.getElementById('chkBtnSubmit').style.display = 'flex';
            document.getElementById('chkBtnSpinner').style.display = 'none';

            selectPaymentGateway('ideal');
            document.getElementById('softwareCheckoutModal').classList.add('active');
        }

        function closeSoftwareCheckoutModal() {
            document.getElementById('softwareCheckoutModal').classList.remove('active');
        }

        function selectPaymentGateway(type) {
            selectedGateway = type;
            ['ideal', 'card', 'sepa'].forEach(gw => {
                const card = document.getElementById(`gwCard-${gw}`);
                const input = document.getElementById(`gwInput-${gw}`);
                if (card) card.classList.toggle('selected', gw === type);
                if (input) input.style.display = (gw === type) ? 'block' : 'none';
            });
        }

        function executeCheckoutPayment() {
            const sw = softwareCatalog[currentCheckoutApp] || softwareCatalog.taxsync;
            const btn = document.getElementById('chkBtnSubmit');
            const spinner = document.getElementById('chkBtnSpinner');
            const text = document.getElementById('chkBtnText');
            const successBox = document.getElementById('chkSuccessBox');

            btn.disabled = true;
            spinner.style.display = 'inline-block';
            text.innerText = 'Connecting securely to payment gateway and authenticating license...';

            setTimeout(() => {
                btn.disabled = false;
                spinner.style.display = 'none';
                btn.style.display = 'none';

                // Enterprise CoreSync Engine Logic
                const proKey = generateCryptoLicenseKey(`PRO-${currentCheckoutApp.toUpperCase()}`);
                document.getElementById('chkSuccessKey').innerText = proKey;
                successBox.style.display = 'block';

                // Enterprise CoreSync Engine Logic
                const netPrice = sw.price;
                const vat = Math.round(netPrice * 0.21 * 100) / 100;
                const total = Math.round((netPrice + vat) * 100) / 100;
                const invNum = `INV-2026-0${Math.floor(84 + Math.random() * 20)}`;
                const clientName = `S&R Enterprise Licensee (${sw.title})`;
                const gwLabel = selectedGateway === 'ideal' ? 'Mollie iDEAL ✓' : selectedGateway === 'card' ? 'Stripe Card ✓' : 'SEPA B2B Direct ✓';

                // Enterprise CoreSync Engine Logic
                const tbody = document.getElementById('invoicesTableBody');
                if (tbody) {
                    const tr = document.createElement('tr');
                    tr.setAttribute('data-status', 'paid');
                    tr.innerHTML = `
                        <td class="font-num">${invNum}</td>
                        <td>${clientName}</td>
                        <td class="font-num">€ ${netPrice.toLocaleString()}</td>
                        <td class="font-num">€ ${vat.toLocaleString()} (21% BTW)</td>
                        <td class="font-num tx-amount-highlight">€ ${total.toLocaleString()}</td>
                        <td><span class="status-badge status-completed">Paid via ${gwLabel}</span></td>
                        <td>
                            <button type="button" class="table-action-btn" onclick="previewInvoiceModal('${invNum}', '${clientName}', ${netPrice}, ${vat}, ${total}, 'Paid via ${gwLabel}', '2026-10-06', 'BTW 21%')">Preview Invoice</button>
                        </td>
                    `;
                    tbody.insertBefore(tr, tbody.firstChild);
                    
                    const countAll = document.getElementById('count-all');
                    const countPaid = document.getElementById('count-paid');
                    if (countAll) countAll.innerText = parseInt(countAll.innerText || '3') + 1;
                    if (countPaid) countPaid.innerText = parseInt(countPaid.innerText || '2') + 1;
                }

                // Enterprise CoreSync Engine Logic
                const btnViewInv = document.getElementById('chkBtnViewInvoice');
                btnViewInv.onclick = () => {
                    closeSoftwareCheckoutModal();
                    previewInvoiceModal(invNum, clientName, netPrice, vat, total, `Paid via ${gwLabel}`, '2026-10-06', 'BTW 21%');
                };

                showPortalToast(`🎉 Payment settled successfully. Invoice [${invNum}] issued and license activated!`);
            }, 1200);
        }

        // Enterprise CoreSync Engine Logic
        window.addEventListener('DOMContentLoaded', function() {
            const urlParams = new URLSearchParams(window.location.search);
            const hash = window.location.hash;
            if (urlParams.get('sandbox')) {
                const targetApp = urlParams.get('sandbox');
                if (typeof switchPortalTab === 'function') switchPortalTab('software');
                openDesktopSimulatorModal(targetApp);
            } else if (urlParams.get('checkout') || urlParams.get('action') === 'checkout') {
                const targetApp = urlParams.get('app') || urlParams.get('checkout') || 'taxsync';
                if (typeof switchPortalTab === 'function') switchPortalTab('software');
                openSoftwareCheckoutModal(targetApp);
            } else if (hash === '#software') {
                if (typeof switchPortalTab === 'function') switchPortalTab('software');
            } else if (urlParams.get('modal') === 'pdf' || hash === '#pdf') {
                openExecutivePdfModal();
            } else if (urlParams.get('tour') === '1' || hash === '#tour') {
                setTimeout(startGuidedTour, 300);
            }
        });


        // Enterprise CoreSync Engine Logic
        window.addEventListener('DOMContentLoaded', restoreSavedBrandSettings);


        // Enterprise CoreSync Engine Logic
        document.addEventListener('keydown', function(e) {
            const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
            if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
                return;
            }
            if (e.key === 'p' || e.key === 'P' || e.key === 'f' || e.key === 'F') {
                e.preventDefault();
                togglePresentationMode();
            } else if (e.key === 't' || e.key === 'T') {
                e.preventDefault();
                startGuidedTour();
            } else if (e.key === 'Escape') {
                if (typeof isPresentationActive !== 'undefined' && isPresentationActive) togglePresentationMode();
                if (typeof endGuidedTour === 'function') endGuidedTour();
                if (typeof closeExecutivePdfModal === 'function') closeExecutivePdfModal();
            }
        });
    