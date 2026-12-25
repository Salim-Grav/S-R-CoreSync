#!/usr/bin/env bash
# =============================================================================
# PRE-PUSH GATE (بوابة ما قبل الدفع)
#
# Radical fix for the recurring pattern of CI failures: tool waves that edited
# 28-29 pages shipped with partial local verification, so byte-exact checks
# (shared sections, core metadata, og-locale) found drift only AFTER the push,
# turning CI red and forcing a fix-push cycle.
#
# Rule 6 of PLAN.md: NO push without a full green from this script.
# It runs, locally and in CI order, every blocking audit of ci.yml
# (except the three browser e2e suites, which CI runs on the pushed tree),
# plus the backend/API test suite (pytest) so regressions there block a push too.
# Exit code 0 => safe to push. Anything else => fix locally first.
#
# Usage:  bash scripts/prepush_gate.sh
# =============================================================================
cd "$(dirname "$0")/.." || exit 1

# [2026-11-26] مفسّر بايثون صريح: على Windows/Git Bash تختلط ثلاثة مفسّرات
# (AutoClaw المرفق، .venv، النظام) فيفشل الفحص بخطأ «ملف غير موجود» أو 127
# رغم وجود الملف. نُثبّت مفسّر المشروع أولاً حتى تكون البوابة قابلة للتنفيذ حرفياً
# كما تقتضي القاعدة 6 (كانت تعمل في CI على Linux فقط).
if [ -x ".venv/Scripts/python.exe" ]; then
  PY=".venv/Scripts/python.exe"
elif [ -x ".venv/bin/python" ]; then
  PY=".venv/bin/python"
else
  PY="$(command -v python3 || command -v python || echo python)"
fi
echo "PRE-PUSH GATE: python = $PY"

steps=(
  "node scripts/validate.js"
  "node scripts/check_inline_scripts.mjs"
  "$PY scripts/audit_js_identifiers.py"
  "$PY scripts/check_dock_handler.py"
  "$PY scripts/check_command_handlers.py"
  "$PY scripts/audit_language_api_parity.py"
  "node scripts/check_language_parity.mjs"
  "$PY scripts/audit_arabic_containment.py"
  "$PY scripts/audit_language_paths.py"
  "$PY scripts/check_script_tags.py"
  "$PY scripts/localize_portal_core_metadata.py --check"
  "$PY scripts/localize_multilingual_shared_sections.py --check"
  "$PY scripts/check_multilingual_page_parity.py"
  "$PY docs/audit_structure_vs_master.py --strict"
  "$PY scripts/check_content_depth_parity.py --strict"
  "$PY scripts/fix_og_locale.py --check"
  "$PY scripts/check_seo_assets.py"
  # [2026-11-28] الخطوة التي كانت تُسقط CI على كل دفعة بينما البوابة خضراء:
  # build_email_templates.py فحصته ci.yml فقط ("Build & Verify Transactional
  # E-mails")، ووجد رابطاً مشوّهاً واحداً في قالبين فأبطل #2699–#2706 كلها.
  # ما لا يُفحص محلياً يُفشل بعيداً — تُضاف الآن بترتيبها الحقيقي في ci.yml.
  "$PY scripts/build_email_templates.py"
  # [2026-11-28] سلسلة تحقق النشر: تُشغّلها deploy-pages.yml ولا يشغّلها CI،
  # فكانت البوابة تعني «آمن للـCI» لا «قابل للنشر». في 10f5e62f نجح CI وفشل
  # Deploy لأن مولّد التذييل لم يُحدَّث مع الصفحات. الآن البوابة تطابق النشر.
  "$PY scripts/check_brand_line.py"
  # إصدار سياسة الموافقة يُعلن في الصفحة ويُسجَّل في العامل. انحرافه يعني دليل
  # موافقة يشير إلى نص لم يره الزائر — أخطر من خطأ إملائي وأصعب في الاكتشاف.
  "$PY scripts/sync_consent_policy_version.py --check"
  "$PY scripts/build_site.py --check"
  "$PY scripts/build_lang.py --check en"
  "$PY scripts/verify_hero_build.py en de fr"
  "$PY scripts/verify_footer_build.py en de fr"
  "$PY scripts/verify_nav_build.py en de fr"
  "$PY scripts/check_hreflang.py"
  "$PY scripts/check_sr_args.py"
  # [2026-11-26 — الاقتراح 29] سلامة الروابط والأصول على مجموعة النشر الفعلية:
  # الفحص القديم كان يقرأ href/src فقط، فمرّت 55 صورة مكسورة (مسارات لغات +
  # srcset مسطّح) دون أن يراها أحد. الآن يُبنى العرف الكامل ويُفحص كل مرشّح srcset.
  "$PY scripts/prepare_publish_set.py"
  # [2026-12-13] performance budget is a blocker: payload + request count are
  # deterministic, and _site is built immediately before this step.
  # Requires Chrome/Chromium; check_perf_budget.py auto-detects it.
  "$PY scripts/check_perf_budget.py"
  # [2026-12-13] the root booking modal is cloned into locale pages, where its
  # ./assets URLs resolve under /locale/assets/. This guard opens the modal and
  # requires the avatar image to load in every tested locale.
  "node scripts/check_form_runtime.mjs"
  # Runtime guards for the global header and responsive matrix, using the
  # shared scripts/runtime_locales.json list. The gate runs the fast 10-locale
  # x 2-width smoke (same as `npm run resp:fast`) so a pre-push stays quick.
  # The full 28-locale x 4-width matrix runs in
  # .github/workflows/runtime-expanded.yml (manual / weekly) - NOT on every
  # push - so complete coverage remains, but a normal push stays fast.
  # They catch drift that static build parity cannot see (order, rail/PWA sizes,
  # 390px, and the dock/founder overlap).
  "node scripts/check_header_runtime.mjs"
  "npm run resp:fast"
  # [2026-12-07 — البند 25ب] حارس الاتجاه: قاعدة فيزيائية بلا انعكاس rtl
  # تنحرف بصمت على صفحات ar/ckb/ku. لا يطالب بالوصول إلى صفر (٣١٤ عنصراً
  # معروفاً في خط الأساس، أغلبها حزم جاهزة) بل يمنع النمو. لا نظير له في
  # ci.yml بعد، لأن إضافة خطوة هناك تحتاج توكن workflow.
  "$PY scripts/check_direction_guard.py"
  "$PY scripts/check_site_links.py"
  # [2026-12-19 — الاقتراح 3/10] حارس النظافة: يمنع بقايا مرجع خارجية
  # (dananajmam-bundle/dananajmam.com/1:1 Replica/Matching Dana/danana|jmah)،
  # وتسرب ملفات مسودة/نسخ احتياطية (drafts/ experiments/ *.bak *.orig *.tmp)،
  # وغياب توثيق تراخيص الأصول (ASSETS-LICENSES.md). حاجب قبل السنتل.
  "$PY scripts/check_publish_hygiene.py"
  "$PY scripts/sentinel_i18n.py"
  # [2026-11-26 — الاقتراح 23] اختبارات الخلفية/ـAI: كانت 230 اختباراً خارج البوابة،
  # فأي انحدار خلفي لا يوقف الدفع. تُشغّل بمفسّر المشروع نفسه.
  # [2026-12-04] اختبارا العامل كانا في ci.yml فقط، فلم يكن الدفع يمرّ بهما.
  # الأول يغطي عقد المسارات، والثاني يشغّل الترحيلات على SQLite حقيقي.
  "node scripts/test_lead_worker.mjs"
  "node scripts/test_projects_staging.mjs"
  "$PY -m pytest tests -q"
)

