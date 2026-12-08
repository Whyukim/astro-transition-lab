#!/usr/bin/env bash
# 모바일 Lighthouse(기본 설정: 모바일 화면·느린 네트워크·CPU 4배 감속), 페이지마다 3번 재서 중앙값
# 먼저 pnpm build 와 pnpm serve 를 해 둔다. 결과: measurements/lighthouse/
set -uo pipefail
export CHROME_PATH="${CHROME_PATH:-$HOME/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing}"
mkdir -p measurements/lighthouse
for app in swup barba clientrouter; do
  for page in "" "study/event-loop/"; do
    name="$app-$( [ -z "$page" ] && echo main || echo post )"
    for i in 1 2 3; do
      pnpm exec lighthouse "http://localhost:4321/astro-transition-lab/$app/$page" --quiet --only-categories=performance \
        --output=json --output-path="measurements/lighthouse/$name-$i.json" --chrome-flags="--headless=new" >/dev/null 2>&1
    done
  done
done
node -e '
const fs=require("fs");const d="measurements/lighthouse/";const g={};
for(const f of fs.readdirSync(d).filter(f=>/-\d\.json$/.test(f))){const k=f.replace(/-\d\.json$/,"");const r=JSON.parse(fs.readFileSync(d+f));
 (g[k]??=[]).push({score:Math.round(r.categories.performance.score*100),lcp:r.audits["largest-contentful-paint"].numericValue,cls:r.audits["cumulative-layout-shift"].numericValue,tbt:r.audits["total-blocking-time"].numericValue});}
const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];const out={};
for(const[k,v]of Object.entries(g)){out[k]={runs:v.length,score:med(v.map(x=>x.score)),lcpMs:Math.round(med(v.map(x=>x.lcp))),cls:+med(v.map(x=>x.cls)).toFixed(3),tbtMs:Math.round(med(v.map(x=>x.tbt))),scores:v.map(x=>x.score)};}
fs.writeFileSync(d+"summary.json",JSON.stringify(out,null,2));console.table(out);'
