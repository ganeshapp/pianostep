import { useState } from 'react';
import { units, type Unit } from '../../learn/curriculum';
import {
  byId, complete, course, done, LENGTHS, nextItem, nextLesson, PASS_COUNT, planDay, reviewDay,
  type PlanItem, type Progress, type RecordCard,
} from '../../learn/progress';
import { ConfirmDialog, Dialog } from '../common/Dialog';
import { LogoMark, Wordmark } from '../common/Logo';
import { HAND_SELECTION_NAMES } from '../practice/text';
import { lessonHref, LIBRARY_HREF } from '../router';
import { Check, PianoArt, UnitMark } from './CourseArt';
import { CourseNav } from './CourseNav';
import { Guide } from './Guide';
import type { LearnProps } from './Learn';

function PlanRow({ item, index, p }: { item: PlanItem; index: number; p: Progress }) {
  const { lesson } = byId.get(item.id)!;
  const finished = done(item, p);
  return (
    <li>
      <a className={finished ? 'is-done' : ''} href={lessonHref(item.id)}>
        <span className="learn-dot">{finished ? <Check /> : index + 1}</span>
        <span className="plan-title">
          {finished && <span className="visually-hidden">Complete · </span>}
          {item.review && <small>Review · </small>}{lesson.title}
        </span>
        <small>{lesson.minutes} min</small>
      </a>
    </li>
  );
}

function Today({ progress: p, save }: LearnProps) {
  const current = nextItem(p);
  const next = current && byId.get(current.id);
  const extra = nextLesson(p);
  const started = current && p.records[current.id]?.attempts;
  const remaining = p.plan.filter((item) => !done(item, p));
  const minutes = remaining.reduce((sum, item) => sum + byId.get(item.id)!.lesson.minutes, 0);

  return (
    <section className="learn-today" aria-label="Today’s practice">
      <div className="learn-feature">
        <PianoArt />
        <div className="learn-intro">
          <p className="learn-kicker">
            {next ? `${current?.review ? 'Review' : `Unit ${next.unitIndex + 1}`}  ·  ${next.unit.title}` : 'Today’s practice'}
          </p>
          <h1>{next?.lesson.title ?? (extra ? 'All done for today' : 'Course complete')}</h1>
          <p>{next ? next.lesson.why : extra
            ? 'Come back tomorrow for your next set. If you have more time, you can start the next lesson now.'
            : 'Try a beginner piece in the library. Come back tomorrow for a fresh set of review exercises.'}</p>
          <a className="btn" href={next ? lessonHref(next.lesson.id) : extra ? lessonHref(extra.lesson.id) : LIBRARY_HREF}>
            {next ? current?.review ? 'Start review' : started ? 'Continue lesson' : 'Start lesson' : extra ? 'Next lesson' : 'Browse pieces'}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
      <div className="learn-agenda">
        <div className="learn-agenda-head">
          <h2>Today’s plan</h2>
          <div role="group" aria-label="Practice time in minutes" className="learn-lengths">
            {LENGTHS.map((n) => (
              <button key={n} type="button" aria-pressed={p.length === n} aria-label={n + ' minutes'}
                onClick={() => { if (p.length !== n) save(planDay(p, p.day, n)); }}>{n}</button>
            ))}
            <span>min</span>
          </div>
        </div>
        <p className="learn-meta" role="status">
          {p.plan.length ? `${p.plan.length - remaining.length} of ${p.plan.length} done` : 'All caught up for today'}
          {minutes > 0 && `  ·  About ${minutes} min left`}
        </p>
        <ol>
          {p.plan.map((item, i) => <PlanRow key={item.id} item={item} index={i} p={p} />)}
        </ol>
      </div>
    </section>
  );
}

function progressLabel(card?: RecordCard): string {
  if (complete(card)) return 'Complete';
  return card?.passes ? `${card.passes} of ${PASS_COUNT} passes` : card?.attempts ? 'In progress' : '';
}

