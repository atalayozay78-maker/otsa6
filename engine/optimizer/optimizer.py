#!/usr/bin/env python3
import sys
import json
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import os
import subprocess

try:
    import optuna
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    OPTUNA_AVAILABLE = True
except ImportError:
    OPTUNA_AVAILABLE = False

def get_ohlcv(symbol, interval='1h', start_date=None, end_date=None):
    """OHLCV verisini merkezi data manager'dan al"""
    import sys
    from datetime import datetime, timedelta
    
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
    from data.manager import data_manager
    
    # Default tarihler
    if not start_date:
        start_date = (datetime.now() - timedelta(days=365)).strftime('%Y-%m-%d')
    if not end_date:
        end_date = datetime.now().strftime('%Y-%m-%d')
    
    print(json.dumps({"log": f"📊 {symbol} {interval} verisi alınıyor ({start_date} - {end_date})"}))
    
    try:
        df = data_manager.get_data(symbol, interval, start_date, end_date)
        
        if df is None or len(df) == 0:
            print(json.dumps({"log": f"❌ {symbol} verisi bulunamadı"}))
            return None
        
        # Timestamp'i datetime'a çevir
        if 'timestamp' in df.columns:
            df['timestamp'] = pd.to_datetime(df['timestamp'])
        
        print(json.dumps({"log": f"✅ {symbol}: {len(df)} mum yüklendi"}))
        return df
        
    except Exception as e:
        print(json.dumps({"log": f"❌ Hata: {str(e)}"}))
        import traceback
        traceback.print_exc()
        return None


