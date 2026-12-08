from fastapi import APIRouter, HTTPException
from app.models.reading import CreateReading
from app.services.reading_service import get_all_readings, add_reading, remove_reading

router = APIRouter(tags=["Readings"])

@router.get("/readings")
def list_readings():
    return {"readings": get_all_readings()}

@router.post("/readings", status_code=201)
def create_reading(payload: CreateReading):
    return {"reading": add_reading(payload)}

@router.delete("/readings/{reading_id}")
def delete_reading(reading_id: str):
    if not remove_reading(reading_id):
        raise HTTPException(status_code=404, detail="Reading not found.")
    return {"deleted": True, "id": reading_id}
