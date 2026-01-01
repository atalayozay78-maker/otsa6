import { NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";

export const runtime = "nodejs"; // python çalıştırıyoruz

// İstersen .env:
// PYTHON_BIN=./venv/bin/python  (Mac/Linux)
// PYTHON_BIN=venv\\Scripts\\python.exe (Windows)
const PYTHON_BIN = process.env.PYTHON_BIN || "python";

// Çok uzarsa request'i kilitlemesin
const PY_TIMEOUT_MS = Number(process.env.PY_TIMEOUT_MS || 30 * 60 * 1000); // 30 dk

function normalizePayload(body: any) {
  const market = String(body?.market || "usdm").toLowerCase();
  if (market !== "spot" && market !== "usdm") {
    throw new Error("market must be 'spot' or 'usdm'");
  }

  const symbol = String(body?.symbol || "").trim().toUpperCase();
  if (!symbol) throw new Error("symbol is required");

  const timeframe = String(body?.timeframe || "").trim();
  if (!timeframe) throw new Error("timeframe is required");

  const higherTimeframeRaw = body?.higherTimeframe;
  const higherTimeframe =
    higherTimeframeRaw === null || higherTimeframeRaw === undefined
      ? null
      : String(higherTimeframeRaw).trim() || null;

  // Date'leri string bırakıyoruz; python tarafı parse ediyor
  const startDate = body?.startDate ? String(body.startDate).trim() : null;
  const endDate = body?.endDate ? String(body.endDate).trim() : null;

  const nTrials = Number(body?.nTrials ?? 30);
  if (!Number.isFinite(nTrials) || nTrials <= 0) throw new Error("nTrials must be a positive number");

  return {
    ...body,
    market,
    symbol,
    timeframe,
    higherTimeframe,
    startDate,
    endDate,
    nTrials,
  };
}

function extractJsonFromStdout(stdout: string) {
  // stdout içinde log + json karışık olabiliyor.
  // En güvenlisi: ilk "{" ile son "}" arasını al.
  const start = stdout.indexOf("{");
  const end = stdout.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  const candidate = stdout.slice(start, end + 1).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    // Bazı durumlarda stdout birden fazla JSON basabilir → sondan dene
    const lines = stdout
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    for (let i = lines.length - 1; i >= 0; i--) {
      const l = lines[i];
      if (l.startsWith("{") && l.endsWith("}")) {
        try {
          return JSON.parse(l);
        } catch {}
      }
    }
    return null;
  }
}

function runPythonOptimizer(
  payload: any,
  onProgress?: (percent: number) => void
): Promise<any> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), "engine", "optimizer", "optimizer.py");

    const py = spawn(PYTHON_BIN, [scriptPath], {
      cwd: process.cwd(),
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        ...process.env,
        API_MODE: "1", // python tarafında logları azaltmak için
      },
    });

    let stdout = "";
    let stderr = "";
    let killedByTimeout = false;

    const t = setTimeout(() => {
      killedByTimeout = true;
      try {
        py.kill("SIGKILL");
      } catch {}
    }, PY_TIMEOUT_MS);

    py.stdout.on("data", (d) => {
      const chunk = d.toString();
      stdout += chunk;

      // PROGRESS satırını yakala
      const match = chunk.match(/PROGRESS:([\d.]+)/);
      if (match && onProgress) {
        const percent = parseFloat(match[1]);
        onProgress(percent);
      }
    });

    py.stderr.on("data", (d) => (stderr += d.toString()));

    py.on("error", (e) => {
      clearTimeout(t);
      reject(e);
    });

    py.on("close", (code) => {
      clearTimeout(t);

      if (killedByTimeout) {
        return reject(
          new Error(
            `optimizer.py timeout after ${PY_TIMEOUT_MS}ms\n` +
              `stdout:\n${stdout}\n\nstderr:\n${stderr}`
          )
        );
      }

      // Non-zero exit ise net hata dön
      if (code !== 0) {
        return reject(new Error(`optimizer.py exit=${code}\n${stderr || stdout}`));
      }

      const parsed = extractJsonFromStdout(stdout);
      if (!parsed) {
        return reject(
          new Error(
            `No JSON output.\nstdout:\n${stdout}\n\nstderr:\n${stderr}`
          )
        );
      }

      // Python tarafı {error: "..."} döndürdüyse yine 200 dönmek isteyebilirsin,
      // ama UI için daha temiz: burada reject edelim.
      if (parsed?.error) {
        return reject(new Error(String(parsed.error)));
      }

      resolve(parsed);
    });

    py.stdin.write(JSON.stringify(payload));
    py.stdin.end();
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const payload = normalizePayload(body);

    // SSE (Server-Sent Events) için stream oluştur
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const result = await runPythonOptimizer(payload, (percent) => {
            // Progress'i SSE formatında gönder
            const data = `data: ${JSON.stringify({ progress: percent })}\n\n`;
            controller.enqueue(encoder.encode(data));
          });

          // market'i response'a ekleyelim (UI'da görünür)
          if (result && typeof result === "object" && !result.market) {
            result.market = payload.market;
          }

          // Final result'ı gönder
          const finalData = `data: ${JSON.stringify({ result })}\n\n`;
          controller.enqueue(encoder.encode(finalData));
          controller.close();
        } catch (err: any) {
          const errorData = `data: ${JSON.stringify({ error: err?.message || "unknown error" })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "unknown error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ ok: true, hint: "POST JSON to /api/optimize" });
}