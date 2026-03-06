from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="Ticker Tracker Dashboard API",
    description="Crypto ticker analysis with range detection and Z-score calculation",
    version="0.1.0"
)

# CORS
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/api/v1/tickers/ranging")
async def get_ranging_tickers(days: int = 7):
    """Get tickers currently ranging between two price levels"""
    # TODO: Implement range detection
    return {
        "tickers": [],
        "days": days
    }

@app.get("/api/v1/tickers/zscore")
async def get_zscore_analysis():
    """Get Z-score analysis for all tickers relative to BTC"""
    # TODO: Implement Z-score calculation
    return {
        "reference": "BTC",
        "tickers": []
    }

@app.get("/api/v1/bybit/listings")
async def get_bybit_listings():
    """Get current listings from Bybit"""
    # TODO: Integrate with Bybit API
    return {
        "listings": []
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
