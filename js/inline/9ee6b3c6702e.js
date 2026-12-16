
        (function() {
            var scenarios = {
                normal: {
                    f30: '€ 1,280,000.00', w30: '85%',
                    f60: '€ 1,140,000.00', w60: '75%',
                    f90: '€ 1,420,000.00', w90: '95%',
                    total: '€ 3,840,000',
                    score: '96.8',
                    grade: 'فئة استثمارية ممتازة (AAA)',
                    advice: '<strong>💡 توصية الذكاء الاصطناعي الاستباقية:</strong><br>مستويات السيولة النقدية ممتازة وتغطي التزامات الـ 90 يوماً القادمة بنسبة 280%. يُنصح بتوجيه الفائض النقدي لتسريع الإفراج عن مراحل عقود التوريد الذكية (Escrow) للاستفادة من خصومات الدفع المبكر بنسبة 4.5%.'
                },
                fx: {
                    f30: '€ 1,190,000.00', w30: '78%',
                    f60: '€ 1,060,000.00', w60: '70%',
                    f90: '€ 1,310,000.00', w90: '86%',
                    total: '€ 3,560,000',
                    score: '92.4',
                    grade: 'فئة ائتمانية قوية (AA+)',
                    advice: '<strong>💡 توصية الذكاء الاصطناعي الاستباقية:</strong><br>تم رصد تذبذب طفيف في سلة العملات الإقليمية. المنظومة قامت تلقائياً بتفعيل عقود التحوط الفوري (Automated FX Micro-Hedging) لتثبيت أسعار صرف اليورو والريال والليرة السورية عند هوامش صفرية.'
                },
                supply: {
                    f30: '€ 950,000.00', w30: '62%',
                    f60: '€ 1,290,000.00', w60: '85%',
                    f90: '€ 1,380,000.00', w90: '90%',
                    total: '€ 3,620,000',
                    score: '89.1',
                    grade: 'فئة موثوقة ومحمية (AA)',
                    advice: '<strong>💡 توصية الذكاء الاصطناعي الاستباقية:</strong><br>بسبب تأخر شحنات الموردين، سيتم ترحيل تدفقات المرحلة إلى الشهر الثاني مع تفعيل غرامات التأخير التعاقدية المشروطة في حساب الضمان Escrow تلقائياً لحماية حقوق الشركة.'
                }
            };

            var f30Val = document.getElementById('f-30-val');
            var f60Val = document.getElementById('f-60-val');
            var f90Val = document.getElementById('f-90-val');
            var f30Bar = document.getElementById('f-30-bar');
            var f60Bar = document.getElementById('f-60-bar');
            var f90Bar = document.getElementById('f-90-bar');
            var statTotal = document.getElementById('stat-total-cashflow');
            var creditScore = document.getElementById('credit-score');
            var creditGrade = document.getElementById('credit-grade');
            var aiText = document.getElementById('ai-recommendation-text');

            // Initial bar widths
            if (f30Bar && f60Bar && f90Bar) {
                f30Bar.style.width = '85%';
                f60Bar.style.width = '75%';
                f90Bar.style.width = '95%';
            }

            function applyScenario(key) {
                var s = scenarios[key];
                if (!s) return;

                f30Val.textContent = s.f30;
                f60Val.textContent = s.f60;
                f90Val.textContent = s.f90;
                f30Bar.style.width = s.w30;
                f60Bar.style.width = s.w60;
                f90Bar.style.width = s.w90;
                statTotal.textContent = s.total;
                creditScore.textContent = s.score;
                creditGrade.textContent = s.grade;
                aiText.innerHTML = s.advice;

                document.querySelectorAll('.scenario-btn').forEach(function(b) {
                    b.classList.remove('active');
                });
                var activeBtn = document.getElementById('scen-' + key);
                if (activeBtn) activeBtn.classList.add('active');
            }

            var btnNormal = document.getElementById('scen-normal');
            var btnFx = document.getElementById('scen-fx');
            var btnSupply = document.getElementById('scen-supply');

            if (btnNormal) btnNormal.addEventListener('click', function() { applyScenario('normal'); });
            if (btnFx) btnFx.addEventListener('click', function() { applyScenario('fx'); });
            if (btnSupply) btnSupply.addEventListener('click', function() { applyScenario('supply'); });

            var btnExport = document.getElementById('btn-export-forecast-data');
            if (btnExport) {
                btnExport.addEventListener('click', function() {
                    var data = {
                        reportType: 'S&R CoreSync Predictive Cashflow & Credit Risk Audit',
                        generatedAt: new Date().toISOString(),
                        forecast90Days: statTotal.textContent,
                        counterpartyCreditScore: creditScore.textContent + ' / 100',
                        creditGrade: creditGrade.textContent,
                        modelsUsed: ['LSTM Neural Net', 'Monte Carlo 10,000 Iterations']
                    };

                    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = 'coresync_cashflow_risk_forecast.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                });
            }
        })();
    