#!/usr/bin/env python3
"""
Modular Plugin-Driven Silent Environment Doctor (md-files v4.0.10)

Strictly READ-ONLY preflight checker:
- Verifies root `AGENTS.md`, `.agents/md-files.lock.json`, and dynamically loads
  modular tool health checks from `.agents/tool-checks/*.py` or `tools/*/check.py`.
- Exit codes:
    0 = PASS (or WARNING only; `--silent` emits 0 bytes when healthy)
    1 = Doctor runtime error
    2 = BLOCKER detected (missing AGENTS.md, profile conflict, RTK < v0.27.0, broken kit)
"""

import argparse
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


DEFAULT_PROFILE_CFG: Dict[str, Any] = {
    "name": "balanced",
    "tools": {
        "bmad": {"enabled": True, "mode": "v7-native"},
        "rtk": {"enabled": True, "mode": "hook", "min_version": "0.27.0", "awareness_level": "high"},
        "caveman": {"enabled": True, "mode": "skills-only", "read_less": False},
        "graphify": {"enabled": True, "mode": "lazy-ast-hook"},
    },
}


def load_json_safe(path: Path) -> Optional[Dict[str, Any]]:
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def resolve_profile_config(target_dir: Path, profile_override: Optional[str], kit_root: Optional[Path]) -> Dict[str, Any]:
    lock_data = load_json_safe(target_dir / ".agents" / "md-files.lock.json") or {}
    profile_name = profile_override or lock_data.get("profile") or "balanced"
    if isinstance(lock_data.get("profile_config"), dict) and not profile_override:
        return lock_data["profile_config"]

    search_roots = []
    if kit_root:
        search_roots.append(kit_root / "profiles")
    search_roots.append(Path(__file__).resolve().parent.parent / "profiles")
    for pr in search_roots:
        data = load_json_safe(pr / f"{profile_name}.json")
        if data:
            return data
    return DEFAULT_PROFILE_CFG


def discover_tool_check_plugins(target_dir: Path, kit_root: Optional[Path] = None) -> List[Path]:
    plugins: Dict[str, Path] = {}
    deployed_dir = target_dir / ".agents" / "tool-checks"
    if deployed_dir.is_dir():
        for p in sorted(deployed_dir.glob("*.py")):
            if p.name != "__init__.py":
                plugins[p.stem] = p

    roots = []
    if kit_root:
        roots.append(kit_root / "tools")
    repo_tools = Path(__file__).resolve().parent.parent / "tools"
    if repo_tools.is_dir():
        roots.append(repo_tools)
    for troot in roots:
        if not troot.is_dir():
            continue
        for chk in sorted(troot.glob("*/check.py")):
            plugins.setdefault(chk.parent.name, chk)
    return [plugins[k] for k in sorted(plugins.keys())]


def detect_project_context(target_dir: Path) -> Dict[str, Any]:
    ctx: Dict[str, Any] = {
        "stacks": [],
        "re_mode": None,
        "uses_md_files": any((target_dir / m).exists() for m in ("AGENTS.md", ".agents")),
    }
    has_apk = any(p.name.endswith(".apk") for p in target_dir.iterdir() if p.is_file()) if target_dir.is_dir() else False
    if has_apk or (target_dir / "REVERSE-ENGINEERING-PROTOCOL.md").is_file() or (target_dir / "re-output").is_dir():
        ctx["re_mode"] = "re-mobile"
        ctx["stacks"].append("flutter")
    elif (target_dir / "WEB-REVERSE-ENGINEERING-PROTOCOL.md").is_file() or (target_dir / "web-re-output").is_dir():
        ctx["re_mode"] = "re-web"
        ctx["stacks"].append("nextjs")
    else:
        if (target_dir / "pubspec.yaml").is_file():
            ctx["stacks"].append("flutter")
        pkg_f = target_dir / "package.json"
        if pkg_f.is_file():
            pkg = load_json_safe(pkg_f) or {}
            deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
            if "@nestjs/core" in deps or (target_dir / "nest-cli.json").is_file():
                ctx["stacks"].append("nestjs")
            elif "@angular/core" in deps or (target_dir / "angular.json").is_file():
                ctx["stacks"].append("angular")
            elif "next" in deps or any((target_dir / f"next.config.{ext}").is_file() for ext in ("ts", "mjs", "js")):
                ctx["stacks"].append("nextjs")
            elif "react" in deps:
                ctx["stacks"].append("react")
    return ctx


