!function() {
    "use strict";

    var EVENTS = ["click", "input", "change", "submit", "keypress", "mousemove"];

    function resolveValue(path) {
        if (!path) return null;
        var parts = path.split(".");
        var obj = window;
        for (var i = 0; i < parts.length; i++) {
            if (!/^[A-Za-z_$][\w$]*$/.test(parts[i])) return null;
            obj = obj && obj[parts[i]];
            if (!obj) return null;
        }
        return obj;
    }

    function resolve(path) {
        var value = resolveValue(path);
        return typeof value === "function" ? value : null;
    }

    function parseArgs(el) {
        var raw = el.getAttribute("data-sr-args");
        if (!raw) return [];
        try {
            var v = JSON.parse(raw);
            return Array.isArray(v) ? v : [v];
        } catch (err) {
            console.error("[SREvents] bad data-sr-args on", el, err);
            return [];
        }
    }

    function copyElNotify(selector, message, mode) {
        var el = typeof selector === "string" ? document.querySelector(selector) : selector;
        if (!el) return;
        var text = el.innerText || el.textContent || "";
        var done = function () {
            if (mode === "alert") window.alert(message);
            else if (typeof window.showPortalToast === "function") window.showPortalToast(message);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(done);
        } else {
            done();
        }
    }

    function handle(el, event) {
        if (el.hasAttribute("data-sr-if-key")) {
            var want = (el.getAttribute("data-sr-if-key") || "").split(",");
            var key = event && event.key ? event.key : "";
            var matched = false;
            for (var ki = 0; ki < want.length; ki++) if (want[ki] === key) matched = true;
            if (!matched) return;
        }

        if (!el.hasAttribute("data-sr-call") && !el.hasAttribute("data-sr-chain")) {
            if (el.hasAttribute("data-sr-set")) el.setAttribute(el.getAttribute("data-sr-set"), el.getAttribute("data-sr-value") || "");
            if (el.hasAttribute("data-sr-set-style")) el.style.setProperty(el.getAttribute("data-sr-set-style"), el.getAttribute("data-sr-value") || "");
            return;
        }

        var chain = el.getAttribute("data-sr-chain");
        if (chain) {
            var steps;
            try { steps = JSON.parse(chain); } catch (err) { steps = []; }
            if (!Array.isArray(steps)) steps = [];
            if (el.hasAttribute("data-sr-prevent") && event && event.preventDefault) event.preventDefault();
            var ctx = el.getAttribute("data-sr-ctx") === "window" ? window : el;
            for (var i = 0; i < steps.length; i++) {
                var step = steps[i];
                if (!Array.isArray(step)) continue;
                var fn = resolve(step[0]);
                if (!fn) { console.warn("[SREvents] missing handler:", step[0]); continue; }
                var spec = step[1];
                var args = [];
                if (spec === "event") args = [event || null];
                else if (spec === "this") args = [el];
                else if (spec === "target") args = [event && event.target];
                else if (Array.isArray(spec)) args = spec;
                else if (spec !== null && spec !== undefined) {
                    try { args = JSON.parse(spec); } catch (err) { args = []; }
                }
                fn.apply(ctx, args);
            }
            return;
        }

        var callPath = el.getAttribute("data-sr-call");
        var ctx = el.getAttribute("data-sr-ctx") === "window" ? window : el;
        var dot = callPath.lastIndexOf(".");
        var fn, thisArg = ctx;
        if (dot > 0) {
            var obj = resolveValue(callPath.slice(0, dot));
            var methodName = callPath.slice(dot + 1);
            if (!obj) { console.warn("[SREvents] missing receiver:", callPath); return; }
            fn = obj[methodName];
            if (typeof fn !== "function") { console.warn("[SREvents] missing method:", callPath); return; }
            thisArg = obj;
        } else {
            fn = resolve(callPath);
            if (!fn) { console.warn("[SREvents] missing handler:", callPath); return; }
        }

        var args = [];
        var prop = el.getAttribute("data-sr-this-prop");
        if (prop) args = [event && event.target ? event.target[prop] : undefined];
        else args = parseArgs(el);

        if (el.hasAttribute("data-sr-event")) args = args.concat([event || null]);

        var mode = (el.getAttribute("data-sr-this") || "").toLowerCase();
        if (mode === "last") args = args.concat([el]);
        else if (mode === "first") args = [el].concat(args);

        if (el.hasAttribute("data-sr-prevent") && event && event.preventDefault) event.preventDefault();
        fn.apply(thisArg, args);
    }

    function onEvent(event) {
        var target = event.target;
        if (!target || !target.closest) return;
        var el = target.closest('[data-sr-call],[data-sr-chain],[data-sr-stop],[data-sr-backdrop-call],[data-sr-set],[data-sr-set-style]');
        if (!el) return;
        if (!el.hasAttribute("data-sr-call") && !el.hasAttribute("data-sr-chain")
            && !el.hasAttribute("data-sr-backdrop-call")
            && !el.hasAttribute("data-sr-set") && !el.hasAttribute("data-sr-set-style")) return;

        if (el.hasAttribute("data-sr-backdrop-call")) {
            if (event.target !== el) return;
            var fn = resolve(el.getAttribute("data-sr-backdrop-call"));
            if (fn) fn.apply(el.getAttribute("data-sr-ctx") === "window" ? window : el, []);
            return;
        }

        var type = (el.getAttribute("data-sr-on") || "click").toLowerCase();
        if (type !== event.type) return;
        handle(el, event);
    }

    function bindStops(root) {
        var nodes = (root || document).querySelectorAll('[data-sr-stop]:not([data-sr-stop-bound])');
        for (var i = 0; i < nodes.length; i++) {
            nodes[i].setAttribute("data-sr-stop-bound", "1");
            nodes[i].addEventListener("click", function (e) { if (e && e.stopPropagation) e.stopPropagation(); }, false);
        }
    }

    function init() {
        bindStops(document);
        if (typeof MutationObserver !== "undefined") {
            new MutationObserver(function (mutations) {
                for (var i = 0; i < mutations.length; i++) {
                    var added = mutations[i].addedNodes;
                    for (var j = 0; j < added.length; j++) {
                        if (added[j].nodeType === 1) bindStops(added[j]);
                    }
                }
            }).observe(document.documentElement, { childList: true, subtree: true });
        }
    }

    for (var i = 0; i < EVENTS.length; i++) {
        document.addEventListener(EVENTS[i], onEvent, EVENTS[i] === "submit");
    }

    window.setLangPref = function (lang) {
        try { localStorage.setItem("sr_lang_pref", lang); } catch (e) { /* storage may be blocked */ }
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
}();