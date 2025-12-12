import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("📥 Request received:", JSON.stringify(body, null, 2));

    const stream = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        
        const pythonPath = process.env.PYTHON_PATH || "python3";
        const scriptPath = path.join(process.cwd(), "engine", "optimizer", "optimizer.py");
        
        console.log("🐍 Starting Python:", pythonPath, scriptPath);
        
        const pythonProcess = spawn(pythonPath, [scriptPath]);
        
        pythonProcess.stdin.write(JSON.stringify(body));
        pythonProcess.stdin.end();


        let isClosed = false;

        const safeEnqueue = (payload: string) => {
          if (isClosed) return;
          try {
            controller.enqueue(encoder.encode(payload));
          } catch {
            // stream already closed; ignore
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
          const chunk = data.toString();
          lineBuffer += chunk;

          let nlIndex = -1;
          while ((nlIndex = lineBuffer.indexOf("\n")) !== -1) {
            const line = lineBuffer.slice(0, nlIndex).trim();
            lineBuffer = lineBuffer.slice(nlIndex + 1);
            if (!line) continue;

            try {
              const obj = JSON.parse(line);

              // {"log":"..."}
              if (obj && typeof obj.log === "string") {
                safeEnqueue(`data: ${JSON.stringify({ type: "log", message: obj.log })}\n\n`);
                continue;
              }


              // {"results":[...]}
              if (obj && Array.isArray(obj.results)) {
                console.log("🎉 Parsed! Results:", obj.results.length);
                for (const result of obj.results) {
                  safeEnqueue(`data: ${JSON.stringify({ type: "result", data: result })}\n\n`);
                }
                continue;
              }
            } catch {
              // Not JSON, ignore
            }
          }
        });

        pythonProcess.stderr.on("data", (data) => {
          const msg = data.toString();
          if (msg.includes("✅ Results sent successfully!")) {
            console.log("🟡 Python stderr (info):", msg.trim());
            return;
          }
          if (msg.includes("fatal: bad revision 'HEAD'")) {
            console.log("🟡 Python stderr (git):", msg.trim());
            return;
          }
          console.error("🔴 Python stderr:", msg.trim());
          safeEnqueue(`data: ${JSON.stringify({ type: "error", message: msg })}\n\n`);
        });

        pythonProcess.on("close", (code) => {
          console.log("🏁 Python process closed with code:", code);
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
    console.error("❌ API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
