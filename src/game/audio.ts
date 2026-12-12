import { buildNarrationKey, getNarrationCatalog } from './narrationCatalog';
import {
  clearOfflineMusic,
  getIndexedDbAudioUrl,
  getOfflineMusicUrl,
  getStaticBundleAudioUrl,
  hasOfflineAudio,
  saveOfflineAudioBase64,
  saveOfflineMusicBase64,
} from './offlineAudioStore';
import { SPEAKER_LABELS } from './story';
import { getLanguage, getLocalizedSpeakerLabel } from '../i18n';
import type { GameSettings, SpeakerRole, SubtitleState } from './types';

type SubtitleListener = (sub: SubtitleState) => void;

interface QueuedNarration {
  text: string;
  speaker: SpeakerRole;
  priority?: boolean;
  targetDurationMs?: number;
  enqueuedAt: number;
  syncToken?: number;
}

export interface NarrationSayOptions {
  targetDurationMs?: number;
  interrupt?: boolean;
  syncToken?: number;
}

export interface NarrationSyncCallbacks {
  onPrepared?: (syncToken: number) => void;
  onAudioStart?: (info: {
    syncToken: number;
    startedAt: number;
    durationMs: number;
    latencyCompensationMs: number;
  }) => void;
  onProgress?: (info: {
    syncToken: number;
    progress: number;
    elapsedMs: number;
    durationMs: number;
  }) => void;
  onComplete?: (syncToken: number, completedNaturally: boolean) => void;
}

const SPEAKER_VOICE_PROFILES: Record<
  SpeakerRole,
  { gender: 'male' | 'female'; pitch: number; rate: number; seed: number }
> = {
  narrator: { gender: 'female', pitch: 1.02, rate: 0.98, seed: 0 },
  arsham: { gender: 'male', pitch: 0.76, rate: 0.88, seed: 1 },
  simorgh: { gender: 'female', pitch: 1.15, rate: 0.91, seed: 2 },
  gordafarid: { gender: 'female', pitch: 1.07, rate: 1.05, seed: 3 },
  mehrnaz: { gender: 'female', pitch: 1.12, rate: 0.94, seed: 4 },
  mobed: { gender: 'male', pitch: 0.84, rate: 0.89, seed: 5 },
  qaren: { gender: 'male', pitch: 0.81, rate: 1.01, seed: 6 },
  div: { gender: 'male', pitch: 0.62, rate: 0.85, seed: 7 },
  haman: { gender: 'male', pitch: 0.56, rate: 0.83, seed: 8 },
  aqrab: { gender: 'male', pitch: 0.72, rate: 0.94, seed: 11 },
  bahman: { gender: 'male', pitch: 0.54, rate: 0.8, seed: 12 },
  zahhak: { gender: 'male', pitch: 0.69, rate: 0.96, seed: 9 },
  sepahbod: { gender: 'male', pitch: 0.66, rate: 0.9, seed: 13 },
  ahriman: { gender: 'male', pitch: 0.58, rate: 0.78, seed: 10 },
};

const SPEAKER_VOICE_PROFILES_EN: Record<
  SpeakerRole,
  { gender: 'male' | 'female'; pitch: number; rate: number; seed: number }
> = {
  narrator: { gender: 'female', pitch: 1.0, rate: 0.96, seed: 0 },
  arsham: { gender: 'male', pitch: 0.82, rate: 0.93, seed: 1 },
  simorgh: { gender: 'female', pitch: 1.24, rate: 0.90, seed: 2 },
  gordafarid: { gender: 'female', pitch: 1.09, rate: 1.06, seed: 3 },
  mehrnaz: { gender: 'female', pitch: 1.16, rate: 0.92, seed: 4 },
  mobed: { gender: 'male', pitch: 0.90, rate: 0.85, seed: 5 },
  qaren: { gender: 'male', pitch: 0.72, rate: 1.01, seed: 6 },
  div: { gender: 'male', pitch: 0.54, rate: 0.82, seed: 7 },
  haman: { gender: 'male', pitch: 0.63, rate: 0.88, seed: 8 },
  aqrab: { gender: 'male', pitch: 0.77, rate: 0.98, seed: 9 },
  bahman: { gender: 'male', pitch: 0.49, rate: 0.78, seed: 10 },
  zahhak: { gender: 'male', pitch: 0.95, rate: 1.03, seed: 11 },
  sepahbod: { gender: 'male', pitch: 0.68, rate: 0.94, seed: 12 },
  ahriman: { gender: 'male', pitch: 0.46, rate: 0.75, seed: 13 },
};

class SoundAndNarrationManager {
  private au: AudioContext | null = null;
  private mg: GainNode | null = null;
  private sg: GainNode | null = null;
  private nb: AudioBuffer | null = null;
  private miv: number | null = null;
  private mNext = 0;
  private mStep = 0;
  private mMode: '' | 'intro' | 'game' | 'boss' | 'ending' = '';
  private currentTheme = 0;
  private combatTarget = 0;
  private combatSmooth = 0;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientStarted = false;
  private muted = false;

  // Generated / bundled epic Persian Daf & Ney background track state
  private epicTrackEl: HTMLAudioElement | null = null;
  private epicTrackUrls: Partial<Record<'epic' | 'boss', string>> = {};
  private activeTrackVariant: 'epic' | 'boss' | null = null;
  private musicStatusChecked = false;
  private musicGenBusy = false;
  private musicGenError = '';
  private musicListeners = new Set<() => void>();

  private settings: GameSettings | null = null;
  private subtitleListeners = new Set<SubtitleListener>();

  // Narration state
  private queue: QueuedNarration[] = [];
  private isSpeaking = false;
  private speechGen = 0;
  private lastSpokenText = '';
  private lastSpokenTime = 0;
  private audioCache = new Map<string, string>();
  private inflightLocal = new Map<string, Promise<string | null>>();
  private inflightFetch = new Map<string, Promise<string | null>>();
  private activeAudioEl: HTMLAudioElement | null = null;
  private subtitleTimer: number | null = null;
  private subtitleQueue: QueuedNarration[] = [];
  private fallbackTimer: number | null = null;
  private fallbackResolve: (() => void) | null = null;
  private speechProgressTimer: number | null = null;
  private voicesLoadedOnce = false;
  private browserSpeechBroken = false;
  private aiBlocked: { code: SubtitleState['errorCode']; message: string; until: number } | null = null;
  private activeSpeechText = '';
  private visibilityBound = false;
  private syncTokenCounter = 0;
  private activeSync: { token: number; callbacks: NarrationSyncCallbacks } | null = null;
  private currentSubtitle: SubtitleState = {
    text: '',
    speaker: 'narrator',
    speakerLabel: '',
    isSpeaking: false,
  };

