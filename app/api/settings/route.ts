import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const SETTINGS_FILE = path.join(process.cwd(), 'settings.json');

// GET - Settings'i oku
export async function GET() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      return NextResponse.json(JSON.parse(data));
    }
    
    // Default settings
    return NextResponse.json({
      apiKey: '',
      apiSecret: '',
      testnet: true
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Settings'i kaydet
export async function POST(request: NextRequest) {
  try {
    const settings = await request.json();
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
    
    return NextResponse.json({ 
      success: true, 
      message: 'Settings saved!' 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
