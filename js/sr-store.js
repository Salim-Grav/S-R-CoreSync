/* S&R CoreSync — Luxury Storefront Interactive Controller */
(function () {
    'use strict';

    var PRODUCTS = [
        { id: 'erp-core', cat: 'erp', catLabel: 'أنظمة ERP', icon: '🏢', title: 'S&R Sovereign Cloud ERP', desc: 'منظومة تخطيط موارد المؤسسات السحابية الكاملة مع ربط الضرائب الأوروبية BTW والفوترة الإلكترونية EN 16931.', price: 1490, cycle: 'ترخيص سنوي / شركة' },
        { id: 'rag-concierge', cat: 'ai', catLabel: 'الذكاء الاصطناعي', icon: '🤖', title: 'S&R AI Concierge & RAG Engine', desc: 'مساعد ذكي تنفيذي بصوت بشري طبيعي (Neural TTS) وفهرسة مستندات المؤسسة بالذكاء الاصطناعي.', price: 690, cycle: 'ترخيص سنوي' },
        { id: 'taxsync-pro', cat: 'tax', catLabel: 'الضرائب والمالية', icon: '💻', title: 'S&R TaxSync Pro Suite', desc: 'حاسبة وإقرارات الضرائب الهولندية الرسمية (AWR Art. 52) مع تصدير Digipoort XML الفوري.', price: 189, cycle: 'ترخيص سنوي / جهاز' },
        { id: 'secure-vault', cat: 'security', catLabel: 'الأمن السيبراني', icon: '🛡️', title: 'S&R SecureVault AES-256', desc: 'خزانة تشفير المستندات الحساسة وسلسلة الأدلة الجنائية WORM بمعيار ISO/IEC 27037.', price: 490, cycle: 'سنوي (1TB مشفر)' },
        { id: 'luxury-web', cat: 'ai', catLabel: 'المتاجر والهوية', icon: '✨', title: 'Luxury Storefront & Brand Identity', desc: 'تصميم وبناء متجر إلكتروني فاخر متعدد اللغات (RTL/LTR) مع دفع أوروبي ومساعد ذكي مدمج.', price: 2450, cycle: 'باقة إطلاق متكاملة' },
        { id: 'cloud-pos', cat: 'erp', catLabel: 'نقاط البيع', icon: '⚡', title: 'S&R CloudPOS Live Terminal', desc: 'محطة نقاط بيع وكاشير سحابية متصلة لحظياً بالمحاسبة والمخزون وطابعات الإيصالات الحرارية.', price: 299, cycle: 'سنوي / نقطة بيع' }
    ];

    var cart = [];
    var activeCategory = 'all';
    var searchTerm = '';

    function fmtMoney(val) {
        if (window.SRFormat && typeof window.SRFormat.formatCurrency === 'function') {
            return window.SRFormat.formatCurrency(val, 'EUR');
        }
        return '€' + Number(val).toFixed(2);
    }

    function fmtNum(val) {
        if (window.SRFormat && typeof window.SRFormat.formatNumber === 'function') {
            return window.SRFormat.formatNumber(val);
        }
        return String(val);
    }

    function renderProducts() {
        var grid = document.getElementById('srStoreGrid');
        if (!grid) return;
        grid.textContent = '';

        var filtered = PRODUCTS.filter(function (p) {
            var catOk = activeCategory === 'all' || p.cat === activeCategory;
            var q = searchTerm.trim().toLowerCase();
            var qOk = !q || p.title.toLowerCase().indexOf(q) !== -1 || p.desc.toLowerCase().indexOf(q) !== -1 || p.catLabel.toLowerCase().indexOf(q) !== -1;
            return catOk && qOk;
        });

        filtered.forEach(function (p) {
            var card = document.createElement('article');
            card.className = 'sr-product-card';
            card.innerHTML =
                '<div class="sr-product-top">' +
                '<span class="sr-product-icon" aria-hidden="true">' + p.icon + '</span>' +
                '<span class="sr-product-cat">' + p.catLabel + '</span>' +
                '</div>' +
                '<h2>' + p.title + '</h2>' +
                '<p>' + p.desc + '</p>' +
                '<div class="sr-product-price-row">' +
                '<strong class="sr-product-price">' + fmtMoney(p.price) + '</strong>' +
                '<span class="sr-product-cycle">' + p.cycle + '</span>' +
                '</div>' +
                '<div class="sr-product-actions">' +
                '<button type="button" class="sr-btn-gold" data-add="' + p.id + '">أضف للسلة</button>' +
                '<button type="button" class="sr-btn-ask" data-ask="' + p.title + '">استشر AI</button>' +
                '</div>';
            grid.appendChild(card);
        });
    }

    function renderCart() {
        var list = document.getElementById('srCartItems');
        var cnt = document.getElementById('srCartCount');
        var subEl = document.getElementById('srCartSubtotal');
        var btwEl = document.getElementById('srCartBtw');
        var totEl = document.getElementById('srCartTotal');
        if (!list) return;

        var totalQty = 0;
        var subtotal = 0;
        list.textContent = '';

        cart.forEach(function (item) {
            totalQty += item.qty;
            subtotal += item.price * item.qty;
            var row = document.createElement('div');
            row.className = 'sr-cart-item';
            row.innerHTML =
                '<div><strong>' + item.title + '</strong><br><small style="color:#94a3b8;">' + fmtNum(item.qty) + ' × ' + fmtMoney(item.price) + '</small></div>' +
                '<button type="button" class="sr-btn-ask" data-remove="' + item.id + '" aria-label="حذف">✕</button>';
            list.appendChild(row);
        });

        if (!cart.length) {
            var empty = document.createElement('p');
            empty.style.color = '#94a3b8';
            empty.style.textAlign = 'center';
            empty.textContent = 'السلة فارغة حالياً — أضف أي باقة للبدء.';
            list.appendChild(empty);
        }

        var btw = subtotal * 0.21;
        var total = subtotal + btw;
        if (cnt) cnt.textContent = fmtNum(totalQty);
        if (subEl) subEl.textContent = fmtMoney(subtotal);
        if (btwEl) btwEl.textContent = fmtMoney(btw);
        if (totEl) totEl.textContent = fmtMoney(total);
    }

    function init() {
        renderProducts();
        renderCart();

        document.querySelectorAll('.sr-filter-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                document.querySelectorAll('.sr-filter-btn').forEach(function (b) { b.classList.remove('is-active'); });
                btn.classList.add('is-active');
                activeCategory = btn.getAttribute('data-cat') || 'all';
                renderProducts();
            });
        });

        var search = document.getElementById('srStoreSearch');
        if (search) {
            search.addEventListener('input', function () {
                searchTerm = search.value || '';
                renderProducts();
            });
        }

        var drawer = document.getElementById('srCartDrawer');
        var openBtn = document.getElementById('srCartOpenBtn');
        var closeBtn = document.getElementById('srCartCloseBtn');
        if (openBtn && drawer) openBtn.addEventListener('click', function () { drawer.classList.add('is-open'); });
        if (closeBtn && drawer) closeBtn.addEventListener('click', function () { drawer.classList.remove('is-open'); });

        document.addEventListener('click', function (e) {
            var addId = e.target.getAttribute && e.target.getAttribute('data-add');
            if (addId) {
                var prod = PRODUCTS.find(function (p) { return p.id === addId; });
                if (prod) {
                    var existing = cart.find(function (c) { return c.id === addId; });
                    if (existing) existing.qty += 1;
                    else cart.push({ id: prod.id, title: prod.title, price: prod.price, qty: 1 });
                    renderCart();
                    if (drawer) drawer.classList.add('is-open');
                }
            }
            var remId = e.target.getAttribute && e.target.getAttribute('data-remove');
            if (remId) {
                cart = cart.filter(function (c) { return c.id !== remId; });
                renderCart();
            }
            var askTitle = e.target.getAttribute && e.target.getAttribute('data-ask');
            if (askTitle) {
                var launcher = document.getElementById('sr-agent-launcher');
                var input = document.getElementById('sr-agent-input');
                if (launcher) launcher.click();
                if (input) {
                    input.value = 'أريد تفاصيل إضافية عن باقة: ' + askTitle;
                    input.focus();
                }
            }
        });

        var waBtn = document.getElementById('srCartCheckoutWa');
        if (waBtn) {
            waBtn.addEventListener('click', function () {
                if (!cart.length) return;
                var summary = cart.map(function (c) { return '- ' + c.title + ' (x' + c.qty + ')'; }).join('\n');
                var msg = 'طلب عرض سعر / شراء من متجر S&R CoreSync:\n' + summary;
                window.open('https://wa.me/31618111116?text=' + encodeURIComponent(msg), '_blank', 'noopener');
            });
        }

        document.addEventListener('sr:localechange', function () {
            renderProducts();
            renderCart();
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