def calculate_indicators(df, indicators, trial_params=None):
    """İndikatörleri hesapla"""
    df = df.copy()
    calculated = []
    for name, params in indicators.items():
        # Bool veya dict kontrolü
        if isinstance(params, bool):
            if not params:
                continue
            params = {}
        elif isinstance(params, dict) and not params.get("enabled", True):
            continue
            
        # Params dict değilse boş dict yap
        if not isinstance(params, dict):
            params = {}
            
        try:
            if name == 'rsi':
                period = trial_params.get('rsi_period', params.get('period', 14)) if trial_params else params.get('period', 14)
                delta = df['close'].diff()
                gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
                loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
                rs = gain / loss
                df['rsi'] = 100 - (100 / (1 + rs))
                calculated.append('RSI')
                
            elif name == 'bb':
                period = trial_params.get('bb_period', params.get('period', 20)) if trial_params else params.get('period', 20)
                std = trial_params.get('bb_std', params.get('std', 2)) if trial_params else params.get('std', 2)
                df['bb_middle'] = df['close'].rolling(window=period).mean()
                df['bb_std'] = df['close'].rolling(window=period).std()
                df['bb_upper'] = df['bb_middle'] + (df['bb_std'] * std)
                df['bb_lower'] = df['bb_middle'] - (df['bb_std'] * std)
                calculated.append('BB')
                
            elif name == 'atr':
                period = trial_params.get('atr_period', params.get('period', 14)) if trial_params else params.get('period', 14)
                high_low = df['high'] - df['low']
                high_close = np.abs(df['high'] - df['close'].shift())
                low_close = np.abs(df['low'] - df['close'].shift())
                ranges = pd.concat([high_low, high_close, low_close], axis=1)
                true_range = np.max(ranges, axis=1)
                df['atr'] = true_range.rolling(period).mean()
                calculated.append('ATR')
                
            elif name == 'macd':
                fast = trial_params.get('macd_fast', params.get('fast', 12)) if trial_params else params.get('fast', 12)
                slow = trial_params.get('macd_slow', params.get('slow', 26)) if trial_params else params.get('slow', 26)
                signal = trial_params.get('macd_signal', params.get('signal', 9)) if trial_params else params.get('signal', 9)
                ema_fast = df['close'].ewm(span=fast).mean()
                ema_slow = df['close'].ewm(span=slow).mean()
                df['macd'] = ema_fast - ema_slow
                df['macd_signal'] = df['macd'].ewm(span=signal).mean()
                calculated.append('MACD')
                
            elif name == 'ema':
                period = trial_params.get('ema_period', params.get('period', 20)) if trial_params else params.get('period', 20)
                df['ema'] = df['close'].ewm(span=period).mean()
                calculated.append('EMA')
                
            elif name == 'sma':
                period = trial_params.get('sma_period', params.get('period', 50)) if trial_params else params.get('period', 50)
                df['sma'] = df['close'].rolling(window=period).mean()
                calculated.append('SMA')
                
            elif name == 'adx':
                period = trial_params.get('adx_period', params.get('period', 14)) if trial_params else params.get('period', 14)
                # Basitleştirilmiş ADX: ATR'nin normalize edilmiş hali
                high_low = df['high'] - df['low']
                high_close = np.abs(df['high'] - df['close'].shift())
                low_close = np.abs(df['low'] - df['close'].shift())
                ranges = pd.concat([high_low, high_close, low_close], axis=1)
                true_range = np.max(ranges, axis=1)
                atr_temp = true_range.rolling(period).mean()
                df['adx'] = (atr_temp / df['close'] * 100).rolling(period).mean()
                calculated.append('ADX')
            elif name == 'stoch':
                period = trial_params.get('stoch_period', params.get('period', 14)) if trial_params else params.get('period', 14)
                smooth_k = params.get('smooth_k', 3)
                smooth_d = params.get('smooth_d', 3)
                low_min = df['low'].rolling(window=period).min()
                high_max = df['high'].rolling(window=period).max()
                df['stoch_k'] = 100 * ((df['close'] - low_min) / (high_max - low_min))
                df['stoch_k'] = df['stoch_k'].rolling(window=smooth_k).mean()
                df['stoch_d'] = df['stoch_k'].rolling(window=smooth_d).mean()
                calculated.append('Stochastic')
                
            elif name == 'obv':
                df['obv'] = (np.sign(df['close'].diff()) * df['volume']).fillna(0).cumsum()
                calculated.append('OBV')
                
            elif name == 'vwap':
                df['vwap'] = (df['volume'] * (df['high'] + df['low'] + df['close']) / 3).cumsum() / df['volume'].cumsum()
                calculated.append('VWAP')
                
            elif name == 'ichimoku':
                period = params.get('period', 9)
                high_9 = df['high'].rolling(window=period).max()
                low_9 = df['low'].rolling(window=period).min()
                df['ichimoku_conversion'] = (high_9 + low_9) / 2
                high_26 = df['high'].rolling(window=26).max()
                low_26 = df['low'].rolling(window=26).min()
                df['ichimoku_base'] = (high_26 + low_26) / 2
                calculated.append('Ichimoku')
                
            elif name == 'supertrend':
                period = trial_params.get('supertrend_period', params.get('period', 10)) if trial_params else params.get('period', 10)
                multiplier = params.get('multiplier', 3)
                high_low = df['high'] - df['low']
                high_close = np.abs(df['high'] - df['close'].shift())
                low_close = np.abs(df['low'] - df['close'].shift())
                ranges = pd.concat([high_low, high_close, low_close], axis=1)
                true_range = np.max(ranges, axis=1)
                atr = true_range.rolling(period).mean()
                hl_avg = (df['high'] + df['low']) / 2
                upper_band = hl_avg + (multiplier * atr)
                lower_band = hl_avg - (multiplier * atr)
                df['supertrend'] = lower_band  # Basitleştirilmiş
                calculated.append('SuperTrend')
                
                
        except Exception as e:
            print(json.dumps({"log": f"⚠️ Failed to calculate {name}: {e}"}))
    
    return df, calculated


