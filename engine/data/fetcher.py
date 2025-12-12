import os
import sys
import pandas as pd
import ccxt
import time
from datetime import datetime, timedelta

CACHE_FOLDER = "data/cache"
os.makedirs(CACHE_FOLDER, exist_ok=True)

DEBUG = os.getenv('DEBUG_DATA', '0') == '1'

def debug_print(msg):
    if DEBUG:
        print(msg, file=sys.stderr, flush=True)

binance = ccxt.binance({
    "enableRateLimit": True
})

def _cache_path(symbol, timeframe):
    safe_symbol = symbol.replace("/", "")
    return f"{CACHE_FOLDER}/{safe_symbol}_{timeframe}.csv"


def fetch_from_binance(symbol: str, timeframe: str, start_date=None, end_date=None, limit=1500):
    """
    Binance'tan OHLCV çek ve DataFrame döndür.
    start_date ve end_date verilirse, tarih aralığında tüm veriyi çeker.
    """
    
    # Eğer tarih aralığı verilmişse, döngü ile tüm veriyi çek
    if start_date and end_date:
        debug_print(f"[FETCH] Binance OHLCV -> {symbol} {timeframe} ({start_date} - {end_date})")
        
        # Tarihleri timestamp'e çevir (milisaniye) - HER ZAMAN string'den çevir
        start_ts = int(pd.to_datetime(start_date).timestamp() * 1000)
        end_ts = int(pd.to_datetime(end_date).timestamp() * 1000)
        
        all_data = []
        current_ts = start_ts
        
        while current_ts < end_ts:
            try:
                ohlcv = binance.fetch_ohlcv(
                    symbol=symbol,
                    timeframe=timeframe,
                    since=current_ts,
                    limit=1500
                )
                
                if not ohlcv or len(ohlcv) == 0:
                    if len(all_data) == 0:
                        debug_print(f"[FETCH] Veri bitti, toplam {len(all_data)} mum")
                        return None
                    break
                
                all_data.extend(ohlcv)
                
                # Son timestamp'i al
                last_ts = ohlcv[-1][0]
                
                # Hedef tarihe ulaştık mı?
                if last_ts >= end_ts:
                    debug_print(f"[FETCH] Hedef tarihe ulaşıldı: {len(all_data)} mum")
                    break
                
                # Bir sonraki batch için timestamp'i güncelle
                current_ts = last_ts + 1
                
                if len(all_data) % 3000 == 0:
                    debug_print(f"[FETCH] {len(all_data)} mum çekildi...")
                
                # Rate limit
                time.sleep(0.1)
                
            except Exception as e:
                debug_print(f"[FETCH] Hata: {e}")
                if len(all_data) == 0:
                    return None
                break
        
        if len(all_data) == 0:
            return None
        
        # DataFrame'e çevir
        df = pd.DataFrame(all_data, columns=['timestamp', 'open', 'high', 'low', 'close', 'volume'])
        df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
        
        # Tarih aralığını filtrele
        df = df[(df['timestamp'] >= pd.to_datetime(start_date)) & (df['timestamp'] <= pd.to_datetime(end_date))]
        
        # Duplicate'leri temizle
        df = df.drop_duplicates(subset=['timestamp'], keep='last')
        df = df.sort_values('timestamp').reset_index(drop=True)
        
        debug_print(f"[FETCH] Toplam {len(df)} mum çekildi!")
        return df
    
    else:
        # Eski yöntem: Son N mum
        debug_print(f"[FETCH] Binance OHLCV -> {symbol} {timeframe} (son {limit} mum)")
        ohlcv = binance.fetch_ohlcv(symbol, timeframe, limit=limit)
        df = pd.DataFrame(ohlcv, columns=['timestamp', 'open', 'high', 'low', 'close', 'volume'])
        df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
        return df


def get_ohlcv(symbol, timeframe='1h', limit=1500, force_refresh=False, start_date=None, end_date=None):
    """
    OHLCV verisini cache'den veya Binance'den çeker.
    """
    cache_file = _cache_path(symbol, timeframe)
    
    # Cache'den oku
    if os.path.exists(cache_file) and not force_refresh:
        df = pd.read_csv(cache_file)
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        
        # Tarih aralığı verilmişse filtrele
        if start_date and end_date:
            df = df[(df['timestamp'] >= pd.to_datetime(start_date)) & (df['timestamp'] <= pd.to_datetime(end_date))]
        
        if len(df) > 0:
            return df
    
    # Binance'den çek
    df = fetch_from_binance(symbol, timeframe, start_date, end_date, limit)
    
    if df is not None and len(df) > 0:
        # Cache'e kaydet
        df.to_csv(cache_file, index=False)
    
    return df
