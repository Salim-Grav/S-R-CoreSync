
        // مزامنة اختيارات المنصة التجريبية (Demo Sync Handler)
        document.addEventListener('DOMContentLoaded', function () {
            try {
                const params = new URLSearchParams(window.location.search);
                if (params.get('source') === 'demo' || params.has('service') || params.has('notes')) {
                    const service = params.get('service');
                    const budget = params.get('budget');
                    const notes = params.get('notes');

                    const serviceSelect = document.getElementById('contact-service');
                    if (serviceSelect && service) {
                        serviceSelect.value = service;
                    }

                    const budgetSelect = document.getElementById('contact-budget');
                    if (budgetSelect && budget) {
                        budgetSelect.value = budget;
                    }

                    const detailsInput = document.getElementById('contact-details');
                    if (detailsInput && notes) {
                        detailsInput.value = decodeURIComponent(notes);
                    }

                    const banner = document.getElementById('demo-sync-banner');
                    if (banner) {
                        banner.style.display = 'flex';
                    }

                    const contactEl = document.getElementById('contact');
                    if (contactEl) {
                        setTimeout(() => {
                            contactEl.scrollIntoView({ behavior: 'smooth' });
                        }, 250);
                    }
                }
            } catch (e) { console.error('Demo sync error:', e); }
        });
    