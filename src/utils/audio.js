// Christmas Audio Engine:
// - Plays custom /music/christmas.mp3 if user places one in public/music/christmas.mp3
// - Otherwise plays a gentle synthesized Web Audio Christmas music box (Jingle Bells & We Wish You a Merry Christmas)
// - Also provides crisp spinning ticks and celebratory bell fanfare SFX

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50,
};

// Jingle Bells + We Wish You a Merry Christmas medley [note, beats]
const CHRISTMAS_MELODY = [
  // Jingle Bells chorus
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
  // Short rest
  [null, 2],
  // We Wish You a Merry Christmas
  ['G4', 1], ['C5', 1], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
  ['A4', 1], ['A4', 1], ['A4', 1],
  ['D5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5],
  ['B4', 1], ['G4', 1], ['G4', 1],
  ['E5', 1], ['E5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5],
  ['C5', 1], ['A4', 1], ['G4', 0.5], ['G4', 0.5],
  ['A4', 1], ['D5', 1], ['B4', 1], ['C5', 3],
  [null, 2],
];

class ChristmasAudioEngine {
  constructor() {
    this.ctx = null;
    this.bgPlaying = false;
    this.sfxEnabled = true;
    this.timerId = null;
    this.noteIndex = 0;
    this.customAudio = null;
    this.tracks = [];
    this.trackIndex = 0;
    this.hasCustomMusic = false;
    this.checkedCustom = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  loadTrack(index) {
    if (!this.tracks.length) return;
    this.trackIndex = index % this.tracks.length;
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.onended = null;
    }
    this.customAudio = new Audio(this.tracks[this.trackIndex]);
    this.customAudio.volume = 0.45;
    this.customAudio.loop = this.tracks.length === 1;
    if (this.tracks.length > 1) {
      this.customAudio.onended = () => {
        if (!this.bgPlaying) return;
        this.loadTrack(this.trackIndex + 1);
        this.customAudio.play().catch(() => {});
      };
    }
  }

  async checkCustomMusic() {
    if (this.checkedCustom) return this.hasCustomMusic;
    this.checkedCustom = true;
    try {
      const res = await fetch('/api/music-check');
      const data = await res.json();
      const tracks = Array.isArray(data.tracks) && data.tracks.length > 0
        ? data.tracks
        : data.url
        ? [data.url]
        : [];
      if (data.hasCustomMusic && tracks.length > 0) {
        this.hasCustomMusic = true;
        this.tracks = tracks;
        this.loadTrack(0);
      }
    } catch {
      this.hasCustomMusic = false;
    }
    return this.hasCustomMusic;
  }

  playBellNote(freq, durationSec, volume = 0.085) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;

    // Warm celesta / music-box timbre (fundamental + gentle 2nd harmonic)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.25, durationSec * 1.15));

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + Math.max(0.3, durationSec * 1.2));
    osc2.stop(now + Math.max(0.3, durationSec * 1.2));
  }

  scheduleNextNote() {
    if (!this.bgPlaying) return;
    const [note, beats] = CHRISTMAS_MELODY[this.noteIndex];
    const beatMs = 310;
    const durMs = beats * beatMs;

    if (note && NOTE_FREQ[note]) {
      this.playBellNote(NOTE_FREQ[note], durMs / 1000, 0.075);
    }

    this.noteIndex = (this.noteIndex + 1) % CHRISTMAS_MELODY.length;
    this.timerId = setTimeout(() => this.scheduleNextNote(), durMs);
  }

  async startMusic() {
    if (this.bgPlaying) return;
    this.bgPlaying = true;
    await this.checkCustomMusic();

    if (this.hasCustomMusic && this.customAudio) {
      try {
        await this.customAudio.play();
        return;
      } catch {
        // Fallback to synth if blocked
      }
    }

    this.ensureContext();
    this.scheduleNextNote();
  }

  stopMusic() {
    this.bgPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
  }

  async toggleMusic() {
    if (this.bgPlaying) {
      this.stopMusic();
      return false;
    } else {
      await this.startMusic();
      return true;
    }
  }

  playSpinTick(pitchBoost = 1) {
    if (!this.sfxEnabled) return;
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 * pitchBoost, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);

      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // ignore audio errors
    }
  }

  playWinFanfare() {
    if (!this.sfxEnabled) return;
    try {
      this.ensureContext();
      const chord = [
        { note: 'C5', delay: 0, dur: 0.25 },
        { note: 'E5', delay: 90, dur: 0.25 },
        { note: 'G5', delay: 180, dur: 0.25 },
        { note: 'C6', delay: 280, dur: 0.75 },
        { note: 'E5', delay: 280, dur: 0.75 },
        { note: 'G5', delay: 280, dur: 0.75 },
        { note: 'A5', delay: 470, dur: 0.3 },
        { note: 'C6', delay: 620, dur: 1.0 },
      ];
      chord.forEach(({ note, delay, dur }) => {
        setTimeout(() => {
          this.playBellNote(NOTE_FREQ[note], dur, 0.14);
        }, delay);
      });
    } catch {
      // ignore audio errors
    }
  }
}

export const christmasAudio = new ChristmasAudioEngine();
