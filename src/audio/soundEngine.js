// Moteur audio synthétique haute précision (Web Audio), synthèse vocale FR et lecteur de musique locale avec ducking fluide

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudioEngine() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.02);
  } catch {
    // Ignore
  }
}

export function vibratePulse(pattern = 20, enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore
  }
}

function playTone({
  freq = 440,
  endFreq = null,
  duration = 0.12,
  type = 'sine',
  gain = 0.28,
  delay = 0,
}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore
  }
}

export function playCountdownTick(isGo = false) {
  if (isGo) {
    playTone({ freq: 880, duration: 0.14, type: 'triangle', gain: 0.34 });
    playTone({ freq: 1320, duration: 0.22, type: 'triangle', gain: 0.34, delay: 0.09 });
  } else {
    playTone({ freq: 680, endFreq: 520, duration: 0.075, type: 'triangle', gain: 0.28 });
  }
}

export function playDownCue() {
  // Percussive low thump + tactile click : signal immédiat "BAS"
  playTone({ freq: 165, endFreq: 68, duration: 0.18, type: 'triangle', gain: 0.42 });
  playTone({ freq: 310, endFreq: 190, duration: 0.07, type: 'sine', gain: 0.22 });
}

export function playUpCue() {
  // Bright upward dual chime : signal immédiat "HAUT"
  playTone({ freq: 523.25, duration: 0.13, type: 'triangle', gain: 0.32 });
  playTone({ freq: 783.99, duration: 0.19, type: 'sine', gain: 0.34, delay: 0.065 });
}

export function playWorkStart() {
  playTone({ freq: 587.33, duration: 0.11, type: 'triangle', gain: 0.34 });
  playTone({ freq: 880, duration: 0.22, type: 'triangle', gain: 0.36, delay: 0.095 });
}

export function playRestStart() {
  playTone({ freq: 659.25, duration: 0.12, type: 'sine', gain: 0.26 });
  playTone({ freq: 440, duration: 0.22, type: 'sine', gain: 0.26, delay: 0.1 });
}

export function playVictoryBell() {
  playTone({ freq: 523.25, duration: 0.18, type: 'triangle', gain: 0.3 });
  playTone({ freq: 659.25, duration: 0.18, type: 'triangle', gain: 0.3, delay: 0.12 });
  playTone({ freq: 783.99, duration: 0.24, type: 'triangle', gain: 0.32, delay: 0.24 });
  playTone({ freq: 1046.5, duration: 0.45, type: 'sine', gain: 0.36, delay: 0.36 });
}

export function playMetronomeBeat(accent = false) {
  playTone({
    freq: accent ? 960 : 580,
    endFreq: accent ? 640 : 420,
    duration: 0.045,
    type: 'triangle',
    gain: accent ? 0.22 : 0.12,
  });
}

export function playRepTap() {
  playTone({ freq: 740, endFreq: 880, duration: 0.045, type: 'sine', gain: 0.16 });
}

export function speakCueFr(text, enabled = true) {
  if (!enabled || !text || typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'fr-FR';
    utter.rate = 1.12;
    utter.pitch = 1.0;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore on unsupported webviews
  }
}

export function triggerCueSignal({
  kind = 'work', // 'down' | 'up' | 'work' | 'rest' | 'tick' | 'go' | 'finish' | 'beat' | 'accent_beat'
  voiceText = '',
  soundMode = 'both', // 'both' | 'beeps' | 'voice' | 'silent'
  vibration = true,
  musicController = null,
  duckMusic = true,
}) {
  if (soundMode === 'silent') {
    if (kind === 'down' || kind === 'up' || kind === 'work' || kind === 'go') {
      vibratePulse(35, vibration);
    } else if (kind === 'finish') {
      vibratePulse([60, 50, 90], vibration);
    }
    return;
  }

  const useBeeps = soundMode === 'both' || soundMode === 'beeps';
  const useVoice = soundMode === 'both' || soundMode === 'voice';

  if (musicController && duckMusic && kind !== 'beat' && kind !== 'accent_beat') {
    musicController.duck(useVoice && voiceText ? 850 : 420);
  }

  if (useBeeps) {
    if (kind === 'down') playDownCue();
    else if (kind === 'up') playUpCue();
    else if (kind === 'work') playWorkStart();
    else if (kind === 'rest') playRestStart();
    else if (kind === 'tick') playCountdownTick(false);
    else if (kind === 'go') playCountdownTick(true);
    else if (kind === 'finish') playVictoryBell();
    else if (kind === 'beat') playMetronomeBeat(false);
    else if (kind === 'accent_beat') playMetronomeBeat(true);
  }

  if (useVoice && voiceText) {
    speakCueFr(voiceText, true);
  }

  if (vibration) {
    if (kind === 'down') vibratePulse(40, true);
    else if (kind === 'up') vibratePulse([22, 35, 22], true);
    else if (kind === 'work' || kind === 'go') vibratePulse(55, true);
    else if (kind === 'rest') vibratePulse(25, true);
    else if (kind === 'finish') vibratePulse([70, 60, 70, 60, 120], true);
  }
}

