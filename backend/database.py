from sqlalchemy import create_engine, Column, String, Float, Enum, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import uuid

# Pakai SQLite — simpel, tidak perlu install apapun
DATABASE_URL = "sqlite:///./fishflow.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

# Fungsi bantu buat generate UUID
def generate_uuid():
    return str(uuid.uuid4())

# ========================
# Tabel: fish_types
# ========================
class FishType(Base):
    __tablename__ = "fish_types"

    id          = Column(String, primary_key=True, default=generate_uuid)
    name        = Column(String(100), nullable=False)
    image_url   = Column(Text)
    description = Column(Text)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ========================
# Tabel: cold_storages
# ========================
class ColdStorage(Base):
    __tablename__ = "cold_storages"

    id             = Column(String, primary_key=True, default=generate_uuid)
    name           = Column(String(100), nullable=False)
    location_label = Column(String(100))
    description    = Column(Text)
    created_at     = Column(DateTime, default=datetime.utcnow)
    updated_at     = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ========================
# Tabel: stock_batches
# ========================
class StockBatch(Base):
    __tablename__ = "stock_batches"

    id                 = Column(String, primary_key=True, default=generate_uuid)
    fish_type_id       = Column(String, nullable=False)
    cold_storage_id    = Column(String, nullable=False)
    quality            = Column(Enum("baik", "sedang", "buruk"), nullable=False)
    initial_weight_kg  = Column(Float, nullable=False)
    remaining_weight_kg= Column(Float, nullable=False)
    entered_at         = Column(DateTime, nullable=False)
    status             = Column(Enum("available", "depleted"), default="available")
    notes              = Column(Text)
    created_at         = Column(DateTime, default=datetime.utcnow)
    updated_at         = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ========================
# Tabel: stock_outs
# ========================
class StockOut(Base):
    __tablename__ = "stock_outs"

    id              = Column(String, primary_key=True, default=generate_uuid)
    fish_type_id    = Column(String, nullable=False)
    destination     = Column(String(150), nullable=False)
    total_weight_kg = Column(Float, nullable=False)
    out_at          = Column(DateTime, nullable=False)
    notes           = Column(Text)
    created_at      = Column(DateTime, default=datetime.utcnow)

# ========================
# Tabel: stock_out_items
# ========================
class StockOutItem(Base):
    __tablename__ = "stock_out_items"

    id             = Column(String, primary_key=True, default=generate_uuid)
    stock_out_id   = Column(String, nullable=False)
    stock_batch_id = Column(String, nullable=False)
    weight_kg      = Column(Float, nullable=False)
    created_at     = Column(DateTime, default=datetime.utcnow)

# Fungsi untuk dependency injection di FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Buat semua tabel di database
def init_db():
    Base.metadata.create_all(bind=engine)