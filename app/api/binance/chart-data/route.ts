import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import { join } from 'path';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol') || 'BTCUSDT';
    const interval = searchParams.get('interval') || '1h';
    const startDate = searchParams.get('startDate') || '2024-01-01';
    const endDate = searchParams.get('endDate') || new Date().toISOString().split('T')[0];

    return new Promise((resolve) => {
      const pythonScript = `
import sys
import json
sys.path.insert(0, '.')

try:
    from data.manager import data_manager
    
    symbol = '${symbol}'
    interval = '${interval}'
    start_date = '${startDate}'
    end_date = '${endDate}'
    
    # Cache'den al veya çek
    df = data_manager.get_data(symbol, interval, start_date, end_date)
    
    if df is None or len(df) == 0:
        result = {"error": "Veri bulunamadı", "cached": False}
    else:
        df['timestamp'] = df['timestamp'].astype(str)
        data = df.to_dict('records')
        result = {"data": data, "count": len(data), "cached": True}
    
    sys.stdout.write(json.dumps(result))
    sys.stdout.flush()
    
except Exception as e:
    sys.stdout.write(json.dumps({"error": str(e), "cached": False}))
    sys.stdout.flush()
`;

      const python = spawn('python3', ['-u', '-c', pythonScript], {
        cwd: join(process.cwd(), 'engine'),
        env: { ...process.env, PYTHONUNBUFFERED: '1' }
      });

      let output = '';
      let errorOutput = '';

      python.stdout.on('data', (data) => {
        output += data.toString();
      });

      python.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      python.on('close', (code) => {
        if (!output || output.trim().length === 0) {
          resolve(NextResponse.json({ 
            error: 'No output from Python',
            stderr: errorOutput
          }, { status: 500 }));
          return;
        }
        
        try {
          const result = JSON.parse(output.trim());
          resolve(NextResponse.json(result));
        } catch (e: any) {
          resolve(NextResponse.json({ 
            error: 'JSON parse failed',
            parseError: e.message,
            output: output.substring(0, 500)
          }, { status: 500 }));
        }
      });
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
