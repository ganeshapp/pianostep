import { describe, expect, it } from 'vitest';
import { prepareScore } from '../src/core/model/prepare';
import { DEFAULT_SETTINGS, type PracticeSettings } from '../src/core/types';
import type { Assessment } from '../src/engine/assessment';
import { PracticeSession, START_LEAD_SEC } from '../src/engine/session';
import { generateExercise, units } from '../src/learn/curriculum';
import { FakeClock, FakeMidi, FakeSampler } from './helpers/fakes';
import { ScoreBuilder } from './helpers/sourceBuilder';

const lead = START_LEAD_SEC * 1000;

// Two attacks with a rest between them. The chord is one step, but earns
// two hits. The release-only step between it and the C is never scored.
const score = prepareScore(new ScoreBuilder().measure({ time: [4, 4] }).tempo(0, 0, 60)
  .chord({ measure: 0, midis: [60, 64], dur: 1 })
  .note({ measure: 0, beat: 2, midi: 60, dur: 2 })
  .build());

function setup(settings: Partial<PracticeSettings> = {}, connected = true, exercise = score) {
  const sampler = new FakeSampler();
  const clock = new FakeClock(sampler);
  const midi = new FakeMidi(clock.nowMs);
  if (!connected) midi.disconnect();
  const results: Assessment[] = [];
  const session = new PracticeSession(exercise, { ...DEFAULT_SETTINGS, ...settings }, {
    sampler, midi, nowMs: clock.nowMs, setInterval: clock.setInterval, clearInterval: clock.clearInterval,
    onAssessment(result) {
      expect(session.getSnapshot().status).toBe('finished');
      results.push(result);
    },
  });
  return { sampler, clock, midi, session, results };
}

describe('Learn • Follow me', () => {
  it('remembers wrong presses after corrections and ignores held keys, duplicate messages and pedals', async () => {
    const { midi, clock, session, results } = setup({ mode: 'follow' });
    midi.press(60);
    await session.play();
    midi.press(60); // already held
    midi.release(60);
    midi.pedal(true);
    midi.press(64);
    midi.press(64, 60, 2); // duplicate channel
    midi.press(62);
    midi.press(60);
    midi.release(62); // now the chord is right
    midi.release(60);
    midi.release(64);
    clock.advance(8000);
    midi.press(60);
    midi.release(60);
    midi.pedal(false);
    expect(results).toEqual([{
      mode: 'follow', valid: true, midiConnected: true, played: 4, expected: 3, accuracy: 75,
      timing: null, firstProblemStep: 0, problem: 'wrong',
    }]);
    await session.play();
    midi.press(60);
    midi.press(64);
    midi.release(60);
    midi.press(60);
    expect(results[1]).toMatchObject({ accuracy: 100, valid: true, played: 3, problem: null, firstProblemStep: null });
  });

  it.each(['pause', 'seek', 'disconnect', 'switch'])('does not validate after %s', async (action) => {
    const { midi, session, results } = setup({ mode: 'follow' });
    await session.play();
    midi.press(60);
    midi.press(64);
    midi.release(60);
    midi.release(64);
    if (action === 'pause') session.pause();
    if (action === 'seek') session.seek(2);
    if (action === 'disconnect') {
      midi.disconnect();
      midi.reconnect();
    }
    if (action === 'switch') {
      midi.selectedInputId = 'another';
      midi.emitChange();
    }
    await session.play();
    midi.press(60);
    expect(results).toHaveLength(1);
    expect(results[0].valid).toBe(false);
  });

  it('starts fresh on restart, even mid-exercise', async () => {
    const { midi, session, results } = setup({ mode: 'follow' });
    await session.play();
    midi.press(63);
    midi.release(63);
    session.restart();
    midi.press(60);
    midi.press(64);
    midi.release(60);
    midi.press(60);
    expect(results[0]).toMatchObject({ valid: true, accuracy: 100, played: 3, expected: 3 });
  });
});

describe('Learn • curriculum and MIDI integration', () => {
  it.each(['listen', 'steady', 'follow'] as const)('accepts each complete exercise in %s', async (mode) => {
    for (const { lessons } of units) {
      for (const lesson of lessons) {
        for (const variant of lesson.variants) {
          const { score: exercise } = generateExercise(lesson, variant);
          const { session, clock, midi, results } = setup({
            mode, hands: lesson.hands, countIn: true, stepSeconds: 60 / lesson.targetBpm,
          }, true, exercise);
          session.setMetronome(true);
          await session.play();
          // Recreate the physical performance from press boundaries, independent
          // of the engine's derived steps, Follow matcher and playback scheduler.
          const ticks = [...new Set(exercise.presses.flatMap((p) => [p.startTick, p.endTick]))].sort((a, b) => a - b);
          const start = clock.ms + lead;
          for (const [i, tick] of ticks.entries()) {
            const beat = mode === 'steady' ? i : tick / exercise.tempo.ticksPerQuarter;
            const at = start + Math.round((4 + beat) * 60_000 / lesson.targetBpm);
            clock.stall(at - clock.ms);
            clock.advance(0);
            for (const p of exercise.presses) if (p.endTick === tick) midi.release(p.midi);
            for (const p of exercise.presses) if (p.startTick === tick) midi.press(p.midi);
          }
          clock.stall(60_000);
          clock.advance(0);
          session.dispose();
          expect(results, `${lesson.id} / ${variant.id}`).toEqual([{
            mode, valid: true, midiConnected: true, played: exercise.presses.length, expected: exercise.presses.length,
            accuracy: 100, timing: mode === 'follow' ? null : 100, firstProblemStep: null, problem: null,
          }]);
        }
      }
    }
  });
});

