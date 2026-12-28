#!/usr/bin/env python3
"""Build a compact Traditional Chinese + Jyutping dictionary for the app."""

from __future__ import annotations

import json
import re
from pathlib import Path

SRC = Path("/tmp/canto-data")
OUT = Path("/agent/repos/Nikhil-Thapa/public/dict.json")

ENTRY_RE = re.compile(
    r"^(\S+)\s+(\S+)\s+\[([^\]]*)\]\s+(?:\{([^}]*)\}\s+)?/(.*)/\s*$"
)
READ_RE = re.compile(r"^(\S+)\s+(\S+)\s+\[([^\]]*)\]\s+\{([^}]*)\}\s*$")

SKIP_DEF = re.compile(
    r"^(CL:|see |see also |variant of |old variant of |also written |used in |surname |also pr\.)",
    re.I,
)
NOISE_DEF = re.compile(
    r"(KangXi radical|classifier for|bound form|old variant|erhua|ethnic group)",
    re.I,
)


def strip_comment(line: str) -> str:
    if " # " in line:
        line = line.split(" # ", 1)[0].rstrip()
    return line


def clean_def(text: str) -> str:
    text = text.strip()
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s*\(CL:[^)]*\)", "", text)
    text = re.sub(r"\s*CL:[^/]*", "", text)
    text = re.sub(r"\s*M:\s*\S+", "", text)
    text = re.sub(r"\|[^[\]]+\[.*?\]", "", text)
    text = re.sub(r"\[.*?\]", "", text)
    text = re.sub(r"\(Mandarin equivalent:[^)]*\)", "", text)
    text = text.replace("()", "").strip(" ;,")
    return text


def keep_defs(raw: str) -> list[str]:
    parts = [clean_def(p) for p in raw.split("/") if clean_def(p)]
    kept: list[str] = []
    surnames: list[str] = []
    for part in parts:
        if part.lower().startswith("surname "):
            surnames.append(part)
            continue
        if SKIP_DEF.match(part) or NOISE_DEF.search(part):
            continue
        kept.append(part)
        if len(kept) >= 3:
            break
    if not kept:
        kept = [
            p
            for p in parts
            if not p.lower().startswith("surname ") and not NOISE_DEF.search(p)
        ][:2]
    return kept


def load_readings() -> dict[str, str]:
    readings: dict[str, str] = {}
    for line in (SRC / "canto-readings.txt").read_text(encoding="utf-8").splitlines():
        line = strip_comment(line)
        if not line or line.startswith("#"):
            continue
        m = READ_RE.match(line)
        if not m:
            continue
        trad, _simp, _py, jyut = m.groups()
        readings.setdefault(trad, jyut.strip())
    return readings


def add_entry(store: dict, trad: str, simp: str, jyut: str, defs: list[str], source: str) -> None:
    if not trad or not defs:
        return
    bucket = store.setdefault(trad, {"simp": simp, "senses": []})
    if simp and not bucket.get("simp"):
        bucket["simp"] = simp
    key = (jyut, tuple(defs))
    for existing in bucket["senses"]:
        if (existing["j"], tuple(existing["d"])) == key:
            return
    bucket["senses"].append({"j": jyut, "d": defs, "src": source})


def sense_rank(sense: dict) -> tuple:
    text = " ".join(sense["d"]).lower()
    canto_specific = 0 if "cantonese" in text else 1
    slang = 1 if text.startswith("(slang)") or text.startswith("(verb) to catch") else 0
    literary = 1 if "literary" in text or "classical" in text else 0
    src = 0 if sense["src"] == "cedict" else 1
    return (slang, literary, canto_specific, src)


def main() -> None:
    readings = load_readings()
    store: dict[str, dict] = {}
    simp_index: dict[str, str] = {}

    for line in (SRC / "cedict.txt").read_text(encoding="utf-8").splitlines():
        line = strip_comment(line)
        if not line or line.startswith("#"):
            continue
        m = ENTRY_RE.match(line)
        if not m:
            continue
        trad, simp, _py, _jy, raw_defs = m.groups()
        defs = keep_defs(raw_defs)
        add_entry(store, trad, simp, readings.get(trad, ""), defs, "cedict")
        if simp and simp != trad:
            simp_index.setdefault(simp, trad)

    for line in (SRC / "cccanto.txt").read_text(encoding="utf-8").splitlines():
        line = strip_comment(line)
        if not line or line.startswith("#"):
            continue
        m = ENTRY_RE.match(line)
        if not m:
            continue
        trad, simp, _py, jyut, raw_defs = m.groups()
        defs = keep_defs(raw_defs)
        add_entry(store, trad, simp, (jyut or "").strip(), defs, "canto")
        if simp and simp != trad:
            simp_index.setdefault(simp, trad)
        # Fill missing Jyutping on earlier senses.
        if jyut and trad in store:
            for sense in store[trad]["senses"]:
                if not sense["j"]:
                    sense["j"] = jyut.strip()

    words = {}
    for trad, bucket in store.items():
        senses = bucket["senses"]
        senses.sort(key=sense_rank)
        cleaned = []
        seen = set()
        jyut = readings.get(trad, "")
        if not jyut:
            for sense in senses:
                if sense["j"]:
                    jyut = sense["j"]
                    break
        for sense in senses:
            key = tuple(sense["d"])
            if key in seen:
                continue
            seen.add(key)
            cleaned.append(sense["d"])
            if len(cleaned) >= 2:
                break
        words[trad] = {"j": jyut, "d": cleaned[0] if cleaned else []}

    payload = {
        "meta": {
            "cedict": "CC-CEDICT, CC BY-SA 4.0, https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
            "canto": "CC-Canto and CC-CEDICT Cantonese readings, CC BY-SA 3.0, Pleco Inc.",
            "entries": len(words),
        },
        "simp": simp_index,
        "words": words,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {OUT} entries={len(words)} bytes={OUT.stat().st_size}")


if __name__ == "__main__":
    main()
