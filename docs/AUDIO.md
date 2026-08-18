# Audio handoff

Audio is optional and interaction-gated. Place licensed files in `public/audio/` with these exact names:

```text
engine-start.mp3
engine-idle.mp3
horn.mp3
garage-ambience.mp3
```

The runtime URLs are centralized in `src/config/carConfig.ts` and the playback logic lives in `src/audio/audioManager.ts`. The repository currently contains only `public/audio/.gitkeep`; no audio is bundled by default. Detailed content and licensing requirements are in [`../AUDIO_ASSETS.md`](../AUDIO_ASSETS.md).

## Runtime behavior

- There is no playback before user interaction. The controller preflights optional paths with `HEAD` so an HTML SPA fallback is never handed to the media decoder.
- Engine state is `off`, `starting`, or `running` in the configurator store.
- Clicking `Engine` plays `engine-start.mp3` once; when it ends, `engine-idle.mp3` fades into a loop. If start is absent but idle exists, the controller falls through to idle; if idle is absent, state returns to `off`.
- Clicking the engine control while starting or running cancels start and fades idle out without overlap.
- `Horn` restarts one controlled element and has a 140 ms accidental-double-press guard.
- The first eligible interaction can start low-volume ambience; turning sound on is also an explicit retry. Ambience fades in/out and respects browser autoplay rejection.
- Missing files do not crash the app. In development, each requested missing path is warned once; production remains silent without unhandled promises.

Use short, normalized MP3s for the first pass. Keep engine start under a few seconds, make the idle loop seamless, and keep ambience quiet enough that it does not compete with the horn or start cue. Do not commit audio unless its license covers the intended deployment.
