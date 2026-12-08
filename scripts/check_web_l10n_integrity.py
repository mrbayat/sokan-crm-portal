#!/usr/bin/env python3
"""
Bilingual (fa-IR + en-US), Logical-CSS RTL & Calendar Integrity Gate for Web Projects (v2.2.0).
Works across Angular, Next.js, React, Vue, and Svelte repositories. Executed in Stages 5 & 7 to catch:
  1. Missing, empty, or placeholder-mismatched translation keys across locale JSON files (e.g. fa.json vs en.json).
  2. Forbidden physical CSS/Tailwind directional utilities (left/right, ml-/mr-/pl-/pr-/text-left/text-right)
     unless annotated with `physical-layout-justified`.
  3. Non-zero CSS `letter-spacing` on Persian text styles (breaks cursive joining) unless annotated `latin-only-style`.
  4. Direct `new Date().toLocaleDateString()` or hardcoded Gregorian date formatters bypassing `AppCalendarAdapter`.
  5. Hardcoded Persian strings inside UI templates/TSX/JSX outside i18n translation files.

Exit codes: 0 = PASS, 1 = FAIL
"""

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Set

PLACEHOLDER_RE = re.compile(r"\{\{?\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}?\}")

FORBIDDEN_CODE_PATTERNS = [
    (
        "PHYSICAL_TAILWIND_OR_CSS",
        re.compile(r"(?:\b(?:ml|mr|pl|pr|left|right)-[0-9a-z\[\]]+\b|\btext-(?:left|right)\b|\b(?:margin|padding|border)-(?:left|right)\s*:|\b(?:text-align|float)\s*:\s*(?:left|right)\b|(?:^|[;{\s])(?:left|right)\s*:\s*[^;{}]+)"),
        "Use logical CSS/Tailwind properties (ms-/me-/ps-/pe-/start-/end-/text-start/text-end or margin-inline-start/padding-inline-end) or annotate 'physical-layout-justified'.",
    ),
    (
        "NONZERO_PERSIAN_LETTER_SPACING",
        re.compile(r"(?:letter-spacing\s*:\s*(?!0(?:px|em|rem)?\b|normal\b)[0-9.-]+|\btracking-(?:tighter|tight|wide|wider|widest)\b)"),
        "Non-zero letter-spacing breaks Persian cursive letter joining. Keep letter-spacing: 0 / tracking-normal for Persian or annotate 'latin-only-style'.",
    ),
    (
        "RAW_LOCALE_DATE_FORMAT",
        re.compile(r"\.toLocaleDateString\s*\(\s*\)"),
        "Raw toLocaleDateString() without explicit calendar/locale adapter drifts across browsers. Route dates through AppCalendarAdapter (Jalali in fa-IR, Gregorian in en-US).",
    ),
]

HARDCODED_PERSIAN_UI_RE = re.compile(r""">\s*[^<>{}]*[\u0600-\u06FF][^<>{}]*\s*<|(?:placeholder|title|aria-label)\s*=\s*['"]([^'"]*[\u0600-\u06FF][^'"]*)['"]""")


def flatten_json(obj: Any, prefix: str = "") -> Dict[str, str]:
    out: Dict[str, str] = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            key = f"{prefix}.{k}" if prefix else str(k)
            if isinstance(v, dict):
                out.update(flatten_json(v, key))
            elif isinstance(v, str):
                out[key] = v
    return out