function UnitRow({ unit, index, p, current }: { unit: Unit; index: number; p: Progress; current?: string }) {
  const { records } = p;
  const [open, setOpen] = useState(() => unit.lessons.some((l) => l.id === current));
  const count = unit.lessons.filter((l) => complete(records[l.id])).length;
  const full = count === unit.lessons.length;
  return (
    <section className={open ? 'learn-unit is-open' : 'learn-unit'}>
      <h3>
        <button className="learn-unit-head" type="button" aria-expanded={open} aria-controls={'unit-' + unit.id}
          onClick={() => setOpen(!open)}>
          <UnitMark index={index} />
          <span className="learn-unit-title">
            <span className="learn-kicker">Unit {index + 1}</span>
            <strong>{unit.title}</strong>
          </span>
          <span className="learn-unit-description">{unit.description}</span>
          <span className="learn-meta">{full && <Check />}{count}/{unit.lessons.length}<span className="visually-hidden"> lessons complete</span></span>
          <svg className="learn-chevron" width="18" height="18" aria-hidden="true" viewBox="0 0 18 18">
            <path d="M3 6l6 6 6-6" stroke="currentColor" fill="none" strokeWidth="1.6" />
          </svg>
        </button>
      </h3>
      <ol hidden={!open} id={'unit-' + unit.id}>
        {unit.lessons.map((l, i) => {
          const card = records[l.id];
          const active = current === l.id;
          return (
            <li key={l.id}>
              <a href={lessonHref(l.id)} className={complete(card) ? 'is-done' : active ? 'is-next' : ''}>
                <span className="learn-dot">{complete(card) ? <Check /> : i + 1}</span>
                <strong>{l.title}</strong>
                <span className="learn-label">{active ? 'Up next' : progressLabel(card)}</span>
                <span className="learn-hand">{HAND_SELECTION_NAMES[l.hands]}</span>
                <span>{l.minutes} min</span>
                <span aria-hidden="true" className="learn-arrow">→</span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function PracticeRecord({ p, close, reset }: { p: Progress; close: () => void; reset: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const played = course.filter(({ lesson }) => p.records[lesson.id])
    .sort((a, b) => p.records[b.lesson.id].lastDay - p.records[a.lesson.id].lastDay);
  return (
    <>
      <Dialog title="Practice record" open onClose={close} className="learn-record">
        <p>Progress is saved in this browser. Scores come from MIDI. Self-checks count towards lessons but don’t set a best tempo.</p>
        {!played.length && <p>Finish your first practice run to see your results here.</p>}
        {played.map(({ lesson }) => {
          const card = p.records[lesson.id];
          const due = reviewDay(card) - p.day;
          const manual = card.selfPasses;
          return (
            <section key={lesson.id}>
              <h3><a href={lessonHref(lesson.id)}>{lesson.title}</a></h3>
              <p>{progressLabel(card)} · {card.attempts} {card.attempts === 1 ? 'run' : 'runs'}
                {manual > 0 && ` · ${manual} self-checked ${manual === 1 ? 'pass' : 'passes'}`}
                {complete(card) && (due <= 0 ? ' · Review due' : ` · Review in ${due} ${due === 1 ? 'day' : 'days'}`)}
              </p>
              {card.accuracy !== null && (
                <p>Last notes {card.accuracy}%{card.timing !== null && ` · Last rhythm ${card.timing}%`}
                  {card.bestBpm > 0 && ` · Best ${card.bestBpm} BPM`}</p>
              )}
            </section>
          );
        })}
        {played.length > 0 && <button type="button" className="link-btn" onClick={() => setConfirming(true)}>Reset lesson progress…</button>}
      </Dialog>
      <ConfirmDialog title="Reset lesson progress?" open={confirming} confirmLabel="Reset progress"
        onCancel={() => setConfirming(false)} onConfirm={reset}>
        <p>This permanently removes all lesson results and resets today’s plan in this browser. Your imported pieces and song settings stay in place.</p>
      </ConfirmDialog>
    </>
  );
}

export function CoursePage({ progress: p, save }: LearnProps) {
  const [panel, setPanel] = useState<'record' | 'guide' | null>(null);
  const current = nextItem(p)?.id ?? nextLesson(p)?.lesson.id;
  const total = course.filter(({ lesson }) => complete(p.records[lesson.id])).length;
  return (
    <div className="learn-page">
      <header className="app-header">
        <a className="brand" href={LIBRARY_HREF}><LogoMark size={42} /><Wordmark className="brand-name" /></a>
        <CourseNav active="learn" />
        <div className="header-actions">
          <button type="button" className="btn btn-small" onClick={() => setPanel('record')}>Practice record</button>
          <button type="button" className="btn btn-small btn-quiet" onClick={() => setPanel('guide')}>How to learn</button>
        </div>
      </header>
      <main className="library-main">
        <Today progress={p} save={save} />
        <div className="learn-heading">
          <div>
            <h2>Beginner course</h2>
            <p className="learn-meta">Follow the units in order or choose any lesson to practise.</p>
          </div>
          <div className="learn-progress">
            <span>{total} of {course.length} lessons complete</span>
            <progress value={total} max={course.length} aria-label="Course progress" />
          </div>
        </div>
        {units.map((unit, i) => <UnitRow key={unit.id} unit={unit} index={i} p={p} current={current} />)}
        <p className="learn-foot">Your practice record stays in this browser. Each day brings a new plan.</p>
      </main>
      {panel === 'record' && <PracticeRecord p={p} close={() => setPanel(null)} reset={() => {
        save(planDay({ ...p, plan: [], records: {} }, p.day));
        setPanel(null);
      }} />}
      {panel === 'guide' && <Guide close={() => setPanel(null)} />}
    </div>
  );
}
