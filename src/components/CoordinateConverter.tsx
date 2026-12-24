import { useEffect, useRef, useState } from 'react';
import { formatDecimal, formatDms, formatMgrs, formatUtm, type Position } from '../coordinates/convert.ts';
import { parsePosition } from '../coordinates/parse.ts';

/** Texts arrive translated from Astro, so the dictionary never ships to the browser. */
export interface ConverterTexts {
  input: string;
  hint: string;
  invalid: string;
  locate: string;
  locating: string;
  denied: string;
  decimal: string;
  copy: string;
  copied: string;
  copyFailed: string;
  outOfRange: string;
}

interface Props { texts: ConverterTexts; places: { name: string; position: Position }[] }

export default function CoordinateConverter({ texts, places }: Props) {
  const [text, setText] = useState(() => formatDecimal(places[0].position));
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState(''); // for screen readers
  const [copied, setCopied] = useState<string | null>(null);
  const request = useRef(0);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const position = parsePosition(text);
  const invalid = !position && text.trim() !== '';
  const message = problem ?? (locating ? texts.locating : invalid ? texts.invalid : texts.hint);

  function show(next: string) {
    request.current += 1; // a location that arrives later must not overwrite this
    setLocating(false);
    setProblem(null);
    setCopied(null);
    setAnnouncement('');
    setText(next);
  }

  function goTo(place: Position) {
    show(formatDecimal(place));
    setAnnouncement(formatDecimal(place));
  }

  function locate() {
    if (locating) return;
    const id = ++request.current;
    setProblem(null);
    if (!navigator.geolocation) { setProblem(texts.denied); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { if (id === request.current) goTo(coords); },
      () => { if (id === request.current) { setLocating(false); setProblem(texts.denied); } },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function copy(name: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setProblem(null);
      setCopied(name);
      setAnnouncement(`${texts.copied}: ${name}`);
    } catch {
      setCopied(null);
      setProblem(texts.copyFailed);
    }
  }

  const results: [string, string | null][] = [
    [texts.decimal, position && formatDecimal(position)],
    ['DMS', position && formatDms(position)],
    ['UTM', position && formatUtm(position)],
    ['MGRS', position && formatMgrs(position)],
  ];

  return (
    <div className="apple-info-card converter">
      <label className="converter-label" htmlFor="converter-input">{texts.input}</label>
      <input
        id="converter-input"
        className="converter-input"
        value={text}
        onChange={(event) => show(event.target.value)}
        aria-invalid={invalid}
        aria-describedby="converter-message"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <p id="converter-message" className={problem || (invalid && !locating) ? 'converter-message is-error' : 'converter-message'} role="status">
        {message}
      </p>

      <div className="converter-places">
        {places.map(({ name, position: place }) => (
          <button key={name} type="button" onClick={() => goTo(place)}>{name}</button>
        ))}
        <button type="button" onClick={locate} aria-disabled={locating}>{texts.locate}</button>
      </div>

      <dl className="converter-results">
        {results.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value ?? (position ? texts.outOfRange : '—')}</dd>
            <button type="button" disabled={!value} aria-label={`${texts.copy}: ${name}`} onClick={() => copy(name, value!)}>
              {copied === name ? texts.copied : texts.copy}
            </button>
          </div>
        ))}
      </dl>
      <p className="sr-only" role="status">{announcement}</p>
    </div>
  );
}
