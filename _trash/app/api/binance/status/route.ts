import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "binance_keys.json");

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ connected: false });
    }

    const file = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (!file.apiKey || !file.apiSecret) {
      return NextResponse.json({ connected: false });
    }

    // Key var → en azından kayıtlı
    return NextResponse.json({ connected: true });

  } catch (err) {
    return NextResponse.json({ connected: false });
  }
}



