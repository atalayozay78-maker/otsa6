import numpy as np
import pandas as pd
from datetime import datetime
from engine.indicators.rsi import RSIIndicator
from engine.indicators.macd import MACDIndicator
from engine.indicators.bbands import BollingerBands


class Backtester:
    def __init__(
        self,
        symbol: str,
        timeframe: str,
        initial_balance: float = 1000,
        commission_rate: float = 0.001,
        position_size_type: str = "percentage",
        position_size_value: float = 10,
        strategy: str = "rsi",
        indicators: list = None,
    ):
        self.symbol = symbol
        self.timeframe = timeframe
        self.initial_balance = initial_balance
        self.commission_rate = commission_rate
        self.position_size_type = position_size_type
        self.position_size_value = position_size_value
        self.strategy = strategy
        self.indicators = indicators or []
        
        self.trades = []
        self.equity = []
        self.timestamps = []
        self.ohlcv = None

    # ------------------------------------------------------------
    # LOAD DATA
    # ------------------------------------------------------------
    def load_data(self, df: pd.DataFrame):
        self.ohlcv = df
        self.close = df["close"].values
        self.timestamps = [datetime.fromtimestamp(t/1000) for t in df["timestamp"]]
    
    # ------------------------------------------------------------
    # GENERATE SIGNALS
    # ------------------------------------------------------------
    def generate_signals(self):
        if self.strategy == "rsi":
            cfg = self.indicators[0]["params"]
            rsi = RSIIndicator(cfg["period"]).calculate(self.close)
            oversold = cfg.get("oversold", 30)
            overbought = cfg.get("overbought", 70)

            signals = []
            for v in rsi:
                if np.isnan(v):
                    signals.append("HOLD")
                elif v < oversold:
                    signals.append("BUY")
                elif v > overbought:
                    signals.append("SELL")
                else:
                    signals.append("HOLD")

            return signals

        elif self.strategy == "macd":
            cfg = self.indicators[0]["params"]
            macd = MACDIndicator(
                fast=cfg["fast"],
                slow=cfg["slow"],
                signal=cfg["signal"]
            ).calculate(self.close)

            hist = macd["histogram"]
            signals = []
            for i in range(len(hist)):
                if i == 0 or np.isnan(hist[i-1]):
                    signals.append("HOLD")
                    continue
                if hist[i] > 0 and hist[i-1] < 0:
                    signals.append("BUY")
                elif hist[i] < 0 and hist[i-1] > 0:
                    signals.append("SELL")
                else:
                    signals.append("HOLD")

            return signals

        elif self.strategy == "bollinger":
            cfg = self.indicators[0]["params"]
            bb = BollingerBands(
                period=cfg["period"],
                std=cfg["stddev"]
            )
            upper, middle, lower = bb.calculate(self.close)
            signals = []
            for i in range(len(self.close)):
                p = self.close[i]
                if np.isnan(upper[i]):
                    signals.append("HOLD")
                elif p <= lower[i]:
                    signals.append("BUY")
                elif p >= upper[i]:
                    signals.append("SELL")
                else:
                    signals.append("HOLD")
            return signals

        return ["HOLD"] * len(self.close)

    # ------------------------------------------------------------
    # BACKTEST ENGINE
    # ------------------------------------------------------------
    def run(self):
        balance = self.initial_balance
        in_position = False
        entry_price = 0
        entry_position_value = 0
        entry_amount = 0
        total_commission = 0

        signals = self.generate_signals()

        self.equity = [balance]

        for i, signal in enumerate(signals):
            price = self.close[i]
            time = self.timestamps[i]

            if signal == "BUY" and not in_position:
                if self.position_size_type == "percentage":
                    pos_value = balance * (self.position_size_value / 100)
                else:
                    pos_value = min(self.position_size_value, balance)

                commission = pos_value * self.commission_rate
                total_cost = pos_value + commission
                if total_cost > balance:
                    self.equity.append(balance)
                    continue

                amount = pos_value / price
                entry_price = price
                entry_amount = amount
                entry_position_value = pos_value
                in_position = True
                balance -= total_cost
                total_commission += commission

                self.trades.append({
                    "type": "BUY",
                    "price": price,
                    "amount": amount,
                    "timestamp": time,
                    "balance": balance,
                    "commission": commission,
                    "positionSize": pos_value,
                })

            elif signal == "SELL" and in_position:
                exit_value = entry_amount * price
                commission = exit_value * self.commission_rate
                net_exit = exit_value - commission

                profit = net_exit - entry_position_value
                balance += net_exit
                total_commission += commission

                self.trades.append({
                    "type": "SELL",
                    "price": price,
                    "amount": entry_amount,
                    "timestamp": time,
                    "balance": balance,
                    "profit": profit,
                    "commission": commission,
                    "positionSize": exit_value,
                })

                in_position = False
                entry_amount = 0
                entry_price = 0
                entry_position_value = 0

            self.equity.append(balance)

        # WIN/LOSS CALC
        sell_trades = [t for t in self.trades if t["type"] == "SELL"]
        wins = sum(1 for t in sell_trades if t["profit"] > 0)
        losses = sum(1 for t in sell_trades if t["profit"] < 0)

        win_rate = (wins / len(sell_trades) * 100) if sell_trades else 0

        # DRAW DOWN
        peak = self.equity[0]
        max_dd = 0
        for x in self.equity:
            peak = max(peak, x)
            dd = ((peak - x) / peak) * 100
            max_dd = max(max_dd, dd)

        # RETURNS
        total_return = balance - self.initial_balance
        total_return_pct = (total_return / self.initial_balance) * 100

        return {
            "symbol": self.symbol,
            "totalReturn": total_return,
            "totalReturnPercent": total_return_pct,
            "winRate": win_rate,
            "maxDrawdown": max_dd,
            "totalTrades": len(sell_trades),
            "winningTrades": wins,
            "losingTrades": losses,
            "totalCommission": total_commission,
            "equity": self.equity,
            "timestamps": self.timestamps,
            "trades": self.trades,
        }

