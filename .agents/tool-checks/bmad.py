#!/usr/bin/env python3
"""Modular Health Checker for BMAD Method v7.1+/v7.2+ (md-files v4.0.9)."""

from pathlib import Path
import re
import shutil
import subprocess
from typing import Any, Dict, List, Optional

TOOL_NAME = "bmad"
ALLOWED_RULE_KEYS = {
    "id", "name", "description", "match", "surface", "agent", "workflow",
    "append_instructions", "prepend_instructions", "enabled", "priority",
}
REQUIRED_ACTION_KEYS = {"append_instructions", "prepend_instructions"}
SURFACE_KEYS = {"agent", "workflow"}


def _find_customizable_skill(target_dir: Path) -> Optional[Path]:
    for root in (
        target_dir / ".agents" / "skills",
        target_dir / ".agent" / "skills",
        target_dir / ".grok" / "skills",
        target_dir / ".cursor" / "skills",
        target_dir / ".claude" / "skills",
        target_dir / ".cline" / "skills",
        Path.home() / ".grok" / "skills",
        Path.home() / ".cursor" / "skills",
    ):
        if root.is_dir():
            for cfg in sorted(root.glob("*/customize.toml")):
                return cfg.parent
    return None


def _has_skill(target_dir: Path, skill_id: str) -> bool:
    for root in (
        target_dir / ".agents" / "skills",
        target_dir / ".agent" / "skills",
        target_dir / ".grok" / "skills",
        target_dir / ".cursor" / "skills",
        target_dir / ".claude" / "skills",
        target_dir / ".cline" / "skills",
        Path.home() / ".grok" / "skills",
        Path.home() / ".cursor" / "skills",
    ):
        if (root / skill_id / "SKILL.md").is_file():
            return True
    return False


def _validate_rules_toml_fallback(txt: str) -> List[str]:
    """Regex-based fallback validator for Python < 3.11 (when stdlib `tomllib` is absent)."""
    issues: List[str] = []
    blocks = re.split(r"(?m)^\s*\[\[rules\]\]\s*$", txt)[1:]
    for idx, blk in enumerate(blocks, 1):
        # Split top-level rule keys from optional `[rules.agent]` / `[rules.workflow]` sub-table(s)
        parts = re.split(r"(?m)^\s*\[rules\.(agent|workflow)\]\s*$", blk)
        top_blk = parts[0]
        top_keys = set(re.findall(r"(?m)^\s*([A-Za-z0-9_-]+)\s*=", top_blk))
        unknown = sorted(top_keys - ALLOWED_RULE_KEYS)
        if unknown:
            issues.append(f"Rule #{idx} has unsupported key(s): {', '.join(unknown)}.")
        if "match" not in top_keys:
            issues.append(f"Rule #{idx} missing required `match = [...]`.")
        has_instr = bool(top_keys & REQUIRED_ACTION_KEYS)
        has_surface = False
        for i in range(1, len(parts) - 1, 2):
            sub_body = parts[i + 1]
            if re.search(r"(?m)^\s*[A-Za-z0-9_-]+\s*=", sub_body):
                has_surface = True
        if not has_instr and not has_surface:
            issues.append(f"Rule #{idx} must define `[rules.agent]`/`[rules.workflow]` or non-empty `append_instructions`/`prepend_instructions`.")
    return issues


