
import { Song } from './types';

export const SONGS: Song[] = [
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    composer: 'Ludwig van Beethoven',
    bpm: 120,
    notes: [
      { pitch: 'E4', duration: '4n' }, { pitch: 'E4', duration: '4n' }, { pitch: 'F4', duration: '4n' }, { pitch: 'G4', duration: '4n' },
      { pitch: 'G4', duration: '4n' }, { pitch: 'F4', duration: '4n' }, { pitch: 'E4', duration: '4n' }, { pitch: 'D4', duration: '4n' },
      { pitch: 'C4', duration: '4n' }, { pitch: 'C4', duration: '4n' }, { pitch: 'D4', duration: '4n' }, { pitch: 'E4', duration: '4n' },
      { pitch: 'E4', duration: '4n.' }, { pitch: 'D4', duration: '8n' }, { pitch: 'D4', duration: '2n' }
    ]
  },
  {
    id: 'twinkle',
    title: 'Twinkle Twinkle Little Star',
    composer: 'Traditional',
    bpm: 100,
    notes: [
      { pitch: 'C4', duration: '4n' }, { pitch: 'C4', duration: '4n' }, { pitch: 'G4', duration: '4n' }, { pitch: 'G4', duration: '4n' },
      { pitch: 'A4', duration: '4n' }, { pitch: 'A4', duration: '4n' }, { pitch: 'G4', duration: '2n' },
      { pitch: 'F4', duration: '4n' }, { pitch: 'F4', duration: '4n' }, { pitch: 'E4', duration: '4n' }, { pitch: 'E4', duration: '4n' },
      { pitch: 'D4', duration: '4n' }, { pitch: 'D4', duration: '4n' }, { pitch: 'C4', duration: '2n' }
    ]
  },
  {
    id: 'clair-de-lune',
    title: 'Clair de Lune',
    composer: 'Claude Debussy',
    bpm: 60,
    notes: [
      { pitch: 'F5', duration: '4n' }, { pitch: 'Eb5', duration: '4n' }, { pitch: 'Db5', duration: '4n' },
      { pitch: 'Ab4', duration: '2n' }, { pitch: 'F4', duration: '4n' }, { pitch: 'Eb4', duration: '2n' }
    ]
  }
];
