import { RadioPlayback, type RadioTrackId } from './radio.mjs';
// Locally synthesized ambience, not a claimed field recording. The graph is
// created only from a user gesture and stays quiet beneath the photographs.
export class WorldSound {
  private sleep: ReturnType<typeof setTimeout> | null = null;
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private insects: GainNode | null = null;
  private music: HTMLAudioElement | null = null;
  private playback = new RadioPlayback('guitar');
  onStationChange: ((station: RadioTrackId) => void) | null = null;
  setTrack(id: RadioTrackId) {
    this.playback.select(id);
    this.changeSource();
  }
  skip() {
    this.playback.next();
    this.changeSource();
  }
  setShuffle(enabled: boolean) {
    this.playback.setShuffle(enabled);
  }
  private changeSource() {
    this.onStationChange?.(this.playback.current.station);
    if (this.music) {
      this.music.pause();
      this.music.src = this.playback.current.src;
      this.music.load();
      this.update();
    }
  }
  private ducked = false;
  private enabled = true;
  private active = false;
  private night = false;
  ensure() {
    if (typeof window === 'undefined') return;
    try {
      if (!this.music) {
        this.music = new Audio(this.playback.current.src);
        this.music.loop = false;
        this.music.onended = () => this.skip();
        this.music.preload = 'metadata';
        this.music.volume = 0.32;
      }
      if (!this.context) {
        const Audio =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Audio) return;
        const c = (this.context = new Audio()),
          master = (this.master = c.createGain());
        master.gain.value = 0;
        master.connect(c.destination);
        const buffer = c.createBuffer(2, c.sampleRate * 28, c.sampleRate);
        for (let channel = 0; channel < 2; channel++) {
          const a = buffer.getChannelData(channel);
          let slow = 0;
          for (let i = 0; i < a.length; i++) {
            slow = slow * 0.985 + (Math.random() * 2 - 1) * 0.015;
            a[i] = slow * 2.5;
          }
          const end = a[a.length - 1] - a[0];
          for (let i = 0; i < a.length; i++) a[i] -= (end * i) / (a.length - 1);
        }
        const source = c.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const low = c.createBiquadFilter();
        low.type = 'lowpass';
        low.frequency.value = 1100;
        low.Q.value = 0.5;
        const high = c.createBiquadFilter();
        high.type = 'highpass';
        high.frequency.value = 90;
        const breeze = c.createGain();
        breeze.gain.value = 0.7;
        source.connect(low).connect(high).connect(breeze).connect(master);
        source.start();
        const lfo = c.createOscillator(),
          depth = c.createGain();
        lfo.frequency.value = 0.037;
        depth.gain.value = 0.24;
        lfo.connect(depth).connect(breeze.gain);
        lfo.start();
        const bug = (this.insects = c.createGain());
        bug.gain.value = 0;
        bug.connect(master);
        const chirps = c.createBuffer(1, c.sampleRate * 11, c.sampleRate),
          a = chirps.getChannelData(0);
        for (let i = 0; i < a.length; i++) {
          const t = i / c.sampleRate,
            p = t % 3.6,
            env = p < 1.3 ? Math.max(0, Math.sin(p * 23)) ** 8 : 0;
          a[i] = Math.sin(2 * Math.PI * 4200 * t + Math.sin(t * 31) * 0.3) * env * 0.045;
        }
        const insect = c.createBufferSource();
        insect.buffer = chirps;
        insect.loop = true;
        insect.connect(bug);
        insect.start();
      }
      this.context.resume().catch(() => {});
      this.update();
    } catch {
      this.context = null;
    }
  }
  setEnabled(value: boolean) {
    this.enabled = value;
    if (value) this.ensure();
    this.update();
  }
  setActive(value: boolean) {
    this.active = value;
    this.update();
  }
  setDucked(value: boolean) {
    if (value !== this.ducked) {
      this.ducked = value;
      this.update();
    }
  }
  setNight(value: boolean) {
    this.night = value;
    this.update();
  }
  private update() {
    const musicAudible = this.enabled && this.active && !document.hidden;
    if (this.music) {
      this.music.volume = this.ducked ? 0.035 : 0.32;
      if (musicAudible) this.music.play().catch(() => {});
      else this.music.pause();
    }
    if (!this.context || !this.master) return;
    const audible = this.enabled && this.active && !document.hidden;
    if (this.sleep) {
      clearTimeout(this.sleep);
      this.sleep = null;
    }
    if (audible) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    } else
      this.sleep = setTimeout(() => {
        if (this.context?.state === 'running') this.context.suspend().catch(() => {});
      }, 1500);
    const t = this.context.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(
      this.enabled && this.active && !document.hidden ? 0.07 : 0,
      t,
      0.45,
    );
    this.insects?.gain.setTargetAtTime(this.night ? 0.22 : 0, t, 0.8);
  }
  firework() {
    this.ensure();
    if (!this.context || !this.master) return;
    const c = this.context,
      delay = c.currentTime + 1.4,
      buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      a = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < a.length; i++) {
      brown = (brown + (Math.random() * 2 - 1) * 0.04) / 1.04;
      const t = i / c.sampleRate;
      a[i] = (brown * 1.4 + Math.sin(t * 2 * Math.PI * 48) * 0.14) * Math.exp(-t * 4);
    }
    for (const offset of [0, 0.5, 1, 1.7, 2.4, 3.1, 4.2, 4.8, 5.4, 6.1, 6.25, 6.45, 6.6, 6.8, 7]) {
      const source = c.createBufferSource();
      source.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const gain = c.createGain();
      gain.gain.value = 0.28;
      source.connect(filter).connect(gain).connect(this.master);
      source.start(delay + offset);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    }
  }
  dispose() {
    this.onStationChange = null;
    if (this.sleep) clearTimeout(this.sleep);
    this.sleep = null;
    if (this.music) this.music.onended = null;
    this.music?.pause();
    this.music?.removeAttribute('src');
    this.music?.load();
    this.music = null;
    this.context?.close();
    this.context = null;
  }
}
