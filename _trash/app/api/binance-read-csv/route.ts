import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import axios from "axios";
import { parse } from "csv-parse/sync";

/* ===========================
   TYPES
=========================== */
type CandleRow = {
  timestamp: string | number;
  open: string | number;
  high: string | number;
  low: string | number;
  close: string | number;
  volume?: string | number;
};

/* ===========================
   DATA ROOT AUTO DETECT
=========================== */
function resolveDataRoot(): string {
  const base = process.cwd();
  const candidates = fs.readdirSync(base);

  const backupDir = candidates.find(
    (d) =>
      d.startsWith("data_backup_") &&
      fs.statSync(path.join(base, d)).isDirectory()
  );

  return backupDir || "data";
}

/* ===========================
   BINANCE INTERVAL MAP
=========================== */
const INTERVAL_MAP: Record<string, string> = {
  "1m": "1m",
  "5m": "5m",
  "15m": "15m",
  "30m": "30m",
  "1h": "1h",
  "4h": "4h",
  "1d": "1d",
};

/* ===========================
   BINANCE FETCH
=========================== */
async function fetchFromBinance(
  symbol: string,
  interval: string,
  limit = 1000
): Promise<CandleRow[]> {
  const url = "https://api.binance.com/api/v3/klines";

  const res = await axios.get(url, {
    params: { symbol, interval, limit },
    timeout: 15000,
  });

  return (res.data as any[]).map((k: any[]) => ({
    timestamp: new Date(k[0]).toISOString(),
    open: k[1],
    high: k[2],
    low: k[3],
    close: k[4],
    volume: k[5],
  }));
}

/* ===========================
   CSV SAVE
=========================== */
function saveToCSV(filePath: string, rows: CandleRow[]) {
  const header = "timestamp,open,high,low,close,volume\n";

  const body = rows
    .map(
      (r) =>
        `${r.timestamp},${r.open},${r.high},${r.low},${r.close},${r.volume ?? ""}`
    )
    .join("\n");

  fs.writeFileSync(filePath, header + body, "utf-8");
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const symbol = searchParams.get("symbol") || "BTCUSDT";
    const interval = searchParams.get("interval") || "1h";
    const limit = parseInt(searchParams.get("limit") || "1000", 10);

    const DATA_ROOT = resolveDataRoot();

    if (!INTERVAL_MAP[interval]) {
      return NextResponse.json(
        { data: [], cached: false, error: "Invalid interval" },
        { status: 400 }
      );
    }

    const csvPath = path.join(process.cwd(), DATA_ROOT, `${symbol}_${interval}.csv`);

    /* ========= CSV VARSA ========= */
    if (fs.existsSync(csvPath)) {
      const content = fs.readFileSync(csvPath, "utf-8");

      const records = parse(content, {
        columns: true,
        skip_empty_lines: true,
      }) as CandleRow[];

      const sliced = records.slice(-limit);

      const candles = sliced.map((r) => ({
        time: Math.floor(new Date(r.timestamp).getTime() / 1000),
        open: Number(r.open),
        high: Number(r.high),
        low: Number(r.low),
        close: Number(r.close),
        volume: Number(r.volume || 0),
      }));

      return NextResponse.json({ data: candles, cached: true });
    }

    /* ========= CSV YOK → BINANCE ========= */
    console.log(`🌐 Binance'ten indiriliyor: ${symbol} ${interval}`);

    const rows = await fetchFromBinance(symbol, INTERVAL_MAP[interval], limit);

    const dataDir = path.join(process.cwd(), DATA_ROOT);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    saveToCSV(csvPath, rows);

    const candles = rows.map((r) => ({
      time: Math.floor(new Date(r.timestamp).getTime() / 1000),
      open: Number(r.open),
      high: Number(r.high),
      low: Number(r.low),
      close: Number(r.close),
      volume: Number(r.volume || 0),
    }));

    return NextResponse.json({ data: candles, cached: false });
  } catch (err: any) {
    console.error("❌ read-csv error:", err);
    return NextResponse.json(
      { data: [], cached: false, error: err.message },
      { status: 500 }
    );
  }
}
