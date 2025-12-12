def generate_freqtrade_strategy(best_params, indicators_config, stats, coin):
    """Optimizer sonuçlarından Freqtrade strategy oluştur"""
    
    # Aktif indikatörleri bul
    active_indicators = [name for name, config in indicators_config.items() if config.get('enabled')]
    
    # İndikatör hesaplama kodu
    indicator_code = ""
    entry_conditions = []
    
    if 'stoch' in active_indicators:
        indicator_code += f"""
        # Stochastic
        stoch = ta.STOCH(dataframe, fastk_period={best_params.get('stoch_period', 14)})
        dataframe['stoch_k'] = stoch['slowk']
"""
        entry_conditions.append("(dataframe['stoch_k'] < 20)")
    
    if 'adx' in active_indicators:
        indicator_code += f"""
        # ADX
        dataframe['adx'] = ta.ADX(dataframe, timeperiod={best_params.get('adx_period', 14)})
"""
        entry_conditions.append("(dataframe['adx'] > 20)")
    
    if 'atr' in active_indicators:
        indicator_code += f"""
        # ATR
        dataframe['atr'] = ta.ATR(dataframe, timeperiod={best_params.get('atr_period', 14)})
        dataframe['atr_threshold'] = dataframe['close'] * 0.005
"""
        entry_conditions.append("(dataframe['atr'] > dataframe['atr_threshold'])")
    
    if 'rsi' in active_indicators:
        indicator_code += f"""
        # RSI
        dataframe['rsi'] = ta.RSI(dataframe, timeperiod={best_params.get('rsi_period', 14)})
"""
        entry_conditions.append(f"(dataframe['rsi'] < {best_params.get('rsi_oversold', 30)})")
    
    if 'macd' in active_indicators:
        indicator_code += f"""
        # MACD
        macd = ta.MACD(dataframe, 
                      fastperiod={best_params.get('macd_fast', 12)},
                      slowperiod={best_params.get('macd_slow', 26)},
                      signalperiod={best_params.get('macd_signal', 9)})
        dataframe['macd'] = macd['macd']
        dataframe['macd_signal'] = macd['macdsignal']
"""
        entry_conditions.append("(dataframe['macd'] > dataframe['macd_signal'])")
    
    if 'bb' in active_indicators:
        indicator_code += f"""
        # Bollinger Bands
        bollinger = ta.BBANDS(dataframe, 
                             timeperiod={best_params.get('bb_period', 20)},
                             nbdevup={best_params.get('bb_std', 2)},
                             nbdevdn={best_params.get('bb_std', 2)})
        dataframe['bb_lower'] = bollinger['lowerband']
        dataframe['bb_middle'] = bollinger['middleband']
        dataframe['bb_upper'] = bollinger['upperband']
"""
        entry_conditions.append("(dataframe['close'] < dataframe['bb_lower'])")
    
    # Entry condition (çoğunluk mantığı)
    min_signals = max(1, (len(entry_conditions) + 1) // 2)
    entry_logic = " + ".join([f"({cond}).astype(int)" for cond in entry_conditions])
    
    strategy_code = f'''from freqtrade.strategy import IStrategy
from pandas import DataFrame
import talib.abstract as ta

class Optimized_{coin.replace("USDT", "")}(IStrategy):
    """
    {coin} için optimize edilmiş strateji
    
    📊 Performans:
    - Return: {stats.get('return', 0):.2f}%
    - Win Rate: {stats.get('winRate', 0):.2f}%
    - Trades: {stats.get('trades', 0)}
    - Max Drawdown: {stats.get('maxDrawdown', 0):.2f}%
    """
    
    INTERFACE_VERSION = 3
    
    # Risk Management
    minimal_roi = {{
        "0": {best_params.get('take_profit', 5) / 100:.4f}
    }}
    
    stoploss = -{best_params.get('stop_loss', 2) / 100:.4f}
    trailing_stop = True
    trailing_stop_positive = 0.01
    trailing_stop_positive_offset = 0.02
    trailing_only_offset_is_reached = True
    
    timeframe = '1h'
    
    # Parametreler
    use_exit_signal = True
    exit_profit_only = False
    ignore_roi_if_entry_signal = False
    
    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        {indicator_code}
        return dataframe
    
    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        # Çoğunluk mantığı: En az {min_signals}/{len(entry_conditions)} sinyal
        dataframe['signal_count'] = {entry_logic}
        
        dataframe.loc[
            (dataframe['signal_count'] >= {min_signals}) &
            (dataframe['volume'] > 0),
            'enter_long'] = 1
        
        return dataframe
    
    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
        dataframe['exit_long'] = 0
        return dataframe
'''
    
    return strategy_code

if __name__ == "__main__":
    import json
    
    # Test
    params = {{
        'stop_loss': 1.0,
        'take_profit': 5.5,
        'atr_period': 12,
        'adx_period': 16,
        'stoch_period': 14
    }}
    
    indicators = {{
        'stoch': {{'enabled': True}},
        'adx': {{'enabled': True}},
        'atr': {{'enabled': True}}
    }}
    
    stats = {{
        'return': 40.3,
        'winRate': 46.65,
        'trades': 1700,
        'maxDrawdown': 15.2
    }}
    
    code = generate_freqtrade_strategy(params, indicators, stats, 'XRPUSDT')
    print(code)
