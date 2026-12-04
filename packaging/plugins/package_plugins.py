#!/usr/bin/env python3
"""Package JUCE VST3/AU bundles for Windows and macOS previews."""

from __future__ import annotations

import argparse
import hashlib
import gzip
from pathlib import Path
import platform
import shutil
import subprocess
import tempfile
import zipfile


def copy_juce_notices(juce: Path, fmt: str, licenses: Path) -> None:
    codecs = juce / "modules/juce_audio_formats/codecs"
    graphics = juce / "modules/juce_graphics"
    sdk = juce / "modules/juce_audio_processors_headless/format_types"
    shutil.copy2(juce / "LICENSE.md", licenses / "JUCE-LICENSE.md")
    shutil.copy2(juce / "modules/juce_core/zip/zlib/LICENSE", licenses / "zlib-LICENSE.txt")
    shutil.copy2(graphics / "fonts/harfbuzz/COPYING", licenses / "HarfBuzz-COPYING.txt")
    shutil.copy2(graphics / "unicode/sheenbidi/LICENSE", licenses / "SheenBidi-LICENSE.txt")
    shutil.copy2(graphics / "image_formats/jpglib/README", licenses / "IJG-README.txt")
    shutil.copy2(graphics / "image_formats/pnglib/LICENSE", licenses / "libpng-LICENSE.txt")
    if fmt == "VST3":
        shutil.copy2(sdk / "VST3_SDK/LICENSE.txt", licenses / "VST3-SDK-LICENSE.txt")
    shutil.copy2(codecs / "flac/Flac Licence.txt", licenses)
    ogg_license = codecs / "oggvorbis/Ogg Vorbis Licence.txt"
    if ogg_license.is_file():
        shutil.copy2(ogg_license, licenses)
    else:
        shutil.copy2(codecs / "ogg/COPYING", licenses / "Ogg-COPYING.txt")
        shutil.copy2(codecs / "vorbis/COPYING", licenses / "Vorbis-COPYING.txt")
    for folder, filename in (
        ("opus/opus", "Opus-COPYING.txt"),
        ("opus/opusfile", "Opusfile-COPYING.txt"),
        ("opus/libopusenc", "Libopusenc-COPYING.txt"),
    ):
        source = codecs / folder / "COPYING"
        if source.is_file():
            shutil.copy2(source, licenses / filename)
    mp3_notice = codecs / "juce_MP3AudioFormat.cpp"
    notice = mp3_notice.read_text(encoding="utf-8")
    marker = "IMPORTANT DISCLAIMER:"
    if marker in notice:
        start = notice.index(marker)
        end = notice.find("*/", start)
        if end >= 0:
            (licenses / "JUCE-MP3-NOTICE.txt").write_text(
                notice[start:end].replace("\n * ", "\n").strip() + "\n",
                encoding="utf-8",
            )
    for folder, filenames in (
        ("image_formats/libwebp", ("COPYING", "PATENTS")),
    ):
        for filename in filenames:
            source = graphics / folder / filename
            if source.is_file():
                shutil.copy2(source, licenses / f"WebP-{filename}")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def archive_git_sources(repository: Path, prefix: str, destination: Path) -> str:
    commit = subprocess.run(
        ["git", "rev-parse", "HEAD"], cwd=repository, check=True,
        capture_output=True, text=True,
    ).stdout.strip()
    payload = subprocess.run(
        ["git", "archive", "--format=tar", f"--prefix={prefix}/", "HEAD"],
        cwd=repository, check=True, capture_output=True,
    ).stdout
    with destination.open("wb") as raw:
        with gzip.GzipFile(filename="", mode="wb", fileobj=raw, mtime=0) as compressed:
            compressed.write(payload)
    return commit


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build-dir", required=True, type=Path)
    parser.add_argument("--juce-dir", required=True, type=Path)
    parser.add_argument("--platform", required=True, choices=("windows-x64", "macos-universal"))
    parser.add_argument("--formats", nargs="+", required=True, choices=("VST3", "AU"))
    parser.add_argument("--output-dir", required=True, type=Path)
    args = parser.parse_args()

    build = args.build_dir.resolve()
    juce = args.juce_dir.resolve()
    out = args.output_dir.resolve()
    cache = build / "CMakeCache.txt"
    if not cache.is_file() or not (juce / "CMakeLists.txt").is_file():
        parser.error("build directory or JUCE checkout is missing")
    cache_text = cache.read_text(encoding="utf-8", errors="replace")
    version = next(
        (line.split("=", 1)[1] for line in cache_text.splitlines()
         if line.startswith("CMAKE_PROJECT_VERSION:STATIC=")),
        "",
    )
    if not version or any(char not in "0123456789." for char in version):
        parser.error("could not read a valid project version from CMakeCache.txt")
    release = build / "src/app/Navalha2Plugin_artefacts/Release"
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        parser.error("output directory must be empty")
    stage = Path(tempfile.mkdtemp(prefix="navalha2-plugin-", dir=out))
    archives: list[Path] = []
    try:
        for fmt in dict.fromkeys(args.formats):
            extension = ".vst3" if fmt == "VST3" else ".component"
            bundle = Path(f"Navalha 2{extension}")
            source = release / fmt / bundle
            if not source.is_dir() or not any(path.is_file() for path in source.rglob("*")):
                raise SystemExit(f"missing or empty {fmt} bundle: {source}")
            package_name = f"navalha2-{version}-preview-{args.platform}-{fmt.lower()}"
            folder = stage / package_name
            folder.mkdir()
            shutil.copytree(source, folder / bundle)
            licenses = folder / "licenses"
            licenses.mkdir()
            project = Path(__file__).resolve().parents[2]
            for name in ("LICENSE", "LICENSE-AGPLv3.txt", "AUTHORS.md", "CONTRIBUTORS.md"):
                shutil.copy2(project / name, licenses / name)
            copy_juce_notices(juce, fmt, licenses)
            if args.platform == "windows-x64":
                install_path = r"C:\Program Files\Common Files\VST3"
                host_note = "Windows VST3 hosts scan the system VST3 folder after restart/rescan."
            elif fmt == "VST3":
                install_path = "~/Library/Audio/Plug-Ins/VST3/"
                host_note = "Restart or rescan the VST3 host after copying the whole bundle."
            else:
                install_path = "~/Library/Audio/Plug-Ins/Components/"
                host_note = "Restart or rescan the Audio Unit host after copying the whole bundle."
            (folder / "README.txt").write_text(
                f"Navalha 2 {version} preview - {fmt} - {args.platform}\n\n"
                f"Copy the complete {bundle} bundle to:\n{install_path}\n\n"
                f"{host_note}\n"
                "Open the plugin, load audio into Source A and Source B, choose a pattern, and press PLAY.\n"
                "Save the host session to preserve both sources.\n"
                "Supported source audio: WAV, AIFF, FLAC, Ogg Vorbis, and MP3.\n",
                encoding="utf-8",
            )
            archive = out / f"{package_name}.zip"
            if archive.exists():
                raise SystemExit(f"refusing to overwrite existing archive: {archive}")
            with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as zf:
                for path in sorted(folder.rglob("*")):
                    if path.is_file():
                        zf.write(path, path.relative_to(folder.parent))
            archives.append(archive)
        project = Path(__file__).resolve().parents[2]
        project_commit = archive_git_sources(project, "navalha2", out / "navalha2-source.tar.gz")
        juce_commit = archive_git_sources(juce, "JUCE-9.0.3", out / "juce-9.0.3-source.tar.gz")
        (out / "build-info.txt").write_text(
            f"Navalha 2 version: {version}\n"
            f"Navalha 2 source commit: {project_commit}\n"
            f"JUCE source commit: {juce_commit}\n"
            f"Target platform: {args.platform}\n"
            f"Formats: {', '.join(dict.fromkeys(args.formats))}\n"
            f"Build runner: {platform.platform()}\n",
            encoding="utf-8",
        )
        archives.extend((out / "navalha2-source.tar.gz", out / "juce-9.0.3-source.tar.gz", out / "build-info.txt"))
        sums = out / "SHA256SUMS"
        sums.write_text(
            "".join(f"{sha256(path)}  {path.name}\n" for path in archives),
            encoding="ascii",
        )
        for archive in archives:
            print(f"{archive.name} {archive.stat().st_size} bytes")
        print(f"SHA256SUMS {sha256(sums)}")
    finally:
        shutil.rmtree(stage)


if __name__ == "__main__":
    main()
