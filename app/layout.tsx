import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

export const metadata = {
  title: "Binance Backtest Bot",
  description: "Trading Strategy Dashboard",
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="bg-[#0d1117] text-white flex h-screen relative">

        {/* SOL PANEL */}
        <aside className="w-64 bg-[#161b22] border-r border-[#30363d] p-4 space-y-6">
          <h1 className="text-xl font-bold">📊 Binance Backtest Bot</h1>

          <nav className="space-y-3">
            <a href="/chart" className="block p-2 rounded hover:bg-[#21262d]">Chart</a>
            <a href="/optimizer" className="block p-2 rounded hover:bg-[#21262d]">Optimizer</a>
            <a href="/strategies" className="block p-2 rounded hover:bg-[#21262d]">Strategies</a>
            <a href="/screener" className="block p-2 rounded hover:bg-[#21262d]">Screener</a>
            <a href="/advanced-optimizer" className="block p-2 rounded hover:bg-[#21262d]">Advanced Optimizer</a>
            <a href="/live-trading" className="block p-2 rounded hover:bg-[#21262d]">Live Trading</a>
            <a href="/pinescript" className="block p-2 rounded hover:bg-[#21262d]">📊 PineScript</a>
            <a href="/freqtrade" className="block p-2 rounded hover:bg-[#21262d]">🤖 Freqtrade</a>
            <a href="/settings" className="block p-2 rounded hover:bg-[#21262d]">Settings</a>
          </nav>
        </aside>

        <main className="flex-1 overflow-auto p-4">{children}</main>

        <Toaster />
      </body>
    </html>
  );
}
