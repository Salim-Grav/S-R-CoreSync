

        // Catalog Packages matching workers/lib/ai-concierge.js

        const CATALOG_PACKAGES = {

            starter: {

                id: 'SRC-ERP-START-2026',

                name: { ar: 'باقة Core Starter ERP Suite', en: 'Core Starter ERP Suite', nl: 'Core Starter ERP Suite' },

                price: '€1,490 / شهرياً',

                badge: 'ENTERPRISE ERP CORE',

                img: './assets/social-8k-branding/whatsapp/catalog/whatsapp-catalog-erp-starter-8k.png',

                description: {

                    ar: 'نظام إدارة موارد المؤسسات السحابي السيادي مع دفتر الأستاذ التلقائي، والفوترة الضريبية المتوافقة مع BTW والأنظمة الأوروبية، وبوابات الدفع الإلكتروني.',

                    en: 'Sovereign cloud ERP with automated general ledger, Dutch BTW/EU tax compliant invoicing, and Stripe/iDEAL integration.',

                    nl: 'Soevereine cloud-ERP met geautomatiseerd grootboek, BTW-conforme facturatie en Stripe/iDEAL integratie.'

                },

                link: 'https://sr-coresync.com/#pricing'

            },

            pro: {

                id: 'SRC-AI-PRO-2026',

                name: { ar: 'باقة Business Pro Suite (ERP + AI)', en: 'Business Pro Suite (ERP + AI)', nl: 'Business Pro Suite (ERP + AI)' },

                price: '€2,890 / شهرياً',

                badge: 'MOST POPULAR - B2B PRO',

                img: './assets/social-8k-branding/whatsapp/catalog/whatsapp-catalog-business-pro-8k.png',

                description: {

                    ar: 'الحل الأكثر طلباً: دمج الـ ERP مع وكلاء الذكاء الاصطناعي المستقلين (Autonomous AI Agents)، وتكامل البنوك اللحظي PSD2، وأتمتة خطوط المبيعات بنسبة 99.9% SLA.',

                    en: 'Our most popular tier: full ERP integrated with Autonomous AI Agents, real-time PSD2 banking, and high-availability 99.9% European SLA.',

                    nl: 'Onze populairste tier: complete ERP gecombineerd met Autonome AI-agents, realtime PSD2-bankieren en 99.9% SLA.'

                },

                link: 'https://sr-coresync.com/#pricing'

            },

            enterprise: {

                id: 'SRC-SOV-ENT-2026',

                name: { ar: 'باقة Sovereign Enterprise Cloud & AI', en: 'Sovereign Enterprise Cloud & AI', nl: 'Sovereign Enterprise Cloud & AI' },

                price: '€5,400 / شهرياً',

                badge: 'MISSION CRITICAL SOVEREIGN',

                img: './assets/social-8k-branding/whatsapp/catalog/whatsapp-catalog-sovereign-enterprise-8k.png',

                description: {

                    ar: 'بنية سحابية سيادية خاصة معزولة في أمستردام، نماذج ذكاء اصطناعي خاصة بالمنشأة (Proprietary LLM) لضمان الخصوصية والامتثال لـ GDPR/ISO مع كونسيرج VIP 24/7.',

                    en: 'Dedicated sovereign cloud infrastructure in Amsterdam with proprietary on-premise LLMs, GDPR/ISO compliance, and 24/7 VIP concierge.',

                    nl: 'Toegewijde soevereine cloud in Amsterdam met eigen LLM-modellen, GDPR/ISO-conformiteit en 24/7 VIP concierge.'

                },

                link: 'https://sr-coresync.com/#pricing'

            }

        };



        const FOUNDERS = {

            cto: { name: 'م. محمد سليم عزيزة', phone: '+31 6 31069433', wa: 'https://wa.me/31631069433' },

            cfo: { name: 'أ. محمد رائد كعكة', phone: '+31 6 36279435', wa: 'https://wa.me/31636279435' },

            companyPhone: '+31 6 1811 1116',

            companyWa: 'https://wa.me/31618111116'

        };



        let currentChannel = 'whatsapp';

        let isAudioEnabled = false;



        function switchChannel(channel) {

            currentChannel = channel;

            const waBtn = document.getElementById('btn-wa-mode');

            const tgBtn = document.getElementById('btn-tg-mode');

            const chatHeader = document.getElementById('chat-header');

            const chatTitle = document.getElementById('chat-title');

            const chatSubtitle = document.getElementById('chat-subtitle');

            const telChannel = document.getElementById('telemetry-channel');



            if (channel === 'whatsapp') {

                waBtn.classList.add('active');

                tgBtn.classList.remove('active');

                chatHeader.className = 'chat-header wa-mode';

                chatTitle.innerHTML = '<span>S&amp;R CoreSync Concierge</span><span class="verified-badge">✓</span>';

                chatSubtitle.textContent = 'حساب أعمال رسمي موثّق • +31 618111116';

                telChannel.textContent = 'WhatsApp Cloud API';

            } else {

                tgBtn.classList.add('active');

                waBtn.classList.remove('active');

                chatHeader.className = 'chat-header tg-mode';

                chatTitle.innerHTML = '<span>S&amp;R CoreSync Bot</span><span class="verified-badge">🤖</span>';

                chatSubtitle.textContent = 'بوت تيليجرام الرسمي المعتمد • @SRCoreSyncBot';

                telChannel.textContent = 'Telegram Bot API';

            }

            updateInspector({ switchedChannel: channel, timestamp: new Date().toISOString() });

        }



        function toggleAudioReading() {

            isAudioEnabled = !isAudioEnabled;

            const btn = document.getElementById('voice-toggle');

            const icon = document.getElementById('voice-icon');

            const text = document.getElementById('voice-text');

            if (isAudioEnabled) {

                btn.style.background = 'rgba(16, 185, 129, 0.25)';

                btn.style.borderColor = '#10b981';

                icon.textContent = '🔊';

                text.textContent = 'الصوت مفعل';

                speakText('تم تفعيل المساعد الصوتي التنفيذي لشركة S&R CoreSync');

            } else {

                btn.style.background = 'rgba(255, 255, 255, 0.06)';

                btn.style.borderColor = 'var(--border-gold)';

                icon.textContent = '🔇';

                text.textContent = 'الصوت معطل';

                if ('speechSynthesis' in window) window.speechSynthesis.cancel();

            }

        }



        function speakText(text) {

            if (!isAudioEnabled || !('speechSynthesis' in window)) return;

            window.speechSynthesis.cancel();

            const cleanText = text.replace(/[*#_~`]/g, '').slice(0, 200);

            const utterance = new SpeechSynthesisUtterance(cleanText);

            const isArabic = /[\u0600-\u06FF]/.test(cleanText);

            utterance.lang = isArabic ? 'ar-SA' : 'en-US';

            utterance.rate = 1.0;

            window.speechSynthesis.speak(utterance);

        }



        function detectLanguage(text) {

            if (!text) return 'ar';

            if (/[\u0600-\u06FF]/.test(text)) return 'ar';

            const lower = text.toLowerCase();

            const nlKeys = ['hallo', 'wat', 'kost', 'pakket', 'prijs', 'bedrijf', 'graag', 'informatie', 'afspraak', 'soeverein'];

            const deKeys = ['hallo', 'preis', 'paket', 'unternehmen', 'termin', 'kosten', 'beratung'];

            if (nlKeys.some(k => lower.includes(k))) return 'nl';

            if (deKeys.some(k => lower.includes(k))) return 'de';

            return 'en';

        }



        function classifyIntent(text) {

            const raw = String(text || '').toLowerCase();

            if (raw.includes('سليم') || raw.includes('salim') || raw.includes('رائد') || raw.includes('raed') ||

                raw.includes('اجتماع') || raw.includes('meeting') || raw.includes('appointment') || raw.includes('afspraak') ||

                raw.includes('استشارة') || raw.includes('consultation') || raw.includes('مكالمة') || raw.includes('call')) {

                return 'VIP_MEETING';

            }

            if (raw.includes('sovereign') || raw.includes('enterprise') || raw.includes('سيادي') || raw.includes('حكوم') ||

                raw.includes('مؤسسات كبرى') || raw.includes('خوادم خاصة') || raw.includes('dedicated') || raw.includes('gdpr') ||

                raw.includes('iso') || raw.includes('5400') || raw.includes('5,400')) {

                return 'SOVEREIGN_CLOUD';

            }

            if (raw.includes('ذكاء') || raw.includes('اصطناعي') || raw.includes('ai') || raw.includes('وكلاء') ||

                raw.includes('agents') || raw.includes('أتمتة') || raw.includes('automation') || raw.includes('pro') ||

                raw.includes('2890') || raw.includes('2,890')) {

                return 'AI_INQUIRY';

            }

            if (raw.includes('erp') || raw.includes('محاسب') || raw.includes('accounting') || raw.includes('فواتير') ||

                raw.includes('invoice') || raw.includes('ضرائب') || raw.includes('btw') || raw.includes('vat') ||

                raw.includes('starter') || raw.includes('1490') || raw.includes('1,490')) {

                return 'ERP_INQUIRY';

            }

            if (raw.includes('سعر') || raw.includes('أسعار') || raw.includes('price') || raw.includes('cost') ||

                raw.includes('prijs') || raw.includes('kosten') || raw.includes('كتالوج') || raw.includes('catalog') ||

                raw.includes('باقات') || raw.includes('packages')) {

                return 'PRICING_QUOTE';

            }

            return 'GENERAL_GREETING';

        }



        function generateLocalReply(userMessage) {

            const lang = detectLanguage(userMessage);

            const intent = classifyIntent(userMessage);

            let reply = '';

            let matchedPackage = null;

            let actions = [];



            if (intent === 'VIP_MEETING') {

                if (lang === 'ar') {

                    reply = 'يسعدنا للغاية ترتيب جلسة استشارية تنفيذية مباشرة مع مؤسسي الشركة.\n\n👤 المؤسس التقني والذكاء الاصطناعي:\nم. محمد سليم عزيزة | CTO\n📞 واتساب: +31 6 31069433\n\n👤 الشريك المؤسس للشؤون المالية ونظم الـ ERP:\nأ. محمد رائد كعكة | CFO\n📞 واتساب: +31 6 36279435\n\nيمكنكم حجز الجلسة مباشرة عبر بوابتنا: https://sr-coresync.com/#booking';

                } else if (lang === 'nl') {

                    reply = 'Wij plannen graag een exclusief adviesgesprek in met onze oprichters.\n\n👤 CTO & AI Lead: Ir. Mohammad Salim Aziza (+31 6 31069433)\n👤 CFO & ERP Lead: Mohammad Raed Kaakeh (+31 6 36279435)\n\nBoek direct via: https://sr-coresync.com/nl/#booking';

                } else {

                    reply = 'We would be honored to arrange an executive consultation with our co-founders.\n\n👤 CTO & Cloud AI Architect: Eng. Mohammad Salim Aziza (+31 6 31069433)\n👤 CFO & ERP Consultant: Mohammad Raed Kaakeh (+31 6 36279435)\n\nBook your slot: https://sr-coresync.com/#booking';

                }

                actions = [

                    { label: '📅 حجز الجلسة عبر الموقع', url: 'https://sr-coresync.com/#booking' },

                    { label: '💬 محادثة م. سليم عزيزة', url: 'https://wa.me/31631069433' },

                    { label: '💬 محادثة أ. رائد كعكة', url: 'https://wa.me/31636279435' }

                ];

            } else if (intent === 'SOVEREIGN_CLOUD') {

                matchedPackage = CATALOG_PACKAGES.enterprise;

                if (lang === 'ar') {

                    reply = '👑 باقة Sovereign Enterprise Cloud & AI (€5,400 / شهرياً)\n\nالحل السيادي الأقوى للمؤسسات الكبرى والهيئات:\n• بنية سحابية معزولة تماماً في مراكز بيانات أمستردام EU.\n• نماذج ذكاء اصطناعي خاصة بالمنشأة (Proprietary LLMs) دون تدريب خارجي.\n• امتثال كامل وموثق لـ GDPR و ISO 27001.\n• دعم فني وكونسيرج تنفيذي مخصص على مدار 24/7.';

                } else if (lang === 'nl') {

                    reply = '👑 Sovereign Enterprise Cloud & AI (€5.400 / mnd)\n\nDe ultieme soevereine oplossing voor grote ondernemingen:\n• Volledig geïsoleerde private cloud in Amsterdam.\n• Eigen LLM-modellen met 100% GDPR & ISO 27001 conformiteit.\n• 24/7 dedicated VIP concierge en noodrespons.';

                } else {

                    reply = '👑 Sovereign Enterprise Cloud & AI (€5,400 / mo)\n\nOur flagship sovereign infrastructure for large corporations:\n• Dedicated isolated cloud hosted in Amsterdam data centers.\n• Proprietary private LLMs ensuring zero data leakage.\n• Full compliance with EU GDPR and ISO 27001.\n• 24/7 VIP Concierge & SLA guarantee.';

                }

                actions = [

                    { label: '🛡️ تفاصيل الباقة السيادية', url: 'https://sr-coresync.com/#pricing' },

                    { label: '📞 طلب استشارة سيادية', url: 'https://wa.me/31618111116' }

                ];

            } else if (intent === 'AI_INQUIRY') {

                matchedPackage = CATALOG_PACKAGES.pro;

                if (lang === 'ar') {

                    reply = '🤖 باقة Business Pro Suite (ERP + AI) (€2,890 / شهرياً) [الأكثر طلباً ⭐]\n\n• منظومة وكلاء ذكاء اصطناعي مستقلين (Autonomous AI Agents) لإدارة العمليات.\n• ربط بنكي لحظي PSD2 وأتمتة الفواتير ومطابقة الحسابات بنسبة 100%.\n• دعم متعدد اللغات لـ 29 لغة حية مع اتفاقية خدمة أوروبية 99.9% SLA.';

                } else if (lang === 'nl') {

                    reply = '🤖 Business Pro Suite (ERP + AI) (€2.890 / mnd) [Meest Populair ⭐]\n\n• Autonome AI-agents voor workflow-automatisering.\n• Realtime PSD2-bankkoppelingen en automatische BTW-aangifte.\n• 29 talen en 99.9% Europese uptime SLA.';

                } else {

                    reply = '🤖 Business Pro Suite (ERP + AI) (€2,890 / mo) [Most Popular ⭐]\n\n• Autonomous AI Agents for automated operations.\n• Real-time PSD2 banking & automatic European tax/VAT compliance.\n• 29 languages and enterprise 99.9% European SLA.';

                }

                actions = [

                    { label: '🚀 ترقية الباقة الآن', url: 'https://sr-coresync.com/#pricing' },

                    { label: '💬 طلب عرض مخصص', url: 'https://wa.me/31618111116' }

                ];

            } else if (intent === 'ERP_INQUIRY') {

                matchedPackage = CATALOG_PACKAGES.starter;

                if (lang === 'ar') {

                    reply = '💼 باقة Core Starter ERP Suite (€1,490 / شهرياً)\n\n• إدارة موارد المؤسسات السحابية المتكاملة (محاسبة، مخزون، فواتير).\n• نظام ضريبي ومالي معتمد متوافق مع لوائح BTW والاتحاد الأوروبي.\n• تكامل مباشر مع بوابات الدفع Stripe و iDEAL.\n• إمكانية الترقية المرنة مع نمو المنشأة.';

                } else if (lang === 'nl') {

                    reply = '💼 Core Starter ERP Suite (€1.490 / mnd)\n\n• Complete cloud-ERP voor financieel en operationeel beheer.\n• Volledig conform de Nederlandse Belastingdienst en BTW-regels.\n• Naadloze Stripe & iDEAL integratie.';

                } else {

                    reply = '💼 Core Starter ERP Suite (€1,490 / mo)\n\n• Complete cloud ERP managing accounting, inventory, and invoices.\n• European tax/VAT & Dutch BTW compliant ledger.\n• Integrated Stripe & iDEAL payment gateways.';

                }

                actions = [

                    { label: '📋 استعراض باقة Starter', url: 'https://sr-coresync.com/#pricing' },

                    { label: '💬 بدء الاشتراك عبر واتساب', url: 'https://wa.me/31618111116' }

                ];

            } else if (intent === 'PRICING_QUOTE') {

                matchedPackage = CATALOG_PACKAGES.pro;

                if (lang === 'ar') {

                    reply = '📦 قائمة باقات وعروض أسعار S&R CoreSync الرسمية لعام 2026:\n\n1️⃣ Core Starter ERP: €1,490 / شهرياً\n(إدارة الـ ERP والفوترة الضريبية والبنوك)\n\n2️⃣ Business Pro Suite: €2,890 / شهرياً [⭐ الأكثر طلباً]\n(ERP متكامل + وكلاء ذكاء اصطناعي مستقلين + بنوك PSD2)\n\n3️⃣ Sovereign Enterprise: €5,400 / شهرياً\n(سحابة سيادية معزولة في أمستردام + نماذج AI خاصة + دعم VIP)\n\n🔗 جميع الباقات متوفرة في كتالوج واتساب للأعمال الرسمي.';

                } else if (lang === 'nl') {

                    reply = '📦 Officiële Prijzen S&R CoreSync 2026:\n\n1️⃣ Core Starter ERP: €1.490 / mnd\n2️⃣ Business Pro Suite (ERP + AI): €2.890 / mnd [⭐ Meest gekozen]\n3️⃣ Sovereign Enterprise Cloud: €5.400 / mnd (Dedicated cloud & AI)\n\n🔗 Bekijk onze officiële WhatsApp Business catalogus.';

                } else {

                    reply = '📦 Official S&R CoreSync Pricing 2026:\n\n1️⃣ Core Starter ERP: €1,490 / mo\n2️⃣ Business Pro Suite (ERP + AI): €2,890 / mo [⭐ Most Popular]\n3️⃣ Sovereign Enterprise Cloud: €5,400 / mo (Dedicated cloud & Private LLMs)\n\n🔗 Catalog is live in our WhatsApp Business profile.';

                }

                actions = [

                    { label: '📊 فتح جدول مقارنة الأسعار', url: 'https://sr-coresync.com/#pricing' },

                    { label: '🛍️ كتالوج واتساب للأعمال', url: 'https://wa.me/c/31618111116' }

                ];

            } else {

                matchedPackage = CATALOG_PACKAGES.starter;

                if (lang === 'ar') {

                    reply = 'أهلاً وسهلاً بكم في S&R CoreSync! 🌟\nأنا المساعد السيادي الذكي، متواجد لخدمتكم 24/7.\n\nيسرني تزويدكم بالأسعار أو تفاصيل الذكاء الاصطناعي، أو حجز موعد مباشر مع الإدارة.\n\n📞 الهاتف الموحد: ' + FOUNDERS.companyPhone;

                } else if (lang === 'nl') {

                    reply = 'Welkom bij S&R CoreSync! 🌟\nIk ben de zakelijke AI Concierge, 24/7 beschikbaar.\n\nHoe kan ik u van dienst zijn?\n📞 Tel: ' + FOUNDERS.companyPhone;

                } else {

                    reply = 'Welcome to S&R CoreSync! 🌟\nI am your Enterprise AI Concierge, available 24/7.\n\nHow may I assist you today?\n📞 WhatsApp VIP: ' + FOUNDERS.companyPhone;

                }

                actions = [

                    { label: '🌐 البوابة الرسمية', url: 'https://sr-coresync.com' },

                    { label: '💼 باقات الأسعار', url: 'https://sr-coresync.com/#pricing' },

                    { label: '📅 حجز موعد VIP', url: 'https://sr-coresync.com/#booking' }

                ];

            }



            return {

                ok: true,

                detectedLanguage: lang,

                intent: intent,

                reply: reply,

                matchedPackage: matchedPackage,

                actions: actions,

                timestamp: new Date().toISOString()

            };

        }



        function updateTelemetryUI(res, latencyMs) {

            document.getElementById('telemetry-intent').textContent = res.intent;

            

            const langMap = {

                ar: '🇸🇦 Arabic (ar)',

                en: '🇬🇧 English (en)',

                nl: '🇳🇱 Dutch (nl)',

                de: '🇩🇪 German (de)'

            };

            document.getElementById('telemetry-lang').textContent = langMap[res.detectedLanguage] || res.detectedLanguage;

            document.getElementById('telemetry-latency').textContent = latencyMs + ' ms';



            // Matched Package

            const pkg = res.matchedPackage || CATALOG_PACKAGES.pro;

            const pkgBox = document.getElementById('package-preview-box');

            if (pkg) {

                pkgBox.style.display = 'flex';

                document.getElementById('pkg-img').src = pkg.img;

                document.getElementById('pkg-badge').textContent = pkg.badge;

                document.getElementById('pkg-title').textContent = typeof pkg.name === 'object' ? (pkg.name[res.detectedLanguage] || pkg.name.ar) : pkg.name;

                document.getElementById('pkg-price').textContent = pkg.price;

                const desc = typeof pkg.description === 'object' ? (pkg.description[res.detectedLanguage] || pkg.description.ar) : pkg.description;

                document.getElementById('pkg-desc').textContent = desc;

            } else {

                pkgBox.style.display = 'none';

            }

        }



        function updateInspector(data) {

            const el = document.getElementById('json-inspector');

            el.textContent = JSON.stringify(data, null, 2);

        }



        function appendMessage(text, isOutgoing, actions) {

            const chat = document.getElementById('chat-messages');

            const typing = document.getElementById('typing-indicator');

            

            const bubble = document.createElement('div');

            bubble.className = 'message-bubble ' + (isOutgoing ? 'outgoing' : 'incoming');

            bubble.textContent = text;



            if (actions && actions.length > 0) {

                const actionsDiv = document.createElement('div');

                actionsDiv.className = 'bubble-actions';

                actions.forEach(a => {

                    const btn = document.createElement('a');

                    btn.className = 'action-chip-btn';

                    btn.href = a.url;

                    btn.target = '_blank';

                    btn.rel = 'noopener noreferrer';

                    btn.textContent = a.label;

                    actionsDiv.appendChild(btn);

                });

                bubble.appendChild(actionsDiv);

            }



            const timeSpan = document.createElement('span');

            timeSpan.className = 'msg-time';

            const now = new Date();

            const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            timeSpan.textContent = timeStr + (isOutgoing ? ' • أُرسلت' : ' • رد سيادي');

            bubble.appendChild(timeSpan);



            chat.insertBefore(bubble, typing);

            chat.scrollTop = chat.scrollHeight;



            if (!isOutgoing) {

                speakText(text);

            }

        }



        async function processMessage(userText) {

            appendMessage(userText, true);

            const typing = document.getElementById('typing-indicator');

            typing.style.display = 'inline-flex';

            const chat = document.getElementById('chat-messages');

            chat.scrollTop = chat.scrollHeight;



            const startTime = performance.now();

            let result;



            // Attempt local Google Antigravity Agent API first, then cloud worker, fallback to embedded engine

            const localEndpoint = (typeof localStorage !== 'undefined' && localStorage.getItem('sr_agent_endpoint')) || 'http://127.0.0.1:8000/api/ai-concierge';

            try {

                const controller = new AbortController();

                const timeoutId = setTimeout(() => controller.abort(), 3500);

                const resp = await fetch(localEndpoint, {

                    method: 'POST',

                    headers: { 'Content-Type': 'application/json' },

                    body: JSON.stringify({ message: userText, channel: currentChannel }),

                    signal: controller.signal

                });

                clearTimeout(timeoutId);

                if (resp.ok) {

                    result = await resp.json();

                } else {

                    throw new Error('Local micro-service status ' + resp.status);

                }

            } catch (errLocal) {

                try {

                    const controller = new AbortController();

                    const timeoutId = setTimeout(() => controller.abort(), 1800);

                    const resp = await fetch('https://sr-lead-capture.sr-coresync.workers.dev/api/ai-concierge', {

                        method: 'POST',

                        headers: { 'Content-Type': 'application/json' },

                        body: JSON.stringify({ message: userText, channel: currentChannel }),

                        signal: controller.signal

                    });

                    clearTimeout(timeoutId);

                    if (resp.ok) {

                        result = await resp.json();

                    } else {

                        throw new Error('Worker status ' + resp.status);

                    }

                } catch (e) {

                    // Seamless zero-latency fallback to client-side sovereign engine

                    result = generateLocalReply(userText);

                }

            }



            const endTime = performance.now();

            const latencyMs = Math.round(endTime - startTime);



            setTimeout(() => {

                typing.style.display = 'none';

                appendMessage(result.reply, false, result.actions);

                updateTelemetryUI(result, latencyMs);

                updateInspector({

                    channel: currentChannel,

                    userQuery: userText,

                    intentDetected: result.intent,

                    language: result.detectedLanguage,

                    latencyMs: latencyMs,

                    actionsCount: (result.actions || []).length,

                    responseSummary: result.reply.slice(0, 80) + '...',

                    matchedSKU: result.matchedPackage ? result.matchedPackage.id : 'NONE',

                    timestamp: new Date().toISOString()

                });

            }, Math.min(300, latencyMs + 100));

        }



        function handleUserSubmit(event) {

            event.preventDefault();

            const input = document.getElementById('user-input');

            const val = input.value.trim();

            if (!val) return;

            input.value = '';

            processMessage(val);

        }



        function sendQuickPrompt(promptText) {

            processMessage(promptText);

        }

    