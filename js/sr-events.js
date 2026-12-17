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

    var SR_EXPR = "@@sr:expr:";
    var SR_EVENT = "@@sr:event";
    var SR_THIS = "@@sr:this";
    var SR_TARGET = "@@sr:target";

    function restoreArg(a, event, el) {
        if (typeof a !== "string") return a;
        if (a.indexOf(SR_EXPR) === 0) return evalExpression(a.slice(SR_EXPR.length), event, el);
        if (a === SR_EVENT) return event || null;
        if (a === SR_THIS) return el;
        if (a === SR_TARGET) return event && event.target;
        return a;
    }

    function evalExpression(expr, event, el) {
        var pos = 0;
        function ws() { while (pos < expr.length && /\s/.test(expr.charAt(pos))) pos++; }
        function eat(ch) { ws(); if (expr.charAt(pos) === ch) { pos++; return true; } return false; }
        function parseTernary() {
            var test = parseOr();
            if (eat("?")) {
                var cons = parseTernary();
                if (!eat(":")) throw new Error("expr: expected :");
                var alt = parseTernary();
                return test ? cons : alt;
            }
            return test;
        }
        function parseOr() {
            var left = parseAnd();
            while (true) {
                ws();
                if (expr.substr(pos, 2) === "||") { pos += 2; left = left || parseAnd(); }
                else break;
            }
            return left;
        }
        function parseAnd() {
            var left = parseEq();
            while (true) {
                ws();
                if (expr.substr(pos, 2) === "&&") { pos += 2; left = left && parseEq(); }
                else break;
            }
            return left;
        }
        function parseEq() {
            var left = parsePrimary();
            while (true) {
                ws();
                var op = null;
                if (expr.substr(pos, 3) === "===") op = "===";
                else if (expr.substr(pos, 3) === "!==") op = "!==";
                else if (expr.substr(pos, 2) === "==") op = "==";
                else if (expr.substr(pos, 2) === "!=") op = "!=";
                if (!op) break;
                pos += op.length;
                var right = parsePrimary();
                left = op === "===" ? left === right
                     : op === "!==" ? left !== right
                     : op === "==" ? left == right : left != right;
            }
            return left;
        }
        function parsePrimary() {
            ws();
            if (eat("(")) { var v = parseTernary(); if (!eat(")")) throw new Error("expr: expected )"); return v; }
            var ch = expr.charAt(pos);
            if (ch === '"' || ch === "'") {
                var quote = ch; pos++;
                var out = "";
                while (pos < expr.length && expr.charAt(pos) !== quote) {
                    if (expr.charAt(pos) === "\\" && pos + 1 < expr.length) { out += expr.charAt(pos + 1); pos += 2; }
                    else { out += expr.charAt(pos); pos++; }
                }
                if (expr.charAt(pos) === quote) pos++;
                return out;
            }
            if (/[0-9-]/.test(ch)) {
                var num = /^-?\d+(?:\.\d+)?/.exec(expr.slice(pos));
                pos += num[0].length;
                return parseFloat(num[0]);
            }
            if (ch === "{") {
                pos++;
                var obj = {};
                ws();
                if (eat("}")) return obj;
                while (true) {
                    ws();
                    var key;
                    if (expr.charAt(pos) === '"' || expr.charAt(pos) === "'") {
                        var q = expr.charAt(pos); pos++; key = "";
                        while (pos < expr.length && expr.charAt(pos) !== q) { key += expr.charAt(pos); pos++; }
                        if (expr.charAt(pos) === q) pos++;
                    } else {
                        var km = /^[A-Za-z_$][\w$]*/.exec(expr.slice(pos));
                        if (!km) break;
                        key = km[0]; pos += key.length;
                    }
                    ws();
                    if (!eat(":")) break;
                    obj[key] = parseTernary();
                    ws();
                    if (eat(",")) continue;
                    break;
                }
                eat("}");
                return obj;
            }
            var id = /^[A-Za-z_$][\w$]*/.exec(expr.slice(pos));
            if (!id) throw new Error("expr: unexpected " + ch);
            pos += id[0].length;
            var name = id[0];
            if (name === "true") return true;
            if (name === "false") return false;
            if (name === "null") return null;
            var obj = name === "event" ? event : name === "this" ? el : resolveValue(name);
            while (true) {
                ws();
                if (eat(".")) {
                    ws();
                    var prop = /^[A-Za-z_$][\w$]*/.exec(expr.slice(pos));
                    if (!prop) break;
                    pos += prop[0].length;
                    obj = obj == null ? undefined : obj[prop[0]];
                } else break;
            }
            return obj;
        }
        return parseTernary();
    }

    window.goToHash = function (hash) { window.location.hash = hash; };
    window.setElStyle = function (id, prop, value) { var el = document.getElementById(id); if (el) el.style.setProperty(prop, value); };
    window.clickEl = function (id) { var el = document.getElementById(id); if (el) el.click(); };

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
                else if (Array.isArray(spec)) args = spec.map(function (a) { return restoreArg(a, event, el); });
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
        args = args.map(function (a) { return restoreArg(a, event, el); });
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