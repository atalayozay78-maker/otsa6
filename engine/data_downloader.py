#!/usr/bin/env python3
import sys
import os
import pandas as pd
from binance.client import Client
from datetime import datetime, timedelta

def download_binance_data(symbol, timeframe, days=365, start_date=None, end_date=None):
    """
    Download historical data from Binance
    """
    try:
        print(f"🚀 Starting download: {symbol} {timeframe}")
        
        # Initialize Binance client (no API key needed for public data)
        client = Client("", "")
        
        # Calculate date range
        if start_date and end_date:
            if isinstance(start_date, str):
                start_date = datetime.strptime(start_date, '%Y-%m-%d')
            if isinstance(end_date, str):
                end_date = datetime.strptime(end_date, '%Y-%m-%d')
        else:
            end_date = datetime.now()
            start_date = end_date - timedelta(days=days)
        
        print(f"📅 Date range: {start_date.strftime('%Y-%m-%d')} to {end_date.strftime('%Y-%m-%d')}")
        
        # Download klines
        klines = client.get_historical_klines(
            symbol,
            timeframe,
            start_date.strftime("%d %b %Y %H:%M:%S"),
            end_date.strftime("%d %b %Y %H:%M:%S")
        )
        
        if not klines:
            print(f"❌ No data received for {symbol}")
            return False
        
        print(f"📊 Downloaded {len(klines)} candles")
        
        # Convert to DataFrame
        df = pd.DataFrame(klines, columns=[
            'timestamp', 'open', 'high', 'low', 'close', 'volume',
            'close_time', 'quote_volume', 'trades', 'taker_buy_base',
            'taker_buy_quote', 'ignore'
        ])
        
        # Convert types
        df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
        for col in ['open', 'high', 'low', 'close', 'volume']:
            df[col] = df[col].astype(float)
        
        # Select only needed columns
        df = df[['timestamp', 'open', 'high', 'low', 'close', 'volume']]
        
        # Save to CSV
        data_dir = os.path.join(os.path.dirname(__file__), "..", "data")
        os.makedirs(data_dir, exist_ok=True)
        
        csv_path = os.path.join(data_dir, f"{symbol}_{timeframe}.csv")
        df.to_csv(csv_path, index=False)
        
        print(f"✅ Saved to: {csv_path}")
        print(f"📈 Data shape: {df.shape}")
        print(f"📅 Date range: {df['timestamp'].min()} to {df['timestamp'].max()}")
        
        return True
        
    except Exception as e:
        print(f"❌ Error downloading {symbol}: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python data_downloader.py SYMBOL TIMEFRAME [START_DATE] [END_DATE]")
        print("Example: python data_downloader.py BTCUSDT 1h")
        print("Example: python data_downloader.py BTCUSDT 1h 2024-01-01 2025-12-01")
        sys.exit(1)
    
    symbol = sys.argv[1]
    timeframe = sys.argv[2]
    start_date = sys.argv[3] if len(sys.argv) > 3 else None
    end_date = sys.argv[4] if len(sys.argv) > 4 else None
    
    success = download_binance_data(symbol, timeframe, start_date=start_date, end_date=end_date)
    sys.exit(0 if success else 1)
