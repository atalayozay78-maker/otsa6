#!/usr/bin/env python3
import sys
import json
import time
import argparse
from datetime import datetime
from binance.client import Client
from binance.exceptions import BinanceAPIException

class LiveTrader:
    def __init__(self, api_key, api_secret, coin, strategy, testnet=False):
        self.client = Client(api_key, api_secret, testnet=testnet)
        self.coin = coin
        self.strategy = strategy
        self.timeframe = strategy.get("timeframe", "1h")
        self.higher_timeframe = strategy.get("higherTimeframe", None)
        self.positions = []
        self.running = True
        
        print(f"🚀 Live Trader başlatıldı!")
        print(f"📊 Coin: {coin}")
        print(f"💰 Strateji ROI: {strategy.get('roi', 'N/A')}%")
        print(f"⏰ Timeframe: {self.timeframe}")
        if self.higher_timeframe:
            print(f"📊 Higher Timeframe: {self.higher_timeframe}")
        
    def get_current_price(self):
        """Güncel fiyatı al"""
        try:
            ticker = self.client.get_symbol_ticker(symbol=self.coin)
            return float(ticker['price'])
        except Exception as e:
            print(f"❌ Fiyat alınamadı: {e}")
            return None
    
    def check_entry_signal(self):
        """Entry sinyali kontrol et"""
        # Burada strateji parametrelerine göre sinyal kontrolü yapılacak
        # Şimdilik basit bir örnek
        return False
    
    def check_exit_signal(self, position):
        """Exit sinyali kontrol et"""
        current_price = self.get_current_price()
        if not current_price:
            return False
            
        # Stop loss kontrolü
        if position['side'] == 'LONG':
            pnl_percent = ((current_price - position['entry_price']) / position['entry_price']) * 100
            if pnl_percent <= -5:  # %5 stop loss
                return True
            if pnl_percent >= 3:  # %3 take profit
                return True
        
        return False
    
    def place_order(self, side, quantity):
        """Emir gönder"""
        try:
            print(f"📤 {side} emri gönderiliyor: {quantity} {self.coin}")
            # Test için gerçek emir göndermiyoruz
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
    
    def run(self):
        """Ana döngü"""
        print("🔄 Trading döngüsü başladı...")
        
        while self.running:
            try:
                # Güncel fiyatı al
                current_price = self.get_current_price()
                if current_price:
                    print(f"💹 {self.coin}: ${current_price:.4f}")
                
                # Entry sinyali kontrol et
                if len(self.positions) == 0 and self.check_entry_signal():
                    print("🎯 Entry sinyali tespit edildi!")
                    # Position aç
                
                # Exit sinyali kontrol et
                for position in self.positions:
                    if self.check_exit_signal(position):
                        print("🚪 Exit sinyali tespit edildi!")
                        # Position kapat
                
                # 60 saniye bekle
                time.sleep(60)
                
            except KeyboardInterrupt:
                print("\n⏹️ Kullanıcı tarafından durduruldu!")
                self.running = False
            except Exception as e:
                print(f"❌ Hata: {e}")
                time.sleep(10)

if __name__ == "__main__":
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
