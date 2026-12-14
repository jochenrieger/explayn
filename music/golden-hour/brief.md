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

## Interface

- Two areas under the stage: left = prepare and decide (task, goal, input, tempo, the one next step), right = play (notes, the note that is due, what the microphone recognised, pads)
- One action block driven by the phase (`phase()` / `renderAct()` in `index.html`): ask (first visit: guitar or keys), free, step, idle, count, run, demo, result. The result and "Nächste Aufgabe" appear where "Übung starten" was
- Only what applies is shown: no tempo without a clock, no pads with a guitar, long advice behind "Tipp zur Technik"; setup and navigation are locked while something plays; a demo never costs progress
- Camera views sit in the stage's upper right corner (a dropdown on phones); the picking hand close up is the default for the first two stages until the player chooses a view
- Phone: task, notes and the action bar (sticky) fit one screen; while playing the task text steps aside

## Technical notes

- Single `index.html`, Three.js from CDN, guitar and hand are built in code (model files such as `.glb` are gitignored here)
- Microphone path: hear first, then compare. The detector (`PluckDetector` in `index.html`) reports any note E2..E5 or a strum; `matchHeard` / `interpretNote` compare it with the chart afterwards. So the game can say "G-Saite statt D-Saite" or "einen Bund zu tief", and a wrong fret on the right string counts (decision: picking quests train the picking hand)
- How a note is found: onset, then per semitone "what is new on its harmonics", measured against a prediction of what was already ringing (so a note on the overtones of a ringing string still shows). Rules sort out octave and overtone aliases and the hum of the guitar body. The final yes/no is a weighted sum of 14 cues (two sets of 23 numbers, for expected and unexpected notes), fitted with `scripts/mic-bench/train.py`
- Sure / unsure: an unsure note only counts if it is exactly the note due; it never produces a "wrong note" message. Step quests listen closely only for the one next note. The free quest and unexpected notes need a clear attack and a steady pitch
- Strum: something new that rings on, sits on in-tune pitches and consists of several notes (new energy outside the overtone series of the strongest new tone). A single string, a beep or a voice is not a strum
- Learned while playing, nothing stored: room noise floor, the guitar's tuning offset (tested up to 45 cents)
- No per-user calibration. Thresholds and weights come from `scripts/mic-bench/`: public recordings (GuitarSet, ESC-50, Mini LibriSpeech), the cover video, and a virtual player that renders the lesson's charts from real single plucks. Dev split for fitting, test split (other players, clips, seeds) for reporting. `node scripts/mic-bench/bench.js` prints the current numbers
- Known limits: loud continuous talking still triggers some false strums and notes; phones, Safari and nylon strings are not measured; the virtual player uses plucks of one guitar
- The guided recorder (`_local/calibrate.html`, `_local/calib_server.py`) and its 21 takes (`raw/calib/`) are local only and serve as regression data for the bench
- `?shot=1&cam=player` renders the share card used for `og.png`
