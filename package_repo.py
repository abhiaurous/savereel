import os
import zipfile

PROJECT_DIR = r"C:\Users\LLED\.gemini\antigravity\scratch\mediasaver"
ARTIFACTS_DIR = r"C:\Users\LLED\.gemini\antigravity\brain\c8db38de-0831-4aaf-b475-6c174a73b2e8"
OUTPUT_ZIP = os.path.join(ARTIFACTS_DIR, "savereel-pro-github.zip")

EXCLUDE_DIRS = {
    "node_modules",
    ".next",
    ".npm-cache",
    "venv",
    ".venv",
    ".pytest_cache",
    "__pycache__",
    ".git",
    "temp",
    "downloads",
    "browser_evidence",
}

EXCLUDE_EXTS = {
    ".pyc",
    ".pyo",
    ".db",
    ".log",
    ".part",
    ".ytdl",
}

EXCLUDE_FILES = {
    ".env",
    ".env.local",
    "cookies.txt",
    "mediasaver.db",
    "savereel.db",
}

def create_zip():
    count = 0
    with zipfile.ZipFile(OUTPUT_ZIP, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(PROJECT_DIR):
            # Prune excluded directories in-place
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            
            for file in files:
                if file in EXCLUDE_FILES:
                    continue
                ext = os.path.splitext(file)[1].lower()
                if ext in EXCLUDE_EXTS:
                    continue
                
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, PROJECT_DIR)
                zf.write(full_path, rel_path)
                count += 1
                
    size_kb = os.path.getsize(OUTPUT_ZIP) / 1024
    print(f"Created {OUTPUT_ZIP}: {count} files, {size_kb:.1f} KB")

if __name__ == "__main__":
    create_zip()
