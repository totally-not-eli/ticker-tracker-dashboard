import React, { useEffect, useRef, useState } from 'react';
import {
  createChart,
  ColorType,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  Time,
} from 'lightweight-charts';

interface OHLC {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TradingChartProps {
  symbol: string;
  klineData: OHLC[];
  bollingerBands?: {
    upperBand: number[];
    middleBand: number[];
    lowerBand: number[];
  };
  atr?: number[];
  height?: number;
}

const TradingChart: React.FC<TradingChartProps> = ({
  symbol,
  klineData,
  bollingerBands,
  atr,
  height = 500,
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const [showBB, setShowBB] = useState(true);
  const [showATR, setShowATR] = useState(true);

  useEffect(() => {
    if (!chartContainerRef.current || klineData.length === 0) return;

    // Create chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a1a' },
        textColor: '#d1d5db',
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
      width: chartContainerRef.current.clientWidth,
      height: height,
    });
    chartRef.current = chart;

    // Add candlestick series (using as any for compatibility with this version)
    const candlestickSeries = chart.addSeries({
      lineWidth: 2,
      color: '#26a69a',
    } as any);
    candlestickSeriesRef.current = candlestickSeries as any;

    // Format candlestick data as line chart (show close prices)
    const candleData: LineData[] = klineData.map((kline) => ({
      time: Math.floor(new Date(kline.time).getTime() / 1000) as Time,
      value: kline.close,
    }));

    candlestickSeries.setData(candleData as any);

    // Add Bollinger Bands if provided
    if (showBB && bollingerBands) {
      const upperBBData: LineData[] = klineData.map((kline, i) => ({
        time: Math.floor(new Date(kline.time).getTime() / 1000) as Time,
        value: bollingerBands.upperBand[i] || 0,
      }));

      const middleBBData: LineData[] = klineData.map((kline, i) => ({
        time: Math.floor(new Date(kline.time).getTime() / 1000) as Time,
        value: bollingerBands.middleBand[i] || 0,
      }));

      const lowerBBData: LineData[] = klineData.map((kline, i) => ({
        time: Math.floor(new Date(kline.time).getTime() / 1000) as Time,
        value: bollingerBands.lowerBand[i] || 0,
      }));

      const upperBBLine = chart.addSeries({ color: '#ff9800', lineWidth: 1 } as any);
      const middleBBLine = chart.addSeries({ color: '#ffeb3b', lineWidth: 1 } as any);
      const lowerBBLine = chart.addSeries({ color: '#ff9800', lineWidth: 1 } as any);

      upperBBLine.setData(upperBBData);
      middleBBLine.setData(middleBBData);
      lowerBBLine.setData(lowerBBData);
    }

    // Fit chart to data
    chart.timeScale().fitContent();

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [klineData, bollingerBands, showBB, showATR, height]);

  return (
    <div className="w-full bg-gray-800 rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-white">{symbol}</h3>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white">
            <input
              type="checkbox"
              checked={showBB}
              onChange={(e) => setShowBB(e.target.checked)}
              className="w-4 h-4"
            />
            Bollinger Bands
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-gray-300 hover:text-white">
            <input
              type="checkbox"
              checked={showATR}
              onChange={(e) => setShowATR(e.target.checked)}
              className="w-4 h-4"
            />
            ATR
          </label>
        </div>
      </div>
      <div ref={chartContainerRef} style={{ width: '100%', height: `${height}px` }} />
    </div>
  );
};

export default TradingChart;
