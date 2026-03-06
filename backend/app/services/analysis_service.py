import numpy as np
import pandas as pd
from typing import List, Dict, Tuple
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)


class AnalysisService:
    """Service for technical analysis calculations"""
    
    @staticmethod
    def calculate_zscore(prices: List[float], window: int = 30) -> float:
        """
        Calculate Z-Score for a list of prices.
        
        Z-Score = (current_price - mean) / std_dev
        
        Args:
            prices: List of prices
            window: Window size for calculation
        
        Returns:
            Z-Score value
        """
        if len(prices) < 2:
            return 0.0
        
        prices_array = np.array(prices[-window:])
        mean = np.mean(prices_array)
        std_dev = np.std(prices_array)
        
        if std_dev == 0:
            return 0.0
        
        current_price = prices[-1]
        zscore = (current_price - mean) / std_dev
        
        return float(zscore)
    
    @staticmethod
    def calculate_zscore_multi(
        symbol: str,
        klines_daily: List[List],
        klines_weekly: List[List],
        klines_monthly: List[List],
        klines_quarterly: List[List]
    ) -> Dict[str, float]:
        """
        Calculate Z-Scores across multiple timeframes.
        
        Args:
            symbol: Trading pair
            klines_daily: Daily klines (last 30 candles)
            klines_weekly: Weekly klines (last 30 candles)
            klines_monthly: Monthly klines (last 30 candles)
            klines_quarterly: Quarterly klines (last 30 candles)
        
        Returns:
            Dict with z-scores for each timeframe
        """
        # Extract close prices (index 4 in kline data)
        daily_prices = [float(k[4]) for k in klines_daily]
        weekly_prices = [float(k[4]) for k in klines_weekly]
        monthly_prices = [float(k[4]) for k in klines_monthly]
        quarterly_prices = [float(k[4]) for k in klines_quarterly]
        
        return {
            "daily": AnalysisService.calculate_zscore(daily_prices, window=30),
            "weekly": AnalysisService.calculate_zscore(weekly_prices, window=30),
            "monthly": AnalysisService.calculate_zscore(monthly_prices, window=30),
            "quarterly": AnalysisService.calculate_zscore(quarterly_prices, window=30),
        }
    
    @staticmethod
    def detect_range_bollinger(
        klines: List[List],
        period: int = 20,
        std_dev: int = 2
    ) -> Dict:
        """
        Detect if price is ranging using Bollinger Bands.
        
        Args:
            klines: List of kline data [[timestamp, open, high, low, close, volume, turnover], ...]
            period: SMA period (default 20)
            std_dev: Standard deviation multiplier (default 2)
        
        Returns:
            {
                'is_ranging': bool,
                'duration_days': int,
                'bb_width_pct': float,
                'upper_band': float,
                'middle_band': float,
                'lower_band': float,
                'current_price': float
            }
        """
        if len(klines) < period + 1:
            return {
                "is_ranging": False,
                "duration_days": 0,
                "bb_width_pct": 0.0,
                "upper_band": 0.0,
                "middle_band": 0.0,
                "lower_band": 0.0,
                "current_price": 0.0
            }
        
        # Extract close prices
        closes = np.array([float(k[4]) for k in klines])
        
        # Calculate SMA (middle band)
        sma = np.mean(closes[-period:])
        
        # Calculate standard deviation
        std = np.std(closes[-period:])
        
        # Calculate bands
        upper_band = sma + (std_dev * std)
        lower_band = sma - (std_dev * std)
        
        # Current price
        current_price = closes[-1]
        
        # Band width as percentage of current price
        bb_width = upper_band - lower_band
        bb_width_pct = (bb_width / current_price) * 100 if current_price != 0 else 0
        
        # Check if ranging (bandwidth < 5%)
        is_ranging = bb_width_pct < 5.0
        
        # Estimate duration by counting consecutive candles within bands
        duration_days = 0
        for close in reversed(closes):
            if lower_band <= close <= upper_band:
                duration_days += 1
            else:
                break
        
        return {
            "is_ranging": is_ranging,
            "duration_days": duration_days,
            "bb_width_pct": float(bb_width_pct),
            "upper_band": float(upper_band),
            "middle_band": float(sma),
            "lower_band": float(lower_band),
            "current_price": float(current_price)
        }
    
    @staticmethod
    def detect_range_atr(
        klines: List[List],
        period: int = 14,
        threshold: float = 2.0
    ) -> Dict:
        """
        Detect if price is ranging using ATR (Average True Range).
        
        Args:
            klines: List of kline data [[timestamp, open, high, low, close, volume, turnover], ...]
            period: ATR period (default 14)
            threshold: Threshold percentage for ranging (default 2%)
        
        Returns:
            {
                'is_ranging': bool,
                'duration_days': int,
                'atr_pct': float,
                'atr_value': float,
                'current_price': float
            }
        """
        if len(klines) < period + 1:
            return {
                "is_ranging": False,
                "duration_days": 0,
                "atr_pct": 0.0,
                "atr_value": 0.0,
                "current_price": 0.0
            }
        
        # Extract OHLC data
        opens = np.array([float(k[1]) for k in klines])
        highs = np.array([float(k[2]) for k in klines])
        lows = np.array([float(k[3]) for k in klines])
        closes = np.array([float(k[4]) for k in klines])
        
        # Calculate True Range
        tr1 = highs - lows
        tr2 = np.abs(highs - np.roll(closes, 1))
        tr3 = np.abs(lows - np.roll(closes, 1))
        tr = np.maximum(tr1, np.maximum(tr2, tr3))
        
        # Calculate ATR
        atr = np.mean(tr[-period:])
        
        # Current price and ATR as percentage
        current_price = closes[-1]
        atr_pct = (atr / current_price) * 100 if current_price != 0 else 0
        
        # Check if ranging (ATR < 2%)
        is_ranging = atr_pct < threshold
        
        # Estimate duration by counting consecutive low-volatility candles
        duration_days = 0
        for i in range(len(tr) - 1, -1, -1):
            if (tr[i] / current_price) * 100 < threshold:
                duration_days += 1
            else:
                break
        
        return {
            "is_ranging": is_ranging,
            "duration_days": duration_days,
            "atr_pct": float(atr_pct),
            "atr_value": float(atr),
            "current_price": float(current_price)
        }
