#!/usr/bin/env python3
"""Public-content guard for topi-terakhir-render (runs first in every render job).

The render repo is public. It may only hold what Remotion needs to render an episode:
episodes/<slug>/{package.json, package-lock.json, remotion.config.ts, tsconfig.json, src/**, public/**},
plus README.md, .gitignore, .github/workflows/render.yml and scripts/{qc_video,guard_public}.py.
Anything else (research, scripts, reference videos, knowledge, secrets) fails the run.
Usage: guard_public.py <repo_root> [--episode <slug>]   exit 0 = clean, 1 = violation
"""
import argparse, re, subprocess, sys
from pathlib import Path

ROOT_ALLOW = {"README.md", ".gitignore", ".github/workflows/render.yml",
              "scripts/qc_video.py", "scripts/guard_public.py"}
EP_FILES = {"package.json", "package-lock.json", "remotion.config.ts", "tsconfig.json"}
EP_DIRS = ("src/", "public/")
VIDEO_EXT = {".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"}
FORBIDDEN_NAMES = re.compile(r"(^|/)(references|docs|knowledge|channel|tools|rendering|final)(/|$)|"
                             r"research\.md$|script-lock\.md$|point\.md$|style-profile|\.env", re.I)
SECRETS = re.compile(r"gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-[A-Za-z0-9_-]{20,}|"
                     r"sk_[a-f0-9]{40,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|"
                     r"-----BEGIN [A-Z ]*PRIVATE KEY-----|xi-api-key\s*[:=]\s*['\"]?[A-Za-z0-9]{20,}")

def tracked(root):
    try:
        out = subprocess.run(["git", "-C", str(root), "ls-files"], capture_output=True, text=True, check=True).stdout
        return [l for l in out.splitlines() if l]
    except Exception:
        return [str(p.relative_to(root)).replace("\\", "/") for p in Path(root).rglob("*")
                if p.is_file() and ".git/" not in str(p.relative_to(root)).replace("\\", "/") + "/"]

def check(root, files):
    bad = []
    for f in files:
        p = Path(f)
        if p.suffix.lower() in VIDEO_EXT: bad.append((f, "video file (reference or render output) in public repo"))
        elif FORBIDDEN_NAMES.search(f): bad.append((f, "private workshop file in public repo"))
        elif f in ROOT_ALLOW: pass
        elif f.startswith("episodes/"):
            parts = f.split("/", 2)
            rest = parts[2] if len(parts) > 2 else ""
            if not (rest in EP_FILES or rest.startswith(EP_DIRS)): bad.append((f, "not on the episode allowlist"))
        else: bad.append((f, "not on the allowlist"))
        fp = Path(root) / f
        if fp.is_file() and fp.stat().st_size < 5_000_000 and p.suffix.lower() not in {".mp3", ".wav", ".png", ".jpg", ".jpeg", ".webp", ".glb", ".hdr", ".ktx2"}:
            try:
                if SECRETS.search(fp.read_text(errors="ignore")): bad.append((f, "looks like a secret / API key"))
            except Exception: pass
    return bad

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("root"); ap.add_argument("--episode")
    a = ap.parse_args(); root = Path(a.root).resolve()
    files = tracked(root); bad = check(root, files)
    if a.episode and not (root / "episodes" / a.episode / "src").is_dir():
        bad.append((f"episodes/{a.episode}", "episode not exported (run render_export.py + push_render_repo.py in the private repo)"))
    for f, why in bad: print(f"FAIL {f}: {why}")
    print(f"guard_public: {len(files)} files, {len(bad)} violation(s)")
    sys.exit(1 if bad else 0)

if __name__ == "__main__": main()
