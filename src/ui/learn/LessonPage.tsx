import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { isBlackKey, midiToLabel } from '../../core/pitch';
import type { Hand, HandSelection } from '../../core/types';
import type { PracticeSession, SessionSnapshot } from '../../engine/session';
import type { Exercise } from '../../learn/curriculum';
import {
  complete, MIN_ACCURACY, MIN_TIMING, PASS_COUNT, type Entry, type Mode, type Options, type Progress,
} from '../../learn/progress';
import { Dialog } from '../common/Dialog';
import { LogoMark } from '../common/Logo';
import { keepFocusOnMouse } from '../common/pointerFocus';
import { Keyboard } from '../keyboard/Keyboard';
import { Timeline } from '../notation/Timeline';
import { ConnectPiano, MidiNotice } from '../practice/ConnectPiano';
import { IconNext, IconPause, IconPlay, IconPrev, IconRestart, IconStop } from '../practice/Icons';
import { isRunning, revealScroll } from '../practice/practiceFocus';
import { Segmented } from '../practice/Segmented';
import { HAND_SELECTION_NAMES, statusMessage } from '../practice/text';
import { LEARN_HREF, pieceHref } from '../router';
import { Check } from './CourseArt';
import { Feedback } from './Feedback';
import { Guide } from './Guide';
import type { LearnProps } from './Learn';
import { useDrill, type Drill } from './useDrill';
import '../practice/practice.css';
import './lesson.css';

type PageProps = LearnProps & { entry: Entry; from?: string };

const modes: Record<Mode, string> = {
  listen: 'Listen', follow: 'Follow me', steady: 'Steady steps', along: 'Play along',
};

const explanations: Record<Mode, string> = {
  listen: 'Hear the pattern first. Watch the coloured keys and finger numbers.',
  follow: 'Press the highlighted keys. Take as long as you need.',
  steady: 'Every column gets the same time. Practise the movements here.',
  along: 'Play the notes in rhythm with the marker.',
};

const optionLabels: Record<keyof Options, string> = {
  fingers: 'Show finger numbers',
  monitor: 'Hear my MIDI keyboard through the browser',
  countIn: 'Count in with four clicks',
  click: 'Keep the metronome ticking',
  guide: 'Play the guide notes as I practise',
  ramp: 'Raise the tempo by 5 BPM after a good Play along run, up to the target',
};

function Settings({ drill, close }: { drill: Drill; close: () => void }) {
  return (
    <Dialog open title="Practice options" onClose={close} className="lesson-options">
      <p>For all lessons</p>
      {(['fingers', 'monitor', 'countIn', 'click', 'guide', 'ramp'] as const).map((key) => (
        <label key={key}><input type="checkbox" checked={drill.options[key]}
          onChange={(e) => drill.option(key, e.target.checked)} />{optionLabels[key]}</label>
      ))}
      <p>For this lesson</p>
      <label><input type="checkbox" checked={drill.rotate} onChange={(e) => {
        drill.setRotate(e.target.checked);
        if (e.target.checked) drill.setRepeat(true);
      }} />Move to the next variation after each passing run or demo on Repeat</label>
      <small>Count-in, metronome and guide notes apply to Steady steps and Play along. Repeats stop when you first reach the goal. Without MIDI, rate each Play along run first.</small>
    </Dialog>
  );
}

function LessonGoal({ entry, p }: { entry: Entry; p: Progress }) {
  const { lesson } = entry;
  const card = p.records[lesson.id];
  const review = p.plan.some((i) => i.id === lesson.id && i.review);
  const passed = review ? card?.lastPass === p.day : complete(card);
  const goal = entry.timed ? `Play along at ${lesson.targetBpm} BPM${lesson.hands === 'both' ? ' with both hands' : ''}` : 'Follow me or Play along at any speed';
  return (
    <div className="lesson-goal">
      <strong>{passed ? <><Check /> {review ? 'Review complete' : 'Lesson complete'}</>
        : review ? 'Review · Pass once' : `${card?.passes ?? 0} of ${PASS_COUNT} passes`}</strong>
      <p>{goal}</p>
      <small>{MIN_ACCURACY}% notes · {MIN_TIMING}% on time in Play along</small>
    </div>
  );
}

