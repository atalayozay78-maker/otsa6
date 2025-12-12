import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await fetch(
      "https://fapi.binance.com/fapi/v1/exchangeInfo"
    );
    const data = await res.json();

    const symbols = data.symbols
      .filter((s: any) => s.contractType === "PERPETUAL")
      .map((s: any) => s.symbol);

    return NextResponse.json({ symbols });
  } catch (err) {
    return NextResponse.json(
      { symbols: ["BTCUSDT", "ETHUSDT", "BNBUSDT"] },
      { status: 200 }
    );
  }
}
