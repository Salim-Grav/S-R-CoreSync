
    function toggleNavMore(e) {
        if (e) e.stopPropagation();
        var btn = document.getElementById('navMoreBtn');
        var menu = document.getElementById('navMoreSubmenu');
        if (!btn || !menu) return;
        var isOpen = menu.classList.contains('open');
        menu.classList.toggle('open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
    }

    function openIdeaModal() {
        var modal = document.getElementById('srIdeaPromptModal');
        if (!modal) return;
        modal.classList.add('is-active');
        document.body.style.overflow = 'hidden';
        setTimeout(function() {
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
                setTimeout(function() { input.style.borderColor = ''; }, 1500);
            }
        }
    }

    function setAndSubmitPrompt(promptText) {
        var input = document.getElementById('userIdeaInput');
        if (input) input.value = promptText;
        submitIdeaAnalysis();
    }

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeIdeaModal();
            var menu = document.getElementById('navMoreSubmenu');
            if (menu && menu.classList.contains('open')) {
                menu.classList.remove('open');
                var btn = document.getElementById('navMoreBtn');
                if (btn) btn.setAttribute('aria-expanded', 'false');
            }
        }
    });

    document.addEventListener('click', function(e) {
        var menu = document.getElementById('navMoreSubmenu');
        var btn = document.getElementById('navMoreBtn');
        if (menu && menu.classList.contains('open')) {
            if (!menu.contains(e.target) && !btn.contains(e.target)) {
                menu.classList.remove('open');
                btn.setAttribute('aria-expanded', 'false');
            }
        }
    });
    