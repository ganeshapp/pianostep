import { readCourseData } from '../storage/prefs';
import {
  byId, course, defaultOptions, freshCard, LENGTHS, localDay, planDay, type Options, type PlanItem, type Progress,
} from './progress';

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function integer(value: unknown, max: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max ? value : 0;
}

// Only import known lesson and variation IDs. A damaged record should never
// cause the rest of the course, or the song library, to become inaccessible.
export function loadProgress(day = localDay(), data = readCourseData()): Progress {
  const raw = object(data);
  const records: Progress['records'] = {};
  const saved = object(raw.records);
  for (const { lesson } of course) {
    const value = object(saved[lesson.id]);
    const card = freshCard();
    card.attempts = integer(value.attempts, 1e8);
    if (!card.attempts) continue;
    card.passes = integer(value.passes, card.attempts);
    card.selfPasses = integer(value.selfPasses, card.passes);
    card.reviews = integer(value.reviews, card.passes);
    card.lastDay = integer(value.lastDay, day);
    card.lastPass = integer(value.lastPass, card.lastDay);
    card.lastReview = integer(value.lastReview, card.lastPass);
    card.lastVariant = lesson.variants.find((v) => v.id === value.lastVariant)?.id ?? '';
    for (const key of ['lastBpm', 'bestBpm'] as const) {
      const bpm = integer(value[key], lesson.targetBpm * 2);
      if (bpm >= 30) card[key] = bpm;
    }
    for (const key of ['accuracy', 'timing'] as const) {
      if (typeof value[key] === 'number' && integer(value[key], 100) === value[key]) card[key] = value[key];
    }
    records[lesson.id] = card;
  }
  const options = { ...defaultOptions };
  const storedOptions = object(raw.options);
  for (const key of Object.keys(options) as (keyof Options)[]) {
    const value = storedOptions[key];
    if (typeof value === 'boolean') options[key] = value;
  }
  const length = LENGTHS.find((n) => n === raw.length) ?? 10;
  const plan: PlanItem[] = [];
  if (raw.day === day && Array.isArray(raw.plan)) {
    for (const item of raw.plan) {
      const { id, review } = object(item);
      if (typeof id !== 'string' || !byId.has(id) || plan.some((i) => i.id === id)) continue;
      plan.push({ id, review: review === true });
    }
  }
  const p = { records, day, length, plan, options };
  return plan.length ? p : planDay(p, day);
}
