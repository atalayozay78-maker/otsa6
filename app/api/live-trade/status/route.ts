import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const statusPath = path.join(process.cwd(), 'live_trade_status.json');
    
    if (!fs.existsSync(statusPath)) {
      return NextResponse.json({ 
        running: false,
        balance: 0,
        positions: 0
      });
    }

    const statusData = fs.readFileSync(statusPath, 'utf-8');
    const status = JSON.parse(statusData);

    return NextResponse.json(status);
  } catch (error) {
    console.error('Status read error:', error);
    return NextResponse.json({ 
      running: false,
      balance: 0,
      positions: 0,
      error: 'Status okunamadı'
    });
  }
}
