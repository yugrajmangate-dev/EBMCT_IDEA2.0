import { spawn } from "child_process";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LOG_BYTES = 128 * 1024;

function appendBoundedLog(current: string, nextChunk: Buffer): string {
  const combined = current + nextChunk.toString();
  if (combined.length <= MAX_LOG_BYTES) {
    return combined;
  }
  return combined.slice(combined.length - MAX_LOG_BYTES);
}

function summarizeRun(stdout: string, stderr: string): string {
  const dbAlerts = (stdout.match(/\[DB\] Added risk event/g) ?? []).length;
  const dbUpserts = (stdout.match(/\[DB\] Upserted vendors\//g) ?? []).length;

  if (dbAlerts > 0) {
    return `${dbAlerts} alerts created across ${dbUpserts} vendor updates.`;
  }

  const aiScoreLine = stdout
    .split("\n")
    .reverse()
    .find((line) => line.includes("[AI] Score="));

  if (aiScoreLine) {
    return aiScoreLine.trim();
  }

  if (stderr.trim().length > 0) {
    return stderr.trim().split("\n")[0] ?? "Simulation encountered an error.";
  }

  return "Simulation finished successfully.";
}

function resolvePythonPath(): string {
  if (process.env.BACKEND_PYTHON_PATH) {
    return process.env.BACKEND_PYTHON_PATH;
  }
  if (process.platform === "win32") {
    return path.resolve(
      /*turbopackIgnore: true*/ process.cwd(),
      "..",
      ".venv",
      "Scripts",
      "python.exe"
    );
  }
  return "python3";
}

function resolveEnginePath(): string {
  if (process.env.BACKEND_ENGINE_PATH) {
    return process.env.BACKEND_ENGINE_PATH;
  }
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "..",
    "backend",
    "engine.py"
  );
}

export async function POST() {
  const pythonPath = resolvePythonPath();
  const enginePath = resolveEnginePath();
  const startedAt = Date.now();

  return new Promise<Response>((resolve) => {
    const child = spawn(pythonPath, [enginePath], {
      cwd: path.dirname(enginePath),
      // Ensure this API route always triggers a one-shot simulation run.
      env: { ...process.env, ENGINE_LOOP_INTERVAL_SECONDS: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finalize = (response: Response) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timeout);
      child.stdout.removeAllListeners();
      child.stderr.removeAllListeners();
      child.removeAllListeners();
      resolve(response);
    };

    child.stdout.on("data", (chunk: Buffer) => {
      stdout = appendBoundedLog(stdout, chunk);
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr = appendBoundedLog(stderr, chunk);
    });

    const timeout = setTimeout(() => {
      child.kill("SIGTERM");
      finalize(
        NextResponse.json(
          {
            ok: false,
            message: "Simulation timed out after 120 seconds.",
            stdout,
            stderr,
          },
          { status: 504 }
        )
      );
    }, 120000);

    child.on("close", (code) => {
      if (settled) {
        return;
      }
      const durationMs = Date.now() - startedAt;
      const summary = summarizeRun(stdout, stderr);

      if (code === 0) {
        finalize(
          NextResponse.json({
            ok: true,
            message: "Simulation completed.",
            durationMs,
            summary,
            stdout,
          })
        );
      } else {
        finalize(
          NextResponse.json(
            {
              ok: false,
              message: `Simulation failed with exit code ${code}.`,
              durationMs,
              summary,
              stdout,
              stderr,
            },
            { status: 500 }
          )
        );
      }
    });

    child.on("error", (error) => {
      finalize(
        NextResponse.json(
          {
            ok: false,
            message: "Failed to launch simulation process.",
            error: error.message,
          },
          { status: 500 }
        )
      );
    });
  });
}
