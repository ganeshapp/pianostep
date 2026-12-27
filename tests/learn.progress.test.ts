import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Assessment } from '../src/engine/assessment';
import {
  assess, byId, complete, course, defaultOptions, done, faster, freshCard, LENGTHS, localDay,
  nextItem, nextLesson, planDay, recordTake, reviewDay, suggestedBpm,
  type Entry, type Mode, type Progress, type Take,
} from '../src/learn/progress';
import { loadProgress } from '../src/learn/store';
import { loadGlobalPrefs, saveGlobalPrefs, STORAGE_PREFIX, writeCourseData } from '../src/storage/prefs';

const DAY = 20_000;
const [first, second] = course;
const timed = course.find((entry) => entry.timed)!;
const duet = course.find((entry) => entry.lesson.hands === 'both')!;
const id = first.lesson.id;
const start = (): Progress => loadProgress(DAY, null);

function take(entry: Entry, mode: Mode = 'along', patch: Partial<Assessment> = {}): Take {
  return {
    mode, bpm: entry.lesson.targetBpm, variant: entry.lesson.variants[0].id, hands: entry.lesson.hands,
    result: {
      mode: mode === 'along' ? 'listen' : mode,
      valid: true, midiConnected: true, played: 10, expected: 10,
      accuracy: 100, timing: mode === 'follow' ? null : 100, firstProblemStep: null, problem: null,
      ...patch,
    },
  };
}

function finish(p: Progress, entry: Entry): Progress {
  return recordTake(recordTake(p, entry, take(entry)), entry, take(entry));
}

const minutes = (p: Progress) => p.plan.reduce((sum, item) => sum + byId.get(item.id)!.lesson.minutes, 0);

describe('Lesson checks', () => {
  it('never records a demo, a partial run or a connected piano with no strikes', () => {
    const p = start();
    const cases = [
      [take(first, 'listen'), 'demo'],
      [take(first, 'along', { valid: false }), 'partial'],
      [take(first, 'follow', { played: 0 }), 'silent'],
      [{ ...take(first, 'along', { played: 0 }), self: true }, 'silent'],
    ] as const;
    for (const [run, verdict] of cases) {
      expect(assess(first, run)).toBe(verdict);
      expect(recordTake(p, first, run)).toEqual(p);
    }
  });

  it('allows pitch-only passes for the opening units, then requires Play along', () => {
    expect(assess(first, take(first, 'follow'))).toBe('pass');
    expect(assess(timed, take(timed, 'follow'))).toBe('pulse');
    expect(assess(timed, take(timed, 'follow', { accuracy: 80 }))).toBe('retry');
    for (const entry of [first, timed]) {
      const run = take(entry, 'steady');
      expect(assess(entry, run)).toBe('pulse');
      expect(recordTake(start(), entry, run).records[entry.lesson.id]).toMatchObject({ passes: 0, bestBpm: 0 });
    }
  });

  it('checks the assigned hands even on accurate, full-speed playthroughs', () => {
    const run = { ...take(duet), hands: 'R' as const };
    expect(assess(duet, run)).toBe('hands');
    expect(recordTake(start(), duet, run).records[duet.lesson.id]).toMatchObject({ passes: 0, bestBpm: 0 });
    expect(assess(duet, take(duet))).toBe('pass');
  });

  it('checks both MIDI thresholds inclusively and only increases tempo after a good take', () => {
    const threshold = take(timed, 'along', { accuracy: 90, timing: 80 });
    const slow = { ...threshold, bpm: timed.lesson.targetBpm - 3 };
    expect(assess(timed, threshold)).toBe('pass');
    expect(assess(timed, slow)).toBe('speed');
    expect(assess(first, { ...take(first), bpm: first.lesson.startBpm })).toBe('pass');
    for (const patch of [{ accuracy: 89 }, { timing: 79 }]) {
      const run = take(timed, 'along', patch);
      expect(assess(timed, run)).toBe('retry');
      expect(assess(timed, { ...run, bpm: slow.bpm })).toBe('retry');
    }
    const p = recordTake(start(), timed, slow);
    const card = p.records[timed.lesson.id];
    expect(card).toMatchObject({ passes: 0, bestBpm: slow.bpm, lastBpm: slow.bpm, accuracy: 90, timing: 80 });
    expect(suggestedBpm(timed.lesson, undefined)).toBe(timed.lesson.startBpm);
    expect(suggestedBpm(timed.lesson, card)).toBe(slow.bpm);
    expect(faster(slow.bpm, timed.lesson)).toBe(timed.lesson.targetBpm);
    expect(faster(timed.lesson.targetBpm - 10, timed.lesson)).toBe(timed.lesson.targetBpm - 5);
    expect(faster(timed.lesson.targetBpm + 5, timed.lesson)).toBe(timed.lesson.targetBpm + 5);
    const failed = recordTake(p, timed, take(timed, 'along', { timing: 50 }));
    expect(failed.records[timed.lesson.id]).toMatchObject({ bestBpm: slow.bpm, passes: 0 });
    expect(suggestedBpm(timed.lesson, finish(failed, timed).records[timed.lesson.id])).toBe(timed.lesson.targetBpm);
  });

  it('allows explicit self-checks only after a complete Play along run without MIDI', () => {
    const noMidi = { midiConnected: false, played: 0, accuracy: 0, timing: 0 };
    const manual = take(timed, 'along', noMidi);
    const checked = { ...manual, self: true };
    const p = start();
    expect(assess(timed, manual)).toBe('ask');
    expect(recordTake(p, timed, manual)).toEqual(p);
    expect(assess(timed, { ...checked, self: false })).toBe('retry');
    expect(assess(timed, { ...checked, bpm: timed.lesson.targetBpm - 1 })).toBe('speed');
    expect(assess(timed, { ...checked, result: { ...checked.result, valid: false } })).toBe('partial');
    expect(assess(timed, { ...take(timed, 'steady', noMidi), self: true })).toBe('pulse');
    const one = recordTake(p, timed, checked);
    expect(one.records[timed.lesson.id]).toMatchObject({
      passes: 1, selfPasses: 1, attempts: 1, bestBpm: 0, accuracy: null, timing: null,
    });
    const two = recordTake(one, timed, take(timed, 'along', { accuracy: 95, timing: 89 }));
    const again = recordTake(two, timed, { ...checked, bpm: checked.bpm + 5 });
    expect(again.records[timed.lesson.id]).toMatchObject({
      passes: 3, selfPasses: 2, attempts: 3, bestBpm: checked.bpm, accuracy: 95, timing: 89,
    });
  });
});

