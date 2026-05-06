from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database import get_db, ColdStorage, generate_uuid

router = APIRouter(prefix="/api/v1/cold-storages", tags=["Cold Storages"])

class ColdStorageCreate(BaseModel):
    name: str
    location_label: Optional[str] = None
    description: Optional[str] = None

def format_cold_storage(c: ColdStorage):
    return {
        "id": c.id,
        "name": c.name,
        "location_label": c.location_label,
        "description": c.description,
        "created_at": c.created_at.isoformat() + "Z" if c.created_at else None,
        "updated_at": c.updated_at.isoformat() + "Z" if c.updated_at else None,
    }

# GET /cold-storages
@router.get("")
def get_cold_storages(db: Session = Depends(get_db)):
    cold_storages = db.query(ColdStorage).all()
    return {
        "success": True,
        "message": "Cold storages retrieved successfully",
        "data": [format_cold_storage(c) for c in cold_storages]
    }

# POST /cold-storages
@router.post("")
def create_cold_storage(body: ColdStorageCreate, db: Session = Depends(get_db)):
    cold_storage = ColdStorage(
        id=generate_uuid(),
        name=body.name,
        location_label=body.location_label,
        description=body.description,
    )
    db.add(cold_storage)
    db.commit()
    db.refresh(cold_storage)
    return {
        "success": True,
        "message": "Cold storage created successfully",
        "data": format_cold_storage(cold_storage)
    }