import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { symbol, timeframe, script } = await request.json();

    console.log("🔥 Sending backtest request to backend...");
    console.log("Symbol:", symbol);
    console.log("Timeframe:", timeframe);

    // ✅ 127.0.0.1 kullan (localhost yerine)
    const response = await fetch("http://127.0.0.1:8000/api/backtest-pinescript", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        symbol,
        timeframe,
        script,
        start: "2024-01-01",
        end: "2025-01-01"
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || "Backtest failed");
    }

    const data = await response.json();
    
    console.log("✅ Backtest completed:", data);
    return NextResponse.json(data);
    
  } catch (error: any) {
    console.error("❌ Backtest error:", error);
    return NextResponse.json(
      { error: error.message || "Backtest failed" },
      { status: 500 }
    );
  }
}