function Controls({ drill, entry, settings }: { drill: Drill; entry: Entry; settings: () => void }) {
  const { lesson } = entry;
  const { configure, setup, conn, repeat, setRepeat } = drill;
  const { mode, bpm } = setup;
  const max = Math.min(120, lesson.targetBpm * 2);
  return (
    <section className="lesson-controls" aria-label="Practice settings">
      <Segmented<Mode> label="Mode" hideLabel value={mode} onChange={(mode) => configure({ mode })}
        options={(Object.keys(modes) as Mode[]).map((value) => ({
          value, label: modes[value], hint: explanations[value],
        }))} />
      {mode !== 'follow' && (
        <div className="lesson-tempo" role="group" aria-label="Tempo">
          <button type="button" aria-label="Slower" disabled={bpm <= 30} onClick={() => configure({ bpm: Math.max(30, bpm - 5) })}>−</button>
          <span>{bpm} {mode === 'steady' ? 'steps/min' : 'BPM'}</span>
          <button type="button" aria-label="Faster" disabled={bpm >= max} onClick={() => configure({ bpm: Math.min(max, bpm + 5) })}>+</button>
        </div>
      )}
      {mode === 'follow' && conn.phase !== 'connected' && <span className="learn-meta">Connect your piano or choose Play along for a self-check.</span>}
      <label className="lesson-repeat"><input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} /> Repeat</label>
      <button className="btn btn-small" type="button" onClick={settings}>Options</button>
    </section>
  );
}

// Keep finger numbers visible on held notes after the other hand moves.
function fingerMap(snapshot: SessionSnapshot, exercise: Exercise) {
  const out: Record<Hand, Record<number, number>> = { R: {}, L: {} };
  const { sequence, stepIndex } = snapshot;
  const tick = sequence.steps[stepIndex]?.tick ?? 0;
  for (const press of sequence.presses) {
    if (press.startTick > tick || tick >= press.endTick) continue;
    const finger = exercise.fingerAt(press.startTick, press.hand, press.midi);
    if (finger) out[press.hand][press.midi] = finger;
  }
  return out;
}

function Pulse({ session, bpm, lead }: { session: PracticeSession; bpm: number; lead: number }) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    let frame: number;
    const advance = () => {
      const elapsed = session.getPassageTime()?.elapsed ?? 0;
      const count = Math.floor(elapsed * bpm / 60);
      setBeat((old) => old === count ? old : count);
      frame = requestAnimationFrame(advance);
    };
    advance();
    return () => cancelAnimationFrame(frame);
  }, [session, bpm]);
  return (
    <span className="lesson-pulse" aria-hidden="true">
      {beat < lead && <span>Wait {lead - beat}</span>}
      {[0, 1, 2, 3].map((i) => <span className={beat % 4 === i ? 'is-beat' : ''} key={i}>{i + 1}</span>)}
    </span>
  );
}

// A common first-lesson mistake is finding a C in the wrong octave. The
// physical key may be outside the on-screen keyboard, so always name it.
function correction({ wrong, waitingFor }: SessionSnapshot): string | null {
  if (wrong.length !== 1 || waitingFor.length !== 1) return null;
  const played = wrong[0];
  const target = waitingFor[0];
  const distance = Math.abs(target - played);
  const direction = target > played ? 'right' : 'left';
  const move = distance === 12 ? 'one octave' : distance === 1 ? 'one key' : '';
  const destination = move ? `${move} to the ${direction}` : `on the ${direction}`;
  return `Release ${midiToLabel(played)}. Try ${midiToLabel(target)}, the ${isBlackKey(target) ? 'black' : 'white'} key ${destination}.`;
}

