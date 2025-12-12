// lib/binance-client.ts

export async function getTop100Coins() {
  try {
    // ❗ CACHE KAPALI -> Next.js 2MB limit hatası çözülür
    const res = await fetch(
      "https://api.binance.com/api/v3/ticker/24hr",
      {
        cache: "no-store",          // 👈 Cache devre dışı
        next: { revalidate: 0 },    // 👈 ISR tamamen kapalı
      }
    );

    if (!res.ok) throw new Error("Binance API error");

    const data = await res.json();

    return data
      .filter((c: any) => c.symbol.endsWith("USDT"))
      .slice(0, 100)
      .map((c: any) => ({
        symbol: c.symbol,
        price: Number(c.lastPrice),
        volume: Number(c.volume),
      }));
  } catch (e) {
    console.error("Binance top100 error:", e);
    return [];
  }
}



