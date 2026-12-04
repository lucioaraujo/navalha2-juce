#!/usr/bin/env bash
# Package the existing Linux x86-64 Release bundles for local evaluation.
set -euo pipefail

if [[ $# < 2 || $# > 3 ]]; then
    echo "Usage: bash packaging/linux/empacotar-plugins.sh BUILD_DIR OUTPUT_DIR [MAX_GLIBC]" >&2
    exit 2
fi

root=$(cd "$(dirname "$0")/../.." && pwd -P)
build=$(cd "$1" && pwd -P)
version=$(sed -n 's/^CMAKE_PROJECT_VERSION:STATIC=//p' "$build/CMakeCache.txt")
juce=$(sed -n 's/^NAVALHA_JUCE_PATH:PATH=//p' "$build/CMakeCache.txt")
max_glibc=${3:-}
release="$build/src/app/Navalha2Plugin_artefacts/Release"
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ -z $max_glibc || $max_glibc =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]]

vst3='Navalha 2.vst3'
lv2='Navalha 2.lv2'
vst3_binary="Contents/x86_64-linux/Navalha 2.so"
lv2_binary='libNavalha 2.so'
[[ -f "$release/VST3/$vst3/$vst3_binary" ]]
[[ -f "$release/VST3/$vst3/Contents/Resources/moduleinfo.json" ]]
[[ -f "$release/LV2/$lv2/$lv2_binary" ]]
[[ -f "$release/LV2/$lv2/manifest.ttl" ]]
[[ -f "$release/LV2/$lv2/dsp.ttl" ]]
[[ -f "$release/LV2/$lv2/ui.ttl" ]]

prefix="navalha2-$version-preview-linux-x86_64"
mkdir -p "$2"
out=$(cd "$2" && pwd -P)
for file in "$prefix-vst3.tar.gz" "$prefix-lv2.tar.gz" SHA256SUMS; do
    if [[ -e "$out/$file" || -L "$out/$file" ]]; then
        echo "Output already exists: $out/$file" >&2
        exit 1
    fi
done

stage=$(mktemp -d "$out/.navalha2.XXXXXX")
trap 'rm -rf -- "$stage"' EXIT

copy_juce_notices() {
    local format=$1 licenses=$2
    local codecs="$juce/modules/juce_audio_formats/codecs"
    local graphics="$juce/modules/juce_graphics"
    local sdk="$juce/modules/juce_audio_processors_headless/format_types"
    cp -- "$juce/LICENSE.md" "$licenses/JUCE-LICENSE.md"
    cp -- "$juce/modules/juce_core/zip/zlib/LICENSE" "$licenses/zlib-LICENSE.txt"
    cp -- "$graphics/fonts/harfbuzz/COPYING" "$licenses/HarfBuzz-COPYING.txt"
    cp -- "$graphics/unicode/sheenbidi/LICENSE" "$licenses/SheenBidi-LICENSE.txt"
    cp -- "$graphics/image_formats/jpglib/README" "$licenses/IJG-README.txt"
    cp -- "$graphics/image_formats/pnglib/LICENSE" "$licenses/libpng-LICENSE.txt"
    if [[ $format == VST3 ]]; then
        cp -- "$sdk/VST3_SDK/LICENSE.txt" "$licenses/VST3-SDK-LICENSE.txt"
    else
        cp -- "$sdk/LV2_SDK/lv2/COPYING" "$licenses/LV2-COPYING.txt"
    fi
    cp -- "$codecs/flac/Flac Licence.txt" "$licenses/"
    if [[ -f "$codecs/oggvorbis/Ogg Vorbis Licence.txt" ]]; then
        cp -- "$codecs/oggvorbis/Ogg Vorbis Licence.txt" "$licenses/"
    else
        cp -- "$codecs/ogg/COPYING" "$licenses/Ogg-COPYING.txt"
        cp -- "$codecs/vorbis/COPYING" "$licenses/Vorbis-COPYING.txt"
    fi
    if [[ -d "$codecs/opus" ]]; then
        cp -- "$codecs/opus/opus/COPYING" "$licenses/Opus-COPYING.txt"
        cp -- "$codecs/opus/opusfile/COPYING" "$licenses/Opusfile-COPYING.txt"
        cp -- "$codecs/opus/libopusenc/COPYING" "$licenses/Libopusenc-COPYING.txt"
    fi
    local mp3="$codecs/juce_MP3AudioFormat.cpp"
    if grep -Fq 'IMPORTANT DISCLAIMER:' "$mp3"; then
        sed -n '/IMPORTANT DISCLAIMER:/,/^[[:space:]]*\*\//{ /^[[:space:]]*\*\//d; p; }' \
            "$mp3" > "$licenses/JUCE-MP3-NOTICE.txt"
    fi
    local webp="$graphics/image_formats/libwebp"
    if [[ -d "$webp" ]]; then
        cp -- "$webp/COPYING" "$licenses/WebP-COPYING.txt"
        cp -- "$webp/PATENTS" "$licenses/WebP-PATENTS.txt"
    fi
}

