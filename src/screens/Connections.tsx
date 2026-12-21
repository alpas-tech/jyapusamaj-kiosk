import { useData, useT, useTitle, url } from '../data';
import { href } from '../router';

/** Radial knowledge-graph explorer generated from the static relationship data. */
export function ConnectionsScreen({ id }: { id?: string }) {
  const { k, byId, catById } = useData(); const t = useT(); const title = useTitle();
  const start = id && byId.get(id) ? byId.get(id)! : [...k.entities].sort((a, b) => b.connections.length - a.connections.length)[0];
  if (!start) return null;
  const ring = start.connections.map(c => ({ c, e: byId.get(c.id)! })).filter(x => x.e).slice(0, 12);
  const RX = 40, RY = 38;
  return (
    <div className="graph-page">
      <div className="graph-head"><h1>{t('connections')}</h1><p className="muted">{t('connectionsHint')}</p></div>
      <div className="graph">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="graph-lines">
          {ring.map(({ c }, i) => { const a = (i / ring.length) * Math.PI * 2 - Math.PI / 2; return <line key={c.id} x1="50" y1="50" x2={50 + Math.cos(a) * RX} y2={50 + Math.sin(a) * RY} />; })}
        </svg>
        <a className="node node-center" href={href(`topic/${start.id}`)} style={{ ['--c' as string]: start.visual.palette[0] }}>
          {start.photos.hero ? <img src={url(start.photos.hero.small)} alt="" /> : <img src={url(start.illustration)} alt="" />}<b>{title(start.title)}</b><small>{catById.get(start.category)?.title.en}</small>
        </a>
        {ring.map(({ c, e }, i) => {
          const a = (i / ring.length) * Math.PI * 2 - Math.PI / 2;
          return <a key={c.id} className="node" href={href(`connections/${e.id}`)} style={{ left: `${50 + Math.cos(a) * RX}%`, top: `${50 + Math.sin(a) * RY}%`, ['--c' as string]: e.visual.palette[0] }}>
            {e.photos.hero ? <img src={url(e.photos.hero.small)} alt="" /> : <img src={url(e.illustration)} alt="" />}<b>{title(e.title)}</b><small>{c.relation.replace(/^linked from: /, 'from: ')}</small>
          </a>;
        })}
        {!ring.length && <p className="muted graph-empty">{t('notDocumented')}</p>}
      </div>
      <div className="graph-recs">{start.recommendations.slice(0, 6).map(r => { const e = byId.get(r.id); return e ? <a key={r.id} href={href(`connections/${e.id}`)} className="chip-link">{title(e.title)} <small>{r.why}</small></a> : null; })}</div>
    </div>
  );
}
