
    (function() {
        try {
            if (/bot|crawl|spider|slurp|google|bing|yandex|lighthouse|headless/i.test(navigator.userAgent)) return;
            var urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('noredirect') === '1') return;
            var qLang = urlParams.get('lang');
            var supported = ["ar","en","nl","de","fr","tr","sv","no","es","it","ku","ckb","pl","pt","da","fi","cs","el","ro","hu","bg","sk","hr","lt","sl","lv","et","ga","mt"];
            
            var currentLang = (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().split('-')[0];
            var isDemo = window.location.pathname.indexOf('demo.html') !== -1;
            var targetFile = isDemo ? 'demo.html' : 'index.html';
            var isSubfolder = !!window.location.pathname.match(/\/[a-z]{2,3}\//);
            var prefix = isSubfolder ? '../' : './';
            
            // 1. Explicit query parameter ?lang=xx (immediate manual priority)
            if (qLang && supported.indexOf(qLang.toLowerCase()) !== -1) {
                var chosen = qLang.toLowerCase();
                try {
                    sessionStorage.setItem('sr_user_lang_locked', chosen);
                    localStorage.setItem('sr_lang_pref', chosen);
                } catch(e){}
                if (chosen !== currentLang) {
                    var targetPath = (chosen === 'ar') ? targetFile : (chosen + '/' + targetFile);
                    window.location.replace(prefix + targetPath + window.location.hash);
                }
                return;
            }

            // If user is already on a dedicated language subfolder (e.g. /de/, /nl/, /fr/),
            // NEVER auto-bounce them back to another language! Respect their direct visit!
            if (isSubfolder) {
                return;
            }

            // 2. Active Session Manual Lock: User explicitly switched language during this visit
            var sessionLock = null;
            try { sessionLock = sessionStorage.getItem('sr_user_lang_locked'); } catch(e){}
            if (sessionLock && supported.indexOf(sessionLock) !== -1) {
                if (sessionLock !== currentLang) {
                    var targetPath = (sessionLock === 'ar') ? targetFile : (sessionLock + '/' + targetFile);
                    window.location.replace(prefix + targetPath + window.location.hash);
                }
                return;
            }

            // 3. Persistent user preference
            var prefLang = null;
            try { prefLang = localStorage.getItem('sr_lang_pref'); } catch(e){}
            if (prefLang && supported.indexOf(prefLang) !== -1) {
                if (prefLang !== currentLang) {
                    var targetPath = (prefLang === 'ar') ? targetFile : (prefLang + '/' + targetFile);
                    window.location.replace(prefix + targetPath + window.location.hash);
                }
                return;
            }

            // 4. Automatic Device, Mobile & Browser Language Detection
            // Polite mode: No forced redirect on navigator.languages! Respect user's explicit visit.
        } catch(e) {
            // Fail-safe
        }
    })();
    