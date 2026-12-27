import { describe, expect, it } from 'vitest';
import { deriveSteps } from '../src/core/actions/derive';
import { roundTrip } from '../src/core/actions/interpret';
import { listenStepTimes } from '../src/core/actions/timing';
import { isBlackKey, midiFromSpelled } from '../src/core/pitch';
import { handsOf, type Hand } from '../src/core/types';
import { generateExercise, units } from '../src/learn/curriculum';

const lessons = units.flatMap((unit) => unit.lessons);
function drill(id: string, variantIndex = 0) {
  const lesson = lessons.find((l) => l.id === id)!;
  return generateExercise(lesson, lesson.variants[variantIndex]);
}

describe('guided curriculum', () => {
  it('uses stable, distinct ids and offers a choice of positions for every lesson', () => {
    expect(new Set(units.map((unit) => unit.id)).size).toBe(units.length);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length);
    expect(lessons.length).toBeGreaterThanOrEqual(50);
    for (const lesson of lessons) {
      expect(lesson.id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(lesson.startBpm).toBeLessThanOrEqual(lesson.targetBpm);
      expect(lesson.startBpm).toBeGreaterThan(0);
      expect(lesson.minutes).toBeGreaterThan(0);
      expect(lesson.variants.length).toBeGreaterThan(1);
      expect(new Set(lesson.variants.map((v) => v.id)).size).toBe(lesson.variants.length);
      for (const text of [lesson.title, lesson.why, lesson.tip, lesson.goal, ...lesson.variants.map((v) => v.setup)]) {
        expect(text.trim()).not.toBe('');
      }
    }
  });

  it.each(units)('compiles every variation in $title to playable steps with fingering', (unit) => {
    for (const lesson of unit.lessons) {
      const hands = handsOf(lesson.hands);
      const versions = new Set<string>();
      for (const variant of lesson.variants) {
        const { score, fingerAt } = generateExercise(lesson, variant);
        const context = `${lesson.id} / ${variant.id}`;
        expect(score.warnings, context).toEqual([]);
        expect(score.readiness, context).toBe('ready');
        expect(score.tempo.points, context).toEqual([{ tick: 0, qpm: lesson.targetBpm }]);
        expect(score.endTick).toBe(score.measures.length * score.tempo.ticksPerQuarter * 4);
        expect(score.presses[0].startTick).toBe(0);
        expect(score.range!.min).toBeGreaterThanOrEqual(48);
        expect(score.range!.max).toBeLessThanOrEqual(84);
        expect(score.presses).toHaveLength(score.source.notes.length);
        expect(score.source.notes.every((n) => n.midi === midiFromSpelled(n.spelled))).toBe(true);
        expect(new Set(score.presses.map((p) => p.hand))).toEqual(new Set(hands));
        versions.add(JSON.stringify(score.presses));
        const seq = deriveSteps(score, hands, null);
        expect(roundTrip(seq).mismatches, context).toEqual([]);
        for (const step of seq.steps) {
          const right = step.heldAfter.R ?? [];
          const left = step.heldAfter.L ?? [];
          // Neither hand crosses the other or needs to stretch beyond a fifth.
          if (right.length && left.length) expect(left.at(-1)!, context).toBeLessThan(right[0]);
          for (const hand of hands) {
            const keys = step.heldAfter[hand] ?? [];
            if (keys.length) expect(keys.at(-1)! - keys[0], context).toBeLessThanOrEqual(7);
            const fingers = (step.attacks[hand] ?? []).map((midi) => fingerAt(step.tick, hand, midi));
            expect(fingers.every((f) => f !== undefined && f >= 1 && f <= 5), context).toBe(true);
            // Chord notes need distinct fingers in the correct left-to-right order.
            for (let i = 1; i < fingers.length; i++) {
              const direction = hand === 'R' ? 1 : -1;
              expect((fingers[i]! - fingers[i - 1]!) * direction, context).toBeGreaterThan(0);
            }
          }
        }
      }
      expect(versions.size).toBe(lesson.variants.length);
    }
  });

  it('begins with four middle C taps and introduces left-hand fingering in reverse', () => {
    const intro = drill('middle-c');
    expect(intro.score.presses.map((p) => p.midi)).toEqual([60, 60, 60, 60]);
    expect(intro.fingerAt(0, 'R', 60)).toBe(1);
    const left = drill('left-walk');
    expect(left.score.presses.map((p) => left.fingerAt(p.startTick, p.hand, p.midi)))
      .toEqual([5, 4, 3, 2, 1, 2, 3, 4, 5]);
    for (const variant of units[1].lessons[0].variants) {
      const { score } = generateExercise(units[1].lessons[0], variant);
      expect(score.presses.some((p) => isBlackKey(p.midi))).toBe(false);
    }
  });

  it('keeps silence and subdivisions when the rhythm plays at 60 BPM', () => {
    const { score } = drill('silent-beats');
    const seq = deriveSteps(score, ['R'], null);
    const times = listenStepTimes(seq, score.tempo, 60 / score.tempo.points[0].qpm);
    expect(times[3]).toBeCloseTo(3);
    expect(seq.steps[3].releaseOnly).toBe(true);
    expect(times[4]).toBeCloseTo(4);
    const split = drill('split-beat').score;
    const splitSeq = deriveSteps(split, ['R'], null);
    expect(listenStepTimes(splitSeq, split.tempo, 1).slice(0, 11))
      .toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6]);
  });

  it('transposes the major scale exactly with different crossing points in the two hands', () => {
    for (const [index, root] of [60, 67, 62, 69, 64].entries()) {
      const { score, fingerAt } = drill('parallel-scale', index);
      for (const hand of ['R', 'L'] as Hand[]) {
        const presses = score.presses.filter((p) => p.hand === hand);
        const tonic = hand === 'R' ? root : root - 12;
        expect(presses.map((p) => p.midi - tonic)).toEqual([0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0]);
        expect(presses.slice(0, 8).map((p) => fingerAt(p.startTick, hand, p.midi)).join(''))
          .toBe(hand === 'R' ? '12312345' : '54321321');
      }
    }
  });

  it('distinguishes major and minor and rolls a full octave without a held stretch', () => {
    const triad = (id: string) => drill(id).score.presses.slice(0, 3).map((p) => p.midi);
    expect(triad('major-triad')).toEqual([60, 64, 67]);
    expect(triad('minor-triad')).toEqual([69, 72, 76]);
    expect(drill('right-arpeggio').score.presses.slice(0, 7).map((p) => p.midi)).toEqual([60, 64, 67, 72, 67, 64, 60]);
    expect(drill('broken-octaves').score.presses.slice(0, 4).map((p) => p.midi)).toEqual([48, 60, 48, 60]);
  });

  it('closes with a two-hand, eight-bar piece that resolves to its home note in every key', () => {
    for (const [index, home] of [72, 67, 74].entries()) {
      const { score } = drill('homeward', index);
      expect(score.measures.length).toBe(8);
      expect(score.presses.filter((p) => p.endTick === score.endTick).map((p) => p.midi))
        .toEqual([home, home - 12]);
    }
  });
});
