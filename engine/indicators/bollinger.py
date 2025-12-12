import numpy as np

class BollingerBands:
    def __init__(self, period=20, stddev=2):
        self.period = period
        self.stddev = stddev

    def calculate(self, prices):
        prices = np.array(prices)
        middle = np.zeros_like(prices)
        upper = np.zeros_like(prices)
        lower = np.zeros_like(prices)

        for i in range(len(prices)):
            if i < self.period:
                middle[i] = np.nan
                upper[i] = np.nan
                lower[i] = np.nan
                continue

            window = prices[i - self.period : i]
            m = window.mean()
            s = window.std()

            middle[i] = m
            upper[i] = m + self.stddev * s
            lower[i] = m - self.stddev * s

        return {
            "upper": upper,
            "middle": middle,
            "lower": lower,
        }
