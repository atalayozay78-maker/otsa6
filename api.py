from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
from typing import Dict, List, Optional
import os
import sys
import subprocess
import json

# Engine modüllerini import et
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

app = FastAPI(title="Binance Backtest Bot API")

# CORS ayarları
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ═══════════════════════════════════════════════════════════
# 📊 MODELS
# ═══════════════════════════════════════════════════════════
class PineScriptRequest(BaseModel):
    symbol: str
    timeframe: str
    script: str
    start: Optional[str] = "2024-01-01"
    end: Optional[str] = "2025-01-01"

class OptimizeRequest(BaseModel):
    symbol: str
    timeframe: str
    iterations: int
    cpu: int
    sourceMode: str
    csvPath: str
    start: str
    end: str


class AdvancedOptimizeRequest(BaseModel):
    coin: str
    timeframe: str
    start_date: str
    end_date: str
    optimization_method: str
    iterations: int
    config: Dict

# ═══════════════════════════════════════════════════════════
# 🔥 BACKTEST ENGINE
# ═══════════════════════════════════════════════════════════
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
        
        # Timestamp kontrolü
        if 'timestamp' not in df.columns:
            df['timestamp'] = pd.date_range(start='2024-01-01', periods=len(df), freq='1H').astype(int) // 10**6
        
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
        """Tüm indikatörleri hesapla"""
        print("📊 Calculating indicators...")
        
        # RSI
        rsi_period = int(self.params.get("rsi_period", 14))
        df['rsi'] = self.calculate_rsi(df['close'], rsi_period)
        
        # MACD
        macd_fast = int(self.params.get("macd_fast", 12))
        macd_slow = int(self.params.get("macd_slow", 26))
        macd_signal = int(self.params.get("macd_signal", 9))
        df['macd_line'], df['signal_line'] = self.calculate_macd(
            df['close'], macd_fast, macd_slow, macd_signal
        )
        
        # Stochastic
        stoch_period = int(self.params.get("stoch_period", 14))
        df['stoch_k'], df['stoch_d'] = self.calculate_stochastic(df, stoch_period)
        
        # CCI
        cci_period = int(self.params.get("cci_period", 20))
        df['cci'] = self.calculate_cci(df, cci_period)
        
        # ROC
        roc_period = int(self.params.get("roc_period", 9))
        df['roc'] = self.calculate_roc(df['close'], roc_period)
        
        # SuperTrend
        st_period = int(self.params.get("st_period", 10))
        st_mult = float(self.params.get("st_multiplier", 3.0))
        df['supertrend'], df['st_direction'] = self.calculate_supertrend(df, st_period, st_mult)
        
        # ATR
        atr_period = int(self.params.get("atr_period", 14))
        df['atr'] = self.calculate_atr(df, atr_period)
        
        # Bollinger Bands
        bb_period = int(self.params.get("bb_period", 20))
        bb_std = float(self.params.get("bb_std", 2.0))
        df['bb_upper'], df['bb_middle'], df['bb_lower'] = self.calculate_bollinger(
            df['close'], bb_period, bb_std
        )
        
        # HMA (Hull Moving Average)
        hma_period = int(self.params.get("hma_period", 9))
        df['hma'] = self.calculate_hma(df['close'], hma_period)
        
        # EMA
        df['ema20'] = df['close'].ewm(span=20, adjust=False).mean()
        df['ema50'] = df['close'].ewm(span=50, adjust=False).mean()
        df['ema200'] = df['close'].ewm(span=200, adjust=False).mean()
        
        print("✅ Indicators calculated")
        return df
    
    def generate_signals(self, df: pd.DataFrame) -> pd.DataFrame:
        """PineScript stratejisine göre sinyaller üret"""
        df['signal'] = 0
        
        # Parametreleri al
        rsi_oversold = float(self.params.get("rsi_oversold", 30))
        rsi_overbought = float(self.params.get("rsi_overbought", 70))
        trend_filter = self.params.get("trend_filter_enabled", False)
        range_filter = self.params.get("range_filter_enabled", True)
        
        # Trend koşulları
        if trend_filter:
            trend_up = df['close'] > df['ema200']
            trend_down = df['close'] < df['ema200']
        else:
            trend_up = pd.Series([True] * len(df), index=df.index)
            trend_down = pd.Series([True] * len(df), index=df.index)
        
        # Range koşulları
        if range_filter:
            in_range = (df['close'] > df['bb_lower']) & (df['close'] < df['bb_upper'])
        else:
            in_range = pd.Series([True] * len(df), index=df.index)
        
        # Long koşulları
        long_rsi = df['rsi'] < rsi_oversold
        long_macd = df['macd_line'] > df['signal_line']
        long_st = df['st_direction'] < 0
        
        long_condition = long_rsi & long_macd & long_st & trend_up & in_range
        
        # Short koşulları
        short_rsi = df['rsi'] > rsi_overbought
        short_macd = df['macd_line'] < df['signal_line']
        short_st = df['st_direction'] > 0
        
        short_condition = short_rsi & short_macd & short_st & trend_down & in_range
        
        df.loc[long_condition, 'signal'] = 1
        df.loc[short_condition, 'signal'] = -1
        
        # Debug
        print(f"\n🔍 Signal Generation:")
        print(f"Long signals: {long_condition.sum()}")
        print(f"Short signals: {short_condition.sum()}")
        print(f"Total signals: {(df['signal'] != 0).sum()}")
        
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
        """Trade'leri simüle et - ATR bazlı SL/TP ile"""
        trades = []
        position = None
        
        atr_sl_mult = float(self.params.get("atr_sl_mult", 1.5))
        atr_tp_mult = float(self.params.get("atr_tp_mult", 2.0))
        
        for idx, row in df.iterrows():
            # Pozisyon varsa SL/TP kontrolü
            if position is not None:
                if position['type'] == 'long':
                    # Stop loss
                    if row['low'] <= position['sl']:
                        position['exit_price'] = position['sl']
                        position['exit_time'] = int(row['timestamp'])
                        position['exit_reason'] = 'SL'
                        position['pnl'] = position['exit_price'] - position['entry_price']
                        trades.append(position)
                        position = None
                        continue
                    # Take profit
                    if row['high'] >= position['tp']:
                        position['exit_price'] = position['tp']
                        position['exit_time'] = int(row['timestamp'])
                        position['exit_reason'] = 'TP'
                        position['pnl'] = position['exit_price'] - position['entry_price']
                        trades.append(position)
                        position = None
                        continue
                
                elif position['type'] == 'short':
                    # Stop loss
                    if row['high'] >= position['sl']:
                        position['exit_price'] = position['sl']
                        position['exit_time'] = int(row['timestamp'])
                        position['exit_reason'] = 'SL'
                        position['pnl'] = position['entry_price'] - position['exit_price']
                        trades.append(position)
                        position = None
                        continue
                    # Take profit
                    if row['low'] <= position['tp']:
                        position['exit_price'] = position['tp']
                        position['exit_time'] = int(row['timestamp'])
                        position['exit_reason'] = 'TP'
                        position['pnl'] = position['entry_price'] - position['exit_price']
                        trades.append(position)
                        position = None
                        continue
            
            # Yeni pozisyon aç
            if row['signal'] == 1 and position is None:
                # Long pozisyon
                position = {
                    "type": "long",
                    "entry_price": float(row['close']),
                    "entry_time": int(row['timestamp']),
                    "sl": float(row['close'] - row['atr'] * atr_sl_mult),
                    "tp": float(row['close'] + row['atr'] * atr_tp_mult)
                }
            elif row['signal'] == -1 and position is None:
                # Short pozisyon
                position = {
                    "type": "short",
                    "entry_price": float(row['close']),
                    "entry_time": int(row['timestamp']),
                    "sl": float(row['close'] + row['atr'] * atr_sl_mult),
                    "tp": float(row['close'] - row['atr'] * atr_tp_mult)
                }
        
        return trades
    
    def calculate_metrics(self, trades: List[Dict]) -> Dict:
        """Performans metriklerini hesapla"""
        if not trades:
            return {
                "trades": 0,
                "winRate": 0.0,
                "totalReturn": 0.0,
                "sharpe": 0.0,
                "maxDrawdown": 0.0
            }
        
        total_trades = len(trades)
        winning_trades = len([t for t in trades if t['pnl'] > 0])
        win_rate = winning_trades / total_trades if total_trades > 0 else 0
        
        total_pnl = sum([t['pnl'] for t in trades])
        returns = [t['pnl'] for t in trades]
        
        sharpe = (np.mean(returns) / np.std(returns)) if np.std(returns) > 0 else 0
        
        # Max drawdown hesapla
        cumulative = np.cumsum(returns)
        running_max = np.maximum.accumulate(cumulative)
        drawdown = running_max - cumulative
        max_drawdown = float(np.max(drawdown)) if len(drawdown) > 0 else 0
        
        return {
            "trades": total_trades,
            "winRate": float(win_rate),
            "totalReturn": float(total_pnl),
            "sharpe": float(sharpe),
            "maxDrawdown": max_drawdown
        }
    
    # ═══════════════════════════════════════════════════════════
    # 📈 INDICATOR CALCULATIONS
    # ═══════════════════════════════════════════════════════════
    
    @staticmethod
    def calculate_rsi(prices: pd.Series, period: int = 14) -> pd.Series:
        """RSI hesapla"""
        delta = prices.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs))
        return rsi.fillna(50)
    
    @staticmethod
    def calculate_macd(prices: pd.Series, fast: int, slow: int, signal: int):
        """MACD hesapla"""
        ema_fast = prices.ewm(span=fast, adjust=False).mean()
        ema_slow = prices.ewm(span=slow, adjust=False).mean()
        macd = ema_fast - ema_slow
        signal_line = macd.ewm(span=signal, adjust=False).mean()
        return macd, signal_line
    
    @staticmethod
    def calculate_stochastic(df: pd.DataFrame, period: int = 14):
        """Stochastic Oscillator hesapla"""
        low_min = df['low'].rolling(window=period).min()
        high_max = df['high'].rolling(window=period).max()
        k = 100 * (df['close'] - low_min) / (high_max - low_min)
        d = k.rolling(window=3).mean()
        return k.fillna(50), d.fillna(50)
    
    @staticmethod
    def calculate_cci(df: pd.DataFrame, period: int = 20):
        """CCI hesapla"""
        tp = (df['high'] + df['low'] + df['close']) / 3
        sma = tp.rolling(window=period).mean()
        mad = tp.rolling(window=period).apply(lambda x: np.abs(x - x.mean()).mean())
        cci = (tp - sma) / (0.015 * mad)
        return cci.fillna(0)
    
    @staticmethod
    def calculate_roc(prices: pd.Series, period: int = 9):
        """ROC hesapla"""
        roc = ((prices - prices.shift(period)) / prices.shift(period)) * 100
        return roc.fillna(0)
    
    @staticmethod
    def calculate_atr(df: pd.DataFrame, period: int = 14):
        """ATR hesapla"""
        high_low = df['high'] - df['low']
        high_close = np.abs(df['high'] - df['close'].shift())
        low_close = np.abs(df['low'] - df['close'].shift())
        tr = pd.concat([high_low, high_close, low_close], axis=1).max(axis=1)
        atr = tr.rolling(window=period).mean()
        return atr.fillna(tr.mean())
    
    @staticmethod
    def calculate_supertrend(df: pd.DataFrame, period: int = 10, multiplier: float = 3.0):
        """SuperTrend hesapla"""
        atr = BacktestEngine.calculate_atr(df, period)
        hl2 = (df['high'] + df['low']) / 2
        
        upper_band = hl2 + (multiplier * atr)
        lower_band = hl2 - (multiplier * atr)
        
        supertrend = pd.Series(index=df.index, dtype=float)
        direction = pd.Series(index=df.index, dtype=int)
        
        supertrend.iloc[0] = upper_band.iloc[0]
        direction.iloc[0] = 1
        
        for i in range(1, len(df)):
            if df['close'].iloc[i] > supertrend.iloc[i-1]:
                supertrend.iloc[i] = lower_band.iloc[i]
                direction.iloc[i] = -1
            else:
                supertrend.iloc[i] = upper_band.iloc[i]
                direction.iloc[i] = 1
        
        return supertrend, direction
    
    @staticmethod
    def calculate_bollinger(prices: pd.Series, period: int = 20, std_dev: float = 2.0):
        """Bollinger Bands hesapla"""
        middle = prices.rolling(window=period).mean()
        std = prices.rolling(window=period).std()
        upper = middle + (std * std_dev)
        lower = middle - (std * std_dev)
        return upper.fillna(middle), middle.fillna(prices.mean()), lower.fillna(middle)
    
    @staticmethod
    def calculate_hma(prices: pd.Series, period: int = 9):
        """Hull Moving Average hesapla"""
        half_length = int(period / 2)
        sqrt_length = int(np.sqrt(period))
        
        wma_half = prices.rolling(window=half_length).mean()
        wma_full = prices.rolling(window=period).mean()
        
        raw_hma = 2 * wma_half - wma_full
        hma = raw_hma.rolling(window=sqrt_length).mean()
        
        return hma.fillna(prices.mean())