def run_doctor(
    target_dir: Path,
    agent: str = "auto",
    profile: Optional[str] = None,
    strict_bmad: bool = False,
    kit_root: Optional[Path] = None,
    setup_cmd: str = "./setup.sh",
) -> Tuple[int, Dict[str, Any], List[Dict[str, str]]]:
    checks: List[Dict[str, str]] = []

    def add(cid: str, status: str, title: str, detail: str, fix: str = "") -> None:
        checks.append({"id": cid, "status": status, "title": title, "detail": detail, "fix": fix})

    ctx = detect_project_context(target_dir)
    profile_cfg = resolve_profile_config(target_dir, profile, kit_root)
    ctx["profile"] = profile_cfg.get("name", "balanced")

    if (target_dir / "AGENTS.md").is_file():
        add("KERNEL-AGENTS", "PASS", "AGENTS.md", "Present.")
    elif ctx["uses_md_files"]:
        add("KERNEL-AGENTS", "BLOCKER", "Missing root `AGENTS.md`", "Core engineering kernel is required.", f"{setup_cmd} update --only kernel")

    lock_p = target_dir / ".agents" / "md-files.lock.json"
    if lock_p.is_file():
        ldata = load_json_safe(lock_p)
        if ldata and ldata.get("schema_version"):
            add("LOCK-FILE", "PASS", f".agents/md-files.lock.json (v{ldata.get('md_files_version', '?')}, stack={ldata.get('stack', '?')}, mode={ldata.get('install_mode', '?')})", "Valid.")
        else:
            add("LOCK-FILE", "WARNING", "Corrupted `.agents/md-files.lock.json`", "Re-run update to repair lockfile.", f"{setup_cmd} update")
    elif ctx["uses_md_files"]:
        add("LOCK-FILE", "WARNING", "Missing `.agents/md-files.lock.json`", "Project was likely installed with an older version.", f"{setup_cmd} update")

    if ctx["re_mode"]:
        if (target_dir / "scripts" / "audit_loop_controller.py").is_file():
            add("RE-AUDIT-CTRL", "PASS", "scripts/audit_loop_controller.py", "Present.")
        else:
            add("RE-AUDIT-CTRL", "BLOCKER", "Missing `scripts/audit_loop_controller.py`", "Required for RE audit locks.", f"{setup_cmd} update --only re")

    for plugin_path in discover_tool_check_plugins(target_dir, kit_root):
        try:
            spec = importlib.util.spec_from_file_location(f"md_tool_check_{plugin_path.stem}", plugin_path)
            mod = importlib.util.module_from_spec(spec)
            assert spec and spec.loader
            spec.loader.exec_module(mod)
            checks.extend(mod.run_check(
                target_dir=target_dir,
                profile_cfg=profile_cfg,
                agent=agent,
                strict=strict_bmad if plugin_path.stem == "bmad" else False,
                setup_cmd=setup_cmd,
            ))
        except Exception as exc:
            add(f"PLUGIN-{plugin_path.stem.upper()}", "WARNING", f"Tool check plugin failed: {plugin_path.name}", str(exc), f"{setup_cmd} update --only tools")

    if not shutil.which("git"):
        add("TOOL-GIT", "WARNING", "`git` not found in PATH", "Git safety checks cannot run.", "Install Git.")
    else:
        add("TOOL-GIT", "PASS", "git", "Available.")
    if "flutter" in ctx["stacks"] and not shutil.which("flutter"):
        add("TOOL-FLUTTER", "WARNING", "`flutter` not found in PATH", "Flutter commands cannot run from shell.", "Install Flutter SDK.")
    if any(s in ctx["stacks"] for s in ("react", "nextjs", "angular", "nestjs")):
        node_bin = shutil.which("node")
        if not node_bin:
            add("TOOL-NODE", "WARNING", "`node` not found in PATH", "Node/TS builds and tests cannot run from shell.", "Install Node.js >= 22.20.")
        else:
            try:
                nr = subprocess.run([node_bin, "--version"], capture_output=True, text=True, timeout=4)
                nm = re.search(r"v?(\d+)\.(\d+)", nr.stdout or "")
                if nm and (int(nm.group(1)), int(nm.group(2))) < (22, 20):
                    add("TOOL-NODE-VER", "WARNING", f"Node.js {nr.stdout.strip()} is below 22.20", "`npx skills` CLI recommends Node.js >= 22.20 for upstream skill syncing.", "Upgrade Node.js to >= 22.20.")
            except Exception:
                pass

    has_blocker = any(c["status"] == "BLOCKER" for c in checks)
    return (2 if has_blocker else 0), ctx, checks


def format_report(ctx: Dict[str, Any], checks: List[Dict[str, str]], silent: bool = False) -> str:
    issues = [c for c in checks if c["status"] in ("BLOCKER", "WARNING")]
    if silent and not issues:
        return ""
    lines = [f"[env_doctor v4.0 | profile={ctx.get('profile')} | stacks={','.join(ctx.get('stacks') or ['generic'])}]"]
    if not issues:
        lines.append("✅ All checks passed cleanly.")
        return "\n".join(lines)
    for c in issues:
        icon = "🚨 BLOCKER" if c["status"] == "BLOCKER" else "⚠️ WARNING"
        lines.append(f"- {icon} [{c['id']}] {c['title']}: {c['detail']}")
        if c.get("fix"):
            lines.append(f"  Fix: {c['fix']}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Modular Silent Environment Doctor (md-files v4.0.10)")
    parser.add_argument("--project-root", default=".")
    parser.add_argument("--agent", default="auto")
    parser.add_argument("--profile", choices=["balanced", "max-savings", "strict-audit"], default=None)
    parser.add_argument("--strict-bmad", action="store_true")
    parser.add_argument("--silent", action="store_true")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    try:
        rc, ctx, checks = run_doctor(Path(args.project_root).resolve(), agent=args.agent, profile=args.profile, strict_bmad=args.strict_bmad)
    except Exception as exc:
        print(f"❌ env_doctor runtime error: {exc}", file=sys.stderr)
        return 1

    if args.json:
        print(json.dumps({"exit_code": rc, "context": ctx, "checks": checks}, indent=2, ensure_ascii=False))
    else:
        out = format_report(ctx, checks, silent=args.silent)
        if out:
            print(out)
    return rc


if __name__ == "__main__":
    sys.exit(main())
