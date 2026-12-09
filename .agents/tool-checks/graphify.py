#!/usr/bin/env python3
"""Modular Health Checker for Graphify v0.9.126 (md-files v4.0)."""

import json
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List

TOOL_NAME = "graphify"

def _detect_graphify_platform(target_dir: Path, agent: str) -> str:
    norm = (agent or "").strip().lower()
    if norm and norm != "auto":
        return "cursor" if norm == "grok" else norm
    for folder, plat in ((".grok", "cursor"), (".cursor", "cursor"), (".claude", "claude"), (".cline", "cline"), (".codex", "codex")):
        if (target_dir / folder).is_dir():
            return plat
    return "antigravity"


def run_check(
    target_dir: Path,
    profile_cfg: Dict[str, Any],
    agent: str = "auto",
    strict: bool = False,
    setup_cmd: str = "./setup.sh",
) -> List[Dict[str, str]]:
    checks: List[Dict[str, str]] = []
    bridge = target_dir / ".agents" / "rules" / "13-graphify-bridge.md"
    legacy = target_dir / ".agents" / "rules" / "03-graphify-discovery.md"
    graph_json = target_dir / "graphify-out" / "graph.json"
    graph_report = target_dir / "graphify-out" / "GRAPH_REPORT.md"
    gignore = target_dir / ".graphifyignore"

    gr_en = profile_cfg.get("tools", {}).get("graphify", {}).get("enabled", False)
    active = (gr_en is True) or any(p.exists() for p in (bridge, legacy, graph_json, gignore))
    if not active:
        return [{"id": "GRAPHIFY", "status": "N/A", "title": "Graphify (Opt-In)", "detail": "Not enabled for this project (0 token overhead).", "fix": ""}]

    if legacy.is_file() and bridge.is_file():
        checks.append({
            "id": "GRAPHIFY-DUP-RULE",
            "status": "WARNING",
            "title": "Duplicate Graphify rules detected (`03-graphify-discovery.md` + `13-graphify-bridge.md`)",
            "detail": "Coexisting legacy and lean Graphify rules waste per-turn tokens.",
            "fix": f"rm -f {legacy}   # or {setup_cmd} update --only tools",
        })

    if not shutil.which("graphify"):
        checks.append({
            "id": "GRAPHIFY-BIN",
            "status": "WARNING",
            "title": "`graphify` binary not found in PATH",
            "detail": "Install `graphifyy` to enable architecture knowledge-graph navigation.",
            "fix": f"uv tool install graphifyy && graphify install --project --platform {_detect_graphify_platform(target_dir, agent)} && graphify hook install",
        })
    else:
        checks.append({"id": "GRAPHIFY-BIN", "status": "PASS", "title": "graphify CLI", "detail": "Available in PATH.", "fix": ""})

    if not gignore.is_file():
        checks.append({
            "id": "GRAPHIFY-IGNORE",
            "status": "WARNING",
            "title": "`.graphifyignore` not found",
            "detail": "Governance files under `.agents/` or `_bmad-output/` may pollute the graph.",
            "fix": f"{setup_cmd} update --only tools --with-graphify",
        })

    if graph_json.is_file():
        try:
            data = json.loads(graph_json.read_text(encoding="utf-8", errors="ignore"))
            sv = data.get("graph", {}).get("schema_version") or data.get("schema_version") or "unknown"
            gv = data.get("graph", {}).get("graphify_version") or data.get("graphify_version") or "unknown"
            nodes = data.get("nodes") or (data.get("graph") or {}).get("nodes") or []
            if not isinstance(nodes, list) or len(nodes) == 0:
                checks.append({
                    "id": "GRAPHIFY-EMPTY",
                    "status": "WARNING",
                    "title": f"graphify-out/graph.json contains 0 nodes (v={gv}, schema={sv})",
                    "detail": "Empty architecture graph provides no dependency navigation.",
                    "fix": "GRAPHIFY_BACKEND=none graphify extract . --code-only",
                })
            else:
                checks.append({
                    "id": "GRAPHIFY-GRAPH",
                    "status": "PASS",
                    "title": f"graphify-out/graph.json (v={gv}, schema={sv}, nodes={len(nodes)})",
                    "detail": "Architecture graph ready." + (" GRAPH_REPORT.md present." if graph_report.is_file() else ""),
                    "fix": "",
                })
        except Exception as exc:
            checks.append({
                "id": "GRAPHIFY-GRAPH",
                "status": "WARNING",
                "title": "Invalid `graphify-out/graph.json`",
                "detail": str(exc),
                "fix": "GRAPHIFY_BACKEND=none graphify extract . --code-only",
            })

        if (target_dir / ".git").exists() and shutil.which("git"):
            try:
                r = subprocess.run(["git", "log", "-1", "--format=%ct"], cwd=str(target_dir), capture_output=True, text=True, timeout=5)
                if r.returncode == 0 and r.stdout.strip().isdigit():
                    head_ts = int(r.stdout.strip())
                    if graph_json.stat().st_mtime < head_ts:
                        checks.append({
                            "id": "GRAPHIFY-STALE",
                            "status": "WARNING",
                            "title": "Graphify graph is stale relative to latest Git commit",
                            "detail": "Install `graphify hook install` for zero-LLM automatic AST refreshes on commit/checkout.",
                            "fix": "graphify hook install && GRAPHIFY_BACKEND=none graphify update .",
                        })
            except Exception:
                pass
    else:
        checks.append({
            "id": "GRAPHIFY-GRAPH",
            "status": "WARNING",
            "title": "`graphify-out/graph.json` has not been generated yet",
            "detail": "Generate a local AST-only graph with zero LLM token cost.",
            "fix": "GRAPHIFY_BACKEND=none graphify extract . --code-only && graphify hook install",
        })

    gi = target_dir / ".gitignore"
    if gi.is_file():
        if "graphify-out" not in gi.read_text(encoding="utf-8", errors="ignore"):
            checks.append({
                "id": "GRAPHIFY-GITIGNORE",
                "status": "WARNING",
                "title": "`graphify-out/` is not listed in `.gitignore`",
                "detail": "Generated graph files may pollute git diffs.",
                "fix": "echo 'graphify-out/' >> .gitignore",
            })

    return checks
