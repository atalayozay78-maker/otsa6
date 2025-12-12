import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get("symbol") || "BTCUSDT";
    const interval = searchParams.get("interval") || "1h";
    const limit = parseInt(searchParams.get("limit") || "10000");

    const csvPath = path.join(process.cwd(), "data", `${symbol}_${interval}.csv`);

    if (!fs.existsSync(csvPath)) {
      return NextResponse.json(
        { error: `CSV file not found: ${symbol}_${interval}.csv` },
        { status: 404 }
      );
    }

    const fileContent = fs.readFileSync(csvPath, "utf-8");
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
    });

    const limitedRecords = records.slice(-limit);

    const candles = limitedRecords.map((row: any) => {
      // Timestamp string'i parse et (2024-01-01 00:00:00)
      const timestamp = new Date(row.timestamp).getTime() / 1000;
      
      return {
        time: Math.floor(timestamp),
        open: parseFloat(row.open),
        high: parseFloat(row.high),
        low: parseFloat(row.low),
        close: parseFloat(row.close),
        volume: parseFloat(row.volume || 0),
      };
    });

    return NextResponse.json({
      symbol,
      interval,
      count: candles.length,
      candles,
    });
  } catch (error: any) {
    console.error("CSV read error:", error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
