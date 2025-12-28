import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://fapi.binance.com/fapi/v1/exchangeInfo");
    const json = await res.json();

    const symbols = json.symbols
      .filter((s: any) => s.contractType === "PERPETUAL")
      .map((s: any) => s.symbol);

    return NextResponse.json({ symbols });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
