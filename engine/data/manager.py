import os
import sys
import pandas as pd
from datetime import datetime, timedelta
from .fetcher import fetch_from_binance

# Debug mode
DEBUG = os.getenv('DEBUG_DATA', '0') == '1'

def debug_print(msg):
    if DEBUG:
        print(msg, file=sys.stderr, flush=True)

class DataManager:
    def __init__(self):
        self.data_dir = os.path.dirname(os.path.abspath(__file__))
    
    def get_csv_path(self, symbol: str, interval: str) -> str:
        """CSV dosya yolu"""
        return os.path.join(self.data_dir, f"{symbol}_{interval}.csv")
    
    def get_data(self, symbol: str, interval: str, start_date: str, end_date: str) -> pd.DataFrame:
        """
        Veriyi CSV'den veya Binance'den çeker
        """
        csv_path = self.get_csv_path(symbol, interval)
        
        # Tarihleri datetime'a çevir
        start_dt = pd.to_datetime(start_date)
        end_dt = pd.to_datetime(end_date)
        
        # CSV var mı?
        if os.path.exists(csv_path):
            debug_print(f"[DATA] CSV bulundu: {csv_path}")
            df = pd.read_csv(csv_path)
            df['timestamp'] = pd.to_datetime(df['timestamp'])
            
            first_date = df['timestamp'].min()
            last_date = df['timestamp'].max()
            
            debug_print(f"[DATA] CSV: {first_date.date()} - {last_date.date()}")
            
            # Eksik veri var mı kontrol et
            need_update = False
            
            # Baştan eksik mi?
            if start_dt < first_date:
                debug_print(f"[DATA] Baştan eksik, çekiliyor...")
                new_data = fetch_from_binance(
                    symbol=symbol,
                    timeframe=interval,
                    start_date=start_dt.strftime('%Y-%m-%d'),
                    end_date=first_date.strftime('%Y-%m-%d')
                )
                if new_data is not None and len(new_data) > 0:
                    df = pd.concat([new_data, df], ignore_index=True)
                    need_update = True
            
            # Sondan eksik mi?
            if end_dt > last_date:
                debug_print(f"[DATA] Sondan eksik, çekiliyor...")
                new_data = fetch_from_binance(
                    symbol=symbol,
                    timeframe=interval,
                    start_date=last_date.strftime('%Y-%m-%d'),
                    end_date=end_dt.strftime('%Y-%m-%d')
                )
                if new_data is not None and len(new_data) > 0:
                    df = pd.concat([df, new_data], ignore_index=True)
                    need_update = True
            
            # CSV'yi güncelle
            if need_update:
                df = df.drop_duplicates(subset=['timestamp'], keep='last')
                df = df.sort_values('timestamp').reset_index(drop=True)
                df.to_csv(csv_path, index=False)
                debug_print(f"[DATA] ✅ CSV güncellendi: {len(df)} mum")
            
            # İstenen aralığı filtrele
            df = df[(df['timestamp'] >= start_dt) & (df['timestamp'] <= end_dt)]
            debug_print(f"[DATA] ✅ {len(df)} mum döndürüldü")
            return df
        
        # CSV yok, Binance'den çek
        debug_print(f"[DATA] CSV yok, Binance'den çekiliyor...")
        df = fetch_from_binance(
            symbol=symbol,
            timeframe=interval,
            start_date=start_date,
            end_date=end_date
        )
        
        if df is not None and len(df) > 0:
            df.to_csv(csv_path, index=False)
            debug_print(f"[DATA] ✅ CSV oluşturuldu: {len(df)} mum")
            return df
        
        return None

# Global instance
data_manager = DataManager()
