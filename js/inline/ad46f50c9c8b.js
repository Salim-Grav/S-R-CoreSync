
        document.addEventListener('DOMContentLoaded', () => {
            const canvas = document.getElementById('sr3DCanvas');
            const viewer = new SR3DMockupViewer(canvas, {
                model: 'sarlor',
                material: 'gold_foil',
                lighting: 'studio_gold',
                autoRotate: true
            });

            // Model Switchers
            document.querySelectorAll('.sr-model-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.sr-model-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const m = btn.getAttribute('data-model');
                    viewer.setModel(m);
                });
            });

            // Material Switchers
            document.querySelectorAll('[data-mat]').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('[data-mat]').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const mat = btn.getAttribute('data-mat');
                    viewer.setMaterial(mat);
                });
            });

            // Light Switchers
            document.querySelectorAll('[data-light]').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('[data-light]').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const light = btn.getAttribute('data-light');
                    viewer.setLighting(light);
                });
            });

            // Auto-Rotate Button
            const btnRotate = document.getElementById('btnToggleRotate');
            const rotateIcon = document.getElementById('rotateIcon');
            const rotateText = document.getElementById('rotateText');
            btnRotate.addEventListener('click', () => {
                const isRunning = viewer.toggleAutoRotate();
                rotateIcon.textContent = isRunning ? '⏸' : '▶';
                rotateText.textContent = isRunning ? 'إيقاف التدوير' : 'تشغيل التدوير';
            });

            // Reset View Button
            document.getElementById('btnResetView').addEventListener('click', () => {
                viewer.resetView();
            });

            // Snapshot Download
            document.getElementById('btnDownloadMockupSnap').addEventListener('click', () => {
                const dataUrl = viewer.captureSnapshot();
                const a = document.createElement('a');
                a.href = dataUrl;
                a.download = `coresync-3d-mockup-${viewer.options.model}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);

                const toast = document.getElementById('srToast');
                toast.classList.add('active');
                setTimeout(() => toast.classList.remove('active'), 2500);
            });
        });
    