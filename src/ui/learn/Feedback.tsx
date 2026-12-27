import type { ReactNode } from 'react';
import { midiToLabel } from '../../core/pitch';
import { assess, complete, course, nextItem, type Entry, type Progress, type Take } from '../../learn/progress';
import { LEARN_HREF, lessonHref } from '../router';
import { HAND_SELECTION_NAMES } from '../practice/text';
import type { Drill } from './useDrill';

function problemHint(take: Take, drill: Drill) {
  const { firstProblemStep, problem } = take.result;
  if (firstProblemStep === null || !problem) return 'Try again a little slower.';
  const tip = {
    wrong: 'Check the highlighted keys before pressing.',
    missed: 'A note was missing. Check the whole column.',
    early: 'You came in early. Wait for the beat.',
    late: 'You came in late. Get the next finger ready sooner.',
  }[problem];
  const step = drill.session?.getSnapshot().sequence.steps[firstProblemStep];
  const keys = [...(step?.attacks.L ?? []), ...(step?.attacks.R ?? [])].map(midiToLabel);
  return `Step ${firstProblemStep + 1}${keys.length ? ' (' + keys.join(' + ') + ')' : ''} · ${tip}`;
}

function suggestNext(p: Progress, entry: Entry) {
  if (p.plan.some((item) => item.id === entry.lesson.id)) {
    const item = nextItem(p);
    return item ? { href: lessonHref(item.id), label: 'Next in plan' } : { href: LEARN_HREF, label: 'Finish today’s plan' };
  }
  const next = course[course.indexOf(entry) + 1];
  return next ? { href: lessonHref(next.lesson.id), label: 'Next lesson' } : { href: LEARN_HREF, label: 'Back to Learn' };
}

interface FeedbackProps {
  entry: Entry;
  progress: Progress;
  drill: Drill;
  take: Take;
}

export function Feedback({ entry, progress, drill, take }: FeedbackProps) {
  const { lesson } = entry;
  const card = progress.records[lesson.id];
  const { result, mode } = take;
  const { configure, setup, again, selfCheck } = drill;
  const outcome = assess(entry, take);
  const measured = result.valid && result.midiConnected && result.played > 0 && mode !== 'listen';
  const next = suggestNext(progress, entry);
  const passed = complete(card);
  const canFollow = drill.conn.phase === 'connected';
  const problemStep = result.firstProblemStep;
  const review = progress.plan.some((item) => item.id === lesson.id && item.review);
  let title: string;
  let message: string;
  let controls: ReactNode;
  const action = (label: string, fn: () => void, secondary = false) => (
    <button type="button" className={'btn btn-small' + (secondary ? '' : ' btn-primary')} onClick={fn}>{label}</button>
  );
  const start = (label: string, changes: Parameters<Drill['configure']>[0] = {}) =>
    action(label, () => configure(changes, true));

  switch (outcome) {
    case 'demo':
      title = 'Your turn';
      message = canFollow ? 'Take your time. Follow me waits for each note.' : 'Play on your keyboard and check yourself, or connect a piano for feedback.';
      controls = canFollow ? start('Start Follow me', { mode: 'follow' }) : start('Play along', { mode: 'along' });
      break;
    case 'partial':
      title = 'Practice only';
      message = 'For a pass, play from the beginning without pausing, skipping or changing pianos.';
      controls = start('Full run');
      break;
    case 'silent':
      title = 'No notes received';
      message = 'Press a key on your piano and look for a dot on the keyboard. Check the selected MIDI input if nothing appears.';
      controls = start('Try again');
      break;
    case 'hands':
      title = HAND_SELECTION_NAMES[take.hands] + ' practice';
      message = 'Put the two parts together when you feel ready.';
      controls = start('Try both hands', { hands: 'both' });
      break;
    case 'pulse':
      title = 'Ready for the rhythm?';
      message = 'Use Play along to follow the written rhythm and work towards a pass.';
      controls = start('Play along', { mode: 'along' });
      break;
    case 'ask':
      title = 'How did that feel?';
      message = 'Self-check · Did you play the right notes in time? ' + lesson.goal;
      controls = <>{action('Not yet', () => selfCheck(false), true)}{action('Yes, I did', () => selfCheck(true))}</>;
      break;
    case 'retry':
      title = 'Try once more';
      message = take.self === false ? lesson.tip : problemHint(take, drill);
      controls = <>
        {problemStep !== null && action('Show step ' + (problemStep + 1), () => drill.onSeek(problemStep), true)}
        {mode === 'along' && take.bpm > 30 &&
          action('Slow down', () => configure({ bpm: Math.max(30, take.bpm - 5) }, true), true)}
        {start('Try again')}
      </>;
      break;
    case 'speed': {
      const nextBpm = setup.bpm > take.bpm ? setup.bpm : Math.min(take.bpm + 5, lesson.targetBpm);
      title = 'Steady at ' + take.bpm + ' BPM';
      message = `Build up to ${lesson.targetBpm} BPM for a pass.`;
      controls = start('Try ' + nextBpm + ' BPM', { bpm: nextBpm });
      break;
    }
    case 'pass': {
      const newPosition = (setup.position + 1) % lesson.variants.length;
      title = passed ? (review ? 'Review complete' : 'Lesson complete') : 'First pass';
      message = passed ? 'Move on when the pattern feels comfortable, or try it in a new position.' : 'One more pass to finish. ' + lesson.goal;
      controls = passed
        ? <>
          {action('Try ' + lesson.variants[newPosition].label, () => configure({ position: newPosition }), true)}
          <a href={next.href} className="btn btn-small btn-primary">{next.label} →</a>
        </>
        : start('Play again');
      break;
    }
  }
  return (
    <section className={'lesson-feedback' + (outcome === 'pass' ? ' is-success' : '')} aria-label="Run results">
      <div role="status">
        <strong>{title}</strong>
        {measured && <span className="lesson-scores">{result.accuracy}% notes{result.timing !== null && ` · ${result.timing}% on time`}</span>}
        {take.self === true && <span className="lesson-scores">Self-checked</span>}
        <p>{message}</p>
      </div>
      <div className="feedback-buttons">
        {again ? action('Stop repeat', drill.actions.stop) : controls}
      </div>
    </section>
  );
}
