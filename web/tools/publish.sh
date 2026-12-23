#!/bin/sh
# Builds the site from the committed source and publishes it: main holds the source, gh-pages the built files.
set -eu
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "commit first"; exit 1; }
npx tsc --noEmit && npx vitest run >/dev/null && npx vite build >/dev/null
sha=$(git rev-parse --short HEAD); remote=$(git remote get-url origin); out=$(mktemp -d)
git push -q origin main
git clone -q --depth 1 --branch gh-pages "$remote" "$out"
git -C "$out" rm -rq . && cp -R dist/. "$out/" && touch "$out/.nojekyll" && git -C "$out" add -A
git -C "$out" -c user.name="$(git log -1 --format=%an)" -c user.email="$(git log -1 --format=%ae)" commit -qm "Site built from $sha"
git -C "$out" push -q origin gh-pages
echo "published $sha"
