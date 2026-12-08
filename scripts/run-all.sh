#!/usr/bin/env bash
# 세 후보 × 네 모드(Chromium) + CSP 없음 모드는 Firefox·WebKit까지
set -uo pipefail
for app in swup barba clientrouter; do
  BROWSERS="chromium firefox webkit" scripts/run-lab.sh $app plain
  scripts/run-lab.sh $app astro astro-style meta
done
