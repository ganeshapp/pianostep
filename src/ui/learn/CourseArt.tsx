import { useId } from 'react';

/** The keyboard motifs share the real two / three groupings of the black keys. */
function Keybed({ count = 14 }: { count?: number }) {
  const keys = Array.from({ length: count }, (_, i) => i);
  return (
    <g stroke="#21352e" strokeWidth="1.4" strokeLinejoin="round">
      <rect x="-5" y="-8" width={22 * count + 10} height="120" rx="5" fill="#243c35" />
      {keys.map((i) => (
        <g key={i} transform={`translate(${i * 22} 0)`}>
          <rect width="22" height="105" rx="3" fill="#bfb59d" />
          <rect width="22" height="100" rx="3" fill={i === 7 ? '#f6bf75' : '#fff9e9'} />
        </g>
      ))}
      {keys.filter((i) => i < count - 1 && ![2, 6].includes(i % 7)).map((i) => (
        <g key={i} transform={`translate(${i * 22 + 15} 0)`}>
          <rect y="-1" width="14" height="61" rx="2" fill="#122822" />
          <path d="M3 3 V53 H11" stroke="#456056" fill="none" />
        </g>
      ))}
      <rect x="-4" y="-7" width={22 * count + 8} height="8" fill="#c3794f" />
    </g>
  );
}

function Star({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <path transform={`translate(${x} ${y}) scale(${size / 10})`} fill="currentColor"
      d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12" />
  );
}

export function PianoArt() {
  const id = useId();
  return (
    <svg viewBox="0 0 310 290" aria-hidden="true" className="learn-art" fill="none">
      <defs>
        <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <path d="M0 0 V5" stroke="#c0d2be" strokeWidth="1.5" />
        </pattern>
      </defs>
      <circle cx="214" cy="177" r="110" fill={`url(#${id})`} opacity=".22" />
      <circle cx="214" cy="177" r="132" stroke="#98b49d" opacity=".6" />
      <g stroke="#98b49d" strokeWidth="1.1">
        {[0, 1, 2, 3, 4].map((n) => (
          <path key={n} transform={`translate(0 ${n * 8})`} d="M8 215C62 62 183 189 250 56Q276 6 325 8" />
        ))}
      </g>
      <g fill="#f4bc79" stroke="#f4bc79" strokeWidth="3" strokeLinecap="round">
        <g transform="translate(108 138) rotate(-17)">
          <ellipse rx="8" ry="5.4" transform="rotate(-13)" />
          <path d="M7 -2 V-40 L39 -43 V-7" fill="none" />
          <path d="M7 -37 L39 -40" strokeWidth="6" />
          <ellipse cx="32" cy="-5" rx="8" ry="5.4" transform="rotate(-13 32 -5)" />
        </g>
        <g transform="translate(218 98) rotate(13)">
          <ellipse rx="8" ry="5.4" transform="rotate(-20)" />
          <path d="M7 -3V-39Q10 -30 23 -28Q32 -25 30 -16" />
        </g>
      </g>
      <g transform="translate(40 237) rotate(-23) skewX(11)">
        <Keybed />
      </g>
      <g color="#ffdc98">
        <Star x={80} y={74} size={10} /><Star x={93} y={62} size={4} />
        <Star x={51} y={205} size={13} /><Star x={185} y={32} size={6} />
        <Star x={278} y={87} size={8} />
      </g>
    </svg>
  );
}

export function KeyMotif() {
  return (
    <svg className="key-motif" aria-hidden="true" width="85" height="50" viewBox="0 0 250 146">
      <g transform="translate(14 29) rotate(-6)"><Keybed count={10} /></g>
    </svg>
  );
}

const strokes = [
  'M3 5h22v18H3z M8 5v18M14 5v18M20 5v18M8 5v9M14 5v9',
  'M4 14l4 5V8a1.6 1.6 0 0 1 3 0v6-9a1.6 1.6 0 0 1 3 0v9-10a1.6 1.6 0 0 1 3 0v10-8a1.6 1.6 0 0 1 3 0v10-6a1.6 1.6 0 0 1 3 0v7c0 11-12 11-16 5l-5-6q-1-3 2-2z',
  'M5 24L11 4h6l6 20z M7 19h14M14 19L22 5M18 9l3 1',
  'M2 21h6m3-7h6m3-7h6M6 15V7h8m-3-3 3 3-3 3',
  'M4 6h20M4 22h20M9 3v6M19 3v6M9 19v6M19 19v6M9 12v4M19 12v4',
  'M2 23h6v-6h6v-6h6V5h6M3 12l8-8m-6 0h6v6',
  'M18 20V3M18 20a4 3-20 1 1-8 1 4 3-20 1 1 8-1M18 14a4 3-20 1 1-8 1 4 3-20 1 1 8-1M18 8a4 3-20 1 1-8 1 4 3-20 1 1 8-1',
  'M8 21V10m9 5V5m8 4V2M8 21a3 2.5-20 1 1-6 1 3 2.5-20 1 1 6-1M17 15a3 2.5-20 1 1-6 1 3 2.5-20 1 1 6-1M25 9a3 2.5-20 1 1-6 1 3 2.5-20 1 1 6-1',
  'M3 15C6 2 22 2 25 15M20 13l5 2 1-5M3 21h5m12 0h5',
  'M10 19V6l14-3v13M10 19a4 3-20 1 1-8 1 4 3-20 1 1 8-1M24 16a4 3-20 1 1-8 1 4 3-20 1 1 8-1M10 10l14-3M4 25h18',
];

export function UnitMark({ index }: { index: number }) {
  return (
    <svg className="unit-mark" aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={strokes[index % strokes.length]} />
      {index === 0 && <path d="M8 5v10M14 5v10" strokeWidth="3.5" />}
    </svg>
  );
}

export function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8l3 3 7-7" />
    </svg>
  );
}