describe('Daily plans and reviews', () => {
  it('uses calendar days across local midnight, DST dates, leap days and year boundaries', () => {
    for (const date of [new Date(2025, 2, 9), new Date(2025, 10, 2), new Date(2024, 1, 29), new Date(2025, 11, 31)]) {
      const y = date.getFullYear();
      const m = date.getMonth();
      const d = date.getDate();
      expect(localDay(date)).toBe(Date.UTC(y, m, d) / 86_400_000);
      expect(localDay(new Date(y, m, d, 23, 59, 59))).toBe(localDay(date));
      expect(localDay(new Date(y, m, d + 1))).toBe(localDay(date) + 1);
    }
  });

  it.each(LENGTHS)('starts a new learner at the beginning with at most %i minutes', (length) => {
    const p = planDay(start(), DAY, length);
    expect(p.length).toBe(length);
    expect(minutes(p)).toBeLessThanOrEqual(length);
    expect(p.plan).toEqual(course.slice(0, p.plan.length).map(({ lesson }) => ({ id: lesson.id, review: false })));
    expect(nextItem(p)).toEqual({ id, review: false });
    expect(nextLesson(p)).toEqual(first);
  });

  it('preserves the plan across two passes and reloads, advancing just the next item', () => {
    const p = start();
    const one = recordTake(p, first, take(first, 'follow'));
    expect(complete(one.records[id])).toBe(false);
    expect(nextItem(one)).toEqual(p.plan[0]);
    const two = recordTake(one, first, take(first, 'follow'));
    expect(complete(two.records[id])).toBe(true);
    expect(two.plan).toEqual(p.plan);
    expect(nextItem(two)).toEqual(p.plan[1]);
    expect(nextLesson(two)).toEqual(second);
    expect(loadProgress(DAY, JSON.parse(JSON.stringify(two)))).toEqual(two);
    expect(p.records).toEqual({});
  });

  it('keeps completed items through a budget change and fills additional time in order', () => {
    const p = finish(start(), first);
    const shorter = planDay(p, DAY, 5);
    const longer = planDay(shorter, DAY, 15);
    for (const changed of [shorter, longer]) {
      expect(changed.plan[0]).toEqual({ id, review: false });
      expect(done(changed.plan[0], changed)).toBe(true);
      expect(nextItem(changed)?.id).toBe(second.lesson.id);
      expect(minutes(changed)).toBeLessThanOrEqual(changed.length);
      expect(new Set(changed.plan.map((item) => item.id)).size).toBe(changed.plan.length);
    }
    expect(longer.plan.length).toBeGreaterThan(shorter.plan.length);
  });

  it('opens tomorrow with a due review, which needs just one new pass', () => {
    const p = finish(start(), first);
    const tomorrow = loadProgress(DAY + 1, p);
    expect(nextItem(tomorrow)).toEqual({ id, review: true });
    const reviewed = recordTake(tomorrow, first, take(first));
    expect(nextItem(reviewed)).toEqual({ id: second.lesson.id, review: false });
    expect(reviewed.records[id]).toMatchObject({ reviews: 1, lastReview: DAY + 1 });
    const again = recordTake(reviewed, first, take(first));
    expect(again.records[id].reviews).toBe(1);
    expect(planDay(again, DAY + 2).plan[0]).toEqual({ id: second.lesson.id, review: false });
  });

  it('widens the interval after successful reviews and schedules a difficult return for tomorrow', () => {
    let p = finish(start(), first);
    for (const gap of [1, 3, 7, 14, 14]) {
      expect(reviewDay(p.records[id])).toBe(p.day + gap);
      p = planDay(p, p.day + gap);
      p = recordTake(p, first, take(first));
    }
    const failed = recordTake(planDay(p, p.day + 1), first, take(first, 'follow', { accuracy: 70 }));
    expect(complete(failed.records[id])).toBe(true);
    expect(reviewDay(failed.records[id])).toBe(failed.day + 1);
    expect(nextItem(planDay(failed, failed.day + 1))).toEqual({ id, review: true });
  });

  it('leaves no new lesson after course completion and offers fresh reviews on return', () => {
    const p = course.reduce(finish, start());
    expect(nextLesson(p)).toBeUndefined();
    expect(nextItem(p)).toBeUndefined();
    const review = planDay(p, DAY + 1);
    expect(review.plan.length).toBeGreaterThan(0);
    expect(review.plan.every((item) => item.review && !done(item, review))).toBe(true);
    expect(minutes(review)).toBeLessThanOrEqual(review.length);
  });

  it('never adds more reviews than fit when a returning learner shortens the plan', () => {
    const p = planDay(course.reduce(finish, start()), DAY + 1, 10);
    const reviewed = p.plan.slice(0, 2).reduce((current, item) => {
      const entry = byId.get(item.id)!;
      return recordTake(current, entry, take(entry));
    }, p);
    const shortened = planDay(reviewed, reviewed.day, 5);
    expect(minutes(shortened)).toBeLessThanOrEqual(5);
    expect(shortened.plan).toEqual(p.plan.slice(0, 2));
    expect(nextItem(shortened)).toBeUndefined();
  });

  it('avoids duplicate entries when a saved plan labels an old lesson as new', () => {
    const yesterday = course.reduce(finish, start());
    const stale = loadProgress(DAY + 1, { ...yesterday, day: DAY + 1, plan: [{ id, review: false }] });
    const changed = planDay(stale, stale.day, 15);
    const ids = changed.plan.map((item) => item.id);
    expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('reaches the last lesson in order across days with varying budgets and reloads', () => {
    let p = start();
    const introduced: string[] = [];
    for (let i = 0; i < course.length && nextLesson(p); i++) {
      p = planDay(p, DAY + i, LENGTHS[i % LENGTHS.length]);
      expect(minutes(p)).toBeLessThanOrEqual(p.length);
      expect(p.plan.some((item) => !item.review)).toBe(true);
      for (const item of p.plan) {
        const entry = byId.get(item.id)!;
        expect(nextItem(p)).toEqual(item);
        if (item.review) {
          expect(complete(p.records[item.id])).toBe(true);
          p = recordTake(p, entry, take(entry));
        } else {
          introduced.push(item.id);
          p = finish(p, entry);
        }
        p = loadProgress(p.day, p);
      }
      expect(nextItem(p)).toBeUndefined();
    }
    expect(introduced).toEqual(course.map(({ lesson }) => lesson.id));
    expect(nextLesson(p)).toBeUndefined();
  });
});

describe('Saved lesson progress', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('round-trips a non-default plan, choices and results without changing song preferences', () => {
    saveGlobalPrefs({ lastPieceId: 'my-piece' });
    const p = planDay(finish(start(), first), DAY, 5);
    p.options.guide = false;
    p.options.monitor = true;
    expect(writeCourseData(p)).toBe(true);
    expect(loadProgress(DAY)).toEqual(p);
    expect(loadGlobalPrefs().lastPieceId).toBe('my-piece');
  });

  it('keeps progress available for this visit if storage is blocked', () => {
    const p = finish(start(), first);
    vi.stubGlobal('localStorage', undefined);
    expect(writeCourseData(p)).toBe(false);
    expect(loadProgress(DAY)).toEqual(p);
    vi.unstubAllGlobals();
    expect(writeCourseData(p)).toBe(true);
    expect(loadProgress(DAY)).toEqual(p);
  });

  it('recovers from corrupted JSON, unknown IDs, invalid options and broken scores', () => {
    localStorage.setItem(STORAGE_PREFIX + 'learn', '{');
    expect(loadProgress(DAY)).toEqual(start());
    for (const junk of [false, 42, [], 'broken', { plan: [null, {}, { id: 'gone' }], day: DAY }]) {
      expect(loadProgress(DAY, junk)).toEqual(start());
    }
    const p = loadProgress(DAY, {
      length: 99, day: DAY,
      records: {
        [id]: {
          attempts: 3, passes: 4, selfPasses: -1, reviews: 50, lastVariant: 'removed-key',
          lastDay: DAY, lastPass: DAY + 1, accuracy: -1, timing: 0, bestBpm: 999, lastBpm: 0.5,
        },
        [second.lesson.id]: { attempts: '1' },
        gone: { attempts: 3, passes: 2 },
      },
      plan: [null, { id: 'gone' }, { id }, { id }, { id: '__proto__' }],
      options: { ramp: 'off', click: false, unexpected: 'bad' },
    });
    expect(p.records).toEqual({ [id]: { ...freshCard(), attempts: 3, lastDay: DAY, timing: 0 } });
    expect(p.length).toBe(10);
    expect(p.options).toEqual({ ...defaultOptions, click: false });
    expect(p.plan).toEqual([{ id, review: false }]);
  });
});
