
        // كاشف الشاشات الذكية وعتاد التلفاز (Smart TV / Low-Power Hardware Auto-Detector)
        (function() {
            const ua = (navigator.userAgent || '').toLowerCase();
            const isTv = /smart-tv|smarttv|googletv|appletv|hbbtv|pov_tv|netcast.tv|viera|roku|aftt|aftm|firetv|tizen|webos|boxee|kylo|crkey|bravia|playstation|xbox|android.*tv/i.test(ua)
                      || (navigator.deviceMemory && navigator.deviceMemory <= 2)
                      || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && window.innerWidth >= 1200);
            if (isTv) {
                document.documentElement.classList.add('smart-tv-hardware');
            }
        })();

        // المتغيرات العامة للسلايدر
        let currentSlideIndex = 0;
        const totalSlides = 3;
        let slideInterval = null;
        let progressInterval = null;
        const slideDuration = 6000; // 6 ثوانٍ لكل شريحة
        let progressPercent = 0;
        let isPlaying = true;

        function updateSlideUI() {
            const slides = document.querySelectorAll('#slidesTrack .showcase-slide-item');
            slides.forEach((slide, idx) => {
                if (idx === currentSlideIndex) {
                    slide.classList.add('active');
                } else {
                    slide.classList.remove('active');
                }
            });

            for (let i = 0; i < totalSlides; i++) {
                const dot = document.getElementById(`slideDot${i}`);
                if (dot) {
                    if (i === currentSlideIndex) {
                        dot.classList.add('active');
                    } else {
                        dot.classList.remove('active');
                    }
                }
            }
            resetProgressBar();
        }

        function nextSlide() {
            currentSlideIndex = (currentSlideIndex + 1) % totalSlides;
            updateSlideUI();
        }

        function prevSlide() {
            currentSlideIndex = (currentSlideIndex - 1 + totalSlides) % totalSlides;
            updateSlideUI();
        }

        function goToSlide(index) {
            currentSlideIndex = index;
            updateSlideUI();
        }

        function resetProgressBar() {
            progressPercent = 0;
            const bar = document.getElementById('sliderProgressBar');
            if (bar) bar.style.width = '0%';
        }

        function startAutoPlay() {
            stopAutoPlay();
            progressPercent = 0;
            const stepMs = 200;
            const stepIncrement = (stepMs / slideDuration) * 100;

            progressInterval = setInterval(() => {
                if (!isPlaying) return;
                progressPercent += stepIncrement;
                const bar = document.getElementById('sliderProgressBar');
                if (bar) bar.style.width = `${Math.min(progressPercent, 100)}%`;

                if (progressPercent >= 100) {
                    nextSlide();
                }
            }, stepMs);
        }

        function stopAutoPlay() {
            if (progressInterval) clearInterval(progressInterval);
        }

        function pauseSliderAutoPlay() {
            isPlaying = false;
            updatePlaybackBtnState();
        }

        function resumeSliderAutoPlay() {
            const viewSlider = document.getElementById('viewSlider');
            if (viewSlider && !viewSlider.classList.contains('is-hidden')) {
                isPlaying = true;
                updatePlaybackBtnState();
            }
        }

        function togglePlayback() {
            isPlaying = !isPlaying;
            updatePlaybackBtnState();
        }

        function updatePlaybackBtnState() {
            const icon = document.getElementById('playbackIcon');
            const text = document.getElementById('playbackText');
            if (icon && text) {
                if (isPlaying) {
                    icon.textContent = '⏸';
                    text.textContent = 'إيقاف مؤقت';
                } else {
                    icon.textContent = '▶';
                    text.textContent = 'تشغيل تلقائي';
                }
            }
        }

        // دعم السحب باللمس على الجوال (Touch Swipe Support)
        let touchStartX = 0;
        let touchEndX = 0;
        const viewport = document.getElementById('sliderViewport');
        if (viewport) {
            viewport.addEventListener('touchstart', (e) => {
                touchStartX = e.changedTouches[0].screenX;
            }, { passive: true });

            viewport.addEventListener('touchend', (e) => {
                touchEndX = e.changedTouches[0].screenX;
                handleSwipeGesture();
            }, { passive: true });
        }

        function handleSwipeGesture() {
            const swipeDistance = touchEndX - touchStartX;
            if (Math.abs(swipeDistance) > 40) {
                if (swipeDistance > 0) {
                    // سحب لليمين (السابق في RTL)
                    prevSlide();
                } else {
                    // سحب لليسار (التالي في RTL)
                    nextSlide();
                }
            }
        }

        // كونسول التبديل بين الأوضاع
        function setShowcaseView(mode) {
            const vSlider = document.getElementById('viewSlider');
            const vEmblem = document.getElementById('viewEmblem');
            const vSalim = document.getElementById('viewSalim');
            const vRaed = document.getElementById('viewRaed');
            const vDual = document.getElementById('viewDual');

            const tSlider = document.getElementById('tabSlider');
            const tEmblem = document.getElementById('tabEmblem');
            const tSalim = document.getElementById('tabSalim');
            const tRaed = document.getElementById('tabRaed');
            const tDual = document.getElementById('tabDual');

            [tSlider, tEmblem, tSalim, tRaed, tDual].forEach(t => { if (t) t.classList.remove('active'); });
            [vSlider, vEmblem, vSalim, vRaed, vDual].forEach(v => { if (v) v.classList.add('is-hidden'); });

            if (mode === 'slider') {
                if (vSlider) vSlider.classList.remove('is-hidden');
                if (tSlider) tSlider.classList.add('active');
                isPlaying = true;
                startAutoPlay();
            } else {
                stopAutoPlay();
                if (mode === 'emblem') {
                    if (vEmblem) vEmblem.classList.remove('is-hidden');
                    if (tEmblem) tEmblem.classList.add('active');
                } else if (mode === 'salim') {
                    if (vSalim) vSalim.classList.remove('is-hidden');
                    if (tSalim) tSalim.classList.add('active');
                } else if (mode === 'raed') {
                    if (vRaed) vRaed.classList.remove('is-hidden');
                    if (tRaed) tRaed.classList.add('active');
                } else if (mode === 'dual') {
                    if (vDual) vDual.classList.remove('is-hidden');
                    if (tDual) tDual.classList.add('active');
                }
            }
        }


        // بيانات البطاقات الرقمية ورموز QR
        const qrRegistry = {
            salim: {
                name: 'م. محمد سليم عزيزة',
                role: 'المسؤول التقني وكبير مهندسي السحابة والذكاء الاصطناعي & CTO',
                qrImg: 'assets/qr-founder-salim.png',
                vcfFile: 'assets/salim-aziza.vcf',
                vcfDownload: 'Mohammad-Salim-Aziza-CoreSync.vcf',
                qrDownload: 'SR-CoreSync-QR-Salim-Aziza.png'
            },
            raed: {
                name: 'أ. محمد رائد كعكة',
                role: 'المستشار المالي ومطور نظم ERP & CFO',
                qrImg: 'assets/qr-founder-raed.png',
                vcfFile: 'assets/raed-kaaka.vcf',
                vcfDownload: 'Mohammad-Raed-Kaaka-CoreSync.vcf',
                qrDownload: 'SR-CoreSync-QR-Raed-Kaaka.png'
            },
            emblem: {
                name: 'S&R CoreSync',
                role: 'الشعار المؤسسي الرسمي • ',
                qrImg: 'assets/qr-company-emblem.png',
                vcfFile: 'assets/sr-coresync.vcf',
                vcfDownload: 'SR-CoreSync-Official.vcf',
                qrDownload: 'SR-CoreSync-Official-QR.png'
            }
        };

        let currentLightboxTarget = 'salim';

        function openQrModal(type) {
            const data = qrRegistry[type] || qrRegistry.salim;
            const modal = document.getElementById('qrModal');
            if (!modal) return;
            
            document.getElementById('qrFounderName').textContent = data.name;
            document.getElementById('qrFounderRole').textContent = data.role;
            document.getElementById('qrDisplayImg').src = data.qrImg;
            
            const vcfLink = document.getElementById('qrVcfLink');
            vcfLink.href = data.vcfFile;
            vcfLink.setAttribute('download', data.vcfDownload);
            
            const qrDl = document.getElementById('qrDownloadLink');
            qrDl.href = data.qrImg;
            qrDl.setAttribute('download', data.qrDownload);
            
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeQrModal() {
            const modal = document.getElementById('qrModal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        function openLightbox(src, alt, targetType) {
            currentLightboxTarget = targetType || (src.includes('raed') ? 'raed' : (src.includes('emblem') ? 'emblem' : 'salim'));
            const modal = document.getElementById('lightboxModal');
            const img = document.getElementById('lightboxImg');
            if (modal && img) {
                img.src = src;
                img.alt = alt;
                
                // Map 4K source
                const src4k = src.replace('.jpg', '-4k.jpg');
                const dl4k = document.getElementById('lightboxDownload4k');
                if (dl4k) {
                    dl4k.href = src4k;
                    dl4k.setAttribute('download', src4k.split('/').pop());
                }
                
                const dlHd = document.getElementById('lightboxDownloadHd');
                if (dlHd) {
                    dlHd.href = src;
                    dlHd.setAttribute('download', src.split('/').pop());
                }
                
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        }

        function openQrFromLightbox() {
            closeLightbox();
            openQrModal(currentLightboxTarget);
        }

        function closeLightbox() {
            const modal = document.getElementById('lightboxModal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') prevSlide();
            if (e.key === 'ArrowLeft') nextSlide();
        });

        window.addEventListener('DOMContentLoaded', () => {
            const p = new URLSearchParams(window.location.search);
            const v = p.get('view');
            const s = p.get('slide');
            if (v) {
                setShowcaseView(v);
            } else {
                setShowcaseView('slider');
            }
            if (s !== null) {
                goToSlide(parseInt(s, 10));
            }
            const m = p.get('modal');
            const f = p.get('founder');
            if (m === 'qr') {
                setTimeout(() => openQrModal(f || 'salim'), 150);
            } else if (m === 'lightbox') {
                setTimeout(() => openLightbox(f || 'assets/founder-banner-salim.jpg', 'م. محمد سليم عزيزة'), 150);
            }
        });
    