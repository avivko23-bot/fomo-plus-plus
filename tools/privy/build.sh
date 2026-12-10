#!/usr/bin/env bash
# Rebuild the Privy bridge into terminal/js/auth/. Needs node 18+.
#   cd tools/privy && npm i && ./build.sh
set -e
cd "$(dirname "$0")"
rm -rf ../../terminal/js/auth
npx esbuild auth.jsx --bundle --minify --format=esm --splitting --platform=browser --target=es2020 \
  --define:process.env.NODE_ENV='"production"' --define:global=globalThis --jsx=automatic \
  --entry-names=[name] --chunk-names=c-[hash] --outdir=../../terminal/js/auth --legal-comments=none
du -sh ../../terminal/js/auth
