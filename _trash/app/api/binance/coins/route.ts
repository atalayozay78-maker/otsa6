import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://api.binance.com/api/v3/ticker/24hr", {
      cache: "no-store"
    });

    const data = await res.json();

    const list = data
      .filter((c: any) => c.symbol.endsWith("USDT"))
      .map((c: any) => ({
        symbol: c.symbol,
        price: Number(c.lastPrice),
        volume: Number(c.volume),
      }));

    return NextResponse.json(list);
  } catch (e) {
    return NextResponse.json(
      { error: "failed" },
      { status: 500 }
    );
  }
}



