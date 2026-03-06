import aiohttp
import logging
from typing import Optional, Dict, List
from datetime import datetime

logger = logging.getLogger(__name__)


class BybitService:
    """Service for fetching data from Bybit API"""

    BASE_URL = "https://api.bybit.com"
    API_VERSION = "/v5"

    def __init__(self):
        self.session: Optional[aiohttp.ClientSession] = None

    async def ensure_session(self):
        """Create session if it doesn't exist or was closed."""
        if self.session is None or self.session.closed:
            self.session = aiohttp.ClientSession()

    async def close(self):
        """Close the session."""
        if self.session and not self.session.closed:
            await self.session.close()
            self.session = None

    async def _make_request(
        self,
        method: str,
        endpoint: str,
        params: Optional[Dict] = None
    ) -> Dict:
        """Make API request to Bybit"""
        await self.ensure_session()

        url = f"{self.BASE_URL}{self.API_VERSION}{endpoint}"

        try:
            async with self.session.request(
                method,
                url,
                params=params,
                timeout=aiohttp.ClientTimeout(total=30)
            ) as response:
                if response.status == 200:
                    return await response.json()
                else:
                    logger.error(f"Bybit API error: {response.status}")
                    return {"retCode": response.status, "result": None}
        except Exception as e:
            logger.error(f"Error making request to Bybit: {e}")
            return {"retCode": -1, "result": None}
    
    async def fetch_all_deriv_symbols(self) -> List[str]:
        """
        Fetch all perpetual pairs from Bybit.
        Returns list of symbol strings (e.g., ['BTCUSDT', 'ETHUSDT', ...])
        """
        symbols = []
        
        # Fetch linear (USDT perpetuals)
        data = await self._make_request(
            "GET",
            "/market/tickers",
            params={"category": "linear"}
        )
        
        if data.get("retCode") == 0 and data.get("result", {}).get("list"):
            for ticker in data["result"]["list"]:
                symbols.append(ticker["symbol"])
        
        # Fetch inverse (Inverse perpetuals)
        data = await self._make_request(
            "GET",
            "/market/tickers",
            params={"category": "inverse"}
        )
        
        if data.get("retCode") == 0 and data.get("result", {}).get("list"):
            for ticker in data["result"]["list"]:
                symbols.append(ticker["symbol"])
        
        logger.info(f"Fetched {len(symbols)} symbols from Bybit")
        return sorted(list(set(symbols)))  # Remove duplicates and sort
    
    async def fetch_latest_klines(
        self, 
        symbol: str, 
        interval: str = "D"
    ) -> List[Dict]:
        """
        Fetch latest klines for a symbol.
        
        Args:
            symbol: Trading pair (e.g., 'BTCUSDT')
            interval: Kline interval ('1', '5', '15', '30', '60', '240', 'D', 'W', 'M')
        
        Returns:
            List of kline data [timestamp, open, high, low, close, volume, turnover]
        """
        # Try linear first
        data = await self._make_request(
            "GET",
            "/market/kline",
            params={
                "category": "linear",
                "symbol": symbol,
                "interval": interval,
                "limit": 1
            }
        )
        
        # If not found, try inverse
        if data.get("retCode") != 0 or not data.get("result", {}).get("list"):
            data = await self._make_request(
                "GET",
                "/market/kline",
                params={
                    "category": "inverse",
                    "symbol": symbol,
                    "interval": interval,
                    "limit": 1
                }
            )
        
        if data.get("retCode") == 0:
            return data.get("result", {}).get("list", [])
        
        return []
    
    async def fetch_tickers(self) -> Dict[str, Dict]:
        """
        Fetch latest prices for all perpetual pairs.
        
        Returns:
            Dict with symbol as key: {
                'symbol': str,
                'price': float,
                'volume_24h': float,
                'price_change_24h': float,
                'updated_at': datetime
            }
        """
        tickers_data = {}
        
        # Fetch linear tickers
        data = await self._make_request(
            "GET",
            "/market/tickers",
            params={"category": "linear"}
        )
        
        if data.get("retCode") == 0:
            for ticker in data.get("result", {}).get("list", []):
                tickers_data[ticker["symbol"]] = {
                    "symbol": ticker["symbol"],
                    "price": float(ticker.get("lastPrice", 0)),
                    "volume_24h": float(ticker.get("turnover24h", 0)),
                    "price_change_24h": float(ticker.get("price24hPcnt", 0)),
                    "updated_at": datetime.utcnow()
                }
        
        # Fetch inverse tickers
        data = await self._make_request(
            "GET",
            "/market/tickers",
            params={"category": "inverse"}
        )
        
        if data.get("retCode") == 0:
            for ticker in data.get("result", {}).get("list", []):
                tickers_data[ticker["symbol"]] = {
                    "symbol": ticker["symbol"],
                    "price": float(ticker.get("lastPrice", 0)),
                    "volume_24h": float(ticker.get("turnover24h", 0)),
                    "price_change_24h": float(ticker.get("price24hPcnt", 0)),
                    "updated_at": datetime.utcnow()
                }
        
        logger.info(f"Fetched {len(tickers_data)} tickers")
        return tickers_data
    
    async def fetch_kline_history(
        self, 
        symbol: str, 
        interval: str, 
        limit: int = 200
    ) -> List[List]:
        """
        Fetch historical klines for a symbol.
        
        Args:
            symbol: Trading pair
            interval: Kline interval
            limit: Number of candles to fetch (max 1000)
        
        Returns:
            List of kline data points [[timestamp, open, high, low, close, volume, turnover], ...]
        """
        limit = min(limit, 1000)  # Cap at 1000
        
        # Try linear first
        data = await self._make_request(
            "GET",
            "/market/kline",
            params={
                "category": "linear",
                "symbol": symbol,
                "interval": interval,
                "limit": limit
            }
        )
        
        # If not found, try inverse
        if data.get("retCode") != 0 or not data.get("result", {}).get("list"):
            data = await self._make_request(
                "GET",
                "/market/kline",
                params={
                    "category": "inverse",
                    "symbol": symbol,
                    "interval": interval,
                    "limit": limit
                }
            )
        
        if data.get("retCode") == 0:
            return data.get("result", {}).get("list", [])
        
        return []
