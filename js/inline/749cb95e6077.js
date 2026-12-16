
        (function () {
            function initAppleLaunchpad() {
                const overlay = document.getElementById('appleMacosLaunchpadOverlay');
                const searchInput = document.getElementById('appleLaunchpadSearchInput');
                const grid = document.getElementById('appleLaunchpadGrid');
                if (!overlay) return;

                window.toggleAppleDockLaunchpad = function (e) {
                    if (e) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                    const isOpen = overlay.classList.contains('active');
                    if (isOpen) {
                        overlay.classList.remove('active');
                        if (searchInput) {
                            searchInput.value = '';
                            filterCards('');
                        }
                    } else {
                        overlay.classList.add('active');
                        if (searchInput) {
                            setTimeout(() => searchInput.focus(), 80);
                        }
                    }
                };

                function filterCards(query) {
                    if (!grid) return;
                    const q = query.toLowerCase().trim();
                    const cards = grid.querySelectorAll('.apple-launchpad-card');
                    cards.forEach(card => {
                        const name = card.getAttribute('data-name') || '';
                        const code = card.getAttribute('data-code') || '';
                        const vat = (card.querySelector('.apple-launchpad-vat') || {}).textContent || '';
                        if (!q || name.includes(q) || code.includes(q) || vat.toLowerCase().includes(q)) {
                            card.classList.remove('hidden');
                        } else {
                            card.classList.add('hidden');
                        }
                    });
                }

                if (searchInput) {
                    searchInput.addEventListener('input', (e) => filterCards(e.target.value));
                    searchInput.addEventListener('click', (e) => e.stopPropagation());
                }

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && overlay.classList.contains('active')) {
                        window.toggleAppleDockLaunchpad();
                    }
                });
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initAppleLaunchpad);
            } else {
                initAppleLaunchpad();
            }
        })();
    