
/* nav "more" toggle - the button existed, the function did not */
function toggleNavMore(e) {
        if (e) e.stopPropagation();
        var btn = document.getElementById('navMoreBtn');
        var menu = document.getElementById('navMoreSubmenu');
        if (!btn || !menu) return;
        var isOpen = menu.classList.contains('open');
        menu.classList.toggle('open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
    }
