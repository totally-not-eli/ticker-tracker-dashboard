# Ticker Tracker Dashboard

Real-time crypto ticker analysis dashboard. Identify ranging cryptocurrencies and outperformers using Z-score analysis with BTC as denominator.

## Features

### 1. Range Tracker
- Display cryptocurrencies ranging between two price levels
- Show duration (N days) that ticker has been ranging
- Visual indicators for range boundaries
- Sort by duration, range size, volatility

### 2. Z-Score Dashboard
- Calculate Z-scores for all tickers relative to BTC
- Identify outperformers (positive Z-score) vs underperformers
- Real-time updates
- Historical Z-score trends
- Correlation matrix with BTC

## Data Source
- **Exchange**: Bybit
- **Method**: Bybit API listings
- **Update Frequency**: Real-time (configurable)

## Project Structure
```
.
├── README.md
├── package.json (if Node)
├── requirements.txt (if Python)
├── .env.example
├── backend/ (if full-stack)
│   ├── app/
│   ├── config/
│   └── requirements.txt
├── frontend/ (if Next.js)
│   ├── app/
│   ├── components/
│   └── package.json
└── docs/
    └── API.md
```

## Getting Started
- [ ] Decide on tech stack
- [ ] Setup project environment
- [ ] Integrate Bybit API
- [ ] Build range detection logic
- [ ] Build Z-score calculator
- [ ] Create dashboard UI
- [ ] Add real-time updates

## Tech Stack
TBD
