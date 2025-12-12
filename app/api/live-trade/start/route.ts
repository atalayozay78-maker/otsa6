import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';

let tradingProcess: any = null;

export async function POST(request: NextRequest) {
  try {
    const { strategy } = await request.json();

    if (tradingProcess) {
      return NextResponse.json({ 
        success: false, 
        error: 'Bot zaten çalışıyor!' 
      });
    }

    // Settings'den API key/secret al
    const settingsResponse = await fetch('http://localhost:3000/api/settings');
    const settings = await settingsResponse.json();

    if (!settings.apiKey || !settings.apiSecret) {
      return NextResponse.json({ 
        success: false, 
        error: 'API key/secret bulunamadı! Settings sayfasından ekleyin.' 
      });
    }

    // Python live trader'ı başlat
    tradingProcess = spawn('python', [
      'engine/live_trader.py',
      '--coin', strategy.coin,
      '--strategy', JSON.stringify(strategy),
      '--api-key', settings.apiKey,
      '--api-secret', settings.apiSecret,
      '--testnet', settings.testnet ? 'true' : 'false'
    ]);

    tradingProcess.stdout.on('data', (data: Buffer) => {
      console.log(`[LIVE TRADE] ${data.toString()}`);
    });

    tradingProcess.stderr.on('data', (data: Buffer) => {
      console.error(`[LIVE TRADE ERROR] ${data.toString()}`);
    });

    tradingProcess.on('close', (code: number) => {
      console.log(`[LIVE TRADE] Process exited with code ${code}`);
      tradingProcess = null;
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Live trading başlatıldı!' 
    });

  } catch (error: any) {
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}
