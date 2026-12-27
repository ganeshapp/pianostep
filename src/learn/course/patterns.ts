import type { Hand } from '../../core/types';
import { isBlackKey, midiToLabel } from '../../core/pitch';
import type { Track, Variant } from './score';

export const major = [0, 2, 4, 5, 7, 9, 11, 12];
const starts = [60, 67, 65, 62, 69, 64]; // C, G, F, D, A, E
const majorStarts = [60, 67, 65];

export function part(hand: Hand, keys: number[], fingers: string, pattern: string): Track {
  return { hand, keys, fingers, pattern };
}

export function variation(id: string, label: string, setup: string, ...tracks: Track[]): Variant {
  return { id, label, setup, tracks };
}

/** A new white-key position preserves finger movements but can change interval qualities. */
function whiteKeys(root: number): number[] {
  const keys: number[] = [];
  for (let midi = root; keys.length < 5; midi++) if (!isBlackKey(midi)) keys.push(midi);
  return keys;
}

function fixedPart(hand: Hand, root: number, pattern: string): Track {
  return part(hand, whiteKeys(root), hand === 'R' ? '12345' : '54321', pattern);
}

export function five(hand: Hand, pattern: string, downbeatVelocity?: number): Variant[] {
  return starts.map((base) => {
    const root = hand === 'R' ? base : base - 12;
    const track = fixedPart(hand, root, pattern);
    track.downbeatVelocity = downbeatVelocity;
    const start = midiToLabel(root);
    const finger = hand === 'R' ? 'Right thumb' : 'Left little finger';
    const end = midiToLabel(track.keys[4]);
    return variation(start.toLowerCase(), `${start}–${end}`,
      `${finger} on ${start}. Rest one finger on each white key up to ${end}.`, track);
  });
}

export function duet(right: string, left: string, roots = majorStarts): Variant[] {
  return roots.map((root) => {
    const low = midiToLabel(root - 12);
    const high = midiToLabel(root);
    return variation(high.toLowerCase(), `${low} + ${high}`,
      `Left little finger on ${low}, right thumb on ${high}. Cover five white keys with each hand.`,
      fixedPart('R', root, right), fixedPart('L', root - 12, left));
  });
}

export function shift(root: number, intervals: number[]): number[] {
  return intervals.map((semitones) => root + semitones);
}

/** Exact transposition for major scales. These keys share the same one-octave fingerings. */
export function scales(hands: 'R' | 'L' | 'both', pattern: string): Variant[] {
  return [60, 67, 62, 69, 64].map((root) => {
    const name = midiToLabel(root)[0];
    const high = shift(root, major);
    const low = shift(root - 12, major);
    const parts: Track[] = [];
    const places: string[] = [];
    if (hands !== 'L') {
      parts.push(part('R', high, '12312345', pattern));
      places.push(`right thumb on ${midiToLabel(root)}`);
    }
    if (hands !== 'R') {
      parts.push(part('L', low, '54321321', pattern));
      places.push(`left little finger on ${midiToLabel(root - 12)}`);
    }
    const black = high.filter((midi, i) => isBlackKey(midi) && pattern.includes(String(i + 1)));
    const accidentals = black.length ? `Use ${black.map((key) => midiToLabel(key).slice(0, -1)).join(', ')} on the black keys.` : 'Use only white keys.';
    return variation(name.toLowerCase(), `${name} major`, `Place your ${places.join(' and ')}. ${accidentals}`, ...parts);
  });
}

/** Root, third and fifth, optionally extending to the octave above. */
export function triads(
  hand: Hand, pattern: string, quality: 'major' | 'minor' | 'either', octave = false,
): Variant[] {
  const majorKeys = quality === 'minor' ? [] : starts;
  const minorKeys = quality === 'major' ? [] : [69, 62, 64];
  return [...majorKeys.map((key) => ({ key, minor: false })), ...minorKeys.map((key) => ({ key, minor: true }))]
    .map(({ key, minor }) => {
      const root = hand === 'R' ? key : key - 12;
      const notes = shift(root, [0, minor ? 3 : 4, 7, ...(octave ? [12] : [])]);
      const label = `${midiToLabel(key)[0]} ${minor ? 'minor' : 'major'}`;
      const fingers = octave
        ? hand === 'R' ? '1235' : isBlackKey(notes[1]) ? '5321' : '5421'
        : hand === 'R' ? '135' : '531';
      const start = hand === 'R' ? 'Right thumb' : 'Left little finger';
      const setup = octave
        ? `${start} on ${midiToLabel(root)}. Use ${fingers.split('').join('–')} as you move up to ${midiToLabel(root + 12)}.`
        : `${start} on ${midiToLabel(root)}. Line up fingers ${fingers.split('').join('–')} with ${notes.map(midiToLabel).join(', ')}.`;
      return variation(label.replace(' ', '-').toLowerCase(), label, setup, part(hand, notes, fingers, pattern));
    });
}
