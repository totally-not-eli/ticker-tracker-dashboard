from fastapi import APIRouter, Query, HTTPException
from datetime import datetime
from typing import Optional, List
import asyncio
import logging

from app.services.bybit_service import BybitService
from app.services.analysis_service import AnalysisService
from app.services.cache_service import CacheService
from app.models.ticker import (
    TickerListResponse,
    RangeTickerResponse,
    ZScoreResponse,
    TickerAnalysis,
    Ticker,
    RangeAnalysis,
    ZScoreData,
    BollingerBandAnalysis,
    ATRAnalysis,
    PerformanceResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/tickers", tags=["tickers"])

# Global service instances
bybit_service: Optional[BybitService] = None
cache_service: Optional[CacheService] = None


async def init_services(redis_url: str = "redis://localhost:6379"):
    """Initialize services"""
    global bybit_service, cache_service
    bybit_service = BybitService()
    cache_service = CacheService(redis_url)
    await cache_service.connect()


@router.get("/list", response_model=TickerListResponse)
async def get_tickers_list():
    """
    Get all perpetual pairs with current prices.
    
    Returns all available perpetual (derivative) trading pairs from Bybit
    with their current prices and 24h volume.
    """
    if not bybit_service:
        raise HTTPException(status_code=500, detail="Services not initialized")
    
    try:
        # Check cache first
        if cache_service:
            cached = await cache_service.get_tickers_cache()
            if cached:
                return TickerListResponse(
                    tickers=cached["tickers"],
                    total_count=len(cached["tickers"]),
                    timestamp=datetime.utcnow()
                )
        
        # Fetch from Bybit
        tickers_data = await bybit_service.fetch_tickers()
        
        tickers = [
            Ticker(
                symbol=data["symbol"],
                price=data["price"],
                volume_24h=data["volume_24h"],
                price_change_24h=data.get("price_change_24h"),
                updated_at=data["updated_at"]
            )
            for data in tickers_data.values()
        ]
        
        response = {
            "tickers": [t.dict() for t in tickers],
            "total_count": len(tickers),
            "timestamp": datetime.utcnow().isoformat()
        }
        
        # Cache the result
        if cache_service:
            await cache_service.set_tickers_cache(response, ttl=300)
        
        return TickerListResponse(
            tickers=tickers,
            total_count=len(tickers),
            timestamp=datetime.utcnow()
        )
    
    except Exception as e:
        logger.error(f"Error fetching tickers: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/ranging", response_model=RangeTickerResponse)
async def get_ranging_tickers(
    sort_by: str = Query("duration", regex="^(duration|width|atr)$"),
    method: str = Query("all", regex="^(all|bollinger|atr)$")
):
    """
    Get ranging tickers using Bollinger Bands and/or ATR analysis.
    
    Args:
        sort_by: Sort results by 'duration', 'width' (Bollinger), or 'atr'
        method: Analysis method - 'all' (both), 'bollinger', or 'atr'
    
    Returns tickers that are currently ranging with analysis details.
    """
    if not cache_service:
        raise HTTPException(status_code=500, detail="Cache service not initialized")
    
    try:
        # Get all cached analyses
        cached_analyses = await cache_service.get_all_cached_analyses()
        
        if not cached_analyses:
            logger.warning("No cached analyses found - aggregator may still be running")
            return RangeTickerResponse(
                tickers=[],
                total_count=0,
                sort_by=sort_by,
                method=method,
                timestamp=datetime.utcnow()
            )
        
        ranging_tickers = []
        
        # Filter for ranging tickers from cache
        for symbol, analysis in cached_analyses.items():
            try:
                range_data = analysis.get("range_analysis", {})
                
                if not range_data:
                    continue
                
                bb_analysis = range_data.get("bollinger")
                atr_analysis = range_data.get("atr")
                
                # Check if ranging (based on method)
                is_ranging = False
                if method == "bollinger" and bb_analysis and bb_analysis.get("is_ranging"):
                    is_ranging = True
                elif method == "atr" and atr_analysis and atr_analysis.get("is_ranging"):
                    is_ranging = True
                elif method == "all" and bb_analysis and atr_analysis:
                    is_ranging = bb_analysis.get("is_ranging") or atr_analysis.get("is_ranging")
                
                if is_ranging:
                    current_price = analysis.get("current_price", 0)
                    range_analysis = RangeAnalysis(
                        symbol=symbol,
                        bollinger=BollingerBandAnalysis(**bb_analysis) if bb_analysis else None,
                        atr=ATRAnalysis(**atr_analysis) if atr_analysis else None,
                        timestamp=datetime.utcnow()
                    )
                    ranging_tickers.append(range_analysis)
            
            except Exception as e:
                logger.warning(f"Error processing cached analysis for {symbol}: {e}")
                continue
        
        # Sort results
        if sort_by == "duration":
            ranging_tickers.sort(
                key=lambda x: (
                    x.bollinger.duration_days if x.bollinger else 0
                ) if method != "atr" else (
                    x.atr.duration_days if x.atr else 0
                ),
                reverse=True
            )
        elif sort_by == "width" and method != "atr":
            ranging_tickers.sort(
                key=lambda x: x.bollinger.bb_width_pct if x.bollinger else 0,
                reverse=True
            )
        elif sort_by == "atr" and method != "bollinger":
            ranging_tickers.sort(
                key=lambda x: x.atr.atr_pct if x.atr else 0,
                reverse=True
            )
        
        return RangeTickerResponse(
            tickers=ranging_tickers,
            total_count=len(ranging_tickers),
            sort_by=sort_by,
            method=method,
            timestamp=datetime.utcnow()
        )
    
    except Exception as e:
        logger.error(f"Error analyzing ranging tickers: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/zscore", response_model=ZScoreResponse)
async def get_zscore_analysis(
    timeframe: str = Query("daily", regex="^(daily|weekly|monthly|quarterly)$")
):
    """
    Get Z-score analysis for all tickers across selected timeframe.
    
    Z-Score shows how many standard deviations away from the mean a price is.
    Values > 2 or < -2 typically indicate overbought/oversold conditions.
    
    Args:
        timeframe: Analysis timeframe - 'daily', 'weekly', 'monthly', or 'quarterly'
    
    Returns tickers with their Z-scores, sorted by deviation.
    """
    if not bybit_service:
        raise HTTPException(status_code=500, detail="Services not initialized")
    
    try:
        symbols = await bybit_service.fetch_all_deriv_symbols()

        zscore_data = []
        
        # Interval mapping for each timeframe
        interval_map = {
            "daily": "D",
            "weekly": "W",
            "monthly": "M",
            "quarterly": "M"  # Use monthly for quarterly, will aggregate
        }
        
        interval = interval_map[timeframe]
        
        # Analyze each symbol
        for symbol in symbols[:100]:  # Limit for performance
            try:
                klines = await bybit_service.fetch_kline_history(
                    symbol=symbol,
                    interval=interval,
                    limit=100
                )

                if not klines or len(klines) < 30:
                    continue

                # Calculate Z-score
                zscore = AnalysisService.calculate_zscore(
                    [float(k[4]) for k in klines],
                    window=30
                )

                # Get current price
                tickers = await bybit_service.fetch_tickers()
                current_price = tickers.get(symbol, {}).get("price", 0)
                
                zscore_entry = ZScoreData(
                    symbol=symbol,
                    daily=zscore if timeframe == "daily" else 0.0,
                    weekly=zscore if timeframe == "weekly" else 0.0,
                    monthly=zscore if timeframe == "monthly" else 0.0,
                    quarterly=zscore if timeframe == "quarterly" else 0.0,
                    current_price=current_price,
                    timestamp=datetime.utcnow()
                )
                zscore_data.append(zscore_entry)
            
            except Exception as e:
                logger.warning(f"Error calculating Z-score for {symbol}: {e}")
                continue
        
        # Sort by Z-score absolute value (most extreme first)
        zscore_data.sort(
            key=lambda x: abs(
                x.daily if timeframe == "daily" else
                x.weekly if timeframe == "weekly" else
                x.monthly if timeframe == "monthly" else
                x.quarterly
            ),
            reverse=True
        )
        
        return ZScoreResponse(
            tickers=zscore_data,
            total_count=len(zscore_data),
            timeframe=timeframe,
            timestamp=datetime.utcnow()
        )
    
    except Exception as e:
        logger.error(f"Error analyzing Z-scores: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analysis/{symbol}", response_model=TickerAnalysis)
async def get_ticker_analysis(symbol: str):
    """
    Get detailed analysis for a single ticker.
    
    Returns comprehensive analysis including:
    - Range detection (Bollinger Bands + ATR)
    - Z-Scores across all timeframes (daily, weekly, monthly, quarterly)
    
    Args:
        symbol: Trading pair (e.g., 'BTCUSDT')
    
    Returns complete analysis data for the ticker.
    """
    if not bybit_service:
        raise HTTPException(status_code=500, detail="Services not initialized")
    
    try:
        # Check cache first
        if cache_service:
            cached = await cache_service.get_analysis_cache(symbol)
            if cached:
                return TickerAnalysis(**cached)
        
        # Fetch kline data across all timeframes
        klines_daily = await bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="D",
            limit=100
        )
        klines_weekly = await bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="W",
            limit=100
        )
        klines_monthly = await bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="M",
            limit=100
        )
        klines_quarterly = await bybit_service.fetch_kline_history(
            symbol=symbol,
            interval="M",
            limit=100
        )
        tickers = await bybit_service.fetch_tickers()
        
        current_price = tickers.get(symbol, {}).get("price", 0)
        
        if not klines_daily:
            raise HTTPException(status_code=404, detail=f"Symbol {symbol} not found")
        
        # Calculate range analysis
        bb_analysis = AnalysisService.detect_range_bollinger(klines_daily)
        atr_analysis = AnalysisService.detect_range_atr(klines_daily)
        
        # Calculate Z-scores
        zscore_values = AnalysisService.calculate_zscore_multi(
            symbol=symbol,
            klines_daily=klines_daily,
            klines_weekly=klines_weekly,
            klines_monthly=klines_monthly,
            klines_quarterly=klines_quarterly
        )
        
        # Build response
        range_analysis = RangeAnalysis(
            symbol=symbol,
            bollinger=BollingerBandAnalysis(**bb_analysis),
            atr=ATRAnalysis(**atr_analysis),
            timestamp=datetime.utcnow()
        )
        
        zscore_analysis = ZScoreData(
            symbol=symbol,
            daily=zscore_values["daily"],
            weekly=zscore_values["weekly"],
            monthly=zscore_values["monthly"],
            quarterly=zscore_values["quarterly"],
            current_price=current_price,
            timestamp=datetime.utcnow()
        )
        
        analysis = TickerAnalysis(
            symbol=symbol,
            current_price=current_price,
            range_analysis=range_analysis,
            zscore_analysis=zscore_analysis,
            timestamp=datetime.utcnow()
        )
        
        # Cache the result
        if cache_service:
            await cache_service.set_analysis_cache(
                symbol,
                analysis.dict(default=str),
                ttl=300
            )
        
        return analysis
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing {symbol}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/performance", response_model=PerformanceResponse)
async def get_performance_history(
    symbols: str = Query(..., description="Comma-separated list of symbols"),
    interval: str = Query("D", regex="^(1|5|15|30|60|240|D|W|M)$"),
    limit: int = Query(365, ge=1, le=1000),
):
    """
    Get historical kline data for multiple symbols (for performance charts).

    Args:
        symbols: Comma-separated symbols (e.g., 'BTCUSDT,ETHUSDT,SOLUSDT')
        interval: Kline interval (default: 'D' for daily)
        limit: Number of candles per symbol (default: 365, max: 1000)
    """
    if not bybit_service:
        raise HTTPException(status_code=500, detail="Services not initialized")

    symbol_list: List[str] = [s.strip() for s in symbols.split(",") if s.strip()]
    if not symbol_list:
        raise HTTPException(status_code=400, detail="No symbols provided")
    if len(symbol_list) > 50:
        raise HTTPException(status_code=400, detail="Maximum 50 symbols per request")

    try:
        async def fetch_one(symbol: str):
            klines = await bybit_service.fetch_kline_history(
                symbol=symbol, interval=interval, limit=limit
            )
            return symbol, klines

        results = await asyncio.gather(
            *[fetch_one(s) for s in symbol_list],
            return_exceptions=True,
        )

        symbols_data: dict[str, list] = {}
        for result in results:
            if isinstance(result, Exception):
                logger.warning(f"Error fetching kline: {result}")
                continue
            symbol, klines = result
            if klines:
                symbols_data[symbol] = klines

        return PerformanceResponse(
            symbols=symbols_data,
            interval=interval,
            timestamp=datetime.utcnow(),
        )

    except Exception as e:
        logger.error(f"Error fetching performance data: {e}")
        raise HTTPException(status_code=500, detail=str(e))
