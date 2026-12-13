# Goldene Stunde – brief

Guitar lesson for adults: fingerpicking and strumming for "Cover Me In Sunshine" (P!nk), built on the GuitarZero2Hero cover video.

## Source

- Cover with tabs: https://www.youtube.com/watch?v=05yavdcz6Ow
- Tutorial: https://www.youtube.com/watch?v=AiaeBD93oaI
- Read from the video frames (tab overlay) and its audio:
  - Capo 3rd fret, 4/4, sixteenth grid, bar length 2.96 s (about 81 BPM)
  - Intro and verse are fingerpicked: Dsus2 (xx0230) and Dmaj7 (xx0222), half a bar each; G bar (bass on low E, 3rd fret)
  - Pre-chorus: G, A7 (x02020), one bar each
  - Chorus is strummed: Em G | D A, pattern `D-D-D-DUDUD-D-DU`, second chord enters on the 11th sixteenth ("3 +")
  - One finger pattern covers all picked bars: p i m i a m i m. For G and A7 the hand moves one string towards the bass

## Didactic idea

- One pattern, learned once, then reused: fingers first (open strings), then the pattern, then chords, then the string shift
- Strumming as a pendulum that never stops: air strokes are part of the pattern
- The lesson teaches the base pattern. Melodic variations of the video tab (G bar, endings) are left to the video
- No lyrics, no melody: only chords, rhythm and technique

## Game

- 6 stages named after times of a morning (04:40 to 07:00), 16 quests, progress in `explayn:music:golden-hour:v1`
- Score is light: clean playing raises the sun in the scene, completed quests keep it up
- Input: real guitar through the microphone (onset and string detection, runs locally) or keys/touch pads (Space J K L)
- Quest types: free (find the strings), step (no clock, order only), tempo (count-in, hit rate, own tempo record)

## Technical notes

- Single `index.html`, Three.js from CDN, guitar and hand are built in code (model files such as `.glb` are gitignored here)
- Detector (`PluckDetector` in `index.html`): a pluck counts only if it starts abruptly above the tracked room noise, its new energy sits on the harmonics of an expected note, no other semitone, octave or body resonance explains it better, it rings on and holds its pitch. Strums need attack, sustain and energy on in-tune pitches. All thresholds are ratios, independent of input gain
- Two strictness levels: careful (free and step quests, clear attack required) and timed run (soft notes between ringing strings pass; timing and string filter the rest)
- Calibrated with 21 labelled recordings (guitar with capo 3, speech, typing, handling noise, MacBook microphone). Result: false plucks in 27 s of talk, typing and noise 148 → 0 (timed run: 4), false strums 132 → 6, single notes 53 of 56 with the right string and none wrong, rolled patterns 57 of 64 in a timed run
- Known from the recordings: the open G string (with capo, 233 Hz) sits on this guitar's body resonance, so every pluck makes it hum. The detector treats a pure low tone that starts together with another note as resonance
- Not measured: other guitars, nylon strings, phone and external microphones
- Recorder and measurement script are local only (`_local/calibrate.html`, `_local/calib_server.py`, `_local/calib.js`, recordings in `raw/calib/`, all gitignored)
- `?shot=1&cam=player` renders the share card used for `og.png`
