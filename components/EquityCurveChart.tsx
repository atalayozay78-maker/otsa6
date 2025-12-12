import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface EquityCurveChartProps {
  trades: any[];
  initialBalance: number;
}

export function EquityCurveChart({ trades, initialBalance }: EquityCurveChartProps) {
  if (!trades || trades.length === 0) return null;

  // Equity curve data oluştur - NaN kontrolü ile
  const equityData = trades
    .filter(trade => trade.balance_after && !isNaN(trade.balance_after))
    .map((trade, idx) => ({
      index: idx + 1,
      balance: parseFloat(trade.balance_after) || initialBalance,
      pnl: parseFloat(trade.pnl) || 0,
    }));

  if (equityData.length === 0) return null;

  return (
    <div className="mt-4 h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={equityData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis 
            dataKey="index" 
            stroke="#64748b"
            tick={{ fontSize: 10 }}
          />
          <YAxis 
            stroke="#64748b"
            tick={{ fontSize: 10 }}
            domain={['auto', 'auto']}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#1e293b', 
              border: '1px solid #475569',
              borderRadius: '8px',
              fontSize: '12px'
            }}
            formatter={(value: any) => parseFloat(value).toFixed(2)}
          />
          <Line 
            type="monotone" 
            dataKey="balance" 
            stroke="#3b82f6" 
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
