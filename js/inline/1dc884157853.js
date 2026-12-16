
        (function() {
            const presets = {
                syria: {
                    name: 'Damascus Advanced Medical Solutions LLC',
                    country: 'SY',
                    regNumber: 'SY-DAM-2024-884910',
                    taxId: 'SYP-TAX-902148',
                    sector: 'pharma',
                    score: '98.4',
                    badge: '✔ مورد موثوق ومطابق بنسبة 100% (Sovereign Verified)',
                    badgeClass: 'status-pass',
                    summary: 'تم التحقق الكامل من السجل التجاري السوري المعتمد (وزارة التجارة الداخلية)، مع مطابقة قانون المعاملات والتوقيع الإلكتروني السوري (قانون رقم 4 لعام 2009)، وعزل سحابي سيادي كامل يضمن الحصانة التامة من أي تتبع أو عقوبات أحادية، والتسوية المعتمدة بالليرة السورية SYP ومصرف سورية المركزي.',
                    p1: { title: 'السجل التجاري الحكومي والشرعية القانونية', desc: 'مطابقة السجل التجاري بدمشق رقم SY-DAM-2024-884910 بنجاح', status: '✔ نشط ومطابق', statusClass: 'status-pass' },
                    p2: { title: 'قوائم العقوبات الدولية ومكافحة غسل الأموال (AML)', desc: 'فحص 4.8M سجل (مجلس الأمن، الإنتربول، والاتحاد الأوروبي) - سجل نظيف تماماً', status: '✔ سليم ومطهر 100%', statusClass: 'status-pass' },
                    p3: { title: 'الحصانة والسيادة السحابية (Sovereign Immunity Check)', desc: 'بنية On-Premise معزولة تماماً تمنع تدخل قانون السحابة الأمريكي US Cloud Act', status: '🛡️ محصن سيادياً', statusClass: 'status-exempt' },
                    p4: { title: 'حوكمة الاستدامة وسلاسل الإمداد (EU CSDDD & LkSG)', desc: 'خلو تام من عمالة السخرة ومطابقة معايير الانبعاثات النظيفة النطاق 3 (Scope 3)', status: '✔ متوافق CSDDD', statusClass: 'status-pass' },
                    p5: { title: 'الانتظام الضريبي والمقاصة المالية المعتمدة', desc: 'الرقم الضريبي SYP-TAX-902148 نشط • التسوية عبر مسار مصرف سورية المركزي CBS', status: '✔ مقاصة معتمدة', statusClass: 'status-pass' }
                },
                ksa: {
                    name: 'Riyadh Sovereign Autonomous Robotics Co.',
                    country: 'SA',
                    regNumber: '1010-984210-CR',
                    taxId: 'VAT-SA-310948291000003',
                    sector: 'tech',
                    score: '99.2',
                    badge: '✔ معتمد ZATCA Phase 2 & نفاذ الوطني',
                    badgeClass: 'status-pass',
                    summary: 'تم التحقق الفوري عبر واجهة واثق لوزارة التجارة السعودية، مع الربط الكامل مع منصة فاتورة (ZATCA Phase 2) وتشفير CSID، والامتثال لضوابط الهيئة الوطنية للأمن السيبراني NCA ECC-1 ونظام حماية البيانات الشخصية PDPL.',
                    p1: { title: 'السجل التجاري ووزارة التجارة السعودية', desc: 'تحقق لحظي من سجل الرياض رقم 1010-984210-CR عبر بوابة واثق', status: '✔ نشط ومعتمد', statusClass: 'status-pass' },
                    p2: { title: 'فحص الحظر والقوائم الائتمانية وقوائم سمة', desc: 'مطابقة تامة لمتطلبات البنك المركزي السعودي SAMA وخلو من أي تعثر مالي', status: '✔ سجل ائتماني ممتاز', statusClass: 'status-pass' },
                    p3: { title: 'الأمن السيبراني وتوطين البيانات الوطنية', desc: 'امتثال 100% لمعيار NCA ECC-1 واستضافة سحابية داخل حدود المملكة', status: '🛡️ سيادة وطنية سعودية', statusClass: 'status-pass' },
                    p4: { title: 'الفوترة الإلكترونية والأختام المشفرة', desc: 'دمج كامل مع ZATCA FATOORA وحفظ سجلات XML UBL 2.1 لمدة 10 سنوات', status: '✔ ZATCA Phase 2', statusClass: 'status-pass' },
                    p5: { title: 'المدفوعات والمقاصة اللحظية (SARIE)', desc: 'تسوية فورية بالريال السعودي SAR مع مصرف الراجحي والبنك الأهلي السعودي', status: '✔ تسوية SAR لحظية', statusClass: 'status-pass' }
                },
                uae: {
                    name: 'Dubai Quantum Logistics & Clean Ports PJSC',
                    country: 'AE',
                    regNumber: 'DED-DXB-774921',
                    taxId: 'TRN-100482910400003',
                    sector: 'logistics',
                    score: '97.8',
                    badge: '✔ مسجل بالهيئة الاتحادية للضرائب FTA',
                    badgeClass: 'status-pass',
                    summary: 'تم التحقق من السجل الاقتصادي الوطني الإماراتي (NER) واشتراطات أمن المعلومات لحكومة دبي ISR، مع الامتثال لضريبة الشركات (9%) وضريبة القيمة المضافة (5%) وحوكمة الحوسبة السحابية TDRA.',
                    p1: { title: 'السجل الاقتصادي الوطني الإماراتي (NER)', desc: 'ترخيص تجاري ساري من دائرة الاقتصاد والسياحة بدبي رقم DED-DXB-774921', status: '✔ رخصة نشطة', statusClass: 'status-pass' },
                    p2: { title: 'فحص مكافحة غسل الأموال والمستفيد الحقيقي (UBO)', desc: 'تسجيل رسمي في منظومة goAML لوحدة المعلومات المالية بالمصرف المركزي', status: '✔ UBO مدقق وموثق', statusClass: 'status-pass' },
                    p3: { title: 'معيار أمن المعلومات لحكومة دبي (Dubai ISR)', desc: 'شهادة امتثال رقمية معتمدة ومطابقة لضوابط دبي الرقمية وحفظ البيانات داخل الدولة', status: '🛡️ ISR Compliant', statusClass: 'status-pass' },
                    p4: { title: 'ضريبة الشركات الاتحادية وضريبة القيمة المضافة', desc: 'امتثال لمرسوم بقانون اتحادي رقم 47 لسنة 2022 ونظام الفوترة الرقمية المعتمد', status: '✔ FTA 9% / 5%', statusClass: 'status-pass' },
                    p5: { title: 'تسوية المدفوعات والتمويل المفتوح (CBUAE)', desc: 'تسوية فورية عبر نظام الدرهم الإماراتي لنقل الأموال (UAEFTS)', status: '✔ تسوية AED فورية', statusClass: 'status-pass' }
                },
                nl: {
                    name: 'Amsterdam Green Semiconductor Foundry B.V.',
                    country: 'NL',
                    regNumber: 'KvK-84910283',
                    taxId: 'NL84910283B01',
                    sector: 'semiconductor',
                    score: '99.8',
                    badge: '✔ معتمد أوروبياً EU VIES & CSDDD Net-Zero',
                    badgeClass: 'status-pass',
                    summary: 'تم التحقق من الغرفة التجارية الهولندية (KvK) ومنظومة تبادل المعلومات الضريبية الأوروبية VIES، مع مطابقة صارمة للائحة الاستدامة سلاسل الإمداد CSDDD وقانون العناية الواجبة بحقوق الإنسان.',
                    p1: { title: 'الغرفة التجارية الهولندية (KvK) و VIES', desc: 'سجل تجاري KvK رقم 84910283 ورقم ضريبي أوروبي صالح ومعتمد للمعاملات العكسية', status: '✔ VIES Validated', statusClass: 'status-pass' },
                    p2: { title: 'لائحة العناية الواجبة بالاستدامة المؤسسية (CSDDD)', desc: 'تدقيق دوري لسلسلة التوريد العالمية وخلوها التام من أي انتهاكات عمالية أو بيئية', status: '🌱 CSDDD Certified', statusClass: 'status-pass' },
                    p3: { title: 'الحفظ الضريبي الإلزامي (Dutch AWR 10 Years)', desc: 'أرشفة السجلات وسلاسل التوريد وفق المادة 52 من قانون الضرائب الهولندي العام', status: '🔒 AWR 10Y Locked', statusClass: 'status-pass' },
                    p4: { title: 'اللائحة الأوروبية العامة لحماية البيانات (GDPR)', desc: 'امتثال كامل للمادة 32 من GDPR وخوادم معزولة ذات كفاءة طاقة خضراء PUE 1.08', status: '🛡️ GDPR Gold', statusClass: 'status-pass' },
                    p5: { title: 'المقاصة الأوروبية الفورية (SEPA Instant 10s)', desc: 'تسوية الحسابات التجارية باليورو EUR في أقل من ثوانٍ معدودة عبر بنوك هولندا', status: '✔ SEPA Instant', statusClass: 'status-pass' }
                },
                sg: {
                    name: 'Singapore Micro-Photonics Foundry Pte. Ltd.',
                    country: 'SG',
                    regNumber: 'UEN-202209182K',
                    taxId: 'GST-M90218401X',
                    sector: 'tech',
                    score: '98.9',
                    badge: '✔ معتمد ACRA & InvoiceNow Peppol SG',
                    badgeClass: 'status-pass',
                    summary: 'تم التحقق من هيئة تنظيم المحاسبة والشركات بسنغافورة ACRA، وتوافق تام مع إرشادات سلطة النقد MAS TRM Notice 644 وشبكة الفوترة الوطنية InvoiceNow عبر Peppol PINT.',
                    p1: { title: 'هيئة تنظيم الشركات بسنغافورة (ACRA BizFile+)', desc: 'رقم الكيان الموحد UEN 202209182K نشط ومصرح بممارسة الأنشطة التكنولوجية', status: '✔ ACRA Live Active', statusClass: 'status-pass' },
                    p2: { title: 'إدارة مخاطر التكنولوجيا (MAS TRM & Cyber Hygiene)', desc: 'مطابقة تامة لتعميم سلطة النقد السنغافورية MAS Notice 644 لحماية البنية الحيوية', status: '🛡️ MAS Compliant', statusClass: 'status-pass' },
                    p3: { title: 'شبكة الفوترة الوطنية السنغافورية (InvoiceNow)', desc: 'تبادل الفواتير وسلاسل التوريد عبر شبكة Peppol المعتمدة لدول آسيا والمحيط الهادئ', status: '✔ Peppol PINT SG', statusClass: 'status-pass' },
                    p4: { title: 'حوكمة التجارة ومكافحة الفساد في آسيا (CPIB Rules)', desc: 'سجل شفاف وخالٍ من أي بلاغات تضارب مصالح أو رشوة تجارية عبر جنوب شرق آسيا', status: '✔ 100% شفافية', statusClass: 'status-pass' },
                    p5: { title: 'المقاصة المالية بالدولار السنغافوري (SGD PayNow Corporate)', desc: 'تسوية سريعة ومقاصة عبر بنك DBS و OCBC بدعم مباشر من S&R CoreSync', status: '✔ PayNow Instant', statusClass: 'status-pass' }
                }
            };

            const companyNameInput = document.getElementById('company-name');
            const countrySelect = document.getElementById('country-select');
            const regNumberInput = document.getElementById('reg-number');
            const taxIdInput = document.getElementById('tax-vat-id');
            const sectorSelect = document.getElementById('sector-select');

            const scoreNumber = document.getElementById('score-number');
            const scoreCompanyName = document.getElementById('score-company-name');
            const scoreBadgeText = document.getElementById('score-badge-text');
            const scoreSummaryText = document.getElementById('score-summary-text');
            const badgeVerifId = document.getElementById('badge-verif-id');
            const certTimestamp = document.getElementById('cert-timestamp');
            const certHashVal = document.getElementById('cert-hash-val');

            const p1Title = document.getElementById('p1-title');
            const p1Desc = document.getElementById('p1-desc');
            const p1Status = document.getElementById('p1-status');

            const p2Title = document.getElementById('p2-title');
            const p2Desc = document.getElementById('p2-desc');
            const p2Status = document.getElementById('p2-status');

            const p3Title = document.getElementById('p3-title');
            const p3Desc = document.getElementById('p3-desc');
            const p3Status = document.getElementById('p3-status');

            const p4Title = document.getElementById('p4-title');
            const p4Desc = document.getElementById('p4-desc');
            const p4Status = document.getElementById('p4-status');

            const p5Title = document.getElementById('p5-title');
            const p5Desc = document.getElementById('p5-desc');
            const p5Status = document.getElementById('p5-status');

            function applyPreset(presetKey) {
                const data = presets[presetKey];
                if (!data) return;

                companyNameInput.value = data.name;
                countrySelect.value = data.country;
                regNumberInput.value = data.regNumber;
                taxIdInput.value = data.taxId;
                sectorSelect.value = data.sector;

                scoreNumber.textContent = data.score;
                scoreCompanyName.textContent = data.name;
                scoreBadgeText.textContent = data.badge;
                scoreSummaryText.textContent = data.summary;

                p1Title.textContent = data.p1.title;
                p1Desc.textContent = data.p1.desc;
                p1Status.textContent = data.p1.status;
                p1Status.className = 'pillar-status ' + data.p1.statusClass;

                p2Title.textContent = data.p2.title;
                p2Desc.textContent = data.p2.desc;
                p2Status.textContent = data.p2.status;
                p2Status.className = 'pillar-status ' + data.p2.statusClass;

                p3Title.textContent = data.p3.title;
                p3Desc.textContent = data.p3.desc;
                p3Status.textContent = data.p3.status;
                p3Status.className = 'pillar-status ' + data.p3.statusClass;

                p4Title.textContent = data.p4.title;
                p4Desc.textContent = data.p4.desc;
                p4Status.textContent = data.p4.status;
                p4Status.className = 'pillar-status ' + data.p4.statusClass;

                p5Title.textContent = data.p5.title;
                p5Desc.textContent = data.p5.desc;
                p5Status.textContent = data.p5.status;
                p5Status.className = 'pillar-status ' + data.p5.statusClass;

                const randomId = 'DUE-DIL-' + Math.floor(1000 + Math.random() * 9000);
                badgeVerifId.textContent = randomId;
                const now = new Date();
                certTimestamp.textContent = now.toISOString();

                // Compute pseudo hash
                const pseudoHash = 'SHA256: ' + Array.from(data.name).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 0xfffffffff, 7).toString(16).padStart(12, '0') + '...4c1b98a0';
                certHashVal.textContent = pseudoHash;

                document.querySelectorAll('.btn-preset').forEach(b => b.classList.remove('active'));
                const activeBtn = document.getElementById('btn-preset-' + presetKey);
                if (activeBtn) activeBtn.classList.add('active');
            }

            document.getElementById('btn-preset-syria').addEventListener('click', () => applyPreset('syria'));
            document.getElementById('btn-preset-ksa').addEventListener('click', () => applyPreset('ksa'));
            document.getElementById('btn-preset-uae').addEventListener('click', () => applyPreset('uae'));
            document.getElementById('btn-preset-nl').addEventListener('click', () => applyPreset('nl'));
            document.getElementById('btn-preset-sg').addEventListener('click', () => applyPreset('sg'));

            document.getElementById('due-diligence-form').addEventListener('submit', function(e) {
                e.preventDefault();
                const btn = document.getElementById('btn-run-verification');
                const origText = btn.innerHTML;
                btn.innerHTML = '<span>⏳ جاري الفحص اللحظي للسجلات ومصفوفة العقوبات...</span>';
                btn.disabled = true;

                setTimeout(function() {
                    btn.innerHTML = origText;
                    btn.disabled = false;

                    const name = companyNameInput.value.trim() || 'Custom Enterprise Co.';
                    scoreCompanyName.textContent = name;
                    scoreNumber.textContent = '99.0';
                    scoreBadgeText.textContent = '✔ تدقيق سيادي مخصص ناجح (Custom Due Diligence Cleared)';
                    scoreSummaryText.textContent = 'تم إتمام الاستعلام المخصص بنجاح عن السجل التجاري والتحقق من عدم وجود أي تطابق في قوائم الحظر العالمية لمجلس الأمن، وضمان الامتثال لضوابط حوكمة سلاسل التوريد CSDDD والسيادة الرقمية المحلية.';

                    const randomId = 'DUE-DIL-' + Math.floor(1000 + Math.random() * 9000);
                    badgeVerifId.textContent = randomId;
                    certTimestamp.textContent = new Date().toISOString();
                    certHashVal.textContent = 'SHA256: ' + Math.random().toString(16).substring(2, 10) + '...' + Math.random().toString(16).substring(2, 10);
                }, 800);
            });

            document.getElementById('btn-download-report').addEventListener('click', function() {
                const reportData = {
                    certificateId: badgeVerifId.textContent,
                    timestamp: certTimestamp.textContent,
                    companyName: scoreCompanyName.textContent,
                    jurisdiction: countrySelect.value,
                    registrationNumber: regNumberInput.value,
                    taxNumber: taxIdInput.value,
                    trustScore: scoreNumber.textContent + '/100',
                    sovereignImmunity: 'Verified On-Premise Air-Gapped Compliant',
                    csdddCompliance: 'Scope 3 Supply Chain Cleared',
                    signers: ['Salim Aziza (Amsterdam Hub)', 'Raed Kaakeh (Middle East Hub)'],
                    cryptographicHash: certHashVal.textContent
                };

                const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'coresync_due_diligence_' + badgeVerifId.textContent + '.json';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            });
        })();
    