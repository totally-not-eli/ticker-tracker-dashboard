import json
import redis.asyncio as redis
import logging
from typing import Optional, Dict, List, Any
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class DateTimeEncoder(json.JSONEncoder):
    """Custom JSON encoder for datetime objects and other special types"""
    def default(self, obj):
        # Only handle datetime and timedelta
        if isinstance(obj, datetime):
            return obj.isoformat()
        if isinstance(obj, timedelta):
            return obj.total_seconds()
        # For everything else, let the parent class handle it or raise an error
        return super().default(obj)


class CacheService:
    """Service for caching ticker data using Redis"""
    
    def __init__(self, redis_url: str = "redis://localhost:6379"):
        self.redis_url = redis_url
        self.redis: Optional[redis.Redis] = None
    
    async def connect(self):
        """Connect to Redis"""
        try:
            self.redis = await redis.from_url(
                self.redis_url,
                encoding="utf8",
                decode_responses=True
            )
            await self.redis.ping()
            logger.info("Connected to Redis")
        except Exception as e:
            logger.error(f"Failed to connect to Redis: {e}")
            self.redis = None
    
    async def disconnect(self):
        """Disconnect from Redis"""
        if self.redis:
            await self.redis.close()
            logger.info("Disconnected from Redis")
    
    async def get_tickers_cache(self) -> Optional[Dict]:
        """Get cached tickers list"""
        if not self.redis:
            return None
        
        try:
            data = await self.redis.get("tickers:all")
            if data:
                return json.loads(data)
        except Exception as e:
            logger.error(f"Error getting tickers cache: {e}")
        
        return None
    
    async def set_tickers_cache(self, data: Dict, ttl: int = 300):
        """
        Cache tickers data.
        
        Args:
            data: Tickers data to cache
            ttl: Time to live in seconds (default 5 minutes)
        """
        if not self.redis:
            return
        
        try:
            await self.redis.setex(
                "tickers:all",
                ttl,
                json.dumps(data, cls=DateTimeEncoder)
            )
        except Exception as e:
            logger.error(f"Error setting tickers cache: {e}")
    
    async def get_analysis_cache(self, symbol: str) -> Optional[Dict]:
        """Get cached analysis for a symbol"""
        if not self.redis:
            return None
        
        try:
            data = await self.redis.get(f"analysis:{symbol}")
            if data:
                return json.loads(data)
        except Exception as e:
            logger.error(f"Error getting analysis cache for {symbol}: {e}")
        
        return None
    
    async def set_analysis_cache(
        self, 
        symbol: str, 
        data: Dict, 
        ttl: int = 300
    ):
        """
        Cache analysis data for a symbol.
        
        Args:
            symbol: Trading pair
            data: Analysis data
            ttl: Time to live in seconds
        """
        if not self.redis:
            return
        
        try:
            await self.redis.setex(
                f"analysis:{symbol}",
                ttl,
                json.dumps(data, cls=DateTimeEncoder)
            )
        except Exception as e:
            logger.error(f"Error setting analysis cache for {symbol}: {e}")
    
    async def invalidate_ticker(self, symbol: str):
        """Invalidate cache for a specific ticker"""
        if not self.redis:
            return
        
        try:
            await self.redis.delete(f"analysis:{symbol}")
            logger.info(f"Invalidated cache for {symbol}")
        except Exception as e:
            logger.error(f"Error invalidating cache for {symbol}: {e}")
    
    async def invalidate_all(self):
        """Invalidate all caches"""
        if not self.redis:
            return
        
        try:
            await self.redis.delete("tickers:all")
            # Delete all analysis caches
            cursor = 0
            while True:
                cursor, keys = await self.redis.scan(
                    cursor,
                    match="analysis:*",
                    count=100
                )
                if keys:
                    await self.redis.delete(*keys)
                if cursor == 0:
                    break
            logger.info("Invalidated all caches")
        except Exception as e:
            logger.error(f"Error invalidating all caches: {e}")
    
    async def get_all_cached_analyses(self) -> Dict[str, Dict]:
        """Get all cached analyses"""
        if not self.redis:
            return {}
        
        analyses = {}
        try:
            cursor = 0
            while True:
                cursor, keys = await self.redis.scan(
                    cursor,
                    match="analysis:*",
                    count=100
                )
                for key in keys:
                    symbol = key.replace("analysis:", "")
                    data = await self.redis.get(key)
                    if data:
                        analyses[symbol] = json.loads(data)
                if cursor == 0:
                    break
        except Exception as e:
            logger.error(f"Error getting all cached analyses: {e}")
        
        return analyses
    
    async def set_kline_cache(
        self,
        symbol: str,
        interval: str,
        klines: List,
        ttl: int = 3600
    ):
        """Cache kline data"""
        if not self.redis:
            return
        
        try:
            await self.redis.setex(
                f"klines:{symbol}:{interval}",
                ttl,
                json.dumps(klines, cls=DateTimeEncoder)
            )
        except Exception as e:
            logger.error(f"Error caching klines for {symbol}: {e}")
    
    async def get_kline_cache(self, symbol: str, interval: str) -> Optional[List]:
        """Get cached kline data"""
        if not self.redis:
            return None
        
        try:
            data = await self.redis.get(f"klines:{symbol}:{interval}")
            if data:
                return json.loads(data)
        except Exception as e:
            logger.error(f"Error getting kline cache for {symbol}: {e}")
        
        return None
