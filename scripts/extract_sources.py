#!/usr/bin/env python3
"""Utilitaire d'extraction de supports de cours bruts (.pdf, .docx, .pptx, .html, .txt, .md)
et de recensement des images (.jpg, .png, .webp) pour ReviseL3-MDO."""

from __future__ import annotations

import argparse
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

# Force UTF-8 output on Windows consoles (cp1252 by default)
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

TEXT_EXTENSIONS = {".pdf", ".docx", ".pptx", ".txt", ".md", ".html", ".htm"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
IGNORED_FILES = {".gitkeep", "README.md", "Thumbs.db", ".DS_Store"}


class _GoogleDocsHTMLParser(HTMLParser):
    """Extract clean readable text and basic structure from HTML / Google Docs exports."""

    BLOCK_TAGS = {
        "p",
        "div",
        "section",
        "article",
        "li",
        "tr",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "blockquote",
        "br",
        "hr",
    }
    SKIP_TAGS = {"script", "style", "head", "noscript"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._chunks: list[str] = []
        self._skip_depth = 0
        self._in_cell = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        if tag in self.SKIP_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth:
            return
        if tag in {"h1", "h2", "h3", "h4"}:
            level = int(tag[1])
            self._chunks.append(f"\n{'#' * level} ")
        elif tag == "li":
            self._chunks.append("\n- ")
        elif tag in {"td", "th"}:
            if self._in_cell:
                self._chunks.append(" | ")
            self._in_cell = True
        elif tag == "tr":
            self._in_cell = False
            self._chunks.append("\n")
        elif tag in self.BLOCK_TAGS:
            self._chunks.append("\n")

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in self.SKIP_TAGS and self._skip_depth > 0:
            self._skip_depth -= 1
            return
        if self._skip_depth:
            return
        if tag in {"td", "th"}:
            self._in_cell = True
        elif tag == "tr":
            self._in_cell = False
            self._chunks.append("\n")
        elif tag in self.BLOCK_TAGS:
            self._chunks.append("\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth:
            return
        cleaned = " ".join(data.split())
        if cleaned:
            self._chunks.append(cleaned + " ")

    def get_text(self) -> str:
        raw = "".join(self._chunks)
        lines = [line.strip() for line in raw.splitlines()]
        collapsed: list[str] = []
        prev_blank = False
        for line in lines:
            if not line:
                if not prev_blank:
                    collapsed.append("")
                prev_blank = True
            else:
                collapsed.append(line)
                prev_blank = False
        return "\n".join(collapsed).strip()


def _format_markdown_table(rows: list[list[str]]) -> str:
    if not rows:
        return ""
    col_count = max(len(r) for r in rows)
    normalized = [
        [cell.replace("\n", " ").replace("|", "\\|").strip() for cell in r]
        + [""] * (col_count - len(r))
        for r in rows
    ]
    header = "| " + " | ".join(normalized[0]) + " |"
    separator = "| " + " | ".join(["---"] * col_count) + " |"
    body = ["| " + " | ".join(r) + " |" for r in normalized[1:]]
    return "\n".join([header, separator, *body])


def extract_pdf(path: Path) -> dict[str, Any]:
    try:
        from pypdf import PdfReader
    except ImportError as exc:
        raise RuntimeError(
            "Le paquet 'pypdf' est requis. Installez-le via: python -m pip install -r scripts/requirements.txt"
        ) from exc

    reader = PdfReader(str(path))
    pages_out: list[str] = []
    empty_pages: list[int] = []

    for idx, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if not text:
            empty_pages.append(idx)
            pages_out.append(
                f"### Page {idx}\n\n_[Aucun texte extractible sur cette page — PDF scanné ou image ? Fournir une capture à analyser visuellement]_"
            )
        else:
            pages_out.append(f"### Page {idx}\n\n{text}")

    return {
        "fichier": str(path),
        "type": "pdf",
        "pages": len(reader.pages),
        "pages_sans_texte": empty_pages,
        "contenu": "\n\n".join(pages_out),
    }


def extract_docx(path: Path) -> dict[str, Any]:
    try:
        from docx import Document
        from docx.table import Table
        from docx.text.paragraph import Paragraph
    except ImportError as exc:
        raise RuntimeError(
            "Le paquet 'python-docx' est requis. Installez-le via: python -m pip install -r scripts/requirements.txt"
        ) from exc

    doc = Document(str(path))
    blocks: list[str] = []

    def handle_paragraph(p: Paragraph) -> None:
        text = p.text.strip()
        if not text:
            return
        style_name = (p.style.name if p.style else "") or ""
        if style_name.startswith("Heading "):
            try:
                lvl = min(max(int(style_name.split(" ", 1)[1]), 1), 6)
            except ValueError:
                lvl = 2
            blocks.append(f"{'#' * lvl} {text}")
        elif "List" in style_name:
            blocks.append(f"- {text}")
        else:
            blocks.append(text)

    def handle_table(tbl: Table) -> None:
        rows = [[cell.text.strip() for cell in row.cells] for row in tbl.rows]
        md_table = _format_markdown_table(rows)
        if md_table:
            blocks.append(md_table)

    if hasattr(doc, "iter_inner_content"):
        for item in doc.iter_inner_content():
            if isinstance(item, Paragraph):
                handle_paragraph(item)
            elif isinstance(item, Table):
                handle_table(item)
    else:
        for p in doc.paragraphs:
            handle_paragraph(p)
        for tbl in doc.tables:
            handle_table(tbl)

    return {
        "fichier": str(path),
        "type": "docx",
        "contenu": "\n\n".join(blocks).strip(),
    }


def extract_pptx(path: Path) -> dict[str, Any]:
    try:
        from pptx import Presentation
    except ImportError as exc:
        raise RuntimeError(
            "Le paquet 'python-pptx' est requis. Installez-le via: python -m pip install -r scripts/requirements.txt"
        ) from exc

    prs = Presentation(str(path))
    slides_out: list[str] = []

    for idx, slide in enumerate(prs.slides, start=1):
        title_text = ""
        if slide.shapes.title and slide.shapes.title.has_text_frame:
            title_text = slide.shapes.title.text_frame.text.strip()

        slide_lines: list[str] = [f"### Diapositive {idx}" + (f" — {title_text}" if title_text else "")]

        for shape in slide.shapes:
            if slide.shapes.title is not None and shape == slide.shapes.title:
                continue
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    txt = para.text.strip()
                    if not txt:
                        continue
                    indent = "  " * min(para.level, 4)
                    slide_lines.append(f"{indent}- {txt}")
            if shape.has_table:
                rows = [[cell.text.strip() for cell in row.cells] for row in shape.table.rows]
                md_table = _format_markdown_table(rows)
                if md_table:
                    slide_lines.append("\n" + md_table + "\n")

        if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
            notes = slide.notes_slide.notes_text_frame.text.strip()
            if notes:
                slide_lines.append(f"\n> **Notes du présentateur :** {notes}")

        slides_out.append("\n".join(slide_lines))

    return {
        "fichier": str(path),
        "type": "pptx",
        "diapositives": len(prs.slides),
        "contenu": "\n\n".join(slides_out).strip(),
    }


def extract_html(path: Path) -> dict[str, Any]:
    raw = path.read_text(encoding="utf-8", errors="replace")
    parser = _GoogleDocsHTMLParser()
    parser.feed(raw)
    parser.close()
    return {
        "fichier": str(path),
        "type": "html",
        "contenu": parser.get_text(),
    }


def extract_text(path: Path) -> dict[str, Any]:
    raw = path.read_text(encoding="utf-8", errors="replace").strip()
    return {
        "fichier": str(path),
        "type": path.suffix.lstrip(".").lower(),
        "contenu": raw,
    }


def process_target(target: Path) -> dict[str, Any]:
    if not target.exists():
        raise FileNotFoundError(f"Chemin introuvable : {target}")

    files = [target] if target.is_file() else sorted(p for p in target.rglob("*") if p.is_file())
    documents: list[dict[str, Any]] = []
    images: list[str] = []
    ignores: list[str] = []
    erreurs: list[dict[str, str]] = []

    for f in files:
        if f.name in IGNORED_FILES:
            continue
        ext = f.suffix.lower()
        if ext in IMAGE_EXTENSIONS:
            images.append(str(f.resolve()))
            continue
        if ext not in TEXT_EXTENSIONS:
            ignores.append(str(f))
            continue

        try:
            if ext == ".pdf":
                documents.append(extract_pdf(f))
            elif ext == ".docx":
                documents.append(extract_docx(f))
            elif ext == ".pptx":
                documents.append(extract_pptx(f))
            elif ext in {".html", ".htm"}:
                documents.append(extract_html(f))
            else:
                documents.append(extract_text(f))
        except Exception as exc:  # noqa: BLE001
            erreurs.append({"fichier": str(f), "erreur": str(exc)})

    return {
        "cible": str(target.resolve()),
        "documents": documents,
        "images_a_analyser_visuellement": images,
        "fichiers_non_supportes": ignores,
        "erreurs": erreurs,
    }


def format_markdown_report(result: dict[str, Any]) -> str:
    parts: list[str] = [f"# Extraction des sources — `{result['cible']}`\n"]

    if result["images_a_analyser_visuellement"]:
        parts.append("## Images détectées (analyse visuelle directe requise via `read_file`)")
        for img in result["images_a_analyser_visuellement"]:
            parts.append(f"- `{img}`")
        parts.append("")

    if not result["documents"] and not result["images_a_analyser_visuellement"]:
        parts.append("_Aucun document ou image de cours trouvé dans cette cible._\n")

    for doc in result["documents"]:
        parts.append(f"---\n\n## Source : `{Path(doc['fichier']).name}` (`{doc['type']}`)\n")
        if doc.get("pages_sans_texte"):
            pages_str = ", ".join(str(p) for p in doc["pages_sans_texte"])
            parts.append(
                f"> **Attention :** Page(s) sans texte extractible : {pages_str}.\n"
            )
        parts.append(doc["contenu"] or "_Document vide._")
        parts.append("")

    if result["fichiers_non_supportes"]:
        parts.append("## Fichiers ignorés (extension non prise en charge)")
        for ig in result["fichiers_non_supportes"]:
            parts.append(f"- `{ig}`")
        parts.append("")

    if result["erreurs"]:
        parts.append("## Erreurs d'extraction")
        for err in result["erreurs"]:
            parts.append(f"- `{err['fichier']}` : {err['erreur']}")
        parts.append("")

    return "\n".join(parts).strip() + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extrait le texte structuré des cours (.pdf, .docx, .pptx, .html, .txt, .md) et recense les images."
    )
    parser.add_argument("target", help="Fichier ou dossier source à analyser")
    parser.add_argument("--output", "-o", help="Chemin optionnel du fichier Markdown de sortie")
    parser.add_argument("--json", action="store_true", help="Affiche le résultat au format JSON")
    args = parser.parse_args()

    try:
        result = process_target(Path(args.target))
    except Exception as exc:  # noqa: BLE001
        print(f"Erreur : {exc}", file=sys.stderr)
        return 1

    rendered = (
        json.dumps(result, ensure_ascii=False, indent=2)
        if args.json
        else format_markdown_report(result)
    )

    if args.output:
        out_path = Path(args.output)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(rendered, encoding="utf-8")
        print(f"Extraction enregistrée dans {out_path}")
    else:
        print(rendered)

    return 1 if result["erreurs"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
