import { useEffect, useState } from 'react';
import { byId, localDay, planDay, type Progress } from '../../learn/progress';
import { loadProgress } from '../../learn/store';
import { COURSE_KEY, courseDataIsTemporary, writeCourseData } from '../../storage/prefs';
import { LEARN_HREF } from '../router';
import { CoursePage } from './CoursePage';
import { LessonPage } from './LessonPage';
import './learn.css';

export interface LearnProps {
  progress: Progress;
  save: (value: Progress) => void;
}

export default function Learn({ id, from }: { id?: string; from?: string }) {
  const [progress, setProgress] = useState(() => loadProgress());
  const [temporary, setTemporary] = useState(courseDataIsTemporary);
  const entry = id ? byId.get(id) : undefined;
  const save = (value: Progress) => {
    setTemporary(!writeCourseData(value));
    setProgress(value);
  };

  useEffect(() => {
    document.title = [entry?.lesson.title, 'Learn', 'Piano Steps'].filter(Boolean).join(' · ');
  }, [entry]);

  useEffect(() => {
    // A lesson opened from a piece in a second tab also advances this plan.
    const refresh = (event: StorageEvent) => {
      if (event.key === COURSE_KEY || event.key === null) setProgress(loadProgress());
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  useEffect(() => {
    // A tab may stay open overnight. A new plan mustn't interrupt a running exercise.
    const checkDay = () => {
      const day = localDay();
      if (progress.day !== day) save(planDay(progress, day));
    };
    const timer = window.setInterval(checkDay, 60000);
    window.addEventListener('focus', checkDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkDay);
    };
  }, [progress]);

  if (id && !entry) {
    return (
      <main className="page-message">
        <h1>Lesson unavailable</h1>
        <a className="btn" href={LEARN_HREF}>Back to Learn</a>
      </main>
    );
  }
  return (
    <>
      {temporary && <p className="learn-warning" role="status">Browser storage is unavailable. Progress lasts until you reload.</p>}
      {entry
        ? <LessonPage entry={entry} progress={progress} save={save} from={from} />
        : <CoursePage progress={progress} save={save} />}
    </>
  );
}