def _validate_rules_toml(rules_file: Path) -> List[str]:
    issues: List[str] = []
    txt = rules_file.read_text(encoding="utf-8", errors="ignore")
    if re.search(r"(?m)^\s*\[rules\.(?!agent\b|workflow\b)[a-zA-Z0-9_-]+\]", txt):
        issues.append("Deprecated `[rules.<name>]` table detected; BMAD v7.1+ requires `[[rules]]` array-of-tables with `match = [...]`.")
    if not re.search(r"(?m)^\s*\[\[rules\]\]", txt):
        issues.append("Missing `[[rules]]` entry in `_bmad/custom/rules.toml`.")
        return issues

    try:
        import tomllib
        data = tomllib.loads(txt)
        rules_list = data.get("rules")
        if not isinstance(rules_list, list) or not rules_list:
            issues.append("TOML parsed, but `rules` must be a non-empty list of tables (`[[rules]]`).")
        else:
            for idx, entry in enumerate(rules_list):
                if not isinstance(entry, dict):
                    issues.append(f"Rule #{idx+1} is not a TOML table.")
                    continue
                unknown = sorted(set(entry.keys()) - ALLOWED_RULE_KEYS)
                if unknown:
                    issues.append(f"Rule #{idx+1} has unsupported key(s): {', '.join(unknown)}.")
                match_val = entry.get("match")
                if not isinstance(match_val, list) or not match_val or not all(isinstance(m, str) and m.strip() for m in match_val):
                    issues.append(f"Rule #{idx+1} must define non-empty string list `match = [...]`.")
                surface_val = entry.get("surface")
                if surface_val is not None and surface_val not in SURFACE_KEYS:
                    issues.append(f"Rule #{idx+1} has invalid `surface = {surface_val!r}`; expected `'agent'` or `'workflow'`.")
                has_instr = any(
                    isinstance(entry.get(k), list) and len(entry[k]) > 0 and all(isinstance(x, str) and x.strip() for x in entry[k])
                    for k in REQUIRED_ACTION_KEYS
                )
                has_surface = any(isinstance(entry.get(k), dict) and len(entry[k]) > 0 for k in SURFACE_KEYS)
                if not has_instr and not has_surface:
                    issues.append(f"Rule #{idx+1} must define `[rules.agent]`/`[rules.workflow]` or non-empty `append_instructions`/`prepend_instructions`.")
    except ModuleNotFoundError:
        issues.extend(_validate_rules_toml_fallback(txt))
    except Exception as exc:
        issues.append(f"Invalid TOML syntax: {exc}")
    return issues


