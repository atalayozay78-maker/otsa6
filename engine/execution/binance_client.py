import ccxt
import json
from pathlib import Path

class BinanceClient:
    def __init__(self):
        # Load API keys from settings.json
        settings_file = Path(__file__).parent.parent.parent / "settings.json"
        self.api_key = None
        self.api_secret = None
        self.testnet = False
        
        if settings_file.exists():
            with open(settings_file) as f:
                settings = json.load(f)
                self.api_key = settings.get("apiKey")
                self.api_secret = settings.get("apiSecret")
                self.testnet = settings.get("testnet", False)
        
        self.exchange = ccxt.binance({
            'apiKey': self.api_key,
            'secret': self.api_secret,
            'enableRateLimit': True,
            'options': {
                'defaultType': 'future',  # futures trading
            }
        })
        
        if self.testnet:
            self.exchange.set_sandbox_mode(True)
    
    def get_balance(self):
        """Get USDT balance from Binance Futures"""
        try:
            if not self.api_key or not self.api_secret:
                print("⚠️ API keys not found, using demo balance")
                return 1000.0
            
            balance = self.exchange.fetch_balance()
            usdt_balance = balance['USDT']['free'] if 'USDT' in balance else 0
            print(f"💰 Real balance: ${usdt_balance:.2f} USDT")
            return float(usdt_balance)
        except Exception as e:
            print(f"❌ Balance fetch error: {e}")
            return 1000.0  # fallback to demo balance
    
    def get_current_price(self, symbol):
        """Get current price for a symbol"""
        try:
            ticker = self.exchange.fetch_ticker(symbol)
            return ticker['last']
        except Exception as e:
            print(f"❌ Price fetch error: {e}")
            return 0

# Singleton instance
_client = None

def get_client():
    global _client
    if _client is None:
        _client = BinanceClient()
    return _client
