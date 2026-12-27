import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { midi, sampler } from '../../app/services';
import type { HandSelection } from '../../core/types';
import { DEFAULT_SETTINGS } from '../../core/types';
import type { Assessment } from '../../engine/assessment';
import { PracticeSession } from '../../engine/session';
import { generateExercise } from '../../learn/curriculum';
import {
  assess, complete, done, faster, recordTake, suggestedBpm, type Entry, type Mode, type Options, type Take,
} from '../../learn/progress';
import { loadGlobalPrefs, saveGlobalPrefs } from '../../storage/prefs';
import { KeyAudition } from '../keyboard/audition';
import { useMidiConnection } from '../practice/midiConnection';
import { isRunning } from '../practice/practiceFocus';
import { usePracticeShortcuts } from '../practice/shortcuts';
import type { LearnProps } from './Learn';

interface Setup {
  mode: Mode;
  bpm: number;
  hands: HandSelection;
  position: number;
}

export function useDrill({ entry, progress, save }: LearnProps & { entry: Entry }) {
  const { lesson } = entry;
  const card = progress.records[lesson.id];
  const [setup, setSetup] = useState<Setup>(() => ({
    mode: !card ? 'listen' : !entry.timed && midi.inputConnected ? 'follow' : 'along',
    bpm: suggestedBpm(lesson, card),
    hands: lesson.hands,
    position: Math.max(0, lesson.variants.findIndex((v) => v.id === card?.lastVariant)),
  }));
  const { mode, bpm, hands, position } = setup;
  const variant = lesson.variants[position];
  const exercise = useMemo(() => generateExercise(lesson, variant), [lesson, variant]);
  const [host, setHost] = useState<{ exercise: typeof exercise; player: PracticeSession }>();
  const session = host?.exercise === exercise ? host.player : undefined;
  const [feedback, setFeedback] = useState<Take>();
  const [recenter, setRecenter] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [rotate, setRotate] = useState(false);
  const [again, setAgain] = useState(false);
  const [autoStart, setAutoStart] = useState(false);
  const options = progress.options;
  const audition = useMemo(() => new KeyAudition(sampler), []);
  const conn = useMidiConnection(midi, {
    savedInputId: null,
    savedInputName: loadGlobalPrefs().midiInputName,
    onConnected: (_, name) => saveGlobalPrefs({ midiInputName: name }),
  });
  const handleResult = useRef<(a: Assessment) => void>(() => {});

  // Session creation (MIDI subscriptions, audio) must never run during React render.
  useEffect(() => {
    const player = new PracticeSession(exercise.score, DEFAULT_SETTINGS, {
      midi, sampler, onAssessment: (result) => handleResult.current(result),
    });
    setHost({ exercise, player });
    return () => {
      player.dispose();
      audition.releaseAll();
    };
  }, [exercise, audition]);

  useLayoutEffect(() => {
    if (!session) return;
    const timed = mode === 'along' || mode === 'steady';
    session.setMetronome(timed && options.click);
    session.updateSettings({
      mode: mode === 'along' ? 'listen' : mode, hands, speed: bpm / lesson.targetBpm,
      stepSeconds: 60 / bpm, countIn: timed && options.countIn,
      monitorInput: options.monitor, sound: mode === 'listen' || (timed && options.guide),
    });
  }, [session, lesson, bpm, mode, hands, options]);

  function finish(take: Take) {
    const outcome = assess(entry, take);
    const next = recordTake(progress, entry, take);
    if (next !== progress) save(next);
    setFeedback(take);
    if (options.ramp && mode === 'along' && (outcome === 'speed' || outcome === 'pass')) {
      setSetup({ ...setup, bpm: faster(bpm, lesson) });
    }
    // Pause on a newly completed lesson or review. A later visit can loop
    // the same skill indefinitely, including rotating through other keys.
    const item = progress.plan.find((i) => i.id === lesson.id);
    const wasDone = item ? done(item, progress) : complete(card);
    const reachedGoal = !wasDone && outcome === 'pass' && complete(next.records[lesson.id]);
    if (repeat && outcome !== 'ask') {
      if (reachedGoal || outcome === 'partial' || outcome === 'silent') setRepeat(false);
      else setAgain(true);
    }
  }
  useLayoutEffect(() => {
    handleResult.current = (result) => finish({ mode, hands, bpm, result, variant: variant.id });
  });

  function clear() {
    setAgain(false);
    setFeedback(undefined);
    setAutoStart(false);
    setRecenter((n) => n + 1);
  }

  function configure(patch: Partial<Setup>, start = false) {
    session?.stop();
    clear();
    setSetup({ ...setup, ...patch });
    setAutoStart(start);
  }

  const toggle = () => {
    if (!session) return;
    if (again) {
      configure({});
      return;
    }
    clear();
    session.togglePlay();
  };

  useEffect(() => {
    if (!again) return;
    const cancel = () => setAgain(false);
    const timer = window.setTimeout(() => {
      const change = rotate && feedback && ['pass', 'demo'].includes(assess(entry, feedback));
      configure(change ? { position: (position + 1) % lesson.variants.length } : {}, true);
    }, 1800);
    window.addEventListener('pagehide', cancel);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', cancel);
    };
  }, [again, rotate, feedback, position, entry, lesson]);

  // A new position needs a new score. Wait until the replacement session is ready.
  useEffect(() => {
    if (autoStart && session) {
      setAutoStart(false);
      void session.play();
    }
  }, [autoStart, session]);

  function option(key: keyof Options, value: boolean) {
    if (key === 'countIn' || key === 'click' || key === 'guide') configure({});
    save({ ...progress, options: { ...options, [key]: value } });
  }

  function seek(action: () => void) {
    clear();
    action();
  }
  const actions = {
    togglePlay: toggle,
    restart: () => configure({}, !!session && isRunning(session.getSnapshot().status)),
    stop: () => configure({}),
    prev: () => session && seek(session.prev),
    next: () => session && seek(session.next),
  };
  usePracticeShortcuts({ toggle, restart: actions.restart, prev: actions.prev, next: actions.next }, !!session);

  return {
    setup, variant, exercise, session, audition, conn, recenter, feedback, options, repeat, rotate, again,
    configure, actions, option, setRotate, setRepeat: (value: boolean) => {
      if (!value) setAgain(false);
      setRepeat(value);
    },
    onSeek: (i: number) => seek(() => session?.seek(i)),
    selfCheck: (self: boolean) => { if (feedback) finish({ ...feedback, self }); },
  };
}

export type Drill = ReturnType<typeof useDrill>;