def backtest(df, config, indicators, trial_params=None, return_trades=False, df_htf=None):
    """Backtest yap - detaylı trade bilgileri ile"""
    balance = config.get('initialBalance', 10000)
    initial_balance = balance
    position = None
    trades = []
    
    if trial_params:
        stop_loss = trial_params['stop_loss'] / 100
        take_profit = trial_params['take_profit'] / 100
        rsi_oversold = trial_params.get('rsi_oversold', 30)
        rsi_overbought = trial_params.get('rsi_overbought', 70)
    else:
        stop_loss = config.get('stopLoss', 2) / 100
        take_profit = config.get('takeProfit', 5) / 100
        rsi_oversold = config.get('indicators', {}).get('rsi', {}).get('oversold', 30)
        rsi_overbought = config.get('indicators', {}).get('rsi', {}).get('overbought', 70)
    
    position_type = (config.get('positionType') or 'BOTH').upper()
    leverage = config.get('leverage', 1)
    trailing_stop = config.get('trailingStop', False)
    trailing_pct = config.get('trailingPercent', 1) / 100
    
    if config.get('positionSizeType') == 'fixed':
        position_size = config.get('fixedUsdt', 1000)
    else:
        position_size = balance * (config.get('balancedPercent', 100) / 100)
    
    highest_price = 0
    lowest_price = float('inf')
    
    for i in range(50, len(df)):
        row = df.iloc[i]
        
        # Açık pozisyon kontrolü
        if position:
            pnl_pct = (row['close'] - position['entry']) / position['entry']
            
            if position['type'] == 'SHORT':
                pnl_pct = -pnl_pct
            
            # Trailing stop
            if trailing_stop and pnl_pct > 0:
                if position['type'] == 'LONG':
                    if row['close'] > highest_price:
                        highest_price = row['close']
                    trailing_loss = (highest_price - row['close']) / highest_price
                else:
                    if row['close'] < lowest_price:
                        lowest_price = row['close']
                    trailing_loss = (row['close'] - lowest_price) / lowest_price
                
                if trailing_loss >= trailing_pct:
                    pnl = position['size'] * pnl_pct * leverage
                    balance += pnl
                    
                    # Detaylı trade bilgisi
                    duration = (row['timestamp'] - position['entry_time']).total_seconds() / 3600  # saat
                    trades.append({
                        'type': position['type'],
                        'entry_price': round(position['entry'], 6),
                        'exit_price': round(row['close'], 6),
                        'entry_time': position['entry_time'].strftime('%Y-%m-%d %H:%M:%S'),
                        'exit_time': row['timestamp'].strftime('%Y-%m-%d %H:%M:%S'),
                        'duration_hours': round(duration, 2),
                        'position_size': round(position['size'], 2),
                        'pnl': round(pnl, 2),
                        'pnl_pct': round(pnl_pct * 100, 2),
                        'balance_after': round(balance, 2),
                        'exit_reason': 'trailing_stop',
                        'entry_signals': position.get('entry_signals', []),
                        'exit_details': f"Trailing Stop: {trailing_pct*100:.1f}% from peak",
                    })
                    
                    position = None
                    highest_price = 0
                    lowest_price = float('inf')
                    continue
            
            # Stop Loss / Take Profit
            if pnl_pct <= -stop_loss or pnl_pct >= take_profit:
                pnl = position['size'] * pnl_pct * leverage
                balance += pnl
                
                duration = (row['timestamp'] - position['entry_time']).total_seconds() / 3600
                exit_reason = 'stop_loss' if pnl_pct <= -stop_loss else 'take_profit'
                
                trades.append({
                    'type': position['type'],
                    'entry_price': round(position['entry'], 6),
                    'exit_price': round(row['close'], 6),
                    'entry_time': position['entry_time'].strftime('%Y-%m-%d %H:%M:%S'),
                    'exit_time': row['timestamp'].strftime('%Y-%m-%d %H:%M:%S'),
                    'duration_hours': round(duration, 2),
                    'position_size': round(position['size'], 2),
                    'pnl': round(pnl, 2),
                    'pnl_pct': round(pnl_pct * 100, 2),
                    'balance_after': round(balance, 2),
                    'exit_reason': exit_reason,
                    'entry_signals': position.get('entry_signals', []),
                    'exit_details': f"{exit_reason.replace('_', ' ').title()}: SL={stop_loss*100:.1f}%, TP={take_profit*100:.1f}%",
                })
                
                position = None
                highest_price = 0
                lowest_price = float('inf')
                
                if config.get('positionSizeType') == 'balanced':
                    position_size = balance * (config.get('balancedPercent', 100) / 100)
        
        # Yeni pozisyon - LONG
        if not position and balance > 0 and position_type in ['LONG', 'BOTH']:
            long_signal = False
            signal_count = 0
            required_signals = 0
            
            # RSI
            if 'rsi' in df.columns and 'rsi' in indicators:
                required_signals += 1
                if row['rsi'] < rsi_oversold:
                    signal_count += 1
            
            # Bollinger Bands
            if 'bb_lower' in df.columns and 'bb' in indicators:
                required_signals += 1
                if row['close'] < row['bb_lower']:
                    signal_count += 1
            
            # MACD
            if 'macd' in df.columns and 'macd_signal' in df.columns and 'macd' in indicators:
                required_signals += 1
                if row['macd'] > row['macd_signal']:
                    signal_count += 1
            
            # EMA
            if 'ema' in df.columns and 'ema' in indicators:
                required_signals += 1
                if row['close'] > row['ema']:
                    signal_count += 1
            
            # SMA
            if 'sma' in df.columns and 'sma' in indicators:
                required_signals += 1
                if row['close'] > row['sma']:
                    signal_count += 1
            
            # Stochastic
            if 'stoch_k' in df.columns and 'stoch' in indicators:
                required_signals += 1
                if row['stoch_k'] < 20:
                    signal_count += 1
            
            # ADX (trend gücü)
            if 'adx' in df.columns and 'adx' in indicators:
                required_signals += 1
                if row['adx'] > 1.0:  # Basitleştirilmiş ADX için düşük threshold
                    signal_count += 1
            
            # ATR (volatilite yüksekse giriş)
            if 'atr' in df.columns and 'atr' in indicators:
                required_signals += 1
                atr_threshold = row['close'] * 0.005  # %0.5 volatilite
                if row['atr'] > atr_threshold:
                    signal_count += 1
            
            # OBV
            if 'obv' in df.columns and 'obv' in indicators:
                required_signals += 1
                if i > 0 and row['obv'] > df.iloc[i-1]['obv']:
                    signal_count += 1
            
            # VWAP
            if 'vwap' in df.columns and 'vwap' in indicators:
                required_signals += 1
                if row['close'] > row['vwap']:
                    signal_count += 1
            
            # Ichimoku
            if 'ichimoku_conversion' in df.columns and 'ichimoku' in indicators:
                required_signals += 1
                if row['close'] > row['ichimoku_conversion']:
                    signal_count += 1
            
            # SuperTrend
            if 'supertrend' in df.columns and 'supertrend' in indicators:
                required_signals += 1
                if row['close'] > row['supertrend']:
                    signal_count += 1
            
            # %50+ çoğunluk mantığı
            min_signals = max(1, (config.get("enabledIndicatorsCount", required_signals) + 1) // 2)  # Yukarı yuvarla
            
            # HTF trend kontrolü (LONG)
            htf_trend_ok = True
            if df_htf is not None and required_signals > 0 and signal_count >= min_signals:
                try:
                    htf_row = df_htf[df_htf["timestamp"] <= row["timestamp"]]
                    if len(htf_row) > 0:
                        htf_row = htf_row.iloc[-1]
                        htf_trend_ok = bool(htf_row["trend_up"])
                except Exception as e:
                    htf_trend_ok = True
            
            if required_signals > 0 and signal_count >= min_signals and htf_trend_ok:
                long_signal = True
            
            if long_signal:
                entry_signals = []
                if "rsi" in df.columns and "rsi" in indicators and row['rsi'] < rsi_oversold:
                    entry_signals.append(f"RSI: {row['rsi']:.1f} < {rsi_oversold}")
                if "bb_lower" in df.columns and "bb" in indicators and row['close'] < row['bb_lower']:
                    entry_signals.append(f"BB: Price below lower band")
                if "macd" in df.columns and "macd_signal" in df.columns and "macd" in indicators and row['macd'] > row['macd_signal']:
                    entry_signals.append(f"MACD: Bullish cross")
                if "ema" in df.columns and "ema" in indicators and row['close'] > row['ema']:
                    entry_signals.append(f"EMA: Price above EMA")
                if "sma" in df.columns and "sma" in indicators and row['close'] > row['sma']:
                    entry_signals.append(f"SMA: Price above SMA")
                if "stoch_k" in df.columns and "stoch" in indicators and row['stoch_k'] < 20:
                    entry_signals.append(f"Stoch: {row['stoch_k']:.1f} < 20")
                if "adx" in df.columns and "adx" in indicators and row['adx'] > 1.0:
                    entry_signals.append(f"ADX: Strong trend")
                if "atr" in df.columns and "atr" in indicators:
                    entry_signals.append(f"ATR: High volatility")
                if "ichimoku_conversion" in df.columns and "ichimoku" in indicators and row['close'] > row['ichimoku_conversion']:
                    entry_signals.append(f"Ichimoku: Price above conversion")
                if "supertrend" in df.columns and "supertrend" in indicators and row['close'] > row['supertrend']:
                    entry_signals.append(f"SuperTrend: Bullish")
                # Position size'ı güncelle (balance değiştiği için)
                if position_type != 'Fixed':
                    position_size = balance * (config.get('balancedPercent', 100) / 100)
                size = min(position_size, balance)
                position = {
                    'entry': row['close'],
                    'entry_time': row['timestamp'],
                    'size': size,
                    'type': 'LONG',
                    'entry_signals': entry_signals
                }
                # Temizle entry_signals
                entry_signals = [s.replace("\n", " ").replace("\r", " ").replace("\"", "").replace("\\", "") for s in entry_signals]
                highest_price = row['close']
                lowest_price = float('inf')
        
        # Yeni pozisyon - SHORT
        if not position and balance > 0 and position_type in ['SHORT', 'BOTH']:
            short_signal = False
            signal_count = 0
            required_signals = 0
            
            # RSI
            if 'rsi' in df.columns and 'rsi' in indicators:
                required_signals += 1
                if row['rsi'] > rsi_overbought:
                    signal_count += 1
            
            # Bollinger Bands
            if 'bb_upper' in df.columns and 'bb' in indicators:
                required_signals += 1
                if row['close'] > row['bb_upper']:
                    signal_count += 1
            
            # MACD
            if 'macd' in df.columns and 'macd_signal' in df.columns and 'macd' in indicators:
                required_signals += 1
                if row['macd'] < row['macd_signal']:
                    signal_count += 1
            
            # EMA
            if 'ema' in df.columns and 'ema' in indicators:
                required_signals += 1
                if row['close'] < row['ema']:
                    signal_count += 1
            
            # SMA
            if 'sma' in df.columns and 'sma' in indicators:
                required_signals += 1
                if row['close'] < row['sma']:
                    signal_count += 1
            
            # Stochastic
            if 'stoch_k' in df.columns and 'stoch' in indicators:
                required_signals += 1
                if row['stoch_k'] > 80:
                    signal_count += 1
            
            # ADX (trend gücü)
            if 'adx' in df.columns and 'adx' in indicators:
                required_signals += 1
                if row['adx'] > 1.0:  # Basitleştirilmiş ADX için düşük threshold
                    signal_count += 1
            
            # ATR (volatilite yüksekse giriş)
            if 'atr' in df.columns and 'atr' in indicators:
                required_signals += 1
                atr_threshold = row['close'] * 0.005  # %0.5 volatilite
                if row['atr'] > atr_threshold:
                    signal_count += 1
            
            # OBV
            if 'obv' in df.columns and 'obv' in indicators:
                required_signals += 1
                if i > 0 and row['obv'] < df.iloc[i-1]['obv']:
                    signal_count += 1
            
            # VWAP
            if 'vwap' in df.columns and 'vwap' in indicators:
                required_signals += 1
                if row['close'] < row['vwap']:
                    signal_count += 1
            
            # Ichimoku
            if 'ichimoku_conversion' in df.columns and 'ichimoku' in indicators:
                required_signals += 1
                if row['close'] < row['ichimoku_conversion']:
                    signal_count += 1
            
            # SuperTrend
            if 'supertrend' in df.columns and 'supertrend' in indicators:
                required_signals += 1
                if row['close'] < row['supertrend']:
                    signal_count += 1
            
            # %50+ çoğunluk mantığı
            min_signals = max(1, (config.get("enabledIndicatorsCount", required_signals) + 1) // 2)  # Yukarı yuvarla
            if required_signals > 0 and signal_count >= min_signals:
                # HTF trend kontrolü
                htf_trend_ok = True
                if df_htf is not None:
                    # Timestamp eşleştir
                    htf_row = df_htf[df_htf["timestamp"] <= row["timestamp"]].iloc[-1] if len(df_htf[df_htf["timestamp"] <= row["timestamp"]]) > 0 else None
                    if htf_row is not None:
                        htf_trend_ok = not htf_row["trend_up"]  # SHORT için trend DOWN olmalı
                if htf_trend_ok:
                    short_signal = True
            
            if short_signal:
                entry_signals = []
                if "rsi" in df.columns and "rsi" in indicators and row['rsi'] > rsi_overbought:
                    entry_signals.append(f"RSI: {row['rsi']:.1f} > {rsi_overbought}")
                if "bb_upper" in df.columns and "bb" in indicators and row['close'] > row['bb_upper']:
                    entry_signals.append(f"BB: Price above upper band")
                if "macd" in df.columns and "macd_signal" in df.columns and "macd" in indicators and row['macd'] < row['macd_signal']:
                    entry_signals.append(f"MACD: Bearish cross")
                if "ema" in df.columns and "ema" in indicators and row['close'] < row['ema']:
                    entry_signals.append(f"EMA: Price below EMA")
                if "sma" in df.columns and "sma" in indicators and row['close'] < row['sma']:
                    entry_signals.append(f"SMA: Price below SMA")
                if "stoch_k" in df.columns and "stoch" in indicators and row['stoch_k'] > 80:
                    entry_signals.append(f"Stoch: {row['stoch_k']:.1f} > 80")
                if "adx" in df.columns and "adx" in indicators and row['adx'] > 1.0:
                    entry_signals.append(f"ADX: Strong trend")
                if "atr" in df.columns and "atr" in indicators:
                    entry_signals.append(f"ATR: High volatility")
                if "ichimoku_conversion" in df.columns and "ichimoku" in indicators and row['close'] < row['ichimoku_conversion']:
                    entry_signals.append(f"Ichimoku: Price below conversion")
                if "supertrend" in df.columns and "supertrend" in indicators and row['close'] < row['supertrend']:
                    entry_signals.append(f"SuperTrend: Bearish")
                # Position size'ı güncelle (balance değiştiği için)
                if position_type != 'Fixed':
                    position_size = balance * (config.get('balancedPercent', 100) / 100)
                size = min(position_size, balance)
                position = {
                    'entry': row['close'],
                    'entry_time': row['timestamp'],
                    'size': size,
                    'type': 'SHORT',
                    'entry_signals': entry_signals
                }
                highest_price = 0
                lowest_price = row['close']
    
    # Sonuçlar
    total_return = ((balance - initial_balance) / initial_balance) * 100
    win_trades = [t for t in trades if t['pnl'] > 0]
    win_rate = (len(win_trades) / len(trades) * 100) if trades else 0
    
    long_trades = [t for t in trades if t['type'] == 'LONG']
    short_trades = [t for t in trades if t['type'] == 'SHORT']
    
    # Max Drawdown hesapla
    max_dd = 0
    peak = initial_balance
    for trade in trades:
        balance_after = trade.get('balance_after', initial_balance)
        if balance_after > peak:
            peak = balance_after
        dd = ((peak - balance_after) / peak) * 100
        if dd > max_dd:
            max_dd = dd
    
    # Exit reason istatistikleri
    exit_reasons = {}
    for trade in trades:
        reason = trade.get('exit_reason', 'unknown')
        exit_reasons[reason] = exit_reasons.get(reason, 0) + 1
    
    # Sharpe Ratio hesapla
    sharpe_ratio = 0
    if len(trades) > 1:
        returns = [t.get('pnl_pct', 0) for t in trades]
        avg_return = sum(returns) / len(returns)
        std_dev = (sum([(r - avg_return) ** 2 for r in returns]) / len(returns)) ** 0.5
        if std_dev > 0:
            sharpe_ratio = avg_return / std_dev
    
    result = {
        'trades': len(trades),
        'return': round(total_return, 2),
        'winRate': round(win_rate, 2),
        'finalBalance': round(balance, 2),
        'longTrades': len(long_trades),
        'shortTrades': len(short_trades),
        'maxDrawdown': round(max_dd, 2),
        'sharpeRatio': round(sharpe_ratio, 2),
        'exitReasons': exit_reasons
    }
    
    if return_trades:
        result['trade_details'] = trades
    
    return result




def normalize_best_params(best_params):
    """Retest'te gelen params anahtarlarını optimizer/backtest beklediği formata normalize eder"""
    if not isinstance(best_params, dict):
        return {}

    p = dict(best_params)

    # camelCase -> snake_case eşleştirmeleri
    if "stopLoss" in p and "stop_loss" not in p:
        p["stop_loss"] = p["stopLoss"]
    if "takeProfit" in p and "take_profit" not in p:
        p["take_profit"] = p["takeProfit"]
    if "leverage" in p:
        p["leverage"] = p["leverage"]

    # sayısal tip güvenliği
    for k in ["stop_loss", "take_profit", "leverage"]:
        if k in p:
            try:
                p[k] = float(p[k])
            except Exception:
                pass

    return p


def optimize_with_optuna(df_original, config, indicators, n_trials=100, df_htf=None):
    """Optuna ile optimize et"""
    
    def objective(trial):
        trial_params = {
            'stop_loss': trial.suggest_float('stop_loss', 1.0, 5.0, step=0.5),
            'take_profit': trial.suggest_float('take_profit', 3.0, 15.0, step=0.5),
        }
        
        if 'rsi' in indicators:
            trial_params['rsi_oversold'] = trial.suggest_int('rsi_oversold', 20, 40, step=5)
            trial_params['rsi_overbought'] = trial.suggest_int('rsi_overbought', 60, 80, step=5)
            trial_params['rsi_period'] = trial.suggest_int('rsi_period', 10, 20, step=2)
        
        if 'bb' in indicators:
            trial_params['bb_period'] = trial.suggest_int('bb_period', 15, 30, step=5)
            trial_params['bb_std'] = trial.suggest_float('bb_std', 1.5, 3.0, step=0.5)
        
        if 'atr' in indicators:
            trial_params['atr_period'] = trial.suggest_int('atr_period', 10, 20, step=2)
        
        if 'macd' in indicators:
            trial_params['macd_fast'] = trial.suggest_int('macd_fast', 8, 16, step=2)
            trial_params['macd_slow'] = trial.suggest_int('macd_slow', 20, 30, step=2)
            trial_params['macd_signal'] = trial.suggest_int('macd_signal', 7, 11, step=2)
        
        if 'ema' in indicators:
            trial_params['ema_period'] = trial.suggest_int('ema_period', 15, 30, step=5)
        
        if 'sma' in indicators:
            trial_params['sma_period'] = trial.suggest_int('sma_period', 30, 70, step=10)
        
        if 'adx' in indicators:
            trial_params['adx_period'] = trial.suggest_int('adx_period', 10, 20, step=2)
        
        df_copy = df_original.copy()
        df_copy, _ = calculate_indicators(df_copy, indicators, trial_params)
        
        result = backtest(df_copy, config, indicators, trial_params, return_trades=False, df_htf=df_htf)
        
        return result['return']
    
    print(json.dumps({"log": f"🔬 Starting Optuna optimization with {n_trials} trials..."}))
    
    study = optuna.create_study(direction='maximize')
    study.optimize(objective, n_trials=n_trials, show_progress_bar=False)
    
    print(json.dumps({"log": f"✅ Optuna completed! Best return: {study.best_value:.2f}%"}))
    print(json.dumps({"log": f"📊 Best params: {json.dumps(study.best_params)}"}))
    
    return study.best_params, study.best_value


def main():
    """Ana fonksiyon"""
    try:
        config = json.loads(sys.stdin.read())
        
        coins = config.get("coins", config.get("selectedCoins", []))
        
        # ✅ Fallback: route bazen "symbol" yolluyor
        if not coins and config.get("symbol"):
            coins = [config.get("symbol")]
        
        interval = config.get("interval", config.get("timeframe", "1h"))
        pt = config.get("positionType")
        if isinstance(pt, str):
            config["positionType"] = pt.lower()
        
        # ✅ Normalize date keys (backend/FE farklı gönderebiliyor)
        start_date = config.get("start_date") or config.get("startDate")
        end_date = config.get("end_date") or config.get("endDate")
        
        # ✅ Retest/Optimize mode
        mode = (config.get("mode") or "optimize").lower()
        
        # ✅ Params normalize: best_params / params
        best_params_input = config.get("best_params") or config.get("params")
        # If frontend sends `params` (retest), treat it like best_params_input to bypass Optuna
        if not best_params_input and isinstance(config.get("params"), dict):
            best_params_input = config.get("params")
        
        n_trials = config.get("nTrials", 100)
        higher_tf = config.get("higherTimeframe", "4h")
        
        print(json.dumps({"log": "🚀 Starting optimization..."}))
        
        if not OPTUNA_AVAILABLE:
            print(json.dumps({"log": "❌ Optuna not installed! Run: pip install optuna"}))
            sys.exit(1)
        
        results = []
        
        for symbol in coins:
            print(json.dumps({"log": f"📈 Optimizing {symbol}..."}))
            
            df = get_ohlcv(symbol, interval, start_date, end_date)
            
            # Higher Timeframe verisi çek
            df_htf = get_ohlcv(symbol, higher_tf, start_date, end_date)
            if df_htf is None or len(df_htf) < 50:
                print(json.dumps({"log": f"⚠️ HTF data insufficient for {symbol}, skipping HTF filter"}))
                df_htf = None
            
            
            # HTF trend hesapla (EMA50)
            if df_htf is not None:
                df_htf["ema_50"] = df_htf["close"].ewm(span=50, adjust=False).mean()
                df_htf["trend_up"] = df_htf["close"] > df_htf["ema_50"]
                print(json.dumps({"log": f"✅ HTF ({higher_tf}) trend calculated"}))
            if df is None or len(df) < 100:
                print(json.dumps({"log": f"❌ Insufficient data for {symbol}!"}))
                continue
            
            indicators_config = config.get('indicators', {})
            # Entry/Exit formatını flat yap
            if "entry" in indicators_config or "exit" in indicators_config:
                entry_indicators = indicators_config.get("entry", {})
                exit_indicators = indicators_config.get("exit", {})
                indicators_config = {**entry_indicators, **exit_indicators}
            df, calculated_indicators = calculate_indicators(df, indicators_config)
            
            if calculated_indicators:
                print(json.dumps({"log": f"📈 Calculated indicators: {', '.join(calculated_indicators)}"}))
            else:
                continue
            
            # ✅ RETEST: best_params/params geldiyse Optuna BYPASS (mode gelmese bile)
            if best_params_input:
                print(json.dumps({"log": "🔄 Retest-like run: best_params provided, Optuna bypass"}))
                best_params = normalize_best_params(best_params_input)
                best_return = 0
            else:
                best_params, best_return = optimize_with_optuna(df, config, indicators_config, n_trials, df_htf)
            
            # En iyi parametrelerle DETAYLI backtest
            df_final = df.copy()
            df_final, _ = calculate_indicators(df_final, indicators_config, best_params)
            result = backtest(df_final, config, indicators_config, best_params, return_trades=True, df_htf=df_htf)
            result['best_params'] = best_params
            result['symbol'] = symbol
            
            # OHLCV verisini de ekle (chart için)
            result['ohlcv'] = df_final[['timestamp', 'open', 'high', 'low', 'close', 'volume']].tail(200).to_dict('records')
            
            print(json.dumps({"log": f"💰 Final: {result['trades']} trades ({result['longTrades']} LONG, {result['shortTrades']} SHORT), {result['return']}% return, {result['winRate']}% win rate"}))
            
            results.append({
                'coin': symbol,
                **result
            })
        
        print(json.dumps({"log": "🎉 Optimization completed!"}))
        # Fix Timestamp serialization
        for result in results:
            if 'trades_list' in result and result['trades_list']:
                for trade in result['trades_list']:
                    if 'entry_time' in trade:
                        trade['entry_time'] = str(trade['entry_time'])
                    if 'exit_time' in trade:
                        trade['exit_time'] = str(trade['exit_time'])
        

        # Add OHLCV data to results
        for result in results:
            symbol = result.get('coin')
            if symbol:
                csv_path = f"engine/data/{symbol}_1h.csv"
                try:
                    import pandas as pd
                    df_csv = pd.read_csv(csv_path)
                    df_csv = df_csv.tail(200)
                    ohlcv = df_csv[['timestamp','open','high','low','close','volume']].to_dict('records')
                    result['ohlcv'] = ohlcv
                except Exception as e:
                    print(json.dumps({"log": f"⚠️ Could not load OHLCV for {symbol}: {e}"}))

        print(json.dumps({"log": "📤 Sending results to frontend..."}), flush=True)
        print(json.dumps({"log": f"🔍 Results count: {len(results)}"}), flush=True)
        print(json.dumps({"log": f"🔍 First result keys: {list(results[0].keys()) if results else 'empty'}"}), flush=True)

        # Clean NaN, Infinity and unsafe characters
        def clean_json(obj):
            if isinstance(obj, dict):
                return {k: clean_json(v) for k, v in obj.items()}
            if isinstance(obj, list):
                return [clean_json(item) for item in obj]
            if isinstance(obj, float):
                if obj != obj or obj == float('inf') or obj == float('-inf'):
                    return 0
                return obj
            if isinstance(obj, str):
                # Strip control chars that can break JSON parsing
                s = obj.replace("\n", " ").replace("\r", " ").replace("\t", " ")
                s = "".join(ch if ord(ch) >= 32 else " " for ch in s)
                return s
            return obj

        results = clean_json(results)

        try:
            result_json = json.dumps({"results": results}, ensure_ascii=False, allow_nan=False)
            print(json.dumps({"log": f"📏 JSON size: {len(result_json)} bytes"}), flush=True)

            # JSON'u tek başına gönder (başında/sonunda hiçbir şey olmasın)
            sys.stdout.write(result_json + "\n")
            sys.stdout.flush()

            # Log'u stderr'e yaz (stdout'u kirletme)
            sys.stderr.write("✅ Results sent successfully!\n")
            sys.stderr.flush()
        except Exception as e:
            print(json.dumps({"log": f"❌ JSON Error: {str(e)}"}), flush=True)
            import traceback
            print(json.dumps({"log": traceback.format_exc()}), flush=True)

    except Exception as e:
        print(json.dumps({"log": f"❌ Error: {str(e)}"}))
        import traceback
        print(json.dumps({"log": traceback.format_exc()}))


if __name__ == "__main__":
    main()


def export_to_freqtrade(result, indicators_config):
    """Sonuçları Freqtrade strategy'ye çevir"""
    import sys
    sys.path.append('engine')
    from freqtrade_generator import generate_freqtrade_strategy
    
    strategy_code = generate_freqtrade_strategy(
        result['best_params'],
        indicators_config,
        {
            'return': result['return'],
            'winRate': result['winRate'],
            'trades': result['trades'],
            'maxDrawdown': result.get('maxDrawdown', 0)
        },
        result['symbol']
    )
    
    return strategy_code