def run_check(
    target_dir: Path,
    profile_cfg: Dict[str, Any],
    agent: str = "auto",
    strict: bool = False,
    setup_cmd: str = "./setup.sh",
) -> List[Dict[str, str]]:
    checks: List[Dict[str, str]] = []
    tool_cfg = profile_cfg.get("tools", {}).get("bmad", {})
    if not tool_cfg.get("enabled", True):
        return [{"id": "BMAD-V7", "status": "N/A", "title": "BMAD Method v7", "detail": "Disabled in active profile.", "fix": ""}]

    bmad_dir = target_dir / "_bmad"
    v7_cfg = bmad_dir / "config.toml"
    rules_toml = bmad_dir / "custom" / "rules.toml"

    if v7_cfg.is_file():
        checks.append({"id": "BMAD-V7", "status": "PASS", "title": "BMAD Method v7 (_bmad/config.toml)", "detail": "BMAD v7 configuration is present.", "fix": ""})
    elif bmad_dir.is_dir():
        checks.append({
            "id": "BMAD-V7",
            "status": "BLOCKER" if strict else "WARNING",
            "title": "Legacy BMAD v6 layout detected (`_bmad/config.toml` missing)",
            "detail": "md-files v4 targets BMAD Method v7.1+/v7.2+ (Ticket Tree + `[[rules]]`).",
            "fix": "npx bmad-method@7.1.0   # or run `bmad migrate method` in chat",
        })
    else:
        checks.append({
            "id": "BMAD-V7",
            "status": "BLOCKER" if strict else "WARNING",
            "title": "BMAD Method v7 is not installed in this project",
            "detail": "`_bmad/config.toml` was not found.",
            "fix": "npx bmad-method@7.1.0   # or: npx skills add bmad-code-org/BMAD-METHOD/skills/core-tools --skill '*' && npx skills add bmad-code-org/BMAD-METHOD/skills/method --skill '*'",
        })

    if rules_toml.is_file():
        issues = _validate_rules_toml(rules_toml)
        if issues:
            checks.append({
                "id": "BMAD-RULES",
                "status": "BLOCKER" if strict else "WARNING",
                "title": "`_bmad/custom/rules.toml` schema is incompatible with BMAD v7.1+/v7.2+",
                "detail": " ".join(issues),
                "fix": f"{setup_cmd} update --only tools",
            })
        else:
            checks.append({"id": "BMAD-RULES", "status": "PASS", "title": "_bmad/custom/rules.toml ([[rules]])", "detail": "Valid BMAD v7.1+/v7.2+ schema verified.", "fix": ""})
    else:
        checks.append({
            "id": "BMAD-RULES",
            "status": "WARNING",
            "title": "`_bmad/custom/rules.toml` not found",
            "detail": "Cross-skill evidence, Caveman card, and audit lock rules are not wired into BMAD agents.",
            "fix": f"{setup_cmd} update --only tools",
        })

    resolver = next(bmad_dir.rglob("resolve_customization.py"), None) if bmad_dir.is_dir() else None
    if resolver and resolver.is_file() and shutil.which("python3"):
        try:
            cmd = ["python3", str(resolver), "--check"]
            r = subprocess.run(cmd, cwd=str(target_dir), capture_output=True, text=True, timeout=8)
            no_skill_found = False
            if r.returncode != 0 and "--skill" in (r.stderr or ""):
                skill_dir = _find_customizable_skill(target_dir)
                if skill_dir is not None:
                    r = subprocess.run(
                        ["python3", str(resolver), "--skill", str(skill_dir), "--project-root", str(target_dir), "--check"],
                        cwd=str(target_dir),
                        capture_output=True,
                        text=True,
                        timeout=8,
                    )
                else:
                    no_skill_found = True

            if no_skill_found:
                checks.append({
                    "id": "BMAD-RESOLVE",
                    "status": "WARNING",
                    "title": "resolve_customization.py requires an installed BMAD skill (`*/customize.toml`)",
                    "detail": "No customizable BMAD skill directory found under `.agents/skills`, `.agent/skills`, `.claude/skills`, or `.cline/skills` yet.",
                    "fix": "npx skills add bmad-code-org/BMAD-METHOD/skills/core-tools --skill '*' && npx skills add bmad-code-org/BMAD-METHOD/skills/method --skill '*'",
                })
            elif r.returncode == 0:
                checks.append({"id": "BMAD-RESOLVE", "status": "PASS", "title": "resolve_customization.py --check", "detail": "BMAD customizations validated with zero errors.", "fix": ""})
            else:
                checks.append({"id": "BMAD-RESOLVE", "status": "WARNING", "title": "resolve_customization.py --check failed", "detail": (r.stderr or r.stdout).strip()[:240], "fix": "Inspect `resolve_customization.py --check` output and fix invalid keys in `_bmad/custom/rules.toml`."})
        except Exception:
            pass

    missing_skills = [s for s in ("bmad", "bmad-build", "bmad-code-review", "bmad-retrospective") if not _has_skill(target_dir, s)]
    if not missing_skills:
        checks.append({"id": "BMAD-SKILLS", "status": "PASS", "title": "BMAD v7 Skills", "detail": "Core BMAD v7 skills are installed.", "fix": ""})
    elif v7_cfg.is_file():
        checks.append({
            "id": "BMAD-SKILLS",
            "status": "WARNING",
            "title": f"Missing BMAD v7 skills: {', '.join(missing_skills)}",
            "detail": "Some automated BMAD workflows will fall back to manual execution.",
            "fix": "npx skills add bmad-code-org/BMAD-METHOD/skills/core-tools --skill '*' && npx skills add bmad-code-org/BMAD-METHOD/skills/method --skill '*'",
        })

    return checks
