from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from database import get_db, StockBatch, StockOut, StockOutItem, FishType, ColdStorage, generate_uuid

router = APIRouter(prefix="/api/v1/stocks", tags=["Stocks"])

class StockCreate(BaseModel):
    fish_type_id: str
    cold_storage_id: str
    quality: str
    initial_weight_kg: float
    entered_at: datetime
    notes: Optional[str] = None

def format_stock(s: StockBatch, db: Session):
    fish = db.query(FishType).filter(FishType.id == s.fish_type_id).first()
    cold = db.query(ColdStorage).filter(ColdStorage.id == s.cold_storage_id).first()
    return {
        "id": s.id,
        "fish_type": {
            "id": fish.id if fish else None,
            "name": fish.name if fish else None,
        },
        "cold_storage": {
            "id": cold.id if cold else None,
            "name": cold.name if cold else None,
            "location_label": cold.location_label if cold else None,
        },
        "quality": s.quality,
        "initial_weight_kg": s.initial_weight_kg,
        "remaining_weight_kg": s.remaining_weight_kg,
        "entered_at": s.entered_at.isoformat() + "Z" if s.entered_at else None,
        "status": s.status,
        "notes": s.notes,
        "created_at": s.created_at.isoformat() + "Z" if s.created_at else None,
        "updated_at": s.updated_at.isoformat() + "Z" if s.updated_at else None,
    }

# GET /stocks
@router.get("")
def get_stocks(
    fish_type_id: Optional[str] = Query(None),
    quality: Optional[str] = Query(None),
    cold_storage_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(StockBatch)
    if fish_type_id:
        query = query.filter(StockBatch.fish_type_id == fish_type_id)
    if quality:
        query = query.filter(StockBatch.quality == quality)
    if cold_storage_id:
        query = query.filter(StockBatch.cold_storage_id == cold_storage_id)
    if status:
        query = query.filter(StockBatch.status == status)

    stocks = query.all()
    return {
        "success": True,
        "message": "Stocks retrieved successfully",
        "data": [format_stock(s, db) for s in stocks]
    }

# GET /stocks/fifo
@router.get("/fifo")
def get_fifo_stocks(
    fish_type_id: Optional[str] = Query(None),
    limit: Optional[int] = Query(None),
    offset: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(StockBatch).filter(StockBatch.status == "available")

    if fish_type_id:
        query = query.filter(StockBatch.fish_type_id == fish_type_id)

    # Urutkan berdasarkan entered_at paling lama (FIFO)
    query = query.order_by(StockBatch.entered_at.asc())

    if offset:
        query = query.offset(offset)
    if limit:
        query = query.limit(limit)

    stocks = query.all()

    # Tambahkan fifo_rank
    result = []
    for i, s in enumerate(stocks):
        fish = db.query(FishType).filter(FishType.id == s.fish_type_id).first()
        cold = db.query(ColdStorage).filter(ColdStorage.id == s.cold_storage_id).first()
        result.append({
            "id": s.id,
            "fish_type_name": fish.name if fish else None,
            "quality": s.quality,
            "remaining_weight_kg": s.remaining_weight_kg,
            "entered_at": s.entered_at.isoformat() + "Z" if s.entered_at else None,
            "cold_storage_name": cold.name if cold else None,
            "location_label": cold.location_label if cold else None,
            "fifo_rank": i + 1,
        })

    return {
        "success": True,
        "message": "FIFO stocks retrieved successfully",
        "data": result
    }

# POST /stocks
@router.post("")
def create_stock(body: StockCreate, db: Session = Depends(get_db)):
    # Validasi fish_type_id
    fish = db.query(FishType).filter(FishType.id == body.fish_type_id).first()
    if not fish:
        raise HTTPException(status_code=404, detail="Fish type not found")

    # Validasi cold_storage_id
    cold = db.query(ColdStorage).filter(ColdStorage.id == body.cold_storage_id).first()
    if not cold:
        raise HTTPException(status_code=404, detail="Cold storage not found")

    # Validasi quality
    if body.quality not in ["baik", "sedang", "buruk"]:
        raise HTTPException(status_code=400, detail="Quality must be: baik, sedang, or buruk")

    stock = StockBatch(
        id=generate_uuid(),
        fish_type_id=body.fish_type_id,
        cold_storage_id=body.cold_storage_id,
        quality=body.quality,
        initial_weight_kg=body.initial_weight_kg,
        remaining_weight_kg=body.initial_weight_kg,  # awalnya sama
        entered_at=body.entered_at,
        status="available",
        notes=body.notes,
    )
    db.add(stock)
    db.commit()
    db.refresh(stock)
    return {
        "success": True,
        "message": "Stock batch created successfully",
        "data": format_stock(stock, db)
    }

# DELETE /stocks/reset — hapus semua riwayat stok
@router.delete("/reset")
def reset_stocks(db: Session = Depends(get_db)):
    db.query(StockOutItem).delete()
    db.query(StockOut).delete()
    db.query(StockBatch).delete()
    db.commit()
    return {
        "success": True,
        "message": "Semua riwayat stok berhasil dihapus"
    }

# DELETE /stocks/{id} — hapus satu batch stok
@router.delete("/{id}")
def delete_stock(id: str, db: Session = Depends(get_db)):
    stock = db.query(StockBatch).filter(StockBatch.id == id).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stok tidak ditemukan")
    
    # Hapus stock out items yang terkait dulu
    db.query(StockOutItem).filter(StockOutItem.stock_batch_id == id).delete()
    db.delete(stock)
    db.commit()
    return {
        "success": True,
        "message": "Stok berhasil dihapus"
    }