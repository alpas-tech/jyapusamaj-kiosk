import m from '../design/mark.json';
/** The NEWA mark. `animate` plays the reveal: beams settle, lattice is drawn, the lamp is lit. */
export function Mark({ animate = false, className = '' }: { animate?: boolean; className?: string }) {
  return <svg className={`mark ${animate ? 'mark-anim' : ''} ${className}`} viewBox="0 0 240 240" aria-hidden>
    <g className="m-sill"><path d={m.sill} /></g><g className="m-jambs"><path d={m.jambs} /></g>
    <g className="m-wl"><path d={m.wings.split(' M')[0]} /></g><g className="m-wr"><path d={'M' + m.wings.split(' M')[1]} /></g>
    <g className="m-lintel"><path d={m.lintel} /><path className="m-gold" d={m.crest} /></g>
    <path className="m-frame" fillRule="evenodd" d={m.frame} /><path className="m-lat" pathLength={1} d={m.lattice} />
    <path className="m-dia" d={m.diamond} /><path className="m-gold m-flame" fillRule="evenodd" d={m.flame} />
  </svg>;
}
export function Wordmark({ sub = true }: { sub?: boolean }) {
  return <svg className="wordmark" viewBox={`0 -112 ${m.wordmark.w + 6} ${sub ? 172 : 118}`} role="img" aria-label="NEWA — The Living Heritage">
    <path d={m.wordmark.d} />{sub && <path className="wm-tag" transform={`translate(${(m.wordmark.w - m.tagline.w) / 2} 48)`} d={m.tagline.d} />}</svg>;
}
export const NewaWord = () => <svg className="newaword" viewBox={`0 -100 ${m.newa.w + 4} 130`} role="img" aria-label="नेवाः"><path d={m.newa.d} /></svg>;
