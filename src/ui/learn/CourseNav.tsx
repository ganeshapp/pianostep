import { LEARN_HREF, LIBRARY_HREF } from '../router';
import { KeyMotif } from './CourseArt';
import './nav.css';

export function CourseNav({ active }: { active: 'learn' | 'library' }) {
  return (
    <nav aria-label="Piano Steps" className="course-nav">
      <a href={LEARN_HREF} aria-current={active === 'learn' ? 'page' : undefined}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 5Q7 3 2 4v12q5-1 8 1 3-2 8-1V4q-5-1-8 1v12" />
        </svg>
        Learn
      </a>
      <a href={LIBRARY_HREF} aria-current={active === 'library' ? 'page' : undefined}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7 14V5l10-2v10M7 8l10-2" /><ellipse cx="4.5" cy="15" rx="2.5" ry="2" /><ellipse cx="14.5" cy="13" rx="2.5" ry="2" />
        </svg>
        Library
      </a>
    </nav>
  );
}

export function CourseInvite() {
  return (
    <a className="course-invite" href={LEARN_HREF}>
      <KeyMotif />
      <div>
        <strong>Beginner lessons</strong>
        <span>Build your skills with a daily plan, from your first note to playing with both hands.</span>
      </div>
      <b>Open Learn <span aria-hidden="true">→</span></b>
    </a>
  );
}
