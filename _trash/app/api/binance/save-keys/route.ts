import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const KEYS_DIR = path.join(process.cwd(), "data");
const FILE_PATH = path.join(KEYS_DIR, "binance_keys.json");

// GET → Keys Exists?
export async function GET() {
  try {
    if (!fs.existsSync(FILE_PATH)) {
      return NextResponse.json({
        exists: false,
      });
    }

    const data = JSON.parse(fs.readFileSync(FILE_PATH, "utf8"));
    return NextResponse.json({
      exists: true,
      apiKey: data.apiKey || "",
      apiSecret: data.apiSecret || "",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "GET error" },
      { status: 500 }
    );
  }
}

// POST → Save Keys
export async function POST(req: Request) {
  try {
    const { apiKey, apiSecret } = await req.json();

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Missing API key or secret" },
        { status: 400 }
      );
    }

    if (!fs.existsSync(KEYS_DIR)) {
      fs.mkdirSync(KEYS_DIR);
    }

    fs.writeFileSync(
      FILE_PATH,
      JSON.stringify(
        {
          apiKey,
          apiSecret,
        },
        null,
        2
      )
    );

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "POST error" },
      { status: 500 }
    );
  }
}
