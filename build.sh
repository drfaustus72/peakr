#!/bin/sh
# Builds public/index.html from src/peakr.html (the same page also runs as a Claude artifact).
cd "$(dirname "$0")"
{ printf '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="icon" href="/peakr-icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/peakr-icon.png"><style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%%}[hidden]{display:none!important}</style></head><body>\n'; cat src/peakr.html; printf '\n</body></html>\n'; } > public/index.html
