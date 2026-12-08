from fastapi import APIRouter, HTTPException
from app.database.mongo import readings_collection, check_database_connection

router = APIRouter(tags=["Health"])

@router.get("/health")
def health_check():
    try:
        check_database_connection()
        return {
            "status": "ok",
            "app": "pulse-iq",
            "database": "mongodb-connected",
            "totalReadings": readings_collection.count_documents({}),
        }
    except Exception:
        raise HTTPException(status_code=503, detail="MongoDB is unavailable.")