def check_i18n_json(i18n_dir: Path, blockers: List[Dict[str, Any]], warnings: List[Dict[str, Any]]) -> Dict[str, Any]:
    json_files = sorted(i18n_dir.glob("*.json")) if i18n_dir.is_dir() else []
    if len(json_files) < 2:
        warnings.append({"code": "FEWER_THAN_TWO_LOCALE_FILES", "path": str(i18n_dir), "message": f"Found {len(json_files)} JSON locale file(s) in {i18n_dir}; bilingual parity requires >=2 (e.g. fa.json & en.json)."})
        return {"locale_files": [p.name for p in json_files], "total_keys": 0}

    loaded: Dict[str, Dict[str, str]] = {}
    all_keys: Set[str] = set()
    for p in json_files:
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            blockers.append({"code": "INVALID_LOCALE_JSON", "file": str(p), "message": str(exc)})
            continue
        flat = flatten_json(data)
        loaded[p.name] = flat
        all_keys.update(flat.keys())

    for fname, keys_map in loaded.items():
        for k in sorted(all_keys):
            if k not in keys_map:
                blockers.append({"code": "MISSING_I18N_KEY", "file": fname, "key": k, "message": f"Key '{k}' is missing from {fname}."})
            elif not keys_map[k].strip():
                blockers.append({"code": "EMPTY_I18N_VALUE", "file": fname, "key": k, "message": f"Key '{k}' has an empty value in {fname}."})

    names = sorted(loaded.keys())
    if len(names) >= 2:
        base_name, base_map = names[0], loaded[names[0]]
        for other_name in names[1:]:
            other_map = loaded[other_name]
            for k in sorted(all_keys):
                if k in base_map and k in other_map:
                    ph_a = set(PLACEHOLDER_RE.findall(base_map[k]))
                    ph_b = set(PLACEHOLDER_RE.findall(other_map[k]))
                    if ph_a != ph_b:
                        blockers.append({
                            "code": "I18N_PLACEHOLDER_MISMATCH",
                            "key": k,
                            "message": f"Placeholders differ for '{k}': {base_name}={sorted(ph_a)} vs {other_name}={sorted(ph_b)}.",
                        })

    return {"locale_files": names, "total_keys": len(all_keys)}


def scan_web_src(src_dir: Path, blockers: List[Dict[str, Any]], warnings: List[Dict[str, Any]]) -> Dict[str, Any]:
    scanned = 0
    if not src_dir.is_dir():
        warnings.append({"code": "SRC_DIR_NOT_FOUND", "path": str(src_dir), "message": f"Source directory '{src_dir}' not found."})
        return {"files_scanned": 0}

    exts = {".ts", ".tsx", ".js", ".jsx", ".html", ".css", ".scss", ".vue", ".svelte"}
    for fpath in sorted(src_dir.rglob("*")):
        if not fpath.is_file() or fpath.suffix.lower() not in exts:
            continue
        rel = str(fpath.relative_to(src_dir))
        low = rel.lower()
        if any(skip in low for skip in ("node_modules", ".spec.", ".test.", "i18n/", "locales/", "messages/", "calendar-adapter", "calendar_adapter")):
            continue
        scanned += 1
        lines = fpath.read_text(encoding="utf-8", errors="replace").splitlines()
        for idx, line in enumerate(lines, 1):
            stripped = line.strip()
            if stripped.startswith("//") or stripped.startswith("/*") or stripped.startswith("*"):
                continue
            for code, pat, msg in FORBIDDEN_CODE_PATTERNS:
                if pat.search(line):
                    if code == "PHYSICAL_TAILWIND_OR_CSS" and "physical-layout-justified" in line:
                        continue
                    if code == "NONZERO_PERSIAN_LETTER_SPACING" and "latin-only-style" in line:
                        continue
                    blockers.append({"code": code, "file": f"{src_dir.name}/{rel}", "line": idx, "snippet": stripped[:140], "message": msg})
            if fpath.suffix.lower() in {".html", ".tsx", ".jsx", ".vue", ".svelte"}:
                if HARDCODED_PERSIAN_UI_RE.search(line) and "l10n-exempt" not in line:
                    blockers.append({
                        "code": "HARDCODED_PERSIAN_UI_TEXT",
                        "file": f"{src_dir.name}/{rel}",
                        "line": idx,
                        "snippet": stripped[:140],
                        "message": "Hardcoded Persian UI text detected outside i18n files. Move to locale JSON and render via translation pipe/hook.",
                    })
    return {"files_scanned": scanned}



