from engine.strategy.strategy import decide_entry

def check_entry_signal(self):
    df = self.get_klines(self.timeframe, limit=200)
    if df is None or len(df) < 50:
        return None

    df_htf = None
    if self.higher_timeframe:
        df_htf = self.get_klines(self.higher_timeframe, limit=300)

    direction = decide_entry(
        df=df,
        df_htf=df_htf,
        indicators=self.indicators,
        params=self.params,
        position_type=self.position_type.upper()
    )

    if direction:
        print(f"🎯 ENTRY KARARI: {direction}")

    return direction
