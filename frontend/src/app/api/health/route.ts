import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { findYtDlpBinary } from "@/lib/downloader";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export async function GET() {
  let dbOk = false;
  let ytdlpOk = false;
  let ffmpegOk = false;
  let ytdlpVersion = "unknown";

  try {
    const db = await getDb();
    const row = await db.get("SELECT COUNT(*) as count FROM admin_users");
    dbOk = !!row;
  } catch (e) {
    dbOk = false;
  }

  try {
    const ytdlp = findYtDlpBinary();
    const { stdout } = await execFileAsync(ytdlp, ["--version"]);
    ytdlpOk = true;
    ytdlpVersion = stdout.trim();
  } catch (e) {
    ytdlpOk = false;
  }

  try {
    await execFileAsync("ffmpeg", ["-version"]);
    ffmpegOk = true;
  } catch (e) {
    ffmpegOk = false;
  }

  return NextResponse.json({
    status: dbOk && ytdlpOk ? "ok" : "degraded",
    app: "SaveReel.pro",
    runtime: "Node.js (Next.js 14)",
    database: dbOk,
    ytdlp: ytdlpOk,
    ytdlp_version: ytdlpVersion,
    ffmpeg: ffmpegOk,
    timestamp: new Date().toISOString(),
  });
}
