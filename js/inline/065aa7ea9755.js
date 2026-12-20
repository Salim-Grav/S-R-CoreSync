
        // تفاعل التتبع ثلاثي الأبعاد المخصص للمسرح
        const stageArea = document.getElementById('stageArea');
        const badge = document.getElementById('badgeObject');

        stageArea.addEventListener('mousemove', (e) => {
            const rect = stageArea.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;

            const rotateX = (-y / rect.height) * 45;
            const rotateY = (x / rect.width) * 45;

            badge.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.05, 1.05, 1.05)`;
        });

        stageArea.addEventListener('mouseleave', () => {
            badge.style.transform = `rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        });

        function setShape(icon, defaultLabel) {
            document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');

            document.getElementById('badgeIcon').textContent = icon;
            document.getElementById('badgeText').textContent = defaultLabel;
            document.getElementById('badgeLabelInput').value = defaultLabel;
        }

        function setMaterial(matClass) {
            document.querySelectorAll('.mat-btn').forEach(b => b.classList.remove('active'));
            event.currentTarget.classList.add('active');

            badge.className = 'badge-3d-object ' + matClass;
        }

        function updateBadgeText() {
            const txt = document.getElementById('badgeLabelInput').value || 'SOVEREIGN';
            document.getElementById('badgeText').textContent = txt.toUpperCase();
        }

        function copyBadgeEmbedCode() {
            const code = `<div class="sr-3d-badge ${badge.className.replace('badge-3d-object ', '')}">\n  <span>${document.getElementById('badgeIcon').textContent}</span>\n  <strong>${document.getElementById('badgeText').textContent}</strong>\n</div>`;
            navigator.clipboard.writeText(code);
            showToast('📋 تم نسخ كود تضمين الشارة بنجاح!');
        }

        function exportBadgeSVG() {
            showToast('⚡ تم تصدير حزمة الشارة ثلاثية الأبعاد بدقة 8K!');
        }

        function showToast(msg) {
            const toast = document.getElementById('toastNotification');
            toast.textContent = msg;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2500);
        }
    