import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    candles: [
      { time: 1701162000, open: 42000, high: 42100, low: 41900, close: 42050 },
      { time: 1701162060, open: 42050, high: 42200, low: 42000, close: 42180 },
      { time: 1701162120, open: 42180, high: 42300, low: 42150, close: 42290 },
      { time: 1701162180, open: 42290, high: 42400, low: 42200, close: 42350 }
    ],

    trades: [
      {
        side: "BUY",
        entryTime: 1701162060,
        exitTime: 1701162400,
        entryPrice: 42050,
        exitPrice: 42600,
        pnl: 4.12,
        rr: 1.85,
        dcaCount: 2,
        gridCount: 1,
        mae: -1.8,
        mfe: 5.3,
        duration: 3400
      }
    ],

    gridLevels: [
      { price: 42300, intensity: 0.2 },
      { price: 42200, intensity: 0.4 },
      { price: 42100, intensity: 0.8 }
    ],

    indicator: {
      rsi: [
        { time: 1701162000, value: 55.1 },
        { time: 1701162060, value: 52.4 },
        { time: 1701162120, value: 50.8 },
        { time: 1701162180, value: 58.9 }
      ],

      macd: {
        macd: [
          { time: 1701162000, value: 0.003 },
          { time: 1701162060, value: 0.004 },
          { time: 1701162120, value: 0.002 },
          { time: 1701162180, value: 0.006 }
        ],
        signal: [
          { time: 1701162000, value: 0.0028 },
          { time: 1701162060, value: 0.0033 },
          { time: 1701162120, value: 0.0025 },
          { time: 1701162180, value: 0.0040 }
        ]
      },

      volume: [
        { time: 1701162000, value: 1280 },
        { time: 1701162060, value: 1540 },
        { time: 1701162120, value: 990 },
        { time: 1701162180, value: 2100 }
      ],

      atr: [
        { time: 1701162000, value: 210 },
        { time: 1701162060, value: 215 },
        { time: 1701162120, value: 209 },
        { time: 1701162180, value: 230 }
      ]
    },

    equity: [
      { time: 1701162000, value: 0 },
      { time: 1701162400, value: 24.5 }
    ],

    drawdown: [
      { time: 1701162000, value: 0 },
      { time: 1701162400, value: -3.2 }
    ]
  });
}