function Transport({ drill, snapshot }: { drill: Drill; snapshot: SessionSnapshot }) {
  const { actions, setup, session, options, again } = drill;
  const { status, stepIndex, stepCount, midiInputConnected, sequence } = snapshot;
  const { mode, bpm } = setup;
  const running = isRunning(status);
  const connect = mode === 'follow' && !midiInputConnected;
  const msg = statusMessage(snapshot);
  const label = again ? 'Stop repeat' : running ? 'Pause' : connect ? 'Connect piano'
    : status === 'paused' ? 'Resume' : mode === 'listen' ? 'Play demo' : mode === 'follow' ? 'Start' : 'Play';
  const lead = (sequence.steps[0]?.tick ?? 0) / drill.exercise.score.tempo.ticksPerQuarter;
  let detail = explanations[mode];
  if (mode === 'along' && !midiInputConnected) detail = 'Play on your piano and rate your run at the end.';
  if (mode === 'along' && options.countIn && status === 'stopped') detail = 'Wait for four clicks. ' + detail;
  if (mode === 'listen' && !options.fingers) detail = 'Hear the pattern and follow the coloured keys.';
  if (lead && (mode === 'listen' || mode === 'along') && stepIndex === 0) detail = `Your part begins after ${lead} beats of rest.`;
  if (msg && status !== 'finished') detail = msg.text;
  if (status === 'waiting') detail = correction(snapshot) ?? detail;
  if (status === 'stopped' && midiInputConnected && snapshot.physicalDown.length) {
    detail = `Your keys · ${snapshot.physicalDown.map(midiToLabel).join(' + ')}`;
  }
  if (connect) detail = 'Choose a MIDI input to practise at your own pace.';
  if (status === 'finished') detail = again ? 'Repeating shortly…' : 'Run finished';
  return (
    <div className="lesson-transport">
      <div className="ps-transport" role="group" aria-label="Playback">
        <button type="button" className="ps-transport__btn" onClick={actions.restart} title="Restart" aria-label="Restart"><IconRestart /></button>
        <button type="button" className="ps-transport__btn" onClick={actions.prev} disabled={stepIndex <= 0}
          title="Previous step" aria-label="Previous step"><IconPrev /></button>
        <button type="button" className="btn btn-primary" onMouseDown={keepFocusOnMouse}
          onClick={connect ? drill.conn.connect : actions.togglePlay}>
          {again ? <IconStop /> : running ? <IconPause /> : <IconPlay />}{label}
        </button>
        <button type="button" className="ps-transport__btn" onClick={actions.next} disabled={stepIndex >= stepCount - 1}
          title="Next step" aria-label="Next step"><IconNext /></button>
        <button type="button" className="ps-transport__btn" onClick={actions.stop} disabled={status === 'stopped' && !stepIndex}
          title="Stop" aria-label="Stop"><IconStop /></button>
      </div>
      <p role="status" className={msg?.tone === 'wrong' ? 'is-wrong' : ''}>{detail}</p>
      {session && status === 'playing' && mode !== 'steady' ? <Pulse session={session} bpm={bpm} lead={lead} />
        : <span className="lesson-step">Step {stepIndex + 1} of {stepCount}</span>}
    </div>
  );
}

