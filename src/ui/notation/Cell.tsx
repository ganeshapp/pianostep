import type { CellKind, Hand, HandCell, NoteToken } from '../../core/types';
import { cellAriaLabel, HAND_NAME, HOLD_GLYPH, REST_GLYPH } from './labels';
import { Token } from './Token';
import './notation.css';

export interface CellProps {
  hand: Hand;
  /** A missing cell means this hand does nothing at this step. */
  cell: HandCell | undefined;
  showFingers?: boolean;
  /** Lessons spell out quiet steps, and optionally label each strike with its fingering. */
  lesson?: { holding: boolean; finger?: (midi: number) => number | undefined };
}

/** One hand's instruction for one step: a token stack, "—" or a rest dot. */
export function Cell({ hand, cell, showFingers, lesson }: CellProps) {
  const kind: CellKind = cell?.kind ?? 'hold';
  if (kind === 'hold' || kind === 'rest' || !cell || cell.tokens.length === 0) {
    const glyphKind = kind === 'rest' ? 'rest' : 'hold';
    if (lesson) {
      const instruction = glyphKind === 'rest' ? 'Lift' : lesson.holding ? 'Hold' : 'Rest';
      return (
        <span className={`nt-cell nt-cell--${glyphKind}`} data-hand={hand}>
          <span className="nt-word" role="img" aria-label={`${HAND_NAME[hand]}: ${instruction}`}>
            {instruction}
          </span>
        </span>
      );
    }
    return (
      <span className={`nt-cell nt-cell--${glyphKind}`} data-hand={hand}>
        <span className={`nt-glyph nt-glyph--${glyphKind}`} role="img" aria-label={cellAriaLabel(hand, glyphKind)}>
          {glyphKind === 'rest' ? REST_GLYPH : HOLD_GLYPH}
        </span>
      </span>
    );
  }
  function fingerFor(token: NoteToken) {
    if (token.action === 'release') return undefined;
    if (lesson) return lesson.finger?.(token.midi);
    return showFingers ? token.finger : undefined;
  }
  return (
    <span className={`nt-cell nt-cell--${kind}`} data-hand={hand}>
      {cell.tokens.map((t) => (
        <Token
          key={`${t.action}-${t.midi}`}
          hand={hand}
          token={t}
          finger={fingerFor(t)}
        />
      ))}
    </span>
  );
}
