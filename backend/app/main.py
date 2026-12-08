from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from app.api import archive, health, readings
from app.database.mongo import check_database_connection
from app.services.reading_service import seed_readings_if_empty
from app.core.config import APP_NAME

@asynccontextmanager
async def lifespan(app: FastAPI):
    check_database_connection()
    seed_readings_if_empty()
    yield

app = FastAPI(title=APP_NAME, version="1.0.0", lifespan=lifespan)
app.include_router(health.router, prefix="/api")
app.include_router(readings.router, prefix="/api")
app.include_router(archive.router, prefix="/api")

@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"error": "Invalid biometric values or request format."})

project_root = Path(__file__).resolve().parents[2]
dist_folder = project_root / "dist"
if dist_folder.exists():
    app.mount("/assets", StaticFiles(directory=dist_folder / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        requested = dist_folder / full_path
        if full_path and requested.is_file() and dist_folder in requested.parents:
            return FileResponse(requested)
        return FileResponse(dist_folder / "index.html")
