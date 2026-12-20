
        const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        const baseData = [120000, 145000, 160000, 155000, 190000, 220000, 210000, 245000, 270000, 290000, 310000, 320000];

        let currentType = 'area';
        let currentTheme = 'gold';
        let currentRate = 4.05;
        let currentSym = '﷼';

        const canvas = document.getElementById('financialChart');
        const ctx = canvas.getContext('2d');
        const tooltip = document.getElementById('chartTooltip');

        function resizeCanvas() {
            canvas.width = canvas.parentElement.offsetWidth;
            canvas.height = canvas.parentElement.offsetHeight;
            drawChart();
        }

        window.addEventListener('resize', resizeCanvas);

        function drawChart(hoverIndex = -1) {
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);

            const padding = { top: 30, right: 20, bottom: 40, left: 20 };
            const chartW = w - padding.left - padding.right;
            const chartH = h - padding.top - padding.bottom;

            const values = baseData.map(v => v * (currentRate / 4.05));
            const maxVal = Math.max(...values) * 1.15;
            const stepX = chartW / (values.length - 1);

            // تحديد الألوان
            let mainColor = '#d4af37';
            let gradStart = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.45)';
            if (currentTheme === 'emerald') {
                mainColor = '#10b981';
                gradStart = 'rgba(16, 185, 129, 0.45)';
            } else if (currentTheme === 'cyan') {
                mainColor = '#38bdf8';
                gradStart = 'rgba(56, 189, 248, 0.45)';
            }

            // رسم شبكة أفقية خفيفة
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 1;
            for (let i = 0; i <= 4; i++) {
                const y = padding.top + (chartH / 4) * i;
                ctx.beginPath();
                ctx.moveTo(padding.left, y);
                ctx.lineTo(w - padding.right, y);
                ctx.stroke();
            }

            if (currentType === 'bar') {
                // رسم مخطط الأعمدة
                const barWidth = stepX * 0.55;
                values.forEach((v, i) => {
                    const barH = (v / maxVal) * chartH;
                    const x = padding.left + i * stepX - barWidth / 2;
                    const y = h - padding.bottom - barH;

                    const grad = ctx.createLinearGradient(0, y, 0, h - padding.bottom);
                    grad.addColorStop(0, mainColor);
                    grad.addColorStop(1, 'rgba(0,0,0,0.2)');

                    ctx.fillStyle = (i === hoverIndex) ? '#ffffff' : grad;
                    ctx.beginPath();
                    ctx.roundRect(x, y, barWidth, barH, [6, 6, 0, 0]);
                    ctx.fill();
                });
            } else {
                // رسم المخطط المساحي والانسيابي
                const points = values.map((v, i) => ({
                    x: padding.left + i * stepX,
                    y: h - padding.bottom - (v / maxVal) * chartH
                }));

                if (currentType === 'area') {
                    const areaGrad = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
                    areaGrad.addColorStop(0, gradStart);
                    areaGrad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

                    ctx.beginPath();
                    ctx.moveTo(points[0].x, points[0].y);
                    for (let i = 1; i < points.length; i++) {
                        ctx.lineTo(points[i].x, points[i].y);
                    }
                    ctx.lineTo(points[points.length - 1].x, h - padding.bottom);
                    ctx.lineTo(points[0].x, h - padding.bottom);
                    ctx.closePath();
                    ctx.fillStyle = areaGrad;
                    ctx.fill();
                }

                // الخط الرئيسي
                ctx.beginPath();
                ctx.moveTo(points[0].x, points[0].y);
                for (let i = 1; i < points.length; i++) {
                    ctx.lineTo(points[i].x, points[i].y);
                }
                ctx.strokeStyle = mainColor;
                ctx.lineWidth = 3;
                ctx.stroke();

                // النقاط
                points.forEach((p, i) => {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, (i === hoverIndex) ? 6 : 4, 0, Math.PI * 2);
                    ctx.fillStyle = (i === hoverIndex) ? '#ffffff' : mainColor;
                    ctx.fill();
                    ctx.strokeStyle = '#020503';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                });
            }

            // أسماء الشهور في الأسفل
            ctx.fillStyle = '#64748b';
            ctx.font = '11px Alexandria, sans-serif';
            ctx.textAlign = 'center';
            values.forEach((_, i) => {
                const x = padding.left + i * stepX;
                ctx.fillText(months[i], x, h - 14);
            });
        }

        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const w = canvas.width;
            const padding = { left: 20, right: 20 };
            const chartW = w - padding.left - padding.right;
            const stepX = chartW / (baseData.length - 1);

            const index = Math.round((mouseX - padding.left) / stepX);
            if (index >= 0 && index < baseData.length) {
                drawChart(index);
                const val = (baseData[index] * (currentRate / 4.05)).toLocaleString('ar-SA', { minimumFractionDigits: 0 });
                tooltip.style.display = 'block';
                tooltip.style.left = (padding.left + index * stepX) + 'px';
                tooltip.style.top = '40px';
                tooltip.innerHTML = `<strong>${months[index]}</strong><br>${currentSym} ${val}`;
            }
        });

        canvas.addEventListener('mouseleave', () => {
            tooltip.style.display = 'none';
            drawChart(-1);
        });

        function setChartType(t) {
            currentType = t;
            document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');
            drawChart();
        }

        function updateCurrency() {
            const cur = document.getElementById('currencySelect').value;
            const rates = { EUR: { rate: 1, sym: '€' }, SAR: { rate: 4.05, sym: '﷼' }, AED: { rate: 3.97, sym: 'د.إ' }, USD: { rate: 1.08, sym: '$' } };
            const c = rates[cur] || rates['SAR'];
            currentRate = c.rate;
            currentSym = c.sym;

            const total = (2450000 * (currentRate / 4.05)).toLocaleString('ar-SA', { minimumFractionDigits: 0 });
            const peak = (320000 * (currentRate / 4.05)).toLocaleString('ar-SA', { minimumFractionDigits: 0 });

            document.getElementById('totalAnnualVal').textContent = `${currentSym} ${total}`;
            document.getElementById('peakVal').textContent = `${currentSym} ${peak}`;

            drawChart();
        }

        function updateTheme() {
            currentTheme = document.getElementById('themeSelect').value;
            drawChart();
        }

        function exportChartCode() {
            const toast = document.getElementById('toastNotification');
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2500);
        }

        setTimeout(resizeCanvas, 150);
    