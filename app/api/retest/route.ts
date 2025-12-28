import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";

export async function POST(request: NextRequest) {
  const body = await request.json();
  console.log("📥 Retest request received");

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const pythonPath = path.join(
        process.cwd(),
        "venv",
        "bin",
        "python3"
      );

      const scriptPath = path.join(
        process.cwd(),
        "engine",
        "optimizer",
        "retest.py"
      );

      console.log("🐍 Spawning Retest Python:", pythonPath, scriptPath);

      const proc = spawn(pythonPath, [scriptPath], {
        cwd: process.cwd(),
      });

      proc.stdin.write(JSON.stringify(body));
      proc.stdin.end();

      // 🔥 STDOUT → SSE PASSTHROUGH
      proc.stdout.on("data", (chunk) => {
        controller.enqueue(encoder.encode(chunk.toString()));
      });

      // STDERR → log
      proc.stderr.on("data", (err) => {
        console.error("🐍 Retest stderr:", err.toString());
      });

      proc.on("close", (code) => {
        console.log("🏁 Retest exited with code", code);
        controller.close();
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
}
