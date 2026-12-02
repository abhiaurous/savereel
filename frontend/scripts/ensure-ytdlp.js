const fs = require("fs");
const path = require("path");
const https = require("https");
const { execFileSync } = require("child_process");

function isOnPath(cmd) {
  try {
    execFileSync(cmd, ["--version"], { stdio: "ignore", timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

function downloadFile(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error("Too many redirects"));
    https
      .get(url, { headers: { "User-Agent": "SaveReel-Installer" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(downloadFile(res.headers.location, dest, redirects + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const file = fs.createWriteStream(dest);
        res.pipe(file);
        file.on("finish", () => file.close(() => resolve(dest)));
        file.on("error", (err) => {
          try {
            fs.unlinkSync(dest);
          } catch {}
          reject(err);
        });
      })
      .on("error", reject);
  });
}

async function main() {
  try {
    if (process.env.YTDLP_PATH && fs.existsSync(process.env.YTDLP_PATH)) {
      return;
    }

    const binDir = path.join(__dirname, "..", "bin");
    const isWin = process.platform === "win32";
    const isMac = process.platform === "darwin";
    const binName = isWin ? "yt-dlp.exe" : "yt-dlp";
    const destPath = path.join(binDir, binName);

    if (fs.existsSync(destPath)) {
      return;
    }

    // Check if system yt-dlp or local python venv yt-dlp already exists
    const venvPath = path.join(
      __dirname,
      "..",
      "..",
      "backend",
      "venv",
      isWin ? "Scripts" : "bin",
      binName
    );
    if (fs.existsSync(venvPath) || isOnPath("yt-dlp")) {
      return;
    }

    fs.mkdirSync(binDir, { recursive: true });
    let releaseFile = "yt-dlp_linux";
    if (isWin) releaseFile = "yt-dlp.exe";
    else if (isMac) releaseFile = "yt-dlp_macos";

    const downloadUrl = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${releaseFile}`;
    console.log(`[SaveReel] Downloading ${releaseFile} to ${destPath}...`);
    await downloadFile(downloadUrl, destPath);
    if (!isWin) {
      fs.chmodSync(destPath, 0o755);
    }
    console.log(`[SaveReel] yt-dlp installed successfully.`);
  } catch (err) {
    console.warn(`[SaveReel] Optional yt-dlp auto-download skipped: ${err.message}`);
  }
}

main();
