#!/bin/sh
set -eu

export CLOUDFLARE_ACCOUNT_ID=fde4580dde4de1411f92cff1b6c60c82
version=$(cargo xtask verify-download)
filename="Groundstation-$version.dmg"
VITE_RELEASE_VERSION="$version" pnpm run build
wrangler r2 object put "groundstation-downloads/$filename" --remote --file "../target/release/$filename" "$@"
printf '%s\n' "$version" > dist/latest.txt
wrangler deploy "$@"
