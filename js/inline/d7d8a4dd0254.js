
        // Load Manifest and Populate Grid
        let currentFilter = 'all';
        let allAssets = [];

        async function initStudio() {
            try {
                const res = await fetch('./assets/social-8k-branding/manifest.json');
                const data = await res.json();
                allAssets = data.assets || [];
                const cAll = document.getElementById('countAll');
                if (cAll) cAll.textContent = allAssets.length;
                renderGrid();
            } catch (err) {
                console.error('Failed to load manifest.json', err);
            }
        }

        function copyDimensions(dims) {
            navigator.clipboard.writeText(dims);
            alert('📋 تم نسخ القياس المعياري (' + dims + ' px) بنجاح!');
        }

        function getRatioClass(ratio) {
            if (ratio === '1:1') return 'ratio-1-1';
            if (ratio === '9:16') return 'ratio-9-16';
            if (ratio === '4:1') return 'ratio-4-1';
            if (ratio === '3:1') return 'ratio-3-1';
            if (ratio === '4:5') return 'ratio-4-5';
            if (ratio === '5.91:1') return 'ratio-5-91';
            if (ratio === '2.63:1') return 'ratio-2-63';
            if (ratio === '1.91:1') return 'ratio-1-91';
            return 'ratio-16-9';
        }

        function renderGrid() {
            const grid = document.getElementById('assetsGrid');
            grid.innerHTML = '';

            const filtered = allAssets.filter(item => {
                if (currentFilter === 'all') return true;
                if (currentFilter === 'Universal' && item.platform.includes('Universal')) return true;
                if (currentFilter === 'LinkedIn' && item.platform.includes('LinkedIn')) return true;
                if (currentFilter === 'Facebook' && (item.platform.includes('Meta') || item.platform.includes('Facebook'))) return true;
                if (currentFilter === 'X' && (item.platform.includes('X') || item.platform.includes('Twitter'))) return true;
                if (currentFilter === 'YouTube' && item.platform.includes('YouTube')) return true;
                if (currentFilter === 'Instagram' && item.platform.includes('Instagram')) return true;
                if (currentFilter === 'Highlights' && item.id.includes('highlight')) return true;
                if (currentFilter === 'TikTok' && item.platform.includes('TikTok')) return true;
                if (currentFilter === 'Snapchat' && item.platform.includes('Snapchat')) return true;
                if (currentFilter === 'Telegram' && item.platform.includes('Telegram')) return true;
                if (currentFilter === 'WhatsApp' && item.platform.includes('WhatsApp')) return true;
                if (currentFilter === 'Shorts' && (item.id.includes('video-short') || item.aspect_ratio === '9:16')) return true;
                return false;
            });

            filtered.forEach(asset => {
                const card = document.createElement('div');
                card.className = 'asset-card';

                const ratioClass = getRatioClass(asset.aspect_ratio);
                const webpFile = asset.file.replace('.png', '.webp');

                card.innerHTML = `
                    <div class="preview-box ${ratioClass}" onclick="openLightbox('${asset.file}', '${asset.title}')">
                        <img src="./${webpFile}" alt="${asset.title}" loading="lazy" onerror="this.src='./${asset.file}'">
                        <div class="zoom-overlay">
                            <span class="zoom-tag">🔍 استعراض بدقة 8K</span>
                        </div>
                    </div>
                    <div class="asset-meta">
                        <div class="meta-badges">
                            <span class="meta-tag tag-res">${asset.resolution}</span>
                            <span class="meta-tag tag-ratio">${asset.aspect_ratio}</span>
                            <span class="meta-tag tag-platform">${asset.platform}</span>
                        </div>
                        <h2 class="asset-title">${asset.title}</h2>
                        <p class="asset-desc">${asset.description}</p>
                        <div class="asset-actions">
                            <a href="./${asset.file}" download class="btn-download btn-download-png" title="تحميل ملف الـ PNG بدقة 8K كاملة">
                                <span>Master PNG 👑</span>
                            </a>
                            <a href="./${webpFile}" download class="btn-download btn-download-webp" title="تحميل نسخة WebP مضغوطة">
                                <span>WebP عالي الدقة ⚡</span>
                            </a>
                        </div>
                    </div>
                `;
                grid.appendChild(card);
            });
        }

        // Filtering
        const filterBtns = document.querySelectorAll('.filter-btn');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentFilter = btn.getAttribute('data-filter');
                renderGrid();
            });
        });

        // Lightbox
        const modal = document.getElementById('lightboxModal');
        const lbImg = document.getElementById('lightboxImg');
        const lbTitle = document.getElementById('lightboxTitle');
        const lbDlPng = document.getElementById('lightboxDlPng');
        const lbDlWebp = document.getElementById('lightboxDlWebp');
        const btnClose = document.getElementById('btnCloseLightbox');

        window.openLightbox = function(pngPath, title) {
            lbImg.src = './' + pngPath;
            lbTitle.textContent = title;
            lbDlPng.href = './' + pngPath;
            lbDlWebp.href = './' + pngPath.replace('.png', '.webp');
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        };

        function closeLightbox() {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }

        btnClose.addEventListener('click', closeLightbox);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeLightbox();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) closeLightbox();
        });

        initStudio();
    