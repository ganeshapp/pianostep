import { isBlackKey, isOnPiano } from '../core/pitch';
import type { StepSequence } from '../core/types';

interface Suggestion {
  lessonId: string;
  reason: string;
  stepIndex: number;
}

interface Strike {
  key: number;
  index: number;
  tick: number;
}

/** Test the last few strikes relative to the lowest note, in either direction. */
function outlines(run: Strike[], intervals: number[]): boolean {
  const start = run.length - intervals.length;
  if (start < 0) return false;
  const ascending = run[start].key < run.at(-1)!.key;
  const low = ascending ? run[start].key : run.at(-1)!.key;
  return intervals.every((offset, i) => (ascending ? run[start + i] : run[run.length - 1 - i]).key === low + offset);
}

/** Look only at the selected passage. Keep the first example of each skill,
 * favouring a precise match (e.g. a full arpeggio) over a shorter fragment. */
export function recommend(sequence: StepSequence): Suggestion[] {
  const matches = new Map<string, { priority: number; suggestion: Suggestion }>();
  function offer(skill: string, priority: number, lessonId: string, stepIndex: number, reason: string) {
    const prior = matches.get(skill);
    if (!prior || prior.priority < priority || (prior.priority === priority && prior.suggestion.stepIndex > stepIndex)) {
      matches.set(skill, { priority, suggestion: { lessonId, reason, stepIndex } });
    }
  }

  for (const hand of sequence.hands) {
    const side = hand === 'R' ? 'right' : 'left';
    const other = hand === 'R' ? 'L' : 'R';
    const subject = hand === 'R' ? 'The right hand' : 'The left hand';
    const run: Strike[] = [];
    let anchor: { index: number; count: number } | undefined;
    let rest: number | undefined;

    for (const step of sequence.steps) {
      const attacks = step.attacks[hand] ?? [];
      const held = step.heldAfter[hand] ?? [];
      const carried = step.cells[hand]?.tokens.some((t) => t.carried);
      if (held.length !== 1 || attacks.length) anchor = undefined;
      if (attacks.length) {
        // A carried key belongs to the starting setup. Polyphony in this hand
        // also breaks a single-note line, even if just one key is newly added.
        const fresh = !carried && attacks.every(isOnPiano) && attacks.length === held.length;
        if (!fresh || attacks.length !== 1) run.length = 0;
        if (fresh && attacks.length === 3 && attacks[2] - attacks[0] === 7) {
          const third = attacks[1] - attacks[0];
          if (third === 3 || third === 4) {
            const quality = third === 3 ? 'minor' : 'major';
            offer('chords', 3, hand === 'L' ? 'left-triad' : `${quality}-triad`, step.index,
              `${subject} plays a ${quality} chord all at once.`);
          }
        }
        if (!fresh || attacks.length !== 1) continue;
        const previous = run.at(-1);
        // Permit detached notes, but never join unrelated phrases over a long rest.
        if (previous && rest !== undefined && step.tick - rest > rest - previous.tick) run.length = 0;
        rest = undefined;
        anchor = { index: step.index, count: 0 };
        run.push({ key: attacks[0], index: step.index, tick: step.tick });
        if (run.length > 8) run.shift();

        if (outlines(run, [0, 2, 4, 5, 7, 9, 11, 12])) {
          offer('runs', 5, `${side}-scale`, run[0].index, `${subject} travels through a full major scale.`);
        } else if (run.length >= 5) {
          const five = run.slice(-5);
          const direction = Math.sign(five[4].key - five[0].key);
          if (five.every(({ key }, i) => !isBlackKey(key) &&
            (!i || [1, 2].includes(direction * (key - five[i - 1].key))))) {
            offer('runs', 2, `${side}-walk`, five[0].index, `${subject} walks along five neighbouring white keys.`);
          }
        }
        if (outlines(run, [0, 3, 7, 12]) || outlines(run, [0, 4, 7, 12])) {
          offer('broken', 5, `${side}-arpeggio`, run.at(-4)!.index, `${subject} spreads a chord over an octave.`);
        } else if (outlines(run, [0, 3, 7]) || outlines(run, [0, 4, 7])) {
          offer('broken', 3, `${side}-broken`, run.at(-3)!.index, `${subject} plays a chord one note at a time.`);
        }
        if (hand === 'L' && run.length >= 4 && run.at(-4)!.key < attacks[0] &&
            (outlines(run, [0, 7, 3, 7]) || outlines(run, [0, 7, 4, 7]))) {
          offer('broken', 5, 'alberti', run.at(-4)!.index, 'The bass moves low, high, middle, high.');
        }
        if (outlines(run, [0, 12])) {
          offer('jumps', 3, `${side}-octaves`, run.at(-2)!.index, `${subject} jumps one octave.`);
        }
        if (hand === 'R' && outlines(run, [0, 0, 0])) {
          offer('repeat', 1, 'double-taps', run.at(-3)!.index, 'The right hand strikes the same key several times.');
        }
      } else if (!held.length && run.length) rest ??= step.tick;

      const moving = step.attacks[other];
      if (anchor && sequence.hands.includes(other) && moving?.length) {
        if (step.heldAfter[other]?.length !== 1 || !isOnPiano(moving[0]) || step.cells[other]?.tokens.some((t) => t.carried)) {
          anchor = undefined;
        } else if (++anchor.count === 3) {
          offer('hold', 4, hand === 'L' ? 'bass-anchor' : 'right-anchor', anchor.index,
            `${subject} holds one note while the ${hand === 'L' ? 'right' : 'left'} plays three.`);
        }
      }
    }
  }

  return [...matches.values()]
    .sort((a, b) => b.priority - a.priority || a.suggestion.stepIndex - b.suggestion.stepIndex)
    .slice(0, 3).map((match) => match.suggestion);
}
