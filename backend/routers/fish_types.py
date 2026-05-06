from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from database import get_db, FishType, generate_uuid

router = APIRouter(prefix="/api/v1/fish-types", tags=["Fish Types"])

# Schema request (yang dikirim user)
class FishTypeCreate(BaseModel):
    name: str
    image_url: Optional[str] = None
    description: Optional[str] = None

# Schema response (yang dikembalikan API)
def format_fish_type(f: FishType):
    return {
        "id": f.id,
        "name": f.name,
        "image_url": f.image_url,
        "description": f.description,
        "created_at": f.created_at.isoformat() + "Z" if f.created_at else None,
        "updated_at": f.updated_at.isoformat() + "Z" if f.updated_at else None,
    }

# GET /fish-types
@router.get("")
def get_fish_types(db: Session = Depends(get_db)):
    fish_types = db.query(FishType).all()
    return {
        "success": True,
        "message": "Fish types retrieved successfully",
        "data": [format_fish_type(f) for f in fish_types]
    }

# POST /fish-types
@router.post("")
def create_fish_type(body: FishTypeCreate, db: Session = Depends(get_db)):
    fish_type = FishType(
        id=generate_uuid(),
        name=body.name,
        image_url=body.image_url,
        description=body.description,
    )
    db.add(fish_type)
    db.commit()
    db.refresh(fish_type)
    return {
        "success": True,
        "message": "Fish type created successfully",
        "data": format_fish_type(fish_type)
    }