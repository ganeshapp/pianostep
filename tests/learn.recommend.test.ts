import { describe, expect, it } from 'vitest';
import { deriveSteps } from '../src/core/actions/derive';
import { HANDS, type Hand } from '../src/core/types';
import { units } from '../src/learn/curriculum';
import { recommend } from '../src/learn/recommend';
import { L, R, buildScore, type PressSpec } from './helpers/pressBuilder';

const ids = new Set(units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id)));

function line(hand: Hand, keys: number[], start = 0) {
  return keys.map((key, i) => ({ hand, key, start: start + i, end: start + i + 1 }));
}

function find(specs: PressSpec[], hands: readonly Hand[] = HANDS) {
  const sequence = deriveSteps(buildScore(specs), hands, null);
  const matches = recommend(sequence);
  for (const { lessonId, reason, stepIndex } of matches) {
    expect(ids.has(lessonId)).toBe(true);
    expect(reason).not.toMatch(/[A-G]#?\d/);
    expect(sequence.steps[stepIndex].releaseOnly).toBe(false);
  }
  return matches;
}

describe('passage-specific lesson suggestions', () => {
  it('allows a passage to have no matches and never mixes the hands to fabricate a pattern', () => {
    expect(find([])).toEqual([]);
    expect(find([R(60, 0, 1), L(64, 1, 2), R(67, 2, 3)])).toEqual([]);
    expect(find([L(48, 0, 1), L(60, 8, 9)])).toEqual([]);
    expect(find([R(60, 0, 1), R(60, 1, 2)])).toEqual([]);
  });

  it('separates block chords, broken chords, added notes and inverted or doubled shapes', () => {
    expect(find([R(62, 0, 1), R(66, 0, 1), R(69, 0, 1)])).toMatchObject([{ lessonId: 'major-triad' }]);
    expect(find([R(62, 0, 1), R(65, 0, 1), R(69, 0, 1)])).toMatchObject([{ lessonId: 'minor-triad' }]);
    expect(find([L(48, 0, 1), L(52, 0, 1), L(55, 0, 1)])).toMatchObject([{ lessonId: 'left-triad' }]);
    expect(find(line('R', [69, 65, 62]))).toMatchObject([{ lessonId: 'right-broken' }]);
    expect(find([R(60, 0, 3), R(64, 1, 3), R(67, 2, 3)])).toEqual([]);
    expect(find([R(64, 0, 1), R(67, 0, 1), R(72, 0, 1)])).toEqual([]);
    expect(find([L(48, 0, 1), L(60, 0, 1)])).toEqual([]);
    expect(find([R(60, 0, 1), R(64, 0, 1), R(67, 0, 1), R(72, 0, 1)])).toEqual([]);
  });

  it('recognises exact whole patterns over shorter fragments', () => {
    expect(find(line('L', [60, 55, 51, 48]))).toMatchObject([{ lessonId: 'left-arpeggio', stepIndex: 0 }]);
    expect(find(line('L', [48, 55, 52, 55]))).toMatchObject([{ lessonId: 'alberti' }]);
    expect(find(line('L', [55, 52, 55, 48]))).toEqual([]);
    expect(find(line('R', [74, 73, 71, 69, 67, 66, 64, 62]))).toMatchObject([{ lessonId: 'right-scale' }]);
    expect(find(line('R', [60, 62, 64, 65, 67]))).toMatchObject([{ lessonId: 'right-walk' }]);
    expect(find(line('R', [60, 62, 64, 62, 67]))).toEqual([]);
  });

  it('needs continuous single-note support across at least three fresh attacks in the other hand', () => {
    const moving = line('R', [64, 65, 64]);
    const duet = [...moving, L(48, 0, 3)];
    expect(find(duet)).toMatchObject([{ lessonId: 'bass-anchor', stepIndex: 0 }]);
    expect(find(duet, ['R'])).toEqual([]);
    expect(find(duet, ['L'])).toEqual([]);
    expect(find([...moving, L(48, 0, 2)])).toEqual([]);
    expect(find([...moving, L(48, 0, 2), L(48, 2, 3)])).toEqual([]);
    expect(find([...moving, L(48, 0, 3), L(55, 0, 3)])).toEqual([]);
    expect(find([R(72, 0, 4), ...line('L', [48, 50, 48], 1)])).toMatchObject([{ lessonId: 'right-anchor' }]);
  });

  it('ignores carried keys and reports the actual first step even after a release-only column', () => {
    const sequence = deriveSteps(buildScore([
      L(48, 15, 21), R(60, 15, 17), R(72, 17, 18), R(72, 18, 19), R(72, 19, 20),
      R(72, 20, 21), R(60, 22, 23), R(72, 24, 25),
    ]), HANDS, { startOcc: 1, endOcc: 1 });
    expect(recommend(sequence)).toMatchObject([
      { lessonId: 'right-octaves', stepIndex: 4 },
      { lessonId: 'double-taps', stepIndex: 1 },
    ]);
  });

  it('limits suggestions to three distinct skills, preferring stronger matches over repetition', () => {
    const matches = find([
      ...line('R', [60, 60, 60, 72, 67, 64, 60, 72]),
      L(48, 0, 4),
    ]);
    expect(matches.map((m) => [m.lessonId, m.stepIndex])).toEqual([
      ['right-arpeggio', 3], ['bass-anchor', 0], ['right-octaves', 2],
    ]);
  });
});
