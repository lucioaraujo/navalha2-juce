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

package() {
    local format=$1 bundle=$2 binary=$3 name=$4 folder glibc header
    folder="$stage/$name"
    mkdir -p "$folder/licenses"
    cp -a -- "$release/$format/$bundle" "$folder/"
    cp -- "$root/LICENSE" "$root/LICENSE-AGPLv3.txt" "$root/AUTHORS.md" \
        "$root/CONTRIBUTORS.md" "$folder/licenses/"
    cp -- "$juce/LICENSE.md" "$folder/licenses/JUCE-LICENSE.md"
    local codecs="$juce/modules/juce_audio_formats/codecs"
    cp -- "$codecs/flac/Flac Licence.txt" "$folder/licenses/"
    if [[ -f "$codecs/oggvorbis/Ogg Vorbis Licence.txt" ]]; then
        cp -- "$codecs/oggvorbis/Ogg Vorbis Licence.txt" "$folder/licenses/"
    else
        cp -- "$codecs/ogg/COPYING" "$folder/licenses/Ogg-COPYING.txt"
        cp -- "$codecs/vorbis/COPYING" "$folder/licenses/Vorbis-COPYING.txt"
    fi
    if [[ -d "$codecs/opus" ]]; then
        cp -- "$codecs/opus/opus/COPYING" "$folder/licenses/Opus-COPYING.txt"
        cp -- "$codecs/opus/opusfile/COPYING" "$folder/licenses/Opusfile-COPYING.txt"
        cp -- "$codecs/opus/libopusenc/COPYING" "$folder/licenses/Libopusenc-COPYING.txt"
    fi
    local webp="$juce/modules/juce_graphics/image_formats/libwebp"
    if [[ -d "$webp" ]]; then
        cp -- "$webp/COPYING" "$folder/licenses/WebP-COPYING.txt"
        cp -- "$webp/PATENTS" "$folder/licenses/WebP-PATENTS.txt"
    fi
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
        printf 'This is a local evaluation build. The module requires glibc %s or newer.\n\n' "$glibc"
        if [[ $format == VST3 ]]; then
            printf 'Copy the entire %s directory to ~/.vst3/ and rescan in your host.\n' "$bundle"
        else
            printf 'Copy the entire %s directory to ~/.lv2/ and rescan in your host.\n' "$bundle"
        fi
        printf 'Open Navalha 2, select a folder and load files into Source A and B.\n'
        printf 'Select PLAY on the instrument. Connect the host master to your output.\n'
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
