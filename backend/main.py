from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import os
import logging
import asyncio
from dotenv import load_dotenv
from contextlib import asynccontextmanager

from app.routes.tickers import router as tickers_router, init_services
from app.services.cache_service import CacheService
from app.services.bybit_service import BybitService
from app.tasks.data_aggregator import DataAggregator
from app.websocket import ConnectionManager, TickerBroadcaster, handle_ws_tickers

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv()

# Global instances
cache_service: CacheService = None
bybit_service: BybitService = None
data_aggregator: DataAggregator = None
ws_manager: ConnectionManager = None
ticker_broadcaster: TickerBroadcaster = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown"""
    global cache_service, bybit_service, data_aggregator, ws_manager, ticker_broadcaster
    
    # Startup
    logger.info("Starting application...")
    
    # Initialize services
    redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
    cache_service = CacheService(redis_url)
    await cache_service.connect()
    
    bybit_service = BybitService()
    
    # Initialize routes
    await init_services(redis_url)
    
    # Initialize WebSocket
    ws_manager = ConnectionManager()
    ticker_broadcaster = TickerBroadcaster(ws_manager, interval=30)
    await ticker_broadcaster.start()
    
    # Start background task
    data_aggregator = DataAggregator(
        bybit_service,
        cache_service,
        interval=int(os.getenv("AGGREGATOR_INTERVAL", "180"))
    )
    await data_aggregator.start()
    
    logger.info("Application started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down application...")
    
    if data_aggregator:
        await data_aggregator.stop()
    
    if ticker_broadcaster:
        await ticker_broadcaster.stop()
    
    if bybit_service:
        await bybit_service.close()

    if cache_service:
        await cache_service.disconnect()

    logger.info("Application shut down successfully")


app = FastAPI(
    title="Ticker Tracker Dashboard API",
    description="Crypto ticker analysis with range detection and Z-score calculation",
    version="0.1.0",
    lifespan=lifespan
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

# Include routes
app.include_router(tickers_router)


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "ok", "timestamp": asyncio.get_event_loop().time()}


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Ticker Tracker Dashboard API",
        "docs": "/docs",
        "version": "0.1.0"
    }


@app.websocket("/ws/tickers")
async def websocket_tickers(websocket: WebSocket):
    """
    WebSocket endpoint for real-time ticker updates.
    
    Client can send:
    - {"action": "subscribe", "symbols": ["BTCUSDT", "ETHUSDT"]}
    - {"action": "unsubscribe", "symbols": ["BTCUSDT"]}
    - {"action": "get_updates"}
    
    Server sends:
    - {"type": "ticker_update", "data": {...}, "timestamp": "..."}
    - {"type": "subscribed", "symbols": [...], "timestamp": "..."}
    - {"type": "unsubscribed", "symbols": [...], "timestamp": "..."}
    - {"type": "ping", "timestamp": "..."}
    """
    global ws_manager, ticker_broadcaster
    
    if not ws_manager or not ticker_broadcaster:
        await websocket.close(code=1011, reason="Services not initialized")
        return
    
    await handle_ws_tickers(websocket, ws_manager, ticker_broadcaster)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        log_level=os.getenv("LOG_LEVEL", "info")
    )
