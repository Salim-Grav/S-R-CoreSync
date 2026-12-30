/* S&R CoreSync — Locale-Aware Number, Currency, Date Formatting & Dynamic RTL/LTR Direction
   - Arabic ('ar'): Western numerals (0-9) via Intl.NumberFormat('ar-EG-u-nu-latn') + dir="rtl"
   - European ('en', 'nl', etc.): Western numerals (0-9) via Intl.NumberFormat('<loc>-u-nu-latn') + dir="ltr" */
(function (global) {
    'use strict';

    var RTL_LANGS = { ar: true, ckb: true, fa: true, ur: true, he: true };
    var ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

    function getLocale() {
        var raw = (document.documentElement.getAttribute('lang') || 'ar').trim().toLowerCase();
        return raw.split(/[-_]/)[0] || 'ar';
    }

    function isArabicLocale(lang) {
        return (lang || getLocale()) === 'ar';
    }

    function resolveIntlTag(lang) {
        var code = (lang || getLocale()).toLowerCase();
        if (code === 'ar') return 'ar-EG-u-nu-latn';
        if (code === 'nl') return 'nl-NL-u-nu-latn';
        if (code === 'en') return 'en-US-u-nu-latn';
        return code + '-u-nu-latn';
    }

    function applyDirection(lang) {
        var code = (lang || getLocale()).toLowerCase().split(/[-_]/)[0];
        var dir = RTL_LANGS[code] ? 'rtl' : 'ltr';
        document.documentElement.setAttribute('lang', code);
        document.documentElement.setAttribute('dir', dir);
        if (document.body) {
            document.body.classList.toggle('sr-rtl', dir === 'rtl');
            document.body.classList.toggle('sr-ltr', dir === 'ltr');
        }
        try {
            document.dispatchEvent(new CustomEvent('sr:localechange', { detail: { lang: code, dir: dir } }));
        } catch (e) { /* IE/old fallback ignored */ }
        return dir;
    }

    function formatNumber(value, options, lang) {
        var num = Number(value);
        if (!isFinite(num)) return String(value);
        var tag = resolveIntlTag(lang);
        try {
            return new Intl.NumberFormat(tag, options || {}).format(num);
        } catch (e) {
            return String(num);
        }
    }

    function formatCurrency(value, currency, options, lang) {
        var num = Number(value);
        var cur = currency || 'EUR';
        if (!isFinite(num)) return String(value);
        var opts = Object.assign({ style: 'currency', currency: cur, maximumFractionDigits: 2 }, options || {});
        var tag = resolveIntlTag(lang);
        try {
            return new Intl.NumberFormat(tag, opts).format(num);
        } catch (e) {
            return cur + ' ' + formatNumber(num, { maximumFractionDigits: 2 }, lang);
        }
    }

    function formatDate(dateInput, options, lang) {
        var d = dateInput instanceof Date ? dateInput : new Date(dateInput);
        if (isNaN(d.getTime())) return String(dateInput || '');
        var tag = resolveIntlTag(lang);
        try {
            return new Intl.DateTimeFormat(tag, options || { dateStyle: 'medium' }).format(d);
        } catch (e) {
            return d.toISOString().slice(0, 10);
        }
    }

    function formatDigits(input, lang) {
        var str = String(input == null ? '' : input);
        // v39: always return Western digits (0-9) for all locales, including Arabic.
        if (isArabicLocale(lang)) {
            return str; // no Arabic-Indic conversion
        }
        return str.replace(/[٠-٩]/g, function (d) { return String(ARABIC_DIGITS.indexOf(d)); });
    }

    function refreshDOM(root) {
        var scope = root || document;
        var nums = scope.querySelectorAll('[data-sr-num]');
        for (var i = 0; i < nums.length; i++) {
            var el = nums[i];
            el.textContent = formatNumber(el.getAttribute('data-sr-num'));
        }
        var curs = scope.querySelectorAll('[data-sr-currency]');
        for (var j = 0; j < curs.length; j++) {
            var cel = curs[j];
            cel.textContent = formatCurrency(cel.getAttribute('data-sr-currency'), cel.getAttribute('data-sr-ccy') || 'EUR');
        }
        var dates = scope.querySelectorAll('[data-sr-date]');
        for (var k = 0; k < dates.length; k++) {
            var del = dates[k];
            del.textContent = formatDate(del.getAttribute('data-sr-date'));
        }
    }

    var api = {
        getLocale: getLocale,
        isArabicLocale: isArabicLocale,
        resolveIntlTag: resolveIntlTag,
        applyDirection: applyDirection,
        formatNumber: formatNumber,
        formatCurrency: formatCurrency,
        formatDate: formatDate,
        formatDigits: formatDigits,
        refreshDOM: refreshDOM
    };

    global.SRFormat = api;

    if (typeof document !== 'undefined') {
        var boot = function () {
            applyDirection(getLocale());
            refreshDOM(document);
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', boot);
        } else {
            boot();
        }
        if (typeof MutationObserver === 'function') {
            new MutationObserver(function (muts) {
                for (var i = 0; i < muts.length; i++) {
                    if (muts[i].attributeName === 'lang') {
                        applyDirection(getLocale());
                        refreshDOM(document);
                        break;
                    }
                }
            }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
        }
    }
})(typeof window !== 'undefined' ? window : this);
