'use client';

import React, { useMemo } from 'react';
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Bar } from 'recharts';

interface CandleData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface LightweightChartProps {
  candleData?: CandleData[];
  markers?: {
    time: string;
    type: 'BUY' | 'SELL';
    price: number;
  }[];
  height?: number;
}

const Candlestick = (props: any) => {
  const { x, y, width, height, open, close, high, low } = props;
  
  // Validate all values to prevent NaN/Infinity
  if (!isFinite(x) || !isFinite(y) || !isFinite(width) || !isFinite(height) ||
      !isFinite(open) || !isFinite(close) || !isFinite(high) || !isFinite(low)) {
    return <g />;
  }

  const isGreen = close > open;
  const color = isGreen ? '#22c55e' : '#ef4444';
  
  // Safe ratio calculation
  const priceDiff = Math.abs(open - close);
  const ratio = priceDiff > 0 ? Math.abs(height / priceDiff) : 1;
  
  // Calculate wick coordinates safely
  const centerX = x + width / 2;
  const topWick = y - ratio * Math.abs(high - Math.max(open, close));
  const bottomWick = y + height + ratio * Math.abs(Math.min(open, close) - low);
  
  // Final validation
  if (!isFinite(centerX) || !isFinite(topWick) || !isFinite(bottomWick)) {
    return <g />;
  }

  return (
    <g>
      {/* Wick (high-low line) */}
      <line
        x1={centerX}
        y1={topWick}
        x2={centerX}
        y2={bottomWick}
        stroke={color}
        strokeWidth={1}
      />
      {/* Body (open-close rectangle) */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={color}
        stroke={color}
        strokeWidth={1}
      />
    </g>
  );
};

const LightweightChart = React.memo(function LightweightChart({
  candleData = [],
  markers = [],
  height = 400,
}: LightweightChartProps) {
  if (!candleData?.length) {
    return (
      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
        <p>No chart data</p>
      </div>
    );
  }

  // Prepare data with markers (memoized for performance)
  const chartData = useMemo(() => {
    return candleData.map((candle) => {
      const marker = markers.find(m => m.time === candle.time);
      return {
        ...candle,
        marker: marker?.type,
        markerPrice: marker?.price,
      };
    });
  }, [candleData, markers]);

  return (
    <div className="w-full rounded-lg overflow-hidden border border-slate-700" style={{ height: `${height}px` }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis 
            dataKey="time" 
            stroke="#94a3b8" 
            fontSize={10}
            interval="preserveStartEnd"
            minTickGap={50}
          />
          <YAxis 
            stroke="#94a3b8" 
            fontSize={12}
            domain={['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              color: '#f1f5f9',
            }}
            formatter={(value: any, name: string) => {
              if (name === 'marker') return null;
              if (name === 'markerPrice') return null;
              return [value?.toFixed(2), name];
            }}
          />
          {/* Candlesticks */}
          <Bar dataKey="close" shape={<Candlestick />} />
          {/* Trade markers */}
          <Line
            type="monotone"
            dataKey="markerPrice"
            stroke="transparent"
            strokeWidth={0}
            dot={(props: any) => {
              if (!props.payload.marker) return <g />;
              const isBuy = props.payload.marker === 'BUY';
              return (
                <g key={`marker-${props.index}`}>
                  <circle
                    cx={props.cx}
                    cy={props.cy}
                    r={6}
                    fill={isBuy ? '#22c55e' : '#ef4444'}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                  <text
                    x={props.cx}
                    y={props.cy - 12}
                    fill={isBuy ? '#22c55e' : '#ef4444'}
                    fontSize={10}
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {isBuy ? 'BUY' : 'SELL'}
                  </text>
                </g>
              );
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
});

export default LightweightChart;



