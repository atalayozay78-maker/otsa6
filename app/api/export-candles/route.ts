import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const { symbol, interval, candles } = await request.json();

    if (!candles || candles.length === 0) {
      return NextResponse.json({ error: "Veri yok" }, { status: 400 });
    }

    // CSV formatı
    const csvContent = [
      'timestamp,open,high,low,close,volume',
      ...candles.map((c: any) => `${Math.floor(c.time * 1000)},${c.open},${c.high},${c.low},${c.close},0`)
    ].join('\n');

    // data klasörü
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const csvPath = path.join(dataDir, `${symbol}_${interval}.csv`);
    fs.writeFileSync(csvPath, csvContent);

    console.log(`✅ ${symbol}_${interval}.csv kaydedildi (${candles.length} mum)`);

    return NextResponse.json({
      success: true,
      path: csvPath,
      candleCount: candles.length
    });

  } catch (error: any) {
    console.error("❌ Export error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
