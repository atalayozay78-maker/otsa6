import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

async function fetchKlines(symbol: string, interval: string) {
  const url = `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${interval}&limit=1500`;
  const res = await fetch(url);
  return await res.json();
}

export async function POST(req: Request) {
  try {
    const { symbol, timeframe } = await req.json();

    const data = await fetchKlines(symbol, timeframe);

    const rows = [
      "timestamp,open,high,low,close,volume",
      ...data.map(
        (c: any) =>
          `${c[0]},${c[1]},${c[2]},${c[3]},${c[4]},${c[5]}`
      ),
    ].join("\n");

    const filePath = path.join(
      process.cwd(),
      "engine/data/cache",
      `${symbol}_${timeframe}.csv`
    );

    fs.writeFileSync(filePath, rows);

    return NextResponse.json({
      ok: true,
      localPath: `engine/data/cache/${symbol}_${timeframe}.csv`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: "CSV download failed" },
      { status: 500 }
    );
  }
}
