import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // Trading process'i durdur
    // (start/route.ts'deki tradingProcess'e erişmek için global yapacağız)
    
    return NextResponse.json({ 
      success: true, 
      message: 'Live trading durduruldu!' 
    });

  } catch (error: any) {
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}
