import { SOUND_ASSETS } from '../config/carConfig';
import { useConfiguratorStore } from '../store/useConfiguratorStore';

export type AudioCue = 'horn' | 'ambience';
type AudioAssetKey = keyof typeof SOUND_ASSETS;

const ENGINE_START_VOLUME = 0.46;
const ENGINE_IDLE_VOLUME = 0.2;
const AMBIENCE_VOLUME = 0.12;
const HORN_VOLUME = 0.52;

class CarAudioController {
  private enabled = true;

  private readonly elements = new Map<AudioAssetKey, HTMLAudioElement>();

  private readonly availability = new Map<AudioAssetKey, Promise<boolean>>();

  private readonly warnedMissing = new Set<AudioAssetKey>();

  private readonly fades = new Map<HTMLAudioElement, number>();

  private lastHornAt = 0;

  private engineToken = 0;

  prepare(): void {
    (Object.keys(SOUND_ASSETS) as AudioAssetKey[]).forEach((asset) => {
      void this.checkAvailability(asset);
    });
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) this.stopAll(true);
  }

  handleUserGesture(): void {
    if (this.enabled) void this.startAmbience();
  }

  private warnMissing(asset: AudioAssetKey): void {
    if (!import.meta.env.DEV || this.warnedMissing.has(asset)) return;
    this.warnedMissing.add(asset);
    console.warn(`[Midnight Classics] Missing optional audio: ${SOUND_ASSETS[asset]}`);
  }

  private checkAvailability(asset: AudioAssetKey): Promise<boolean> {
    const existing = this.availability.get(asset);
    if (existing) return existing;
    const request = fetch(SOUND_ASSETS[asset], { method: 'HEAD', cache: 'no-store' })
      .then((response) => {
        const contentType = response.headers.get('content-type') ?? '';
        return response.ok && !contentType.includes('text/html');
      })
      .catch(() => false);
    this.availability.set(asset, request);
    return request;
  }

  private async requireAsset(asset: AudioAssetKey): Promise<boolean> {
    const available = await this.checkAvailability(asset);
    if (!available) this.warnMissing(asset);
    return available;
  }

  private getAudio(asset: AudioAssetKey, loop = false): HTMLAudioElement {
    const existing = this.elements.get(asset);
    if (existing) {
      existing.loop = loop;
      return existing;
    }
    const audio = new Audio(SOUND_ASSETS[asset]);
    audio.preload = 'auto';
    audio.loop = loop;
    audio.addEventListener('error', () => this.warnMissing(asset));
    this.elements.set(asset, audio);
    return audio;
  }

  private cancelFade(audio: HTMLAudioElement): void {
    const frame = this.fades.get(audio);
    if (frame !== undefined) cancelAnimationFrame(frame);
    this.fades.delete(audio);
  }

  private fadeTo(audio: HTMLAudioElement, target: number, duration: number, onComplete?: () => void): void {
    this.cancelFade(audio);
    const startedAt = performance.now();
    const startVolume = audio.volume;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      audio.volume = startVolume + (target - startVolume) * eased;
      if (progress >= 1) {
        this.fades.delete(audio);
        onComplete?.();
        return;
      }
      this.fades.set(audio, requestAnimationFrame(tick));
    };
    this.fades.set(audio, requestAnimationFrame(tick));
  }

  private handlePlayFailure(asset: AudioAssetKey, error: unknown): void {
    if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'AbortError')) return;
    this.warnMissing(asset);
  }

  async play(cue: AudioCue): Promise<void> {
    if (!this.enabled) return;
    if (cue === 'ambience') {
      await this.startAmbience();
      return;
    }
    const now = performance.now();
    if (now - this.lastHornAt < 140) return;
    this.lastHornAt = now;
    if (!await this.requireAsset('horn') || !this.enabled) return;
    const audio = this.getAudio('horn');
    this.cancelFade(audio);
    audio.pause();
    audio.currentTime = 0;
    audio.volume = HORN_VOLUME;
    try {
      await audio.play();
    } catch (error) {
      this.handlePlayFailure('horn', error);
    }
  }

  async startAmbience(): Promise<boolean> {
    if (!this.enabled || !await this.requireAsset('ambience') || !this.enabled) return false;
    const audio = this.getAudio('ambience', true);
    if (!audio.paused) return true;
    this.cancelFade(audio);
    audio.volume = 0;
    try {
      await audio.play();
      this.fadeTo(audio, AMBIENCE_VOLUME, 1200);
      return true;
    } catch (error) {
      this.handlePlayFailure('ambience', error);
      return false;
    }
  }

  async toggleEngine(): Promise<void> {
    if (!this.enabled) return;
    const { engineState, setEngineState } = useConfiguratorStore.getState();
    if (engineState === 'starting' || engineState === 'running') {
      this.stopEngine();
      return;
    }

    const token = ++this.engineToken;
    setEngineState('starting');
    if (!await this.requireAsset('engineStart')) {
      await this.startIdle(token);
      return;
    }
    if (token !== this.engineToken || !this.enabled) return;

    const start = this.getAudio('engineStart');
    this.cancelFade(start);
    start.pause();
    start.currentTime = 0;
    start.volume = ENGINE_START_VOLUME;
    start.onended = () => {
      start.onended = null;
      void this.startIdle(token);
    };
    try {
      await start.play();
    } catch (error) {
      start.onended = null;
      this.handlePlayFailure('engineStart', error);
      if (token === this.engineToken) setEngineState('off');
    }
  }

  private async startIdle(token: number): Promise<void> {
    const { setEngineState } = useConfiguratorStore.getState();
    if (!await this.requireAsset('engineIdle') || token !== this.engineToken || !this.enabled) {
      if (token === this.engineToken) setEngineState('off');
      return;
    }
    const idle = this.getAudio('engineIdle', true);
    this.cancelFade(idle);
    idle.currentTime = 0;
    idle.volume = 0;
    try {
      await idle.play();
      if (token !== this.engineToken || !this.enabled) {
        idle.pause();
        idle.currentTime = 0;
        return;
      }
      this.fadeTo(idle, ENGINE_IDLE_VOLUME, 720);
      setEngineState('running');
    } catch (error) {
      this.handlePlayFailure('engineIdle', error);
      if (token === this.engineToken) setEngineState('off');
    }
  }

  stopEngine(): void {
    this.engineToken += 1;
    const start = this.elements.get('engineStart');
    if (start) {
      start.onended = null;
      this.cancelFade(start);
      start.pause();
      start.currentTime = 0;
    }
    const idle = this.elements.get('engineIdle');
    if (idle) {
      this.fadeTo(idle, 0, 460, () => {
        idle.pause();
        idle.currentTime = 0;
      });
    }
    useConfiguratorStore.getState().setEngineState('off');
  }

  stopAll(fade = false): void {
    this.engineToken += 1;
    const start = this.elements.get('engineStart');
    if (start) start.onended = null;
    this.elements.forEach((audio, asset) => {
      this.cancelFade(audio);
      const shouldFade = fade && (asset === 'engineIdle' || asset === 'ambience') && !audio.paused;
      if (shouldFade) {
        this.fadeTo(audio, 0, 420, () => {
          audio.pause();
          audio.currentTime = 0;
        });
        return;
      }
      audio.pause();
      audio.currentTime = 0;
    });
    useConfiguratorStore.getState().setEngineState('off');
  }
}

export const carAudioController = new CarAudioController();
