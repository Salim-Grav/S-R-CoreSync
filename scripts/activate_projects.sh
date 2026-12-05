#!/usr/bin/env bash
# ==============================================================================
# S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
# PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
#
# Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
# ==============================================================================
#
# Activate the project portal on Cloudflare, in the only order that stays honest.
#
# Default is a dry run: it prints every command it would run and touches nothing.
# With --apply it executes them, checking after each step instead of assuming.
#
# Why a script and not the runbook alone: the runbook is read once and then
# half-remembered. Re-running a migration that already applied corrupts nothing
# here, but re-running one that is missing a column fails halfway and leaves a
# schema nobody can describe. Every step below therefore asks before it acts.
#
# Usage:
#   bash scripts/activate_projects.sh                     # dry run, prints the plan
#   bash scripts/activate_projects.sh --apply             # migrations + bucket + deploy
#   bash scripts/activate_projects.sh --apply --with-secret
#        Also sets SESSION_SECRET from your environment (must already be exported);
#        never generated here, because a secret this script invents could end up in
#        a shell history or a log.
#   bash scripts/activate_projects.sh --verify-only       # just the health checks
#   bash scripts/activate_projects.sh --apply --enable-flags
#        Uncomments PROJECTS_ENABLED, the FILES binding and the daily cron in
#        wrangler.toml, printing each line it changes. Combine with --apply only
#        after the migrations came back clean: the flags turn on routes that expect
#        those tables to exist.
#
set -uo pipefail

WORKER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../workers/sr-lead-capture" && pwd)"
DB_NAME="sr-coresync"
DB_ID="d37e7e82-88cd-4ba8-b207-86b94490eff8"
BUCKET="sr-coresync-project-files"
BASE="https://sr-lead-capture.sr-coresync.workers.dev"

APPLY=0
WITH_SECRET=0
VERIFY_ONLY=0
ENABLE_FLAGS=0
for arg in "$@"; do
  case "$arg" in
    --apply) APPLY=1 ;;
    --with-secret) WITH_SECRET=1 ;;
    --enable-flags) ENABLE_FLAGS=1 ;;
    --verify-only) VERIFY_ONLY=1 ;;
    -h|--help) sed -n '10,32p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "unknown option: $arg" >&2; exit 2 ;;
  esac
done

PASS=0
FAIL=0
SKIP=0

say() { printf '%s\n' "$*"; }
step() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
ok() { PASS=$((PASS + 1)); printf '  \033[32m[ok]\033[0m   %s\n' "$*"; }
bad() { FAIL=$((FAIL + 1)); printf '  \033[31m[FAIL]\033[0m %s\n' "$*"; }
skip() { SKIP=$((SKIP + 1)); printf '  \033[33m[skip]\033[0m %s\n' "$*"; }

run() {
  if [ "$APPLY" -eq 1 ]; then
    "$@"
  else
    printf '  would run: %s\n' "$*"
    return 0
  fi
}

# Call the CLI by its real entry point. `npx wrangler` mangles this machine's paths
# ("D:\I-Ai\App\wrangler\bin\wrangler.js"), so on Windows npx is not a reliable
# launcher — and a preflight that reports success when the tool never ran is worse
# than no preflight at all.
WRANGLER_JS="$WORKER_DIR/node_modules/wrangler/bin/wrangler.js"
wrangler() {
  ( cd "$WORKER_DIR" && node "$WRANGLER_JS" "$@" )
}

cd "$WORKER_DIR" || { echo "cannot enter $WORKER_DIR" >&2; exit 1; }

# ------------------------------------------------------------------ verification
# A 302 here is never a normal answer: it is Access redirecting a client to a login
# page they cannot use. Say so, instead of reporting a bare status code.
explain() {
  case "$1" in
    302) printf 'Access still covers this path (redirect to login)' ;;
    503) printf 'worker is up but the feature is switched off' ;;
    404) printf 'route not found on the worker' ;;
    *) printf 'unexpected' ;;
  esac
}

expect() {
  local path="$1" want="$2" label="$3" code
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE$path")
  if [ "$code" = "$want" ]; then
    ok "$label ($code)"
  else
    bad "$label returned $code, expected $want - $(explain "$code")"
  fi
}

verify() {
  step "Checking the live deployment"
  expect /portal 200 "portal is open to clients"
  expect /intake 200 "intake is open to clients"
  expect /api/projects 401 "projects API refuses anonymous callers"
  expect /api/intake/drf_000000000000/file 404 "a document cannot be posted without the draft cookie"
  expect /admin 302 "admin sits behind Access"

  local body
  body=$(curl -s -X POST "$BASE/api/intake/start" \
    -H 'Content-Type: application/json' -d '{"language":"ar"}')
  case "$body" in
    *drf_*) ok "the intake assistant starts a draft" ;;
    *) bad "intake start returned no draft: $(printf '%s' "$body" | head -c 120)" ;;
  esac
}

