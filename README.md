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

## Tech Stack
- **Frontend**: Next.js 15 + React 19 + TypeScript
- **Backend**: FastAPI + Python 3.11
- **Database**: PostgreSQL (Supabase compatible)
- **Cache**: Redis
- **UI**: Tailwind CSS + Recharts
- **Data Processing**: NumPy + Pandas

## Project Structure
```
.
├── README.md
├── docker-compose.yml
├── .gitignore
├── backend/
│   ├── main.py (FastAPI app)
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   └── [services]/ (TBD)
└── frontend/
    ├── app/ (Next.js App Router)
    │   ├── page.tsx (Home)
    │   ├── layout.tsx
    │   └── globals.css
    ├── package.json
    ├── tsconfig.json
    ├── next.config.js
    ├── Dockerfile
    └── .env.example
```

## Quick Start

### Option 1: Docker Compose (Recommended)
```bash
docker-compose up -d
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
# Docs: http://localhost:8000/docs
```

### Option 2: Local Development

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your config
uvicorn main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local with your config
npm run dev
```

## Environment Variables

**Backend** (`backend/.env`):
```
DATABASE_URL=postgresql://user:password@localhost:5432/ticker_tracker
REDIS_URL=redis://localhost:6379
CORS_ORIGINS=http://localhost:3000
BYBIT_API_KEY=your_key
BYBIT_API_SECRET=your_secret
```

**Frontend** (`frontend/.env.local`):
```
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
```

## API Endpoints (In Development)

- `GET /api/v1/tickers/ranging` - Get ranging tickers
- `GET /api/v1/tickers/zscore` - Get Z-score analysis
- `GET /api/v1/bybit/listings` - Get Bybit listings

## TODO

### Core Features
- [ ] Bybit API integration
- [ ] Range detection algorithm
- [ ] Z-score calculation (relative to BTC)
- [ ] Database schema (tickers, price history, analysis)
- [ ] Real-time data updates (WebSocket)
- [ ] Caching strategy (Redis)

### Frontend
- [ ] Range tracker component
- [ ] Z-score comparison chart
- [ ] Ticker list with filtering/sorting
- [ ] Real-time price updates
- [ ] Historical trend charts

### Backend Services
- [ ] Bybit data fetcher
- [ ] Range detector service
- [ ] Z-score calculator
- [ ] Data aggregation job
- [ ] Webhook/WebSocket handler

### DevOps
- [ ] Database migrations (Alembic)
- [ ] Deployment configuration
- [ ] Monitoring & logging
- [ ] Testing (unit + integration)

## Development Workflow

1. Create feature branches from `main`
2. Implement feature (backend + frontend)
3. Test locally with docker-compose
4. Commit and push
5. Create PR for review

## License
MIT