# ═══════════════════════════════════════════════════════════
# 🎯 HELPER FUNCTIONS
# ═══════════════════════════════════════════════════════════
def parse_pinescript(script: str) -> dict:
    """PineScript'ten parametreleri çıkar"""
    params = {}
    
    lines = script.split("\n")
    for line in lines:
        line = line.strip()
        
        # Yorum satırlarını atla
        if line.startswith("//") or line.startswith("strategy") or line.startswith("["):
            continue
        
        # rsi_period = 14 gibi satırları yakala
        if "=" in line:
            try:
                parts = line.split("=")
                if len(parts) == 2:
                    key = parts[0].strip()
                    value = parts[1].strip()
                    
                    # Sayısal değerleri parse et
                    if "." in value:
                        params[key] = float(value)
                    elif value.isdigit():
                        params[key] = int(value)
                    elif value.lower() == "true":
                        params[key] = True
                    elif value.lower() == "false":
                        params[key] = False
                    else:
                        params[key] = value
            except:
                continue
    
    return params

# ═══════════════════════════════════════════════════════════
# 🚀 API ENDPOINTS
# ═══════════════════════════════════════════════════════════
@app.get("/")
async def root():
    return {
        "message": "Binance Backtest Bot API",
        "status": "running",
        "version": "2.0.0"
    }

