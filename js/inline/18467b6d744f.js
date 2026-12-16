
        function loadURL() {
            const url = document.getElementById('urlInput').value.trim();
            if (!url) return;
            ['phoneFrame', 'tabletFrame', 'desktopFrame'].forEach(id => {
                document.getElementById(id).src = url;
            });
        }

        function quickLoad(url) {
            document.getElementById('urlInput').value = url;
            loadURL();
        }

        function setDeviceView(mode) {
            document.querySelectorAll('.device-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('btn-' + mode).classList.add('active');

            const phone   = document.getElementById('phoneWrap');
            const tablet  = document.getElementById('tabletWrap');
            const desktop = document.getElementById('desktopWrap');

            const show = (el, v) => el.style.display = v ? '' : 'none';

            show(phone,   mode === 'all' || mode === 'phone');
            show(tablet,  mode === 'all' || mode === 'tablet');
            show(desktop, mode === 'all' || mode === 'desktop');
        }
    