from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class Ticker(BaseModel):
    """Current ticker data"""
    symbol: str
    price: float
    volume_24h: float
    price_change_24h: Optional[float] = None
    updated_at: datetime


class PerformanceResponse(BaseModel):
    """Response for historical performance data"""
    symbols: dict[str, list[list]]  # symbol -> [[timestamp, open, high, low, close, volume, turnover], ...]
    interval: str
    timestamp: datetime


class PriceHistory(BaseModel):
    """Historical price data point"""
    symbol: str
    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float


class BollingerBandAnalysis(BaseModel):
    """Bollinger Bands analysis result"""
    is_ranging: bool
    duration_days: int
    bb_width_pct: float
    upper_band: float
    middle_band: float
    lower_band: float
    current_price: float


class ATRAnalysis(BaseModel):
    """ATR volatility analysis result"""
    is_ranging: bool
    duration_days: int
    atr_pct: float
    atr_value: float
    current_price: float


class RangeAnalysis(BaseModel):
    """Combined range analysis"""
    symbol: str
    bollinger: BollingerBandAnalysis
    atr: ATRAnalysis
    timestamp: datetime


class ZScoreData(BaseModel):
    """Z-Score analysis across multiple timeframes"""
    symbol: str
    daily: float
    weekly: float
    monthly: float
    quarterly: float
    current_price: float
    timestamp: datetime


class TickerAnalysis(BaseModel):
    """Complete analysis for a single ticker"""
    symbol: str
    current_price: float
    range_analysis: RangeAnalysis
    zscore_analysis: ZScoreData
    timestamp: datetime


class TickerListResponse(BaseModel):
    """Response for ticker list"""
    tickers: list[Ticker]
    total_count: int
    timestamp: datetime


class RangeTickerResponse(BaseModel):
    """Response for ranging tickers"""
    tickers: list[RangeAnalysis]
    total_count: int
    sort_by: str
    method: str
    timestamp: datetime


class ZScoreResponse(BaseModel):
    """Response for Z-score analysis"""
    tickers: list[ZScoreData]
    total_count: int
    timeframe: str
    timestamp: datetime
