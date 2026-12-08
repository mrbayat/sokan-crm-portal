#!/usr/bin/env python3
"""Modular Health Checker for BMAD Method v7.1.0 (md-files v3.3.0)."""

from pathlib import Path
import re
import shutil
import subprocess
from typing import Any, Dict, List

TOOL_NAME = "bmad"
ALLOWED_RULE_KEYS = {
    "id", "name", "description", "match", "surface", "agent", "workflow",
    "append_instructions", "prepend_instructions", "enabled", "priority",
}
REQUIRED_ACTION_KEYS = {"append_instructions", "prepend_instructions"}
SURFACE_KEYS = {"agent", "workflow"}


def _find_customizable_skill(target_dir: Path) -> Path | None:
    for root in (
        target_dir / ".agents" / "skills",
        target_dir / ".agent" / "skills",
        target_dir / ".claude" / "skills",
        target_dir / ".cline" / "skills",
    ):
        if root.is_dir():
            for cfg in sorted(root.glob("*/customize.toml")):
                return cfg.parent
    return None


def _has_skill(target_dir: Path, skill_id: str) -> bool:
    for root in (
        target_dir / ".agents" / "skills",
        target_dir / ".agent" / "skills",
        target_dir / ".claude" / "skills",
        target_dir / ".cline" / "skills",
    ):
        if (root / skill_id / "SKILL.md").is_file():
            return True
    return False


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
                has_instr = any(
                    isinstance(entry.get(k), list) and len(entry[k]) > 0 and all(isinstance(x, str) and x.strip() for x in entry[k])
                    for k in REQUIRED_ACTION_KEYS
                )
                has_surface = any(isinstance(entry.get(k), dict) and len(entry[k]) > 0 for k in SURFACE_KEYS)
                if not has_instr and not has_surface:
                    issues.append(f"Rule #{idx+1} must define `[rules.agent]`/`[rules.workflow]` or non-empty `append_instructions`/`prepend_instructions`.")
    except ModuleNotFoundError:
        blocks = re.split(r"(?m)^\s*\[\[rules\]\]\s*$", txt)[1:]
        for idx, blk in enumerate(blocks, 1):
            keys = set(re.findall(r"(?m)^\s*([A-Za-z0-9_-]+)\s*=", blk))
            unknown = sorted(keys - ALLOWED_RULE_KEYS)
            if unknown:
                issues.append(f"Rule #{idx} has unsupported key(s): {', '.join(unknown)}.")
            if "match" not in keys:
                issues.append(f"Rule #{idx} missing required `match = [...]`.")
            if not (keys & REQUIRED_ACTION_KEYS):
                issues.append(f"Rule #{idx} missing `append_instructions` or `prepend_instructions`.")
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
            "detail": "md-files v3.3 targets BMAD Method v7.1.0 (Ticket Tree + `[[rules]]`).",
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
                "title": "`_bmad/custom/rules.toml` schema is incompatible with BMAD v7.1.0",
                "detail": " ".join(issues),
                "fix": f"{setup_cmd} update --only tools",
            })
        else:
            checks.append({"id": "BMAD-RULES", "status": "PASS", "title": "_bmad/custom/rules.toml ([[rules]])", "detail": "Valid BMAD v7.1.0 schema verified.", "fix": ""})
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
            if r.returncode == 0:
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
