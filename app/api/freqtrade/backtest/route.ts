import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { coin, strategy, timeframe, startDate, endDate, entryIndicators, exitIndicators } = body;

    const coinSymbol = coin.replace('USDT', '');
    const strategyName = `Optimized_${coinSymbol}`;
    
    const freqtradePair = `${coinSymbol}/USDT:USDT`;
    
    updateConfig(freqtradePair);
    
    const strategyPath = path.join(process.cwd(), 'freqtrade_data', 'strategies', `${strategyName}.py`);
    const strategyCode = generateStrategyCode(coinSymbol, coin, strategy, entryIndicators, exitIndicators);
    
    fs.mkdirSync(path.dirname(strategyPath), { recursive: true });
    fs.writeFileSync(strategyPath, strategyCode);
    console.log('✅ Strategy created');

    console.log('📥 Downloading data for', freqtradePair);
    await downloadData(freqtradePair, timeframe, startDate, endDate);

    console.log('🚀 Running backtest...');
    const results = await runBacktest(strategyName, timeframe, startDate, endDate);

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    console.error('❌ Backtest error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

function updateConfig(pair: string) {
  const configPath = path.join(process.cwd(), 'freqtrade_data', 'config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  config.exchange.pair_whitelist = [pair];
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function generateStrategyCode(coinSymbol: string, coin: string, params: any, entryInd: any, exitInd: any) {
  console.log('🔍 Entry Indicators:', entryInd);
  console.log('🔍 Exit Indicators:', exitInd);
  console.log('🔍 Best Params:', params);
  
  let indicators = '';
  let entryConditions: string[] = [];
  let exitConditions: string[] = [];
  
  // ============ ENTRY INDICATORS ============
  
  // RSI
  if (entryInd?.rsi?.enabled && params.rsi_period) {
    indicators += `        dataframe['rsi'] = ta.RSI(dataframe, timeperiod=${params.rsi_period})\n`;
    if (params.rsi_oversold) {
      entryConditions.push(`(dataframe['rsi'] < ${params.rsi_oversold})`);
    }
  }
  
  // MACD
  if (entryInd?.macd?.enabled && params.macd_fast) {
    indicators += `        macd = ta.MACD(dataframe, fastperiod=${params.macd_fast}, slowperiod=${params.macd_slow || 26}, signalperiod=${params.macd_signal || 9})\n`;
    indicators += `        dataframe['macd'] = macd['macd']\n`;
    indicators += `        dataframe['macd_signal'] = macd['macdsignal']\n`;
    entryConditions.push(`(dataframe['macd'] > dataframe['macd_signal'])`);
  }
  
  // Bollinger Bands
  if (entryInd?.bb?.enabled && params.bb_period) {
    indicators += `        bollinger = ta.BBANDS(dataframe, timeperiod=${params.bb_period}, nbdevup=${parseFloat(params.bb_std || 2)}, nbdevdn=${parseFloat(params.bb_std || 2)})\n`;
    indicators += `        dataframe['bb_lower'] = bollinger['lowerband']\n`;
    indicators += `        dataframe['bb_middle'] = bollinger['middleband']\n`;
    indicators += `        dataframe['bb_upper'] = bollinger['upperband']\n`;
    entryConditions.push(`(dataframe['close'] < dataframe['bb_lower'])`);
  }
  
  // EMA
  if (entryInd?.ema?.enabled && params.ema_period) {
    indicators += `        dataframe['ema'] = ta.EMA(dataframe, timeperiod=${params.ema_period})\n`;
    entryConditions.push(`(dataframe['close'] > dataframe['ema'])`);
  }
  
  // SMA
  if (entryInd?.sma?.enabled && params.sma_period) {
    indicators += `        dataframe['sma'] = ta.SMA(dataframe, timeperiod=${params.sma_period})\n`;
    entryConditions.push(`(dataframe['close'] > dataframe['sma'])`);
  }
  
  // Stochastic
  if (entryInd?.stoch?.enabled && params.stoch_period) {
    indicators += `        stoch = ta.STOCH(dataframe, fastk_period=${params.stoch_period}, slowk_period=${params.stoch_d || 3}, slowd_period=${params.stoch_smooth || 3})\n`;
    indicators += `        dataframe['stoch_k'] = stoch['slowk']\n`;
    indicators += `        dataframe['stoch_d'] = stoch['slowd']\n`;
    entryConditions.push(`(dataframe['stoch_k'] < 20)`);
  }
  
  // ADX
  if (entryInd?.adx?.enabled && params.adx_period) {
    indicators += `        dataframe['adx'] = ta.ADX(dataframe, timeperiod=${params.adx_period})\n`;
    entryConditions.push(`(dataframe['adx'] > ${params.adx_threshold || 25})`);
  }
  
  // ATR
  if (entryInd?.atr?.enabled && params.atr_period) {
    indicators += `        dataframe['atr'] = ta.ATR(dataframe, timeperiod=${params.atr_period})\n`;
  }
  
  // OBV
  if (entryInd?.obv?.enabled) {
    indicators += `        dataframe['obv'] = ta.OBV(dataframe)\n`;
    indicators += `        dataframe['obv_ema'] = ta.EMA(dataframe['obv'], timeperiod=20)\n`;
    entryConditions.push(`(dataframe['obv'] > dataframe['obv_ema'])`);
  }
  
  // VWAP
  if (entryInd?.vwap?.enabled) {
    indicators += `        dataframe['vwap'] = (dataframe['volume'] * (dataframe['high'] + dataframe['low'] + dataframe['close']) / 3).cumsum() / dataframe['volume'].cumsum()\n`;
    entryConditions.push(`(dataframe['close'] > dataframe['vwap'])`);
  }
  
  // Ichimoku
  if (entryInd?.ichimoku?.enabled && params.ichimoku_tenkan) {
    indicators += `        # Ichimoku\n`;
    indicators += `        tenkan = ${params.ichimoku_tenkan || 9}\n`;
    indicators += `        kijun = ${params.ichimoku_kijun || 26}\n`;
    indicators += `        senkou = ${params.ichimoku_senkou || 52}\n`;
    indicators += `        dataframe['tenkan'] = (dataframe['high'].rolling(tenkan).max() + dataframe['low'].rolling(tenkan).min()) / 2\n`;
    indicators += `        dataframe['kijun'] = (dataframe['high'].rolling(kijun).max() + dataframe['low'].rolling(kijun).min()) / 2\n`;
    entryConditions.push(`(dataframe['tenkan'] > dataframe['kijun'])`);
  }
  
  // Supertrend
  if (entryInd?.supertrend?.enabled && params.supertrend_period) {
    indicators += `        # Supertrend\n`;
    indicators += `        hl2 = (dataframe['high'] + dataframe['low']) / 2\n`;
    indicators += `        atr_st = ta.ATR(dataframe, timeperiod=${params.supertrend_period || 10})\n`;
    indicators += `        multiplier = ${params.supertrend_multiplier || 3}\n`;
    indicators += `        dataframe['supertrend_upper'] = hl2 + (multiplier * atr_st)\n`;
    indicators += `        dataframe['supertrend_lower'] = hl2 - (multiplier * atr_st)\n`;
    entryConditions.push(`(dataframe['close'] > dataframe['supertrend_lower'])`);
  }
  
  // ============ EXIT INDICATORS ============
  
  // RSI Exit
  if (exitInd?.rsi?.enabled && params.rsi_period) {
    if (!entryInd?.rsi?.enabled) {
      indicators += `        dataframe['rsi'] = ta.RSI(dataframe, timeperiod=${params.rsi_period})\n`;
    }
    if (params.rsi_overbought) {
      exitConditions.push(`(dataframe['rsi'] > ${params.rsi_overbought})`);
    }
  }
  
  // MACD Exit
  if (exitInd?.macd?.enabled && params.macd_fast) {
    if (!entryInd?.macd?.enabled) {
      indicators += `        macd = ta.MACD(dataframe, fastperiod=${params.macd_fast}, slowperiod=${params.macd_slow || 26}, signalperiod=${params.macd_signal || 9})\n`;
      indicators += `        dataframe['macd'] = macd['macd']\n`;
      indicators += `        dataframe['macd_signal'] = macd['macdsignal']\n`;
    }
    exitConditions.push(`(dataframe['macd'] < dataframe['macd_signal'])`);
  }
  
  // BB Exit
  if (exitInd?.bb?.enabled && params.bb_period) {
    if (!entryInd?.bb?.enabled) {
      indicators += `        bollinger = ta.BBANDS(dataframe, timeperiod=${params.bb_period}, nbdevup=${parseFloat(params.bb_std || 2)}, nbdevdn=${parseFloat(params.bb_std || 2)})\n`;
      indicators += `        dataframe['bb_upper'] = bollinger['upperband']\n`;
    }
    exitConditions.push(`(dataframe['close'] > dataframe['bb_upper'])`);
  }
  
  // ATR Exit
  if (exitInd?.atr?.enabled && params.atr_period) {
    if (!entryInd?.atr?.enabled) {
      indicators += `        dataframe['atr'] = ta.ATR(dataframe, timeperiod=${params.atr_period})\n`;
    }
  }
  
  // Entry Logic: 1/2 (yarısı) - BİZİM MANTIK!
  // min_signals = max(1, (required_signals + 1) // 2)
  const minSignals = Math.max(1, Math.floor((entryConditions.length + 1) / 2));
  const entryLogic = entryConditions.length > 0 
    ? `        # Entry: ${entryConditions.length} indikatör, minimum ${minSignals} sinyal gerekli (1/2 yukarı yuvarla)
        dataframe['signal_count'] = (
            ${entryConditions.join(' +\n            ')}
        ).astype(int)
        
        dataframe.loc[
            (dataframe['signal_count'] >= ${minSignals}) &
            (dataframe['volume'] > 0),
            'enter_long'] = 1`
    : `        dataframe['enter_long'] = 0`;
  
  // Exit Logic
  const exitLogic = exitConditions.length > 0
    ? `        # Exit: Herhangi bir exit sinyali
        dataframe.loc[
            ${exitConditions.join(' |\n            ')},
            'exit_long'] = 1`
    : `        dataframe['exit_long'] = 0`;
  
  return `from freqtrade.strategy import IStrategy
from pandas import DataFrame
import talib.abstract as ta
import numpy as np

class Optimized_${coinSymbol}(IStrategy):
    """
    🚀 ${coin} Optimize Edilmiş Strateji
    
    📊 Entry: ${entryConditions.length} indikatör (${minSignals}/${entryConditions.length} gerekli - 1/2 yukarı yuvarla)
    📉 Exit: ${exitConditions.length} indikatör
    💰 Stop Loss: ${params.stop_loss}%, Take Profit: ${params.take_profit}%
    """
    
    INTERFACE_VERSION = 3
    can_short = True
    
    minimal_roi = {"0": ${((params.take_profit || 5) / 100).toFixed(4)}}
    stoploss = -${((params.stop_loss || 2) / 100).toFixed(4)}
    trailing_stop = True
    trailing_stop_positive = 0.01
    trailing_stop_positive_offset = 0.02
    trailing_only_offset_is_reached = True
    timeframe = '1h'
    
    def populate_indicators(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
${indicators}
        return dataframe
    
    def populate_entry_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
${entryLogic}
        return dataframe
    
    def populate_exit_trend(self, dataframe: DataFrame, metadata: dict) -> DataFrame:
${exitLogic}
        return dataframe
`;
}

function downloadData(pair: string, timeframe: string, startDate: string, endDate: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = [
      '-m', 'freqtrade', 'download-data',
      '--exchange', 'binance',
      '--pairs', pair,
      '--timeframes', timeframe,
      '--timerange', `${startDate.replace(/-/g, '')}-${endDate.replace(/-/g, '')}`,
      '--userdir', 'freqtrade_data',
      '--config', 'freqtrade_data/config.json',
      '--trading-mode', 'futures'
    ];

    const process = spawn('python', args);
    process.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Download failed`));
    });
  });
}

function runBacktest(strategy: string, timeframe: string, startDate: string, endDate: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const args = [
      '-m', 'freqtrade', 'backtesting',
      '--strategy', strategy,
      '--timeframe', timeframe,
      '--timerange', `${startDate.replace(/-/g, '')}-${endDate.replace(/-/g, '')}`,
      '--userdir', 'freqtrade_data',
      '--config', 'freqtrade_data/config.json',
      '--export', 'trades'
    ];

    const process = spawn('python', args);
    let output = '';
    
    process.stdout.on('data', (data) => {
      output += data.toString();
      console.log('[BACKTEST]', data.toString());
    });
    
    process.stderr.on('data', (data) => {
      console.log('[BACKTEST LOG]', data.toString());
    });

    process.on('close', (code) => {
      if (code === 0) {
        const results = parseBacktestOutput(output);
        resolve(results);
      } else {
        reject(new Error(`Backtest failed`));
      }
    });
  });
}

function parseBacktestOutput(output: string): any {
  const totalProfitMatch = output.match(/Total profit %\s+│\s+([-\d.]+)%/);
  const winRateMatch = output.match(/Win%\s+┃[\s\S]*?([\d.]+)\s*│/);
  const tradesMatch = output.match(/TOTAL\s+│\s+(\d+)/);
  const sharpeMatch = output.match(/Sharpe\s+│\s+([-\d.]+)/);

  return {
    total_return: totalProfitMatch ? parseFloat(totalProfitMatch[1]) : 0,
    win_rate: winRateMatch ? parseFloat(winRateMatch[1]) : 0,
    total_trades: tradesMatch ? parseInt(tradesMatch[1]) : 0,
    sharpe_ratio: sharpeMatch ? parseFloat(sharpeMatch[1]) : 0,
  };
}
