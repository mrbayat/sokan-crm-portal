# MdPersia Persian RTL Export Playbook (PDF & Word)

Standalone `md-files/playbooks/` guide for exporting Persian RTL Markdown to **PDF** and **Word (`.docx`)** via [MdPersia](https://github.com/hamid-morsali-786/MdPersia). Not deployed by `setup.sh` (0 startup tokens); load strictly on explicit user export requests.

## 1. Agent Execution Protocol (On-Demand Only)

- **Trigger:** Run **only** on explicit user export command (aligned with `living_doc_sync_protocol.md` / `SYNC-PROTOCOL v1.3`). Never auto-export after doc edits.
- **No `source activate` Across Subshells:** AI shell calls do not persist `source`. Invoke the binary directly:
  ```bash
  MDPERSIA="${MDPERSIA_BIN:-$HOME/.local/share/mdpersia/venv/bin/mdpersia}"
  [ -x "$MDPERSIA" ] || MDPERSIA="$(command -v mdpersia || true)"
  ```
  If missing, halt and show Section 2 (never install global packages or create a venv inside the project repo without approval).
- **Offline-First Mermaid Flag:** `fa_md_pdf/cli.py` looks for `./vendor/mermaid.min.js` even with **zero Mermaid blocks**. Resolve local cache first, CDN second:
  ```bash
  if [ -f "$HOME/.local/share/mdpersia/mermaid.min.js" ]; then
    MERMAID_FLAG=(--mermaid-js "$HOME/.local/share/mdpersia/mermaid.min.js")
  else
    MERMAID_FLAG=(--mermaid-url "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js")
  fi
  ```
- **Font Auto-Selection (PDF):** If `$HOME/.local/share/mdpersia/iransans-pdf.css` exists, pass `--font-family '"IRANSans", Tahoma, Arial, sans-serif' --css "$HOME/.local/share/mdpersia/iransans-pdf.css"`. Otherwise use built-in `Vazirmatn` (or `--font-file` if explicitly requested).
- **Formal Doc Defaults:** Pass `--strip-emojis` (safe for Persian ZWNJ). Add `--landscape --margin 12mm` when tables have 5+ columns.
- **Post-Export Verification:**
  1. On failure, re-run with `RTK_DISABLED=1` to inspect full stderr.
  2. Confirm output exists and is non-empty (`ls -lh <output>`).
  3. Confirm `git status --short` has no leaked `vendor/`, `.venv*`, or `.html` files (never pass `-w`/`--watch` in agent shells; omit `--keep-html` unless debugging).

## 2. One-Time Machine Setup (macOS / Linux)

> Windows `MdPersia-*.exe` is GUI-only; use CLI on macOS/Linux. Keep all tooling under `~/.local/share/mdpersia/` outside git repos.

```bash
mkdir -p ~/.local/share/mdpersia/fonts
uv venv ~/.local/share/mdpersia/venv
uv pip install --python ~/.local/share/mdpersia/venv/bin/python mdpersia   # Python 3.11-3.13

# Chromium: required for PDF or Mermaid (skip for plain DOCX without Mermaid)
~/.local/share/mdpersia/venv/bin/python -m playwright install chromium

# Offline Mermaid cache (avoids CDN failures & repo vendor/ pollution)
curl -fsSL https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js \
  -o ~/.local/share/mdpersia/mermaid.min.js
```

## 3. Ready Export Recipes

Replace `docs/input.md` and `docs/output.*` (swap `--mermaid-js ...` for `--mermaid-url https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js` if offline cache is absent):

```bash
MDPERSIA="$HOME/.local/share/mdpersia/venv/bin/mdpersia"
MFLAG=(--mermaid-js "$HOME/.local/share/mdpersia/mermaid.min.js")

# A) Portrait PDF
"$MDPERSIA" docs/input.md -f pdf --strip-emojis --margin 12mm -o docs/output.pdf "${MFLAG[@]}"

# B) Landscape PDF (recommended for wide / 6-column tables)
"$MDPERSIA" docs/input.md -f pdf --strip-emojis --landscape --margin 12mm -o docs/output.pdf "${MFLAG[@]}"

# C) Word (.docx)
"$MDPERSIA" docs/input.md -f docx --strip-emojis --docx-font-size 11 -o docs/output.docx "${MFLAG[@]}"
```

## 4. Custom Fonts (`IRANSans`)

- **Constraints:**
  - `--font-dir` matches only literal `Vazirmatn-*.ttf` (`fa_md_pdf/html_builder.py`); it does not work for `IRANSans`.
  - `--font-file` embeds only a single weight (bold uses browser faux-bold).
  - Relative CSS URLs (`../fonts/...`) break in temp HTML; Chromium `file://` URLs do **not** expand `~` -- always use **absolute paths** (`file:///Users/<USER>/...`).
  - PDF footer page numbers remain hardcoded to `Vazirmatn, Tahoma, sans-serif` (`fa_md_pdf/converter.py`); body, headings, and tables use the custom font.
- **Multi-Weight PDF (Project-Independent, Recommended):** Copy `IRANSans` `.ttf` files once into `~/.local/share/mdpersia/fonts/` so one CSS works across all repos, then save `~/.local/share/mdpersia/iransans-pdf.css` (replace `/Users/<USER>` with `$HOME`):

```css
@font-face {
  font-family: 'IRANSans';
  src: url('file:///Users/<USER>/.local/share/mdpersia/fonts/IRANSansWeb(FaNum)_Light.ttf')
    format('truetype');
  font-weight: 300;
}
@font-face {
  font-family: 'IRANSans';
  src: url('file:///Users/<USER>/.local/share/mdpersia/fonts/IRANSansWeb(FaNum).ttf')
    format('truetype');
  font-weight: 400;
}
@font-face {
  font-family: 'IRANSans';
  src: url('file:///Users/<USER>/.local/share/mdpersia/fonts/IRANSansWeb(FaNum)_Medium.ttf')
    format('truetype');
  font-weight: 500;
}
@font-face {
  font-family: 'IRANSans';
  src: url('file:///Users/<USER>/.local/share/mdpersia/fonts/IRANSansWeb(FaNum)_Bold.ttf')
    format('truetype');
  font-weight: 700;
}
body {
  font-family: 'IRANSans', Tahoma, Arial, sans-serif;
}
```

```bash
# Multi-weight IRANSans PDF
"$MDPERSIA" docs/input.md -f pdf --strip-emojis --landscape --margin 12mm \
  --font-family '"IRANSans", Tahoma, Arial, sans-serif' \
  --css "$HOME/.local/share/mdpersia/iransans-pdf.css" \
  -o docs/output.pdf "${MFLAG[@]}"

# Single-weight quick PDF
"$MDPERSIA" docs/input.md -f pdf --font-file "public/fonts/ttf/IRANSansWeb(FaNum).ttf" \
  --landscape --margin 12mm -o docs/output.pdf "${MFLAG[@]}"

# Word (.docx) with IRANSans (not embedded; viewer OS must have IRANSans installed)
"$MDPERSIA" docs/input.md -f docx --strip-emojis --font-family "IRANSans" --docx-font-size 11 \
  -o docs/output.docx "${MFLAG[@]}"
```

## 5. Useful Flags

| Flag                  | Purpose                                                                 |
| :-------------------- | :---------------------------------------------------------------------- |
| `--strip-emojis`      | Remove emojis for formal docs without harming Persian ZWNJ              |
| `--landscape`         | Landscape layout (wide tables & large diagrams)                         |
| `--margin 12mm`       | PDF page margins (`10mm`, `1in`, `25px`)                                |
| `--page-format A4`    | PDF paper size (`A4`, `A3`, `A5`, `Letter`, `Legal`)                    |
| `--docx-font-size 11` | Base body font size in `.docx` (pt)                                     |
| `--keep-html`         | Keep intermediate HTML for layout debugging (remove before commit)      |
| `-w` / `--watch`      | Auto-rebuild on save (humans only; never in AI shells)                  |
| `--wrap-rtl`          | Wrap Persian paragraphs in `<div dir="rtl">` for GitHub/GitLab/Obsidian |
