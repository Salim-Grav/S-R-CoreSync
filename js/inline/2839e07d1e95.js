
        (function() {
            let currentSlideIndex = 0;
            const totalSlides = 3;
            let progressInterval = null;
            const slideDuration = 6000;
            let progressPercent = 0;
            let isPlaying = true;

            window.updateSlideUI = function() {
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
                window.resetProgressBar && window.resetProgressBar();
            };

            window.nextSlide = function() {
                currentSlideIndex = (currentSlideIndex + 1) % totalSlides;
                window.updateSlideUI();
            };

            window.prevSlide = function() {
                currentSlideIndex = (currentSlideIndex - 1 + totalSlides) % totalSlides;
                window.updateSlideUI();
            };

            window.goToSlide = function(index) {
                currentSlideIndex = index;
                window.updateSlideUI();
            };

            window.resetProgressBar = function() {
                progressPercent = 0;
                const bar = document.getElementById('sliderProgressBar');
                if (bar) bar.style.width = '0%';
            };

            window.startAutoPlay = function() {
                window.stopAutoPlay();
                progressPercent = 0;
                const stepMs = 200;
                const stepIncrement = (stepMs / slideDuration) * 100;

                progressInterval = setInterval(() => {
                    if (!isPlaying) return;
                    progressPercent += stepIncrement;
                    const bar = document.getElementById('sliderProgressBar');
                    if (bar) bar.style.width = `${Math.min(progressPercent, 100)}%`;

                    if (progressPercent >= 100) {
                        window.nextSlide();
                    }
                }, stepMs);
            };

            window.stopAutoPlay = function() {
                if (progressInterval) clearInterval(progressInterval);
            };

            window.pauseSliderAutoPlay = function() {
                isPlaying = false;
                window.updatePlaybackBtnState && window.updatePlaybackBtnState();
            };

            window.resumeSliderAutoPlay = function() {
                const viewSlider = document.getElementById('viewSlider');
                if (viewSlider && !viewSlider.classList.contains('showcase-is-hidden')) {
                    isPlaying = true;
                    window.updatePlaybackBtnState && window.updatePlaybackBtnState();
                }
            };

            window.togglePlayback = function() {
                isPlaying = !isPlaying;
                window.updatePlaybackBtnState && window.updatePlaybackBtnState();
            };

            window.updatePlaybackBtnState = function() {
                const icon = document.getElementById('playbackIcon');
                const text = document.getElementById('playbackText');
                if (icon && text) {
                    if (isPlaying) {
                        icon.textContent = '⏸';
                        text.textContent = 'Pause';
                    } else {
                        icon.textContent = '▶';
                        text.textContent = 'Auto Play';
                    }
                }
            };

            // Touch Swipe Support
            let touchStartX = 0;
            let touchEndX = 0;
            const viewport = document.getElementById('sliderViewport');
            if (viewport) {
                viewport.addEventListener('touchstart', (e) => {
                    touchStartX = e.changedTouches[0].screenX;
                }, { passive: true });

                viewport.addEventListener('touchend', (e) => {
                    touchEndX = e.changedTouches[0].screenX;
                    const swipeDistance = touchEndX - touchStartX;
                    if (Math.abs(swipeDistance) > 40) {
                        if (swipeDistance > 0) {
                            window.prevSlide();
                        } else {
                            window.nextSlide();
                        }
                    }
                }, { passive: true });
            }

            // View Switcher
            window.setShowcaseView = function(mode) {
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
                [vSlider, vEmblem, vSalim, vRaed, vDual].forEach(v => { if (v) v.classList.add('showcase-is-hidden'); });

                if (mode === 'slider') {
                    if (vSlider) vSlider.classList.remove('showcase-is-hidden');
                    if (tSlider) tSlider.classList.add('active');
                    isPlaying = true;
                    window.startAutoPlay();
                } else {
                    window.stopAutoPlay();
                    if (mode === 'emblem') {
                        if (vEmblem) vEmblem.classList.remove('showcase-is-hidden');
                        if (tEmblem) tEmblem.classList.add('active');
                    } else if (mode === 'salim') {
                        if (vSalim) vSalim.classList.remove('showcase-is-hidden');
                        if (tSalim) tSalim.classList.add('active');
                    } else if (mode === 'raed') {
                        if (vRaed) vRaed.classList.remove('showcase-is-hidden');
                        if (tRaed) tRaed.classList.add('active');
                    } else if (mode === 'dual') {
                        if (vDual) vDual.classList.remove('showcase-is-hidden');
                        if (tDual) tDual.classList.add('active');
                    }
                }
            };

            // Lightbox Modal
            window.openFoundersLightbox = function(src, alt) {
                const modal = document.getElementById('foundersLightboxModal');
                const img = document.getElementById('foundersLightboxImg');
                if (modal && img) {
                    img.src = src;
                    img.alt = alt;
                    modal.classList.add('active');
                    document.body.style.overflow = 'hidden';
                }
            };

            window.closeFoundersLightbox = function() {
                const modal = document.getElementById('foundersLightboxModal');
                if (modal) {
                    modal.classList.remove('active');
                    document.body.style.overflow = '';
                }
            };

            

            const foundersQrRegistry = {
                salim: {
                    name: "Eng. Mohammad Salim Aziza",
                    role: "Chief Technology Officer & Principal Cloud & AI Architect & CTO",
                    qrImg: "../assets/qr-founder-salim.png",
                    vcfFile: "../assets/salim-aziza.vcf",
                    vcfDownload: "Mohammad-Salim-Aziza-CoreSync.vcf",
                    qrDownload: "SR-CoreSync-QR-Salim-Aziza.png"
                },
                raed: {
                    name: "Mr. Mohammad Raed Kaaka",
                    role: "Chief Financial Officer & Financial ERP Systems Architect & CFO",
                    qrImg: "../assets/qr-founder-raed.png",
                    vcfFile: "../assets/raed-kaaka.vcf",
                    vcfDownload: "Mohammad-Raed-Kaaka-CoreSync.vcf",
                    qrDownload: "SR-CoreSync-QR-Raed-Kaaka.png"
                },
                emblem: {
                    name: "S&R CoreSync",
                    role: " | Cloud Architecture, AI & Enterprise ERP Systems",
                    qrImg: "../assets/qr-company-emblem.png",
                    vcfFile: "../assets/sr-coresync.vcf",
                    vcfDownload: "SR-CoreSync-Official.vcf",
                    qrDownload: "SR-CoreSync-Official-QR.png"
                },
            };

let currentFoundersTarget = 'salim';

            window.openFoundersQrModal = function(type) {
                const data = foundersQrRegistry[type] || foundersQrRegistry.salim;
                const modal = document.getElementById('foundersQrModal');
                if (!modal) return;
                
                document.getElementById('foundersQrName').textContent = data.name;
                document.getElementById('foundersQrRole').textContent = data.role;
                document.getElementById('foundersQrImg').src = data.qrImg;
                
                const vcfLink = document.getElementById('foundersQrVcf');
                vcfLink.href = data.vcfFile;
                vcfLink.setAttribute('download', data.vcfDownload);
                
                const qrDl = document.getElementById('foundersQrDl');
                qrDl.href = data.qrImg;
                qrDl.setAttribute('download', data.qrDownload);
                
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
            };

            window.closeFoundersQrModal = function() {
                const modal = document.getElementById('foundersQrModal');
                if (modal) {
                    modal.classList.remove('active');
                    document.body.style.overflow = '';
                }
            };

            window.openFoundersLightbox = function(src, alt, targetType) {
                currentFoundersTarget = targetType || (src.includes('raed') ? 'raed' : (src.includes('emblem') ? 'emblem' : 'salim'));
                const modal = document.getElementById('foundersLightboxModal');
                const img = document.getElementById('foundersLightboxImg');
                if (modal && img) {
                    img.src = src;
                    img.alt = alt;
                    
                    const src4k = src.replace('.jpg', '-4k.jpg');
                    const dl4k = document.getElementById('foundersLb4k');
                    if (dl4k) {
                        dl4k.href = src4k;
                        dl4k.setAttribute('download', src4k.split('/').pop());
                    }
                    const dlHd = document.getElementById('foundersLbHd');
                    if (dlHd) {
                        dlHd.href = src;
                        dlHd.setAttribute('download', src.split('/').pop());
                    }
                    
                    modal.classList.add('active');
                    document.body.style.overflow = 'hidden';
                }
            };

            window.openQrFromFoundersLightbox = function() {
                window.closeFoundersLightbox();
                window.openFoundersQrModal(currentFoundersTarget);
            };


            window.closeFoundersLightbox = function() {
                const modal = document.getElementById('foundersLightboxModal');
                if (modal) {
                    modal.classList.remove('active');
                    document.body.style.overflow = '';
                }
            };

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') window.closeFoundersLightbox();
            });

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => { window.setShowcaseView('slider'); });
            } else {
                window.setShowcaseView('slider');
            }

            // -----------------------------------------------------===========
            // 3D Hero Luxury Emblem Mouse & Touch Parallax Controller
            // -----------------------------------------------------===========
            (function initHeroEmblem3D() {
                const card = document.getElementById('heroEmblemCard');
                const stage = document.getElementById('heroEmblemStage');
                if (!card || !stage) return;

                let rafId = null;
                let targetX = 0, targetY = 0;
                let currentX = 0, currentY = 0;
                const maxTilt = 18;

                function updateCard() {
                    currentX += (targetX - currentX) * 0.12;
                    currentY += (targetY - currentY) * 0.12;

                    card.style.setProperty('--tilt-x', `${currentX.toFixed(2)}deg`);
                    card.style.setProperty('--tilt-y', `${currentY.toFixed(2)}deg`);

                    if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
                        rafId = requestAnimationFrame(updateCard);
                    } else {
                        rafId = null;
                    }
                }

                function onPointerMove(e) {
                    const rect = stage.getBoundingClientRect();
                    const centerX = rect.left + rect.width / 2;
                    const centerY = rect.top + rect.height / 2;

                    const normX = Math.max(-1, Math.min(1, (e.clientX - centerX) / (rect.width / 2)));
                    const normY = Math.max(-1, Math.min(1, (e.clientY - centerY) / (rect.height / 2)));

                    targetX = -normY * maxTilt;
                    targetY = normX * maxTilt;

                    const glareX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                    const glareY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                    card.style.setProperty('--mouse-x', `${glareX.toFixed(1)}%`);
                    card.style.setProperty('--mouse-y', `${glareY.toFixed(1)}%`);

                    if (!rafId) rafId = requestAnimationFrame(updateCard);
                }

                function onPointerLeave() {
                    targetX = 0;
                    targetY = 0;
                    card.style.setProperty('--mouse-x', '50%');
                    card.style.setProperty('--mouse-y', '50%');
                    if (!rafId) rafId = requestAnimationFrame(updateCard);
                }

                stage.addEventListener('mousemove', onPointerMove, { passive: true });
                stage.addEventListener('mouseleave', onPointerLeave, { passive: true });

                stage.addEventListener('touchmove', (e) => {
                    if (e.touches.length > 0) {
                        onPointerMove(e.touches[0]);
                    }
                }, { passive: true });
                stage.addEventListener('touchend', onPointerLeave, { passive: true });
            })();

            // -----------------------------------------------------===========
            // Interactive Hero Motion Canvas
            // -----------------------------------------------------===========
            (function initHeroMotionCanvas() {
                const canvas = document.getElementById('heroMotionCanvas');
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                let width = 0, height = 0;
                let particles = [];
                let animId = null;
                let mouse = { x: null, y: null, radius: 140 };

                function resize() {
                    const parent = canvas.parentElement;
                    if (!parent) return;
                    width = canvas.width = parent.clientWidth;
                    height = canvas.height = parent.clientHeight;
                    createParticles();
                }

                function createParticles() {
                    particles = [];
                    const count = Math.min(55, Math.floor((width * height) / 22000));
                    for (let i = 0; i < count; i++) {
                        particles.push({
                            x: Math.random() * width,
                            y: Math.random() * height,
                            vx: (Math.random() - 0.5) * 0.45,
                            vy: (Math.random() - 0.5) * 0.45,
                            radius: Math.random() * 2.2 + 1,
                            color: Math.random() > 0.4 ? 'rgba(var(--sr-gold-rgb, 212, 175, 55), ' : 'rgba(110, 231, 183, ',
                            alpha: Math.random() * 0.5 + 0.25,
                            pulse: Math.random() * Math.PI
                        });
                    }
                }

                function draw() {
                    ctx.clearRect(0, 0, width, height);

                    for (let i = 0; i < particles.length; i++) {
                        for (let j = i + 1; j < particles.length; j++) {
                            const dx = particles[i].x - particles[j].x;
                            const dy = particles[i].y - particles[j].y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist < 115) {
                                const lineAlpha = (1 - dist / 115) * 0.22;
                                ctx.beginPath();
                                ctx.moveTo(particles[i].x, particles[i].y);
                                ctx.lineTo(particles[j].x, particles[j].y);
                                ctx.strokeStyle = `rgba(var(--sr-gold-rgb, 212, 175, 55), ${lineAlpha})`;
                                ctx.lineWidth = 0.85;
                                ctx.stroke();
                            }
                        }
                    }

                    for (let i = 0; i < particles.length; i++) {
                        const p = particles[i];
                        p.x += p.vx;
                        p.y += p.vy;

                        if (p.x < 0) p.x = width;
                        if (p.x > width) p.x = 0;
                        if (p.y < 0) p.y = height;
                        if (p.y > height) p.y = 0;

                        if (mouse.x !== null && mouse.y !== null) {
                            const mdx = mouse.x - p.x;
                            const mdy = mouse.y - p.y;
                            const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
                            if (mdist < mouse.radius) {
                                const force = (1 - mdist / mouse.radius) * 1.5;
                                p.x -= (mdx / mdist) * force;
                                p.y -= (mdy / mdist) * force;
                            }
                        }

                        p.pulse += 0.03;
                        const currentAlpha = p.alpha + Math.sin(p.pulse) * 0.15;

                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                        ctx.fillStyle = p.color + Math.max(0.1, currentAlpha) + ')';
                        ctx.shadowBlur = 10;
                        ctx.shadowColor = 'rgba(var(--sr-gold-rgb, 212, 175, 55), 0.4)';
                        ctx.fill();
                        ctx.shadowBlur = 0;
                    }

                    animId = requestAnimationFrame(draw);
                }

                window.addEventListener('resize', resize, { passive: true });
                window.addEventListener('mousemove', (e) => {
                    const rect = canvas.getBoundingClientRect();
                    if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
                        mouse.x = e.clientX - rect.left;
                        mouse.y = e.clientY - rect.top;
                    } else {
                        mouse.x = null;
                        mouse.y = null;
                    }
                }, { passive: true });

                document.addEventListener('visibilitychange', () => {
                    if (document.hidden) {
                        if (animId) cancelAnimationFrame(animId);
                    } else {
                        animId = requestAnimationFrame(draw);
                    }
                });

                resize();
                animId = requestAnimationFrame(draw);
            })();

            // -----------------------------------------------------===========
            // Ambient Audio Engine & Micro-Tones
            // -----------------------------------------------------===========
            (function initHeroAmbientSound() {
                let audioCtx = null;
                let masterGain = null;
                let isPlaying = false;
                let nodes = [];
                let filterNode = null;
                let lfoNode = null;

                function setupAudio() {
                    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                    if (!AudioContextClass) return null;
                    if (!audioCtx) {
                        audioCtx = new AudioContextClass();
                    }
                    if (audioCtx.state === 'suspended') {
                        audioCtx.resume();
                    }
                    return audioCtx;
                }

                function startAmbient() {
                    const ctx = setupAudio();
                    if (!ctx) return;

                    masterGain = ctx.createGain();
                    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
                    masterGain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 2.5);

                    filterNode = ctx.createBiquadFilter();
                    filterNode.type = 'lowpass';
                    filterNode.frequency.setValueAtTime(420, ctx.currentTime);
                    filterNode.Q.setValueAtTime(2, ctx.currentTime);

                    lfoNode = ctx.createOscillator();
                    lfoNode.frequency.setValueAtTime(0.12, ctx.currentTime);
                    const lfoGain = ctx.createGain();
                    lfoGain.gain.setValueAtTime(160, ctx.currentTime);
                    lfoNode.connect(lfoGain);
                    lfoGain.connect(filterNode.frequency);
                    lfoNode.start();

                    const freqs = [110.00, 164.81, 220.00, 277.18, 415.30];
                    nodes = [];

                    freqs.forEach((freq, idx) => {
                        const osc = ctx.createOscillator();
                        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                        osc.frequency.setValueAtTime(freq, ctx.currentTime);

                        const detuneOsc = ctx.createOscillator();
                        detuneOsc.frequency.setValueAtTime(0.2 + idx * 0.05, ctx.currentTime);
                        const detuneGain = ctx.createGain();
                        detuneGain.gain.setValueAtTime(1.8, ctx.currentTime);
                        detuneOsc.connect(detuneGain);
                        detuneGain.connect(osc.frequency);
                        detuneOsc.start();

                        const voiceGain = ctx.createGain();
                        voiceGain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.16, ctx.currentTime);

                        osc.connect(voiceGain);
                        voiceGain.connect(filterNode);
                        osc.start();

                        nodes.push(osc, detuneOsc);
                    });

                    filterNode.connect(masterGain);
                    masterGain.connect(ctx.destination);
                    isPlaying = true;
                    updateUI(true);
                }

                function stopAmbient() {
                    if (!audioCtx || !masterGain || !isPlaying) return;
                    const ctx = audioCtx;
                    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
                    masterGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

                    setTimeout(() => {
                        nodes.forEach(n => {
                            try { n.stop(); n.disconnect(); } catch (e) {}
                        });
                        nodes = [];
                        if (lfoNode) {
                            try { lfoNode.stop(); lfoNode.disconnect(); } catch (e) {}
                        }
                        isPlaying = false;
                        updateUI(false);
                    }, 1250);
                }

                function updateUI(active) {
                    const btn = document.getElementById('heroSoundToggle');
                    const label = document.getElementById('heroSoundLabel');
                    const icon = document.getElementById('heroSoundIcon');
                    if (!btn || !label || !icon) return;

                    const lang = document.documentElement.getAttribute('data-page-language') || 'en';

                    if (active) {
                        btn.classList.add('is-active');
                        icon.textContent = '🔊';
                        if (lang === 'en') label.textContent = 'Ambient Audio: Active';
                        else if (lang === 'nl') label.textContent = 'Ambient Geluid: Actief';
                        else label.textContent = 'Ambient Audio: Active';
                    } else {
                        btn.classList.remove('is-active');
                        icon.textContent = '🔈';
                        if (lang === 'en') label.textContent = 'Ambient Audio Experience (Click to Play)';
                        else if (lang === 'nl') label.textContent = 'Ambient Geluidservaring (Klik om te starten)';
                        else label.textContent = 'Ambient Audio Experience (Click to Play)';
                    }
                }

                window.toggleHeroAmbientSound = function() {
                    if (isPlaying) {
                        stopAmbient();
                    } else {
                        startAmbient();
                    }
                };

                window.playHeroMicroTone = function(freq = 660, type = 'sine', duration = 0.25) {
                    if (!isPlaying) return;
                    const ctx = setupAudio();
                    if (!ctx) return;
                    try {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = type;
                        osc.frequency.setValueAtTime(freq, ctx.currentTime);
                        gain.gain.setValueAtTime(0.04, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start();
                        osc.stop(ctx.currentTime + duration);
                    } catch (e) {}
                };

                const emblemCard = document.getElementById('heroEmblemCard');
                if (emblemCard) {
                    emblemCard.addEventListener('mouseenter', () => {
                        window.playHeroMicroTone(880, 'sine', 0.35);
                    });
                }
            })();
        })();
    