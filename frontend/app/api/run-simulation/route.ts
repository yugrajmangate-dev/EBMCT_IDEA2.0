import { spawn } from "child_process";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    const timeout = setTimeout(() => {
      child.kill();
      resolve(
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
      clearTimeout(timeout);
      const durationMs = Date.now() - startedAt;
      const summary = summarizeRun(stdout, stderr);

      if (code === 0) {
        resolve(
          NextResponse.json({
            ok: true,
            message: "Simulation completed.",
            durationMs,
            summary,
            stdout,
          })
        );
      } else {
        resolve(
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
      clearTimeout(timeout);
      resolve(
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
