#!/usr/bin/env python3
"""Export JUCE contextual-help entries for the browser build."""

import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
source = (root / "src/app/UiHelp.h").read_text(encoding="utf-8")
pattern = re.compile(
    r'LearnEntry \{"([^\"]+)", \{([^{}]*)\},\s*\{([^{}]*)\}\}'
)
literal = re.compile(r'"(?:[^"\\]|\\.)*"')
entries = []
for key, title_text, body_text in pattern.findall(source):
    title = [json.loads(value) for value in literal.findall(title_text)]
    body = [json.loads(value) for value in literal.findall(body_text)]
    if len(title) != 4 or len(body) != 4:
        raise SystemExit(f"Invalid localized help entry: {key}")
    if key == "learn":
        body = [
            "When active, moving over or focusing a control explains it in this fixed LEARN panel.",
            "Quando ativo, passar ou focar um controle mostra sua explicação neste painel LEARN fixo.",
            "Lorsqu’il est actif, survoler ou focaliser un contrôle affiche son explication dans ce panneau LEARN fixe.",
            "Cuando está activo, pasar o enfocar un control muestra su explicación en este panel LEARN fijo.",
        ]
    entries.append({"key": key, "title": title, "body": body})

expected = source.count("LearnEntry {")
if len(entries) != expected:
    raise SystemExit(f"Parsed {len(entries)} of {expected} JUCE help entries")

output = Path(sys.argv[1])
output.write_text(
    "// Generated from src/app/UiHelp.h; do not edit by hand.\n"
    + "export const learnEntries = "
    + json.dumps(entries, ensure_ascii=False, separators=(",", ":"))
    + ";\n",
    encoding="utf-8",
)
