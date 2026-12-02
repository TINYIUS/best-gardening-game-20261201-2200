// All sound is synthesized with WebAudio: no audio files, no network.
// A soft pentatonic music loop runs under the game and can be muted with M.
const MUSIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const MUSIC_STEP_SECONDS = 0.42;

export function createAudio() {
  return {
    context: null,
    enabled: true,
    musicTimer: null,
    musicStep: 0,
    started: false,
  };
}

/** Create the audio context on the first user gesture (browsers require it). */
export function ensureAudio(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return;
  }
  try {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    audio.context = new Context();
    startMusic(audio);
  } catch {
    audio.context = null;
  }
}

function tone(audio, frequency, seconds, type, volume, when) {
  if (!audio.context || !audio.enabled) return;
  const start = audio.context.currentTime + (when ?? 0);
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  oscillator.type = type ?? 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume ?? 0.12, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain);
  gain.connect(audio.context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.05);
}

function startMusic(audio) {
  if (audio.musicTimer !== null) return;
  audio.musicTimer = window.setInterval(() => {
    if (!audio.enabled || !audio.context) return;
    const note = MUSIC_NOTES[audio.musicStep % MUSIC_NOTES.length];
    const chord = audio.musicStep % 4 === 0;
    tone(audio, note, 0.5, 'triangle', 0.035);
    if (chord) tone(audio, note / 2, 0.8, 'sine', 0.03);
    audio.musicStep += 1;
  }, MUSIC_STEP_SECONDS * 1000);
}

export function playPlantSound(audio) {
  tone(audio, 392, 0.12, 'sine', 0.1);
  tone(audio, 523.25, 0.16, 'sine', 0.09, 0.07);
}

export function playWaterSound(audio) {
  tone(audio, 880, 0.18, 'sine', 0.05);
  tone(audio, 659.25, 0.22, 'sine', 0.06, 0.08);
  tone(audio, 523.25, 0.26, 'sine', 0.06, 0.16);
}

export function playHarvestSound(audio) {
  tone(audio, 523.25, 0.12, 'triangle', 0.12);
  tone(audio, 659.25, 0.12, 'triangle', 0.12, 0.08);
  tone(audio, 783.99, 0.2, 'triangle', 0.13, 0.16);
}

export function playCoinSound(audio) {
  tone(audio, 1046.5, 0.1, 'square', 0.04);
  tone(audio, 1318.5, 0.16, 'square', 0.04, 0.07);
}

export function playPestSound(audio) {
  tone(audio, 220, 0.1, 'sawtooth', 0.05);
  tone(audio, 174, 0.14, 'sawtooth', 0.05, 0.06);
}

export function playDaySound(audio) {
  tone(audio, 523.25, 0.2, 'sine', 0.09);
  tone(audio, 783.99, 0.3, 'sine', 0.09, 0.14);
}

export function playGameOverSound(audio) {
  tone(audio, 392, 0.3, 'triangle', 0.11);
  tone(audio, 329.63, 0.3, 'triangle', 0.11, 0.25);
  tone(audio, 261.63, 0.55, 'triangle', 0.11, 0.5);
}

export function toggleMute(audio) {
  audio.enabled = !audio.enabled;
  return audio.enabled;
}
