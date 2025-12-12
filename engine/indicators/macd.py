import numpy as np

class MACDIndicator:
    def __init__(self, fast=12, slow=26, signal=9):
        self.fast = fast
        self.slow = slow
        self.signal = signal

    def ema(self, values, period):
        values = np.array(values)
        ema = np.zeros_like(values)
        alpha = 2 / (period + 1)

        ema[0] = values[0]
        for i in range(1, len(values)):
            ema[i] = alpha * values[i] + (1 - alpha) * ema[i - 1]

        return ema

    def calculate(self, prices):
        prices = np.array(prices)

        fast_ema = self.ema(prices, self.fast)
        slow_ema = self.ema(prices, self.slow)

        macd_line = fast_ema - slow_ema
        signal_line = self.ema(macd_line, self.signal)
        histogram = macd_line - signal_line

        return {
            "macd": macd_line,
            "signal": signal_line,
            "histogram": histogram,
        }
