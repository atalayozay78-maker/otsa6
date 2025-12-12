
// Technical indicator calculations

export interface IndicatorConfig {
  type: string;
  params: Record<string, number>;
}

// Calculate Simple Moving Average (SMA)
export function calculateSMA(data: number[], period: number): number[] {
  const result: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
      continue;
    }
    
    const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
    result.push(sum / period);
  }
  
  return result;
}

// Calculate Exponential Moving Average (EMA)
export function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  
  // First EMA is SMA
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
      continue;
    }
    
    if (i === period - 1) {
      result.push(ema);
      continue;
    }
    
    ema = (data[i] - ema) * multiplier + ema;
    result.push(ema);
  }
  
  return result;
}

// Calculate Relative Strength Index (RSI)
export function calculateRSI(data: number[], period: number = 14): number[] {
  const result: number[] = [];
  const changes: number[] = [];
  
  // Calculate price changes
  for (let i = 1; i < data.length; i++) {
    changes.push(data[i] - data[i - 1]);
  }
  
  for (let i = 0; i < data.length; i++) {
    if (i < period) {
      result.push(NaN);
      continue;
    }
    
    const recentChanges = changes.slice(i - period, i);
    const gains = recentChanges.filter(c => c > 0);
    const losses = recentChanges.filter(c => c < 0).map(c => Math.abs(c));
    
    const avgGain = gains.length > 0 ? gains.reduce((a, b) => a + b, 0) / period : 0;
    const avgLoss = losses.length > 0 ? losses.reduce((a, b) => a + b, 0) / period : 0;
    
    if (avgLoss === 0) {
      result.push(100);
      continue;
    }
    
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    result.push(rsi);
  }
  
  return result;
}

// Calculate MACD (Moving Average Convergence Divergence)
export function calculateMACD(
  data: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const fastEMA = calculateEMA(data, fastPeriod);
  const slowEMA = calculateEMA(data, slowPeriod);
  
  const macdLine: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (isNaN(fastEMA[i]) || isNaN(slowEMA[i])) {
      macdLine.push(NaN);
    } else {
      macdLine.push(fastEMA[i] - slowEMA[i]);
    }
  }
  
  const signalLine = calculateEMA(
    macdLine.filter(v => !isNaN(v)),
    signalPeriod
  );
  
  // Pad signal line with NaN values
  const paddedSignal: number[] = [];
  let signalIndex = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (isNaN(macdLine[i])) {
      paddedSignal.push(NaN);
    } else {
      paddedSignal.push(signalLine[signalIndex] || NaN);
      signalIndex++;
    }
  }
  
  const histogram: number[] = [];
  for (let i = 0; i < macdLine.length; i++) {
    if (isNaN(macdLine[i]) || isNaN(paddedSignal[i])) {
      histogram.push(NaN);
    } else {
      histogram.push(macdLine[i] - paddedSignal[i]);
    }
  }
  
  return {
    macd: macdLine,
    signal: paddedSignal,
    histogram,
  };
}

// Calculate Bollinger Bands
export function calculateBollingerBands(
  data: number[],
  period: number = 20,
  stdDev: number = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const sma = calculateSMA(data, period);
  const upper: number[] = [];
  const lower: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (isNaN(sma[i])) {
      upper.push(NaN);
      lower.push(NaN);
      continue;
    }
    
    const slice = data.slice(Math.max(0, i - period + 1), i + 1);
    const mean = sma[i];
    const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
    const sd = Math.sqrt(variance);
    
    upper.push(mean + stdDev * sd);
    lower.push(mean - stdDev * sd);
  }
  
  return {
    upper,
    middle: sma,
    lower,
  };
}

// Calculate Stochastic Oscillator
export function calculateStochastic(
  high: number[],
  low: number[],
  close: number[],
  kPeriod: number = 14,
  dPeriod: number = 3
): { k: number[]; d: number[] } {
  const k: number[] = [];
  
  for (let i = 0; i < close.length; i++) {
    if (i < kPeriod - 1) {
      k.push(NaN);
      continue;
    }
    
    const periodHigh = Math.max(...high.slice(i - kPeriod + 1, i + 1));
    const periodLow = Math.min(...low.slice(i - kPeriod + 1, i + 1));
    
    if (periodHigh === periodLow) {
      k.push(50);
      continue;
    }
    
    const stochK = ((close[i] - periodLow) / (periodHigh - periodLow)) * 100;
    k.push(stochK);
  }
  
  const d = calculateSMA(k.filter(v => !isNaN(v)), dPeriod);
  
  // Pad d with NaN values
  const paddedD: number[] = [];
  let dIndex = 0;
  for (let i = 0; i < k.length; i++) {
    if (isNaN(k[i])) {
      paddedD.push(NaN);
    } else {
      paddedD.push(d[dIndex] || NaN);
      dIndex++;
    }
  }
  
  return { k, d: paddedD };
}

// Apply indicator to OHLCV data
export function applyIndicator(
  ohlcv: number[][],
  config: IndicatorConfig
): number[] | { [key: string]: number[] } {
  const close = ohlcv.map(candle => candle[4]); // Close prices
  const high = ohlcv.map(candle => candle[2]); // High prices
  const low = ohlcv.map(candle => candle[3]); // Low prices
  
  switch (config.type.toLowerCase()) {
    case 'sma':
      return calculateSMA(close, config.params.period || 20);
    
    case 'ema':
      return calculateEMA(close, config.params.period || 20);
    
    case 'rsi':
      return calculateRSI(close, config.params.period || 14);
    
    case 'macd':
      return calculateMACD(
        close,
        config.params.fastPeriod || 12,
        config.params.slowPeriod || 26,
        config.params.signalPeriod || 9
      );
    
    case 'bollinger':
    case 'bb':
      return calculateBollingerBands(
        close,
        config.params.period || 20,
        config.params.stdDev || 2
      );
    
    case 'stochastic':
    case 'stoch':
      return calculateStochastic(
        high,
        low,
        close,
        config.params.kPeriod || 14,
        config.params.dPeriod || 3
      );
    
    default:
      throw new Error(`Unknown indicator type: ${config.type}`);
  }
}



