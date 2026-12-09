#!/usr/bin/env python3
"""Modular Health Checker for Caveman v5.1.0 (md-files v3.3.0)."""

import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List

TOOL_NAME = "caveman"


def _has_official_caveman_skill(target_dir: Path) -> bool:
    candidates = [
        target_dir / ".agents" / "skills" / "caveman" / "SKILL.md",
        target_dir / ".agent" / "skills" / "caveman" / "SKILL.md",
        target_dir / ".grok" / "skills" / "caveman" / "SKILL.md",
        target_dir / ".cursor" / "skills" / "caveman" / "SKILL.md",
        target_dir / ".claude" / "skills" / "caveman" / "SKILL.md",
        Path.home() / ".agents" / "skills" / "caveman" / "SKILL.md",
        Path.home() / ".grok" / "skills" / "caveman" / "SKILL.md",
        Path.home() / ".cursor" / "skills" / "caveman" / "SKILL.md",
        Path.home() / ".claude" / "skills" / "caveman" / "SKILL.md",
        Path.home() / ".claude" / "plugins" / "caveman",
    ]
    return any(p.exists() for p in candidates)


def run_check(
    target_dir: Path,
    profile_cfg: Dict[str, Any],
    agent: str = "auto",
    strict: bool = False,
    setup_cmd: str = "./setup.sh",
) -> List[Dict[str, str]]:
    checks: List[Dict[str, str]] = []
    cav_cfg = profile_cfg.get("tools", {}).get("caveman", {})
    if not cav_cfg.get("enabled", True):
        return [{"id": "CAVEMAN", "status": "N/A", "title": "Caveman", "detail": "Disabled in active profile.", "fix": ""}]

    legacy = target_dir / ".agents" / "rules" / "02-terse-output.md"
    lean = target_dir / ".agents" / "rules" / "12-caveman-guard.md"
    if legacy.is_file() and lean.is_file():
        checks.append({
            "id": "CAVEMAN-DUP-RULE",
            "status": "WARNING",
            "title": "Duplicate Caveman rules detected (`02-terse-output.md` + `12-caveman-guard.md`)",
            "detail": "Coexisting legacy and lean terse rules double per-turn token overhead.",
            "fix": f"rm -f {legacy}   # or {setup_cmd} update --only tools",
        })

    mode = cav_cfg.get("mode", "skills-only")
    cav_bin = shutil.which("caveman")
    has_skill = _has_official_caveman_skill(target_dir)

    if mode == "full-cli":
        if cav_bin:
            try:
                r = subprocess.run([cav_bin, "status"], capture_output=True, text=True, timeout=6)
                out = (r.stdout + r.stderr).strip()
                if r.returncode != 0:
                    checks.append({
                        "id": "CAVEMAN-CLI",
                        "status": "WARNING",
                        "title": f"`caveman status` failed (exit code {r.returncode})",
                        "detail": (out.splitlines()[0] if out else "Non-zero exit status.")[:160],
                        "fix": "npx @caveman-ai/cli@5.1.0 && caveman status",
                    })
                else:
                    checks.append({
                        "id": "CAVEMAN-CLI",
                        "status": "PASS",
                        "title": "Caveman v5 CLI (max-savings)",
                        "detail": (out.splitlines()[0] if out else "Installed and healthy.")[:120],
                        "fix": "",
                    })
            except Exception as exc:
                checks.append({"id": "CAVEMAN-CLI", "status": "WARNING", "title": "Failed to run `caveman status`", "detail": str(exc), "fix": "npx @caveman-ai/cli@5.1.0"})
        else:
            checks.append({
                "id": "CAVEMAN-CLI",
                "status": "WARNING",
                "title": "Caveman v5 CLI is not installed (`max-savings` profile)",
                "detail": "Read-less (`trim-2`), Blocks, Waste-fixes, and Browse require the Caveman CLI.",
                "fix": "npx @caveman-ai/cli@5.1.0 && caveman off auto",
            })
    else:
        if has_skill or cav_bin:
            checks.append({
                "id": "CAVEMAN-SKILL",
                "status": "PASS",
                "title": "Caveman Official Skill/CLI (balanced)",
                "detail": "Official Say-Less skill + lean md-files guard active.",
                "fix": "",
            })
        else:
            checks.append({
                "id": "CAVEMAN-SKILL",
                "status": "WARNING",
                "title": "Official Caveman v5 skill is not installed yet",
                "detail": "Only lean `12-caveman-guard.md` is active; installing the official skill adds lifecycle Say-Less hooks.",
                "fix": "npx skills add JuliusBrussee/caveman -g",
            })

    return checks