// ============================================================================
// CONTRÔLEUR LECTEUR MUSIQUE LOCALE AVEC AUTO-DUCKING FLUIDE
// ============================================================================

export class LocalMusicController {
  constructor() {
    this.audio = typeof Audio !== 'undefined' ? new Audio() : null;
    this.baseVolume = 0.85;
    this.duckTimeout = null;
    this.isLoaded = false;
    if (this.audio) {
      this.audio.preload = 'auto';
      this.audio.crossOrigin = 'anonymous';
    }
  }

  load(objectUrl, { volume = 0.85, loop = true } = {}) {
    if (!this.audio || !objectUrl) return;
    this.baseVolume = Math.min(1, Math.max(0.05, Number(volume) || 0.85));
    this.audio.src = objectUrl;
    this.audio.loop = Boolean(loop);
    this.audio.volume = this.baseVolume;
    this.isLoaded = true;
  }

  setVolume(volume) {
    this.baseVolume = Math.min(1, Math.max(0, Number(volume) || 0));
    if (this.audio && !this.duckTimeout) {
      this.audio.volume = this.baseVolume;
    }
  }

  // Déverrouille l'élément <audio> pendant le geste utilisateur avant un décompte de 5s
  primeForPlayback(startSeconds = 0) {
    if (!this.audio || !this.isLoaded) return;
    try {
      const prevVol = this.baseVolume;
      this.audio.volume = 0;
      const p = this.audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.audio.pause();
          this.audio.currentTime = Math.max(0, Number(startSeconds) || 0);
          this.audio.volume = prevVol;
        }).catch(() => {
          this.audio.volume = prevVol;
        });
      }
    } catch {
      // Ignore
    }
  }

  async playFrom(seconds = 0) {
    if (!this.audio || !this.isLoaded) return false;
    try {
      const target = Math.max(0, Number(seconds) || 0);
      if (Math.abs(this.audio.currentTime - target) > 0.35) {
        this.audio.currentTime = target;
      }
      this.audio.volume = this.baseVolume;
      await this.audio.play();
      return true;
    } catch {
      return false;
    }
  }

  async resume() {
    if (!this.audio || !this.isLoaded) return false;
    try {
      await this.audio.play();
      return true;
    } catch {
      return false;
    }
  }

  pause() {
    if (!this.audio) return;
    try {
      this.audio.pause();
    } catch {
      // Ignore
    }
  }

  seekTo(seconds) {
    if (!this.audio || !this.isLoaded) return;
    try {
      this.audio.currentTime = Math.max(0, Number(seconds) || 0);
    } catch {
      // Ignore
    }
  }

  getCurrentTime() {
    if (!this.audio || !this.isLoaded) return 0;
    return this.audio.currentTime || 0;
  }

  duck(durationMs = 650) {
    if (!this.audio || !this.isLoaded || this.audio.paused) return;
    clearTimeout(this.duckTimeout);
    this.audio.volume = Math.max(0.08, this.baseVolume * 0.26);
    this.duckTimeout = setTimeout(() => {
      this.duckTimeout = null;
      if (this.audio) {
        this.audio.volume = this.baseVolume;
      }
    }, durationMs);
  }

  destroy() {
    clearTimeout(this.duckTimeout);
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
      } catch {
        // Ignore
      }
    }
    this.isLoaded = false;
  }
}
