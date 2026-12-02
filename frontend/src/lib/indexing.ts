import path from "path";
import fs from "fs";
import crypto from "crypto";
import { resolveDataDir } from "./db";

export function getOrCreateIndexNowKey(): string {
  const keyFile = path.join(resolveDataDir(), "indexnow_key.txt");
  if (fs.existsSync(keyFile)) {
    const val = fs.readFileSync(keyFile, "utf-8").trim();
    if (val) return val;
  }
  const key = crypto.randomBytes(16).toString("hex");
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(keyFile, key, "utf-8");
  return key;
}
