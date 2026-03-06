import asyncio
import logging
from typing import Optional
from datetime import datetime

from app.services.bybit_service import BybitService
from app.services.analysis_service import AnalysisService
from app.services.cache_service import CacheService

logger = logging.getLogger(__name__)


class DataAggregator:
    """Background task for aggregating ticker data"""
    
    def __init__(
        self,
        bybit_service: BybitService,
        cache_service: CacheService,
        interval: int = 180
    ):
        """
        Initialize data aggregator.
        
        Args:
            bybit_service: Bybit API service
            cache_service: Cache service
            interval: Update interval in seconds (default 60)
        """
        self.bybit_service = bybit_service
        self.cache_service = cache_service
        self.interval = interval
        self.running = False
        self._task: Optional[asyncio.Task] = None
    
    async def start(self):
        """Start the background aggregation task"""
        if self.running:
            logger.warning("Data aggregator is already running")
            return
        
        self.running = True
        self._task = asyncio.create_task(self._aggregate_loop())
        logger.info(f"Data aggregator started with interval {self.interval}s")
    
    async def stop(self):
        """Stop the background aggregation task"""
        self.running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Data aggregator stopped")
    
    async def _aggregate_loop(self):
        """Main aggregation loop"""
        while self.running:
            try:
                await self._aggregate_ticker_data()
            except Exception as e:
                logger.error(f"Error in aggregation loop: {e}")
            
            # Wait for next iteration
            try:
                await asyncio.sleep(self.interval)
            except asyncio.CancelledError:
                break
    
    async def _aggregate_ticker_data(self):
        """
        Aggregate data for all tickers.
        
        Process:
        1. Fetch all perpetual symbols from Bybit
        2. For each symbol:
           - Fetch latest daily klines
           - Calculate Z-scores (multi-timeframe)
           - Detect ranges (Bollinger + ATR)
           - Cache results
        """
        logger.info("Starting ticker data aggregation...")
        
        try:
            # Fetch all symbols
            symbols = await self.bybit_service.fetch_all_deriv_symbols()
            tickers_data = await self.bybit_service.fetch_tickers()
            
            logger.info(f"Aggregating data for {len(symbols)} symbols")
            
            # Cache tickers
            if self.cache_service:
                tickers_list = [
                    {
                        "symbol": data["symbol"],
                        "price": data["price"],
                        "volume_24h": data["volume_24h"],
                        "price_change_24h": data["price_change_24h"],
                        "updated_at": data["updated_at"].isoformat()
                    }
                    for data in tickers_data.values()
                ]
                
                await self.cache_service.set_tickers_cache(
                    {
                        "tickers": tickers_list,
                        "timestamp": datetime.utcnow().isoformat()
                    },
                    ttl=300
                )
            
            # Analyze each symbol
            successful = 0
            failed = 0
            
            for symbol in symbols:
                try:
                    await self._analyze_symbol(symbol)
                    successful += 1
                except Exception as e:
                    logger.warning(f"Error analyzing {symbol}: {e}")
                    failed += 1
                
                # Small delay to avoid rate limiting
                await asyncio.sleep(0.1)
            
            logger.info(
                f"Aggregation completed: {successful} successful, {failed} failed"
            )
        
        except Exception as e:
            logger.error(f"Error during aggregation: {e}")
    
    async def _analyze_symbol(self, symbol: str):
        """
        Analyze a single symbol and cache results.
        
        Args:
            symbol: Trading pair to analyze
        """
        # Fetch klines
        klines_daily = await self.bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="D",
            limit=100
        )
        klines_weekly = await self.bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="W",
            limit=100
        )
        klines_monthly = await self.bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="M",
            limit=100
        )
        
        if not klines_daily or len(klines_daily) < 20:
            return
        
        # Calculate range analysis
        bb_analysis = AnalysisService.detect_range_bollinger(klines_daily)
        atr_analysis = AnalysisService.detect_range_atr(klines_daily)
        
        # Calculate Z-scores
        zscore_values = AnalysisService.calculate_zscore_multi(
            symbol=symbol,
            klines_daily=klines_daily,
            klines_weekly=klines_weekly,
            klines_monthly=klines_monthly,
            klines_quarterly=klines_monthly  # Use monthly for quarterly
        )
        
        # Cache analysis
        if self.cache_service:
            # Ensure all boolean values are actual booleans, not strings
            bb_analysis = dict(bb_analysis)  # Make a copy
            bb_analysis["is_ranging"] = bool(bb_analysis["is_ranging"])  # Ensure it's a bool
            
            atr_analysis = dict(atr_analysis)  # Make a copy
            atr_analysis["is_ranging"] = bool(atr_analysis["is_ranging"])  # Ensure it's a bool
            
            analysis_data = {
                "symbol": symbol,
                "current_price": float(klines_daily[-1][4]) if klines_daily else 0,
                "range_analysis": {
                    "symbol": symbol,
                    "bollinger": bb_analysis,
                    "atr": atr_analysis,
                    "timestamp": datetime.utcnow().isoformat()
                },
                "zscore_analysis": {
                    "symbol": symbol,
                    "daily": zscore_values["daily"],
                    "weekly": zscore_values["weekly"],
                    "monthly": zscore_values["monthly"],
                    "quarterly": zscore_values["quarterly"],
                    "current_price": float(klines_daily[-1][4]) if klines_daily else 0,
                    "timestamp": datetime.utcnow().isoformat()
                },
                "timestamp": datetime.utcnow().isoformat()
            }
            
            await self.cache_service.set_analysis_cache(
                symbol,
                analysis_data,
                ttl=300
            )