def _emit_json_report(payload, out_path, summary_only, compact_keys=None):
    if out_path:
        op = Path(out_path)
        op.parent.mkdir(parents=True, exist_ok=True)
        op.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if not summary_only:
        print(json.dumps(payload, indent=2, ensure_ascii=False))
        return
    compact = {}
    keys = compact_keys or [
        "tool", "probe", "phase", "verdict", "combined_verdict",
        "exit_code", "combined_exit_code", "blocker_count",
        "blocked_gate_count", "warning_count",
        "recommended_re_mode", "recommended_web_re_mode",
    ]
    for k in keys:
        if k in payload:
            compact[k] = payload[k]
    for list_key in ("blockers", "blocked_gates"):
        if isinstance(payload.get(list_key), list):
            items = payload[list_key]
            compact[f"{list_key}_count"] = len(items)
            if items:
                compact[f"{list_key}_sample"] = items[:10]
    if isinstance(payload.get("warnings"), list):
        compact["warnings_count"] = len(payload["warnings"])
    if isinstance(payload.get("golden_corpus_gate"), dict):
        gc = payload["golden_corpus_gate"]
        compact["golden_corpus_verdict"] = gc.get("verdict")
        compact["golden_corpus_exit_code"] = gc.get("exit_code")
        gc_b = gc.get("blockers") or []
        if gc_b:
            compact["golden_blockers_sample"] = gc_b[:10]
    if out_path:
        compact["full_report_artifact"] = out_path
    print(json.dumps(compact, indent=2, ensure_ascii=False))


def main() -> int:
    parser = argparse.ArgumentParser(description="Web Bilingual, Logical-CSS RTL & Calendar Integrity Gate (v2.2.0)")
    parser.add_argument("--project-root", default=".", help="Web project root")
    parser.add_argument("--i18n-dir", default="src/i18n", help="Relative path to locale JSON files (default: src/i18n)")
    parser.add_argument("--src-dir", default="src", help="Relative path to frontend source directory (default: src)")
    parser.add_argument("--require-bilingual", action="store_true", help="Fail if fewer than 2 locale JSON files exist")
    parser.add_argument("--out", help="Write full verbatim JSON report to this disk artifact path")
    parser.add_argument("--summary", action="store_true", help="Print compact summary JSON to stdout while preserving exact exit code (pair with --out)")
    parser.add_argument("--locales", default="en,fa", help="Comma-separated required locale codes for --require-bilingual (default: en,fa)")
    args = parser.parse_args()

    root = Path(args.project_root).resolve()
    blockers: List[Dict[str, Any]] = []
    warnings: List[Dict[str, Any]] = []

    i18n_stats = check_i18n_json(root / args.i18n_dir, blockers, warnings)
    if args.require_bilingual:
        req_locs = [x.strip().lower() for x in args.locales.split(",") if x.strip()]
        found_jsons = [f.lower() for f in i18n_stats.get("locale_files", [])]
        missing_locs = [loc for loc in req_locs if not any(re.search(rf"(?:^|[_-]){re.escape(loc)}\.json$", fn) for fn in found_jsons)]
        if len(found_jsons) < max(2, len(req_locs)) or missing_locs:
            blockers.append({"code": "BILINGUAL_LOCALES_REQUIRED", "missing_locales": missing_locs, "message": f"Expected locale JSON files for {req_locs} in {args.i18n_dir}, found {i18n_stats.get('locale_files', [])} (missing: {missing_locs})."})
    src_stats = scan_web_src(root / args.src_dir, blockers, warnings)

    verdict = "PASS" if not blockers else "FAIL"
    payload = {
        "tool": "check_web_l10n_integrity.py",
        "version": "2.5.0",
        "verdict": verdict,
        "blocker_count": len(blockers),
        "warning_count": len(warnings),
        "i18n_stats": i18n_stats,
        "src_stats": src_stats,
        "blockers": blockers,
        "warnings": warnings,
    }
    _emit_json_report(payload, args.out, args.summary)
    return 0 if verdict == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
