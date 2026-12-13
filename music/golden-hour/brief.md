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
- Detector: pitch-informed onsets (Goertzel bands of the expected notes) for plucks, broadband onsets for strums
- Checked against the audio of the cover video: about 87 % of the plucks of the first bars found with the right string
- `?shot=1&cam=player` renders the share card used for `og.png`
