/*! S&R CoreSync — sr-ui-i18n.js
 * Translates Arabic literals cloned from index.html (AR master) into the
 * current page language (en / nl) after sr-exec-modals.js injects them.
 * Locked v37 files are NOT touched. */
(function () {
  'use strict';

  var TR = {
    ar: {
      'السجل التجاري الهولندي (KVK):': { en: 'Dutch Chamber of Commerce (KVK):', nl: 'KvK-nummer:' },
      'الرقم الضريبي الأوروبي (BTW):': { en: 'EU VAT Number (BTW):', nl: 'BTW-nummer:' },
      'المقر الرئيسي للشركة:': { en: 'Headquarters:', nl: 'Hoofdkantoor:' },
      'معايير الأمان والامتثال:': { en: 'Security & Compliance Standards:', nl: 'Compliance-standaarden:' },
      'اتفاقية مستوى الخدمة:': { en: 'Service Level Agreement:', nl: 'Service Level Agreement:' },
      'تمت مزامنة بياناتك من المنصة السحابية التجريبية بنجاح!': { en: 'Your data has been synced from the trial cloud platform!', nl: 'Uw gegevens zijn gesynchroniseerd vanaf het proefcloudplatform!' },
      'تم ملء نوع الخدمة والميزانية ونبذة المشروع تلقائياً بناءً على ما اخترته في الجلسة التجريبية.': { en: 'Service type, budget, and project summary were auto-filled based on your trial session selections.', nl: 'Servicetype, budget en projectomschrijving zijn automatisch ingevuld op basis van uw keuzes in de proefsessie.' },
      'إرســـال الطلـــب الآن': { en: 'Place Order Now', nl: 'Bestelling nu plaatsen' },
      'معدل التحويل ونمو الزوار': { en: 'Conversion Rate & Visitor Growth', nl: 'Conversiepercentage & Bezoekersgroei' },
      'سرعة الاستجابة ومؤشرات الأداء الأساسية': { en: 'Response Speed & Core Performance Indicators', nl: 'Responsiviteitssnelheid & Kernprestatie-indicatoren' },
      'معدل نمو المبيعات والإيرادات': { en: 'Sales & Revenue Growth Rate', nl: 'Verkoop- en Omzetgroei' },
      'إغلاق': { en: 'Close', nl: 'Sluiten' },
      'تثبيت التطبيق': { en: 'Install App', nl: 'App installeren' },
      'عرض دراسة الحالة وعائد الاستثمار (ROI)': { en: 'Case Study & ROI Overview', nl: 'Case Study & ROI Overzicht' }
    }
  };

  function getLang() {
    return (document.documentElement.getAttribute('lang') || 'ar').toLowerCase().split('-')[0];
  }

  function translateText(el, lang) {
    if (!el || lang === 'ar') return;
    var text = el.textContent ? el.textContent.trim() : '';
    if (!text) return;
    var tr = TR.ar[text];
    if (tr && tr[lang]) {
      el.textContent = tr[lang];
    }
  }

  function translateAttr(el, attr, lang) {
    if (!el || lang === 'ar') return;
    var val = el.getAttribute(attr);
    if (!val) return;
    var tr = TR.ar[val.trim()];
    if (tr && tr[lang]) {
      el.setAttribute(attr, tr[lang]);
    }
  }

  function runI18n() {
    var lang = getLang();
    if (lang === 'ar') return;

    // Translate cloned .sr-comp-lbl labels (company metadata block)
    document.querySelectorAll('.sr-comp-lbl').forEach(function (el) { translateText(el, lang); });

    // Translate demo-sync banner title / description
    translateText(document.getElementById('demo-sync-title'), lang);
    translateText(document.getElementById('demo-sync-desc'), lang);

    // Translate demo-sync close button
    var closeBtn = document.querySelector('.demo-sync-close');
    if (closeBtn) { translateText(closeBtn, lang); translateAttr(closeBtn, 'aria-label', lang); }

    // Translate .kpi-title elements
    document.querySelectorAll('.kpi-title').forEach(function (el) { translateText(el, lang); });

    // Translate .text-caption elements
    document.querySelectorAll('.text-caption').forEach(function (el) { translateText(el, lang); });

    // Full-page safety net: translate any remaining Arabic text node (late-injected content)
    (function walk(el) {
      if (el.nodeType === 3) {
        var t = el.nodeValue;
        if (t) {
          var trimmed = t.replace(/\s+/g, ' ').trim();
          if (trimmed && TR.ar[trimmed] && TR.ar[trimmed][lang]) {
            el.nodeValue = TR.ar[trimmed][lang];
          }
        }
      } else if (el.nodeType === 1) {
        var c = el.firstChild;
        while (c) { walk(c); c = c.nextSibling; }
      }
    })(document.body);
  }

  // Wait for sr-exec-modals.js to finish cloning content from index.html
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      document.addEventListener('sr-exec-modals-ready', function () {
        setTimeout(runI18n, 50);
      });
    });
  } else {
    document.addEventListener('sr-exec-modals-ready', function () {
      setTimeout(runI18n, 50);
    });
    // Also run immediately in case event already fired
    setTimeout(runI18n, 100);
  }
})();
