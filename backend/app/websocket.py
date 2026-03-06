import asyncio
import json
import logging
from typing import Set
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manage WebSocket connections"""
    
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
    
    async def connect(self, websocket: WebSocket):
        """Register a new connection"""
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        """Unregister a connection"""
        self.active_connections.discard(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")
    
    async def broadcast(self, message: dict):
        """Broadcast message to all connections"""
        disconnected = set()
        
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.warning(f"Error sending message: {e}")
                disconnected.add(connection)
        
        # Clean up disconnected clients
        for connection in disconnected:
            self.disconnect(connection)
    
    async def send_personal(self, websocket: WebSocket, message: dict):
        """Send message to specific connection"""
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.warning(f"Error sending personal message: {e}")
            self.disconnect(websocket)


class TickerBroadcaster:
    """Manage ticker data broadcasting"""
    
    def __init__(self, manager: ConnectionManager, interval: int = 30):
        """
        Initialize ticker broadcaster.
        
        Args:
            manager: ConnectionManager instance
            interval: Broadcast interval in seconds (default 30)
        """
        self.manager = manager
        self.interval = interval
        self.running = False
        self._task = None
        self.latest_data = {}
    
    async def start(self):
        """Start broadcasting"""
        if self.running:
            logger.warning("Broadcaster is already running")
            return
        
        self.running = True
        self._task = asyncio.create_task(self._broadcast_loop())
        logger.info(f"Ticker broadcaster started with interval {self.interval}s")
    
    async def stop(self):
        """Stop broadcasting"""
        self.running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Ticker broadcaster stopped")
    
    async def _broadcast_loop(self):
        """Main broadcast loop"""
        while self.running:
            try:
                if self.latest_data and self.manager.active_connections:
                    await self.manager.broadcast({
                        "type": "ticker_update",
                        "data": self.latest_data,
                        "timestamp": datetime.utcnow().isoformat()
                    })
            except Exception as e:
                logger.error(f"Error in broadcast loop: {e}")
            
            try:
                await asyncio.sleep(self.interval)
            except asyncio.CancelledError:
                break
    
    def update_data(self, data: dict):
        """Update ticker data to broadcast"""
        self.latest_data = data


async def handle_ws_tickers(
    websocket: WebSocket,
    manager: ConnectionManager,
    broadcaster: TickerBroadcaster
):
    """
    Handle WebSocket connection for real-time ticker updates.
    
    Messages sent to client:
    {
        "type": "ticker_update",
        "data": {
            symbol: {
                "price": float,
                "price_change_24h": float,
                "volume_24h": float,
                "range_status": "ranging|breaking",
                "zscore": float
            },
            ...
        },
        "timestamp": ISO string
    }
    
    Messages received from client:
    {
        "action": "subscribe" | "unsubscribe" | "get_updates",
        "symbols": ["BTCUSDT", "ETHUSDT", ...] (optional)
    }
    """
    await manager.connect(websocket)
    
    try:
        while True:
            # Receive client message
            try:
                data = await asyncio.wait_for(websocket.receive_json(), timeout=60)
            except asyncio.TimeoutError:
                # Send keep-alive
                await manager.send_personal(
                    websocket,
                    {"type": "ping", "timestamp": datetime.utcnow().isoformat()}
                )
                continue
            
            action = data.get("action")
            symbols = data.get("symbols", [])
            
            if action == "subscribe":
                # Client subscribed to specific symbols
                await manager.send_personal(
                    websocket,
                    {
                        "type": "subscribed",
                        "symbols": symbols,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif action == "unsubscribe":
                # Client unsubscribed
                await manager.send_personal(
                    websocket,
                    {
                        "type": "unsubscribed",
                        "symbols": symbols,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            elif action == "get_updates":
                # Send current data immediately
                await manager.send_personal(
                    websocket,
                    {
                        "type": "ticker_update",
                        "data": broadcaster.latest_data,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
            
            else:
                await manager.send_personal(
                    websocket,
                    {
                        "type": "error",
                        "message": f"Unknown action: {action}",
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )
    
    except WebSocketDisconnect:
        manager.disconnect(websocket)
        logger.info("Client disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket)