echo "PRE-PUSH GATE: ${#steps[@]} audits (CI order) + sentinel"
# إصلاح pipefail (موجة 2026-11-18): $? بعد الأنبوب كان يعكس tail دائماً فيقنّع
# أي فشل — الآن الخروج يُلتقط مباشرة من الفحص نفسه، وآخر سطر المخرجات يُطبع.
# الخطوات غير الحاجبة في ci.yml (continue-on-error) تُطبع [WARN] ولا تُحسب فاشلة —
# محاذاة حرفية مع سياسة CI. يجب أن تطابق القائمة continue-on-error في ci.yml،
# وإلا صارت البوابة أقسى أو أرخى من CI في نفس الالتزام.
# [2026-11-28] audit_structure_vs_master خرج من هذه القائمة: قُلب إلى حاجب في ci.yml
# بعد فصل الإشارة البنيوية عن كثافة المحتوى. الباقي الوحيد هناك: تقرير تسرّب الترجمة.
NON_BLOCKING_RE="audit_translation_leakage"
fail_total=0
warn_total=0
for step in "${steps[@]}"; do
  # [2026-11-27] 300s كانت تضيّق على السنتينل على ويندوز تحت حِمل (قِيس 396s
  # مقابل 128s في تشغيل هادئ) فيسقط بمهلة 124 لا بفشل حقيقي. المهلة liveness لا صحّة.
  # [2026-12-13] 20+ locale runtime matrices exceed the old 600s per-step
  # cap (they fail with 124, not a real assertion failure). Give the matrix
  # 1800s so a slow-but-passing browser run cannot look red.
  out=$(timeout 1800 $step 2>&1)
  code=$?
  last_line=$(printf '%s\n' "$out" | tail -1)
  if [ $code -eq 0 ]; then
    echo "[PASS] $step"
  elif [[ "$step" =~ $NON_BLOCKING_RE ]]; then
    echo "[WARN-$code] $step (غير حاجب في ci.yml: continue-on-error)"
    echo "        آخر سطر: $last_line"
    warn_total=$((warn_total + 1))
  else
    echo "[FAIL-$code] $step"
    echo "        آخر سطر: $last_line"
    fail_total=$((fail_total + 1))
  fi
done

if [ $fail_total -eq 0 ]; then
  echo "GATE GREEN: safe to push. (${warn_total} warn غير حاجبة)"
else
  echo "GATE RED: $fail_total failing audit(s) - do NOT push."
fi
exit $fail_total
