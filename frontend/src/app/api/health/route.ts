import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureYtDlpBinary, findFfmpegBinary } from "@/lib/downloader";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

export async function GET() {
  let dbOk = false;
  let ytdlpOk = false;
  let ffmpegOk = false;
  let ytdlpVersion = "unknown";

  try {
    const db = await getDb();
    const row = await db.get("SELECT COUNT(*) as count FROM admin_users");
    dbOk = !!row;
  } catch {
    dbOk = false;
  }

  try {
    const ytdlp = await ensureYtDlpBinary();
    const { stdout } = await execFileAsync(ytdlp, ["--version"], { timeout: 10000 });
    ytdlpOk = true;
    ytdlpVersion = stdout.trim();
  } catch {
    ytdlpOk = false;
  }

  try {
    const ffmpeg = findFfmpegBinary();
    if (ffmpeg) {
      await execFileAsync(ffmpeg, ["-version"], { timeout: 5000 });
      ffmpegOk = true;
    }
  } catch {
    ffmpegOk = false;
  }

  return NextResponse.json({
    status: dbOk && ytdlpOk ? "ok" : "degraded",
    app: "SaveReel.pro",
    runtime: "Node.js (Next.js 14 Full-Stack)",
    database: dbOk,
    ytdlp: ytdlpOk,
    ytdlp_version: ytdlpVersion,
    ffmpeg: ffmpegOk,
    timestamp: new Date().toISOString(),
  });
}
