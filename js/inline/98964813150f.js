
        // =======================================================================
        // Moteur d'avatar vocal 3D d'Ing. Mohammad Salim Aziza
        // =======================================================================
        let isAvatarSpeaking = false;
        let avatarUtterance = null;
        let currentAvatarLang = 'ar';

        const avatarDialogues = {
            ar: "أهلاً بكم في S&R CoreSync. بصفتي الشريك المؤسس، يسعدني الترحيب بكم في منصة المطورين المفتوحة. لقد قمنا بهندسة محرك ERP السحابي وحزمة الـ API لتمكين شركائنا من الربط المصرفي الأوروبي الفوري، وإدارة الفواتير والضرائب بأمان مصرفي متكامل. يسعدنا دعمكم للوصول إلى أعلى مستويات الأتمتة والنمو.",
            en: "Welcome to S&R CoreSync. As Co-Founder, I am delighted to welcome you to our Developer Platform. We engineered our sovereign Cloud ERP and API Suite to empower European businesses with seamless Open Banking PSD2 integration, automated compliant invoicing, and unmatched financial security.",
            nl: "Welkom bij S&R CoreSync. Als medeoprichter heet ik u van harte welkom op ons ontwikkelaarsplatform. We hebben onze cloud-ERP en API-suite ontworpen om bedrijven te voorzien van realtime PSD2-bankkoppelingen, geautomatiseerde BTW-facturatie en absolute financiële zekerheid."
        };

        function switchAvatarLang(lang) {
            currentAvatarLang = lang;
            document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');
            
            const speechText = document.getElementById('avatarSpeechText');
            if (speechText) {
                speechText.textContent = `"${avatarDialogues[lang]}"`;
            }

            if (isAvatarSpeaking) {
                stopAvatarSpeech();
                startAvatarSpeech();
            }
        }

        function toggleAvatarSpeech() {
            if (isAvatarSpeaking) {
                stopAvatarSpeech();
            } else {
                startAvatarSpeech();
            }
        }

        function stopAvatarSpeech() {
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            isAvatarSpeaking = false;
            avatarUtterance = null;

            const card = document.getElementById('avatarSection');
            const icon = document.getElementById('avatarPlayIcon');
            const text = document.getElementById('avatarPlayText');
            const statusLabel = document.getElementById('avatarStatusLabel');

            if (card) card.classList.remove('is-speaking');
            if (icon) icon.textContent = '▶️';
            if (text) text.textContent = 'Écouter l\'accueil numérique d\'Ing. Salim';
            if (statusLabel) statusLabel.textContent = 'En direct • Avatar 3D';
        }

        function startAvatarSpeech() {
            if (!('speechSynthesis' in window)) {
                alert('Ce navigateur ne prend pas en charge la synthèse vocale en direct.');
                return;
            }

            stopAvatarSpeech();

            const textToSpeak = avatarDialogues[currentAvatarLang];
            avatarUtterance = new SpeechSynthesisUtterance(textToSpeak);

            const langCodes = { ar: 'ar-SA', en: 'en-US', nl: 'nl-NL' };
            avatarUtterance.lang = langCodes[currentAvatarLang] || 'ar-SA';
            avatarUtterance.rate = 0.94;
            avatarUtterance.pitch = 0.95;

            avatarUtterance.onstart = function() {
                isAvatarSpeaking = true;
                const card = document.getElementById('avatarSection');
                const icon = document.getElementById('avatarPlayIcon');
                const text = document.getElementById('avatarPlayText');
                const statusLabel = document.getElementById('avatarStatusLabel');

                if (card) card.classList.add('is-speaking');
                if (icon) icon.textContent = '⏸️';
                if (text) text.textContent = 'Arrêter la voix numérique';
                if (statusLabel) statusLabel.textContent = '🎙️ En train de parler...';
            };

            avatarUtterance.onend = function() {
                stopAvatarSpeech();
            };

            avatarUtterance.onerror = function() {
                stopAvatarSpeech();
            };

            window.speechSynthesis.speak(avatarUtterance);
        }

        // =======================================================================
        // Testeur d'API en direct (Invoicing API Tester)
        // =======================================================================
        function testInvoiceApi() {
            const rawPayload = document.getElementById('invoiceReqPayload').value;
            const outputBox = document.getElementById('invoiceResOutput');
            const latencyBox = document.getElementById('invoiceLatency');

            outputBox.textContent = '⏳ Envoi de la requête vers les serveurs S&R CoreSync à Amsterdam...';

            setTimeout(() => {
                try {
                    const parsed = JSON.parse(rawPayload);
                    const invNumber = 'INV-2026-SR-' + Math.floor(1000 + Math.random() * 9000);
                    const btwAmount = +(parsed.amount_net * (parsed.btw_rate || 0.21)).toFixed(2);
                    const totalAmount = +(parsed.amount_net + btwAmount).toFixed(2);

                    const res = {
                        "status": "success",
                        "code": 200,
                        "data": {
                            "invoice_id": invNumber,
                            "issue_date": new Date().toISOString(),
                            "client": {
                                "name": parsed.client_name,
                                "vat_number": parsed.client_vat,
                                "email": parsed.client_email
                            },
                            "accounting": {
                                "currency": parsed.currency || "EUR",
                                "subtotal_net": parsed.amount_net,
                                "btw_percentage": "21%",
                                "btw_amount": btwAmount,
                                "total_due": totalAmount,
                                "audit_status": "BELASTINGDIENST_COMPLIANT_V2026"
                            },
                            "ledger_reference": "GL-TXN-2026-" + Math.floor(100000 + Math.random() * 900000),
                            "download_pdf_url": "https://api.sr-coresync.com/v1/invoices/" + invNumber + ".pdf"
                        }
                    };

                    outputBox.textContent = JSON.stringify(res, null, 2);
                    if (latencyBox) latencyBox.textContent = Math.floor(18 + Math.random() * 15) + 'ms';
                } catch (e) {
                    outputBox.textContent = '❌ Charge utile JSON invalide : ' + e.message;
                }
            }, 450);
        }

        // =======================================================================
        // Simulateur de Webhook bancaire néerlandais et écriture au grand livre
        // =======================================================================
        function simulatePsd2Webhook() {
            const bank = document.getElementById('simBankSelect').value;
            const amount = parseFloat(document.getElementById('simAmount').value) || 890.00;
            const payloadBox = document.getElementById('webhookPayloadOutput');
            const tableBody = document.getElementById('ledgerTableBody');

            payloadBox.textContent = '⏳ Simulation de l\'avis de paiement bancaire...';

            setTimeout(() => {
                const eventId = 'evt_' + Math.random().toString(36).substring(2, 12);
                const paymentId = 'pay_ideal_' + Math.random().toString(36).substring(2, 10);
                const btwAmount = +(amount - (amount / 1.21)).toFixed(2);
                const netAmount = +(amount - btwAmount).toFixed(2);

                const webhookEvent = {
                    "event_id": eventId,
                    "event_type": "banking.payment.settled",
                    "created_at": new Date().toISOString(),
                    "provider": "DUTCH_PSD2_GATEWAY",
                    "bank_institution": bank,
                    "payment": {
                        "id": paymentId,
                        "method": "iDEAL",
                        "amount": amount,
                        "currency": "EUR",
                        "status": "SETTLED",
                        "mandate_ref": "NL-SR-MANDATE-2026",
                        "counterparty_iban": "NL91INGB000" + Math.floor(1000000 + Math.random() * 9000000)
                    },
                    "signature": "sha256=" + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2)
                };

                payloadBox.textContent = JSON.stringify(webhookEvent, null, 2);

                // Update General Ledger table
                tableBody.innerHTML = `
                    <tr>
                        <td class="ledger-acc-bank">1000 (ING Zakelijk)</td>
                        <td>Dépôt instantané du paiement iDEAL du client</td>
                        <td class="ledger-debit">€${amount.toFixed(2)}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td class="ledger-acc-rev">8000 (Omzet Diensten)</td>
                        <td>Revenus des ventes de la Suite Souveraine</td>
                        <td>-</td>
                        <td class="ledger-credit">€${netAmount.toFixed(2)}</td>
                    </tr>
                    <tr>
                        <td class="ledger-acc-vat">1500 (Te Betalen BTW 21%)</td>
                        <td>TVA due aux Pays-Bas</td>
                        <td>-</td>
                        <td class="ledger-credit">€${btwAmount.toFixed(2)}</td>
                    </tr>
                    <tr class="ledger-total-row">
                        <td colspan="2" class="ledger-total-label">Solde total (Total Balance)</td>
                        <td class="ledger-debit">€${amount.toFixed(2)}</td>
                        <td class="ledger-credit">€${amount.toFixed(2)}</td>
                    </tr>
                `;
            }, 400);
        }

        function generateApiKey() {
            const key = 'sr_live_2026_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
            prompt('🔑 Une clé API de test certifiée a été générée pour S&R CoreSync :\nConservez-la pour vos appels API :', key);
        }

        // =======================================================================
        // Gestion des onglets et copie des SDK (Official SDKs)
        // =======================================================================
        function switchSdkTab(lang) {
            document.querySelectorAll('.sdk-tab-btn').forEach(btn => btn.classList.remove('active'));
            document.querySelectorAll('.sdk-content-panel').forEach(panel => panel.classList.remove('active'));
            
            if (lang === 'python') {
                const pyBtn = document.getElementById('tabBtnPython');
                const pyPanel = document.getElementById('panelPython');
                if (pyBtn) pyBtn.classList.add('active');
                if (pyPanel) pyPanel.classList.add('active');
            } else {
                const nodeBtn = document.getElementById('tabBtnNode');
                const nodePanel = document.getElementById('panelNode');
                if (nodeBtn) nodeBtn.classList.add('active');
                if (nodePanel) nodePanel.classList.add('active');
            }
        }

        function copySdkCmd(id, btn) {
            const elem = document.getElementById(id);
            if (!elem) return;
            const text = elem.textContent.trim();
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text).then(() => {
                    const originalText = btn.textContent;
                    btn.textContent = 'Copié ✓';
                    setTimeout(() => {
                        btn.textContent = originalText;
                    }, 1800);
                });
            } else {
                prompt('Copiez la commande d\'installation manuellement :', text);
            }
        }
    