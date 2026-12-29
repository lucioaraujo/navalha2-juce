#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
output="$root/.local-build/web"
if [[ -n ${EMSDK_DIR:-} ]]; then
    source "$EMSDK_DIR/emsdk_env.sh" >/dev/null
fi
command -v em++ >/dev/null || {
    echo "Activate Emscripten 4.0.10 or set EMSDK_DIR." >&2
    exit 1
}

mkdir -p "$output"
python3 "$root/apps/web/generate-learn-data.py" "$output/learn-data.js"
core=(AlbumProject AssistedPerformer AssistedRng AudioEngine ControlTrace
      FormDirector FragmentGesture HeritagePitch Json LookaheadLimiter
      MasteringAlbum OutputStage PatternTransform PortableArchive PortablePath
      ProjectJson ProjectState Sequencer SessionModel SlicePlayer StereoMixer
      TruePeakDetector)
sources=()
for unit in "${core[@]}"; do
    sources+=("$root/src/core/$unit.cpp")
done

EMCC_CORES=1 em++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -Werror \
    -I"$root/src" -fwasm-exceptions -sSTANDALONE_WASM -sFILESYSTEM=0 --no-entry \
    -sINITIAL_MEMORY=134217728 -sSTACK_SIZE=2097152 \
    "$root/apps/web/NavalhaWeb.cpp" "${sources[@]}" -o "$output/navalha.part.wasm"
mv -- "$output/navalha.part.wasm" "$output/navalha.wasm"

codec=(AlbumProject AssistedRng AssistedPerformer ControlTrace FormDirector Json MasteringAlbum
       LegacyFormat PatternTransform PortableArchive PortablePath ProjectJson Sequencer
       SessionModel)
sources=()
for unit in "${codec[@]}"; do
    sources+=("$root/src/core/$unit.cpp")
done
EMCC_CORES=1 em++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -Werror \
    -I"$root/src" -fwasm-exceptions -sSTANDALONE_WASM -sFILESYSTEM=0 --no-entry \
    -sINITIAL_MEMORY=16777216 -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=268435456 \
    -sSTACK_SIZE=4194304 "$root/apps/web/NavalhaProject.cpp" "${sources[@]}" \
    -o "$output/navalha-project.part.wasm"
mv -- "$output/navalha-project.part.wasm" "$output/navalha-project.wasm"

EMCC_CORES=1 em++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -Werror \
    -I"$root/src" -fwasm-exceptions -sSTANDALONE_WASM -sFILESYSTEM=0 --no-entry \
    -sINITIAL_MEMORY=67108864 -sSTACK_SIZE=4194304 \
    -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=268435456 \
    "$root/apps/web/NavalhaMaster.cpp" \
    "$root/src/core/MasteringAnalysis.cpp" \
    "$root/src/core/MasteringProcessor.cpp" \
    "$root/src/core/LookaheadLimiter.cpp" \
    "$root/src/core/SlicePlayer.cpp" \
    "$root/src/core/TruePeakDetector.cpp" \
    "$root/src/core/WavMetadataRewriter.cpp" \
    "$root/src/core/WavStreamWriter.cpp" \
    -o "$output/navalha-master.part.wasm"
mv -- "$output/navalha-master.part.wasm" "$output/navalha-master.wasm"

cp -- "$root"/apps/web/{index.html,instrument.js,localization.js,tutorials.js,audio-files.js,waveform.js,navalha-worklet.js,project-worker.js,master-worker.js,style.css} "$output/"
cp -- "$root"/docs/site/assets/{navalha2-app-icon.png,navalha2-header.png} "$output/"
cp -- "$root"/{LICENSE,AUTHORS.md,CONTRIBUTORS.md} "$output/"
printf 'Navalha Web: %s\n' "$output"
