// app/api/binance/test-connection/route.ts
import { NextResponse } from "next/server";
import ccxt from "ccxt";

export async function POST(req: Request) {
  try {
    const { apiKey, apiSecret } = await req.json();

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { success: false, error: "API Key veya Secret eksik" },
        { status: 400 }
      );
    }

    // CCXT Binance instance — REAL MODE
    const exchange = new ccxt.binance({
      apiKey,
      secret: apiSecret,
      enableRateLimit: true,
      options: { defaultType: "spot" },
    });

    try {
      // Test: getAccountInfo (imza gerektirir → gerçek test)
      await exchange.fetchBalance();

      return NextResponse.json({
        success: true,
        message: "Binance bağlantısı başarılı!",
      });
    } catch (err: any) {
      return NextResponse.json({
        success: false,
        error: "binance " + (err.message || err.toString()),
      });
    }
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      error: err.message,
    });
  }
}



