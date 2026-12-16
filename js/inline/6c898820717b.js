
    /* ================================================================
       S&R AI READINESS ENGINE — CORE LOGIC
    ================================================================ */
    (function () {

        // ── DATA ──────────────────────────────────────────────────
        const AXES = [
            {
                id: 'infra',
                axis: 'المحور 1 — البنية التحتية السحابية',
                icon: '🌐',
                iconClass: '',
                question: 'ما مستوى البنية التحتية الرقمية الحالية لمؤسستك؟',
                desc: 'تشمل الخوادم، منصات الاستضافة، قواعد البيانات، وأنظمة الاحتياطي والاسترداد.',
                options: [
                    { label: 'لا توجد بنية تحتية رقمية — نعمل ورقياً بالكامل', score: 5 },
                    { label: 'خوادم محلية (On-Premise) بدون سحابة', score: 25 },
                    { label: 'سحابة مشتركة جزئياً (Microsoft 365 / Google Workspace)', score: 50 },
                    { label: 'سحابة هجينة مع نسخ احتياطي منتظم', score: 75 },
                    { label: 'بنية سحابية سيادية متكاملة مع SLA موثوق', score: 100 }
                ]
            },
            {
                id: 'data',
                axis: 'المحور 2 — حوكمة البيانات والامتثال',
                icon: '🛡️',
                iconClass: '',
                question: 'ما مدى التزام مؤسستك بمعايير حماية البيانات الأوروبية (GDPR)؟',
                desc: 'يشمل سياسات الخصوصية، عقود معالجة البيانات (DPA)، وإجراءات الاستجابة للخروقات.',
                options: [
                    { label: 'لا توجد سياسة واضحة لحماية البيانات', score: 5 },
                    { label: 'نعرف GDPR لكن لم نطبق إجراءات رسمية', score: 25 },
                    { label: 'لدينا سياسة خصوصية أساسية ونماذج موافقة', score: 50 },
                    { label: 'امتثال جزئي مع مراجعات دورية', score: 75 },
                    { label: 'امتثال كامل + DPA موثق + تشفير AES-256 + Zero-Knowledge', score: 100 }
                ]
            },
            {
                id: 'ai',
                axis: 'المحور 3 — اعتماد الذكاء الاصطناعي',
                icon: '⚡',
                iconClass: 'em',
                question: 'ما مستوى تكامل الذكاء الاصطناعي في عمليات مؤسستك؟',
                desc: 'يشمل أدوات الأتمتة، المساعدين الذكيين، تحليل البيانات، وعمليات اتخاذ القرار.',
                options: [
                    { label: 'لا نستخدم أي أدوات ذكاء اصطناعي', score: 5 },
                    { label: 'نستخدم ChatGPT أو أدوات مماثلة بشكل شخصي غير رسمي', score: 30 },
                    { label: 'نستخدم أتمتة أساسية (نماذج تلقائية، روبوتات دردشة بسيطة)', score: 55 },
                    { label: 'نظام AI مدمج في عمليات محددة (خدمة عملاء، تقارير)', score: 80 },
                    { label: 'AI مؤسسي متكامل مدرب على بيانات الشركة (RAG / Copilot)', score: 100 }
                ]
            },
            {
                id: 'ops',
                axis: 'المحور 4 — أتمتة العمليات والكفاءة',
                icon: '⚙️',
                iconClass: '',
                question: 'ما نسبة العمليات الإدارية والمالية التي تعمل بشكل آلي؟',
                desc: 'يشمل الفوترة، الرواتب، المخزون، إدارة العملاء CRM، وتقارير الأداء.',
                options: [
                    { label: 'معظم العمليات يدوية (Excel + ورق)', score: 5 },
                    { label: 'بعض التطبيقات المتخصصة غير المتكاملة', score: 30 },
                    { label: 'نظام ERP أساسي يغطي الفوترة والمحاسبة', score: 55 },
                    { label: 'ERP متكامل مع CRM وتقارير تلقائية', score: 80 },
                    { label: 'أتمتة شاملة متصلة بواجهات API مع جميع الأنظمة', score: 100 }
                ]
            },
            {
                id: 'team',
                axis: 'المحور 5 — الكوادر البشرية والثقافة الرقمية',
                icon: '👥',
                iconClass: 'em',
                question: 'ما مستوى الكفاءة الرقمية لدى فريق مؤسستك؟',
                desc: 'يشمل مستوى التدريب التقني، مقاومة التغيير، والقيادة الداعمة للتحول الرقمي.',
                options: [
                    { label: 'مقاومة عالية للتغيير، الفريق يفضل الأساليب التقليدية', score: 5 },
                    { label: 'وعي محدود بالأدوات الرقمية، تدريب متفرق', score: 30 },
                    { label: 'فريق متقبل للتغيير مع تدريب أساسي متاح', score: 55 },
                    { label: 'ثقافة رقمية راسخة مع برامج تطوير مستمرة', score: 80 },
                    { label: 'قيادة رقمية استراتيجية + CDO/CTO + برامج ابتكار داخلية', score: 100 }
                ]
            }
        ];

        const MATURITY_LEVELS = [
            { min: 0,  max: 20,  icon: '🔴', title: 'مرحلة الانطلاق الرقمي',         color: '#ef4444', pill: 'bg: rgba(239,68,68,0.15); border-color: #ef4444; color: #ef4444;',
              desc: 'مؤسستك في بداية رحلتها الرقمية. الفرصة ضخمة والوقت مثالي للبناء على أسس سيادية صلبة.' },
            { min: 21, max: 40,  icon: '🟠', title: 'مرحلة التأسيس الرقمي',          color: '#f97316', pill: 'bg: rgba(249,115,22,0.15); border-color: #f97316; color: #f97316;',
              desc: 'لديك قاعدة أولية. مع تكامل منصة S&R CoreSync ستتضاعف كفاءتك في أقل من 90 يوماً.' },
            { min: 41, max: 60,  icon: '🟡', title: 'مرحلة النضج التدريجي',          color: '#f59e0b', pill: 'bg: rgba(245,158,11,0.15); border-color: #f59e0b; color: #f59e0b;',
              desc: 'تقدم ملحوظ! بعض الثغرات في الامتثال أو الأتمتة. نستطيع سدها خلال مرحلة واحدة.' },
            { min: 61, max: 80,  icon: '🟢', title: 'مرحلة التسارع المؤسسي',         color: '#10b981', pill: 'bg: rgba(16,185,129,0.15); border-color: #10b981; color: #10b981;',
              desc: 'مؤسستك في وضع متقدم. خطوات التحسين المتبقية ستحقق ميزة تنافسية قوية في السوق الأوروبي.' },
            { min: 81, max: 100, icon: '🏆', title: 'مرحلة السيادة الرقمية الكاملة', color: '#d4af37', pill: 'bg: rgba(var(--sr-gold-rgb, 212, 175, 55),0.15); border-color: #d4af37; color: #d4af37;',
              desc: 'ممتاز! مؤسستك تعمل بمعايير الجيل القادم. نرشح الارتقاء لباقة Sovereign Enterprise لحماية هذا التفوق.' }
        ];

        const DIAGNOSES = {
            infra: {
                low:  'البنية التحتية هي الأولوية القصوى. ننصح بالبدء بحزمة Core Starter للانتقال الآمن للسحابة.',
                mid:  'البنية الحالية تحتاج لتحديث وتوحيد. الترقية للسحابة السيادية تُحسّن الأداء بنسبة 60%.',
                high: 'بنية تحتية متينة! ننصح بتقييم تحديث منافذ API للتكامل مع منظومة S&R CoreSync.'
            },
            data: {
                low:  'الامتثال GDPR ضرورة قانونية في أوروبا. مخاطر الغرامات قد تصل لـ €20 مليون. ابدأ فوراً.',
                mid:  'قاعدة جيدة! إضافة DPA مخصص وتشفير متقدم ستُرقّي مستواك لـ "Advanced Compliance".',
                high: 'امتثال متقدم. ننصح بتفعيل نظام Zero-Knowledge لضمان الاستقلالية الكاملة للبيانات.'
            },
            ai: {
                low:  'مؤسستك تفقد ميزة تنافسية يومياً. محرك AI RAG يمكن تفعيله خلال أسبوعين.',
                mid:  'بداية واعدة! الانتقال لـ AI مؤسسي مدرب على بياناتك سيحدث نقلة نوعية في الإنتاجية.',
                high: 'ريادة في AI! ننصح بتفعيل Sovereign AI Model لضمان استقلالية البيانات وزيادة الدقة.'
            },
            ops: {
                low:  'الأتمتة ستوفر 40% من وقت الفريق. منصة OmniBakery ERP مصممة خصيصاً لهذا التحول.',
                mid:  'تكامل الأنظمة الحالية مع ERP موحد سيُلغي الازدواجية ويُسرّع دورة الفوترة.',
                high: 'أتمتة ممتازة! ننصح بتفعيل Core APIs للتكامل مع منصات الدفع الأوروبية (iDEAL/SEPA).'
            },
            team: {
                low:  'الاستثمار في الكوادر هو الأهم. برامجنا التدريبية المباشرة في أمستردام تُحدث فارقاً خلال 30 يوماً.',
                mid:  'فريقك جاهز للتعلم. جلستا Zoom التفاعليتان المشمولتان في Business Pro ستُسرّعان التبني.',
                high: 'ثقافة رقمية راسخة. ننصح بتعيين Solutions Architect مخصص لمواصلة مسيرة الابتكار.'
            }
        };

        // ── STATE ─────────────────────────────────────────────────
        const scores = { infra: 0, data: 0, ai: 0, ops: 0, team: 0 };

        // ── RENDER QUESTIONS ──────────────────────────────────────
        function renderQuestions() {
            const container = document.getElementById('rd-questions-container');
            container.innerHTML = '';

            AXES.forEach((axis, qi) => {
                const card = document.createElement('div');
                card.className = 'rd-q-card';
                card.id = `rd-q-${axis.id}`;

                const optionsHtml = axis.options.map((opt, oi) => `
                    <div class="rd-option" data-axis="${axis.id}" data-score="${opt.score}" data-idx="${oi}" role="button" tabindex="0" aria-label="${opt.label}">
                        <div class="rd-option-radio"></div>
                        <div class="rd-option-content">
                            <span class="rd-option-label">${opt.label}</span>
                            <span class="rd-option-score">${opt.score === 5 ? 'مستوى أولي' : opt.score === 100 ? 'مستوى سيادي مثالي' : `${opt.score} نقطة`}</span>
                        </div>
                    </div>
                `).join('');

                card.innerHTML = `
                    <div class="rd-q-header">
                        <div class="rd-q-icon ${axis.iconClass}">${axis.icon}</div>
                        <div class="rd-q-meta">
                            <div class="rd-q-axis">${axis.axis}</div>
                            <div class="rd-q-text">${axis.question}</div>
                        </div>
                    </div>
                    <p class="rd-q-desc">${axis.desc}</p>
                    <div class="rd-options">${optionsHtml}</div>
                `;
                container.appendChild(card);
            });

            // Render axis bars
            renderAxesBars();

            // Attach events
            document.querySelectorAll('.rd-option').forEach(opt => {
                opt.addEventListener('click', () => selectOption(opt));
                opt.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') selectOption(opt); });
            });

            document.getElementById('rd-reset-btn').addEventListener('click', resetAll);
        }

        function renderAxesBars() {
            const container = document.getElementById('rd-axes-bars');
            container.innerHTML = AXES.map(axis => `
                <div class="rd-axis-row" id="rd-axrow-${axis.id}">
                    <div class="rd-axis-info">
                        <span class="rd-axis-name">${axis.icon} ${axis.axis.split('—')[1].trim()}</span>
                        <span class="rd-axis-val" id="rd-axval-${axis.id}">—</span>
                    </div>
                    <div class="rd-axis-bar">
                        <div class="rd-axis-fill" id="rd-axfill-${axis.id}"></div>
                    </div>
                </div>
            `).join('');
        }

        // ── SELECT OPTION ─────────────────────────────────────────
        function selectOption(el) {
            const axisId = el.dataset.axis;
            const score  = parseInt(el.dataset.score, 10);

            // Deselect siblings
            el.closest('.rd-options').querySelectorAll('.rd-option').forEach(o => o.classList.remove('selected'));
            el.classList.add('selected');

            // Mark card answered
            document.getElementById(`rd-q-${axisId}`).classList.add('answered');

            // Update score
            scores[axisId] = score;

            // Recalculate all
            update();
        }

        // ── UPDATE ────────────────────────────────────────────────
        function update() {
            const vals  = AXES.map(a => scores[a.id]);
            const total = Math.round(vals.reduce((a, b) => a + b, 0) / AXES.length);
            const answered = vals.filter(v => v > 0).length;
            const pct = Math.round((answered / AXES.length) * 100);

            // Progress bar
            document.getElementById('rd-progress-fill').style.width = pct + '%';
            document.getElementById('rd-progress-pct').textContent = pct + '%';

            // Total score
            document.getElementById('rd-total-score').textContent = total;

            // Axis bars
            AXES.forEach(axis => {
                const s = scores[axis.id];
                const fill = document.getElementById(`rd-axfill-${axis.id}`);
                const val  = document.getElementById(`rd-axval-${axis.id}`);
                fill.style.width = s + '%';
                fill.className   = 'rd-axis-fill ' + (s === 0 ? '' : s < 30 ? 'low' : s < 60 ? 'mid' : s < 90 ? 'high' : 'full');
                val.textContent  = s > 0 ? s + '%' : '—';
            });

            // Maturity banner
            const level = MATURITY_LEVELS.find(l => total >= l.min && total <= l.max) || MATURITY_LEVELS[0];
            document.getElementById('rd-maturity-icon').textContent  = level.icon;
            document.getElementById('rd-maturity-title').textContent = level.title;
            document.getElementById('rd-maturity-desc').textContent  = level.desc;
            const pill = document.getElementById('rd-maturity-pill');
            pill.textContent = total + ' / 100';
            pill.style.cssText = `margin-right: auto; margin-left: 0; padding: 6px 16px; border-radius: 40px; font-size: 0.78rem; font-weight: 700; border: 1px solid; white-space: nowrap; flex-shrink: 0; background: rgba(0,0,0,0.3); border-color: ${level.color}; color: ${level.color};`;

            // Diagnosis
            updateDiagnosis();

            // Radar
            drawRadar(vals);

            // WhatsApp link
            updateWALink(total, level);
        }

        // ── DIAGNOSIS TEXT ────────────────────────────────────────
        function updateDiagnosis() {
            const answered = AXES.filter(a => scores[a.id] > 0);
            if (answered.length === 0) {
                document.getElementById('rd-diagnosis-text').textContent =
                    'أجب على الأسئلة على اليسار للحصول على تشخيص مخصص لمؤسستك.';
                return;
            }

            // Find weakest axis
            const weakest = AXES.reduce((prev, curr) =>
                (scores[curr.id] > 0 && scores[curr.id] < scores[prev.id] || scores[prev.id] === 0) ? curr : prev
            );

            const s = scores[weakest.id];
            const tier = s < 30 ? 'low' : s < 70 ? 'mid' : 'high';
            const diag = DIAGNOSES[weakest.id][tier];

            const allAnswered = answered.length === AXES.length;
            const total = Math.round(AXES.map(a => scores[a.id]).reduce((a, b) => a + b, 0) / AXES.length);

            document.getElementById('rd-diagnosis-text').textContent = allAnswered
                ? `نقطتك الإجمالية: ${total}/100. أبرز توصية: ${diag}`
                : `الأولوية الفورية — ${weakest.axis.split('—')[1].trim()}: ${diag}`;
        }

        // ── RADAR CHART ───────────────────────────────────────────
        function drawRadar(vals) {
            const canvas = document.getElementById('rd-radar-canvas');
            const ctx    = canvas.getContext('2d');
            const W = canvas.offsetWidth || 320;
            const H = 300;
            canvas.width  = W * window.devicePixelRatio;
            canvas.height = H * window.devicePixelRatio;
            ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

            const cx = W / 2, cy = H / 2 + 10;
            const R  = Math.min(W, H) * 0.35;
            const N  = vals.length;
            const labels = ['بنية تحتية', 'بيانات', 'ذكاء اصطناعي', 'أتمتة', 'كوادر'];

            ctx.clearRect(0, 0, W, H);

            // Draw grid rings
            [20, 40, 60, 80, 100].forEach(ring => {
                const r = (ring / 100) * R;
                ctx.beginPath();
                for (let i = 0; i < N; i++) {
                    const angle = (Math.PI * 2 * i / N) - Math.PI / 2;
                    const x = cx + r * Math.cos(angle);
                    const y = cy + r * Math.sin(angle);
                    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.strokeStyle = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.12)';
                ctx.lineWidth = 1;
                ctx.stroke();

                // Ring label
                ctx.fillStyle = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.35)';
                ctx.font = `${10 * 0.9}px Alexandria, sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillText(ring, cx + 4, cy - r + 12);
            });

            // Draw spokes
            for (let i = 0; i < N; i++) {
                const angle = (Math.PI * 2 * i / N) - Math.PI / 2;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + R * Math.cos(angle), cy + R * Math.sin(angle));
                ctx.strokeStyle = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.15)';
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // Draw data polygon
            ctx.beginPath();
            vals.forEach((v, i) => {
                const angle = (Math.PI * 2 * i / N) - Math.PI / 2;
                const r = ((v || 0) / 100) * R;
                const x = cx + r * Math.cos(angle);
                const y = cy + r * Math.sin(angle);
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            });
            ctx.closePath();

            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
            grad.addColorStop(0, 'rgba(16, 185, 129, 0.45)');
            grad.addColorStop(1, 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.15)');
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Draw dots
            vals.forEach((v, i) => {
                const angle = (Math.PI * 2 * i / N) - Math.PI / 2;
                const r = ((v || 0) / 100) * R;
                const x = cx + r * Math.cos(angle);
                const y = cy + r * Math.sin(angle);
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fillStyle = v >= 80 ? '#d4af37' : '#10b981';
                ctx.fill();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            });

            // Labels
            ctx.font = `bold ${11}px Alexandria, sans-serif`;
            ctx.fillStyle = 'rgba(232, 232, 232, 0.8)';
            for (let i = 0; i < N; i++) {
                const angle = (Math.PI * 2 * i / N) - Math.PI / 2;
                const lx = cx + (R + 24) * Math.cos(angle);
                const ly = cy + (R + 24) * Math.sin(angle);
                ctx.textAlign = lx > cx + 5 ? 'start' : lx < cx - 5 ? 'end' : 'center';
                ctx.fillText(labels[i], lx, ly + 4);
            }
        }

        // ── WHATSAPP LINK ─────────────────────────────────────────
        function updateWALink(total, level) {
            const lines = AXES.map(a => {
                const s = scores[a.id];
                const name = a.axis.split('—')[1].trim();
                return s > 0 ? `• ${name}: ${s}/100` : null;
            }).filter(Boolean);

            const msg = encodeURIComponent(
                `مرحباً S&R CoreSync،\n\n` +
                `أكملت تقييم الجاهزية الرقمية:\n\n` +
                lines.join('\n') + '\n\n' +
                `📊 النقطة الإجمالية: ${total}/100\n` +
                `🏷️ المستوى: ${level.title}\n\n` +
                `أودّ الاطلاع على خارطة طريق مخصصة لمؤسستي.`
            );
            document.getElementById('rd-wa-btn').href =
                `https://wa.me/31618111116?text=${msg}`;
        }

        // ── RESET ─────────────────────────────────────────────────
        function resetAll() {
            AXES.forEach(a => { scores[a.id] = 0; });
            renderQuestions();
            document.getElementById('rd-progress-fill').style.width = '0%';
            document.getElementById('rd-progress-pct').textContent = '0%';
            document.getElementById('rd-total-score').textContent = '0';
            document.getElementById('rd-maturity-title').textContent = 'أجب على الأسئلة لرؤية نتيجتك';
            document.getElementById('rd-maturity-desc').textContent = 'سيُحدَّث هذا الشريط تلقائياً مع كل إجابة. النتيجة الكاملة = 100 نقطة.';
            document.getElementById('rd-maturity-pill').textContent = '0 / 100';
            document.getElementById('rd-diagnosis-text').textContent = 'أجب على الأسئلة على اليسار للحصول على تشخيص مخصص لمؤسستك.';
            drawRadar([0, 0, 0, 0, 0]);
        }

        // ── INIT ──────────────────────────────────────────────────
        renderQuestions();
        drawRadar([0, 0, 0, 0, 0]);
        window.addEventListener('resize', () => {
            drawRadar(AXES.map(a => scores[a.id]));
        });

    })();
    