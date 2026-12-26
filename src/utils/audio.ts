// Lightweight Web Audio API synthesizer for the Piezo Buzzer component.
// Respects mute state and cleans up cleanly when simulation stops.

let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function updateBuzzerAudio(frequencyHz: number | null, muted: boolean): void {
  if (muted || frequencyHz === null || !Number.isFinite(frequencyHz) || frequencyHz < 100) {
    stopBuzzerAudio();
    return;
  }

  const ctx = ensureContext();
  if (!ctx) return;

  const freq = Math.min(4000, Math.max(200, frequencyHz));
  if (!oscillator || !gainNode) {
    oscillator = ctx.createOscillator();
    gainNode = ctx.createGain();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.03, ctx.currentTime);
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start();
  } else {
    oscillator.frequency.setTargetAtTime(freq, ctx.currentTime, 0.02);
    gainNode.gain.setTargetAtTime(0.03, ctx.currentTime, 0.02);
  }
}

export function stopBuzzerAudio(): void {
  if (gainNode && audioCtx) {
    try {
      gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015);
    } catch {
      // Ignore already-closed context errors
    }
  }
  if (oscillator) {
    try {
      oscillator.stop();
      oscillator.disconnect();
    } catch {
      // Ignore already-stopped oscillator
    }
    oscillator = null;
  }
  if (gainNode) {
    try {
      gainNode.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    gainNode = null;
  }
}

export interface ActiveSpeakerAudio {
  id: string;
  band: 'bass' | 'mid' | 'treble';
  freqHz: number;
  volume: number; // 0..1
}

interface SpeakerVoice {
  osc: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  band: 'bass' | 'mid' | 'treble';
}

const speakerVoices = new Map<string, SpeakerVoice>();

const BAND_FILTER_MAP: Record<
  'bass' | 'mid' | 'treble',
  { type: BiquadFilterType; freq: number; q: number; wave: OscillatorType; maxGain: number }
> = {
  bass: { type: 'lowpass', freq: 220, q: 1.5, wave: 'triangle', maxGain: 0.085 },
  mid: { type: 'bandpass', freq: 900, q: 1.3, wave: 'sawtooth', maxGain: 0.045 },
  treble: { type: 'highpass', freq: 2500, q: 1.0, wave: 'sine', maxGain: 0.032 },
};

/** Phát âm thanh offline phân biệt rõ dải Bass / Mid / Treble cho từng loa đang hoạt động */
export function updateSpeakerAudio(speakers: ActiveSpeakerAudio[], muted: boolean): void {
  if (muted || speakers.length === 0) {
    stopSpeakerAudio();
    return;
  }
  const ctx = ensureContext();
  if (!ctx) return;

  const activeIds = new Set(speakers.map((s) => s.id));
  for (const [id, voice] of speakerVoices.entries()) {
    if (!activeIds.has(id)) {
      stopSingleSpeakerVoice(voice);
      speakerVoices.delete(id);
    }
  }

  for (const spk of speakers) {
    const spec = BAND_FILTER_MAP[spk.band];
    const freq = Math.max(40, Math.min(8000, Number.isFinite(spk.freqHz) ? spk.freqHz : 850));
    const targetGain = Math.max(0.005, Math.min(1, spk.volume)) * spec.maxGain;
    const existing = speakerVoices.get(spk.id);

    if (!existing || existing.band !== spk.band) {
      if (existing) {
        stopSingleSpeakerVoice(existing);
        speakerVoices.delete(spk.id);
      }
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = spec.wave;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      filter.type = spec.type;
      filter.frequency.setValueAtTime(spec.freq, ctx.currentTime);
      filter.Q.setValueAtTime(spec.q, ctx.currentTime);
      gain.gain.setValueAtTime(targetGain, ctx.currentTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      speakerVoices.set(spk.id, { osc, filter, gain, band: spk.band });
    } else {
      existing.osc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.025);
      existing.gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.03);
    }
  }
}

function stopSingleSpeakerVoice(voice: SpeakerVoice): void {
  try {
    if (audioCtx) voice.gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015);
  } catch {
    // Ignore context closed errors
  }
  try {
    voice.osc.stop();
    voice.osc.disconnect();
    voice.filter.disconnect();
    voice.gain.disconnect();
  } catch {
    // Ignore disconnect errors
  }
}

export function stopSpeakerAudio(): void {
  for (const voice of speakerVoices.values()) {
    stopSingleSpeakerVoice(voice);
  }
  speakerVoices.clear();
}