  private stripLeadingSpeakerName(rawText: string, speaker: SpeakerRole): string {
    const trimmed = rawText.trim();
    if (!trimmed || speaker === 'narrator') return trimmed;
    const candidates = [
      SPEAKER_LABELS[speaker],
      getLocalizedSpeakerLabel(speaker, 'fa'),
      getLocalizedSpeakerLabel(speaker, 'en'),
    ]
      .filter(Boolean)
      .map((name) => name.trim());
    // Also include short first-title tokens like 'سپهبد تاریک', 'Zahhak', 'Scorpion King', 'Bahman-Div'
    const shortAliases: string[] = [];
    for (const full of candidates) {
      const words = full.split(/\s+/);
      if (words.length >= 2) {
        shortAliases.push(words.slice(0, 2).join(' '));
      }
      if (words.length >= 1 && words[0].length >= 5) {
        shortAliases.push(words[0]);
      }
    }
    const allLabels = Array.from(new Set([...candidates, ...shortAliases]));
    for (const label of allLabels) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = trimmed.match(new RegExp(`^${escaped}\\s*[:：]\\s*(.+)$`, 's'));
      if (m && m[1]) {
        let inner = m[1].trim();
        if (
          (inner.startsWith('«') && inner.endsWith('»')) ||
          (inner.startsWith('"') && inner.endsWith('"')) ||
          (inner.startsWith('“') && inner.endsWith('”'))
        ) {
          inner = inner.slice(1, -1).trim();
        }
        return inner || trimmed;
      }
    }
    return trimmed;
  }

  private setBoundedAudioCache(key: string, url: string): void {
    if (this.audioCache.has(key)) {
      this.audioCache.delete(key);
    }
    this.audioCache.set(key, url);
    while (this.audioCache.size > 36) {
      const oldestKey = this.audioCache.keys().next().value as string | undefined;
      if (!oldestKey) break;
      const oldUrl = this.audioCache.get(oldestKey);
      this.audioCache.delete(oldestKey);
      if (oldUrl && oldUrl.startsWith('blob:') && this.activeAudioEl?.src !== oldUrl) {
        try {
          URL.revokeObjectURL(oldUrl);
        } catch {
          // ignore
        }
      }
    }
  }

  public bindSettings(settings: GameSettings): void {
    const prevMode = this.settings?.narrMode;
    const prevLang = this.settings?.lang;
    const prevSpeed = this.getNarrSpeed();
    this.settings = settings;
    if (prevLang && settings.lang && prevLang !== settings.lang) {
      this.browserSpeechBroken = false;
    }
    const nextSpeed = this.getNarrSpeed();
    const musicVol = this.getMusicVol();
    const sfxVol = this.getSfxVol();
    if (this.mg) {
      this.mg.gain.setTargetAtTime(
        (this.isSpeaking ? 0.16 : 0.45) * musicVol,
        this.au?.currentTime ?? 0,
        0.16
      );
    }
    if (this.sg) {
      this.sg.gain.setTargetAtTime(0.7 * sfxVol, this.au?.currentTime ?? 0, 0.12);
    }
    this.syncEpicTrackPlayback();
    if (nextSpeed !== prevSpeed && this.activeAudioEl && Number.isFinite(this.activeAudioEl.duration) && this.activeAudioEl.duration > 0) {
      try {
        this.activeAudioEl.playbackRate = nextSpeed;
        const effectiveMs = Math.round((this.activeAudioEl.duration * 1000) / nextSpeed);
        const progress = Math.max(0, Math.min(1, this.activeAudioEl.currentTime / this.activeAudioEl.duration));
        this.emitSubtitle({
          ...this.currentSubtitle,
          durationMs: effectiveMs,
          startedAt: performance.now() - effectiveMs * progress,
          progress,
        });
      } catch {
        // ignore
      }
    }
    if (prevMode === 'ai' && settings.narrMode !== 'ai' && this.currentSubtitle.errorMessage) {
      this.emitSubtitle({
        ...this.currentSubtitle,
        errorMessage: undefined,
        errorCode: undefined,
      });
    }
  }

  private getNarrSpeed(): number {
    const raw = this.settings?.narrSpeed ?? 1.15;
    if (!Number.isFinite(raw)) return 1.15;
    return Math.max(0.75, Math.min(1.45, raw));
  }

  private getMusicVol(): number {
    if (this.muted || this.settings?.music === 0) return 0;
    const raw = this.settings?.musicVol ?? 1;
    return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 1;
  }

  private getSfxVol(): number {
    if (this.muted || this.settings?.sfx === 0) return 0;
    const raw = this.settings?.sfxVol ?? 1;
    return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 1;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): boolean {
    this.muted = muted;
    if (this.au) {
      const now = this.au.currentTime;
      if (this.mg) {
        this.mg.gain.setTargetAtTime(
          (this.isSpeaking ? 0.16 : 0.45) * this.getMusicVol(),
          now,
          0.08
        );
      }
      if (this.sg) {
        this.sg.gain.setTargetAtTime(0.7 * this.getSfxVol(), now, 0.08);
      }
      this.updateAmbientWind();
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.muted = muted;
    }
    this.syncEpicTrackPlayback();
    if (muted && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    return this.muted;
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  public computeSyncedDurationMs(text: string, speed = this.getNarrSpeed(), targetDurationMs?: number): number {
    if (typeof targetDurationMs === 'number' && Number.isFinite(targetDurationMs) && targetDurationMs > 0) {
      return Math.round(targetDurationMs);
    }
    const clampedSpeed = Math.max(0.75, Math.min(1.45, speed));
    const activeLang = this.settings?.lang ?? getLanguage();
    const msPerChar = activeLang === 'en' ? 68 : 98;
    const padMs = activeLang === 'en' ? 650 : 900;
    const baseMs = Math.min(24000, Math.max(3600, Math.round(text.length * msPerChar + padMs)));
    return Math.max(2200, Math.round(baseMs / clampedSpeed));
  }

  private getVisibleAiError(): { code: SubtitleState['errorCode']; message: string } | null {
    if (this.settings?.narrMode !== 'ai' || !this.aiBlocked) return null;
    return { code: this.aiBlocked.code, message: this.aiBlocked.message };
  }

  public onSubtitle(fn: SubtitleListener): () => void {
    this.subtitleListeners.add(fn);
    fn(this.currentSubtitle);
    return () => this.subtitleListeners.delete(fn);
  }

  public getCurrentSubtitle(): SubtitleState {
    return this.currentSubtitle;
  }

  public getPlaybackSyncState(): {
    text: string;
    isSpeaking: boolean;
    isLoading: boolean;
    progress: number;
    durationMs: number;
    startedAt: number;
  } {
    const sub = this.currentSubtitle;
    let progress = sub.progress ?? 0;
    if (this.activeAudioEl && Number.isFinite(this.activeAudioEl.duration) && this.activeAudioEl.duration > 0) {
      progress = Math.max(progress, Math.min(1, this.activeAudioEl.currentTime / this.activeAudioEl.duration));
    }
    return {
      text: this.activeSpeechText || sub.text,
      isSpeaking: Boolean(this.isSpeaking && (sub.isSpeaking || this.activeAudioEl)),
      isLoading: Boolean(sub.isLoading),
      progress,
      durationMs: sub.durationMs ?? 0,
      startedAt: sub.startedAt ?? 0,
    };
  }

  private emitSubtitle(sub: SubtitleState): void {
    this.currentSubtitle = sub;
    this.subtitleListeners.forEach((fn) => fn(sub));
  }

  public initAudio(): void {
    if (!this.au) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.au = new AudioCtx();
        this.mg = this.au.createGain();
        this.mg.gain.value = 0.45 * this.getMusicVol();
        this.mg.connect(this.au.destination);

        this.sg = this.au.createGain();
        this.sg.gain.value = 0.7 * this.getSfxVol();
        this.sg.connect(this.au.destination);

        const buf = this.au.createBuffer(1, this.au.sampleRate, this.au.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        this.nb = buf;
        this.ensureAmbientLoop();
      } catch {
        this.au = null;
      }
    }
    if (this.au && this.au.state === 'suspended') {
      void this.au.resume();
    }
    this.updateAmbientWind();
    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (!this.au) return;
        if (document.hidden) {
          if (this.epicTrackEl && !this.epicTrackEl.paused) {
            this.epicTrackEl.pause();
          }
        } else {
          this.mNext = this.au.currentTime + 0.08;
          if (this.au.state === 'suspended') {
            void this.au.resume();
          }
          this.syncEpicTrackPlayback();
        }
      });
    }
    void this.hydrateEpicMusicTracks();
    void this.waitForVoices();
  }

  private ensureAmbientLoop(): void {
    if (!this.au || !this.nb || this.ambientStarted) return;
    try {
      const src = this.au.createBufferSource();
      src.buffer = this.nb;
      src.loop = true;
      const filter = this.au.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.4;
      const gain = this.au.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.au.destination);
      src.start();
      this.ambientFilter = filter;
      this.ambientGain = gain;
      this.ambientStarted = true;
    } catch {
      // ignore
    }
  }

  private updateAmbientWind(): void {
    if (!this.au || !this.ambientGain || !this.ambientFilter) return;
    const active = Boolean(this.mMode && this.mMode !== 'intro' && !this.muted && this.getSfxVol() > 0);
    const freqMap: Record<number, number> = {
      0: 260, // Persepolis breeze
      1: 540, // Alborz blizzard howl
      2: 310, // Hyrcanian forest rustle
      3: 640, // Lut desert sand wind
      4: 410, // Damavand / Qaf high peak wind
      5: 290, // Alamut / Pasargadae night draft
      6: 460, // Qaf / Ecbatana ether wind
    };
    const volMap: Record<number, number> = {
      0: 0.025,
      1: 0.068,
      2: 0.036,
      3: 0.072,
      4: 0.055,
      5: 0.04,
      6: 0.052,
    };
    const th = this.currentTheme ?? 0;
    const targetFreq = freqMap[th] ?? 320;
    const targetVol = active ? (volMap[th] ?? 0.035) * this.getSfxVol() : 0;
    const now = this.au.currentTime;
    this.ambientFilter.frequency.setTargetAtTime(targetFreq, now, 0.35);
    this.ambientGain.gain.setTargetAtTime(targetVol, now, 0.25);
  }

  public setTheme(th: number): void {
    this.currentTheme = th;
    this.updateAmbientWind();
  }

  private notifyMusicState(): void {
    this.musicListeners.forEach((fn) => fn());
  }

  public onEpicMusicState(listener: () => void): () => void {
    this.musicListeners.add(listener);
    void this.hydrateEpicMusicTracks();
    return () => this.musicListeners.delete(listener);
  }

  public getEpicMusicState(): {
    hasEpicTrack: boolean;
    hasBossTrack: boolean;
    isPlayingTrack: boolean;
    busy: boolean;
    error: string;
  } {
    return {
      hasEpicTrack: Boolean(this.epicTrackUrls.epic),
      hasBossTrack: Boolean(this.epicTrackUrls.boss),
      isPlayingTrack: this.isTrackActivelyPlaying(),
      busy: this.musicGenBusy,
      error: this.musicGenError,
    };
  }

  private isTrackActivelyPlaying(): boolean {
    if (!this.settings?.music || this.muted || !this.mMode) return false;
    if (this.settings.musicSource === 'synth') return false;
    return Boolean(this.epicTrackEl && !this.epicTrackEl.paused && this.epicTrackUrls[this.activeTrackVariant ?? 'epic']);
  }

  private async hydrateEpicMusicTracks(): Promise<void> {
    if (this.musicStatusChecked || typeof window === 'undefined') return;
    this.musicStatusChecked = true;
    try {
      const [idbEpic, idbBoss] = await Promise.all([
        getOfflineMusicUrl('epic'),
        getOfflineMusicUrl('boss'),
      ]);
      if (idbEpic) this.epicTrackUrls.epic = idbEpic;
      if (idbBoss) this.epicTrackUrls.boss = idbBoss;

      if (!this.epicTrackUrls.epic) {
        try {
          const statusRes = await fetch('/api/music/status');
          if (statusRes.ok) {
            const st = (await statusRes.json()) as {
              hasBundle?: boolean;
              hasCachedEpic?: boolean;
              hasCachedBoss?: boolean;
            };
            if (st.hasBundle || st.hasCachedEpic) {
              this.epicTrackUrls.epic = '/api/music/epic?variant=epic';
            }
            if (st.hasCachedBoss) {
              this.epicTrackUrls.boss = '/api/music/epic?variant=boss';
            }
          }
        } catch {
          // ignore if offline
        }
      }
      this.syncEpicTrackPlayback();
      this.notifyMusicState();
    } catch {
      // ignore
    }
  }

  public async generateEpicMusicWithLyria(
    variant: 'epic' | 'boss' = 'epic',
    force = false
  ): Promise<{ ok: boolean; error?: string; notes?: string }> {
    const isEn = (this.settings?.lang ?? getLanguage()) === 'en';
    if (this.musicGenBusy) {
      return {
        ok: false,
        error: isEn ? 'Music generation is already in progress.' : 'تولید موسیقی در حال انجام است.',
      };
    }
    this.musicGenBusy = true;
    this.musicGenError = '';
    this.notifyMusicState();

    try {
      const res = await fetch('/api/music/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variant, force }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioBase64?: string;
        mimeType?: string;
        notes?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        const msg =
          data.error ||
          (isEn
            ? 'Failed to generate music track with Lyria.'
            : 'تولید قطعه موسیقی با مدل Lyria ناموفق بود.');
        this.musicGenError = msg;
        return { ok: false, error: msg };
      }

      const prevUrl = this.epicTrackUrls[variant];
      if (prevUrl && prevUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(prevUrl);
        } catch {
          // ignore
        }
      }

      const objectUrl = await saveOfflineMusicBase64(
        variant,
        data.audioBase64,
        data.mimeType || 'audio/mpeg',
        data.notes || ''
      );
      this.epicTrackUrls[variant] = objectUrl;
      this.musicGenError = '';
      this.syncEpicTrackPlayback(true);
      return { ok: true, notes: data.notes };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? 'Error connecting to server for music generation.'
            : 'خطا در برقراری ارتباط با سرور برای تولید موسیقی.';
      this.musicGenError = msg;
      return { ok: false, error: msg };
    } finally {
      this.musicGenBusy = false;
      this.notifyMusicState();
    }
  }

  public async removeGeneratedEpicMusic(): Promise<void> {
    if (this.epicTrackEl) {
      this.epicTrackEl.pause();
      this.epicTrackEl.src = '';
      this.epicTrackEl = null;
    }
    for (const k of ['epic', 'boss'] as const) {
      const u = this.epicTrackUrls[k];
      if (u && u.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      }
      delete this.epicTrackUrls[k];
    }
    this.activeTrackVariant = null;
    this.musicGenError = '';
    await clearOfflineMusic();
    this.syncEpicTrackPlayback();
    this.notifyMusicState();
  }

  private syncEpicTrackPlayback(forceReload = false): void {
    const musicVol = this.getMusicVol();
    const shouldPlayTrack =
      Boolean(this.settings?.music) &&
      !this.muted &&
      Boolean(this.mMode) &&
      this.settings?.musicSource !== 'synth';

    const desiredVariant: 'epic' | 'boss' | null =
      this.mMode === 'boss' && this.epicTrackUrls.boss
        ? 'boss'
        : this.epicTrackUrls.epic
          ? 'epic'
          : this.epicTrackUrls.boss
            ? 'boss'
            : null;

    if (!shouldPlayTrack || !desiredVariant || !this.epicTrackUrls[desiredVariant]) {
      if (this.epicTrackEl && !this.epicTrackEl.paused) {
        this.epicTrackEl.pause();
      }
      return;
    }

    const targetUrl = this.epicTrackUrls[desiredVariant]!;
    if (!this.epicTrackEl) {
      this.epicTrackEl = new Audio();
      this.epicTrackEl.loop = true;
      this.epicTrackEl.preload = 'auto';
    }

    if (forceReload || this.activeTrackVariant !== desiredVariant || this.epicTrackEl.src !== targetUrl) {
      this.activeTrackVariant = desiredVariant;
      this.epicTrackEl.src = targetUrl;
      this.epicTrackEl.loop = true;
    }

    this.epicTrackEl.muted = this.muted;
    this.epicTrackEl.volume = Math.max(
      0,
      Math.min(1, (this.isSpeaking ? 0.16 : 0.62) * musicVol)
    );

    if (this.epicTrackEl.paused) {
      void this.epicTrackEl.play().catch(() => {
        // Autoplay blocked until next user gesture; procedural synth continues seamlessly
      });
    }
  }

  public musicOn(): void {
    void this.hydrateEpicMusicTracks();
    this.syncEpicTrackPlayback();
    if (!this.au || this.miv !== null) return;
    this.mNext = this.au.currentTime + 0.1;
    this.mStep = 0;
    this.miv = window.setInterval(() => this.musicTick(), 70);
  }

  public musicMode(mode: '' | 'intro' | 'game' | 'boss' | 'ending'): void {
    this.mMode = mode;
    if (mode === 'boss') {
      this.combatTarget = 1;
    } else if (mode === 'ending') {
      this.combatTarget = 0.22;
    } else if (mode === 'intro' || mode === '') {
      this.combatTarget = 0;
    }
    this.updateAmbientWind();
    this.syncEpicTrackPlayback();
  }

  public setCombatIntensity(inCombat: boolean, intensity: number): void {
    if (this.mMode === 'boss') {
      this.combatTarget = 1;
      return;
    }
    const clamped = inCombat ? Math.max(0.28, Math.min(1, intensity)) : Math.max(0, Math.min(0.2, intensity));
    this.combatTarget = clamped;
  }

  private duckMusic(ducked: boolean): void {
    const vol = this.getMusicVol();
    if (this.epicTrackEl) {
      this.epicTrackEl.volume = Math.max(0, Math.min(1, (ducked ? 0.16 : 0.62) * vol));
    }
    if (!this.au || !this.mg) return;
    try {
      this.mg.gain.setTargetAtTime((ducked ? 0.16 : 0.45) * vol, this.au.currentTime, 0.18);
    } catch {
      // ignore
    }
  }

  private musicTick(): void {
    if (this.isTrackActivelyPlaying()) {
      if (this.au) this.mNext = this.au.currentTime + 0.15;
      return;
    }
    if (!this.au || this.au.state !== 'running') return;
    if (!this.settings?.music || !this.mMode) {
      this.mNext = this.au.currentTime + 0.1;
      return;
    }
    // Smoothly morph combat intensity so tempo and instrument layers transition organically
    const rate = this.combatTarget > this.combatSmooth ? 0.11 : 0.045;
    this.combatSmooth += (this.combatTarget - this.combatSmooth) * rate;
    if (Math.abs(this.combatTarget - this.combatSmooth) < 0.004) {
      this.combatSmooth = this.combatTarget;
    }

    const intensity =
      this.mMode === 'boss'
        ? 1
        : this.mMode === 'intro'
          ? 0
          : this.mMode === 'ending'
            ? 0.24
            : this.combatSmooth;
    const bpm =
      this.mMode === 'boss'
        ? 136
        : this.mMode === 'intro'
          ? 74
          : this.mMode === 'ending'
            ? 84
            : Math.round(80 + intensity * 46); // Calm 80 BPM -> Intense combat 126 BPM
    const dur = 60 / bpm / 2;
    if (typeof document !== 'undefined' && document.hidden) {
      this.mNext = this.au.currentTime + 0.12;
      return;
    }
    if (this.mNext < this.au.currentTime - 0.18) {
      this.mNext = this.au.currentTime + 0.05;
    }
    let scheduledSteps = 0;
    while (this.mNext < this.au.currentTime + 0.3 && scheduledSteps < 3) {
      this.playStep(this.mNext, this.mStep++, dur, intensity);
      this.mNext += dur;
      scheduledSteps++;
    }
  }

  private playStep(t: number, s: number, dur: number, intensity: number): void {
    if (!this.au || !this.mg) return;
    const th = this.currentTheme || 0;
    const roots = [146.8, 164.8, 138.6, 110, 98, 174.6, 196];
    const root = roots[th % roots.length];
    const sc = th === 2 || th === 4 ? [0, 1, 4, 5, 7, 8, 10] : [0, 2, 3, 5, 7, 8, 10];
    const b = this.mMode === 'boss';
    const isIntro = this.mMode === 'intro';
    const fight = b ? 1 : intensity; // 0 = serene calm, 0.3..1 = rising combat
    const pos = s % 16;
    const bar = Math.floor(s / 16);

    const f = (d: number, o = 0) =>
      root * Math.pow(2, (sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7) + 12 * o) / 12);

    const tn = (ty: OscillatorType, fr: number, d: number, v: number, at = 0.01, lpFreq = 0) => {
      if (!this.au || !this.mg || v <= 0.002) return;
      const o = this.au.createOscillator();
      const g = this.au.createGain();
      o.type = ty;
      o.frequency.setValueAtTime(fr, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + at);
      g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(at + 0.03, d));
      if (lpFreq > 0) {
        const fl = this.au.createBiquadFilter();
        fl.type = 'lowpass';
        fl.frequency.value = lpFreq;
        o.connect(fl);
        fl.connect(g);
      } else {
        o.connect(g);
      }
      g.connect(this.mg);
      o.start(t);
      o.stop(t + d + 0.06);
    };

    // Authentic Persian Daf frame drum (Tom center bass + Bak rim slap + Zang brass ring jingles)
    const playDaf = (stroke: 'tom' | 'bak' | 'zang', vol: number) => {
      if (!this.au || !this.mg || vol <= 0.002) return;
      if (stroke === 'tom') {
        const body = this.au.createOscillator();
        const bodyGain = this.au.createGain();
        const lp = this.au.createBiquadFilter();
        body.type = 'sine';
        body.frequency.setValueAtTime(126, t);
        body.frequency.exponentialRampToValueAtTime(48, t + 0.22);
        lp.type = 'lowpass';
        lp.frequency.value = 340;
        bodyGain.gain.setValueAtTime(0.001, t);
        bodyGain.gain.linearRampToValueAtTime(vol, t + 0.008);
        bodyGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
        body.connect(lp);
        lp.connect(bodyGain);
        bodyGain.connect(this.mg);
        body.start(t);
        body.stop(t + 0.36);
      } else if (stroke === 'bak') {
        const rim = this.au.createOscillator();
        const rimGain = this.au.createGain();
        rim.type = 'triangle';
        rim.frequency.setValueAtTime(285, t);
        rim.frequency.exponentialRampToValueAtTime(140, t + 0.075);
        rimGain.gain.setValueAtTime(0.001, t);
        rimGain.gain.linearRampToValueAtTime(vol * 0.72, t + 0.004);
        rimGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
        rim.connect(rimGain);
        rimGain.connect(this.mg);
        rim.start(t);
        rim.stop(t + 0.13);
      }
      // Brass Daf ring jingle ('zang') shimmer
      if (this.nb) {
        const src = this.au.createBufferSource();
        const bp = this.au.createBiquadFilter();
        const zg = this.au.createGain();
        src.buffer = this.nb;
        bp.type = 'bandpass';
        bp.frequency.value = stroke === 'tom' ? 5600 : stroke === 'bak' ? 6900 : 7600;
        bp.Q.value = stroke === 'zang' ? 2.8 : 1.9;
        const zVol =
          stroke === 'zang' ? vol * 0.45 : stroke === 'bak' ? vol * 0.32 : vol * 0.12;
        const zDur = stroke === 'zang' ? 0.085 : 0.065;
        zg.gain.setValueAtTime(0.0005, t);
        zg.gain.linearRampToValueAtTime(zVol, t + 0.004);
        zg.gain.exponentialRampToValueAtTime(0.0005, t + zDur);
        src.connect(bp);
        bp.connect(zg);
        zg.connect(this.mg);
        src.start(t);
        src.stop(t + zDur + 0.02);
      }
    };

    // Authentic Persian Ney reed flute (pitch-entry scoop + breathy reed air + warm vibrato)
    const playNey = (fr: number, d: number, vol: number) => {
      if (!this.au || !this.mg || vol <= 0.002) return;
      const lp = this.au.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = Math.min(2400, fr * 3.6);
      const env = this.au.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vol, t + Math.min(0.16, d * 0.28));
      env.gain.setValueAtTime(vol * 0.88, t + Math.max(0.18, d * 0.72));
      env.gain.exponentialRampToValueAtTime(0.0008, t + d);
      lp.connect(env);
      env.connect(this.mg);

      const core = this.au.createOscillator();
      core.type = 'sine';
      core.frequency.setValueAtTime(fr * 0.96, t);
      core.frequency.exponentialRampToValueAtTime(fr, t + 0.065);

      const over = this.au.createOscillator();
      const overGain = this.au.createGain();
      over.type = 'triangle';
      over.frequency.setValueAtTime(fr * 2, t);
      overGain.gain.value = 0.16;

      // Subtle reed vibrato
      const lfo = this.au.createOscillator();
      const lfoGain = this.au.createGain();
      lfo.frequency.value = 5.3;
      lfoGain.gain.value = fr * 0.007;
      lfo.connect(lfoGain);
      lfoGain.connect(core.frequency);

      core.connect(lp);
      over.connect(overGain);
      overGain.connect(lp);
      core.start(t);
      over.start(t);
      lfo.start(t);
      core.stop(t + d + 0.06);
      over.stop(t + d + 0.06);
      lfo.stop(t + d + 0.06);

      // Breathy Ney air-column texture
      if (this.nb) {
        const air = this.au.createBufferSource();
        const bp = this.au.createBiquadFilter();
        const ag = this.au.createGain();
        air.buffer = this.nb;
        bp.type = 'bandpass';
        bp.frequency.value = Math.min(4200, fr * 2.15);
        bp.Q.value = 4.2;
        ag.gain.setValueAtTime(0.0001, t);
        ag.gain.linearRampToValueAtTime(vol * 0.24, t + 0.09);
        ag.gain.exponentialRampToValueAtTime(0.0004, t + d * 0.92);
        air.connect(bp);
        bp.connect(ag);
        ag.connect(this.mg);
        air.start(t);
        air.stop(t + d + 0.04);
      }
    };

    // Layer 1: Tanbur / Drone pad (warm low-cut in calm, fuller harmonic drive in combat)
    if (pos === 0) {
      const fl = this.au.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = 280 + fight * 440;
      const g = this.au.createGain();
      const D = dur * 16;
      const padVol = 0.075 + fight * 0.085;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(padVol, t + (fight > 0.5 ? 0.35 : 0.75));
      g.gain.linearRampToValueAtTime(0.0001, t + D);
      fl.connect(g);
      g.connect(this.mg);
      for (const k of [0.5, 0.75, 1]) {
        const o = this.au.createOscillator();
        o.type = fight > 0.4 ? 'sawtooth' : 'triangle';
        o.frequency.value = root * k;
        o.detune.value = (Math.random() - 0.5) * 8;
        o.connect(fl);
        o.start(t);
        o.stop(t + D + 0.1);
      }
    }

    // Layer 2: Epic Persian Daf Frame Drum Percussion (6/8 heroic pulse + Zang shimmer)
    if (isIntro) {
      if (pos === 0) playDaf('tom', 0.18);
      if (pos === 10) playDaf('bak', 0.1);
    } else if (fight < 0.26) {
      // Atmospheric exploration Daf cadence
      if (pos === 0 || pos === 8) playDaf('tom', 0.22);
      if (pos === 4 || pos === 12) playDaf('bak', 0.13);
      if (pos === 6 || pos === 14) playDaf('zang', 0.09);
    } else {
      const drumDrive = Math.min(1, (fight - 0.2) / 0.8);
      if (pos === 0 || pos === 6 || pos === 10 || ((fight > 0.65 || b) && pos === 12)) {
        playDaf('tom', 0.28 + drumDrive * (b ? 0.42 : 0.3));
      }
      if (pos === 4 || pos === 8 || pos === 14 || ((fight > 0.55 || b) && pos === 2)) {
        playDaf('bak', 0.18 + drumDrive * 0.22);
      }
      if (pos % 2 === 1 && (fight > 0.42 || b)) {
        playDaf('zang', 0.07 + drumDrive * 0.11);
      }
    }

    // Layer 3: Melodic Voices (Santur shimmer + Expressive Ney flute + Combat Tar)
    const sh = bar % 4 === 3 ? 2 : bar % 4 === 2 ? -1 : 0;
    const calmPat = [0, 2, 4, 6, 4, 2, 1, 2, 0, 4, 5, 4, 2, 1, 2, 0];
    const combatPat = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 7, 5, 4, 2];

    if (fight < 0.38) {
      if (pos % 4 === 0 || (pos === 6 && bar % 2 === 0) || (pos === 14 && bar % 2 === 1)) {
        const noteFreq = f(calmPat[pos] + sh, 0);
        tn('triangle', noteFreq, dur * 2.4, 0.1, 0.022, 1500);
        tn('sine', noteFreq * 2, dur * 1.4, 0.03, 0.028);
      }
      if (pos === 0 || pos === 8 || (pos === 12 && bar % 2 === 1)) {
        const neyDeg = pos === 0 ? 4 + sh : pos === 8 ? 2 + sh : 5 + sh;
        playNey(f(neyDeg, 0), dur * (pos === 8 ? 3.8 : 5.6), 0.125);
      }
    } else {
      const combatGain = Math.min(1, (fight - 0.3) / 0.7);
      const oct = b || (fight > 0.72 && pos >= 8) ? 1 : 0;
      if (pos % 2 === 0 || fight > 0.65 || b) {
        const noteFreq = f(combatPat[pos] + sh, oct);
        tn('triangle', noteFreq, b ? 0.3 : 0.45, 0.11 + combatGain * 0.07, 0.008, 2200);
      }
      if (pos % 2 === 0) {
        const bassDegree = pos >= 8 && pos < 12 ? 3 : pos >= 12 ? 4 : 0;
        tn('sawtooth', f(bassDegree, -1), dur * 1.15, 0.045 + combatGain * 0.06, 0.008, 460 + combatGain * 340);
      }
      // Heroic high Ney call soaring above the Daf war rhythm
      if (pos === 0 || pos === 6 || pos === 12) {
        playNey(f(pos === 12 ? 5 + sh : pos === 6 ? 4 + sh : 2 + sh, 1), dur * 3.4, 0.085 + combatGain * 0.045);
      }
    }
  }

  public sfx(name: string): void {
    if (this.muted || !this.settings?.sfx || !this.au || !this.sg || this.au.state !== 'running') return;
    const t = this.au.currentTime;
    const au = this.au;
    const sg = this.sg;
    const nb = this.nb;

    const jit = 0.94 + Math.random() * 0.12;
    const tn = (
      ty: OscillatorType,
      f0: number,
      f1: number,
      d: number,
      v: number,
      dl = 0,
      lpFreq?: number
    ) => {
      const o = au.createOscillator();
      const g = au.createGain();
      const s = t + dl;
      o.type = ty;
      o.frequency.setValueAtTime(f0 * jit, s);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * jit), s + d);
      g.gain.setValueAtTime(0.0005, s);
      g.gain.linearRampToValueAtTime(Math.max(0.0008, v), s + Math.min(0.007, d * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0008, s + d);
      if (lpFreq) {
        const lp = au.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(lpFreq, s);
        lp.Q.setValueAtTime(0.85, s);
        o.connect(lp);
        lp.connect(g);
      } else {
        o.connect(g);
      }
      g.connect(sg);
      o.start(s);
      o.stop(s + d + 0.05);
    };

    const nz = (ty: BiquadFilterType, f0: number, f1: number, d: number, v: number, q = 1.0, dl = 0) => {
      if (!nb) return;
      const s = au.createBufferSource();
      const f = au.createBiquadFilter();
      const g = au.createGain();
      const st = t + dl;
      s.buffer = nb;
      f.type = ty;
      f.Q.setValueAtTime(q, st);
      f.frequency.setValueAtTime(f0 * jit, st);
      f.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * jit), st + d);
      g.gain.setValueAtTime(Math.max(0.0005, v), st);
      g.gain.exponentialRampToValueAtTime(0.0008, st + d);
      s.connect(f);
      f.connect(g);
      g.connect(sg);
      s.start(st);
      s.stop(st + d + 0.05);
    };

    switch (name) {
      case 'swing':
      case 'sword_swing':
        // Realistic curved Persian shamshir air-slice + subtle steel whistle
        nz('bandpass', 650, 2900, 0.14, 0.44, 1.5);
        nz('highpass', 3200, 4600, 0.09, 0.22, 0.8, 0.02);
        tn('triangle', 260, 115, 0.08, 0.16);
        break;
      case 'sword_heavy':
        // Deep two-stage cleaving sword slash + resonant steel edge ring
        nz('bandpass', 420, 2650, 0.22, 0.6, 1.4);
        nz('highpass', 2600, 4800, 0.15, 0.28, 0.9, 0.03);
        tn('triangle', 320, 110, 0.14, 0.24);
        tn('sine', 1380, 940, 0.22, 0.14, 0.04);
        break;
      case 'hit':
      case 'sword_hit':
        // Sharp blade-on-armor cut + tight body thud + crisp metallic shimmer
        nz('bandpass', 1550, 320, 0.12, 0.72, 1.1);
        nz('highpass', 3400, 1800, 0.06, 0.34, 0.8);
        tn('sine', 160, 48, 0.11, 0.48);
        tn('triangle', 1620, 1020, 0.11, 0.22);
        tn('sine', 2440, 1860, 0.09, 0.14, 0.01);
        break;
      case 'mace_swing':
        // Heavy iron gorz sweeping air displacement + timber haft whoosh
        nz('bandpass', 190, 620, 0.24, 0.62, 1.2);
        nz('lowpass', 720, 260, 0.22, 0.34, 0.9, 0.02);
        tn('sine', 105, 44, 0.2, 0.32);
        tn('triangle', 180, 92, 0.16, 0.18, 0.02);
        break;
      case 'hit2':
      case 'mace_hit':
        // Crushing heavy iron mace impact: sub-bass slam + armor dent + iron bell resonance
        nz('lowpass', 1150, 95, 0.28, 0.86, 0.9);
        nz('bandpass', 760, 220, 0.2, 0.48, 1.3, 0.01);
        tn('sine', 112, 26, 0.34, 0.85);
        tn('triangle', 430, 195, 0.18, 0.3, 0.01);
        tn('sine', 690, 510, 0.22, 0.16, 0.015);
        break;
      case 'bow_draw':
        // Wooden bow limb flex + hemp string tension creak
        tn('triangle', 185, 305, 0.11, 0.14);
        nz('bandpass', 1350, 2200, 0.09, 0.12, 2.2);
        break;
      case 'bow':
        // Taut bowstring twang + dry wood knock + feathered arrow air-zip
        tn('triangle', 390, 140, 0.14, 0.34);
        tn('sine', 590, 215, 0.11, 0.2);
        nz('bandpass', 1150, 480, 0.045, 0.3, 1.8);
        nz('bandpass', 3800, 1450, 0.13, 0.26, 1.4, 0.015);
        break;
      case 'arrow_hit':
        // Crisp arrow point embed thud + brief shaft feather flutter
        tn('triangle', 340, 92, 0.09, 0.36);
        nz('bandpass', 1850, 620, 0.08, 0.34, 1.3);
        break;
      case 'arrow_stone':
        // Arrow tip ricochet clink against temple stone
        tn('triangle', 1950, 1320, 0.08, 0.22);
        nz('highpass', 4100, 2600, 0.06, 0.24, 1.2);
        break;
      case 'crystal_shatter':
        // Multi-harmonic crystalline target shatter
        tn('sine', 1860, 1780, 0.24, 0.26, 0);
        tn('sine', 2640, 2510, 0.22, 0.22, 0.025);
        tn('triangle', 3420, 3180, 0.2, 0.18, 0.05);
        tn('sine', 4180, 3890, 0.18, 0.14, 0.075);
        nz('highpass', 3800, 6200, 0.16, 0.38, 0.9);
        break;
      case 'gate_open':
        // Ancient monolithic stone gate sliding open
        nz('lowpass', 340, 88, 0.56, 0.65, 1.1, 0.04);
        tn('sawtooth', 74, 38, 0.5, 0.22, 0.04, 240);
        tn('sine', 58, 28, 0.58, 0.52, 0.04);
        break;
      case 'jump':
        tn('sine', 280, 620, 0.14, 0.28);
        break;
      case 'dj':
        tn('sine', 420, 900, 0.16, 0.3);
        tn('triangle', 640, 1300, 0.12, 0.15, 0.05);
        break;
      case 'dash':
        nz('bandpass', 3500, 500, 0.22, 0.55);
        break;
      case 'parry':
        tn('sine', 1800, 1750, 0.5, 0.35);
        tn('sine', 2700, 2650, 0.4, 0.22);
        nz('highpass', 4000, 6000, 0.08, 0.5);
        break;
      case 'danger':
        // Deep Persian Dammam warning double-pulse + muted bronze horn tension swell
        tn('sine', 92, 48, 0.24, 0.48, 0);
        tn('sine', 108, 52, 0.3, 0.52, 0.14);
        tn('triangle', 220, 206, 0.42, 0.16, 0.04, 620);
        tn('sine', 330, 311, 0.38, 0.1, 0.08);
        nz('bandpass', 520, 240, 0.28, 0.2, 1.2, 0.02);
        break;
      case 'hurt':
        // Visceral leather-and-armor thump + sharp graze (no harsh sawtooth buzz)
        tn('sine', 150, 44, 0.18, 0.56);
        tn('triangle', 225, 78, 0.16, 0.32, 0, 580);
        nz('bandpass', 980, 260, 0.16, 0.5, 1.1);
        nz('lowpass', 640, 140, 0.22, 0.42, 0.9, 0.01);
        break;
      case 'death':
        // Solemn deep temple bronze gong + low war-drum decay
        tn('sine', 118, 32, 0.95, 0.68);
        tn('triangle', 176, 46, 0.85, 0.3, 0, 460);
        tn('sine', 312, 294, 1.15, 0.22, 0.03);
        nz('lowpass', 480, 90, 0.75, 0.42, 1.0);
        break;
      case 'boom':
        nz('lowpass', 900, 60, 0.5, 1);
        tn('sine', 90, 30, 0.5, 0.8);
        break;
      case 'pickup':
        for (let i = 0; i < 4; i++) {
          const fr = 520 * Math.pow(1.26, i);
          tn('triangle', fr, fr * 1.01, 0.3, 0.3, i * 0.08);
        }
        break;
      case 'stele':
        tn('sine', 528, 530, 0.9, 0.26, 0);
        tn('triangle', 792, 795, 0.9, 0.2, 0.08);
        tn('sine', 1056, 1058, 1.1, 0.18, 0.16);
        break;
      case 'chest':
        tn('triangle', 500, 505, 0.2, 0.3);
        tn('triangle', 750, 755, 0.25, 0.3, 0.08);
        nz('highpass', 3000, 6000, 0.2, 0.3);
        break;
      case 'bell':
        // Warm ancient bronze temple bell (filtered harmonics)
        tn('sine', 440, 439, 1.25, 0.28);
        tn('sine', 660, 659, 1.05, 0.18);
        tn('triangle', 880, 876, 0.85, 0.09, 0.01, 1400);
        break;
      case 'heal':
        for (let i = 0; i < 5; i++) {
          tn('sine', 700 + i * 160, 720 + i * 170, 0.5, 0.22, i * 0.07);
        }
        break;
      case 'roar':
        // Deep resonant ancient beast bellow + temple stone rumble (warm lowpass)
        tn('sine', 72, 30, 0.95, 0.65);
        tn('sawtooth', 96, 42, 0.9, 0.26, 0.02, 260);
        tn('triangle', 142, 64, 0.72, 0.22, 0.03, 380);
        nz('bandpass', 360, 110, 0.95, 0.48, 1.2);
        break;
      case 'haman_slam':
        // Massive handleless spiked-iron ball earth-shattering slam
        tn('sine', 84, 24, 0.62, 0.95);
        tn('triangle', 225, 86, 0.36, 0.42);
        tn('sine', 340, 168, 0.28, 0.25, 0.02);
        nz('lowpass', 1550, 72, 0.48, 0.95);
        tn('sine', 62, 22, 0.42, 0.55, 0.08);
        break;
      case 'haman_whirl':
        // Heavy chained spiked ball spinning & cutting the forest air
        nz('bandpass', 320, 1720, 0.34, 0.62);
        tn('sawtooth', 145, 240, 0.28, 0.18, 0, 620);
        tn('triangle', 480, 320, 0.22, 0.16, 0.06);
        break;
      case 'haman_hit':
        // Crushing spiked iron impact against hero armor
        tn('sine', 112, 28, 0.44, 0.9);
        tn('triangle', 165, 42, 0.24, 0.42, 0, 520);
        nz('lowpass', 2200, 95, 0.38, 0.88);
        break;
      case 'surge':
        // Warm celestial Simurgh harmonic swell
        tn('triangle', 220, 520, 0.55, 0.26, 0, 1300);
        tn('sine', 330, 780, 0.58, 0.2, 0.04);
        nz('bandpass', 500, 2800, 0.55, 0.34, 1.2);
        break;
      case 'simurgh_wave':
        nz('bandpass', 650, 3200, 0.65, 0.62);
        tn('triangle', 392, 784, 0.55, 0.36);
        tn('sine', 587.3, 1174.6, 0.65, 0.28, 0.06);
        tn('sine', 880, 1760, 0.7, 0.22, 0.12);
        break;
      case 'clang':
        // Sharp metallic sword-on-shield / blade-deflect ring
        tn('triangle', 980, 740, 0.28, 0.34);
        tn('sine', 1620, 1560, 0.38, 0.28);
        tn('sine', 2480, 2390, 0.32, 0.18, 0.01);
        nz('highpass', 3600, 6200, 0.09, 0.45);
        break;
      case 'lightning':
        nz('highpass', 2200, 380, 0.42, 0.72);
        tn('sawtooth', 190, 42, 0.44, 0.32, 0, 520);
        tn('sine', 92, 32, 0.56, 0.65, 0.04);
        break;
      case 'orb':
        tn('sine', 784, 1046, 0.24, 0.26);
        tn('triangle', 1174, 1568, 0.28, 0.2, 0.06);
        break;
      case 'step':
      case 'step_stone':
        nz('bandpass', 420, 180, 0.055, 0.14);
        tn('triangle', 135, 78, 0.05, 0.12);
        break;
      case 'step_sand':
        nz('bandpass', 1800, 820, 0.085, 0.16);
        break;
      case 'step_ice':
        nz('highpass', 3200, 1600, 0.065, 0.14);
        tn('sine', 1240, 960, 0.045, 0.08);
        break;
      case 'puzzle_stone_grind':
        // Heavy carved limestone pedestal grinding & seating with deep mechanical resonance
        nz('lowpass', 420, 120, 0.34, 0.56, 1.3);
        nz('bandpass', 780, 260, 0.26, 0.34, 1.6, 0.02);
        tn('sine', 76, 44, 0.32, 0.42);
        tn('triangle', 165, 92, 0.22, 0.2, 0.03, 420);
        break;
      case 'puzzle_gear_lock':
        // Interlocking bronze Azhdaha cogwheel ratcheting & heavy stone latch click
        nz('bandpass', 1450, 620, 0.12, 0.36, 1.8);
        nz('lowpass', 480, 130, 0.28, 0.44, 1.1, 0.05);
        tn('triangle', 520, 260, 0.09, 0.26);
        tn('triangle', 680, 310, 0.08, 0.22, 0.075);
        tn('sine', 96, 48, 0.22, 0.45, 0.08);
        break;
      case 'puzzle_brazier_ignite':
        // Sacred fire bowl whoosh + warm deep flame bloom + bronze rim ring
        nz('bandpass', 260, 1950, 0.36, 0.55, 1.0);
        nz('lowpass', 640, 160, 0.44, 0.42, 0.9, 0.04);
        tn('sine', 110, 52, 0.35, 0.48);
        tn('triangle', 440, 660, 0.32, 0.18, 0.05, 1100);
        break;
      case 'puzzle_mirror_turn':
        // Brass astrolabe ratchet turn + crystalline mirror shimmer
        tn('triangle', 740, 380, 0.08, 0.24);
        nz('bandpass', 1800, 920, 0.14, 0.28, 1.7);
        tn('sine', 1320, 1360, 0.34, 0.18, 0.04);
        tn('sine', 1980, 2020, 0.3, 0.12, 0.07);
        break;
      case 'puzzle_crystal_chime':
        // Alpine quartz harmonic chime + icy stone click
        nz('highpass', 2600, 4800, 0.09, 0.22, 1.1);
        tn('sine', 660, 665, 0.46, 0.22);
        tn('sine', 990, 996, 0.44, 0.16, 0.03);
        tn('triangle', 1320, 1330, 0.4, 0.12, 0.06);
        break;
      case 'puzzle_element_shift':
        // Elemental altar shift (air sweep + stone turn + sacred bell tone)
        nz('bandpass', 480, 2200, 0.26, 0.34, 1.3);
        tn('sine', 120, 74, 0.22, 0.3);
        tn('triangle', 494, 587, 0.36, 0.22, 0.03);
        tn('sine', 880, 932, 0.34, 0.14, 0.07);
        break;
      case 'puzzle_error':
        // Wrong sequence stone-lock clunk + ominous low thud
        nz('lowpass', 360, 85, 0.26, 0.5);
        tn('sine', 126, 48, 0.28, 0.52);
        tn('triangle', 185, 118, 0.22, 0.24, 0.04, 380);
        break;
      case 'puzzle_portal_open':
        // Monumental North Gate rune awakening + ancient stone slide + celestial chord
        nz('lowpass', 420, 90, 0.72, 0.58, 1.0);
        tn('sine', 88, 38, 0.75, 0.55);
        [440, 554.37, 659.25, 880].forEach((fr, idx) => {
          tn('sine', fr, fr * 1.008, 0.9, 0.18, idx * 0.07);
        });
        break;
      case 'intro_eclipse_boom':
        // Deep ominous eclipse brass horn + tectonic shadow surge
        tn('sine', 78, 28, 1.35, 0.72);
        tn('sawtooth', 110, 54, 1.15, 0.22, 0.04, 340);
        tn('triangle', 146.8, 73.4, 0.95, 0.2, 0.08, 480);
        nz('lowpass', 480, 90, 1.1, 0.56, 1.0);
        break;
      case 'intro_thunder':
        // Cracking sky thunder + rolling mountain echo
        nz('highpass', 2600, 420, 0.48, 0.68, 1.0);
        nz('lowpass', 620, 75, 1.25, 0.62, 1.1, 0.06);
        tn('sine', 96, 30, 0.95, 0.68, 0.03);
        break;
      case 'intro_sword_draw':
        // Heroic Kiani steel blade unsheath + golden Farr resonance
        nz('highpass', 3200, 6800, 0.22, 0.42, 1.8);
        tn('triangle', 680, 1480, 0.24, 0.26, 0.02);
        tn('sine', 880, 1320, 0.52, 0.22, 0.08);
        tn('sine', 1760, 1750, 0.62, 0.14, 0.14);
        break;
      case 'intro_title_gong':
        // Monumental royal bronze gong + shimmering Persian chord
        tn('sine', 110, 42, 1.85, 0.65);
        tn('triangle', 220, 217, 1.65, 0.24, 0.02, 720);
        tn('sine', 330, 328, 1.45, 0.18, 0.04);
        tn('sine', 587.3, 592, 1.35, 0.14, 0.12);
        nz('lowpass', 580, 110, 0.9, 0.36, 1.0);
        break;
      case 'ending_shatter':
        // Crystalline eclipse shatter + deep shockwave drop
        tn('sine', 1640, 1520, 0.32, 0.22, 0);
        tn('sine', 2480, 2290, 0.28, 0.18, 0.03);
        nz('highpass', 3400, 6800, 0.24, 0.44, 0.9);
        tn('sine', 118, 34, 0.9, 0.62, 0.04);
        break;
      case 'ending_dawn_chime':
        // Warm hopeful Simorgh dawn chord
        [293.66, 369.99, 440, 587.33].forEach((fr, idx) => {
          tn('triangle', fr, fr * 1.006, 1.25, 0.17, idx * 0.08, 1800);
          tn('sine', fr * 2, fr * 2.004, 1.1, 0.08, idx * 0.08 + 0.03);
        });
        break;
      case 'ending_quake':
        // Mount Qaf tectonic rumble + ominous low drone
        nz('lowpass', 320, 64, 1.45, 0.72, 1.2);
        tn('sine', 64, 26, 1.55, 0.78);
        tn('sawtooth', 82, 40, 1.15, 0.2, 0.05, 220);
        break;
      case 'ending_rift_open':
        // Cosmic dimensional tear + rising harmonic tension
        nz('bandpass', 420, 3400, 0.85, 0.48, 2.2);
        tn('sawtooth', 146.8, 293.6, 0.8, 0.18, 0.05, 920);
        tn('sine', 440, 659.25, 0.9, 0.2, 0.12);
        break;
      case 'ending_cliffhanger_gong':
        // Heroic ominous finale stinger gong ("بازی تازه شروع شده است")
        tn('sine', 98, 32, 2.1, 0.74);
        tn('sawtooth', 146.8, 143, 1.5, 0.18, 0.02, 460);
        tn('triangle', 293.66, 290, 1.6, 0.22, 0.04, 1200);
        tn('sine', 440, 438, 1.7, 0.16, 0.08);
        nz('lowpass', 720, 95, 1.1, 0.46, 1.0);
        break;
      case 'win':
        [0, 2, 4, 7, 9].forEach((s, i) => {
          const fr = 330 * Math.pow(2, s / 12);
          tn('triangle', fr, fr * 1.01, 0.6, 0.3, i * 0.14);
        });
        break;
    }
  }

  /**
   * Expressive offline acoustic speaker cue synthesized locally via Web Audio API
   * when no pre-recorded audio clip or OS Persian voice is available.
   */
  private playOfflineSpeakerCue(speaker: SpeakerRole): void {
    this.initAudio();
    if (!this.au || !this.sg || this.au.state !== 'running') return;
    const t = this.au.currentTime;
    const au = this.au;
    const sg = this.sg;

    const note = (type: OscillatorType, freq: number, dur: number, vol: number, delay = 0) => {
      const o = au.createOscillator();
      const g = au.createGain();
      const start = t + delay;
      o.type = type;
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      o.connect(g);
      g.connect(sg);
      o.start(start);
      o.stop(start + dur + 0.04);
    };

    switch (speaker) {
      case 'arsham':
        // Bold heroic Persian horn-fifth fanfare
        note('triangle', 220, 0.42, 0.19, 0);
        note('triangle', 329.63, 0.5, 0.17, 0.08);
        note('sine', 440, 0.7, 0.15, 0.16);
        break;
      case 'simorgh':
        note('sine', 587.33, 0.7, 0.16, 0);
        note('triangle', 880, 0.75, 0.12, 0.07);
        note('sine', 1174.66, 0.9, 0.1, 0.14);
        break;
      case 'mobed':
        note('sine', 440, 0.75, 0.18, 0);
        note('sine', 659.25, 0.85, 0.12, 0.08);
        break;
      case 'mehrnaz':
        note('sine', 523.25, 0.55, 0.14, 0);
        note('triangle', 659.25, 0.65, 0.12, 0.08);
        note('sine', 987.77, 0.75, 0.1, 0.16);
        break;
      case 'gordafarid':
        note('triangle', 392, 0.36, 0.18, 0);
        note('triangle', 493.88, 0.45, 0.15, 0.08);
        break;
      case 'qaren':
        note('triangle', 293.66, 0.35, 0.2, 0);
        note('sine', 440, 0.45, 0.16, 0.07);
        break;
      case 'div':
        note('sawtooth', 92, 0.55, 0.15, 0);
        note('sine', 138.59, 0.7, 0.18, 0.06);
        break;
      case 'haman':
        note('sawtooth', 78, 0.52, 0.16, 0);
        note('triangle', 116.54, 0.58, 0.18, 0.07);
        break;
      case 'zahhak':
        note('sawtooth', 110, 0.48, 0.15, 0);
        note('sawtooth', 155.56, 0.62, 0.12, 0.08);
        break;
      case 'aqrab':
        note('sawtooth', 98, 0.42, 0.14, 0);
        note('triangle', 146.83, 0.52, 0.14, 0.07);
        break;
      case 'bahman':
        note('sawtooth', 72, 0.58, 0.16, 0);
        note('sine', 108, 0.72, 0.17, 0.08);
        break;
      case 'sepahbod':
        note('triangle', 146.83, 0.45, 0.18, 0);
        note('sawtooth', 220, 0.58, 0.14, 0.08);
        break;
      case 'ahriman':
        note('sine', 73.42, 0.8, 0.2, 0);
        note('sawtooth', 103.83, 0.75, 0.13, 0.09);
        break;
      case 'narrator':
      default:
        // Warm Persian Santur-style three-note cadential pluck
        note('triangle', 329.63, 0.45, 0.15, 0);
        note('triangle', 440, 0.5, 0.13, 0.07);
        note('sine', 523.25, 0.6, 0.11, 0.14);
        break;
    }
  }

  private async waitForVoices(): Promise<SpeechSynthesisVoice[]> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    let voices = window.speechSynthesis.getVoices();
    if (voices.length > 0 || this.voicesLoadedOnce) {
      this.voicesLoadedOnce = true;
      return voices;
    }

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
        resolve();
      };
      window.speechSynthesis.addEventListener?.('voiceschanged', finish);
      window.setTimeout(finish, 260);
    });

    this.voicesLoadedOnce = true;
    voices = window.speechSynthesis.getVoices();
    return voices;
  }

  public pickBrowserVoice(
    voicesList?: SpeechSynthesisVoice[],
    speaker: SpeakerRole = 'narrator'
  ): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const vs = voicesList ?? window.speechSynthesis.getVoices();
    const activeLang = this.settings?.lang ?? getLanguage();
    const prof =
      activeLang === 'en'
        ? SPEAKER_VOICE_PROFILES_EN[speaker] ?? SPEAKER_VOICE_PROFILES_EN.narrator
        : SPEAKER_VOICE_PROFILES[speaker] ?? SPEAKER_VOICE_PROFILES.narrator;

    if (activeLang === 'en') {
      const en = vs
        .filter((v) => /^en/i.test(v.lang) || /english/i.test(v.name))
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name));
      if (en.length === 0) return null;
      // Do not artificially collapse down to 2 local voices when additional distinct English voices exist
      const femaleRe =
        /female|woman|samantha|victoria|karen|zira|aria|jenny|sonia|libby|emma|olivia|ava|claire|hazel|susan|moira|tessa|serena|kate|fiona|veena|google us english|google uk english female/i;
      const maleRe =
        /male|man|daniel|alex|david|mark|ryan|guy|christopher|arthur|george|richard|james|oliver|rishi|aaron|fred|jorge|thomas|google uk english male/i;
      const distinctSeed = prof.seed * 7 + (prof.gender === 'female' ? 1 : 3);
      if (prof.gender === 'male') {
        const maleVoices = en.filter((v) => maleRe.test(v.name) && !/female/i.test(v.name));
        if (maleVoices.length > 0) return maleVoices[distinctSeed % maleVoices.length];
        const nonFemale = en.filter((v) => !femaleRe.test(v.name));
        if (nonFemale.length > 0) return nonFemale[distinctSeed % nonFemale.length];
      } else {
        const femaleVoices = en.filter((v) => femaleRe.test(v.name));
        if (femaleVoices.length > 0) return femaleVoices[distinctSeed % femaleVoices.length];
      }
      return en[distinctSeed % en.length] || en[0] || null;
    }

    const fa = vs.filter((v) => /^fa/i.test(v.lang) || /persian|farsi/i.test(v.name));
    if (fa.length === 0) return null;
    // Prefer offline localService voices when multiple exist, or include all Persian voices to keep male/female variety
    const localFa = fa.filter((v) => v.localService);
    const pool = localFa.length > 1 ? localFa : fa;

    const femaleRe = /female|woman|mariam|mahta|leila|dilara|farah|sara|zahra|darya|parisa|mina/i;
    const maleRe = /male|man|farid|dariush|kaveh|arman|reza|ali|sina|babak|omid|amir|soroush/i;

    if (prof.gender === 'male') {
      const maleVoices = pool.filter((v) => maleRe.test(v.name) && !femaleRe.test(v.name));
      if (maleVoices.length > 0) return maleVoices[prof.seed % maleVoices.length];
      const nonFemale = pool.filter((v) => !femaleRe.test(v.name));
      if (nonFemale.length > 0) return nonFemale[prof.seed % nonFemale.length];
    } else {
      const femaleVoices = pool.filter((v) => femaleRe.test(v.name));
      if (femaleVoices.length > 0) return femaleVoices[prof.seed % femaleVoices.length];
    }

    return pool[prof.seed % pool.length] || pool[0] || null;
  }

  public retryAiNarration(): void {
    this.aiBlocked = null;
    this.browserSpeechBroken = false;
    this.emitSubtitle({
      ...this.currentSubtitle,
      errorMessage: undefined,
      errorCode: undefined,
    });
  }

  public invalidateAudioCache(): void {
    for (const url of this.audioCache.values()) {
      if (url.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }
    }
    this.audioCache.clear();
  }

  public prefetch(text: string, speaker: SpeakerRole = 'narrator'): void {
    const clean = text.trim();
    if (!clean || !this.settings?.narr) return;
    if (this.settings.narrMode === 'subtitles') return;

    // Always warm local static bundle / IndexedDB cache with zero network requests
    void this.resolveLocalOfflineAudio(clean, speaker).then((localUrl) => {
      if (localUrl) return;
      if (
        this.settings?.narrMode === 'ai' &&
        !(this.aiBlocked && Date.now() < this.aiBlocked.until)
      ) {
        void this.prefetchAiAudio(clean, speaker);
      }
    });
  }

  public getOutputLatencyMs(kind: 'audio' | 'speech' | 'subtitle' = 'audio'): number {
    if (kind === 'subtitle') return 0;
    const ctx = this.au as (AudioContext & { outputLatency?: number; baseLatency?: number }) | null;
    const hwLatencySec =
      (ctx && typeof ctx.outputLatency === 'number' ? ctx.outputLatency : 0) +
      (ctx && typeof ctx.baseLatency === 'number' ? ctx.baseLatency : 0);
    const hwMs = Number.isFinite(hwLatencySec) && hwLatencySec > 0 ? Math.round(hwLatencySec * 1000) : 0;
    const pipelineBase = kind === 'speech' ? 28 : 16;
    return Math.max(0, Math.min(180, hwMs + pipelineBase));
  }

  private settleActiveSync(completedNaturally: boolean, onlyToken?: number): void {
    const sync = this.activeSync;
    if (!sync) return;
    if (typeof onlyToken === 'number' && sync.token !== onlyToken) return;
    this.activeSync = null;
    try {
      sync.callbacks.onComplete?.(sync.token, completedNaturally);
    } catch {
      // ignore listener errors
    }
  }

  public cancelSynchronizedNarration(syncToken?: number): void {
    if (typeof syncToken === 'number' && this.activeSync?.token !== syncToken) {
      return;
    }
    this.settleActiveSync(false, syncToken);
    this.stopCurrentSpeechOnly();
    this.queue = [];
    this.subtitleQueue = [];
    if (this.subtitleTimer !== null) {
      window.clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
    }
    const visErr = this.getVisibleAiError();
    this.emitSubtitle({
      text: '',
      speaker: 'narrator',
      speakerLabel: '',
      isSpeaking: false,
      errorMessage: visErr?.message,
      errorCode: visErr?.code,
    });
  }

  public saySynchronized(
    text: string,
    speaker: SpeakerRole = 'narrator',
    callbacks?: NarrationSyncCallbacks,
    options?: Omit<NarrationSayOptions, 'syncToken'>
  ): number {
    const syncToken = ++this.syncTokenCounter;
    this.settleActiveSync(false);
    if (callbacks) {
      this.activeSync = { token: syncToken, callbacks };
      try {
        callbacks.onPrepared?.(syncToken);
      } catch {
        // ignore listener errors
      }
    }
    const clean = this.stripLeadingSpeakerName(text, speaker);
    if (!clean) {
      this.settleActiveSync(true, syncToken);
      return syncToken;
    }
    this.say(clean, speaker, true, {
      ...options,
      interrupt: true,
      syncToken,
    });
    return syncToken;
  }

  public say(
    text: string,
    speaker: SpeakerRole = 'narrator',
    priority = false,
    options?: NarrationSayOptions
  ): void {
    const clean = this.stripLeadingSpeakerName(text, speaker);
    if (!clean) {
      if (typeof options?.syncToken === 'number') {
        this.settleActiveSync(true, options.syncToken);
      }
      return;
    }
    const now = Date.now();
    const shouldInterrupt = Boolean(options?.interrupt);
    const syncToken = options?.syncToken;
    if (!shouldInterrupt && !priority && clean === this.lastSpokenText && now - this.lastSpokenTime < 4000) return;
    if (
      !shouldInterrupt &&
      (clean === this.activeSpeechText ||
        this.queue.some((q) => q.text === clean) ||
        this.subtitleQueue.some((q) => q.text === clean))
    ) {
      return;
    }

    this.lastSpokenText = clean;
    this.lastSpokenTime = now;

    if (shouldInterrupt) {
      if (typeof syncToken !== 'number') {
        this.settleActiveSync(false);
      }
      this.stopCurrentSpeechOnly();
      this.queue = [];
      this.subtitleQueue = [];
      if (this.subtitleTimer !== null) {
        window.clearTimeout(this.subtitleTimer);
        this.subtitleTimer = null;
      }
    }

    // Subtitles-only mode or narration muted: queue cleanly so active subtitle finishes first
    if (!this.settings?.narr || this.settings.narrMode === 'subtitles') {
      if (this.subtitleTimer !== null && !shouldInterrupt) {
        this.subtitleQueue.push({
          text: clean,
          speaker,
          priority,
          targetDurationMs: options?.targetDurationMs,
          enqueuedAt: now,
          syncToken,
        });
        if (this.subtitleQueue.length > 5) {
          this.subtitleQueue = this.subtitleQueue.slice(-5);
        }
        return;
      }
      this.showTimedSubtitle(clean, speaker, options?.targetDurationMs, syncToken);
      return;
    }

    this.queue.push({
      text: clean,
      speaker,
      priority,
      targetDurationMs: options?.targetDurationMs,
      enqueuedAt: now,
      syncToken,
    });
    if (this.queue.length > 5) {
      this.queue = this.queue.slice(-5);
    }

    // Warm local storage immediately (or AI only when explicitly in AI mode)
    void this.resolveLocalOfflineAudio(clean, speaker).then((localUrl) => {
      if (
        !localUrl &&
        this.settings?.narrMode === 'ai' &&
        !(this.aiBlocked && Date.now() < this.aiBlocked.until)
      ) {
        void this.prefetchAiAudio(clean, speaker);
      }
    });

    if (!this.isSpeaking) {
      void this.playNext(this.speechGen);
    }
  }

  private showTimedSubtitle(
    text: string,
    speaker: SpeakerRole,
    targetDurationMs?: number,
    syncToken?: number
  ): void {
    if (this.subtitleTimer !== null) {
      window.clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
    }
    const duration = this.computeSyncedDurationMs(text, this.getNarrSpeed(), targetDurationMs);
    const visErr = this.getVisibleAiError();
    const activeLang = this.settings?.lang ?? getLanguage();
    const startedAt = performance.now();
    this.activeSpeechText = text;
    this.emitSubtitle({
      text,
      speaker,
      speakerLabel: getLocalizedSpeakerLabel(speaker, activeLang) || SPEAKER_LABELS[speaker],
      isSpeaking: false,
      durationMs: duration,
      startedAt,
      audioStartedAt: startedAt,
      latencyCompensationMs: 0,
      syncToken,
      progress: 0,
      completed: false,
      errorMessage: visErr?.message,
      errorCode: visErr?.code,
    });
    if (typeof syncToken === 'number' && this.activeSync?.token === syncToken) {
      try {
        this.activeSync.callbacks.onAudioStart?.({
          syncToken,
          startedAt,
          durationMs: duration,
          latencyCompensationMs: 0,
        });
      } catch {
        // ignore listener errors
      }
    }
    this.subtitleTimer = window.setTimeout(() => {
      this.subtitleTimer = null;
      if (typeof syncToken === 'number' && this.activeSync?.token === syncToken) {
        try {
          this.activeSync.callbacks.onProgress?.({
            syncToken,
            progress: 1,
            elapsedMs: duration,
            durationMs: duration,
          });
        } catch {
          // ignore listener errors
        }
        this.emitSubtitle({
          ...this.currentSubtitle,
          progress: 1,
          completed: true,
        });
        this.settleActiveSync(true, syncToken);
      }
      let nextSub = this.subtitleQueue.shift();
      const now = Date.now();
      while (
        nextSub &&
        !nextSub.priority &&
        !nextSub.targetDurationMs &&
        now - nextSub.enqueuedAt > 12000
      ) {
        nextSub = this.subtitleQueue.shift();
      }
      if (nextSub) {
        this.showTimedSubtitle(nextSub.text, nextSub.speaker, nextSub.targetDurationMs, nextSub.syncToken);
        return;
      }
      this.activeSpeechText = '';
      this.emitSubtitle({
        text: '',
        speaker: 'narrator',
        speakerLabel: '',
        isSpeaking: false,
      });
    }, duration);
  }

  private async resolveLocalOfflineAudio(text: string, speaker: SpeakerRole): Promise<string | null> {
    const activeLang = this.settings?.lang ?? getLanguage();
    const key = buildNarrationKey(speaker, text, activeLang);
    const cached = this.audioCache.get(key);
    if (cached) return cached;

    const existing = this.inflightLocal.get(key);
    if (existing) return existing;

    const p = (async () => {
      try {
        const staticUrl = await getStaticBundleAudioUrl(speaker, text, activeLang);
        if (staticUrl) {
          this.setBoundedAudioCache(key, staticUrl);
          return staticUrl;
        }
        const idbUrl = await getIndexedDbAudioUrl(speaker, text, activeLang);
        if (idbUrl) {
          this.setBoundedAudioCache(key, idbUrl);
          return idbUrl;
        }
        return null;
      } finally {
        this.inflightLocal.delete(key);
      }
    })();

    this.inflightLocal.set(key, p);
    return p;
  }

  private async prefetchAiAudio(text: string, speaker: SpeakerRole): Promise<string | null> {
    const activeLang = this.settings?.lang ?? getLanguage();
    const key = buildNarrationKey(speaker, text, activeLang);
    const localUrl = await this.resolveLocalOfflineAudio(text, speaker);
    if (localUrl) return localUrl;

    if (this.aiBlocked && Date.now() < this.aiBlocked.until) {
      return null;
    }

    const existing = this.inflightFetch.get(key);
    if (existing) return existing;

    const p = (async () => {
      try {
        const res = await fetch('/api/narrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, speaker, lang: activeLang }),
        });
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
          code?: SubtitleState['errorCode'];
        };
        if (!res.ok || !data.audioBase64) {
          const code =
            data.code ||
            (res.status === 429
              ? 'quota'
              : res.status === 403
                ? 'auth'
                : res.status === 503
                  ? 'config'
                  : 'upstream');
          const isEn = activeLang === 'en';
          const msg =
            data.error ||
            (isEn ? 'Failed to fetch narration audio.' : 'خطا در دریافت صدای روایت فارسی.');
          if (code === 'quota' || code === 'auth' || code === 'config') {
            this.aiBlocked = { code, message: msg, until: Date.now() + 5 * 60_000 };
          } else {
            this.aiBlocked = { code, message: msg, until: Date.now() + 15_000 };
          }
          return null;
        }
        this.aiBlocked = null;
        // Permanently persist fetched audio into IndexedDB so future sessions run offline
        const url = await saveOfflineAudioBase64(
          speaker,
          text,
          data.audioBase64,
          data.mimeType || 'audio/wav',
          activeLang
        );
        this.setBoundedAudioCache(key, url);
        return url;
      } catch (err) {
        const isEn = activeLang === 'en';
        this.aiBlocked = {
          code: 'upstream',
          message:
            err instanceof Error
              ? err.message
              : isEn
                ? 'Error connecting to the voice narration service.'
                : 'خطا در ارتباط با سرویس روایت صوتی.',
          until: Date.now() + 15_000,
        };
        return null;
      } finally {
        this.inflightFetch.delete(key);
      }
    })();

    this.inflightFetch.set(key, p);
    return p;
  }

  /**
   * Optional one-time online cache preloader: fetches and stores all story & dialogue audio
   * into IndexedDB so every single line runs offline forever afterward.
   */
  public async preloadAllOfflineNarration(
    onProgress?: (done: number, total: number, currentTitle: string) => void,
    signal?: AbortSignal
  ): Promise<{ downloaded: number; alreadyCached: number; failed: number; errorMessage?: string }> {
    const activeLang = this.settings?.lang ?? getLanguage();
    const isEn = activeLang === 'en';
    const catalog = getNarrationCatalog(activeLang);
    const total = catalog.length;
    let downloaded = 0;
    let alreadyCached = 0;
    let failed = 0;
    let errorMessage: string | undefined;

    for (let i = 0; i < total; i++) {
      if (signal?.aborted) break;
      const entry = catalog[i];
      onProgress?.(i, total, entry.text.slice(0, 48));

      const exists = await hasOfflineAudio(entry.speaker, entry.text, activeLang);
      if (exists) {
        alreadyCached++;
        continue;
      }

      try {
        const res = await fetch('/api/narrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: entry.text, speaker: entry.speaker, lang: activeLang }),
          signal,
        });
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };
        if (!res.ok || !data.audioBase64) {
          failed++;
          errorMessage =
            data.error ||
            (isEn
              ? 'Failed to download voice pack from server.'
              : 'خطا در دریافت بستهٔ صوتی از سرور.');
          if (res.status === 403 || res.status === 429 || res.status === 503) {
            break;
          }
          continue;
        }
        const url = await saveOfflineAudioBase64(
          entry.speaker,
          entry.text,
          data.audioBase64,
          data.mimeType || 'audio/wav',
          activeLang
        );
        this.setBoundedAudioCache(entry.key, url);
        downloaded++;
      } catch (err) {
        if (signal?.aborted) break;
        failed++;
        errorMessage =
          err instanceof Error
            ? err.message
            : isEn
              ? 'No internet connection.'
              : 'اتصال اینترنت برقرار نیست.';
        break;
      }
    }

    onProgress?.(total, total, isEn ? 'Completed' : 'پایان پردازش');
    return { downloaded, alreadyCached, failed, errorMessage };
  }

  private waitCancellable(ms: number, expectedGen: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (expectedGen !== this.speechGen) {
        resolve(false);
        return;
      }
      const finish = (completed: boolean) => {
        if (this.fallbackTimer !== null) {
          window.clearTimeout(this.fallbackTimer);
          this.fallbackTimer = null;
        }
        this.fallbackResolve = null;
        resolve(completed);
      };
      this.fallbackResolve = () => finish(false);
      this.fallbackTimer = window.setTimeout(() => {
        finish(expectedGen === this.speechGen);
      }, ms);
    });
  }

  private async playNext(expectedGen: number): Promise<void> {
    if (expectedGen !== this.speechGen) return;

    let next = this.queue.shift();
    const now = Date.now();
    while (next && !next.priority && !next.targetDurationMs && now - next.enqueuedAt > 12000) {
      next = this.queue.shift();
    }
    if (!next) {
      this.isSpeaking = false;
      this.activeSpeechText = '';
      this.duckMusic(false);
      const visErr = this.getVisibleAiError();
      this.emitSubtitle({
        text: '',
        speaker: 'narrator',
        speakerLabel: '',
        isSpeaking: false,
        errorMessage: visErr?.message,
        errorCode: visErr?.code,
      });
      return;
    }

    this.isSpeaking = true;
    this.activeSpeechText = next.text;
    if (this.subtitleTimer !== null) {
      window.clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
    }

    const activeLang = this.settings?.lang ?? getLanguage();
    const speakerLabel = getLocalizedSpeakerLabel(next.speaker, activeLang);
    const mode = this.settings?.narrMode || 'offline';
    const speed = this.getNarrSpeed();
    let syncedDurationMs = this.computeSyncedDurationMs(next.text, speed, next.targetDurationMs);
    let startedAtMs = performance.now();
    let latencyCompMs = 0;
    let hasStarted = false;
    const itemSyncToken = next.syncToken;

    const emitSynced = (
      speaking: boolean,
      durationOverride?: number,
      progressOverride?: number,
      latencyKind: 'audio' | 'speech' | 'subtitle' = 'audio'
    ) => {
      if (expectedGen !== this.speechGen) return;
      if (typeof durationOverride === 'number' && durationOverride > 0) {
        syncedDurationMs = durationOverride;
      }
      const firstEmit = !hasStarted;
      if (firstEmit) {
        hasStarted = true;
        startedAtMs = performance.now();
        latencyCompMs = this.getOutputLatencyMs(latencyKind);
      }
      const visErr = this.getVisibleAiError();
      this.emitSubtitle({
        text: next.text,
        speaker: next.speaker,
        speakerLabel,
        isSpeaking: speaking,
        isLoading: false,
        durationMs: syncedDurationMs,
        startedAt: startedAtMs,
        audioStartedAt: startedAtMs,
        latencyCompensationMs: latencyCompMs,
        syncToken: itemSyncToken,
        progress: progressOverride ?? this.currentSubtitle.progress ?? 0,
        completed: (progressOverride ?? 0) >= 1,
        errorMessage: visErr?.message,
        errorCode: visErr?.code,
      });
      if (firstEmit && typeof itemSyncToken === 'number' && this.activeSync?.token === itemSyncToken) {
        try {
          this.activeSync.callbacks.onAudioStart?.({
            syncToken: itemSyncToken,
            startedAt: startedAtMs,
            durationMs: syncedDurationMs,
            latencyCompensationMs: latencyCompMs,
          });
        } catch {
          // ignore listener errors
        }
      }
    };

    const updateProgress = (progress: number) => {
      if (expectedGen !== this.speechGen || !hasStarted) return;
      const clamped = Math.max(0, Math.min(1, progress));
      this.emitSubtitle({
        ...this.currentSubtitle,
        durationMs: syncedDurationMs,
        startedAt: startedAtMs,
        audioStartedAt: startedAtMs,
        latencyCompensationMs: latencyCompMs,
        syncToken: itemSyncToken,
        progress: clamped,
        completed: clamped >= 1,
      });
      if (typeof itemSyncToken === 'number' && this.activeSync?.token === itemSyncToken) {
        try {
          this.activeSync.callbacks.onProgress?.({
            syncToken: itemSyncToken,
            progress: clamped,
            elapsedMs: Math.max(0, performance.now() - startedAtMs - latencyCompMs),
            durationMs: syncedDurationMs,
          });
        } catch {
          // ignore listener errors
        }
      }
    };

    const completeSyncItem = () => {
      if (expectedGen !== this.speechGen) return;
      if (typeof itemSyncToken === 'number' && this.activeSync?.token === itemSyncToken) {
        this.emitSubtitle({
          ...this.currentSubtitle,
          progress: 1,
          completed: true,
        });
        this.settleActiveSync(true, itemSyncToken);
      }
    };

    const holdRemainingTargetWindow = async () => {
      if (!next.targetDurationMs) return;
      const remaining = next.targetDurationMs - (performance.now() - startedAtMs);
      if (remaining > 90) {
        if (expectedGen === this.speechGen) {
          this.emitSubtitle({
            ...this.currentSubtitle,
            isSpeaking: false,
            progress: 1,
            completed: true,
          });
        }
        await this.waitCancellable(remaining, expectedGen);
      }
    };

    // 1. Always check local offline storage (Static bundle + IndexedDB) first when offline or ai mode
    if (mode === 'offline' || mode === 'ai') {
      const localUrl = await this.resolveLocalOfflineAudio(next.text, next.speaker);
      if (expectedGen !== this.speechGen) return;
      if (localUrl && this.settings?.narr) {
        this.duckMusic(true);
        const finished = await this.playAudioUrl(
          localUrl,
          expectedGen,
          () => emitSynced(true, undefined, undefined, 'audio'),
          (effectiveMs) => {
            syncedDurationMs = effectiveMs;
            if (hasStarted) {
              this.emitSubtitle({
                ...this.currentSubtitle,
                durationMs: effectiveMs,
                startedAt: startedAtMs,
                audioStartedAt: startedAtMs,
                latencyCompensationMs: latencyCompMs,
                syncToken: itemSyncToken,
              });
            }
          },
          updateProgress,
          next.targetDurationMs
        );
        if (expectedGen !== this.speechGen) return;
        if (finished) {
          await holdRemainingTargetWindow();
          if (expectedGen !== this.speechGen) return;
          completeSyncItem();
          void this.playNext(expectedGen);
          return;
        }
      }
    }

    // 2. Only when user explicitly chose Online AI mode, query /api/narrate and persist result to IndexedDB
    if (mode === 'ai') {
      const isBlocked = Boolean(this.aiBlocked && Date.now() < this.aiBlocked.until);
      if (!isBlocked) {
        const visErr = this.getVisibleAiError();
        this.emitSubtitle({
          text: '',
          speaker: next.speaker,
          speakerLabel,
          isSpeaking: false,
          isLoading: true,
          syncToken: itemSyncToken,
          errorMessage: visErr?.message,
          errorCode: visErr?.code,
        });
      }
      const fetchPromise = this.prefetchAiAudio(next.text, next.speaker);
      const aiWaitMs = next.targetDurationMs ? 3400 : 2500;
      const url = isBlocked
        ? null
        : await Promise.race([
            fetchPromise,
            new Promise<null>((res) => window.setTimeout(() => res(null), aiWaitMs)),
          ]);
      if (expectedGen !== this.speechGen) return;

      if (url && this.settings?.narr && this.settings.narrMode === 'ai') {
        this.duckMusic(true);
        const finished = await this.playAudioUrl(
          url,
          expectedGen,
          () => emitSynced(true, undefined, undefined, 'audio'),
          (effectiveMs) => {
            syncedDurationMs = effectiveMs;
            if (hasStarted) {
              this.emitSubtitle({
                ...this.currentSubtitle,
                durationMs: effectiveMs,
                startedAt: startedAtMs,
                audioStartedAt: startedAtMs,
                latencyCompensationMs: latencyCompMs,
                syncToken: itemSyncToken,
              });
            }
          },
          updateProgress,
          next.targetDurationMs
        );
        if (expectedGen !== this.speechGen) return;
        if (finished) {
          await holdRemainingTargetWindow();
          if (expectedGen !== this.speechGen) return;
          completeSyncItem();
          void this.playNext(expectedGen);
          return;
        }
      }
    }

    // 3. Offline local OS / Browser Persian Speech Synthesis
    if (this.settings?.narr && (mode === 'offline' || mode === 'browser' || mode === 'ai' || this.aiBlocked)) {
      const spoken = await this.playBrowserSpeech(
        next.text,
        next.speaker,
        expectedGen,
        (effectiveMs) => {
          syncedDurationMs = effectiveMs;
          emitSynced(true, effectiveMs, 0, 'speech');
        },
        updateProgress,
        next.targetDurationMs
      );
      if (expectedGen !== this.speechGen) return;
      if (spoken) {
        await holdRemainingTargetWindow();
        if (expectedGen !== this.speechGen) return;
        completeSyncItem();
        void this.playNext(expectedGen);
        return;
      }
    }

    // 4. Pure Offline Acoustic Cue + Synchronized Subtitle & Waveform Cadence (Zero errors, zero stall)
    if (this.settings?.narr) {
      this.playOfflineSpeakerCue(next.speaker);
      this.duckMusic(true);
    }
    emitSynced(Boolean(this.settings?.narr), syncedDurationMs, 0, this.settings?.narr ? 'audio' : 'subtitle');
    if (this.speechProgressTimer !== null) {
      window.clearInterval(this.speechProgressTimer);
      this.speechProgressTimer = null;
    }
    this.speechProgressTimer = window.setInterval(() => {
      if (expectedGen !== this.speechGen) {
        if (this.speechProgressTimer !== null) {
          window.clearInterval(this.speechProgressTimer);
          this.speechProgressTimer = null;
        }
        return;
      }
      const p = Math.max(
        0,
        Math.min(0.99, (performance.now() - startedAtMs - latencyCompMs) / Math.max(1, syncedDurationMs))
      );
      updateProgress(p);
    }, 60);
    const completed = await this.waitCancellable(syncedDurationMs + latencyCompMs, expectedGen);
    if (this.speechProgressTimer !== null) {
      window.clearInterval(this.speechProgressTimer);
      this.speechProgressTimer = null;
    }
    if (!completed || expectedGen !== this.speechGen) return;
    updateProgress(1);
    this.duckMusic(false);
    completeSyncItem();
    void this.playNext(expectedGen);
  }

  private playAudioUrl(
    url: string,
    expectedGen: number,
    onStart: () => void,
    onDuration: (effectiveMs: number) => void,
    onProgress: (progress: number) => void,
    targetDurationMs?: number
  ): Promise<boolean> {
    return new Promise((resolve) => {
      let settled = false;
      let started = false;
      let lastReportedProgress = -1;
      const audio = new Audio(url);
      this.activeAudioEl = audio;

      let watchdog = window.setTimeout(() => done(false), 20000);

      const applySyncedRate = () => {
        if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
        const naturalMs = audio.duration * 1000;
        const userSpeed = this.getNarrSpeed();
        const desiredRate = targetDurationMs
          ? Math.max(0.88, Math.min(1.16, (naturalMs / targetDurationMs) * userSpeed))
          : userSpeed;
        try {
          audio.playbackRate = desiredRate;
        } catch {
          // ignore unsupported rate
        }
        const effectiveMs = Math.round(naturalMs / (audio.playbackRate || 1));
        window.clearTimeout(watchdog);
        watchdog = window.setTimeout(() => done(true), effectiveMs + 4500);
        onDuration(effectiveMs);
      };

      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(watchdog);
        audio.onloadedmetadata = null;
        audio.ontimeupdate = null;
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        try {
          audio.pause();
          audio.src = '';
        } catch {
          // ignore
        }
        if (this.activeAudioEl === audio) this.activeAudioEl = null;
        resolve(ok);
      };

      audio.onloadedmetadata = applySyncedRate;

      audio.ontimeupdate = () => {
        if (expectedGen !== this.speechGen) return;
        if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
        const p = Math.max(0, Math.min(1, audio.currentTime / audio.duration));
        if (p - lastReportedProgress >= 0.025 || p >= 0.99) {
          lastReportedProgress = p;
          onProgress(p);
        }
      };

      audio.onplaying = () => {
        if (expectedGen !== this.speechGen) {
          audio.pause();
          done(false);
          return;
        }
        applySyncedRate();
        if (!started) {
          started = true;
          onStart();
        }
      };

      audio.onended = () => {
        onProgress(1);
        done(true);
      };
      audio.onerror = () => done(false);
      audio
        .play()
        .then(() => {
          applySyncedRate();
          if (!started && expectedGen === this.speechGen) {
            started = true;
            onStart();
          }
        })
        .catch(() => done(false));
    });
  }

  private async playBrowserSpeech(
    text: string,
    speaker: SpeakerRole,
    expectedGen: number,
    onStartWithDuration: (effectiveMs: number) => void,
    onProgress: (progress: number) => void,
    targetDurationMs?: number
  ): Promise<boolean> {
    if (this.browserSpeechBroken || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }

    const voices = await this.waitForVoices();
    if (expectedGen !== this.speechGen) return false;
    const v = this.pickBrowserVoice(voices, speaker);
    if (!v) return false;

    return new Promise((resolve) => {
      let settled = false;
      let started = false;
      let watchdog = 0;
      let startGuard = 0;
      let progressTick = 0;
      let keepAliveTick = 0;
      let boundaryHeard = false;
      let speechStartMs = 0;

      const cleanupTimers = () => {
        window.clearTimeout(watchdog);
        window.clearTimeout(startGuard);
        window.clearInterval(progressTick);
        window.clearInterval(keepAliveTick);
      };

      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        cleanupTimers();
        this.duckMusic(false);
        resolve(ok);
      };

      try {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }

        const u = new SpeechSynthesisUtterance(text);
        u.voice = v;
        const activeLang = this.settings?.lang ?? getLanguage();
        u.lang = v.lang || (activeLang === 'en' ? 'en-US' : 'fa-IR');

        const msPerChar = activeLang === 'en' ? 68 : 92;
        const estNaturalMs = Math.max(2600, text.length * msPerChar + 700);
        const userSpeed = this.getNarrSpeed();
        const voiceProf =
          activeLang === 'en'
            ? SPEAKER_VOICE_PROFILES_EN[speaker] ?? SPEAKER_VOICE_PROFILES_EN.narrator
            : SPEAKER_VOICE_PROFILES[speaker] ?? SPEAKER_VOICE_PROFILES.narrator;
        const rate = Math.max(0.72, Math.min(1.42, userSpeed * voiceProf.rate));
        const scaledEstMs = Math.round(estNaturalMs / rate);
        const effectiveMs = targetDurationMs ? Math.max(Math.round(targetDurationMs), scaledEstMs) : scaledEstMs;

        u.rate = rate;
        u.pitch = voiceProf.pitch;
        u.volume = 1;

        const maxMs = Math.max(effectiveMs + 3200, 7500);
        watchdog = window.setTimeout(() => done(started), maxMs);

        // Guard against silent speechSynthesis hangs where onstart never fires
        startGuard = window.setTimeout(() => {
          if (!started && !settled) {
            this.browserSpeechBroken = true;
            try {
              window.speechSynthesis.cancel();
            } catch {
              // ignore
            }
            done(false);
          }
        }, 700);

        u.onstart = () => {
          if (expectedGen !== this.speechGen) {
            window.speechSynthesis.cancel();
            done(false);
            return;
          }
          started = true;
          window.clearTimeout(startGuard);
          speechStartMs = performance.now();
          this.duckMusic(true);
          onStartWithDuration(effectiveMs);

          progressTick = window.setInterval(() => {
            if (settled || expectedGen !== this.speechGen || boundaryHeard) return;
            const elapsed = performance.now() - speechStartMs;
            onProgress(Math.max(0, Math.min(0.96, elapsed / Math.max(1, effectiveMs))));
          }, 90);

          keepAliveTick = window.setInterval(() => {
            if (settled || expectedGen !== this.speechGen) return;
            try {
              if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
              }
            } catch {
              // ignore
            }
          }, 3200);
        };

        u.onboundary = (ev) => {
          if (expectedGen !== this.speechGen) return;
          boundaryHeard = true;
          if (typeof ev.charIndex === 'number' && text.length > 0) {
            const p = Math.max(0, Math.min(1, (ev.charIndex + (ev.charLength || 4)) / text.length));
            onProgress(p);
          }
        };
        u.onend = () => {
          onProgress(1);
          done(true);
        };
        u.onerror = () => done(false);
        window.speechSynthesis.speak(u);
      } catch {
        done(false);
      }
    });
  }

  private stopCurrentSpeechOnly(): void {
    this.speechGen++;
    if (this.speechProgressTimer !== null) {
      window.clearInterval(this.speechProgressTimer);
      this.speechProgressTimer = null;
    }
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.fallbackResolve) {
      const r = this.fallbackResolve;
      this.fallbackResolve = null;
      r();
    }
    if (this.activeAudioEl) {
      try {
        this.activeAudioEl.onplaying = null;
        this.activeAudioEl.onended = null;
        this.activeAudioEl.onerror = null;
        this.activeAudioEl.pause();
        this.activeAudioEl.src = '';
      } catch {
        // ignore
      }
      this.activeAudioEl = null;
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    this.isSpeaking = false;
    this.activeSpeechText = '';
    this.duckMusic(false);
  }

  public clearPendingQueue(): void {
    this.queue = [];
    this.subtitleQueue = [];
    this.lastSpokenText = '';
  }

  public resetNarration(): void {
    this.settleActiveSync(false);
    this.queue = [];
    this.subtitleQueue = [];
    this.lastSpokenText = '';
    if (this.subtitleTimer !== null) {
      window.clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
    }
    this.stopCurrentSpeechOnly();
    const visErr = this.getVisibleAiError();
    this.emitSubtitle({
      text: '',
      speaker: 'narrator',
      speakerLabel: '',
      isSpeaking: false,
      errorMessage: visErr?.message,
      errorCode: visErr?.code,
    });
  }

  public skipCurrent(): void {
    this.settleActiveSync(true);
    if (this.subtitleTimer !== null) {
      window.clearTimeout(this.subtitleTimer);
      this.subtitleTimer = null;
      const nextSub = this.subtitleQueue.shift();
      if (nextSub) {
        this.showTimedSubtitle(nextSub.text, nextSub.speaker, nextSub.targetDurationMs, nextSub.syncToken);
        return;
      }
    }
    this.stopCurrentSpeechOnly();
    if (this.queue.length > 0) {
      void this.playNext(this.speechGen);
    } else {
      const visErr = this.getVisibleAiError();
      this.emitSubtitle({
        text: '',
        speaker: 'narrator',
        speakerLabel: '',
        isSpeaking: false,
        errorMessage: visErr?.message,
        errorCode: visErr?.code,
      });
    }
  }
}

export const soundEngine = new SoundAndNarrationManager();
