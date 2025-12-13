import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("📥 Retest request received:", JSON.stringify(body, null, 2));

    // Retest: zorla 1 backtest
    const retestBody = {
      ...body,
      nTrials: 1,
    };

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();

        const pythonPath = process.env.PYTHON_PATH || "python3";
        const scriptPath = path.join(process.cwd(), "engine", "optimizer", "retest.py");

        console.log("🐍 Starting Retest Python:", pythonPath, scriptPath);

        const pythonProcess = spawn(pythonPath, [scriptPath]);

        pythonProcess.stdin.write(JSON.stringify(retestBody));
        pythonProcess.stdin.end();

        let isClosed = false;

        const safeEnqueue = (payload: string) => {
          if (isClosed) return;
          try {
            controller.enqueue(encoder.encode(payload));
          } catch {
            // ignore
          }
        };

        const safeClose = () => {
          if (isClosed) return;
          isClosed = true;
          try {
            controller.close();
          } catch {
            // ignore
          }
        };

        let lineBuffer = "";

        pythonProcess.stdout.on("data", (data) => {
          lineBuffer += data.toString();

          let nlIndex = -1;
          while ((nlIndex = lineBuffer.indexOf("\n")) !== -1) {
            const line = lineBuffer.slice(0, nlIndex).trim();
            lineBuffer = lineBuffer.slice(nlIndex + 1);
            if (!line) continue;

            try {
              const obj = JSON.parse(line);

              if (obj && typeof obj.log === "string") {
                safeEnqueue(`data: ${JSON.stringify({ type: "log", message: obj.log })}\n\n`);
                continue;
              }

              if (obj && Array.isArray(obj.results)) {
                console.log("🎉 Retest parsed results:", obj.results.length);
                for (const result of obj.results) {
                  safeEnqueue(`data: ${JSON.stringify({ type: "result", data: result })}\n\n`);
                }
                continue;
              }
            } catch {
              // ignore non-json
            }
          }
        });

        pythonProcess.stderr.on("data", (data) => {
          const msg = data.toString();
          console.error("🔴 Retest Python stderr:", msg.trim());
          safeEnqueue(`data: ${JSON.stringify({ type: "error", message: msg })}\n\n`);
        });

        pythonProcess.on("close", (code) => {
          console.log("🏁 Retest Python closed with code:", code);
          safeEnqueue(`data: ${JSON.stringify({ type: "done" })}\n\n`);
          safeClose();
        });
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("❌ Retest API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