function Player({ entry, drill, session, progress }: {
  entry: Entry; drill: Drill; session: PracticeSession; progress: Progress;
}) {
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const { status, sequence, stepIndex } = snapshot;
  const { exercise, setup, options, feedback, recenter } = drill;
  const running = isRunning(status);
  const notation = useMemo(() => ({
    ticksPerQuarter: exercise.score.tempo.ticksPerQuarter, fingerAt: exercise.fingerAt, showFingers: options.fingers,
  }), [exercise, options.fingers]);
  const keys = useMemo(() => entry.unitIndex === 0 ? [...new Set([60, ...sequence.usedKeys])] : sequence.usedKeys,
    [entry.unitIndex, sequence]);
  const area = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!area.current || (!running && !feedback)) return;
    const height = window.innerHeight;
    const top = revealScroll(area.current.getBoundingClientRect(), height);
    if (top > 0) window.scrollBy({ top });
  }, [running, feedback]);
  return (
    <div className="ps-practice" ref={area}>
      <section className="ps-notes" aria-label="Exercise notes">
        <Timeline sequence={sequence} measures={exercise.score.measures} stepIndex={stepIndex}
          lesson={notation} getPosition={session.getVisualPosition} onSeek={drill.onSeek}
          browsable={!running} recenterKey={recenter} />
      </section>
      <Transport drill={drill} snapshot={snapshot} />
      {feedback && <Feedback entry={entry} drill={drill} progress={progress} take={feedback} />}
      <Keyboard lesson frameKeys={keys} labelKeys={keys} expected={snapshot.expected} struck={snapshot.struck}
        physicalDown={snapshot.physicalDown} wrong={snapshot.wrong} pedalDown={snapshot.pedalDown}
        hands={sequence.hands} showPhysical={snapshot.midiInputConnected} showWrong={setup.mode === 'follow'}
        fingers={options.fingers ? fingerMap(snapshot, exercise) : undefined} audition={drill.audition} />
    </div>
  );
}

export function LessonPage(props: PageProps) {
  const { entry, progress } = props;
  const { lesson, unit } = entry;
  const drill = useDrill(props);
  const { session, setup, configure, variant, conn } = drill;
  const [panel, setPanel] = useState<'guide' | 'options' | null>(null);
  const open = (name: 'guide' | 'options') => {
    if (session && (isRunning(session.getSnapshot().status) || drill.again)) drill.actions.stop();
    setPanel(name);
  };
  return (
    <main className="ps-page lesson">
      <header className="lesson-header">
        <a className="ps-back" href={LEARN_HREF}><LogoMark size={28} /> Learn</a>
        {props.from && <a className="ps-back" href={pieceHref(props.from)}>Back to piece</a>}
        <span>{unit.title} <span aria-hidden="true">/</span> Lesson {entry.index + 1} of {unit.lessons.length}</span>
        <ConnectPiano conn={conn} />
        <button className="ps-help-btn" type="button" onClick={() => open('guide')} aria-label="How to learn">?</button>
      </header>
      <MidiNotice conn={conn} />
      <section className="lesson-brief">
        <div className="lesson-title">
          <h1>{lesson.title}</h1>
          <p>{lesson.why}</p>
        </div>
        <div className="lesson-instructions">
          <p><strong>Set up</strong> {variant.setup}</p>
          <p><strong>Try this</strong> {lesson.tip}</p>
        </div>
        <LessonGoal entry={entry} p={progress} />
      </section>
      <div className="lesson-task">
        <label>Variation
          <select aria-label="Variation" value={setup.position} onChange={(e) => configure({ position: Number(e.target.value) })}>
            {lesson.variants.map((v, i) => <option key={v.id} value={i}>{v.label}</option>)}
          </select>
        </label>
        {lesson.hands === 'both' ? (
          <label>Hands
            <select aria-label="Hands" value={setup.hands} onChange={(e) => configure({ hands: e.target.value as HandSelection })}>
              {(['both', 'R', 'L'] as const).map((hand) => <option key={hand} value={hand}>{HAND_SELECTION_NAMES[hand]}</option>)}
            </select>
          </label>
        ) : <span>{HAND_SELECTION_NAMES[lesson.hands]}</span>}
        <p><strong>Goal</strong> {lesson.goal}</p>
      </div>
      <Controls drill={drill} entry={entry} settings={() => open('options')} />
      {session && <Player entry={entry} drill={drill} session={session} progress={progress} />}
      {panel === 'guide' && <Guide close={() => setPanel(null)} />}
      {panel === 'options' && <Settings drill={drill} close={() => setPanel(null)} />}
    </main>
  );
}