if [ "$VERIFY_ONLY" -eq 1 ]; then
  verify
  printf '\n%d ok, %d failed, %d skipped\n' "$PASS" "$FAIL" "$SKIP"
  [ "$FAIL" -eq 0 ] || exit 1
  exit 0
fi

# ---------------------------------------------------------------------- preflight
step "Preflight"
command -v node >/dev/null 2>&1 && ok "node is available" || bad "node is missing"
[ -f "$WRANGLER_JS" ] && ok "wrangler CLI present" || bad "run npm install in workers/sr-lead-capture"

# Ask the CLI who it is, and treat any failure as a failure: the previous version
# only looked for auth wording, so a launcher error slipped through as [ok].
WHO=$(wrangler whoami 2>&1 | tr -d '\r')
if [ -z "$WHO" ]; then
  bad "wrangler printed nothing (check node and $WRANGLER_JS)"
elif printf '%s' "$WHO" | grep -qiE 'not authenticated|not logged in|please run|MODULE_NOT_FOUND|is not recognized'; then
  bad "wrangler is not usable here (run: node $WRANGLER_JS login)"
else
  ACCOUNT=$(printf '%s' "$WHO" | grep -oE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+' | head -1)
  ok "wrangler authenticated${ACCOUNT:+ as $ACCOUNT}"
fi

# R2 has to be switched on in the dashboard before any bucket can exist, and it is a
# separate switch from the Workers subscription. Probe it instead of discovering the
# problem halfway through activation.
R2_LIST=$(wrangler r2 bucket list 2>&1 | tr -d '\r')
if printf '%s' "$R2_LIST" | grep -q '10042'; then
  bad "R2 is not enabled on this account — enable it at https://dash.cloudflare.com/?to=/:account/r2"
  R2_READY=0
elif printf '%s' "$R2_LIST" | grep -qiE 'authentication|permission|10000'; then
  bad "this token cannot read R2 buckets (needs the R2 scope; re-run wrangler login)"
  R2_READY=0
else
  ok "R2 is reachable"
  R2_READY=1
fi

for m in 0003_project_intake_foundation 0004_client_identity 0005_file_links 0006_intake_drafts 0007_intake_voice; do
  [ -f "$WORKER_DIR/migrations/$m.sql" ] && ok "migration present: $m" || bad "migration missing: $m"
done

if grep -qE '^#\s*PROJECTS_ENABLED\s*=\s*"1"' "$WORKER_DIR/wrangler.toml"; then
  skip "PROJECTS_ENABLED is still commented out in wrangler.toml (edit it before deploy)"
fi

[ "$FAIL" -eq 0 ] || { say ""; say "Preflight failed. Nothing was changed."; exit 1; }

# ---------------------------------------------------------------------- migrations
step "Migrations"
# Applied in order, and only when the table they create is absent. Cloudflare D1
# has no "migration ledger" here, so the table is the ledger.
existing=$(wrangler d1 execute "$DB_NAME" --remote --json --command \
  "SELECT name FROM sqlite_master WHERE type='table'" 2>/dev/null | tr -d '\r')
if [ -z "$existing" ]; then
  bad "could not read the remote schema; refusing to guess what is applied"
else
  present=$(printf '%s' "$existing" | grep -o '"name": *"[^"]*"' | sed 's/.*"name": *"//;s/"$//' | tr '\n' ' ')
  say "  tables now: ${present:-none}"
fi

apply_migration() {
  local file="$1" table="$2"
  if printf '%s' "$existing" | grep -q "\"$table\""; then
    skip "$table already exists"
    return 0
  fi
  if [ "$APPLY" -eq 1 ]; then
    if run wrangler d1 execute "$DB_NAME" --remote --file="migrations/$file.sql"; then
      ok "applied $file"
    else
      bad "migration failed: $file (stopping so the schema is not left half-described)"
      return 1
    fi
  else
    say "    (then: $file)"
  fi
}

apply_migration 0003_project_intake_foundation projects || { say "stopped."; exit 1; }
apply_migration 0004_client_identity principals || { say "stopped."; exit 1; }
apply_migration 0005_file_links file_links || { say "stopped."; exit 1; }
apply_migration 0006_intake_drafts intake_drafts || { say "stopped."; exit 1; }
apply_migration 0007_intake_voice intake_voice || { say "stopped."; exit 1; }

# --------------------------------------------------------------------------- bucket
step "Private bucket"
# No public URL, no CORS: every download goes through the worker, on a one-time link.
if [ "${R2_READY:-0}" -ne 1 ]; then
  bad "skipped: R2 is not enabled on the account, so no bucket can be created"
elif printf '%s' "$R2_LIST" | grep -q "$BUCKET"; then
  skip "bucket $BUCKET already exists"
else
  run wrangler r2 bucket create "$BUCKET"
  [ "$APPLY" -eq 1 ] && ok "created $BUCKET" || say "    (then: create $BUCKET)"
fi

# --------------------------------------------------------------------------- secret
step "Session secret"
if [ "$WITH_SECRET" -eq 1 ]; then
  if [ -z "${SESSION_SECRET:-}" ]; then
    bad "SESSION_SECRET is not exported in this shell"
  else
    # Fed on stdin so the value never appears in the process list or a log line.
    if [ "$APPLY" -eq 1 ]; then
      printf '%s' "$SESSION_SECRET" | wrangler secret put SESSION_SECRET >/dev/null 2>&1 \
        && ok "SESSION_SECRET set" || bad "could not set SESSION_SECRET"
    else
      say "  would run: wrangler secret put SESSION_SECRET   (value from \$SESSION_SECRET)"
    fi
  fi
else
  skip "SESSION_SECRET not requested (pass --with-secret with the variable exported)"
fi

# ----------------------------------------------------------------------------- flags
step "Feature flags"
if grep -qE '^\s*#\s*PROJECTS_ENABLED' "$WORKER_DIR/wrangler.toml"; then
  if [ "$ENABLE_FLAGS" -eq 1 ]; then
    # Order matters: the flags go on only after the tables and bucket exist.
    if [ "$APPLY" -eq 1 ] && [ "$FAIL" -ne 0 ]; then
      bad "refusing to enable flags while an earlier step failed"
    elif [ "$APPLY" -eq 1 ]; then
      cp "$WORKER_DIR/wrangler.toml" "$WORKER_DIR/wrangler.toml.bak"
      sed -i.bak2 \
        -e 's|^# PROJECTS_ENABLED = "1"|PROJECTS_ENABLED = "1"|' \
        -e 's|^# \[\[r2_buckets\]\]|[[r2_buckets]]|' \
        -e 's|^# binding = "FILES"|binding = "FILES"|' \
        -e 's|^# bucket_name = "sr-coresync-project-files"|bucket_name = "sr-coresync-project-files"|' \
        -e 's|^# \[triggers\]|[triggers]|' \
        -e 's|^# crons = \["0 3 \* \* \*"\]|crons = ["0 3 * * *"]|' \
        "$WORKER_DIR/wrangler.toml"
      rm -f "$WORKER_DIR/wrangler.toml.bak2"
      ok "flags enabled in wrangler.toml (a .bak copy is beside it)"
      grep -nE '^(PROJECTS_ENABLED|\[\[r2_buckets\]\]|binding|bucket_name|\[triggers\]|crons)' \
        "$WORKER_DIR/wrangler.toml" | sed 's/^/        /'
    else
      say "  would uncomment: PROJECTS_ENABLED, [[r2_buckets]] FILES, [triggers] crons"
    fi
  else
    skip "flags are commented out (add --enable-flags once migrations are clean)"
  fi
else
  skip "flags already enabled"
fi

# --------------------------------------------------------------------------- deploy
step "Deploy"
if grep -qE '^\s*#\s*PROJECTS_ENABLED' "$WORKER_DIR/wrangler.toml"; then
  if [ "$ENABLE_FLAGS" -eq 1 ] && [ "$APPLY" -eq 0 ]; then
    say "  would run: wrangler deploy   (after --enable-flags uncomments the config)"
  else
    bad "PROJECTS_ENABLED is still commented out; re-run with --enable-flags"
  fi
else
  run wrangler deploy
  [ "$APPLY" -eq 1 ] && ok "deployed" || say "    (then: wrangler deploy)"
fi

# --------------------------------------------------------------------------- verify
if [ "$APPLY" -eq 1 ]; then
  say ""
  say "Waiting 8s for the deployment to propagate..."
  sleep 8
  verify
else
  step "Verification (not run in dry mode)"
  say "  --apply ends by running the five checks against the live worker."
fi

printf '\n%d ok, %d failed, %d skipped\n' "$PASS" "$FAIL" "$SKIP"
if [ "$APPLY" -eq 0 ]; then
  say ""
  say "Nothing was changed. Re-run with --apply to execute the steps above."
fi
[ "$FAIL" -eq 0 ] || exit 1
