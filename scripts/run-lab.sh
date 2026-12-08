#!/usr/bin/env bash
# 한 앱을 세 모드(CSP 없음, Astro 내장 CSP, meta 태그 CSP)로 빌드하고 동작 시험을 돌린다.
# 쓰는 법: scripts/run-lab.sh <앱> [모드...]   (먼저 pnpm serve 를 띄워 둔다)
set -uo pipefail
app=$1; shift
modes=${*:-"plain astro astro-style meta"}
export ASTRO_TELEMETRY_DISABLED=1
for mode in $modes; do
  echo "===== $app / $mode"
  case $mode in
    plain) (cd apps/$app && pnpm build >/dev/null) ;;
    astro|astro-style) (cd apps/$app && CSP_MODE=$mode pnpm build >/dev/null) ;;
    meta)  (cd apps/$app && pnpm build >/dev/null) && node scripts/csp-meta.mjs $app ;;
  esac || { echo "빌드 실패"; continue; }
  node scripts/assemble.mjs >/dev/null 2>&1
  for br in ${BROWSERS:-chromium}; do
    echo "--- $br"
    BROWSER=$br node tests/lab.mjs $app $mode | grep -E "FAIL|실패|모두" | cut -c1-400
  done
done