@app.get("/health")
async def health():
    return {"status": "healthy"}

@app.post("/api/backtest-pinescript")
async def backtest_pinescript(request: PineScriptRequest):
    """PineScript backtest endpoint"""
    try:
        print(f"\n{'='*60}")
        print(f"📊 BACKTEST REQUEST")
        print(f"{'='*60}")
        print(f"Symbol: {request.symbol}")
        print(f"Timeframe: {request.timeframe}")
        print(f"{'='*60}\n")
        
        # 1. CSV dosyasını yükle
        csv_path = f"data/cache/{request.symbol}_{request.timeframe}.csv"
        
        if not os.path.exists(csv_path):
            print(f"❌ CSV dosyası bulunamadı: {csv_path}")
            raise HTTPException(
                status_code=404, 
                detail=f"CSV dosyası bulunamadı: {csv_path}"
            )
        
        df = pd.read_csv(csv_path)
        print(f"✅ CSV yüklendi: {len(df)} satır")
        
        # 2. PineScript'i parse et
        params = parse_pinescript(request.script)
        print(f"📝 Parsed parameters: {params}")
        
        # 3. Backtest engine'i çalıştır
        engine = BacktestEngine(
            symbol=request.symbol,
            timeframe=request.timeframe,
            data=df,
            params=params
        )
        
        result = engine.run()
        
        print(f"\n{'='*60}")
        print(f"✅ BACKTEST COMPLETED")
        print(f"{'='*60}")
        print(f"Trades: {result['trades']}")
        print(f"Win Rate: {result['winRate']*100:.1f}%")
        print(f"Total Return: ${result['totalReturn']:.2f}")
        print(f"Sharpe: {result['sharpe']:.2f}")
        print(f"Signals: {len(result['signals'])}")
        print(f"{'='*60}\n")
        
        return result
        
    except Exception as e:
        print(f"❌ Backtest error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/optimize")
