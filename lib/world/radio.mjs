export const RADIO_TRACKS = [
  { id: 'flute', emoji: '🪈', label: 'Flute', src: '/world/audio/el-condor-pasa.mp3' },
  {
    id: 'guitar',
    emoji: '🎸',
    label: 'Guitar',
    src: '/world/audio/country-relaxin.mp3',
    playlist: [
      '/world/audio/country-relaxin.mp3',
      '/world/audio/hey-gypsy.mp3',
      '/world/audio/guitar-3.mp3',
    ],
  },
  {
    id: 'rap',
    emoji: '🎤',
    label: 'Rap',
    src: '/world/audio/rap.mp3',
    playlist: ['/world/audio/rap.mp3', '/world/audio/rap-2.mp3', '/world/audio/rap-3.mp3'],
  },
  {
    id: 'house',
    emoji: '🪩',
    label: 'House',
    src: '/world/audio/house.mp3',
    playlist: [
      '/world/audio/house.mp3',
      '/world/audio/house-2.mp3',
      '/world/audio/house-3.mp3',
      '/world/audio/house-4.mp3',
      '/world/audio/house-5.mp3',
    ],
  },
  {
    id: 'reggae',
    emoji: '🌴',
    label: 'Reggae',
    src: '/world/audio/reggae.mp3',
    playlist: ['/world/audio/reggae.mp3', '/world/audio/reggae-2.mp3'],
  },
  {
    id: 'world',
    emoji: '🌎',
    label: 'World music',
    src: '/world/audio/world.mp3',
    playlist: ['/world/audio/world.mp3', '/world/audio/world-2.mp3'],
  },
];
export function radioTrack(id) {
  return RADIO_TRACKS.find((t) => t.id === id) || RADIO_TRACKS[0];
}

export function radioSource(id, index = 0) {
  const t = radioTrack(id);
  const list = t.playlist || [t.src];
  return list[((index % list.length) + list.length) % list.length];
}

export const RADIO_SONGS = RADIO_TRACKS.flatMap((t) =>
  (t.playlist || [t.src]).map((src, index) => ({ id: t.id + ':' + index, station: t.id, src })),
);
export class RadioPlayback {
  constructor(station = 'guitar', random = Math.random) {
    this.random = random;
    this.index = Math.max(
      0,
      RADIO_SONGS.findIndex((s) => s.station === station),
    );
    this.shuffled = false;
    this.bag = [];
  }
  get current() {
    return RADIO_SONGS[this.index];
  }
  makeBag(excludeCurrent) {
    const bag = RADIO_SONGS.map((_, i) => i).filter((i) => !excludeCurrent || i !== this.index);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (!excludeCurrent && bag[0] === this.index && bag.length > 1)
      [bag[0], bag[1]] = [bag[1], bag[0]];
    return bag;
  }
  select(station) {
    const index = RADIO_SONGS.findIndex((s) => s.station === station);
    this.index = Math.max(0, index);
    if (this.shuffled) this.bag = this.makeBag(true);
    return this.current;
  }
  setShuffle(enabled) {
    if (this.shuffled === enabled) return;
    this.shuffled = enabled;
    this.bag = enabled ? this.makeBag(true) : [];
  }
  next() {
    if (this.shuffled) {
      if (!this.bag.length) this.bag = this.makeBag(false);
      this.index = this.bag.shift();
    } else this.index = (this.index + 1) % RADIO_SONGS.length;
    return this.current;
  }
}
