import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { spawn } from "child_process";

export const runtime = "nodejs";

type Market = "usdm" | "spot";

const REPORT_DIR = path.join(process.cwd(), "download_reports");
const TTL_MS = 24 * 60 * 60 * 1000; // 24h cache

function ensureDir(p: string) {
  fs.mkdirSync(p, { recursive: true });
}

function cachePath(market: Market) {
  return path.join(REPORT_DIR, `coins_cache_${market}.json`);
}

function isFresh(filePath: string, ttlMs: number) {
  try {
    const st = fs.statSync(filePath);
    return Date.now() - st.mtimeMs < ttlMs;
  } catch {
    return false;
  }
}

function runCoinsGenerator(market: Market): Promise<string[]> {
  return new Promise((resolve, reject) => {
    // coins_generator.py senin projede: engine/data_manager/coins_generator.py
    const scriptPath = path.join(process.cwd(), "engine", "data_manager", "coins_generator.py");

    // generator’ün CLI’si sende şu an: --out ./coins_usdm.txt
    // Biz burada output’u temp’e yazdırıp okuyacağız.
    const tmpOut = path.join(REPORT_DIR, `coins_${market}.txt`);

    const args: string[] = [scriptPath, "--out", tmpOut];

    // Eğer coins_generator.py ileride --market desteklerse otomatik kullanır:
    // args.unshift("--market", market) yerine: args.push("--market", market)
    // Şimdilik yoksa problem olmasın diye sadece out veriyoruz.
    // (Senin generator usdm üretiyorsa market=spot için ayrı generator/flag ekleriz.)
    //
    // Eğer generator zaten market seçebiliyorsa şu satırı aç:
    // args.push("--market", market);

    const py = spawn("python", args, { cwd: process.cwd() });

    let stdout = "";
    let stderr = "";

    py.stdout.on("data", (d) => (stdout += d.toString()));
    py.stderr.on("data", (d) => (stderr += d.toString()));

    py.on("error", reject);

    py.on("close", (code) => {
      if (code !== 0) {
        return reject(new Error(`coins_generator.py exit=${code}\n${stderr || stdout}`));
      }

      try {
        const txt = fs.readFileSync(tmpOut, "utf-8");
        const symbols = txt
          .split(/\r?\n/g)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);

        resolve(symbols);
      } catch (e: any) {
        reject(new Error(`Failed reading generated symbols: ${e?.message}`));
      }
    });
  });
}

export async function GET(req: Request) {
  ensureDir(REPORT_DIR);

  const url = new URL(req.url);
  const market = ((url.searchParams.get("market") || "usdm").toLowerCase() as Market);

  if (market !== "usdm" && market !== "spot") {
    return NextResponse.json({ error: "market must be usdm or spot" }, { status: 400 });
  }

  const cpath = cachePath(market);

  // 1) Cache fresh => return immediately
  if (fs.existsSync(cpath) && isFresh(cpath, TTL_MS)) {
    try {
      const data = JSON.parse(fs.readFileSync(cpath, "utf-8"));
      return NextResponse.json({ market, cached: true, symbols: data.symbols || [] });
    } catch {
      // cache bozuksa fallthrough
    }
  }

  // 2) Cache stale/missing => regenerate
  try {
    const symbols = await runCoinsGenerator(market);

    fs.writeFileSync(
      cpath,
      JSON.stringify(
        {
          market,
          generatedAt: new Date().toISOString(),
          symbols,
        },
        null,
        2
      ),
      "utf-8"
    );

    return NextResponse.json({ market, cached: false, symbols });
  } catch (e: any) {
    // 3) generator hata verirse ama eski cache varsa onunla dön
    if (fs.existsSync(cpath)) {
      try {
        const data = JSON.parse(fs.readFileSync(cpath, "utf-8"));
        return NextResponse.json({
          market,
          cached: true,
          symbols: data.symbols || [],
          warning: e?.message || "generator failed; returned stale cache",
        });
      } catch {}
    }
    return NextResponse.json({ error: e?.message || "failed to build symbols list" }, { status: 500 });
  }
}
