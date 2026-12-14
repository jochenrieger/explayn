#!/usr/bin/env python3
"""Fetch the public audio the microphone test bench needs into scripts/mic-bench/raw/ (gitignored).

- GuitarSet 1.1.0 (CC BY 4.0, zenodo.org/records/3371780): a subset of the microphone recordings,
  pulled out of the 657 MB archive with HTTP range requests, plus per-string note annotations.
- ESC-50 (CC BY-NC 3.0, github.com/karolpiczak/ESC-50): typing, knocks and other non-guitar sounds.
- Mini LibriSpeech dev-clean-2 (CC BY 4.0, openslr.org/31): read speech.
- The two YouTube videos the lesson is based on (audio only, for local testing, never redistributed).

Everything is stored as mono float32 at 44.1 kHz, described in raw/manifest.json.
Players 00-02, ESC folds 1-3 and the first half of the speakers are the "dev" split (thresholds may be
tuned on it); the rest is "test" and only used for reporting.
"""
import csv, io, json, subprocess, sys, tarfile, urllib.request as u, wave, zipfile
from pathlib import Path
import numpy as np

RAW = Path(__file__).resolve().parent / "raw"; RAW.mkdir(exist_ok=True)
MAN = RAW / "manifest.json"
man = json.loads(MAN.read_text()) if MAN.exists() else {}
SR = 44100

def save(name, x, **meta):
    np.asarray(x, dtype=np.float32).tofile(RAW / (name + ".f32"))
    man[name] = dict(meta, seconds=round(len(x) / SR, 2)); MAN.write_text(json.dumps(man, indent=0))

def ranged(url, s, e):
    with u.urlopen(u.Request(url, headers={"Range": f"bytes={s}-{e}"}), timeout=60) as r:
        data = r.read(); assert r.status == 206 and len(data) == e - s + 1; return data

def guitarset():
    url = "https://zenodo.org/records/3371780/files/audio_mono-mic.zip?download=1"; size = 656927981
    zpath = RAW / "gs-mic.zip"; apath = RAW / "gs-annotation.zip"
    if not apath.exists(): apath.write_bytes(u.urlopen("https://zenodo.org/records/3371780/files/annotation.zip?download=1", timeout=120).read())
    if not zpath.exists():
        with open(zpath, "wb") as f: f.seek(size - 65536); f.write(ranged(url, size - 65536, size - 1))   # central directory only
    z = zipfile.ZipFile(zpath); ann = zipfile.ZipFile(apath)
    want = ["SS2-88-F_solo", "Rock2-85-F_solo", "SS1-68-E_solo", "SS1-68-E_comp", "SS2-88-F_comp", "Rock1-90-C#_comp"]
    for path in sorted(z.namelist()):
        player, rest = path.split("_", 1); take = rest.replace("_mic.wav", "")
        name = "gs_" + path.replace("_mic.wav", "").replace("#", "s")
        if take not in want or name in man: continue
        i = z.getinfo(path)
        try: data = z.read(path)                      # already in the sparse local copy?
        except Exception:
            with open(zpath, "r+b") as f: f.seek(i.header_offset); f.write(ranged(url, i.header_offset, i.header_offset + i.compress_size + 512))
            z = zipfile.ZipFile(zpath); data = z.read(path)     # reopen: the old handle may have buffered the hole
        with wave.open(io.BytesIO(data)) as w:
            assert w.getframerate() == SR and w.getsampwidth() == 2 and w.getnchannels() == 1
            x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype("float32") / 32768
        j = json.loads(ann.read(path.replace("_mic.wav", ".jams")))
        notes = []; s = 0
        for a in j["annotations"]:
            if a["namespace"] != "note_midi": continue
            notes += [[round(o["time"], 4), round(o["value"], 2), s, round(o["duration"], 3)] for o in a["data"]]; s += 1   # s: 0 = low E
        save(name, x, kind="guitar", style="comp" if take.endswith("comp") else "solo", split="dev" if int(player) < 3 else "test", notes=sorted(notes))
        print(name, len(notes), "notes", flush=True)

def esc50():
    base = "https://raw.githubusercontent.com/karolpiczak/ESC-50/master/"
    rows = list(csv.DictReader(u.urlopen(base + "meta/esc50.csv").read().decode().splitlines()))
    cats = {"keyboard_typing", "door_wood_knock", "mouse_click", "clapping", "coughing", "footsteps", "laughing"}
    for r in rows:
        name = "esc_" + r["category"] + "_" + r["filename"].replace(".wav", "")
        if r["category"] not in cats or name in man: continue
        try:
            with wave.open(io.BytesIO(u.urlopen(base + "audio/" + r["filename"], timeout=30).read())) as w:
                assert w.getframerate() == SR and w.getsampwidth() == 2 and w.getnchannels() == 1
                x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype("float32") / 32768
        except Exception as e: print("skip", r["filename"], e); continue
        save(name, x, kind="noise", category=r["category"], split="dev" if int(r["fold"]) <= 3 else "test")
    print("esc-50 done", flush=True)

def speech():
    tgz = RAW / "dev-clean-2.tar.gz"
    if not tgz.exists(): tgz.write_bytes(u.urlopen("https://www.openslr.org/resources/31/dev-clean-2.tar.gz", timeout=600).read())
    with tarfile.open(tgz) as t:
        flacs = sorted((m for m in t.getmembers() if m.name.endswith(".flac")), key=lambda m: m.name)
        speakers = sorted({m.name.split("/")[-3] for m in flacs})
        for si, spk in enumerate(speakers[:16]):
            for m in [m for m in flacs if m.name.split("/")[-3] == spk][:2]:
                name = "sp_" + Path(m.name).stem
                if name in man: continue
                raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"], input=t.extractfile(m).read(), capture_output=True).stdout
                save(name, np.frombuffer(raw, dtype="<f4"), kind="speech", speaker=spk, split="dev" if si < 8 else "test")
    print("speech done", flush=True)

def videos():
    for name, vid in (("yt_cover", "05yavdcz6Ow"), ("yt_tutorial", "AiaeBD93oaI")):
        if name in man: continue
        tmp = RAW / (name + ".m4a")
        subprocess.run(["yt-dlp", "-q", "-f", "ba[ext=m4a]/ba", "-o", str(tmp), "https://www.youtube.com/watch?v=" + vid], check=True)
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(tmp), "-ac", "1", "-ar", str(SR), "-f", "f32le", "pipe:1"], capture_output=True).stdout
        save(name, np.frombuffer(raw, dtype="<f4"), kind="video", split="test"); tmp.unlink()
    print("videos done", flush=True)

for step in (sys.argv[1:] or ["guitarset", "esc50", "speech", "videos"]): globals()[step]()
print({k: sum(1 for v in man.values() if v["kind"] == k) for k in ("guitar", "noise", "speech", "video")}, "clips,", round(sum(v["seconds"] for v in man.values()) / 60, 1), "min")