async def optimize(request: OptimizeRequest):
    """Gerçek optimization endpoint - optimizer.py kullanır"""
    try:
        print(f"\n{'='*60}")
        print(f"🚀 OPTIMIZATION REQUEST")
        print(f"{'='*60}")
        print(f"Symbol: {request.symbol}")
        print(f"Timeframe: {request.timeframe}")
        print(f"Iterations: {request.iterations}")
        print(f"CPU: {request.cpu}")
        print(f"CSV Path: {request.csvPath}")
        print(f"{'='*60}\n")
        
        # 1. CSV dosyasını kontrol et
        if not os.path.exists(request.csvPath):
            print(f"❌ CSV dosyası bulunamadı: {request.csvPath}")
            raise HTTPException(
                status_code=404,
                detail=f"CSV dosyası bulunamadı: {request.csvPath}"
            )
        
        # 2. optimizer.py'yi subprocess ile çalıştır
        optimizer_path = os.path.join(
            os.path.dirname(__file__), 
            "optimizer", 
            "optimizer.py"
        )
        
        if not os.path.exists(optimizer_path):
            print(f"❌ optimizer.py bulunamadı: {optimizer_path}")
            raise HTTPException(
                status_code=404,
                detail=f"optimizer.py bulunamadı: {optimizer_path}"
            )
        
        # 3. Input payload hazırla
        payload = {
            "sourceMode": request.sourceMode,
            "csvPath": request.csvPath,
            "symbol": request.symbol,
            "timeframe": request.timeframe,
            "iterations": request.iterations,
            "cpu": request.cpu,
            "start": request.start,
            "end": request.end
        }
        
        print(f"📤 Sending to optimizer.py: {payload}")
        
        # 4. Python subprocess çalıştır
        process = subprocess.Popen(
            ["python", optimizer_path],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        
        stdout, stderr = process.communicate(input=json.dumps(payload))
        
        # 5. Debug logs
        if stderr:
            print(f"⚠️ STDERR from optimizer:\n{stderr}")
        
        print(f"📥 STDOUT from optimizer:\n{stdout}")
        
        # 6. Parse sonuç
        try:
            result = json.loads(stdout)
        except json.JSONDecodeError as e:
            print(f"❌ JSON parse error: {e}")
            print(f"Raw output: {stdout}")
            raise HTTPException(
                status_code=500,
                detail=f"Optimizer output parse error: {str(e)}"
            )
        
        # 7. Hata kontrolü
        if "error" in result:
            print(f"❌ Optimizer error: {result['error']}")
            raise HTTPException(
                status_code=500,
                detail=result['error']
            )
        
        # 8. Sonuçları formatla
        response = {
            "bestReturn": result.get("bestReturn", 0),
            "bestWinRate": result.get("bestWinRate", 0),
            "bestDrawdown": result.get("bestDrawdown", 0),
            "bestSharpe": result.get("bestSharpe", 0),
            "bestParams": result.get("bestParams", {}),
            "results": result.get("results", [])
        }
        
        print(f"\n{'='*60}")
        print(f"✅ OPTIMIZATION COMPLETED")
        print(f"{'='*60}")
        print(f"Best Return: {response['bestReturn']:.2f}%")
        print(f"Best Win Rate: {response['bestWinRate']*100:.1f}%")
        print(f"Best Sharpe: {response['bestSharpe']:.2f}")
        print(f"Total Results: {len(response['results'])}")
        print(f"{'='*60}\n")
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Optimization error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════
# 🔧 ADVANCED OPTIMIZER
# ═══════════════════════════════════════════════════════════
@app.post("/api/advanced-optimize")
async def advanced_optimize(request: AdvancedOptimizeRequest):
    """
    Advanced optimizer with custom indicator configuration
    """
    try:
        print(f"\n{'='*60}")
        print(f"🔧 ADVANCED OPTIMIZATION REQUEST")
        print(f"{'='*60}")
        print(f"Coin: {request.coin}")
        print(f"Timeframe: {request.timeframe}")
        print(f"Date Range: {request.start_date} to {request.end_date}")
        print(f"Method: {request.optimization_method}")
        print(f"Iterations: {request.iterations}")
        print(f"{'='*60}\n")
        
        # Import optimizer
        from engine.optimizer.optimizer import ultra_optimize
        from engine.data.fetcher import get_ohlcv
        
        # Get data from Binance
        print(f"📊 Fetching data for {request.coin}...")
        
        # Convert coin format (BTCUSDT -> BTC/USDT for ccxt)
        symbol = request.coin
        if "/" not in symbol:
            # BTCUSDT -> BTC/USDT
            if symbol.endswith("USDT"):
                base = symbol[:-4]
                symbol = f"{base}/USDT"
        
        df = get_ohlcv(
            symbol=symbol,
            timeframe=request.timeframe,
            source_mode="binance"
        )
        
        if df is None or len(df) == 0:
            raise HTTPException(
                status_code=400,
                detail=f"No data found for {request.coin}"
            )
        
        print(f"✅ Data fetched: {len(df)} rows")
        
        # Build config from request
        config = {
            "trading_mode": "futures",
            "leverage": request.config.get("leverage", {}).get("min", 1),
            "position_size_mode": "percentage",
            "position_size_percentage": request.config.get("positionSize", {}).get("min", 5),
            "take_profit": request.config.get("tp", {}).get("min", 1.0) if request.config.get("tp", {}).get("enabled", True) else None,
            "stop_loss": request.config.get("sl", {}).get("min", 0.5) if request.config.get("sl", {}).get("enabled", True) else None,
            "initial_balance": 10000,
            "maker_fee": 0.0002,
            "taker_fee": 0.0004,
            "allow_short": True,
            "trailing_stop": None,
            "dca_enabled": False,
            "funding_rate": 0.0001,
        }
        
        print(f"🔧 Config: {config}")
        
        # Run optimization
        print(f"🚀 Starting optimization...")
        result = ultra_optimize(
            df=df,
            iterations=request.iterations,
            workers=4,
            risk_profile="balanced",
            method=request.optimization_method,
            config=config
        )
        
        print(f"✅ Optimization completed!")
        
        # Format response
        response = {
            "bestReturn": result.get("best_return", 0),
            "bestWinRate": result.get("best_win_rate", 0),
            "bestTrades": result.get("best_trades", 0),
            "bestDrawdown": result.get("best_drawdown", 0),
            "bestSharpe": result.get("best_sharpe", 0),
            "bestParams": result.get("best_params", {}),
            "results": result.get("results", [])
        }
        
        print(f"\n{'='*60}")
        print(f"✅ ADVANCED OPTIMIZATION COMPLETED")
        print(f"{'='*60}")
        print(f"Best Return: {response['bestReturn']:.2f}%")
        print(f"Best Win Rate: {response['bestWinRate']:.1f}%")
        print(f"Best Trades: {response['bestTrades']}")
        print(f"Best Sharpe: {response['bestSharpe']:.2f}")
        print(f"{'='*60}\n")
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Advanced optimization error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# ═══════════════════════════════════════════════════════════
# 🔥 RUN SERVER
# ═══════════════════════════════════════════════════════════
if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*60)
    print("🚀 STARTING BINANCE BACKTEST BOT API")
    print("="*60)
    print("📍 URL: http://localhost:8000")
    print("📚 Docs: http://localhost:8000/docs")
    print("="*60 + "\n")
    
    uvicorn.run("api:app", host="127.0.0.1", port=8000, reload=True)
