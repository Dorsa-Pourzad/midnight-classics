# Audio asset handoff

Status: **REQUIRES EXTERNAL AUDIO ASSET**. The repository currently contains only `public/audio/.gitkeep`; no synthetic or unlicensed MP3s are bundled.

Add licensed files at these exact paths:

```text
public/audio/engine-start.mp3
public/audio/engine-idle.mp3
public/audio/horn.mp3
public/audio/garage-ambience.mp3
```

## Content requirements

- `engine-start.mp3`: one clean ignition/start sequence, ideally 2–5 seconds, with no idle tail that would double when the loop begins.
- `engine-idle.mp3`: a seamless loop with matching engine character and level; trim loop boundaries to zero crossings.
- `horn.mp3`: a short, dry period-appropriate horn with minimal silence at the start.
- `garage-ambience.mp3`: a subtle seamless room/garage loop without identifiable music or voices.

Use MP3 for the required baseline and keep source WAV masters outside the production bundle. Normalize related engine cues consistently rather than maximizing loudness; the runtime applies conservative per-cue volumes and fades. Confirm the license covers public portfolio hosting and retain attribution/source records when required.

## Runtime behavior already implemented

- Asset availability is checked without trying to decode a missing HTML fallback as audio.
- Playback begins only after user interaction and browser autoplay rejection is treated as a normal silent state.
- Engine flow is `off → starting → running`; start plays once, idle fades into a loop, and stop fades idle out.
- If the start cue is missing but idle exists, the controller can fall through to idle. If idle is also missing, engine state returns to `off`.
- Horn restarts cleanly for repeated presses and uses a short debounce to avoid accidental double firing.
- Ambience loops quietly and fades in/out. Muting cancels or fades every active cue.
- Development warns once per requested missing asset. Production avoids missing-asset console noise and unhandled promise rejections.

After adding files, test first interaction, mute/unmute, repeated horn presses, engine stop during the start cue, ten engine cycles, and Safari/iOS autoplay behavior.
