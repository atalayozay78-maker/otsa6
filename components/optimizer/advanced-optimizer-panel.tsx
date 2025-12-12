"use client";

import React, { useState } from "react";

interface IndicatorConfig {
  enabled: boolean;
  params: { [key: string]: { min: number; max: number } };
}

interface AdvancedConfig {
  rsi: IndicatorConfig;
  ema: IndicatorConfig;
  bb: IndicatorConfig;
  atr: IndicatorConfig;
  tp: { enabled: boolean; min: number; max: number };
  sl: { enabled: boolean; min: number; max: number };
  leverage: { min: number; max: number };
  positionSize: { min: number; max: number };
}

export default function AdvancedOptimizerPanel() {
  const [config, setConfig] = useState<AdvancedConfig>({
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
    tp: { enabled: true, min: 1.0, max: 5.0 },
    sl: { enabled: true, min: 0.5, max: 2.0 },
    leverage: { min: 1, max: 10 },
    positionSize: { min: 5, max: 20 },
  });

  return (
    <div className="h-full overflow-y-auto pr-2 space-y-4">
      <h2 className="text-xl font-bold sticky top-0 bg-slate-800 py-2 z-10">🔧 Advanced Optimizer</h2>
      
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-blue-400">📊 İndikatörler</h3>
        
        {/* RSI */}
        <div className="bg-slate-700/50 p-3 rounded-lg border border-slate-600">
          <label className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              checked={config.rsi.enabled}
              onChange={() => {}}
              className="w-4 h-4 accent-blue-500"
            />
            <span className="font-semibold text-sm">RSI</span>
          </label>
          
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Period</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.rsi.params.period.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.rsi.params.period.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
            
            <div>
              <label className="text-xs text-gray-400 block mb-1">Oversold</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.rsi.params.oversold.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.rsi.params.oversold.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
            
            <div>
              <label className="text-xs text-gray-400 block mb-1">Overbought</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.rsi.params.overbought.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.rsi.params.overbought.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
          </div>
        </div>

        {/* EMA */}
        <div className="bg-slate-700/50 p-3 rounded-lg border border-slate-600">
          <label className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              checked={config.ema.enabled}
              onChange={() => {}}
              className="w-4 h-4 accent-blue-500"
            />
            <span className="font-semibold text-sm">EMA</span>
          </label>
          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Fast</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.ema.params.fast.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.ema.params.fast.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
            
            <div>
              <label className="text-xs text-gray-400 block mb-1">Slow</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.ema.params.slow.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.ema.params.slow.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bollinger Bands */}
        <div className="bg-slate-700/50 p-3 rounded-lg border border-slate-600">
          <label className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              checked={config.bb.enabled}
              onChange={() => {}}
              className="w-4 h-4 accent-blue-500"
            />
            <span className="font-semibold text-sm">Bollinger Bands</span>
          </label>
          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Period</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.bb.params.period.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.bb.params.period.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
            
            <div>
              <label className="text-xs text-gray-400 block mb-1">Std Dev</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.bb.params.std.min}
                  step="0.1"
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.bb.params.std.max}
                  step="0.1"
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ATR */}
        <div className="bg-slate-700/50 p-3 rounded-lg border border-slate-600">
          <label className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              checked={config.atr.enabled}
              onChange={() => {}}
              className="w-4 h-4 accent-blue-500"
            />
            <span className="font-semibold text-sm">ATR</span>
          </label>
          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-400 block mb-1">Period</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  defaultValue={config.atr.params.period.min}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Min"
                />
                <input
                  type="number"
                  defaultValue={config.atr.params.period.max}
                  className="w-full bg-slate-600 text-white text-sm rounded px-2 py-1.5 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Max"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
