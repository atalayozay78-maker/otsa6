from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import sys
import os

# Path setup
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ENGINE_ROOT = os.path.join(PROJECT_ROOT, "engine")
sys.path.insert(0, PROJECT_ROOT)
sys.path.insert(0, ENGINE_ROOT)

from engine.data.fetcher import get_ohlcv
from engine.optimizer.optimizer import ultra_optimize

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class OptimizeRequest(BaseModel):
    symbol: str
    timeframe: str = "1h"
    iterations: int = 60
    cpu: int = 6
    risk_profile: str = "balanced"
    source_mode: str = "auto"
    
    # 🆕 NEW PARAMETERS
    method: str = "bayesian"  # "random", "grid", or "bayesian"
    trading_mode: str = "spot"  # "spot" or "futures"
    leverage: int = 1
    position_size_mode: str = "percentage"  # "fixed" or "percentage"
    position_size_fixed: float = 100
    position_size_percentage: float = 10
    allow_short: bool = False
    initial_balance: float = 10000

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Binance Backtest Bot API"}

@app.post("/optimize")
def optimize_strategy(req: OptimizeRequest):
    print(f"📊 Optimize request received:")
    print(f"   Symbol: {req.symbol}")
    print(f"   Timeframe: {req.timeframe}")
    print(f"   Iterations: {req.iterations}")
    print(f"   CPU: {req.cpu}")
    print(f"   Method: {req.method}")
    print(f"   Trading Mode: {req.trading_mode}")
    print(f"   Leverage: {req.leverage}x")
    print(f"   Position Size Mode: {req.position_size_mode}")
    print(f"   Source Mode: {req.source_mode}")

    try:
        # Load data
        print("📥 Loading data...")
        df = get_ohlcv(req.symbol, req.timeframe, source_mode=req.source_mode)
        print(f"✅ Data loaded: {len(df)} rows")

        # Prepare config
        config = {
            "initial_balance": req.initial_balance,
            "position_size_mode": req.position_size_mode,
            "position_size_fixed": req.position_size_fixed,
            "position_size_percentage": req.position_size_percentage,
            "leverage": req.leverage,
            "margin_mode": "cross",
            "trading_mode": req.trading_mode,
            "allow_short": req.allow_short,
            "funding_rate": 0.0001,
            "maker_fee": 0.0002,
            "taker_fee": 0.0004,
        }

        # Run optimization
        print("🚀 Starting optimization...")
        result = ultra_optimize(
            df=df,
            iterations=req.iterations,
            workers=req.cpu,
            risk_profile=req.risk_profile,
            method=req.method,
            config=config
        )

        print(f"✅ Optimization complete!")
        print(f"   Best Return: {result['best_return']:.2f}%")
        print(f"   Best Win Rate: {result['best_win_rate']:.2f}%")
        print(f"   Total Results: {len(result['results'])}")

        return {
            "success": True,
            "best_params": result["best_params"],
            "best_return": result["best_return"],
            "best_win_rate": result["best_win_rate"],
            "best_trades": result["best_trades"],
            "best_drawdown": result["best_drawdown"],
            "best_sharpe": result["best_sharpe"],
            "results": result["results"],
        }

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
