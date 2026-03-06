# Ticker Tracker Dashboard - Frontend

A Bloomberg Terminal-style real-time crypto ticker analysis dashboard built with Next.js 15, React 19, TypeScript, and Tailwind CSS.

## Features

### 📊 Dashboard Layout

**Panel 1: Ranging Tickers (Top-Left)**
- Sortable table of ranging tickers
- Columns: Symbol, Days, Method (BB/ATR/Both), Price, Range %
- Color-coded by analysis method
- Click to view detailed analysis
- Scroll support for >20 tickers

**Panel 2: Z-Score Leaders (Top-Right)**
- Top 15 tickers by Z-score magnitude
- Timeframe tabs: Daily, Weekly, Monthly, Quarterly
- Color-coded positive (red) and negative (green) scores
- Live price data for each ticker

**Panel 3: Full Z-Score Heatmap (Bottom)**
- Visual heatmap of all tickers × 4 timeframes
- Color gradient: Red (hot/positive) → Green (cold/negative)
- Hover tooltips with detailed values
- Click to navigate to ticker detail view

**Panel 4: Live Ticker Feed**
- Animated ticker scroll
- Top movers with price changes
- Real-time price updates

### 📱 Detail View (`/ticker/[symbol]`)
- Symbol header with live price
- Key metrics: Bollinger Bands, ATR, Z-Scores
- Dual range analysis charts
- Multi-timeframe Z-score display

## Technology Stack

- **Framework**: Next.js 15 (App Router)
- **UI**: React 19, TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Charts**: Recharts
- **Icons**: Lucide React
- **HTTP Client**: Axios

## Installation

```bash
cd frontend
npm install
```

## Configuration

Create a `.env.local` file with:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_WS_BASE_URL=ws://localhost:8000
```

## Running

### Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### Type Checking

```bash
npm run type-check
```

## Project Structure

```
frontend/
├── app/
│   ├── page.tsx              # Main dashboard
│   ├── ticker/[symbol]/      # Ticker detail page
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Global styles
│   └── globals.css           # Bloomberg Terminal styling
├── components/
│   ├── Header.tsx            # Header with status
│   ├── TickerTable.tsx       # Ranging tickers table
│   ├── ZScoreMatrix.tsx      # Z-score leaders matrix
│   ├── ZScoreHeatmap.tsx     # Full heatmap grid
│   ├── PriceChart.tsx        # Recharts visualization
│   └── LiveTicker.tsx        # Animated ticker feed
├── lib/
│   ├── api.ts                # Backend API client
│   ├── store.ts              # Zustand state management
│   └── types.ts              # TypeScript interfaces
├── tailwind.config.ts        # Tailwind configuration
└── next.config.js            # Next.js configuration
```

## Architecture

### State Management (Zustand)

Central store in `lib/store.ts` manages:
- Ticker data (real-time prices)
- Ranging tickers (analysis results)
- Z-score data (multi-timeframe)
- UI state (filters, selections, loading states)
- Connection status

### API Integration

`lib/api.ts` provides methods:
- `fetchTickerList()` - Get all available tickers
- `fetchTickerRanging()` - Get ranging tickers with analysis
- `fetchZScores()` - Get Z-score analysis
- `fetchAnalysis()` - Get detailed ticker analysis
- `subscribeToWebSocket()` - Real-time updates (auto-reconnect)

### Bloomberg Terminal Aesthetic

**Color Palette:**
- Background: `#0a0e27` (deep navy-black)
- Text: `#ffffff` (white)
- Accent: `#1e88e5` (tech blue)
- Success: `#4caf50` (green)
- Danger: `#f44336` (red)
- Neutral: `#757575` (gray)

**Typography:**
- Headers: IBM Plex Mono
- Body: System fonts (SF Pro, Helvetica Neue)
- Numbers: IBM Plex Mono (monospace)

**Layout:**
- CSS Grid-based
- Sharp borders, minimal rounded corners
- Thin zinc borders
- No shadows (flat design)
- High contrast

## Performance Optimizations

- ✅ Component memoization with `React.memo`
- ✅ Debounced sorting/filtering
- ✅ CSS Grid for layout (faster than flexbox)
- ✅ Virtualization support in tables
- ✅ Optimistic UI updates
- ✅ Lazy loading routes

## API Endpoints Used

```
GET  /api/v1/tickers/list          # Get all tickers
GET  /api/v1/tickers/ranging       # Get ranging tickers
GET  /api/v1/tickers/zscore        # Get Z-score analysis
GET  /api/v1/tickers/analysis/:id  # Get ticker details
WS   /ws/tickers                   # WebSocket real-time updates
```

## Browser Support

- Modern browsers with ES2020+ support
- Mobile responsive design
- Dark mode optimized

## Keyboard Navigation

- Arrow keys: Navigate table rows (future implementation)
- Enter: Expand/select row
- Esc: Back to dashboard

## Contributing

When modifying components:
1. Maintain Bloomberg Terminal aesthetic
2. Keep component props typed with TypeScript
3. Use Zustand for state management
4. Optimize with React.memo for tables
5. Test responsive design on mobile

## Future Enhancements

- [ ] Keyboard navigation (j/k for up/down)
- [ ] Advanced filtering UI
- [ ] Custom timeframe ranges
- [ ] Alert system for Z-score thresholds
- [ ] Portfolio tracking
- [ ] Dark/Light mode toggle
- [ ] Export functionality
- [ ] Real-time chart updates via WebSocket
