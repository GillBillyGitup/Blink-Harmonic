
export interface Note {
  pitch: string;
  duration: string;
  time?: number;
}

export interface Song {
  id: string;
  title: string;
  composer: string;
  notes: Note[];
  bpm: number;
}

export enum EyeState {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  UNKNOWN = 'UNKNOWN'
}

export enum PlaybackMode {
  FERMATA = 'FERMATA',
  CONTINUOUS = 'CONTINUOUS'
}
