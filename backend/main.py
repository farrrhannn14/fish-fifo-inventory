from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers import fish_types, cold_storages, stocks, stock_outs, dashboard

app = FastAPI(title="FishFlow API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

app.include_router(fish_types.router)
app.include_router(cold_storages.router)
app.include_router(stocks.router)
app.include_router(stock_outs.router)
app.include_router(dashboard.router)

@app.get("/health")
def health_check():
    return {
        "success": True,
        "message": "API is running",
        "data": {"service": "fishflow-api", "version": "v1"}
    }