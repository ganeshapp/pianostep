import { useMemo } from 'react';
import type { StepSequence } from '../../core/types';
import { byId } from '../../learn/progress';
import { recommend } from '../../learn/recommend';
import { Dialog } from '../common/Dialog';
import { LEARN_HREF, lessonHref } from '../router';

interface Props {
  pieceId: string;
  sequence: StepSequence;
  close: () => void;
  showStep: (index: number) => void;
}

export default function RelatedLessons({ pieceId, sequence, close, showStep }: Props) {
  const suggestions = useMemo(() => recommend(sequence), [sequence]);
  return (
    <Dialog title="Related lessons" open onClose={close} className="ps-related">
      <p>{suggestions.length
        ? 'These patterns appear in the hands and measures you selected. Try a short exercise, then come back to the piece.'
        : 'No matching patterns found in this selection. Try more measures or explore the beginner course.'}</p>
      {suggestions.map(({ lessonId, reason, stepIndex }) => {
        const entry = byId.get(lessonId);
        if (!entry) return null;
        return (
          <section key={lessonId}>
            <h3><a href={lessonHref(lessonId, pieceId)}>{entry.lesson.title} →</a></h3>
            <p>{reason}</p>
            <button className="link-btn" type="button" onClick={() => showStep(stepIndex)}>
              Show step {stepIndex + 1} in this piece
            </button>
          </section>
        );
      })}
      <a className="btn btn-small" href={LEARN_HREF}>Browse beginner lessons</a>
    </Dialog>
  );
}