describe('Learn • timed passes', () => {
  it('uses the actual slowed score and count-in clocks with Web MIDI event timestamps', async () => {
    const { midi, sampler, clock, session, results } = setup({ countIn: true, speed: 0.5 });
    await session.play();
    clock.advance(lead + 6000);
    midi.press(62); // warming up during the count-in
    midi.release(62);
    clock.advance(1900);
    midi.press(64); // 100ms before the downbeat
    clock.stall(400); // late delivery to the main thread
    midi.emit({ type: 'noteon', midi: 60, channel: 1, velocity: 64, time: clock.nowMs() - 300 });
    midi.release(60);
    clock.advance(3700);
    midi.press(60);
    clock.advance(4001);
    expect(sampler.clicks()).toHaveLength(4);
    expect(results).toEqual([{
      mode: 'listen', valid: true, midiConnected: true, accuracy: 100, played: 3, expected: 3,
      timing: 100, firstProblemStep: null, problem: null,
    }]);
  });

  it.each([[-230, 'early'], [300, 'late']] as const)('separates pitch from timing (%i ms)', async (offset, problem) => {
    const { midi, clock, session, results } = setup({ sound: false });
    await session.play();
    clock.advance(lead);
    midi.press(60);
    midi.press(64);
    midi.release(60);
    clock.advance(2000 + offset);
    midi.press(60);
    clock.advance(2500);
    expect(results[0]).toMatchObject({ valid: true, accuracy: 100, timing: 67, firstProblemStep: 2, problem });
  });

  it('uses only real strikes and reports missed notes, even with app playback', async () => {
    const { sampler, clock, session, results } = setup();
    await session.play();
    clock.advance(5000);
    expect(sampler.noteOns()).toHaveLength(3);
    expect(results[0]).toMatchObject({ valid: true, played: 0, accuracy: 0, timing: 0, firstProblemStep: 0, problem: 'missed' });
  });

  it('never uses an extra press in the first chord to satisfy a later repeated note', async () => {
    const { clock, midi, session, results } = setup();
    await session.play();
    clock.advance(lead);
    midi.press(60);
    midi.press(64);
    midi.release(60);
    clock.advance(100);
    midi.press(60);
    clock.advance(5000);
    expect(results[0]).toMatchObject({
      valid: true, expected: 3, played: 3, accuracy: 67, timing: 67, firstProblemStep: 0, problem: 'wrong',
    });
  });

  it('reports a full manual pass without making claims about missed notes', async () => {
    const { session, clock, results } = setup({}, false);
    await session.play();
    clock.advance(5000);
    expect(results[0]).toMatchObject({ valid: true, midiConnected: false, played: 0, problem: null });
  });

  it.each(['seek', 'jump', 'pause', 'tempo', 'disconnect'])('rejects a partial run (%s)', async (action) => {
    const { midi, clock, session, results } = setup();
    if (action === 'seek') session.seek(2);
    await session.play();
    clock.advance(lead + 50);
    if (action === 'jump') session.next();
    if (action === 'tempo') session.updateSettings({ speed: 1.1 });
    if (action === 'pause') {
      session.pause();
      await session.play();
    }
    if (action === 'disconnect') midi.disconnect();
    clock.advance(5000);
    expect(results[0].valid).toBe(false);
  });

  it('never reports a stop or a disposed session', async () => {
    const { clock, session, results } = setup();
    await session.play();
    session.stop();
    await session.play();
    session.dispose();
    clock.advance(10_000);
    expect(results).toEqual([]);
  });
});

describe('Learn • pulse', () => {
  it('clicks throughout the written rhythm, including rests, with the guide muted', async () => {
    const { sampler, clock, session } = setup({ countIn: true, sound: false, speed: 2 });
    const first = clock.audioNow + START_LEAD_SEC;
    session.setMetronome(true);
    await session.play();
    clock.advance(5000);
    expect(sampler.noteOns()).toEqual([]);
    expect(sampler.clicks().map((c) => Math.round((c.when - first) * 1000))).toEqual([
      0, 500, 1000, 1500, 2000, 2500, 3000, 3500,
    ]);
    expect(sampler.clicks().map((c) => c.accent)).toEqual([true, false, false, false, true, false, false, false]);
    session.setMetronome(false);
    await session.play();
    clock.advance(5000);
    expect(sampler.clicks()).toHaveLength(12); // only count-in on second pass
  });

  it('starts browser audio for the pulse alone and uses equal step times in Steady steps', async () => {
    const { clock, sampler, midi, session, results } = setup({ mode: 'steady', sound: false, stepSeconds: 0.6 });
    session.setMetronome(true);
    await session.play();
    clock.advance(lead);
    midi.press(60);
    midi.press(64);
    midi.release(60);
    clock.advance(1200);
    midi.press(60);
    clock.advance(1500);
    expect(sampler.startCalls).toBe(1);
    expect(sampler.clicks()).toHaveLength(4);
    expect(results[0]).toMatchObject({ mode: 'steady', expected: 3, played: 3, valid: true, accuracy: 100, timing: 100 });
  });
});
