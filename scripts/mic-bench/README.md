# mic-bench

Offline test bench for the microphone detector of `music/golden-hour` ("Goldene Stunde").
It runs the detector and the game's matching code straight from the lesson's `index.html` against audio with known content, so changes can be judged without anyone playing.

## Run

```sh
python3 scripts/mic-bench/fetch.py     # once: public audio into scripts/mic-bench/raw/ (about 400 MB, gitignored)
node scripts/mic-bench/bench.js        # all suites, about 10 minutes
node scripts/mic-bench/bench.js --suite player,video
```

Needs `node`, `python3` with `numpy`, `ffmpeg`, `yt-dlp`.

## Suites

- `own` – the 21 local calibration takes, if present (`music/golden-hour/raw/calib/`)
- `player` – a virtual player: the lesson's charts rendered from real single plucks, judged by the game's own matching. Clean, detuned, bass-cut, with speech or typing mixed in, with deliberate mistakes, step quests, full song
- `video` – the cover video the lesson is based on (tab on screen = ground truth for the intro)
- `guitarset` – other players and another guitar, note by note
- `negatives` – speech, typing, knocks, claps and more: false notes and strums per minute
- `strum` – strokes in the local takes and in GuitarSet, plus beeps that must not pass

## Fitting the detector's weights

```sh
node scripts/mic-bench/bench.js --dump focus.jsonl
node scripts/mic-bench/bench.js --dump free.jsonl --nofocus
python3 scripts/mic-bench/train.py focus.jsonl free.jsonl   # prints the two JS lines to paste into PluckDetector
```

Fit on the `dev` split only; the `test` split (GuitarSet players 03-05, ESC-50 folds 4-5, other speakers, other random seeds) is for reporting.

## Browser check without a guitar

```sh
node scripts/mic-bench/bench.js --render s3c:66:5.85:/tmp/take.wav          # questId:bpm:leadSeconds:file[:mistakes]
```

Start Chromium with `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=/tmp/take.wav%noloop` (on macOS also `--disable-features=AudioServiceOutOfProcess,AudioServiceSandbox`), switch the lesson to "Gitarre" and start the quest 2 s after the microphone is on.

## Data and licences

- GuitarSet 1.1.0, CC BY 4.0 – https://zenodo.org/records/3371780
- ESC-50, CC BY-NC 3.0 – https://github.com/karolpiczak/ESC-50
- Mini LibriSpeech, CC BY 4.0 – https://www.openslr.org/31/
- The two YouTube videos are fetched for local testing only

Nothing from `raw/` is committed or deployed.
