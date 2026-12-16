/**
 * [Phase 2026-12-14 · CSP Delegation — المرحلة 1]
 * الموزّع الإضافي للسمات الجديدة الناتجة عن migrate_inline_to_delegation.py:
 *   - data-sr-lang="xx"     → حفظ تفضيل اللغة ثم الانتقال إلى رابط العنصر (href أصلاً موجود)
 *   - data-sr-chain="a,b:x" → تنفيذ سلسلة دوال بالترتيب (تدعم :arg و __EVENT__ و __THIS__)
 *   - الأفعال الخاصة: __scrollToTop__ / __scrollTo__:id / __hideBanner__:id /
 *     __copyCheckoutKey__ / __invoiceSentClose__ / __swiper_prev__ / __swiper_next__
 * يعمل جنباً إلى جنب مع js/sr-events.js (الموزّع الأصلي لـ data-sr-call).
 * لا يعرّف أي دالة عامة جديدة عدا الموزّعات الداخلية — يُحمَّل defer بعد sr-events.js.
 */
(function () {
  "use strict";

  var WA_NUM = "31618111116"; // نفس الرقم المستخدم في services-enhancements.js

  function callByName(name, args) {
    var fn = window[name];
    if (typeof fn === "function") return fn.apply(null, args || []);
    if (window.console && console.warn) console.warn("[SRDelegation] missing handler:", name);
  }

  function parseChain(spec) {
    return (spec || "").split(",").map(function (part) {
      var seg = part.trim();
      if (seg.indexOf(":") === -1) return { fn: seg, arg: null };
      var i = seg.indexOf(":");
      return { fn: seg.slice(0, i), arg: seg.slice(i + 1) };
    });
  }

  function runChain(el, ev, spec) {
    parseChain(spec).forEach(function (step) {
      switch (step.fn) {
        case "__scrollToTop__":
          window.scrollTo({ top: 0, behavior: "smooth" });
          break;
        case "__scrollTo__":
          window.location.hash = step.arg;
          break;
        case "__hideBanner__":
          var b = document.getElementById(step.arg);
          if (b) b.style.display = "none";
          break;
        case "__copyCheckoutKey__":
          var key = document.getElementById("checkoutSuccessKey");
          if (key && navigator.clipboard) navigator.clipboard.writeText(key.textContent);
          alert("📋 تم نسخ مفتاحك بنجاح!");
          break;
        case "__copyText__":
          var ct = document.getElementById(step.arg);
          if (ct && navigator.clipboard) navigator.clipboard.writeText(ct.textContent);
          break;
        case "__copyInner__":
          var ci = document.getElementById(step.arg);
          if (ci && navigator.clipboard) navigator.clipboard.writeText(ci.innerText);
          break;
        case "__alert__":
          try { alert(decodeURIComponent(step.arg || "")); } catch (e) { alert(step.arg || ""); }
          break;
        case "__currentSoftware__":
          var sid = window.currentActiveSoftware
            ? (window.currentActiveSoftware.id || "taxsync") : "taxsync";
          callByName(step.arg, [sid]);
          break;
        case "__copyLiteral__":
          if (navigator.clipboard) {
            try { navigator.clipboard.writeText(decodeURIComponent(step.arg || "")); }
            catch (e) { navigator.clipboard.writeText(step.arg || ""); }
          }
          break;
        case "__closeByClass__":
          var cb = document.getElementById(step.arg);
          if (cb) cb.classList.remove("active");
          break;
        case "__reload__":
          window.location.reload();
          break;
        case "__method__":
          var mp = (step.arg || "").split("|");
          var csegs = mp[0].split(":");
          var parts = csegs[0].split(".");
          var margs = mp[1] === "this" ? [el] : (csegs.length > 1 ? [csegs.slice(1).join(":")] : []);
          var obj = parts.length === 2 ? window[parts[0]] : null;
          if (obj && typeof obj[parts[1]] === "function") {
            obj[parts[1]].apply(obj, margs);
          } else if (window.console && console.warn) {
            console.warn("[SRDelegation] missing method:", step.arg);
          }
          break;
        case "__thisCall__":
          if (el && typeof el[step.arg] === "function") el[step.arg]();
          break;
        case "__clickById__":
          var cb2 = document.getElementById(step.arg);
          if (cb2) cb2.click();
          break;
        case "__stopProp__":
          if (ev && ev.stopPropagation) ev.stopPropagation();
          break;
        case "__winPrint__":
          window.print();
          break;
        case "__winClose__":
          window.close();
          break;
        case "__closestRemoveAttr__":
          var ca = (step.arg || "").split("|");
          var cel = el && el.closest ? el.closest(ca[0]) : null;
          if (cel && ca[1]) cel.removeAttribute(ca[1]);
          break;
        case "__liveApp__":
          callByName("openSoftwareLiveApp", [step.arg, window.currentDeviceMode]);
          break;
        case "__varCall__":
          var vc = (step.arg || "").split(":");
          if (vc.length === 2) callByName(vc[0], [window[vc[1]]]);
          break;
        case "__invoiceSentClose__":
          alert("📄 تم إرسال نسخة الفاتورة الضريبية PDF ومفتاح الترخيص إلى بريدك الإلكتروني بنجاح!");
          callByName("closeSoftwareCheckoutModal", []);
          break;
        case "__swiper_prev__":
          if (window.testimonialSwiper) window.testimonialSwiper.slidePrev();
          break;
        case "__swiper_next__":
          if (window.testimonialSwiper) window.testimonialSwiper.slideNext();
          break;
        default:
          var args = [];
          if (step.arg === "__EVENT__") args.push(ev);
          else if (step.arg === "__THIS__") args.push(el);
          else if (step.arg != null) args.push(step.arg);
          callByName(step.fn, args);
      }
    });
  }

  function delegate(evType) {
    document.addEventListener(
      evType,
      function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;

        // 1) سلسلة أوامر
        var chain = t.closest("[data-sr-chain]");
        if (chain) {
          ev.preventDefault();
          runChain(chain, ev, chain.getAttribute("data-sr-chain"));
          return;
        }

        // 2) تفضيل اللغة: احفظ ثم اترك المتصفح يتابع الرابط <a href>
        var lang = t.closest("[data-sr-lang]");
        if (lang) {
          try { localStorage.setItem("sr_lang_pref", lang.getAttribute("data-sr-lang")); } catch (e) {}
          return; // لا preventDefault — الرابط يعمل طبيعياً
        }

        // 3) backdrop-close (النقر على الخلفية فقط)
        var bd = t.closest("[data-sr-backdrop-call]");
        if (bd && ev.target === bd) {
          callByName(bd.getAttribute("data-sr-backdrop-call"), []);
        }
      },
      evType === "submit"
    );
  }

  ["click", "submit"].forEach(delegate);

  // —— عوائل أحداث أخرى: onvalue (this.value/checked) + Enter + mouseenter ——
  function resolveDotted(name) {
    var parts = (name || "").split("."), obj = window;
    for (var i = 0; i < parts.length - 1; i++) { obj = obj && obj[parts[i]]; }
    var fn = obj && obj[parts[parts.length - 1]];
    return typeof fn === "function" ? { fn: fn, ctx: obj } : null;
  }
  function parseArgsAttr(el, attr) {
    var raw = el.getAttribute(attr);
    if (!raw) return [];
    try { var a = JSON.parse(raw); return Array.isArray(a) ? a : [a]; } catch (e) { return []; }
  }
  function callNamed(name, args) {
    var r = resolveDotted(name);
    if (r) r.fn.apply(r.ctx, args);
    else if (window.console && console.warn) console.warn("[SRDelegation] missing handler:", name);
  }
  ["input", "change"].forEach(function (type) {
    document.addEventListener(type, function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest("[data-sr-onvalue]") : null;
      if (!el || (el.getAttribute("data-sr-on") || "") !== type) return;
      var spec = parseArgsAttr(el, "data-sr-onvalue-spec").map(function (v) {
        if (v === "__THIS_VALUE__") return el.value;
        if (v === "__THIS_CHECKED__") return el.checked;
        if (v === "__THIS__") return el;
        if (v === "__EVENT__") return ev;
        return v;
      });
      if (el.hasAttribute("data-sr-prevent") && ev.preventDefault) ev.preventDefault();
      callNamed(el.getAttribute("data-sr-onvalue"), spec);
    });
  });
  ["keydown", "keypress"].forEach(function (type) {
    document.addEventListener(type, function (ev) {
      if (ev.key !== "Enter") return;
      var el = ev.target && ev.target.closest ? ev.target.closest("[data-sr-keyenter]") : null;
      if (!el) return;
      var spec = (el.getAttribute("data-sr-keyenter") || "").split("|");
      if (spec[0] !== type || !spec[1]) return;
      callNamed(spec[1], parseArgsAttr(el, "data-sr-args"));
    });
  });
  var enteredEl = null;
  document.addEventListener("mouseover", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("[data-sr-mouseenter]") : null;
    if (el && el !== enteredEl) {
      enteredEl = el;
      callNamed(el.getAttribute("data-sr-mouseenter"), parseArgsAttr(el, "data-sr-args"));
    }
  });
  document.addEventListener("mouseout", function (ev) {
    if (enteredEl && (!ev.relatedTarget || !enteredEl.contains(ev.relatedTarget))) enteredEl = null;
  });
})();
