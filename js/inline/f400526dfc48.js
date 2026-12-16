
        const storeData = {
            digital: [
                { id: 1, name: 'رخصة نظام S&R ERP السحابي', desc: 'نظام إدارة الموارد وتخطيط المؤسسات السيادي مع تشفير كامل للبيانات.', price: 4500, icon: '⚡' },
                { id: 2, name: 'حزمة قوالب المواقع 8K', desc: 'مكتبة تضم أكثر من 20 قالباً برمجياً فائق السرعة متوافق مع SEO.', price: 1850, icon: '🌐' },
                { id: 3, name: 'محرك التشفير السيادي للبيانات', desc: 'أداة حماية وعزل السجلات الحساسة والامتثال للمعايير الدولية.', price: 3200, icon: '🔒' }
            ],
            luxury: [
                { id: 4, name: 'بطاقة الأعمال الذكية NFC بالذهب 24K', desc: 'بطاقة معدنية فاخرة مدمجة بشريحة اتصال ذكي وختم بارز.', price: 750, icon: '💳' },
                { id: 5, name: 'ساعة الحضور الرقمية المشفرة', desc: 'جهاز تسجيل دخول بيومتري معتمد للمكاتب التنفيذية العليا.', price: 2900, icon: '⌚' },
                { id: 6, name: 'مجموعة الأختام المؤسسية الرسمية', desc: 'ختم هيدروليكي فاخر مع توثيق كودي QR متصل بالنظام السحابي.', price: 1100, icon: '📜' }
            ],
            services: [
                { id: 7, name: 'جلسة استشارية لتحليل الهيكل التقني', desc: 'استشارة تنفيذية لمدة ساعتين مع كبير المهندسين لتقييم الأنظمة.', price: 1500, icon: '💼' },
                { id: 8, name: 'تدقيق الأمان السيادي والامتثال ZATCA', desc: 'فحص شامل للأنظمة البرمجية ومطابقتها للمتطلبات الضريبية.', price: 5800, icon: '🛡️' },
                { id: 9, name: 'عقد صيانة ودعم فني سنوي VIP', desc: 'دعم تقني مدار على مدار الساعة مع استجابة فورية خلال 15 دقيقة.', price: 9600, icon: '🎖️' }
            ]
        };

        let currentStoreType = 'digital';

        function setStoreType(type) {
            currentStoreType = type;
            document.querySelectorAll('.type-card-btn').forEach(btn => btn.classList.remove('active'));
            event.currentTarget.classList.add('active');
            renderProducts();
        }

        function updateStorePreview() {
            const name = document.getElementById('storeNameInput').value || 'المتجر الإلكتروني';
            const tagline = document.getElementById('storeTaglineInput').value || 'حلول وخدمات حصرية';
            document.getElementById('previewStoreName').textContent = name;
            document.getElementById('previewStoreTagline').textContent = tagline;
            renderProducts();
        }

        function renderProducts() {
            const cur = document.getElementById('storeCurrencySelect').value;
            const rates = { EUR: { sym: '€', rate: 1 }, SAR: { sym: '﷼', rate: 4.05 }, AED: { sym: 'د.إ', rate: 3.97 }, USD: { sym: '$', rate: 1.08 } };
            const { sym, rate } = rates[cur] || rates['EUR'];

            const container = document.getElementById('productsGridContainer');
            container.innerHTML = '';

            const list = storeData[currentStoreType] || storeData.digital;
            list.forEach(p => {
                const priceFormatted = `${sym} ${(p.price * rate).toLocaleString('ar-SA', { minimumFractionDigits: 2 })}`;
                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                    <div>
                        <div class="product-image-box">${p.icon}</div>
                        <h3 class="product-name">${p.name}</h3>
                        <p class="product-desc">${p.desc}</p>
                    </div>
                    <div class="product-footer">
                        <span class="product-price">${priceFormatted}</span>
                        <button class="btn-add-cart" onclick="redirectToPayment('${p.name}', ${p.price * rate}, '${sym}')">
                            شراء الآن 🛍️
                        </button>
                    </div>
                `;
                container.appendChild(card);
            });
        }

        function redirectToPayment(itemName, amount, symbol) {
            window.location.href = `./payment-gateway.html?item=${encodeURIComponent(itemName)}&amt=${amount}&cur=${symbol}`;
        }

        function launchStore() {
            const toast = document.getElementById('toastNotification');
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 3000);
        }

        renderProducts();
    