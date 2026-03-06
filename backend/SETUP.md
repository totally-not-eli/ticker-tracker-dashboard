# Ticker Tracker Dashboard - Backend Setup

## Prerequisites

- Python 3.11+
- Redis server running locally (or configure REDIS_URL)
- pip/venv for package management

## Installation

1. **Create virtual environment:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. **Install dependencies:**
```bash
pip install -r requirements.txt
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env if needed (defaults should work for local development)
```

## Running the Server

### Option 1: Direct (Development)
```bash
python main.py
```

### Option 2: Uvicorn (Production)
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at: `http://localhost:8000`
Interactive API docs: `http://localhost:8000/docs`

## API Endpoints

### 1. Get All Tickers
```
GET /api/v1/tickers/list
```
Returns all available perpetual pairs with current prices.

### 2. Get Ranging Tickers
```
GET /api/v1/tickers/ranging?sort_by=duration&method=all
```
Parameters:
- `sort_by`: `duration` | `width` | `atr`
- `method`: `all` | `bollinger` | `atr`

Returns tickers that are currently ranging.

### 3. Get Z-Score Analysis
```
GET /api/v1/tickers/zscore?timeframe=daily
```
Parameters:
- `timeframe`: `daily` | `weekly` | `monthly` | `quarterly`

Returns Z-score analysis for all tickers.

### 4. Get Single Ticker Analysis
```
GET /api/v1/analysis/{symbol}
```
Example: `/api/v1/analysis/BTCUSDT`

Returns comprehensive analysis including ranges and Z-scores.

### 5. WebSocket Real-time Updates
```
WebSocket ws://localhost:8000/ws/tickers
```

Subscribe to real-time ticker updates:
```json
{
  "action": "subscribe",
  "symbols": ["BTCUSDT", "ETHUSDT"]
}
```

## Background Tasks

The server automatically runs a data aggregation task that:
1. Fetches all perpetual symbols from Bybit every 60 seconds
2. Calculates Z-scores and range analysis
3. Caches results in Redis (5-minute TTL)
4. Broadcasts updates via WebSocket every 30 seconds

## Caching

All analysis results are cached in Redis with a 5-minute TTL. This significantly improves performance for repeated requests.

Cache keys:
- `tickers:all` - All tickers with prices
- `analysis:{symbol}` - Analysis for specific symbol
- `klines:{symbol}:{interval}` - OHLC data

## Technical Details

### Z-Score Calculation
Measures how many standard deviations a price is from the mean.
```
Z = (price - mean) / std_dev
```
- Z > 2: Potentially overbought
- Z < -2: Potentially oversold

### Bollinger Bands
Range detection using standard deviations:
- **Middle Band**: 20-day SMA
- **Upper Band**: Middle + (2 × StdDev)
- **Lower Band**: Middle - (2 × StdDev)
- **Ranging**: Band width < 5% of current price

### ATR (Average True Range)
Volatility measurement:
- **ATR**: Average of true ranges over 14 periods
- **Ranging**: ATR < 2% of current price

## Testing

### Using cURL

```bash
# Get ticker list
curl http://localhost:8000/api/v1/tickers/list

# Get ranging tickers
curl http://localhost:8000/api/v1/tickers/ranging?method=bollinger&sort_by=duration

# Get Z-score analysis
curl http://localhost:8000/api/v1/tickers/zscore?timeframe=daily

# Get specific ticker analysis
curl http://localhost:8000/api/v1/analysis/BTCUSDT

# Health check
curl http://localhost:8000/health
```

### Using Python

```python
import aiohttp
import asyncio

async def test():
    async with aiohttp.ClientSession() as session:
        # Get tickers
        async with session.get('http://localhost:8000/api/v1/tickers/list') as resp:
            data = await resp.json()
            print(f"Total tickers: {data['total_count']}")
        
        # Get analysis for BTCUSDT
        async with session.get('http://localhost:8000/api/v1/analysis/BTCUSDT') as resp:
            data = await resp.json()
            print(f"BTC Analysis: {data}")

asyncio.run(test())
```

### Using WebSocket (JavaScript)

```javascript
const ws = new WebSocket('ws://localhost:8000/ws/tickers');

ws.onopen = () => {
  // Subscribe to specific symbols
  ws.send(JSON.stringify({
    action: 'subscribe',
    symbols: ['BTCUSDT', 'ETHUSDT']
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Ticker update:', message);
};
```

## Performance Notes

1. **First request takes longer** - Data needs to be fetched from Bybit
2. **Subsequent requests are fast** - Results are cached in Redis
3. **WebSocket is optimal** for real-time applications - Updates broadcast every 30 seconds
4. **Rate limiting** - Bybit API has rate limits; aggregator uses 0.1s delay between symbols

## Troubleshooting

### Connection refused to Redis
- Ensure Redis is running: `redis-cli ping`
- Check REDIS_URL in .env file
- If Redis is unavailable, caching will be disabled but API will still work

### No data returned
- Wait 60 seconds for the aggregator to fetch data
- Check `/health` endpoint to see if service is running
- Check logs for errors

### WebSocket connection fails
- Ensure you're using `ws://` not `http://`
- Check CORS configuration in .env

## Architecture

```
backend/
├── main.py                    # FastAPI application
├── app/
│   ├── models/
│   │   └── ticker.py         # Data models
│   ├── services/
│   │   ├── bybit_service.py  # Bybit API integration
│   │   ├── analysis_service.py # Technical analysis
│   │   └── cache_service.py  # Redis caching
│   ├── routes/
│   │   └── tickers.py        # API endpoints
│   ├── tasks/
│   │   └── data_aggregator.py # Background task
│   └── websocket.py          # WebSocket handlers
└── requirements.txt          # Python dependencies
```

## What's Implemented

✅ Bybit API integration (fetch symbols, tickers, klines)
✅ Z-Score analysis (daily, weekly, monthly, quarterly)
✅ Bollinger Bands range detection
✅ ATR volatility analysis
✅ Redis caching with configurable TTL
✅ Background data aggregation task
✅ WebSocket real-time updates
✅ Comprehensive REST API
✅ Error handling and logging
✅ FastAPI auto-documentation (/docs)

## Next Steps

1. Deploy to production (Docker, Kubernetes, etc.)
2. Add database persistence for historical data
3. Implement user authentication
4. Add more technical indicators
5. Create frontend dashboard
6. Set up monitoring and alerts
