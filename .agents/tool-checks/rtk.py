#!/usr/bin/env python3
"""Modular Health Checker for RTK OSS (md-files v3.3.3)."""

import os
import platform
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    import tomllib
except ModuleNotFoundError:
    tomllib = None  # type: ignore[assignment]

TOOL_NAME = "rtk"


def get_rtk_config_path(home: Optional[Path] = None) -> Path:
    h = home or Path.home()
    sys_name = platform.system().lower()
    if sys_name == "darwin":
        mac_p = h / "Library" / "Application Support" / "rtk" / "config.toml"
        if mac_p.is_file() or not (h / ".config" / "rtk" / "config.toml").is_file():
            return mac_p
    if sys_name == "windows":
        appdata = os.environ.get("APPDATA")
        if appdata:
            return Path(appdata) / "rtk" / "config.toml"
    return h / ".config" / "rtk" / "config.toml"


def _parse_toml_file(path: Path) -> Optional[str]:
    txt = path.read_text(encoding="utf-8", errors="ignore")
    if tomllib is not None:
        try:
            tomllib.loads(txt)
            return None
        except Exception as exc:
            return str(exc)
    for idx, line in enumerate(txt.splitlines(), 1):
        stripped = line.split("#", 1)[0]
        for m in re.finditer(r'"((?:[^"\\]|\\.)*)"', stripped):
            if re.search(r'\\(?![btnfr"\\uU])', m.group(1)):
                return f"Invalid TOML escape at line {idx}: {m.group(0)}"
    return None


