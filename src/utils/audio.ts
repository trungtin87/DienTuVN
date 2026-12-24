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
