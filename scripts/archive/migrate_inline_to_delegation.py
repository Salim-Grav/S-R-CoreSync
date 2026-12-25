# -*- coding: utf-8 -*-
"""
[Phase 2026-12-14 · CSP Delegation — المرحلة 1]

تحويل معالجات الأحداث الداخلية (onclick=...) في index.html إلى نمط data-sr-call
الذي يوزّعه js/sr-events.js على مستوى المستند (event delegation) — الخطوة الأولى
لإزالة 'unsafe-inline' من script-src لاحقًا كما توثّق CLOUDFLARE-SECURITY-HEADERS.md
(10,943 onclick على مستوى الشبكة، منها 89 في الصفحة الرئيسية العربية).

الاستراتيجية (لا يتغير أي سلوك):
  1. معالجات بسيطة `fn(args)`  → data-sr-call + data-sr-args (+ data-sr-prevent).
  2. lang_pref (36 حالة): onclick="try{localStorage.setItem('sr_lang_pref','xx');}catch(e){}"
     → data-sr-lang="xx" + <a href> الصريح (أصلًا موجود) هو المتصفح الافتراضي.
  3. الحالات المركّبة (scrollTo، navigator.clipboard، event.target===this،
     عبارات مزدوجة closeMobileMenu(); openLogoLightbox(event)...) تُفصَّل يدويًا في
     js/sr-csp-delegation.js (سمة data-action) لأن سلوكها يعتمد على event نفسه.
  4. oninput/onsubmit (4 حالات) تبقى لمرحلة 2 مع عناصر النماذج.

الفحص: يعمل بوضع --check افتراضيًا (يطبع ما سيغيّره). --apply للتنفيذ.
بوابة التراجع: git checkout -- index.html partials/
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "index.html"

# معالجات بسيطة مطلقة بدون event وبدون side-effects إضافية
SIMPLE_CALLS = {
    "srPromptPwaInstall()": ("srPromptPwaInstall", []),
    "toggleSoundMute()": ("toggleSoundMute", []),
    "toggleAppleDockLaunchpad(event)": ("toggleAppleDockLaunchpad", ["__EVENT__"]),
    "toggleNavMore(event)": ("toggleNavMore", ["__EVENT__"]),
        "toggleBenchmarkView()": ("toggleBenchmarkView", []),
    "toggleHeroVoiceDictation()": ("toggleHeroVoiceDictation", []),
    "submitIdeaAnalysis()": ("submitIdeaAnalysis", []),
    "exportAiEstimatePdf()": ("exportAiEstimatePdf", []),
    "sendEstimateViaWhatsApp()": ("sendEstimateViaWhatsApp", []),
    "selectPaymentMethod(this, 'ideal')": ("selectPaymentMethod", ["__THIS__", "ideal"]),
    "selectPaymentMethod(this, 'card')": ("selectPaymentMethod", ["__THIS__", "card"]),
    "selectPaymentMethod(this, 'bancontact')": ("selectPaymentMethod", ["__THIS__", "bancontact"]),
    "selectPaymentMethod(this, 'wire')": ("selectPaymentMethod", ["__THIS__", "wire"]),
    "closeExecutiveCheckoutModal()": ("closeExecutiveCheckoutModal", []),
    "closeStudioPeek()": ("closeStudioPeek", []),
    "closeAiEstimateModal()": ("closeAiEstimateModal", []),
    "closeIdeaModal()": ("closeIdeaModal", []),
    "closeSoftwareCheckoutModal()": ("closeSoftwareCheckoutModal", []),
    "switchEstimateCurrency('all', this)": ("switchEstimateCurrency", ["all", "__THIS__"]),
    "switchEstimateCurrency('eur', this)": ("switchEstimateCurrency", ["eur", "__THIS__"]),
    "switchEstimateCurrency('sar', this)": ("switchEstimateCurrency", ["sar", "__THIS__"]),
    "switchStudioPeekTab('dashboard')": ("switchStudioPeekTab", ["dashboard"]),
    "switchStudioPeekTab('analytics')": ("switchStudioPeekTab", ["analytics"]),
    "switchStudioPeekTab('mobile')": ("switchStudioPeekTab", ["mobile"]),
    "navigateToPlatformWork('civicsync')": ("navigateToPlatformWork", ["civicsync"]),
    "navigateToPlatformWork('healthbridge')": ("navigateToPlatformWork", ["healthbridge"]),
    "navigateToPlatformWork('omnibakery')": ("navigateToPlatformWork", ["omnibakery"]),
    "setAndSubmitPrompt('أريد بناء منصة تجارة إلكترونية فاخرة متكاملة')": ("setAndSubmitPrompt", ["أريد بناء منصة تجارة إلكترونية فاخرة متكاملة"]),
    "setAndSubmitPrompt('تطوير منظومة ERP مالية وإدارية مؤسسية')": ("setAndSubmitPrompt", ["تطوير منظومة ERP مالية وإدارية مؤسسية"]),
    "setAndSubmitPrompt('بناء شبكة وكلاء ذكاء اصطناعي وأتمتة')": ("setAndSubmitPrompt", ["بناء شبكة وكلاء ذكاء اصطناعي وأتمتة"]),
    "setAndSubmitPrompt('هندسة تطبيق جوال ومنصة سحابية متقدمة')": ("setAndSubmitPrompt", ["هندسة تطبيق جوال ومنصة سحابية متقدمة"]),
    "window.toggleAiChat && window.toggleAiChat()": ("toggleAiChat", []),
    "navigateToPlatformWork('civicsync'); return false;": ("navigateToPlatformWork", ["civicsync"]),
    "navigateToPlatformWork('healthbridge'); return false;": ("navigateToPlatformWork", ["healthbridge"]),
    "navigateToPlatformWork('omnibakery'); return false;": ("navigateToPlatformWork", ["omnibakery"]),
}

# حالة مزيج (closeMobileMenu(); openX(event)) — يُنفَّذان بالترتيب من الموزّع الجديد
COMPOUND = {
    "closeMobileMenu(); openLogoLightbox(event)": ["closeMobileMenu", "openLogoLightbox:__EVENT__"],
    "closeMobileMenu(); openExecutiveBookingModal();": ["closeMobileMenu", "openExecutiveBookingModal"],
    "closeMobileMenu(); openClientPortalModal();": ["closeMobileMenu", "openClientPortalModal"],
    "closeLiveDemoQuickModal(); openExecutiveBookingModal('both');": ["closeLiveDemoQuickModal", "openExecutiveBookingModal:both"],
    "closeSoftwareCheckoutModal(); openSoftwareLiveApp('taxsync');": ["closeSoftwareCheckoutModal", "openSoftwareLiveApp:taxsync"],
    "closeAiEstimateModal(); window.location.href='#services-section';": ["closeAiEstimateModal", "__scrollTo__:services-section"],
    "window.scrollTo({top: 0, behavior: 'smooth'});": ["__scrollToTop__"],
    "testimonialSwiper.slidePrev()": ["__swiper_prev__"],
    "testimonialSwiper.slideNext()": ["__swiper_next__"],
    "document.getElementById('demo-sync-banner').style.display='none'": ["__hideBanner__:demo-sync-banner"],
    "navigator.clipboard.writeText(document.getElementById('checkoutSuccessKey').textContent); alert('📋 تم نسخ مفتاحك بنجاح!');": ["__copyCheckoutKey__"],
    "alert('📄 تم إرسال نسخة الفاتورة الضريبية PDF ومفتاح الترخيص إلى بريدك الإلكتروني بنجاح!'); closeSoftwareCheckoutModal();": ["__invoiceSentClose__"],
}

# حالة backdrop (نقر الخلفية فقط يغلق النافذة) — تُميَّز بسمة مخصصة
BACKDROP = {
    "if(event.target===this)closeStudioPeek()": "closeStudioPeek",
    "if(event.target===this)closeAiEstimateModal()": "closeAiEstimateModal",
    "if(event.target===this)closeIdeaModal()": "closeIdeaModal",
}

LANG_RE = re.compile(r"try\{localStorage\.setItem\('sr_lang_pref','([a-z]+)'\);\}catch\(e\)\{\}")
ONCLICK_RE = re.compile(r'\sonclick="([^"]*)"')

count_lang = count_simple = count_compound = count_backdrop = count_skip = 0
plan = []

def to_args_json(args):
    out = []
    for a in args:
        if a == "__EVENT__":
            continue  # sr-events.js يمرّر الحدث تلقائيًا مع data-sr-event
        if a == "__THIS__":
            out.append('"__THIS__"')
        elif re.fullmatch(r"[a-z0-9-]+", a):
            out.append(f'"{a}"')
        else:
            out.append('"' + a.replace('"', '\\"') + '"')
    return "[" + ",".join(out) + "]" if out else ""

src = TARGET.read_text(encoding="utf-8")
matches = list(ONCLICK_RE.finditer(src))
for m in matches:
    raw = m.group(1).replace("&quot;", '"').replace("&#39;", "'").strip()
    line = src[: m.start()].count("\n") + 1
    attrs = []
    if LANG_RE.fullmatch(raw):
        lang = LANG_RE.fullmatch(raw).group(1)
        attrs.append(f'data-sr-lang="{lang}"')
        count_lang += 1
    elif raw in BACKDROP:
        attrs.append(f'data-sr-backdrop-call="{BACKDROP[raw]}"')
        count_backdrop += 1
    elif raw in COMPOUND:
        attrs.append(f'data-sr-chain="{COMPOUND[raw]}"')
        count_compound += 1
    elif raw in SIMPLE_CALLS:
        fn, args = SIMPLE_CALLS[raw]
        attrs.append(f'data-sr-call="{fn}"')
        a = to_args_json(args)
        if a:
            attrs.append(f"data-sr-args='{a}'")
        if "__EVENT__" in args:
            attrs.append("data-sr-event")
        if "__THIS__" in args:
            attrs.append('data-sr-this="self"')
        count_simple += 1
    else:
        count_skip += 1
        plan.append((line, raw[:70], "SKIP"))
        continue
    plan.append((line, raw[:70], "OK:" + " ".join(attrs)))

if "--check" in sys.argv or "--apply" not in sys.argv:
    print(f"lang_pref={count_lang} simple={count_simple} compound={count_compound} backdrop={count_backdrop} skip={count_skip}")
    for line, raw, verdict in plan[:40]:
        print(f"  L{line}: {verdict}  | {raw}")
    if count_skip:
        print(f"\nSkipped (تحتاج معالجة يدوية في js/sr-csp-delegation.js):")
        for line, raw, verdict in plan:
            if verdict == "SKIP":
                print(f"  L{line}: {raw}")
else:
    def repl(m):
        raw = m.group(1).replace("&quot;", '"').replace("&#39;", "'").strip()
        if LANG_RE.fullmatch(raw):
            return " " + f'data-sr-lang="{LANG_RE.fullmatch(raw).group(1)}"'
        if raw in BACKDROP:
            return " " + f'data-sr-backdrop-call="{BACKDROP[raw]}"'
        if raw in COMPOUND:
            return " " + f'data-sr-chain="{COMPOUND[raw]}"'
        if raw in SIMPLE_CALLS:
            fn, args = SIMPLE_CALLS[raw]
            a = to_args_json(args)
            s = f' data-sr-call="{fn}"'
            if a:
                s += f" data-sr-args='{a}'"
            if "__EVENT__" in args:
                s += " data-sr-event"
            if "__THIS__" in args:
                pos = "self" if args[0] == "__THIS__" else "last"
                s += f' data-sr-this="{pos}"'
            if fn == "navigateToPlatformWork":
                s += " data-sr-prevent"
            return s
        return m.group(0)  # اتركه كما هو
    new = ONCLICK_RE.sub(repl, src)
    TARGET.write_text(new, encoding="utf-8")
    print(f"APPLIED: lang={count_lang} simple={count_simple} compound={count_compound} backdrop={count_backdrop} skipped={count_skip}")
