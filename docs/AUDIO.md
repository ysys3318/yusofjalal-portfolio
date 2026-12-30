# Interaction-only sound

Interaction sounds are enabled by default. Each sound follows a deliberate action. There is no background audio.

Scrolling Home in either direction, hovering, idle browsing, automatic lighting, the Mac tour, the fire, clock changes, animation, page transitions and ordinary navigation must start zero sounds. Keep the sound switch itself silent.

## Allowed triggers and provenance

| File | Deliberate action | Source | Trim | Cooldown |
| --- | --- | --- | --- | --- |
| place.mp3 | Choose a different place or swap homes | Original stepped impact | −14 dB | 500 ms |
| window.mp3 | Operate one study window or the master switch | Original synthesized switch | −14 dB | 380 ms |
| board.mp3 | Activate a departures board row | Original generated split-flap Foley | −15 dB | 950 ms |
| medal.mp3 | Spin the medal or release a drag | Original modeled metal and ribbon | −17 dB | 850 ms |
| button.mp3 | Manually change the sky, print another object or change the micro:bit pattern | A 55 ms excerpt of the original switch, low-pass filtered and faded | −21 dB | 450 ms |

The board uses a private OpenAI Sound take created for this project under the account’s OpenAI terms, trimmed, resampled and layered with a lower impression of the case. The other effects use original procedural synthesis in `tools/audio/prepare.py`. No third-party recordings or attribution requirements remain in the deployment.

## Playback

Effects default to on. The speaker remembers an explicit mute in `two-homes-sound`. Only a supported interaction starts or resumes Web Audio. Where available, request `navigator.audioSession.type = 'playback'` for the effect, then restore the prior mode on mute, hide or after 1.6 seconds of inactivity. This can pause other media. Silent-mode behavior depends on Safari, the device and media volume.

The mixer loads on demand. The first effect may wait up to 450 ms for its sample. Older or cancelled requests are discarded. Shared spacing is 125 ms with at most two simultaneous voices. No effects are replayed when a tab becomes visible.

## Maintenance

- `main.js`, `stage.js` and `living.js` own the action handlers. Keep generic feedback on an explicit allowlist. Never attach a catch-all button click or layer a click over a specialized cue.
- Each `CUES` entry holds gain in dB and minimum spacing in milliseconds. Delete an entry to disable playback and loading. Remove its file from `site/audio/` as well if retiring it.
- Replace a cue with a short, tag-free MP3 of the same name. Record the author, source, permission and edits here and add public credits if required. Keep raw inputs and listening copies outside Git.
- Optional rebuilding uses Python, NumPy, SciPy and FFmpeg with libmp3lame. Run `python3 tools/audio/prepare.py .cache/audition --flaps path/to/original.wav` for all five. To recreate only the button, put a copy of window.mp3 in the output directory and omit the flag. Pages needs no audio tools.
- With `python3 tools/serve.py` running, use `node tools/audio/browser.cjs` with Playwright, Chrome and WebKit installed. Check the deployed file list, idle and scroll silence, reduced motion, deliberate triggers, mute and saved preferences. Review on real phones before release.
