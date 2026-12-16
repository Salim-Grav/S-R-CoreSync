
        /* Nav More Dropdown toggle — قائمة المزيد */
        function toggleNavMore(e) {
            if (e) e.stopPropagation();
            var btn = document.getElementById('navMoreBtn');
            var menu = document.getElementById('navMoreSubmenu');
            if (!btn || !menu) return;
            var isOpen = menu.classList.contains('open');
            menu.classList.toggle('open', !isOpen);
            btn.setAttribute('aria-expanded', String(!isOpen));
        }

        /* AI Idea Analyzer Royal Modal Controls */
        function openIdeaModal() {
            var modal = document.getElementById('srIdeaPromptModal');
            if (!modal) return;
            modal.classList.add('is-active');
            document.body.style.overflow = 'hidden';
            setTimeout(function () {
                var input = document.getElementById('userIdeaInput');
                if (input) input.focus();
            }, 150);
        }

        function closeIdeaModal() {
            var modal = document.getElementById('srIdeaPromptModal');
            if (!modal) return;
            modal.classList.remove('is-active');
            document.body.style.overflow = '';
        }

        function submitIdeaAnalysis() {
            var input = document.getElementById('userIdeaInput');
            var val = input ? input.value : '';
            if (val && val.trim()) {
                closeIdeaModal();
                if (typeof analyzeIdea === 'function') {
                    analyzeIdea();
                } else if (typeof openAiEstimatorModal === 'function') {
                    openAiEstimatorModal(val);
                }
            } else {
                if (input) {
                    input.focus();
                    input.style.borderColor = '#ef4444';
                    setTimeout(function () { input.style.borderColor = ''; }, 1500);
                }
            }
        }

        function setAndSubmitPrompt(text) {
            var input = document.getElementById('userIdeaInput');
            if (input) input.value = text;
            submitIdeaAnalysis();
        }

        /* مستمعات النقر الخارجي ومفتاح Escape */
        document.addEventListener('click', function (e) {
            var wrap = document.getElementById('navMoreDropdown');
            if (wrap && !wrap.contains(e.target)) {
                var menu = document.getElementById('navMoreSubmenu');
                var btn = document.getElementById('navMoreBtn');
                if (menu) menu.classList.remove('open');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                var menu = document.getElementById('navMoreSubmenu');
                var btn = document.getElementById('navMoreBtn');
                if (menu) menu.classList.remove('open');
                if (btn) btn.setAttribute('aria-expanded', 'false');
                closeIdeaModal();
            }
        });

        /* التوافق مع أي رابط خارجي قد يحمل الوسم #hero-idea-banner أو #demo-estimate */
        if (window.location.hash === '#hero-idea-banner') {
            setTimeout(openIdeaModal, 500);
        } else if (window.location.hash === '#demo-estimate') {
            setTimeout(function () {
                if (typeof openAiEstimatorModal === 'function') {
                    openAiEstimatorModal('أريد بناء متجر إلكتروني ذكي فاخر ومنظومة سحابية');
                }
            }, 500);
        }
    