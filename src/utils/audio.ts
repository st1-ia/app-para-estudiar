/**
 * Synthesizes browser-native sound effects using the Web Audio API.
 * Guaranteed to be fast, responsive, and lightweight without loading static assets.
 */

let isAudioEnabled = true;

export function toggleAudio(enabled: boolean): void {
  isAudioEnabled = enabled;
}

export function playSound(type: "correct" | "incorrect" | "victory" | "click"): void {
  if (!isAudioEnabled) return;

  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return;

  const ctx = new AudioContextClass();
  const dest = ctx.destination;

  const playTone = (
    freq: number,
    start: number,
    duration: number,
    optType: OscillatorType = "sine",
    volume = 0.15
  ) => {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = optType;
    osc.frequency.setValueAtTime(freq, start);

    gainNode.gain.setValueAtTime(volume, start);
    // Smooth fade-out to prevent popping
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gainNode);
    gainNode.connect(dest);

    osc.start(start);
    osc.stop(start + duration);
  };

  const now = ctx.currentTime;

  switch (type) {
    case "click":
      // A short, subtle high-pitch click
      playTone(1200, now, 0.05, "sine", 0.08);
      break;

    case "correct":
      // Ascending cheer: C5 -> E5 -> G5 -> C6
      playTone(523.25, now, 0.1, "sine"); // C5
      playTone(659.25, now + 0.08, 0.1, "sine"); // E5
      playTone(783.99, now + 0.16, 0.1, "sine"); // G5
      playTone(1046.50, now + 0.24, 0.25, "sine"); // C6
      break;

    case "incorrect":
      // Low descending buzz combo
      playTone(220, now, 0.15, "sawtooth", 0.1); // A3
      playTone(180, now + 0.08, 0.2, "sawtooth", 0.1); // F3ish
      break;

    case "victory":
      // Cheerful fanfare: G4 -> C5 -> E5 -> G5 -> C6 (long hold)
      playTone(392.00, now, 0.12, "sine"); // G4
      playTone(523.25, now + 0.1, 0.12, "sine"); // C5
      playTone(659.25, now + 0.2, 0.12, "sine"); // E5
      playTone(783.99, now + 0.3, 0.12, "sine"); // G5
      playTone(1046.50, now + 0.4, 0.4, "sine", 0.2); // C6
      // Secondary harmony oscillators
      playTone(1318.51, now + 0.4, 0.4, "triangle", 0.05); // E6
      break;
  }
}
