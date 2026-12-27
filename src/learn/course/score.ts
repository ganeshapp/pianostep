import { prepareScore } from '../../core/model/prepare';
import { midiToLabel, octaveOf } from '../../core/pitch';
import type {
  Hand, HandSelection, PitchStep, PreparedScore, SourceMeasure, SourceNote, SourceScore,
} from '../../core/types';

export interface Unit {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  why: string;
  tip: string;
  goal: string;
  hands: HandSelection;
  minutes: number;
  startBpm: number;
  targetBpm: number;
  variants: Variant[];
}

export interface Variant {
  id: string;
  label: string;
  setup: string;
  tracks: Track[];
}

export interface Track {
  hand: Hand;
  /** The nth position in the pattern plays keys[n-1] with fingers[n-1]. */
  keys: number[];
  fingers: string;
  pattern: string;
  /** Optional shaping for demonstrations, independent of the learner's MIDI input. */
  velocity?: number;
  downbeatVelocity?: number;
}

export interface Exercise {
  score: PreparedScore;
  fingerAt: (tick: number, hand: Hand, midi: number) => number | undefined;
}

const TICKS_PER_QUARTER = 2;
const BAR = 4 * TICKS_PER_QUARTER;

/**
 * A pattern is a string of 4/4 bars separated by spaces. Four cells in a
 * bar give quarter notes, eight give eighth notes. For example, "1234
 * [135]--0" walks up four positions, plays a triad for three beats and
 * rests for one. A dash extends the preceding note(s) within this bar.
 */
function readBar(bar: string): string[] {
  const cells = bar.match(/\[[1-9]+\]|[0-9-]/g) ?? [];
  if (cells.join('') !== bar || ![4, 8].includes(cells.length) || cells[0] === '-') {
    throw new Error(`Invalid exercise bar "${bar}"`);
  }
  return cells;
}

function measure(index: number): SourceMeasure {
  return {
    index, number: String(index + 1), startTick: index * BAR, durationTicks: BAR,
    implicit: false, timeSignature: { beats: 4, beatType: 4 },
    repeatForward: false, repeatBackwardTimes: null, endings: [],
    segno: false, coda: false, fine: false, daCapo: false, dalSegno: false, toCoda: false,
  };
}

function fingerId(tick: number, hand: Hand, midi: number): string {
  return `${tick}:${hand}:${midi}`;
}

/** Compile just the selected drill. The app's usual hand, timing and playback pipeline takes over from here. */
export function generateExercise(lesson: Lesson, variant: Variant): Exercise {
  const notes: SourceNote[] = [];
  const fingering = new Map<string, number>();
  const measureCount = variant.tracks[0].pattern.split(' ').length;
  const ordinals = Array<number>(measureCount).fill(0);
  for (const { hand, pattern, keys, fingers, velocity, downbeatVelocity } of variant.tracks) {
    const staff = hand === 'R' ? 1 : 2;
    const bars = pattern.split(' ');
    if (bars.length !== measureCount) throw new Error(`Mismatched parts in ${lesson.id}`);
    bars.forEach((bar, measureIndex) => {
      const cells = readBar(bar);
      const unit = BAR / cells.length;
      cells.forEach((cell, i) => {
        if (cell === '0' || cell === '-') return;
        let end = i + 1;
        while (cells[end] === '-') end++;
        const onsetTick = measureIndex * BAR + i * unit;
        const positions = cell.startsWith('[') ? cell.slice(1, -1) : cell;
        [...positions].forEach((position, k) => {
          const index = Number(position) - 1;
          const midi = keys[index];
          if (midi === undefined || !/^[1-5]$/.test(fingers[index] ?? '')) {
            throw new Error(`Missing key or finger for position ${position} in ${lesson.id}`);
          }
          fingering.set(fingerId(onsetTick, hand, midi), Number(fingers[index]));
          const label = midiToLabel(midi);
          notes.push({
            id: `P1:${measureIndex}:${ordinals[measureIndex]++}`, partId: 'P1',
            staff, voice: String(staff), measureIndex, onsetTick, durationTicks: unit * (end - i), midi,
            velocity: i === 0 ? downbeatVelocity ?? velocity : velocity,
            spelled: { step: label[0] as PitchStep, alter: label.includes('#') ? 1 : 0, octave: octaveOf(midi) },
            tieStart: false, tieStop: false, grace: false, chord: k > 0, tuplet: false, printed: true, crossStaff: false,
          });
        });
      });
    });
  }
  const source: SourceScore = {
    title: lesson.title, subtitle: variant.label, composer: null, arranger: null,
    rights: null, software: null, credits: [], ticksPerQuarter: TICKS_PER_QUARTER,
    parts: [{
      id: 'P1', name: 'Piano', staves: 2, clefs: { 1: 'G', 2: 'F' },
      pitchedNoteCount: notes.length, words: [], hiddenStaves: [],
    }],
    measures: Array.from({ length: measureCount }, (_, i) => measure(i)),
    notes: notes.sort((a, b) => a.onsetTick - b.onsetTick || a.midi - b.midi),
    tempos: [{ tick: 0, measureIndex: 0, qpm: lesson.targetBpm }], pedalMarks: 0, warnings: [],
  };
  return {
    score: prepareScore(source),
    fingerAt: (tick, hand, midi) => fingering.get(fingerId(tick, hand, midi)),
  };
}
