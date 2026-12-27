import type { Assessment } from '../engine/assessment';
import type { HandSelection } from '../core/types';
import { units, type Lesson } from './curriculum';

export const course = units.flatMap((unit, unitIndex) => unit.lessons.map((lesson, index) => ({
  unit, unitIndex, lesson, index,
  // First, learn to locate notes without a clock. From Keeping time on, use the full rhythm.
  timed: unit.id !== 'keyboard' && unit.id !== 'fingers',
})));

export type Entry = (typeof course)[number];
export const byId = new Map(course.map((entry) => [entry.lesson.id, entry]));
export const PASS_COUNT = 2;
export const MIN_ACCURACY = 90;
export const MIN_TIMING = 80;
export const LENGTHS = [5, 10, 15] as const;
export type Length = (typeof LENGTHS)[number];
export type Mode = 'listen' | 'follow' | 'steady' | 'along';

export interface RecordCard {
  attempts: number;
  passes: number;
  selfPasses: number;
  lastDay: number;
  lastPass: number;
  lastReview: number;
  reviews: number;
  lastVariant: string;
  lastBpm: number;
  bestBpm: number;
  accuracy: number | null;
  timing: number | null;
}

export interface PlanItem {
  id: string;
  review: boolean;
}

export const defaultOptions = {
  fingers: true, click: true, countIn: true, guide: true, monitor: false, ramp: true,
};
export type Options = typeof defaultOptions;
export type Progress = {
  records: Record<string, RecordCard>;
  day: number;
  length: Length;
  plan: PlanItem[];
  options: Options;
};

export function freshCard(): RecordCard {
  return {
    attempts: 0, passes: 0, selfPasses: 0, lastDay: 0, lastPass: 0, lastReview: 0,
    reviews: 0, lastVariant: '', lastBpm: 0, bestBpm: 0, accuracy: null, timing: null,
  };
}

// Calendar days in the learner's time zone, including across daylight-saving changes.
export function localDay(date = new Date()): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function complete(card?: RecordCard): boolean {
  return !!card && card.passes >= PASS_COUNT;
}

export function done(item: PlanItem, p: Progress): boolean {
  const card = p.records[item.id];
  return complete(card) && (!item.review || card.lastPass === p.day);
}

export function reviewDay(card: RecordCard): number {
  const gap = [1, 3, 7, 14][Math.min(3, card.reviews)];
  // A difficult return visit puts the lesson back in tomorrow's warm-up pool.
  return card.lastDay > card.lastPass ? card.lastDay + 1 : card.lastPass + gap;
}

/**
 * Keep the day's list stable as the learner works. Build the next one from
 * spaced reviews, the first unfinished lessons, then optional extra reviews.
 */
export function planDay(p: Progress, day: number, length: Length = p.length): Progress {
  const plan: PlanItem[] = [];
  const { records } = p;
  const newLessons = course.filter(({ lesson }) => !complete(records[lesson.id]));
  const retained = p.day === day ? p.plan.filter((item) => done(item, p)) : [];
  const reviews = course.filter(({ lesson }) => complete(records[lesson.id]) &&
    records[lesson.id].lastPass !== day && !retained.some((item) => item.id === lesson.id))
    .sort((a, b) => reviewDay(records[a.lesson.id]) - reviewDay(records[b.lesson.id]));
  let remaining: number = length;
  function add({ lesson }: Entry, review: boolean) {
    plan.push({ id: lesson.id, review });
    remaining -= lesson.minutes;
  }

  // Keep finished items visible if today's time budget changes.
  for (const item of retained) add(byId.get(item.id)!, item.review);
  const next = newLessons[0];
  if (remaining > 0 && reviews[0] && reviewDay(records[reviews[0].lesson.id]) <= day &&
      remaining >= reviews[0].lesson.minutes + (next?.lesson.minutes ?? 0)) {
    add(reviews.shift()!, true);
  }
  for (const entry of newLessons) {
    if (remaining <= 0 || (plan.length && remaining < entry.lesson.minutes)) break;
    add(entry, false);
  }
  for (const review of reviews) {
    if (remaining <= 0) break;
    if (!plan.length || remaining >= review.lesson.minutes) add(review, true);
  }
  return { ...p, day, length, plan };
}

export function nextItem(p: Progress): PlanItem | undefined {
  return p.plan.find((item) => !done(item, p));
}

export function nextLesson(p: Progress): Entry | undefined {
  return course.find(({ lesson }) => !complete(p.records[lesson.id]));
}

export interface Take {
  mode: Mode;
  bpm: number;
  hands: HandSelection;
  variant: string;
  result: Assessment;
  /** Only offered after a full Play along run without an input connected. */
  self?: boolean;
}

export type Verdict = 'demo' | 'partial' | 'silent' | 'ask' | 'retry' | 'hands' | 'pulse' | 'speed' | 'pass';

export function assess(entry: Entry, take: Take): Verdict {
  const { mode, result, bpm, hands, self } = take;
  if (mode === 'listen') return 'demo';
  if (!result.valid) return 'partial';
  if (result.midiConnected && !result.played) return 'silent';
  if (hands !== entry.lesson.hands) return 'hands';
  if (result.midiConnected && result.accuracy < MIN_ACCURACY) return 'retry';
  if (mode === 'steady' || (mode === 'follow' && entry.timed)) return 'pulse';
  if (result.midiConnected) {
    if (result.timing !== null && result.timing < MIN_TIMING) return 'retry';
  } else {
    if (mode !== 'along') return 'pulse';
    if (self === undefined) return 'ask';
    if (!self) return 'retry';
  }
  if (entry.timed && bpm < entry.lesson.targetBpm) return 'speed';
  return 'pass';
}

export function recordTake(p: Progress, entry: Entry, take: Take): Progress {
  const verdict = assess(entry, take);
  if (['demo', 'partial', 'silent', 'ask'].includes(verdict)) return p;
  const id = entry.lesson.id;
  const old = p.records[id] ?? freshCard();
  const passed = verdict === 'pass';
  const timed = take.mode === 'along';
  const scored = take.result.midiConnected;
  const goodTimed = timed && scored && (passed || verdict === 'speed');
  const card: RecordCard = {
    ...old, attempts: old.attempts + 1, lastDay: p.day, lastVariant: take.variant,
    passes: old.passes + Number(passed),
    selfPasses: old.selfPasses + Number(passed && !scored),
    lastPass: passed ? p.day : old.lastPass,
    lastBpm: timed ? take.bpm : old.lastBpm,
    bestBpm: goodTimed ? Math.max(take.bpm, old.bestBpm) : old.bestBpm,
    accuracy: scored ? take.result.accuracy : old.accuracy,
    timing: scored && timed ? take.result.timing : old.timing,
  };
  if (passed && complete(old) && old.lastPass < p.day) {
    card.lastReview = p.day;
    card.reviews = old.lastDay > old.lastPass ? 1 : old.reviews + 1;
  }
  return { ...p, records: { ...p.records, [id]: card } };
}

export function suggestedBpm(lesson: Lesson, card: RecordCard | undefined): number {
  if (complete(card)) return lesson.targetBpm;
  return card?.lastBpm || lesson.startBpm;
}

export function faster(bpm: number, lesson: Lesson): number {
  return Math.max(bpm, Math.min(lesson.targetBpm, bpm + 5));
}
