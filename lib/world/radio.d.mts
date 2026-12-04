export type RadioTrackId = 'flute' | 'guitar' | 'rap' | 'house' | 'reggae' | 'world';
export const RADIO_TRACKS: {
  id: RadioTrackId;
  emoji: string;
  label: string;
  src: string;
  playlist?: string[];
}[];
export function radioTrack(id: string): (typeof RADIO_TRACKS)[number];

export function radioSource(id: string, index?: number): string;
export type RadioSong = { id: string; station: RadioTrackId; src: string };
export const RADIO_SONGS: RadioSong[];
export class RadioPlayback {
  constructor(station?: RadioTrackId, random?: () => number);
  readonly current: RadioSong;
  shuffled: boolean;
  select(station: RadioTrackId): RadioSong;
  setShuffle(enabled: boolean): void;
  next(): RadioSong;
}
