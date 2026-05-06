from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import datetime, date
from database import get_db, StockBatch, StockOut, StockOutItem, FishType, ColdStorage

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])

# GET /dashboard/summary
@router.get("/summary")
def get_summary(db: Session = Depends(get_db)):
    today = date.today()

    # Total stok tersedia
    total_available = db.query(
        func.sum(StockBatch.remaining_weight_kg)
    ).filter(StockBatch.status == "available").scalar() or 0

    # Total batch
    total_batches = db.query(StockBatch).count()
    total_available_batches = db.query(StockBatch).filter(StockBatch.status == "available").count()
    total_depleted_batches = db.query(StockBatch).filter(StockBatch.status == "depleted").count()

    # Stok masuk hari ini
    today_in = round(db.query(
        func.sum(StockBatch.initial_weight_kg)
    ).filter(
        func.date(StockBatch.entered_at) == today
    ).scalar() or 0, 2)

    # Stok keluar hari ini
    today_out = round(db.query(
        func.sum(StockOut.total_weight_kg)
    ).filter(
        func.date(StockOut.out_at) == today
    ).scalar() or 0, 2)

    # Summary per jenis ikan
    fish_types = db.query(FishType).all()
    fish_summary = []
    for fish in fish_types:
        available_weight = db.query(
            func.sum(StockBatch.remaining_weight_kg)
        ).filter(
            StockBatch.fish_type_id == fish.id,
            StockBatch.status == "available"
        ).scalar() or 0

        available_batches = db.query(StockBatch).filter(
            StockBatch.fish_type_id == fish.id,
            StockBatch.status == "available"
        ).count()

        if available_weight > 0:
            fish_summary.append({
                "fish_type_id": fish.id,
                "fish_type_name": fish.name,
                "available_weight_kg": available_weight,
                "available_batches": available_batches,
            })

    # Summary per cold storage
    cold_storages = db.query(ColdStorage).all()
    cold_summary = []
    for cold in cold_storages:
        available_weight = db.query(
            func.sum(StockBatch.remaining_weight_kg)
        ).filter(
            StockBatch.cold_storage_id == cold.id,
            StockBatch.status == "available"
        ).scalar() or 0

        available_batches = db.query(StockBatch).filter(
            StockBatch.cold_storage_id == cold.id,
            StockBatch.status == "available"
        ).count()

        if available_weight > 0:
            cold_summary.append({
                "cold_storage_id": cold.id,
                "cold_storage_name": cold.name,
                "available_weight_kg": available_weight,
                "available_batches": available_batches,
            })

    return {
        "success": True,
        "message": "Dashboard summary retrieved successfully",
        "data": {
            "total_available_weight_kg": total_available,
            "total_stock_batches": total_batches,
            "total_available_batches": total_available_batches,
            "total_depleted_batches": total_depleted_batches,
            "today_stock_in_kg": today_in,
            "today_stock_out_kg": today_out,
            "fish_type_summary": fish_summary,
            "cold_storage_summary": cold_summary,
        }
    }

# GET /dashboard/recent-movements
@router.get("/recent-movements")
def get_recent_movements(
    limit: Optional[int] = Query(10),
    db: Session = Depends(get_db)
):
    result = []

    # Ambil stok masuk terbaru
    recent_in = db.query(StockBatch).order_by(
        StockBatch.created_at.desc()
    ).limit(limit).all()

    for s in recent_in:
        fish = db.query(FishType).filter(FishType.id == s.fish_type_id).first()
        cold = db.query(ColdStorage).filter(ColdStorage.id == s.cold_storage_id).first()
        result.append({
            "id": s.id,
            "stock_batch_id": s.id,
            "movement_type": "in",
            "fish_type_name": fish.name if fish else None,
            "weight_kg": s.initial_weight_kg,
            "description": f"{fish.name if fish else '?'} {s.initial_weight_kg} kg masuk ke {cold.name if cold else '?'}",
            "created_at": s.created_at.isoformat() + "Z" if s.created_at else None,
        })

    # Ambil stok keluar terbaru
    recent_out = db.query(StockOut).order_by(
        StockOut.created_at.desc()
    ).limit(limit).all()

    for so in recent_out:
        fish = db.query(FishType).filter(FishType.id == so.fish_type_id).first()
        result.append({
            "id": so.id,
            "stock_batch_id": so.id,
            "movement_type": "out",
            "fish_type_name": fish.name if fish else None,
            "weight_kg": so.total_weight_kg,
            "description": f"{fish.name if fish else '?'} {so.total_weight_kg} kg keluar ke {so.destination}",
            "created_at": so.created_at.isoformat() + "Z" if so.created_at else None,
        })

    # Urutkan semua berdasarkan created_at terbaru
    result.sort(key=lambda x: x["created_at"], reverse=True)

    return {
        "success": True,
        "message": "Recent movements retrieved successfully",
        "data": result[:limit]
    }