package() {
    local format=$1 bundle=$2 binary=$3 name=$4 folder glibc header
    folder="$stage/$name"
    mkdir -p "$folder/licenses"
    cp -a -- "$release/$format/$bundle" "$folder/"
    cp -- "$root/LICENSE" "$root/LICENSE-AGPLv3.txt" "$root/AUTHORS.md" \
        "$root/CONTRIBUTORS.md" "$folder/licenses/"
    copy_juce_notices "$format" "$folder/licenses"
    header=$(LC_ALL=C readelf --file-header "$folder/$bundle/$binary")
    if [[ $header != *'Advanced Micro Devices X86-64'* ]]; then
        echo "$bundle is not an x86-64 ELF module" >&2
        return 1
    fi
    glibc=$(readelf --dyn-syms --wide "$folder/$bundle/$binary" \
        | sed -nE 's/.*@GLIBC_([0-9.]+).*/\1/p' | sort -Vu | tail -n 1)
    test -n "$glibc"
    if [[ -n $max_glibc && $(printf '%s\n' "$glibc" "$max_glibc" | sort -V | tail -n 1) != "$max_glibc" ]]; then
        echo "$bundle requires glibc $glibc, above the requested $max_glibc ceiling" >&2
        return 1
    fi
    {
        printf 'Navalha 2 %s preview · %s · Linux x86-64\n\n' "$version" "$format"
        printf 'This preview requires glibc %s or newer.\n\n' "$glibc"
        if [[ $format == VST3 ]]; then
            printf 'Copy the entire %s directory to ~/.vst3/ and rescan in your host.\n' "$bundle"
        else
            printf 'Copy the entire %s directory to ~/.lv2/ and rescan in your host.\n' "$bundle"
            printf 'LV2 requires boundedBlockLength. Ardour 8.4 was tested. For Ardour 6.9, use VST3.\n'
        fi
        printf 'Open Navalha 2, select a folder and load files into Source A and B.\n'
        printf 'Choose a pattern that uses the loaded sources and select PLAY.\n'
        printf 'Connect the host master to your stereo output and save the host session.\n'
        printf 'Supported sources: WAV, AIFF, FLAC, Ogg Vorbis and MP3.\n'
    } > "$folder/README.txt"
    tar -C "$stage" --owner=0 --group=0 -czf "$stage/$name.tar.gz" "$name"
}

package VST3 "$vst3" "$vst3_binary" "$prefix-vst3"
package LV2 "$lv2" "$lv2_binary" "$prefix-lv2"
(cd "$stage" && sha256sum -- "$prefix-vst3.tar.gz" "$prefix-lv2.tar.gz" > SHA256SUMS)
for file in "$prefix-vst3.tar.gz" "$prefix-lv2.tar.gz" SHA256SUMS; do
    ln -- "$stage/$file" "$out/$file"
done
