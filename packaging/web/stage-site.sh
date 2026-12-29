#!/usr/bin/env bash
set -euo pipefail

usage() {
    cat <<'USAGE'
Usage: packaging/web/stage-site.sh <web-build-dir> <site-dist-dir>
       packaging/web/stage-site.sh --check-only <web-build-dir>

Validate the browser app build and stage it under <site-dist-dir>/web.
The destination route must not exist yet; this avoids mixing stale assets.
--check-only validates required assets without copying them.
USAGE
}

if [[ ${1:-} == --help ]]; then
    usage
    exit 0
fi

check_only=false
if [[ $# -eq 2 && $1 == --check-only ]]; then
    check_only=true
    web_build_dir=$2
elif [[ $# -eq 2 ]]; then
    web_build_dir=$1
    site_dist_dir=$2
else
    usage >&2
    exit 2
fi

if [[ ! -d "$web_build_dir" ]]; then
    printf 'Web build directory does not exist: %s\n' "$web_build_dir" >&2
    exit 1
fi

required_files=(
    index.html
    style.css
    instrument.js
    localization.js
    tutorials.js
    audio-files.js
    waveform.js
    navalha-worklet.js
    project-worker.js
    master-worker.js
    learn-data.js
    navalha.wasm
    navalha-project.wasm
    navalha-master.wasm
    navalha2-app-icon.png
    navalha2-header.png
    LICENSE
    AUTHORS.md
    CONTRIBUTORS.md
)

for file in "${required_files[@]}"; do
    if [[ ! -s "$web_build_dir/$file" ]]; then
        printf 'Required web asset is missing or empty: %s\n' "$file" >&2
        exit 1
    fi
done

if compgen -G "$web_build_dir/*.part.wasm" >/dev/null; then
    printf 'Incomplete .part.wasm build artifact found in %s\n' "$web_build_dir" >&2
    exit 1
fi

if [[ $check_only == true ]]; then
    printf 'Validated %s required browser assets in %s\n' "${#required_files[@]}" "$web_build_dir"
    exit 0
fi

web_route="$site_dist_dir/web"
if [[ -e "$web_route" ]]; then
    printf 'Web route already exists; use a fresh site-dist directory: %s\n' "$web_route" >&2
    exit 1
fi

mkdir -p "$web_route"
cp -a "$web_build_dir"/. "$web_route"/

for file in "${required_files[@]}"; do
    if ! cmp -s "$web_build_dir/$file" "$web_route/$file"; then
        printf 'Staged asset differs from the build: %s\n' "$file" >&2
        exit 1
    fi
done

if ! grep -Fq 'href="web/"' "$site_dist_dir/index.html"; then
    printf 'English home page does not link to the staged browser app\n' >&2
    exit 1
fi
for locale in pt fr es; do
    page="$site_dist_dir/$locale/index.html"
    if ! grep -Fq 'href="../web/"' "$page"; then
        printf 'Localized home page does not link to the staged browser app: %s\n' "$locale" >&2
        exit 1
    fi
done

printf 'Staged %s required browser assets at %s\n' "${#required_files[@]}" "$web_route"
