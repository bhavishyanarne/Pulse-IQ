from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from io import BytesIO

router = APIRouter(tags=["Project Archive"])
PROJECT_ROOT = Path(__file__).resolve().parents[3]
EXCLUDED_DIRS = {"node_modules", "dist", ".git", ".next", ".cache", ".aistudio", "__pycache__", ".venv"}
BINARY_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".pdf", ".zip"}

def collect_files(include_assets=True):
    files = []
    for path in sorted(PROJECT_ROOT.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(PROJECT_ROOT)
        if any(part in EXCLUDED_DIRS for part in relative.parts):
            continue
        if path.name in {".env", ".env.local"} or path.suffix in {".db", ".pyc"}:
            continue
        binary = path.suffix.lower() in BINARY_EXTENSIONS
        if not include_assets and binary:
            continue
        files.append((path, relative.as_posix(), binary))
    return files

def category_for(relative_path):
    if relative_path.startswith("frontend/") or relative_path.startswith("src/"):
        return "Frontend"
    if relative_path.startswith("backend/"):
        return "Backend"
    if relative_path.startswith("src/assets/"):
        return "Assets"
    return "Config & Docs"

@router.get("/source-tree")
def source_tree():
    result = []
    total_bytes = 0
    for path, relative, binary in collect_files(True):
        size = path.stat().st_size
        total_bytes += size
        content = None
        if not binary and size <= 300_000:
            content = path.read_text(encoding="utf-8", errors="replace")
        result.append({"path": relative, "size": size, "category": category_for(relative), "isBinary": binary, "content": content})
    return {"projectName": "pulse-iq", "totalFiles": len(result), "totalBytes": total_bytes, "files": result}

@router.get("/download-zip")
def download_zip(includeAssets: bool = Query(default=True), paths: str = ""):
    selected = {item.strip() for item in paths.split(",") if item.strip()} or None
    files = collect_files(includeAssets)
    memory_file = BytesIO()
    count = 0
    with ZipFile(memory_file, "w", ZIP_DEFLATED, compresslevel=6) as archive:
        for path, relative, _binary in files:
            if selected and relative not in selected:
                continue
            archive.write(path, f"pulse-iq/{relative}")
            count += 1
    if count == 0:
        raise HTTPException(status_code=400, detail="No matching files selected for archive.")
    memory_file.seek(0)
    return StreamingResponse(memory_file, media_type="application/zip", headers={"Content-Disposition": 'attachment; filename="pulse-iq-code.zip"'})
