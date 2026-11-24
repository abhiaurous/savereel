import os
from dulwich import porcelain

PROJECT_DIR = r"C:\Users\LLED\.gemini\antigravity\scratch\mediasaver"

def main():
    git_dir = os.path.join(PROJECT_DIR, ".git")
    if not os.path.exists(git_dir):
        print(f"Initializing Git repository at {PROJECT_DIR}...")
        repo = porcelain.init(PROJECT_DIR)
    else:
        print("Git repository already initialized.")
        repo = porcelain.open_repo(PROJECT_DIR)

    print("Staging files respecting .gitignore...")
    # Add files
    porcelain.add(repo)

    print("Checking status...")
    status = porcelain.status(repo)
    staged_count = len(status.staged["add"]) + len(status.staged["modify"])
    print(f"Staged {staged_count} files.")

    # Commit
    author = "SaveReel Team <dev@savereel.pro>"
    commit_msg = b"SaveReel.pro: Complete Rebrand and Minimalist UI Redesign"
    commit_id = porcelain.commit(repo, message=commit_msg, author=author, committer=author)
    print(f"Successfully committed: {commit_id.decode('ascii')}")

if __name__ == "__main__":
    main()
