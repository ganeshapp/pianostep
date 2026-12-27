import { isOnPiano } from '../core/pitch';
import type { PracticeMode, StepSequence } from '../core/types';

export interface Assessment {
  mode: PracticeMode;
  /** A single uninterrupted pass from the start. A manual pass can be valid without MIDI. */
  valid: boolean;
  /** Input was connected at the start. A change of input invalidates the pass. */
  midiConnected: boolean;
  played: number;
  expected: number;
  /** Percent of attacks matched, counting both missing and extra notes against the score. */
  accuracy: number;
  /** Percent of expected attacks played on time. Follow me is untimed. */
  timing: number | null;
  /** Zero-based index in the StepSequence, including release-only columns. */
  firstProblemStep: number | null;
  problem: 'early' | 'late' | 'missed' | 'wrong' | null;
}

const ON_TIME_SEC = 0.18;

interface Target {
  step: number;
  time: number;
  /** Each physical key can earn credit at most once in a chord. Value is signed timing error. */
  notes: Map<number, number | null>;
  extra: boolean;
}

const percent = (hits: number, total: number) => total ? Math.round((100 * hits) / total) : 0;

/**
 * One short exercise pass. Only distinct incoming MIDI strikes are offered
 * here. No releases, pedal positions, playing dynamics or raw event history
 * are recorded. A correction cannot erase a wrong note.
 */
export class ExerciseAttempt {
  private readonly targets: Target[] = [];
  private played = 0;

  constructor(
    private readonly mode: PracticeMode,
    seq: StepSequence,
    private readonly midiConnected: boolean,
    private valid: boolean,
    times?: readonly number[],
  ) {
    for (const step of seq.steps) {
      const notes = new Map<number, number | null>();
      for (const hand of seq.hands) {
        for (const key of step.attacks[hand] ?? []) if (isOnPiano(key)) notes.set(key, null);
      }
      if (notes.size) this.targets.push({ step: step.index, time: times?.[step.index] ?? 0, notes, extra: false });
    }
  }

  invalidate(): void {
    this.valid = false;
  }

  /** Follow me already knows which column the learner is trying to play. */
  followStrike(key: number, step: number): void {
    const target = this.targets.find((t) => t.step === step);
    if (target) this.record(target, key, 0);
  }

  /** Compare against the nearest attack, independent of UI polling and release-only steps. */
  timedStrike(key: number, elapsed: number): void {
    if (elapsed < -ON_TIME_SEC || !this.targets.length) return; // Ignore the count-in.
    let target = this.targets[0];
    for (const candidate of this.targets) {
      if (Math.abs(candidate.time - elapsed) < Math.abs(target.time - elapsed)) target = candidate;
      if (candidate.time >= elapsed) break;
    }
    this.record(target, key, elapsed - target.time);
  }

  private record(target: Target, key: number, offset: number): void {
    this.played++;
    const prior = target.notes.get(key);
    if (prior !== null) target.extra = true;
    // A duplicate costs an extra attack even when the retry has better timing.
    if (prior === null || (prior !== undefined && Math.abs(offset) < Math.abs(prior))) {
      target.notes.set(key, offset);
    }
  }

  result(): Assessment {
    let expected = 0;
    let matched = 0;
    let onTime = 0;
    let firstProblemStep: number | null = null;
    let problem: Assessment['problem'] = null;
    for (const target of this.targets) {
      if (target.extra) problem ??= 'wrong';
      for (const offset of target.notes.values()) {
        expected++;
        if (offset === null) {
          problem ??= 'missed';
          continue;
        }
        matched++;
        if (Math.abs(offset) <= ON_TIME_SEC + 1e-6) onTime++;
        else problem ??= offset < 0 ? 'early' : 'late';
      }
      if (problem) firstProblemStep ??= target.step;
    }
    return {
      mode: this.mode,
      midiConnected: this.midiConnected,
      valid: this.valid && expected > 0,
      played: this.played,
      expected,
      accuracy: percent(matched, Math.max(expected, this.played)),
      timing: this.mode === 'follow' ? null : percent(onTime, expected),
      firstProblemStep: this.midiConnected ? firstProblemStep : null,
      problem: this.midiConnected ? problem : null,
    };
  }
}
