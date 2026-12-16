
        // 1. محرك النقط والخيوط الذهبية التفاعلية مع الماوس (Golden Constellation Network)
        (function() {
            const canvas = document.getElementById("heroMotionCanvas");
            if (!canvas) return;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            let width = 0, height = 0;
            let particles = [];
            let mouse = { x: null, y: null, radius: 150 };

            function resize() {
                width = canvas.width = window.innerWidth;
                height = canvas.height = window.innerHeight;
                initParticles();
            }

            function initParticles() {
                particles = [];
                const count = Math.min(85, Math.floor(width * height / 14000));
                for (let i = 0; i < count; i++) {
                    particles.push({
                        x: Math.random() * width,
                        y: Math.random() * height,
                        vx: 0.45 * (Math.random() - 0.5),
                        vy: 0.45 * (Math.random() - 0.5),
                        radius: 2.5 * Math.random() + 1.2,
                        color: Math.random() > 0.35 ? "rgba(212, 175, 55, " : "rgba(110, 231, 183, ",
                        alpha: 0.58 * Math.random() + 0.3,
                        pulse: Math.random() * Math.PI
                    });
                }
            }

            function draw() {
                ctx.clearRect(0, 0, width, height);

                // رسم الخيوط الذهبية الواصلة بين النقط القريبة
                for (let i = 0; i < particles.length; i++) {
                    for (let j = i + 1; j < particles.length; j++) {
                        const dx = particles[i].x - particles[j].x;
                        const dy = particles[i].y - particles[j].y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < 125) {
                            const opacity = 0.32 * (1 - dist / 125);
                            ctx.beginPath();
                            ctx.moveTo(particles[i].x, particles[i].y);
                            ctx.lineTo(particles[j].x, particles[j].y);
                            ctx.strokeStyle = `rgba(212, 175, 55, ${opacity})`;
                            ctx.lineWidth = 1.15;
                            ctx.stroke();
                        }
                    }
                }

                // رسم النقط وتفاعلها مع الماوس
                for (let i = 0; i < particles.length; i++) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;

                    if (p.x < 0) p.x = width;
                    if (p.x > width) p.x = 0;
                    if (p.y < 0) p.y = height;
                    if (p.y > height) p.y = 0;

                    // جذب النقط إلى حركة مؤشر الماوس
                    if (mouse.x !== null && mouse.y !== null) {
                        const dx = mouse.x - p.x;
                        const dy = mouse.y - p.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < mouse.radius) {
                            const force = 1.6 * (1 - dist / mouse.radius);
                            p.x -= (dx / dist) * force;
                            p.y -= (dy / dist) * force;
                        }
                    }

                    p.pulse += 0.03;
                    const dynamicAlpha = Math.max(0.1, p.alpha + 0.15 * Math.sin(p.pulse));

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fillStyle = p.color + dynamicAlpha + ")";
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = "rgba(212, 175, 55, 0.6)";
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }

                requestAnimationFrame(draw);
            }

            window.addEventListener("resize", resize);
            window.addEventListener("mousemove", (e) => {
                mouse.x = e.clientX;
                mouse.y = e.clientY;
            });
            window.addEventListener("mouseleave", () => {
                mouse.x = null;
                mouse.y = null;
            });

            resize();
            draw();
        })();

        // 2. التبديل الفوري بين خيارات الهيرو الثلاثة
        function switchConcept(index) {
            document.querySelectorAll('.preview-tab-btn').forEach((btn, idx) => {
                btn.classList.toggle('active', idx + 1 === index);
            });
            document.querySelectorAll('.concept-view').forEach((view, idx) => {
                view.classList.toggle('is-active', idx + 1 === index);
            });
        }

        function confirmSelection() {
            let activeIndex = 1;
            if (document.getElementById('concept-2').classList.contains('is-active')) activeIndex = 2;
            if (document.getElementById('concept-3').classList.contains('is-active')) activeIndex = 3;
            
            alert('تم اختيار الخيار رقم (' + activeIndex + '). أرسل الرقم في المحادثة وسنقوم فوراً بتطبيقه على الموقع الحي وكافة اللغات الـ 28.');
        }
    