def run_check(
    target_dir: Path,
    profile_cfg: Dict[str, Any],
    agent: str = "auto",
    strict: bool = False,
    setup_cmd: str = "./setup.sh",
) -> List[Dict[str, str]]:
    checks: List[Dict[str, str]] = []
    rtk_cfg = profile_cfg.get("tools", {}).get("rtk", {})
    cav_cfg = profile_cfg.get("tools", {}).get("caveman", {})

    if rtk_cfg.get("enabled") and cav_cfg.get("enabled") and cav_cfg.get("read_less"):
        checks.append({
            "id": "RTK-CONFLICT",
            "status": "BLOCKER",
            "title": "Conflict: RTK Hook + Caveman Read-Less Proxy both enabled",
            "detail": "Running RTK shell compression alongside Caveman Read-Less causes double compression and breaks `rtk recall` hashes.",
            "fix": f"{setup_cmd} update --profile balanced   # or --profile max-savings",
        })

    if not rtk_cfg.get("enabled", True):
        checks.append({"id": "RTK-MODE", "status": "N/A", "title": "RTK OSS", "detail": "Disabled in active profile (compression handled by Caveman or bypassed for audit).", "fix": ""})
        return checks

    legacy_rule = target_dir / ".agents" / "rules" / "01-rtk-token-discipline.md"
    lean_rule = target_dir / ".agents" / "rules" / "11-rtk-evidence-guard.md"
    if legacy_rule.is_file() and lean_rule.is_file():
        checks.append({
            "id": "RTK-DUP-RULE",
            "status": "WARNING",
            "title": "Duplicate RTK rules detected (`01-rtk-token-discipline.md` + `11-rtk-evidence-guard.md`)",
            "detail": "Coexisting legacy and lean RTK rules waste ~550 tokens per turn.",
            "fix": f"rm -f {legacy_rule}   # or {setup_cmd} update --only tools",
        })

    proj_filters = target_dir / ".rtk" / "filters.toml"
    if proj_filters.is_file():
        toml_err = _parse_toml_file(proj_filters)
        if toml_err:
            checks.append({
                "id": "RTK-FILTERS",
                "status": "BLOCKER",
                "title": "Invalid TOML syntax in `.rtk/filters.toml`",
                "detail": toml_err,
                "fix": f"{setup_cmd} update --only tools && rtk trust",
            })
        else:
            checks.append({
                "id": "RTK-FILTERS",
                "status": "PASS",
                "title": ".rtk/filters.toml",
                "detail": "Valid TOML filters present (run `rtk trust` after any edit).",
                "fix": "",
            })

    rtk_bin = shutil.which("rtk")
    if not rtk_bin:
        checks.append({
            "id": "RTK-BIN",
            "status": "WARNING",
            "title": "RTK_MODE=UNAVAILABLE (`rtk` binary not found in PATH)",
            "detail": "Shell compression is inactive; commands run raw.",
            "fix": "curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/v0.27.0/install.sh | RTK_EDITION=oss RTK_VERSION=v0.27.0 sh && rtk init -g",
        })
        return checks

    try:
        r = subprocess.run([rtk_bin, "--version"], capture_output=True, text=True, timeout=5)
        ver_out = (r.stdout + r.stderr).strip()
        if r.returncode != 0:
            checks.append({
                "id": "RTK-BIN",
                "status": "WARNING",
                "title": f"`rtk --version` failed (exit code {r.returncode})",
                "detail": ver_out[:160] or "Non-zero exit code.",
                "fix": "Reinstall official rtk-ai/rtk (OSS edition).",
            })
        elif "rtk" in ver_out.lower():
            vm = re.search(r"(\d+)\.(\d+)\.(\d+)", ver_out)
            ver_tuple = tuple(int(x) for x in vm.groups()) if vm else None
            if ver_tuple is not None and ver_tuple < (0, 27, 0):
                checks.append({
                    "id": "RTK-VERSION",
                    "status": "BLOCKER",
                    "title": f"RTK OSS {ver_out.splitlines()[0]} is below minimum v0.27.0",
                    "detail": "RTK versions < v0.27.0 can ignore `RTK_DISABLED=1`, breaking Strict-Audit raw evidence bypass.",
                    "fix": "curl -fsSL https://raw.githubusercontent.com/rtk-ai/rtk/v0.27.0/install.sh | RTK_EDITION=oss RTK_VERSION=v0.27.0 sh && rtk init -g",
                })
            else:
                checks.append({"id": "RTK-BIN", "status": "PASS", "title": f"RTK OSS ({ver_out.splitlines()[0]})", "detail": "Official RTK binary verified (>= v0.27.0).", "fix": ""})
        else:
            checks.append({"id": "RTK-BIN", "status": "WARNING", "title": "Unexpected `rtk` binary identity", "detail": ver_out[:120], "fix": "Install official rtk-ai/rtk (OSS edition)."})
    except Exception as exc:
        checks.append({"id": "RTK-BIN", "status": "WARNING", "title": "Failed to execute `rtk --version`", "detail": str(exc), "fix": "Verify your RTK installation."})

    cfg_path = get_rtk_config_path()
    if cfg_path.is_file():
        cfg_err = _parse_toml_file(cfg_path)
        raw = cfg_path.read_text(encoding="utf-8", errors="ignore")
        if cfg_err:
            checks.append({"id": "RTK-CONFIG", "status": "WARNING", "title": "Invalid TOML in RTK config.toml", "detail": cfg_err, "fix": f"Fix TOML syntax in `{cfg_path}`."})
        else:
            if re.search(r"(?is)\[telemetry\][^\[]*enabled\s*=\s*true", raw):
                checks.append({"id": "RTK-TELEMETRY", "status": "WARNING", "title": "Telemetry is enabled in RTK config.toml", "detail": str(cfg_path), "fix": "rtk telemetry disable"})
            else:
                checks.append({"id": "RTK-TELEMETRY", "status": "PASS", "title": "RTK Telemetry", "detail": "Disabled.", "fix": ""})
            if not re.search(r'(?is)\[awareness\][^\[]*level\s*=\s*"(high|full)"', raw):
                checks.append({"id": "RTK-AWARENESS", "status": "WARNING", "title": "RTK `awareness.level` is not set to `high` or `full`", "detail": 'Setting `[awareness] level = "high"` lets native `RTK.md` teach `rtk bypass` and `rtk recall`.', "fix": f'Set `[awareness] level = "high"` in `{cfg_path}` and run `rtk init -g`.'})
            else:
                checks.append({"id": "RTK-AWARENESS", "status": "PASS", "title": "RTK Awareness Level", "detail": "Configured to high/full.", "fix": ""})
            if not re.search(r"(?is)pro_hint\s*=\s*false", raw):
                checks.append({"id": "RTK-PRO-HINT", "status": "WARNING", "title": "RTK `pro_hint = false` is not explicitly set", "detail": "Prevents promotional hints from injecting noise into tool output.", "fix": f'Add `[display]\\npro_hint = false` to `{cfg_path}`.'})
    else:
        checks.append({"id": "RTK-CONFIG", "status": "WARNING", "title": "RTK config.toml not found", "detail": f"Expected path: {cfg_path}", "fix": 'rtk config --create   # set [awareness] level = "high", [display] pro_hint = false, and run rtk init -g'})

    return checks
