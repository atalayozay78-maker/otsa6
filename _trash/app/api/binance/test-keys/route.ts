import { NextResponse } from "next/server";
import Binance from "binance-api-node";

export async function POST(req: Request) {
  try {
    const { apiKey, apiSecret } = await req.json();

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { success: false, message: "API key veya secret eksik" },
        { status: 400 }
      );
    }

    // Binance client
    const client = Binance({
      apiKey: apiKey,
      apiSecret: apiSecret,
    });

    try {
      // Kullanıcı hesabı bilgisi isteyerek test ediyoruz
      await client.accountInfo();

      return NextResponse.json({ success: true });
    } catch (err: any) {
      return NextResponse.json(
        { success: false, message: err.message || "API test failed" },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: "Server error: " + error.message },
      { status: 500 }
    );
  }
}



