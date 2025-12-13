#!/usr/bin/env python3
import sys
import json

# optimizer.py içinden aynı fonksiyonları kullanacağız
from optimizer import get_ohlcv, calculate_indicators, backtest, normalize_best_params

def log(msg: str):
    print(json.dumps({"log": msg}, ensure_ascii=False))
    sys.stdout.flush()

def normalize_config(body: dict) -> dict:
    """
    Frontend payload -> backtest()'in beklediği config alanları
    """
    params = body.get("params") or {}

    # positionType frontend'de "both/long/short" gelebilir
    pt = body.get("positionType") or params.get("positionType") or "BOTH"
    pt = str(pt).upper()
    if pt == "BOTH":
        pt = "BOTH"
    elif pt == "LONG":
        pt = "LONG"
    elif pt == "SHORT":
        pt = "SHORT"
    else:
        pt = "BOTH"

    leverage = body.get("leverage", None)
    if leverage is None:
        leverage = params.get("leverage", 1)

    # stop/tp: frontend params snake_case ise buradan mapliyoruz
    stop_loss = params.get("stop_loss", None)
    take_profit = params.get("take_profit", None)

    # bazı yerlerde camelCase olabilir diye fallback
    if stop_loss is None:
      stop_loss = params.get("stopLoss", None)
    if take_profit is None:
      take_profit = params.get("takeProfit", None)

    cfg = {
        "initialBalance": params.get("initial_balance", 10000),
        "positionType": pt,
        "leverage": float(leverage) if leverage is not None else 1.0,

        # backtest() buradan okuyor:
        "stopLoss": float(stop_loss) if stop_loss is not None else 2.0,
        "takeProfit": float(take_profit) if take_profit is not None else 5.0,

        # trailing opsiyonel
        "trailingStop": bool(params.get("trailing_stop", False) or params.get("trailingStop", False)),
        "trailingPercent": float(params.get("trailing_percent", params.get("trailingPercent", 1))),

        # position sizing opsiyonel
        "positionSizeType": params.get("position_size_type", params.get("positionSizeType", "balanced")),
        "fixedUsdt": float(params.get("fixed_usdt", params.get("fixedUsdt", 1000))),
        "balancedPercent": float(params.get("balanced_percent", params.get("balancedPercent", 100))),
    }

    # RSI threshold'ları (eğer kullanıyorsan)
    rsi_oversold = params.get("rsi_oversold", None)
    rsi_overbought = params.get("rsi_overbought", None)
    if rsi_oversold is not None or rsi_overbought is not None:
        cfg["indicators"] = cfg.get("indicators", {})
        cfg["indicators"]["rsi"] = {
            "oversold": int(rsi_oversold) if rsi_oversold is not None else 30,
            "overbought": int(rsi_overbought) if rsi_overbought is not None else 70,
        }

    return cfg

def normalize_indicators(body: dict) -> dict:
    """
    Frontend 'indicators' bazen {rsi:true, bb:true} gibi flat geliyor.
    calculate_indicators() hem bool hem dict'i handle ediyor.
    """
    ind = body.get("indicators") or {}
    if not isinstance(ind, dict):
        return {}
    # true/false dışındaki garip şeyleri temizle
    cleaned = {}
    for k, v in ind.items():
        if isinstance(v, (bool, dict)):
            cleaned[k] = v
    return cleaned

def main():
    raw = sys.stdin.read()
    if not raw:
        print(json.dumps({"results": []}))
        return

    body = json.loads(raw)

    coins = body.get("coins") or []
    if not coins:
        log("❌ No coins provided")
        print(json.dumps({"results": []}))
        return

    coin = coins[0]
    timeframe = body.get("timeframe") or "1h"
    higher_tf = body.get("higherTimeframe")
    start_date = body.get("startDate")
    end_date = body.get("endDate")

    indicators = normalize_indicators(body)
    if not indicators:
        log("❌ No indicators enabled!")
        print(json.dumps({"results": []}))
        return

    cfg = normalize_config(body)
    trial_params_raw = body.get("params") or {}
    trial_params = normalize_best_params(trial_params_raw)
    log(f"🧪 trial_params: {json.dumps(trial_params, ensure_ascii=False)}")
    log(f"🧪 cfg: {json.dumps(cfg, ensure_ascii=False)}")

    log(f"🔄 RETEST | {coin} | tf={timeframe} | {start_date} → {end_date} | positionType={cfg.get('positionType')} | lev={cfg.get('leverage')}")
    df = get_ohlcv(coin, timeframe, start_date, end_date)
    if df is None or len(df) == 0:
        log("❌ No OHLCV loaded")
        print(json.dumps({"results": []}))
        return

    # HTF DATA - optimizer.py ile aynı mantık
    df_htf = None
    if higher_tf:
        log(f"📈 HTF loading: {coin} {higher_tf} ({start_date} - {end_date})")
        df_htf = get_ohlcv(coin, higher_tf, start_date, end_date)

        if df_htf is None or len(df_htf) < 50:
            log("⚠️ HTF data missing/too short; continuing without HTF")
            df_htf = None
        else:
            # optimizer.py ile aynı: ema_50 + trend_up
            df_htf["ema_50"] = df_htf["close"].ewm(span=50, adjust=False).mean()
            df_htf["trend_up"] = df_htf["close"] > df_htf["ema_50"]
            log(f"✅ HTF ready: {len(df_htf)} candles")

    df, calculated = calculate_indicators(df, indicators, trial_params=trial_params)
    log(f"🧮 Indicators calculated: {', '.join(calculated) if calculated else 'none'}")

    result = backtest(df, cfg, indicators, trial_params=trial_params, return_trades=True, df_htf=df_htf)

    # backtest() return formatını bilmiyorum ama optimize zaten {results:[...]} bekliyor.
    # Eğer backtest dict döndürüyorsa direkt sar:
    if isinstance(result, dict):
        out = {"results": [result]}
    else:
        # eğer tuple vs döndürüyorsa en azından logla
        out = {"results": [{"raw": str(result)}]}

    print(json.dumps(out, ensure_ascii=False))
    sys.stdout.flush()

if __name__ == "__main__":
    main()
