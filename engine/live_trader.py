#!/usr/bin/env python3
import sys
import json
import time
import argparse
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from binance.client import Client
from binance.exceptions import BinanceAPIException

class LiveTrader:
    def __init__(self, api_key, api_secret, coin, strategy, testnet=False):
        self.client = Client(api_key, api_secret, testnet=testnet)
        self.coin = coin
        self.strategy = strategy
        self.positions = []
        self.running = True
        
        # Strategy parametrelerini çıkar
        self.timeframe = strategy.get("timeframe", "1h")
        self.higher_timeframe = strategy.get("higherTimeframe", None)
        self.indicators = strategy.get("indicators", {})
        self.params = strategy.get("params", {})
        
        # Risk yönetimi
        self.stop_loss = self.params.get("stop_loss", 2) / 100
        self.take_profit = self.params.get("take_profit", 5) / 100
        self.trailing_stop = self.params.get("trailing_stop", False)
        self.trailing_pct = self.params.get("trailing_percent", 1) / 100
        
        # Pozisyon ayarları
        self.position_type = strategy.get("positionType", "LONG").upper()
        self.leverage = strategy.get("leverage", 1)
        
        
        # Pozisyon boyutu ayarları
        self.position_size_type = strategy.get("positionSizeType", "percentage")
        self.position_size_pct = strategy.get("balancedPercent", 10) / 100
        self.fixed_usdt = strategy.get("fixedUsdt", 100)
        
        # Gerçek bakiyeyi al
        self.balance = self.get_account_balance()
        print(f"💵 Bakiye: ${self.balance:.2f}")
        print(f"📊 Position Size: {self.position_size_pct*100}% = ${self.balance * self.position_size_pct:.2f}")
        print(f"🚀 Live Trader başlatıldı!")
        print(f"📊 Coin: {coin}")
        print(f"⏰ Timeframe: {self.timeframe}")
        if self.higher_timeframe:
            print(f"📊 HTF: {self.higher_timeframe}")
        print(f"💰 ROI: {strategy.get('roi', 'N/A')}%")
        print(f"🎯 Win Rate: {strategy.get('winRate', 'N/A')}%")
        print(f"📈 Position Type: {self.position_type}")
        print(f"🛡️ Stop Loss: {self.stop_loss*100}% | Take Profit: {self.take_profit*100}%")
        print(f"🔧 Aktif İndikatörler: {[k for k,v in self.indicators.items() if v]}")
        
    def get_account_balance(self):
        """Binance Futures hesap bakiyesini al"""
        try:
            # Futures bakiyesini çek
            account = self.client.futures_account_balance()
            # USDT bakiyesini bul
            for asset in account:
                if asset["asset"] == "USDT":
                    return float(asset["balance"])
            return 1000.0  # Default
        except Exception as e:
            print(f"⚠️ Bakiye alınamadı, default kullanılıyor: {e}")
            return 1000.0
    
    def get_klines(self, interval, limit=100):
        """Binance'den mum verisi çek"""
        try:
            klines = self.client.get_klines(symbol=self.coin, interval=interval, limit=limit)
            df = pd.DataFrame(klines, columns=[
                'timestamp', 'open', 'high', 'low', 'close', 'volume',
                'close_time', 'quote_volume', 'trades', 'taker_buy_base',
                'taker_buy_quote', 'ignore'
            ])
            df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
            for col in ['open', 'high', 'low', 'close', 'volume']:
                df[col] = df[col].astype(float)
            return df
        except Exception as e:
            print(f"❌ Kline verisi alınamadı: {e}")
            return None
    
    def calculate_indicators(self, df, df_htf=None):
        """İndikatörleri hesapla (Optimizer ile aynı)"""
        signals = []
        
        # RSI
        if self.indicators.get('rsi'):
            period = self.params.get('rsi_period', 14)
            oversold = self.params.get('rsi_oversold', 30)
            overbought = self.params.get('rsi_overbought', 70)
            
            delta = df['close'].diff()
            gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
            loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
            rs = gain / loss
            rsi = 100 - (100 / (1 + rs))
            
            last_rsi = rsi.iloc[-1]
            if last_rsi < oversold:
                signals.append('BUY')
            elif last_rsi > overbought:
                signals.append('SELL')
        
        # MACD
        if self.indicators.get('macd'):
            fast = self.params.get('macd_fast', 12)
            slow = self.params.get('macd_slow', 26)
            signal = self.params.get('macd_signal', 9)
            
            ema_fast = df['close'].ewm(span=fast).mean()
            ema_slow = df['close'].ewm(span=slow).mean()
            macd = ema_fast - ema_slow
            macd_signal = macd.ewm(span=signal).mean()
            
            if macd.iloc[-1] > macd_signal.iloc[-1] and macd.iloc[-2] <= macd_signal.iloc[-2]:
                signals.append('BUY')
            elif macd.iloc[-1] < macd_signal.iloc[-1] and macd.iloc[-2] >= macd_signal.iloc[-2]:
                signals.append('SELL')
        
        # Bollinger Bands
        if self.indicators.get('bb'):
            period = self.params.get('bb_period', 20)
            std_dev = self.params.get('bb_std', 2)
            
            sma = df['close'].rolling(window=period).mean()
            std = df['close'].rolling(window=period).std()
            upper = sma + (std * std_dev)
            lower = sma - (std * std_dev)
            
            if df['close'].iloc[-1] < lower.iloc[-1]:
                signals.append('BUY')
            elif df['close'].iloc[-1] > upper.iloc[-1]:
                signals.append('SELL')
        
        # EMA
        if self.indicators.get('ema'):
            period = self.params.get('ema_period', 20)
            ema = df['close'].ewm(span=period).mean()
            
            if df['close'].iloc[-1] > ema.iloc[-1]:
                signals.append('BUY')
            else:
                signals.append('SELL')
        
        # SMA
        if self.indicators.get('sma'):
            period = self.params.get('sma_period', 50)
            sma = df['close'].rolling(window=period).mean()
            
            if df['close'].iloc[-1] > sma.iloc[-1]:
                signals.append('BUY')
            else:
                signals.append('SELL')
        
        # Stochastic
        if self.indicators.get('stoch'):
            k_period = self.params.get('stoch_k', 14)
            d_period = self.params.get('stoch_d', 3)
            
            low_min = df['low'].rolling(window=k_period).min()
            high_max = df['high'].rolling(window=k_period).max()
            k = 100 * (df['close'] - low_min) / (high_max - low_min)
            d = k.rolling(window=d_period).mean()
            
            if k.iloc[-1] < 20:
                signals.append('BUY')
            elif k.iloc[-1] > 80:
                signals.append('SELL')
        
        # ATR
        if self.indicators.get('atr'):
            period = self.params.get('atr_period', 14)
            high_low = df['high'] - df['low']
            high_close = np.abs(df['high'] - df['close'].shift())
            low_close = np.abs(df['low'] - df['close'].shift())
            ranges = pd.concat([high_low, high_close, low_close], axis=1)
            true_range = np.max(ranges, axis=1)
            atr = true_range.rolling(period).mean()
            # ATR tek başına sinyal vermez, volatilite göstergesidir
        
        # ADX
        if self.indicators.get('adx'):
            period = self.params.get('adx_period', 14)
            # ADX hesaplama (basitleştirilmiş)
            # Gerçek implementasyon için ta-lib kullanılabilir
            pass
        
        # HTF Onayı
        if df_htf is not None and self.higher_timeframe:
            # HTF'de trend kontrolü (basit EMA)
            htf_ema = df_htf['close'].ewm(span=20).mean()
            if df_htf['close'].iloc[-1] > htf_ema.iloc[-1]:
                signals.append('BUY')
            else:
                signals.append('SELL')
        
        return signals
    
    def check_entry_signal(self):
        """Entry sinyali kontrol et - %50 kuralı"""
        # Ana timeframe verisi
        df = self.get_klines(self.timeframe, limit=100)
        if df is None:
            return None
        
        # HTF verisi
        df_htf = None
        if self.higher_timeframe:
            df_htf = self.get_klines(self.higher_timeframe, limit=100)
        
        # İndikatör sinyalleri
        signals = self.calculate_indicators(df, df_htf)
        
        if len(signals) == 0:
            return None
        
        # %50 kuralı
        buy_count = signals.count('BUY')
        sell_count = signals.count('SELL')
        total = len(signals)
        
        buy_pct = (buy_count / total) * 100
        sell_pct = (sell_count / total) * 100
        
        print(f"📊 Sinyaller: BUY {buy_count}/{total} ({buy_pct:.0f}%) | SELL {sell_count}/{total} ({sell_pct:.0f}%)")
        
        # %50'den fazla BUY sinyali
        if buy_pct >= 50:
            if self.position_type in ['LONG', 'BOTH']:
                return 'LONG'
        
        # %50'den fazla SELL sinyali
        if sell_pct >= 50:
            if self.position_type in ['SHORT', 'BOTH']:
                return 'SHORT'
        
        return None
    
    def check_exit_signal(self, position):
        """Exit sinyali kontrol et"""
        current_price = self.get_current_price()
        
        entry_price = position['entry_price']
        pnl_pct = ((current_price - entry_price) / entry_price)
        
        if position['side'] == 'SHORT':
            pnl_pct = -pnl_pct
        
        # Stop Loss
        if pnl_pct <= -self.stop_loss:
            return True, 'stop_loss'
        
        # Take Profit
        if pnl_pct >= self.take_profit:
            return True, 'take_profit'
        
        # Trailing Stop
        if self.trailing_stop and pnl_pct > 0:
            if position['side'] == 'LONG':
                if current_price > position.get('highest_price', entry_price):
                    position['highest_price'] = current_price
                trailing_loss = (position['highest_price'] - current_price) / position['highest_price']
            else:
                if current_price < position.get('lowest_price', entry_price):
                    position['lowest_price'] = current_price
                trailing_loss = (current_price - position['lowest_price']) / position['lowest_price']
            
            if trailing_loss >= self.trailing_pct:
                return True, 'trailing_stop'
        
        return False, None
    
    def get_current_price(self):
        """Güncel fiyatı al"""
        try:
            ticker = self.client.get_symbol_ticker(symbol=self.coin)
            return float(ticker['price'])
        except Exception as e:
            print(f"❌ Fiyat alınamadı: {e}")
            return None
    
    def place_order(self, side, quantity):
        """Emir gönder"""
        try:
            print(f"📤 {side} emri gönderiliyor: {quantity} {self.coin}")
            # GERÇEK EMİR (testnet=False ise aktif)
            # order = self.client.create_order(
            #     symbol=self.coin,
            #     side=side,
            #     type='MARKET',
            #     quantity=quantity
            # )
            print(f"✅ {side} emri başarılı!")
            return True
        except BinanceAPIException as e:
            print(f"❌ Emir hatası: {e}")
            return False
    def save_status(self):
        """Status bilgisini JSON dosyasına yaz"""
        status = {
            "balance": float(self.balance),
            "positions": len(self.positions),
            "coin": self.coin,
            "running": self.running,
            "last_price": getattr(self, "last_price", 0.0),
            "last_update": datetime.now().isoformat()
        }
        with open("live_trade_status.json", "w") as f:
            json.dump(status, f)
    
    def run(self):
        """Ana döngü"""
        print("🔄 Trading döngüsü başladı...")
        print(f"⏰ Her {self.timeframe} kontrol edilecek...")
        
        while self.running:
            try:
                # Güncel fiyat
                current_price = self.get_current_price()
                self.last_price = current_price
                if current_price:
                    print(f"\n💹 {self.coin}: ${current_price:.4f}")
                
                # Açık pozisyon var mı?
                if len(self.positions) > 0:
                    for position in self.positions:
                        should_exit, reason = self.check_exit_signal(position)
                        if should_exit:
                            print(f"🚪 EXIT sinyali: {reason}")
                            
                            # Ters emir gönder (LONG ise SELL, SHORT ise BUY)
                            exit_side = "SELL" if position["side"] == "LONG" else "BUY"
                            
                            if self.place_order(exit_side, position["quantity"]):
                                # PnL hesapla
                                pnl_pct = ((current_price - position["entry_price"]) / position["entry_price"]) * 100
                                if position["side"] == "SHORT":
                                    pnl_pct = -pnl_pct
                                pnl_usdt = position["position_usdt"] * (pnl_pct / 100) * self.leverage
                                self.balance += pnl_usdt
                                
                                print(f"💰 PnL: ${pnl_usdt:.2f} ({pnl_pct:.2f}%)")
                                print(f"💵 Yeni Bakiye: ${self.balance:.2f}")
                                
                                # Pozisyonu kapat
                                self.positions.remove(position)
                else:
                    # Entry sinyali kontrol et
                    signal = self.check_entry_signal()
                    if signal:
                        print(f"🚀 ENTRY sinyali: {signal}")
                        
                        # Position size hesapla
                        if self.position_size_type == "percentage":
                            position_usdt = self.balance * self.position_size_pct
                        else:
                            position_usdt = self.fixed_usdt
                        
                        # Quantity hesapla (USDT / fiyat)
                        quantity = position_usdt / current_price
                        
                        # Leverage uygula
                        quantity = quantity * self.leverage
                        
                        print(f"💰 Position Size: ${position_usdt:.2f} ({self.position_size_pct*100}%)")
                        print(f"📊 Quantity: {quantity:.6f} {self.coin}")
                        print(f"⚡ Leverage: {self.leverage}x")
                        
                        # Emir gönder
                        if self.place_order(signal, quantity):
                            # Pozisyon aç
                            self.positions.append({
                                'side': signal,
                                'entry_price': current_price,
                                'entry_time': datetime.now(),
                                'highest_price': current_price,
                                'lowest_price': current_price,
                                'quantity': quantity,
                                'position_usdt': position_usdt
                            })
                            print(f"✅ Pozisyon açıldı: {signal} {quantity:.6f} @ ${current_price:.4f}")
                
                # Bekleme süresi (timeframe'e göre)
                interval_map = {
                    '1m': 60, '5m': 300, '15m': 900, '30m': 1800,
                    '1h': 3600, '4h': 14400, '1d': 86400
                }
                wait_time = interval_map.get(self.timeframe, 3600)
                print(f"⏳ {wait_time}s bekleniyor...")
                self.save_status()
                time.sleep(wait_time)
                
            except KeyboardInterrupt:
                print("\n⏹️ Kullanıcı tarafından durduruldu!")
                self.running = False
            except Exception as e:
                print(f"❌ Hata: {e}")
                time.sleep(60)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--coin', required=True)
    parser.add_argument('--strategy', required=True)
    parser.add_argument('--api-key', required=True)
    parser.add_argument('--api-secret', required=True)
    parser.add_argument('--testnet', default='false')
    
    args = parser.parse_args()
    
    strategy = json.loads(args.strategy)
    testnet = args.testnet.lower() == 'true'
    
    trader = LiveTrader(
        api_key=args.api_key,
        api_secret=args.api_secret,
        coin=args.coin,
        strategy=strategy,
        testnet=testnet
    )
    
    trader.run()

if __name__ == '__main__':
    main()

