from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from database import get_db, StockBatch, StockOut, StockOutItem, FishType, generate_uuid

router = APIRouter(prefix="/api/v1/stock-outs", tags=["Stock Outs"])

class StockOutCreate(BaseModel):
    fish_type_id: str
    total_weight_kg: float
    destination: str
    out_at: datetime
    notes: Optional[str] = None

# GET /stock-outs
@router.get("")
def get_stock_outs(
    fish_type_id: Optional[str] = Query(None),
    destination: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(StockOut)
    if fish_type_id:
        query = query.filter(StockOut.fish_type_id == fish_type_id)
    if destination:
        query = query.filter(StockOut.destination.contains(destination))

    stock_outs = query.order_by(StockOut.created_at.desc()).all()

    result = []
    for so in stock_outs:
        items = db.query(StockOutItem).filter(StockOutItem.stock_out_id == so.id).all()
        fish = db.query(FishType).filter(FishType.id == so.fish_type_id).first()
        result.append({
            "id": so.id,
            "destination": so.destination,
            "total_weight_kg": so.total_weight_kg,
            "out_at": so.out_at.isoformat() + "Z" if so.out_at else None,
            "notes": so.notes,
            "items": [
                {
                    "stock_batch_id": item.stock_batch_id,
                    "fish_type_name": fish.name if fish else None,
                    "weight_kg": item.weight_kg,
                }
                for item in items
            ],
            "created_at": so.created_at.isoformat() + "Z" if so.created_at else None,
        })

    return {
        "success": True,
        "message": "Stock outs retrieved successfully",
        "data": result
    }

# POST /stock-outs
@router.post("")
def create_stock_out(body: StockOutCreate, db: Session = Depends(get_db)):
    # Validasi fish type
    fish = db.query(FishType).filter(FishType.id == body.fish_type_id).first()
    if not fish:
        raise HTTPException(status_code=404, detail="Fish type not found")

    # Ambil semua batch available, diurutkan FIFO (entered_at paling lama duluan)
    batches = (
        db.query(StockBatch)
        .filter(
            StockBatch.fish_type_id == body.fish_type_id,
            StockBatch.status == "available",
            StockBatch.remaining_weight_kg > 0
        )
        .order_by(StockBatch.entered_at.asc())
        .all()
    )

    # Cek total stok tersedia
    total_available = sum(b.remaining_weight_kg for b in batches)
    if total_available < body.total_weight_kg:
        raise HTTPException(
            status_code=400,
            detail={
                "success": False,
                "message": "Insufficient stock",
                "errors": [
                    {
                        "field": "total_weight_kg",
                        "message": f"Requested {body.total_weight_kg} kg, but only {total_available} kg is available"
                    }
                ]
            }
        )

    # Buat record stock_out
    stock_out = StockOut(
        id=generate_uuid(),
        fish_type_id=body.fish_type_id,
        destination=body.destination,
        total_weight_kg=body.total_weight_kg,
        out_at=body.out_at,
        notes=body.notes,
    )
    db.add(stock_out)

    # Kurangi stok batch per batch (FIFO)
    sisa_keluar = body.total_weight_kg
    items_result = []

    for batch in batches:
        if sisa_keluar <= 0:
            break

        # Berapa yang diambil dari batch ini
        diambil = min(batch.remaining_weight_kg, sisa_keluar)

        # Kurangi remaining di batch
        batch.remaining_weight_kg -= diambil
        sisa_keluar -= diambil

        # Kalau batch habis, ubah status jadi depleted
        if batch.remaining_weight_kg == 0:
            batch.status = "depleted"

        # Catat item pengeluaran
        item = StockOutItem(
            id=generate_uuid(),
            stock_out_id=stock_out.id,
            stock_batch_id=batch.id,
            weight_kg=diambil,
        )
        db.add(item)
        items_result.append({
            "stock_batch_id": batch.id,
            "weight_kg": diambil
        })

    db.commit()

    return {
        "success": True,
        "message": "Stock out created successfully",
        "data": {
            "id": stock_out.id,
            "fish_type_id": body.fish_type_id,
            "destination": body.destination,
            "total_weight_kg": body.total_weight_kg,
            "out_at": body.out_at.isoformat() + "Z",
            "items": items_result,
            "created_at": stock_out.created_at.isoformat() + "Z" if stock_out.created_at else None,
        }
    }

# DELETE /stock-outs/reset — hapus semua riwayat pengeluaran
@router.delete("/reset")
def reset_stock_outs(db: Session = Depends(get_db)):
    db.query(StockOutItem).delete()
    db.query(StockOut).delete()
    db.commit()
    return {
        "success": True,
        "message": "Semua riwayat pengeluaran berhasil dihapus"
    }

# DELETE /stock-outs/{id} — hapus satu riwayat pengeluaran
@router.delete("/{id}")
def delete_stock_out(id: str, db: Session = Depends(get_db)):
    stock_out = db.query(StockOut).filter(StockOut.id == id).first()
    if not stock_out:
        raise HTTPException(status_code=404, detail="Riwayat pengeluaran tidak ditemukan")
    
    db.query(StockOutItem).filter(StockOutItem.stock_out_id == id).delete()
    db.delete(stock_out)
    db.commit()
    return {
        "success": True,
        "message": "Riwayat pengeluaran berhasil dihapus"
    }