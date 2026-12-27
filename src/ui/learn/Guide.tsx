import { MIN_ACCURACY, MIN_TIMING } from '../../learn/progress';
import { Dialog } from '../common/Dialog';

function Hands() {
  return (
    <svg viewBox="0 0 386 160" role="img" aria-label="Both hands, viewed from above. Thumbs are 1, index fingers 2, middle 3, ring 4 and little fingers 5.">
      {[false, true].map((right) => (
        <g key={String(right)} fill={right ? 'var(--rh)' : 'var(--lh)'}>
          <g transform={right ? 'translate(386 0) scale(-1 1)' : ''}>
            <path d="M60 124C55 100 32 91 31 76L24 49Q22 37 32 37Q38 37 40 46L49 69L46 25Q46 13 56 13Q63 13 65 23L70 62L72 15Q72 4 82 4Q91 4 91 16L92 61L99 25Q101 14 110 16Q119 17 117 29L112 77L136 60Q146 54 152 62Q157 70 145 79L120 106Q113 117 111 124Z"
              fill="currentColor" style={{ color: right ? 'var(--rh)' : 'var(--lh)' }} fillOpacity=".075"
              stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </g>
          <g textAnchor="middle" fontWeight="700" fontSize="13">
            {[[159, 49], [128, 12], [82, 22], [35, 23], [12, 45]].map(([x, y], i) => (
              <g key={i} transform={`translate(${right ? 386 - x : x} ${y})`}>
                <circle r="10" /><text y="4.6" fill="white">{i + 1}</text>
              </g>
            ))}
            <text x={right ? 301 : 85} y="145">{right ? 'Right hand' : 'Left hand'}</text>
          </g>
        </g>
      ))}
    </svg>
  );
}

export function Guide({ close }: { close: () => void }) {
  return (
    <Dialog title="How to learn" open onClose={close} className="learn-guide">
      <p>Start with the first lesson in today’s plan. Use Listen once, copy the pattern slowly, then try it without watching your hands. Stop for a break if you feel tense.</p>
      <h3>Find your fingers</h3>
      <Hands />
      <p>Each circled number suggests a finger. On either hand, 1 is your thumb and 5 is your little finger. C4 means middle C. C5 is the next C to its right.</p>
      <h3>Read one column at a time</h3>
      <p>Play stacked notes together. A repeated note needs a fresh press. Keep holding on “Hold”, let go on “Lift” and stay silent on “Rest”. Count 1 to 4, saying “and” for &amp; halfway between beats. A range like 3–4 lasts two beats.</p>
      <h3>Practise at your own pace</h3>
      <p>Connect your piano by USB MIDI and choose Connect piano. In Follow me, play the coloured notes to move forward. Steady steps gives each column equal time to practise the movements.</p>
      <p>Play along uses the exercise’s rhythm. BPM means beats per minute. With the count-in on, listen for four clicks before joining in. Without MIDI, play on your own instrument and rate each full run yourself.</p>
      <h3>When to move on</h3>
      <p>Pass twice with the requested hands. For the first two units you can use Follow me or Play along at any tempo. From unit 3, use Play along at the target tempo or faster.</p>
      <p>With MIDI, aim for {MIN_ACCURACY}% correct notes and {MIN_TIMING}% on time in Play along. Follow me only checks notes. MIDI can’t check which finger you use, how long you hold a key or whether you feel comfortable. Use each lesson’s goal as a self-check.</p>
      <p>Practise a full run without pausing or jumping. After two passes, move on or try a different position. Reviews need one pass. The daily plan brings skills back at longer intervals as you improve.</p>
      <h3>Shortcuts</h3>
      <p>Use Space to play or pause, the arrow keys to step through notes, and Home to start over.</p>
    </Dialog>
  );
}
