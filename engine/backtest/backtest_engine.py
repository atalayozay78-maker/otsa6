# placeholderimport pandas as pd
import numpy as np
from typing import Dict, List

class BacktestEngine:
    def __init__(self, symbol: str, timeframe: str, data: pd.DataFrame, params: dict):
        self.symbol = symbol
        self.timeframe = timeframe
        self.data = data
        self.params = params
        self.signals = []
        
    def run(self) -> Dict:
        """Backtest'i çalıştır"""
        df = self.data.copy()
        
        # İndikatörleri hesapla
        df = self.calculate_indicators(df)
        
        # Sinyalleri üret
        df = self.generate_signals(df)
        
        # Trade'leri simüle et
        trades = self.simulate_trades(df)
        
        # Performans metriklerini hesapla
        metrics = self.calculate_metrics(trades)
        
        return {
            **metrics,
            "signals": self.signals
        }
    
    def calculate_indicators(self, df: pd.DataFrame) -> pd.DataFrame:
        """İndikatörleri hesapla"""
        # RSI
        rsi_period = self.params.get("rsi_period", 14)
        df['rsi'] = self.calculate_rsi(df['close'], rsi_period)
        
        # MACD
        macd_fast = self.params.get("macd_fast", 12)
        macd_slow = self.params.get("macd_slow", 26)
        macd_signal = self.params.get("macd_signal", 9)
        df['macd'], df['signal'] = self.calculate_macd(
            df['close'], macd_fast, macd_slow, macd_signal
        )
        
        # EMA
        df['ema20'] = df['close'].ewm(span=20).mean()
        df['ema50'] = df['close'].ewm(span=50).mean()
        
        return df
    
    def generate_signals(self, df: pd.DataFrame) -> pd.DataFrame:
        """Buy/Sell sinyalleri üret"""
        df['signal'] = 0
        
        rsi_oversold = self.params.get("rsi_oversold", 30)
        rsi_overbought = self.params.get("rsi_overbought", 70)
        
        # Long sinyali
        long_condition = (
            (df['rsi'] < rsi_oversold) &
            (df['macd'] > df['signal']) &
            (df['ema20'] > df['ema50'])
        )
        df.loc[long_condition, 'signal'] = 1
        
        # Short sinyali
        short_condition = (
            (df['rsi'] > rsi_overbought) &
            (df['macd'] < df['signal']) &
            (df['ema20'] < df['ema50'])
        )
        df.loc[short_condition, 'signal'] = -1
        
        # Sinyalleri kaydet
        for idx, row in df.iterrows():
            if row['signal'] == 1:
                self.signals.append({
                    "time": int(row['timestamp']),
                    "type": "buy",
                    "price": float(row['close'])
                })
            elif row['signal'] == -1:
                self.signals.append({
                    "time": int(row['timestamp']),
                    "type": "sell",
                    "price": float(row['close'])
                })
        
        return df
    
    def simulate_trades(self, df: pd.DataFrame) -> List[Dict]:
        """Trade'leri simüle et"""
        trades = []
        position = None
        
        for idx, row in df.iterrows():
            if row['signal'] == 1 and position is None:
                # Long pozisyon aç
                position = {
                    "type": "long",
                    "entry_price": row['close'],
                    "entry_time": row['timestamp']
                }
            elif row['signal'] == -1 and position is not None:
                # Pozisyonu kapat
                position['exit_price'] = row['close']
                position['exit_time'] = row['timestamp']
                position['pnl'] = position['exit_price'] - position['entry_price']
                trades.append(position)
                position = None
        
        return trades
    
    def calculate_metrics(self, trades: List[Dict]) -> Dict:
        """Performans metriklerini hesapla"""
        if not trades:
            return {
                "trades": 0,
                "winRate": 0,
                "totalReturn": 0,
                "sharpe": 0,
                "maxDrawdown": 0
            }
        
        total_trades = len(trades)
        winning_trades = len([t for t in trades if t['pnl'] > 0])
        win_rate = winning_trades / total_trades if total_trades > 0 else 0
        
        total_pnl = sum([t['pnl'] for t in trades])
        returns = [t['pnl'] for t in trades]
        
        sharpe = np.mean(returns) / np.std(returns) if np.std(returns) > 0 else 0
        
        # Max drawdown hesapla
        cumulative = np.cumsum(returns)
        running_max = np.maximum.accumulate(cumulative)
        drawdown = running_max - cumulative
        max_drawdown = np.max(drawdown) if len(drawdown) > 0 else 0
        
        return {
            "trades": total_trades,
            "winRate": win_rate,
            "totalReturn": total_pnl,
            "sharpe": sharpe,
            "maxDrawdown": max_drawdown
        }
    
    @staticmethod
    def calculate_rsi(prices: pd.Series, period: int = 14) -> pd.Series:
        """RSI hesapla"""
        delta = prices.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        rs = gain / loss
        return 100 - (100 / (1 + rs))
    
    @staticmethod
    def calculate_macd(prices: pd.Series, fast: int, slow: int, signal: int):
        """MACD hesapla"""
        ema_fast = prices.ewm(span=fast).mean()
        ema_slow = prices.ewm(span=slow).mean()
        macd = ema_fast - ema_slow
        signal_line = macd.ewm(span=signal).mean()
        return macd, signal_line