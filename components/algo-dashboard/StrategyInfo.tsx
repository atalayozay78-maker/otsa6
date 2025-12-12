"use client";

export default function StrategyInfo({ info }) {
  // Eğer info yoksa boş kutu dön → sayfa çökmemiş olur
  if (!info) {
    return (
      <div className="p-3 rounded-lg bg-slate-800/50 text-slate-400 text-sm">
        Strategy Info Loading...
      </div>
    );
  }

  // İçerik bile boşsa fallback ver
  const safe = {
    strategyName: info.strategyName ?? "Unknown",
    timeframe: info.timeframe ?? "-",
    trendMode: info.trendMode ?? "-",
    riskMode: info.riskMode ?? "-",
  };

  const InfoItem = ({ label, value }) => (
    <div className="flex flex-col">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );

  return (
    <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
        <InfoItem label="Strategy Name" value={safe.strategyName} />
        <InfoItem label="Timeframe" value={safe.timeframe} />
        <InfoItem label="Trend Mode" value={safe.trendMode} />
        <InfoItem label="Risk Mode" value={safe.riskMode} />
      </div>
    </div>
  );
}
