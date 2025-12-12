"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function TradingDashboard() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              🚀 Trading Dashboard
            </h1>
            <p className="text-slate-400 mt-2">Professional crypto trading platform</p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={() => (window.location.href = "/advanced-optimizer")}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              🤖 Advanced Optimizer
            </Button>
            <Button
              onClick={() => (window.location.href = "/optimizer")}
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700"
            >
              ⚡ Quick Optimizer
            </Button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex gap-2 border-b border-slate-800 pb-2">
          {["overview", "positions", "history", "analytics"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-bold capitalize transition-all ${
                activeTab === tab
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Stats Cards */}
            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-sm text-slate-400">Total Balance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-400">$10,000.00</div>
                <div className="text-sm text-slate-400 mt-1">+5.27% today</div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-sm text-slate-400">Active Positions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-400">3</div>
                <div className="text-sm text-slate-400 mt-1">2 Long, 1 Short</div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle className="text-sm text-slate-400">Win Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-400">75%</div>
                <div className="text-sm text-slate-400 mt-1">Last 30 days</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* POSITIONS TAB */}
        {activeTab === "positions" && (
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardHeader>
              <CardTitle>Active Positions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { coin: "BTCUSDT", type: "LONG", entry: 42000, current: 43500, pnl: "+3.57%" },
                  { coin: "ETHUSDT", type: "LONG", entry: 2200, current: 2280, pnl: "+3.64%" },
                  { coin: "SOLUSDT", type: "SHORT", entry: 105, current: 102, pnl: "+2.86%" },
                ].map((pos, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-slate-800 rounded-lg p-4 hover:bg-slate-700 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="font-bold text-lg">{pos.coin}</div>
                      <Badge
                        className={
                          pos.type === "LONG"
                            ? "bg-green-600 hover:bg-green-700"
                            : "bg-red-600 hover:bg-red-700"
                        }
                      >
                        {pos.type}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-slate-400">
                        Entry: ${pos.entry} → ${pos.current}
                      </div>
                      <div className="text-lg font-bold text-green-400">{pos.pnl}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* HISTORY TAB */}
        {activeTab === "history" && (
          <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
            <CardHeader>
              <CardTitle>Trade History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  { coin: "BTCUSDT", type: "LONG", pnl: "+5.2%", date: "2025-12-04" },
                  { coin: "ETHUSDT", type: "SHORT", pnl: "-2.1%", date: "2025-12-03" },
                  { coin: "BNBUSDT", type: "LONG", pnl: "+8.5%", date: "2025-12-02" },
                  { coin: "SOLUSDT", type: "LONG", pnl: "+12.3%", date: "2025-12-01" },
                ].map((trade, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-slate-800 rounded-lg p-3 hover:bg-slate-700 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="font-bold">{trade.coin}</div>
                      <Badge
                        className={
                          trade.type === "LONG"
                            ? "bg-green-600/20 text-green-400"
                            : "bg-red-600/20 text-red-400"
                        }
                      >
                        {trade.type}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-sm text-slate-400">{trade.date}</div>
                      <div
                        className={`font-bold ${
                          trade.pnl.startsWith("+") ? "text-green-400" : "text-red-400"
                        }`}
                      >
                        {trade.pnl}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === "analytics" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: "Total Trades", value: "127" },
                    { label: "Win Rate", value: "75%" },
                    { label: "Profit Factor", value: "2.3" },
                    { label: "Max Drawdown", value: "-8.5%" },
                    { label: "Sharpe Ratio", value: "1.8" },
                  ].map((metric, i) => (
                    <div key={i} className="flex justify-between items-center">
                      <span className="text-slate-400">{metric.label}</span>
                      <span className="font-bold text-lg">{metric.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50 backdrop-blur border-slate-800">
              <CardHeader>
                <CardTitle>Top Performers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { coin: "SOLUSDT", return: "+45.2%" },
                    { coin: "BTCUSDT", return: "+32.8%" },
                    { coin: "ETHUSDT", return: "+28.5%" },
                    { coin: "BNBUSDT", return: "+22.1%" },
                  ].map((perf, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center bg-slate-800 rounded-lg p-3"
                    >
                      <span className="font-bold">{perf.coin}</span>
                      <span className="text-green-400 font-bold">{perf.return}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* QUICK ACTIONS */}
        <Card className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 backdrop-blur border-slate-800">
          <CardHeader>
            <CardTitle>🚀 Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button
                onClick={() => (window.location.href = "/advanced-optimizer")}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 h-20 text-lg"
              >
                🤖 Run Advanced Optimizer
              </Button>
              <Button
                onClick={() => (window.location.href = "/optimizer")}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 h-20 text-lg"
              >
                ⚡ Quick Optimize
              </Button>
              <Button
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 h-20 text-lg"
              >
                📊 View Analytics
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
