
        // Sovereign Markets Data — 3 active hubs only (nl, ar/syria, en/uk)
        const MARKETS = [
            {
                id: 'nl',
                name: 'هولندا (المقر الرئيسي)',
                city: 'أمستردام',
                flag: '🇳🇱',
                code: 'nl',
                lang: 'Nederlands',
                cur: 'EUR',
                vat: '21% BTW',
                lat: 52.37,
                lon: 4.90,
                billing: 'المقر السيادي (KvK / BTW-nummer)',
                types: ['B.V. (ذ.م.م هولندية)', 'N.V. (مساهمة عامة)', 'V.O.F (شراكة تجارية)', 'Eenmanszaak (مؤسسة فردية)']
            },
            {
                id: 'sy',
                name: 'الجمهورية العربية السورية',
                city: 'دمشق',
                flag: '🇸🇾',
                code: 'ar',
                lang: 'العربية (اللغة الرسمية)',
                cur: 'SYP (الليرة السورية)',
                vat: 'لا VAT مطبق (ضريبة المبيعات العامة)',
                lat: 33.51,
                lon: 36.3,
                billing: 'Direct Commercial Invoice',
                types: ['شركة ذات مسؤولية محدودة (LLC)', 'شركة مساهمة عامة (PJSC)', 'مؤسسة فردية (Sole Proprietorship)', 'فرع شركة أجنبية']
            },
            {
                id: 'gb',
                name: 'المملكة المتحدة',
                city: 'لندن',
                flag: '🇬🇧',
                code: 'en',
                lang: 'English (UK)',
                cur: 'GBP',
                vat: '20% VAT',
                lat: 51.50,
                lon: -0.12,
                billing: 'UK Post-Brexit Invoicing',
                types: ['Ltd (Private Limited)', 'PLC (Public Limited)', 'LLP (شراكة محدودة)']
            }
        ];

        let activeOption = 1;
        let selectedMarket = MARKETS[0]; // Default to Netherlands (HQ)
        const AMS_COORDS = { lat: 52.37, lon: 4.90 };
        const VB_W = 1000, VB_H = 560, LAT_TOP = 78, LAT_BOTTOM = -58;

        function proj(lat, lon) {
            return {
                x: (lon + 180) / 360 * VB_W,
                y: (LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM) * VB_H
            };
        }

        // Render Map Pins and Amsterdam Star
        function initMap() {
            const pinsLayer = document.getElementById('pinsLayer');
            const amsPt = proj(AMS_COORDS.lat, AMS_COORDS.lon);
            let pinsHtml = '';

            // AMS HQ Star & Live Radar Pulse
            pinsHtml += `
                <circle class="sr-hq-radar-pulse pulse-1" cx="${amsPt.x.toFixed(1)}" cy="${amsPt.y.toFixed(1)}" r="10"></circle>
                <circle class="sr-hq-radar-pulse pulse-2" cx="${amsPt.x.toFixed(1)}" cy="${amsPt.y.toFixed(1)}" r="18"></circle>
                <circle class="sr-hq-halo" cx="${amsPt.x.toFixed(1)}" cy="${amsPt.y.toFixed(1)}" r="13"></circle>
                <circle class="sr-hq-star" cx="${amsPt.x.toFixed(1)}" cy="${amsPt.y.toFixed(1)}" r="5" onclick="selectMarket('nl')"></circle>
                <circle class="sr-hq-status-dot" cx="${(amsPt.x + 4.5).toFixed(1)}" cy="${(amsPt.y - 4.5).toFixed(1)}" r="2"></circle>
                <text class="sr-hq-label" x="${(amsPt.x + 8).toFixed(1)}" y="${(amsPt.y - 6).toFixed(1)}">AMS HQ (S&R CoreSync) 🟢 البث السيادي الحي</text>
            `;

            MARKETS.forEach(m => {
                if (m.id === 'nl') return;
                const pt = proj(m.lat, m.lon);
                pinsHtml += `
                    <circle class="country-halo" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="11"></circle>
                    <circle class="country-pin" id="pin-${m.id}" data-id="${m.id}" 
                        cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.6"
                        data-sr-mouseenter=\"handlePinHover\" data-sr-args=\"[&quot;${m.id}&quot;]\"
                        onclick="handlePinClick('${m.id}')">
                        <title>${m.name} — ${m.city}</title>
                    </circle>
                `;
            });

            pinsLayer.innerHTML = pinsHtml;

            // Render Quick Picker
            const picker = document.getElementById('quickPickerBar');
            picker.innerHTML = MARKETS.map(m => `
                <div class="picker-chip ${m.id === selectedMarket.id ? 'is-active' : ''}" id="chip-${m.id}" onclick="handlePinClick('${m.id}')">
                    <span>${m.flag}</span>
                    <span>${m.name}</span>
                </div>
            `).join('');
        }

        // Draw Golden Arc from Amsterdam HQ to Target
        function drawGoldenArc(targetMarket) {
            const layer = document.getElementById('goldArcLayer');
            const a = proj(AMS_COORDS.lat, AMS_COORDS.lon);
            const b = proj(targetMarket.lat, targetMarket.lon);

            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            const dx = b.x - a.x, dy = b.y - a.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const lift = Math.min(80, len * 0.22);
            const cx = mx + (-dy / len) * lift, cy = my + (dx / len) * lift;

            const path = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;

            layer.innerHTML = `
                <path class="sr-gold-glow" d="${path}"></path>
                <path class="sr-gold-arc" d="${path}"></path>
                <circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="8" fill="none" stroke="#f7df94" stroke-width="1.4" opacity="0.9"></circle>
                <circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="3.6" fill="#fff3c4"></circle>
            `;
        }

        // Update Details across HUDs
        function updateDetails(m) {
            selectedMarket = m;

            // Update Floating HUD (Option 1 & 2)
            document.getElementById('hudFlag').textContent = m.flag;
            document.getElementById('hudName').textContent = m.name;
            document.getElementById('hudCity').textContent = m.city;
            document.getElementById('hudLang').textContent = m.lang;
            document.getElementById('hudVat').textContent = m.vat;
            document.getElementById('hudCur').textContent = m.cur;
            document.getElementById('hudBilling').textContent = m.billing;

            const entitiesList = document.getElementById('hudEntitiesList');
            entitiesList.innerHTML = m.types.map(t => `<span class="entity-chip">${t}</span>`).join('');

            // Update Bottom HUD (Option 3)
            document.getElementById('bHudFlag').textContent = m.flag;
            document.getElementById('bHudName').textContent = `${m.name} — ${m.city}`;
            document.getElementById('bHudMeta').textContent = `اللغة: ${m.lang} · العملة: ${m.cur} · الفوترة: ${m.billing}`;
            document.getElementById('bHudEntities').innerHTML = `<span style="font-size:0.75rem; color:#6ee7b7; font-weight:700;">الكيانات:</span>` +
                m.types.map(t => `<span class="entity-chip">${t}</span>`).join('');

            // Highlight chip in scrollbar
            document.querySelectorAll('.picker-chip').forEach(c => c.classList.remove('is-active'));
            const c = document.getElementById(`chip-${m.id}`);
            if (c) c.classList.add('is-active');

            // Draw golden line
            drawGoldenArc(m);
        }

        // Switcher logic
        function setStudioOption(opt) {
            activeOption = opt;
            document.querySelectorAll('.opt-btn').forEach((b, i) => b.classList.toggle('is-active', (i + 1) === opt));

            const bannerTitle = document.getElementById('optTitle');
            const bannerDesc = document.getElementById('optDesc');
            const floatingCard = document.getElementById('floatingHudCard');
            const bottomStrip = document.getElementById('bottomHudStrip');
            const actionContainer = document.getElementById('hudActionContainer');

            if (opt === 1) {
                bannerTitle.innerHTML = '⚡ الخيار الأول: التحويل التلقائي بلمسة واحدة (Single Click Instant Switch)';
                bannerDesc.innerHTML = 'الخريطة بكامل الشاشة (تم حذف الشريط الأيمن وزر التحويل كلياً). انقر على أي دولة لتنطلق شعلة الخط الذهبي من أمستردام وتظهر بطاقة الشركات فوراً مع إتمام التحويل بسلاسة.';
                floatingCard.classList.remove('is-hidden');
                bottomStrip.classList.add('is-hidden');
                actionContainer.innerHTML = `
                    <div class="instant-switch-toast">
                        <span>🚀 جاري التبديل المباشر إلى بوابة ${selectedMarket.lang}…</span>
                        <span style="font-family:'JetBrains Mono'; font-size:0.75rem;">1.0s</span>
                    </div>
                `;
            } else if (opt === 2) {
                bannerTitle.innerHTML = '🔍 الخيار الثاني: المعاينة الذكية بالمرور (Hover HUD Mode)';
                bannerDesc.innerHTML = 'بمجرد تمرير مؤشر الفأرة (Hover) فوق أي دولة ينطلق الخط الذهبي من أمستردام وتظهر بطاقة الشركات والكيانات القانونية، والضغط بأي مكان داخل البطاقة ينقلك فوراً للغة.';
                floatingCard.classList.remove('is-hidden');
                bottomStrip.classList.add('is-hidden');
                actionContainer.innerHTML = `
                    <button type="button" class="quick-switch-action-btn" style="width:100%; justify-content:center; padding:10px;" onclick="simulateSwitch()">
                        <span>التحويل المباشر إلى ${selectedMarket.lang} ➔</span>
                    </button>
                `;
            } else if (opt === 3) {
                bannerTitle.innerHTML = '📊 الخيار الثالث: الشريط الزجاجي السفلي العائم (Bottom HUD Strip)';
                bannerDesc.innerHTML = 'الخريطة في الأعلى بعرض كامل، وتفاصيل الشركات والضرائب تظهر كشريط زجاجي عائم أنيق في أسفل الخريطة بدلاً من الشريط الجانبي الأيمن القديم.';
                floatingCard.classList.add('is-hidden');
                bottomStrip.classList.remove('is-hidden');
            }
            updateDetails(selectedMarket);
        }

        function handlePinHover(id) {
            if (activeOption === 2) {
                const m = MARKETS.find(x => x.id === id);
                if (m) updateDetails(m);
            }
        }

        function handlePinClick(id) {
            const m = MARKETS.find(x => x.id === id);
            if (!m) return;
            updateDetails(m);

            if (activeOption === 1) {
                const actionContainer = document.getElementById('hudActionContainer');
                actionContainer.innerHTML = `
                    <div class="instant-switch-toast" style="background:linear-gradient(135deg,#d4af37,#10b981);">
                        <span>⚡ تم التبديل الفوري بنجاح إلى [${m.name} — ${m.lang}]</span>
                        <span>✓</span>
                    </div>
                `;
                setTimeout(() => {
                    setStudioOption(1);
                }, 1800);
            }
        }

        function simulateSwitch() {
            alert(`[محاكاة التحويل السلس]: تم التبديل الفوري إلى بوابة ${selectedMarket.name} (${selectedMarket.lang}) مع تطبيق ضريبة ${selectedMarket.vat} وعملة ${selectedMarket.cur} بنجاح.`);
        }

        // Initialize on load
        window.addEventListener('DOMContentLoaded', () => {
            initMap();
            setStudioOption(1);
            // Default select Iraq
            handlePinClick('nl');
        });
    