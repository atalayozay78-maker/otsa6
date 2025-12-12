"use client";

import React from 'react';

import { useState } from "react";

interface IndicatorConfig {
  enabled: boolean;
  params: { [key: string]: { min: number; max: number } };
}

interface AdvancedConfig {
  // Indicators
  rsi: IndicatorConfig;
  ema: IndicatorConfig;
  macd: IndicatorConfig;
  bb: IndicatorConfig;
  atr: IndicatorConfig;
  supertrend: IndicatorConfig;
  stochRsi: IndicatorConfig;
  adx: IndicatorConfig;
  cci: IndicatorConfig;
  williamsR: IndicatorConfig;
  
  // Risk Management
  tp: { enabled: boolean; min: number; max: number };
  sl: { enabled: boolean; min: number; max: number };
  trailingStop: { enabled: boolean; min: number; max: number };
  leverage: { min: number; max: number };
  
  // DCA
  dca: {
    enabled: boolean;
    maxOrders: { min: number; max: number };
    stepPercent: { min: number; max: number };
    volumeMultiplier: { min: number; max: number };
  };
  
  // Position
  positionSize: { min: number; max: number };
}

export default function AdvancedOptimizerPanel() {
  const [config, setConfig] = useState<AdvancedConfig>({
  // DEBUG LOG
    rsi: {
      enabled: true,
      params: {
        period: { min: 10, max: 20 },
        oversold: { min: 20, max: 35 },
        overbought: { min: 65, max: 80 },
      },
    },
    ema: {
      enabled: true,
      params: {
        fast: { min: 5, max: 20 },
        slow: { min: 20, max: 50 },
      },
    },
    macd: {
      enabled: true,
      params: {
        fast: { min: 8, max: 15 },
        slow: { min: 20, max: 30 },
        signal: { min: 7, max: 12 },
      },
    },
    bb: {
      enabled: true,
      params: {
        period: { min: 15, max: 25 },
        std: { min: 1.5, max: 3.0 },
      },
    },
    atr: {
      enabled: true,
      params: {
        period: { min: 10, max: 25 },
      },
    },
    supertrend: {
      enabled: false,
      params: {
        period: { min: 7, max: 15 },
        multiplier: { min: 2.0, max: 5.0 },
      },
    },
    stochRsi: {
      enabled: false,
      params: {
        period: { min: 10, max: 20 },
        k: { min: 3, max: 5 },
        d: { min: 3, max: 5 },
      },
    },
    adx: {
      enabled: false,
      params: {
        period: { min: 10, max: 20 },
        threshold: { min: 20, max: 30 },
      },
    },
    cci: {
      enabled: false,
      params: {
        period: { min: 14, max: 28 },
        oversold: { min: -150, max: -80 },
        overbought: { min: 80, max: 150 },
      },
    },
    williamsR: {
      enabled: false,
      params: {
        period: { min: 10, max: 20 },
        oversold: { min: -90, max: -70 },
        overbought: { min: -30, max: -10 },
      },
    },
    tp: { enabled: true, min: 1.0, max: 5.0 },
    sl: { enabled: true, min: 0.5, max: 2.0 },
    trailingStop: { enabled: false, min: 0.5, max: 3.0 },
    leverage: { min: 1, max: 10 },
    dca: {
      enabled: false,
      maxOrders: { min: 2, max: 5 },
      stepPercent: { min: 1, max: 5 },
      volumeMultiplier: { min: 1.5, max: 3.0 },
    },
    positionSize: { min: 5, max: 20 },
  });

  React.useEffect(() => {
    console.log('🔍 CONFIG STATE:', config);
    console.log('🔍 RSI:', config.rsi);
    console.log('🔍 RSI Period Min:', config.rsi?.params?.period?.min);
  }, [config]);


  const [coin, setCoin] = useState("BTCUSDT");
  const [timeframe, setTimeframe] = useState("1h");
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 120);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [optimizationMethod, setOptimizationMethod] = useState("grid");
  const [iterations, setIterations] = useState(100);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);


  const toggleIndicator = (indicator: keyof AdvancedConfig) => {
    if (typeof config[indicator] === 'object' && 'enabled' in config[indicator]) {
      setConfig({
        ...config,
        [indicator]: {
          ...config[indicator],
          enabled: !(config[indicator] as any).enabled,
        },
      });
    }
  };

  const updateParam = (
    indicator: string,
    param: string,
    field: 'min' | 'max',
    value: number
  ) => {
    setConfig({
      ...config,
      [indicator]: {
        ...config[indicator as keyof AdvancedConfig],
        params: {
          ...(config[indicator as keyof AdvancedConfig] as any).params,
          [param]: {
            ...(config[indicator as keyof AdvancedConfig] as any).params[param],
            [field]: value,
          },
        },
      },
    });
  };

  const updateRiskParam = (
    param: 'tp' | 'sl' | 'trailingStop',
    field: 'min' | 'max' | 'enabled',
    value: number | boolean
  ) => {
    setConfig({
      ...config,
      [param]: {
        ...config[param],
        [field]: value,
      },
    });
  };


  const handleOptimize = async () => {
    setIsOptimizing(true);
    setLogs(["🚀 Optimizasyon başlatılıyor..."]);

    try {
      // Build the request payload
      const payload = {
        coin,
        timeframe,
        start_date: startDate,
        end_date: endDate,
        optimization_method: optimizationMethod,
        iterations,
        config,
      };

      setLogs(prev => [...prev, "📦 Parametreler hazırlanıyor..."]);
      setLogs(prev => [...prev, `💰 Coin: ${coin}`]);
      setLogs(prev => [...prev, `⏰ Timeframe: ${timeframe}`]);
      setLogs(prev => [...prev, `📅 Tarih: ${startDate} - ${endDate}`]);
      setLogs(prev => [...prev, `🔧 Metod: ${optimizationMethod}`]);
      setLogs(prev => [...prev, `🔄 İterasyon: ${iterations}`]);
      setLogs(prev => [...prev, "📡 Backend'e gönderiliyor..."]);

      // Send request to backend
      const response = await fetch("http://localhost:8000/api/advanced-optimize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Backend hatası");
      }

      const result = await response.json();

      setLogs(prev => [...prev, "✅ Optimizasyon tamamlandı!"]);
      setLogs(prev => [...prev, `📊 En İyi Return: ${result.bestReturn.toFixed(2)}%`]);
      setLogs(prev => [...prev, `🎯 Win Rate: ${result.bestWinRate.toFixed(1)}%`]);
      setLogs(prev => [...prev, `📈 İşlem Sayısı: ${result.bestTrades}`]);
      setLogs(prev => [...prev, `📉 Drawdown: ${result.bestDrawdown.toFixed(2)}%`]);
      setLogs(prev => [...prev, `⚡ Sharpe: ${result.bestSharpe.toFixed(2)}`]);
      setLogs(prev => [...prev, ""]);
      setLogs(prev => [...prev, "🏆 EN İYİ PARAMETRELER:"]);
      
      Object.entries(result.bestParams).forEach(([key, value]) => {
        setLogs(prev => [...prev, `  ${key}: ${value}`]);
      });

    } catch (error: any) {
      setLogs(prev => [...prev, `❌ Hata: ${error.message || error}`]);
      console.error("Optimization error:", error);
    } finally {
      setIsOptimizing(false);
    }
  };


  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">🔧 Advanced Optimizer</h2>


      {/* Settings Section */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">⚙️ Ayarlar</h3>

        <div className="grid grid-cols-2 gap-4">
          {/* Coin Selection */}
          <div className="bg-slate-700 p-4 rounded-lg">
            <label className="font-medium mb-2 block">💰 Coin</label>
            <input
              type="text"
              value={coin}
              onChange={(e) => setCoin(e.target.value.toUpperCase())}
              className="w-full bg-slate-600 relative z-10 text-white rounded px-3 py-2"
              placeholder="BTCUSDT"
            />
          </div>

          {/* Timeframe Selection */}
          <div className="bg-slate-700 p-4 rounded-lg">
            <label className="font-medium mb-2 block">⏰ Timeframe</label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full bg-slate-600 relative z-10 text-white rounded px-3 py-2"
            >
              <option value="1m">1 Minute</option>
              <option value="5m">5 Minutes</option>
              <option value="15m">15 Minutes</option>
              <option value="30m">30 Minutes</option>
              <option value="1h">1 Hour</option>
              <option value="4h">4 Hours</option>
              <option value="1d">1 Day</option>
            </select>
          </div>

          {/* Start Date */}
          <div className="bg-slate-700 p-4 rounded-lg">
            <label className="font-medium mb-2 block">📅 Başlangıç Tarihi</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-600 relative z-10 text-white rounded px-3 py-2"
            />
          </div>

          {/* End Date */}
          <div className="bg-slate-700 p-4 rounded-lg">
            <label className="font-medium mb-2 block">📅 Bitiş Tarihi</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-600 relative z-10 text-white rounded px-3 py-2"
            />
          </div>

          {/* Optimization Method */}
          <div className="bg-slate-700 p-4 rounded-lg">
            <label className="font-medium mb-2 block">🔧 Optimizasyon Metodu</label>
            <select
              value={optimizationMethod}
              onChange={(e) => setOptimizationMethod(e.target.value)}
              className="w-full bg-slate-600 relative z-10 text-white rounded px-3 py-2"
            >
              <option value="grid">Grid Search</option>
              <option value="bayesian">Bayesian (Optuna)</option>
            </select>
          </div>

          {/* Iterations */}
          <div className="bg-slate-700 p-4 rounded-lg">
            <label className="font-medium mb-2 block">🔄 İterasyon Sayısı</label>
            <input
              type="number"
              value={iterations}
              onChange={(e) => setIterations(Number(e.target.value))}
              className="w-full bg-slate-600 relative z-10 text-white rounded px-3 py-2"
              min="10"
              max="1000"
            />
          </div>
        </div>
      </div>


      {/* Indicators Section */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">📊 İndikatörler</h3>

        {
              <div>
                <label className="text-sm">Oversold</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.rsi.params.oversold.min || ""}
                    onChange={(e) => updateParam('rsi', 'oversold', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.rsi.params.oversold.max || ""}
                    onChange={(e) => updateParam('rsi', 'oversold', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Overbought</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.rsi.params.overbought.min || ""}
                    onChange={(e) => updateParam('rsi', 'overbought', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.rsi.params.overbought.max || ""}
                    onChange={(e) => updateParam('rsi', 'overbought', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* EMA */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.ema.enabled}
                onChange={() => toggleIndicator('ema')}
                className="w-5 h-5"
              />
              <span className="font-medium">EMA</span>
            </label>
          </div>
          {config.ema.enabled && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm">Fast</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.ema.params.fast.min || ""}
                    onChange={(e) => updateParam('ema', 'fast', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.ema.params.fast.max || ""}
                    onChange={(e) => updateParam('ema', 'fast', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Slow</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.ema.params.slow.min || ""}
                    onChange={(e) => updateParam('ema', 'slow', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.ema.params.slow.max || ""}
                    onChange={(e) => updateParam('ema', 'slow', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {
              <div>
                <label className="text-sm">Slow</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.macd.params.slow.min || ""}
                    onChange={(e) => updateParam('macd', 'slow', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.macd.params.slow.max || ""}
                    onChange={(e) => updateParam('macd', 'slow', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Signal</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.macd.params.signal.min || ""}
                    onChange={(e) => updateParam('macd', 'signal', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.macd.params.signal.max || ""}
                    onChange={(e) => updateParam('macd', 'signal', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bollinger Bands */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.bb.enabled}
                onChange={() => toggleIndicator('bb')}
                className="w-5 h-5"
              />
              <span className="font-medium">Bollinger Bands</span>
            </label>
          </div>
          {config.bb.enabled && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm">Period</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.bb.params.period.min || ""}
                    onChange={(e) => updateParam('bb', 'period', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.bb.params.period.max || ""}
                    onChange={(e) => updateParam('bb', 'period', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Std Dev</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={config.bb.params.std.min || ""}
                    onChange={(e) => updateParam('bb', 'std', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={config.bb.params.std.max || ""}
                    onChange={(e) => updateParam('bb', 'std', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ATR */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.atr.enabled}
                onChange={() => toggleIndicator('atr')}
                className="w-5 h-5"
              />
              <span className="font-medium">ATR</span>
            </label>
          </div>
          {config.atr.enabled && (
            <div>
              <label className="text-sm">Period</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={config.atr.params.period.min || ""}
                  onChange={(e) => updateParam('atr', 'period', 'min', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                  placeholder="Min"
                />
                <input
                  type="number"
                  value={config.atr.params.period.max || ""}
                  onChange={(e) => updateParam('atr', 'period', 'max', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                  placeholder="Max"
                />
              </div>
            </div>
          )}
        </div>

        {
              <div>
                <label className="text-sm">Multiplier</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={config.supertrend.params.multiplier.min || ""}
                    onChange={(e) => updateParam('supertrend', 'multiplier', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={config.supertrend.params.multiplier.max || ""}
                    onChange={(e) => updateParam('supertrend', 'multiplier', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {
              <div>
                <label className="text-sm">K</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.stochRsi.params.k.min || ""}
                    onChange={(e) => updateParam('stochRsi', 'k', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.stochRsi.params.k.max || ""}
                    onChange={(e) => updateParam('stochRsi', 'k', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">D</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.stochRsi.params.d.min || ""}
                    onChange={(e) => updateParam('stochRsi', 'd', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.stochRsi.params.d.max || ""}
                    onChange={(e) => updateParam('stochRsi', 'd', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {
              <div>
                <label className="text-sm">Threshold</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.adx.params.threshold.min || ""}
                    onChange={(e) => updateParam('adx', 'threshold', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.adx.params.threshold.max || ""}
                    onChange={(e) => updateParam('adx', 'threshold', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {
              <div>
                <label className="text-sm">Oversold</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.cci.params.oversold.min || ""}
                    onChange={(e) => updateParam('cci', 'oversold', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.cci.params.oversold.max || ""}
                    onChange={(e) => updateParam('cci', 'oversold', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Overbought</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.cci.params.overbought.min || ""}
                    onChange={(e) => updateParam('cci', 'overbought', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.cci.params.overbought.max || ""}
                    onChange={(e) => updateParam('cci', 'overbought', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {
              <div>
                <label className="text-sm">Oversold</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.williamsR.params.oversold.min || ""}
                    onChange={(e) => updateParam('williamsR', 'oversold', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.williamsR.params.oversold.max || ""}
                    onChange={(e) => updateParam('williamsR', 'oversold', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm">Overbought</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.williamsR.params.overbought.min || ""}
                    onChange={(e) => updateParam('williamsR', 'overbought', 'min', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.williamsR.params.overbought.max || ""}
                    onChange={(e) => updateParam('williamsR', 'overbought', 'max', Number(e.target.value))}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Risk Management Section */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">⚠️ Risk Yönetimi</h3>

        {/* TP */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.tp.enabled}
                onChange={(e) => updateRiskParam('tp', 'enabled', e.target.checked)}
                className="w-5 h-5"
              />
              <span className="font-medium">Take Profit (%)</span>
            </label>
          </div>
          {config.tp.enabled && (
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm">Min</label>
                <input
                  type="number"
                  step="0.1"
                  value={config.tp.min}
                  onChange={(e) => updateRiskParam('tp', 'min', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                />
              </div>
              <div className="flex-1">
                <label className="text-sm">Max</label>
                <input
                  type="number"
                  step="0.1"
                  value={config.tp.max}
                  onChange={(e) => updateRiskParam('tp', 'max', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                />
              </div>
            </div>
          )}
        </div>

        {/* SL */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.sl.enabled}
                onChange={(e) => updateRiskParam('sl', 'enabled', e.target.checked)}
                className="w-5 h-5"
              />
              <span className="font-medium">Stop Loss (%)</span>
            </label>
          </div>
          {config.sl.enabled && (
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm">Min</label>
                <input
                  type="number"
                  step="0.1"
                  value={config.sl.min}
                  onChange={(e) => updateRiskParam('sl', 'min', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                />
              </div>
              <div className="flex-1">
                <label className="text-sm">Max</label>
                <input
                  type="number"
                  step="0.1"
                  value={config.sl.max}
                  onChange={(e) => updateRiskParam('sl', 'max', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                />
              </div>
            </div>
          )}
        </div>

        {/* Trailing Stop */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.trailingStop.enabled}
                onChange={(e) => updateRiskParam('trailingStop', 'enabled', e.target.checked)}
                className="w-5 h-5"
              />
              <span className="font-medium">Trailing Stop (%)</span>
            </label>
          </div>
          {config.trailingStop.enabled && (
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm">Min</label>
                <input
                  type="number"
                  step="0.1"
                  value={config.trailingStop.min}
                  onChange={(e) => updateRiskParam('trailingStop', 'min', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                />
              </div>
              <div className="flex-1">
                <label className="text-sm">Max</label>
                <input
                  type="number"
                  step="0.1"
                  value={config.trailingStop.max}
                  onChange={(e) => updateRiskParam('trailingStop', 'max', Number(e.target.value))}
                  className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                />
              </div>
            </div>
          )}
        </div>

        {/* Leverage */}
        <div className="bg-slate-700 p-4 rounded-lg">
          <label className="font-medium mb-3 block">🎚️ Kaldıraç</label>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm">Min</label>
              <input
                type="number"
                value={config.leverage.min}
                onChange={(e) => setConfig({ ...config, leverage: { ...config.leverage, min: Number(e.target.value) } })}
                className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
              />
            </div>
            <div className="flex-1">
              <label className="text-sm">Max</label>
              <input
                type="number"
                value={config.leverage.max}
                onChange={(e) => setConfig({ ...config, leverage: { ...config.leverage, max: Number(e.target.value) } })}
                className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
              />
            </div>
          </div>
        </div>
      </div>

      {/* DCA Section */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">💰 DCA (Dollar Cost Averaging)</h3>

        <div className="bg-slate-700 p-4 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={config.dca.enabled}
                onChange={(e) => setConfig({ ...config, dca: { ...config.dca, enabled: e.target.checked } })}
                className="w-5 h-5"
              />
              <span className="font-medium">DCA Aktif</span>
            </label>
          </div>
          {config.dca.enabled && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Max Orders</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={config.dca.maxOrders.min}
                    onChange={(e) => setConfig({ ...config, dca: { ...config.dca, maxOrders: { ...config.dca.maxOrders, min: Number(e.target.value) } } })}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    value={config.dca.maxOrders.max}
                    onChange={(e) => setConfig({ ...config, dca: { ...config.dca, maxOrders: { ...config.dca.maxOrders, max: Number(e.target.value) } } })}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Step Percent (%)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={config.dca.stepPercent.min}
                    onChange={(e) => setConfig({ ...config, dca: { ...config.dca, stepPercent: { ...config.dca.stepPercent, min: Number(e.target.value) } } })}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={config.dca.stepPercent.max}
                    onChange={(e) => setConfig({ ...config, dca: { ...config.dca, stepPercent: { ...config.dca.stepPercent, max: Number(e.target.value) } } })}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Volume Multiplier</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={config.dca.volumeMultiplier.min}
                    onChange={(e) => setConfig({ ...config, dca: { ...config.dca, volumeMultiplier: { ...config.dca.volumeMultiplier, min: Number(e.target.value) } } })}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Min"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={config.dca.volumeMultiplier.max}
                    onChange={(e) => setConfig({ ...config, dca: { ...config.dca, volumeMultiplier: { ...config.dca.volumeMultiplier, max: Number(e.target.value) } } })}
                    className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Position Size */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">📊 Position Size</h3>

        <div className="bg-slate-700 p-4 rounded-lg">
          <label className="font-medium mb-3 block">Position Size (%)</label>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="text-sm">Min</label>
              <input
                type="number"
                value={config.positionSize.min}
                onChange={(e) => setConfig({ ...config, positionSize: { ...config.positionSize, min: Number(e.target.value) } })}
                className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
              />
            </div>
            <div className="flex-1">
              <label className="text-sm">Max</label>
              <input
                type="number"
                value={config.positionSize.max}
                onChange={(e) => setConfig({ ...config, positionSize: { ...config.positionSize, max: Number(e.target.value) } })}
                className="w-full bg-slate-600 relative z-10 text-white rounded px-2 py-1"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Optimize Button */}
      <button 
        onClick={handleOptimize}
        disabled={isOptimizing}
        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
        {isOptimizing ? "⏳ Optimizasyon Devam Ediyor..." : "🚀 Optimizasyonu Başlat"}
      </button>

      {/* Logs Section */}
      {logs.length > 0 && (
        <div className="bg-slate-700 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">📋 Loglar</h3>
          <div className="bg-slate-800 p-3 rounded max-h-60 overflow-y-auto">
            {logs.map((log, index) => (
              <div key={index} className="text-sm text-slate-300 mb-1">
                {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
