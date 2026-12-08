#!/usr/bin/env python3
"""Automated QC for a rendered video. Prints a Markdown table and exits 1 on any FAIL.

Usage: qc_video.py final.mp4 [--expect-fps 30] [--expect-size 1080x1920]
       [--max-dur 90] [--expect-frames N] [--lufs -14] [--report qc-auto.md]
"""
import argparse, json, re, subprocess, sys

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--expect-fps", type=float, default=30)
    ap.add_argument("--expect-size", default="1080x1920")
    ap.add_argument("--min-dur", type=float, default=0); ap.add_argument("--max-dur", type=float, default=1e9)
    ap.add_argument("--lufs", type=float, default=-14); ap.add_argument("--report")
    ap.add_argument("--expect-frames", type=int, help="exact video frame count, taken from the storyboard (CHECK mode)")
    a = ap.parse_args(); rows = []
    def add(name, ok, detail=""): rows.append((name, "PASS" if ok else "FAIL", detail))

    j = json.loads(run(["ffprobe","-v","error","-count_frames","-show_entries",
        "stream=codec_type,width,height,r_frame_rate,pix_fmt,nb_read_frames,duration:format=duration",
        "-of","json",a.video]).stdout)
    vids = [s for s in j.get("streams", []) if s.get("codec_type")=="video"]
    if not vids or "format" not in j:
        print(f"| Check | Result | Detail |\n|---|---|---|\n| Readable video | FAIL | ffprobe found no video stream in {a.video} |")
        return 1
    v = vids[0]
    aud = [s for s in j.get("streams", []) if s["codec_type"]=="audio"]
    dur = float(j["format"]["duration"]); n, d = v["r_frame_rate"].split("/"); fps = float(n)/float(d)
    size = f'{v["width"]}x{v["height"]}'
    add("Resolution", size == a.expect_size, size)
    add("Frame rate", abs(fps-a.expect_fps) < 0.01, f"{fps:.3f}")
    add("Duration", a.min_dur <= dur <= a.max_dur, f"{dur:.2f}s")
    add("Pixel format yuv420p", v.get("pix_fmt") == "yuv420p", v.get("pix_fmt",""))
    vdur = float(v.get("duration", dur)); frames = int(v.get("nb_read_frames", 0)); exp = round(vdur*fps)
    add("Frame count", abs(frames-exp) <= 2, f"{frames} vs expected {exp}")
    if a.expect_frames: add("Exact frame count", frames == a.expect_frames, f"{frames} vs required {a.expect_frames}")
    add("Audio stream", bool(aud), f"{len(aud)} stream(s)")
    if aud:
        adur = float(aud[0].get("duration", dur)); add("A/V length match", abs(adur-vdur) < 0.25, f"video {vdur:.2f}s / audio {adur:.2f}s")

    e = run(["ffmpeg","-hide_banner","-i",a.video,"-vf","blackdetect=d=0.1:pix_th=0.08,freezedetect=n=0.002:d=1.5",
             "-af" if aud else "-an", *(["silencedetect=n=-45dB:d=0.8"] if aud else []), "-f","null","-"]).stderr
    blacks = re.findall(r"black_start:([0-9.]+) black_end:([0-9.]+)", e)
    add("Black frames", not blacks, ", ".join(f"{float(s):.2f}-{float(t):.2f}s" for s,t in blacks))
    freezes = re.findall(r"freeze_start: ([0-9.]+)", e)
    add("Frozen video >1.5s", not freezes, ", ".join(f"{float(s):.2f}s" for s in freezes))
    if aud:
        sil = re.findall(r"silence_start: ([0-9.]+)", e)
        add("Audio gaps >0.8s", not sil, ", ".join(f"{float(s):.2f}s" for s in sil))
        l = run(["ffmpeg","-hide_banner","-i",a.video,"-af","ebur128","-f","null","-"]).stderr
        m = re.findall(r"I:\s+(-?[0-9.]+) LUFS", l)
        if m:
            lu = float(m[-1]); add("Integrated loudness", abs(lu-a.lufs) <= 2, f"{lu} LUFS (target {a.lufs})")
    md = "| Check | Result | Detail |\n|---|---|---|\n" + "\n".join(f"| {r[0]} | {r[1]} | {r[2]} |" for r in rows)
    md += "\n\nVisual checks (guides/13) still required: characters, continuity, density, grounding, captions.\n"
    print(md)
    if a.report: open(a.report,"w").write(md)
    return 1 if any(r[1]=="FAIL" for r in rows) else 0

if __name__ == "__main__":
    sys.exit(main())
