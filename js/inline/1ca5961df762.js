
        function toggleCartDrawer() {
            const drawer = document.getElementById('cartSlideover');
            drawer.classList.toggle('open');
        }

        function updateCurrency() {
            const cur = document.getElementById('currencySelect').value;
            const rates = {
                'EUR': '€ 14,500.00',
                'SAR': '﷼ 58,725.00',
                'AED': 'د.إ 57,500.00',
                'USD': '$ 15,660.00'
            };
            const val = rates[cur] || rates['EUR'];
            document.getElementById('cartPriceDisplay').textContent = val;
            document.getElementById('cartTotalDisplay').textContent = val;
        }

        function applyTheme() {
            const th = document.getElementById('themeSelect').value;
            if (th === 'cyan') {
                document.documentElement.style.setProperty('--sr-gold', '#38bdf8');
                document.documentElement.style.setProperty('--sr-gold-light', '#7dd3fc');
            } else if (th === 'emerald') {
                document.documentElement.style.setProperty('--sr-gold', '#10b981');
                document.documentElement.style.setProperty('--sr-gold-light', '#6ee7b7');
            } else {
                document.documentElement.style.setProperty('--sr-gold', '#d4af37');
                document.documentElement.style.setProperty('--sr-gold-light', '#f3dfba');
            }
        }

        function applyCustomizer() {
            const ind = document.getElementById('industrySelect').value;
            console.log('Applied industry:', ind);
        }
    