# Pulse IQ — Python backend edition

This version keeps the existing React dashboard and replaces the Express/TypeScript + SQLite backend with Python FastAPI + MongoDB.

## Technology
- Frontend: React, Tailwind CSS, Vite
- Backend: Python, FastAPI
- Database: MongoDB (local MongoDB or MongoDB Atlas)

**Note:** NLTK and TF-IDF are not used in this biometric application because they are text-processing tools, not biometric scoring tools. The original readiness formula is preserved in `backend/app/services/readiness_service.py`.

## 1. Configure MongoDB
Create a MongoDB database (MongoDB Atlas is recommended for a hosted app). Copy `.env.example` to `.env` and set `MONGODB_URI` and `MONGODB_DATABASE`.

Never commit `.env` or share your MongoDB password publicly.

## 2. Start the Python backend
Open a terminal in the project root:

```bash
cd backend
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
pip install -r ..\requirements.txt
python run.py
```

The API runs at `http://localhost:8000`. Interactive API docs: `http://localhost:8000/docs`.

## 3. Start the React frontend
Open a second terminal in the project root:

```bash
npm install
npm run dev
```

Vite forwards `/api` requests to FastAPI on port 8000.

## 4. Production build
```bash
npm run build
```

Then run FastAPI from `backend` with `uvicorn app.main:app --host 0.0.0.0 --port 8000` after the frontend build. FastAPI serves the `dist` folder when it exists.

## API endpoints
- `GET /api/health`
- `GET /api/readings`
- `POST /api/readings`
- `DELETE /api/readings/{reading_id}`
- `GET /api/source-tree`
- `GET /api/download-zip`

## Existing UI
The existing React UI and its visual features are preserved. The frontend TypeScript source has been converted to readable JavaScript/JSX, and the backend is Python.
