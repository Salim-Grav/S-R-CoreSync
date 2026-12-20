
        // === بيانات العرض (Demo Data) ===
        const clients = [
            { name:'شركة مجموعة الذهب', abbr:'م.ذ', project:'منصة ERP سيادية متكاملة', value:'€ 48,500', status:'active', date:'منذ 2 ساعة' },
            { name:'بنك الإمارات الرقمي', abbr:'ب.إ', project:'بوابة المدفوعات CBDC', value:'€ 92,000', status:'active', date:'أمس' },
            { name:'مؤسسة النخيل للعقارات', abbr:'ن.ع', project:'موقع مؤسسي + CRM', value:'€ 18,800', status:'pending', date:'منذ 3 أيام' },
            { name:'مجموعة الأطلس الصناعية', abbr:'أ.ص', project:'هوية بصرية 8K + تطبيق', value:'€ 29,400', status:'active', date:'منذ أسبوع' },
            { name:'شركة صحارى للتقنية', abbr:'ص.ت', project:'منصة ذكاء اصطناعي', value:'€ 65,000', status:'done', date:'اكتمل' },
        ];

        const projects = [
            { name:'منصة ERP سيادية', client:'مجموعة الذهب', pct:68, color:'#10b981' },
            { name:'بوابة CBDC الإماراتية', client:'بنك الإمارات', pct:42, color:'#38bdf8' },
            { name:'هوية بصرية الأطلس', client:'الأطلس الصناعية', pct:85, color:'#d4af37' },
            { name:'موقع مؤسسي النخيل', client:'النخيل العقارية', pct:25, color:'#f59e0b' },
        ];

        const invoices = [
            { ref:'INV-2026-0097', client:'مجموعة الذهب', amt:'€ 12,500', overdue:false },
            { ref:'INV-2026-0094', client:'بنك الإمارات', amt:'€ 23,000', overdue:true },
            { ref:'INV-2026-0091', client:'الأطلس الصناعية', amt:'€ 7,350', overdue:false },
            { ref:'INV-2026-0088', client:'صحارى للتقنية', amt:'€ 16,250', overdue:true },
        ];

        // === تعبئة KPI ===
        function animateNum(el, target, prefix='', suffix='') {
            let cur = 0; const step = target / 60;
            const timer = setInterval(() => {
                cur = Math.min(cur + step, target);
                el.textContent = prefix + Math.floor(cur).toLocaleString('ar-SA') + suffix;
                if (cur >= target) clearInterval(timer);
            }, 16);
        }
        animateNum(document.getElementById('kpiRevenue'),   87400, '€ ');
        animateNum(document.getElementById('kpiClients'),   24);
        animateNum(document.getElementById('kpiProjects'),  11);
        animateNum(document.getElementById('kpiInvoices'),  7);

        // === جدول العملاء ===
        const tbody = document.getElementById('clientBody');
        clients.forEach(c => {
            const statusLabels = { active:'نشط', pending:'قيد التنفيذ', done:'مكتمل' };
            tbody.innerHTML += `
                <tr>
                    <td><div style="display:flex;align-items:center;gap:10px;"><div class="avatar">${c.abbr}</div><div style="font-weight:700;font-size:.88rem;">${c.name}</div></div></td>
                    <td style="color:#94a3b8; font-size:.84rem;">${c.project}</td>
                    <td style="font-weight:800; font-size:.9rem; color:var(--gold-l); font-family:'Space Grotesk',sans-serif;">${c.value}</td>
                    <td><span class="status-pill ${c.status}">${statusLabels[c.status]}</span></td>
                    <td style="color:#64748b; font-size:.8rem;">${c.date}</td>
                </tr>`;
        });

        // === المشاريع ===
        const pList = document.getElementById('projectList');
        projects.forEach(p => {
            pList.innerHTML += `
                <div class="project-item">
                    <div class="project-name">${p.name}</div>
                    <div class="project-meta">${p.client} · نسبة الإنجاز ${p.pct}%</div>
                    <div class="progress-bar"><div class="progress-fill" style="width:${p.pct}%; background:${p.color};"></div></div>
                </div>`;
        });

        // === الفواتير ===
        const iList = document.getElementById('invoiceList');
        let totalDue = 0;
        invoices.forEach(inv => {
            const amtNum = parseFloat(inv.amt.replace(/[^0-9.]/g,''));
            totalDue += amtNum;
            iList.innerHTML += `
                <div class="inv-item">
                    <div class="inv-info">
                        <div class="inv-name">${inv.client}</div>
                        <div class="inv-ref">${inv.ref} ${inv.overdue ? '• <span style="color:#ef4444;font-weight:800;">متأخرة</span>' : ''}</div>
                    </div>
                    <div class="inv-amt">${inv.amt}</div>
                </div>`;
        });
        document.getElementById('totalDue').textContent = `€ ${totalDue.toLocaleString('ar-SA', {minimumFractionDigits:2})}`;

        // === مخطط المبيعات بـ Canvas ===
        const salesData   = [38200, 51400, 44800, 72300, 68900, 87400];
        const chartCanvas = document.getElementById('salesChart');
        const ctx         = chartCanvas.getContext('2d');

        function drawSalesChart() {
            const W = chartCanvas.width  = chartCanvas.offsetWidth;
            const H = chartCanvas.height = chartCanvas.offsetHeight;
            const pad   = { t:20, r:16, b:10, l:10 };
            const max   = Math.max(...salesData) * 1.15;
            const barW  = (W - pad.l - pad.r) / salesData.length;
            const barGap = barW * 0.25;

            ctx.clearRect(0, 0, W, H);

            // رسم الأعمدة
            salesData.forEach((val, i) => {
                const x  = pad.l + i * barW + barGap / 2;
                const h  = ((val / max) * (H - pad.t - pad.b));
                const y  = H - pad.b - h;
                const bw = barW - barGap;

                // تدرج لوني
                const grad = ctx.createLinearGradient(0, y, 0, H - pad.b);
                grad.addColorStop(0, 'rgba(var(--sr-gold-rgb, 212, 175, 55),0.9)');
                grad.addColorStop(1, 'rgba(var(--sr-gold-rgb, 212, 175, 55),0.15)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.roundRect(x, y, bw, h, [6, 6, 0, 0]);
                ctx.fill();

                // القيمة
                ctx.fillStyle = '#f8fafc';
                ctx.font = `700 ${Math.max(10, Math.floor(bw * 0.3))}px 'Space Grotesk', sans-serif`;
                ctx.textAlign = 'center';
                const label = val >= 1000 ? (val/1000).toFixed(0)+'K' : val;
                ctx.fillText(label, x + bw/2, y - 5);
            });
        }

        // تأخير لضمان تهيئة الأبعاد
        setTimeout(drawSalesChart, 100);
        window.addEventListener('resize', drawSalesChart);

        // === تحليلات واستشارات الاستوديوهات الحية ===
        function renderStudioTelemetry() {
            if (!window.SRStudioTelemetry) return;
            const stats = window.SRStudioTelemetry.getStats();
            const leads = window.SRStudioTelemetry.getLeads();

            const statAi = document.getElementById('statAiAdvisor');
            const statPerf = document.getElementById('statPerfAudits');
            const statDesign = document.getElementById('statDesignExports');
            const statSocial = document.getElementById('statSocialCards');
            const totalVal = document.getElementById('telemetryTotalValue');
            const tbody = document.getElementById('studioLeadsBody');

            if (statAi) statAi.textContent = stats.aiAdvisorInquiries;
            if (statPerf) statPerf.textContent = stats.perfAuditsRun;
            if (statDesign) statDesign.textContent = stats.designExports;
            if (statSocial) statSocial.textContent = stats.socialCardsShared;
            if (totalVal) totalVal.textContent = stats.totalLeadsValue;

            if (tbody) {
                tbody.innerHTML = '';
                leads.slice(0, 6).forEach(lead => {
                    const timeAgo = formatTimeAgo(lead.timestamp);
                    const studioBadge = lead.studio === 'tech-matrix' 
                        ? '<span class="status-pill active">⚖️ مصفوفة الباقات</span>' 
                        : (lead.studio === 'perf-audit' ? '<span class="status-pill" style="background:rgba(56,189,248,0.15); color:#38bdf8;">⚡ فاحص السرعة</span>' : '<span class="status-pill" style="background:rgba(245,158,11,0.15); color:#f59e0b;">✨ استوديو Lottie</span>');

                    tbody.innerHTML += `
                        <tr>
                            <td style="white-space:nowrap; font-size:0.8rem; color:#94a3b8;">${timeAgo}</td>
                            <td>${studioBadge}</td>
                            <td>
                                <strong style="color:#f8fafc; display:block; font-size:0.86rem;">${lead.title}</strong>
                                <span style="font-size:0.75rem; color:#94a3b8;">${lead.clientHint} • تطابق ${lead.matchScore}%</span>
                            </td>
                            <td style="font-family:'Space Grotesk',sans-serif; font-weight:800; color:var(--gold-l);">${lead.estimatedValue}</td>
                            <td><span class="status-pill active">${lead.statusLabel}</span></td>
                            <td>
                                <a href="smart-proposal-portal.html?lead=${encodeURIComponent(lead.id)}&val=${encodeURIComponent(lead.estimatedValue)}" class="button sm-btn gold-btn" style="display:inline-flex; align-items:center; gap:4px; padding:4px 10px; font-size:0.76rem; border-radius:6px; background:rgba(var(--sr-gold-rgb, 212, 175, 55),0.18); border:1px solid rgba(var(--sr-gold-rgb, 212, 175, 55),0.35); color:var(--gold-l); text-decoration:none; font-weight:700;">📜 إنشاء عرض</a>
                            </td>
                        </tr>
                    `;
                });
            }
        }

        function formatTimeAgo(ts) {
            const diff = Math.floor((Date.now() - ts) / 1000);
            if (diff < 60) return 'الآن';
            if (diff < 3600) return `منذ ${Math.floor(diff/60)} دقيقة`;
            if (diff < 86400) return `منذ ${Math.floor(diff/3600)} ساعة`;
            return `منذ ${Math.floor(diff/86400)} يوم`;
        }

        renderStudioTelemetry();
        window.addEventListener('storage', renderStudioTelemetry);
        window.addEventListener('sr-telemetry-event', renderStudioTelemetry);
    