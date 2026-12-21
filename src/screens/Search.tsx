import { Icon } from '../components/media';
import { useMemo, useState } from 'react';
import { useData, useT, url } from '../data';
import { Keyboard, TopicCard } from '../components/ui';
import { href } from '../router';

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
export function SearchScreen({ q: initial }: { q?: string }) {
  const { search, byId, storyById } = useData(); const t = useT();
  const [q, setQ] = useState(initial ?? '');
  const results = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(w => w.length > 1); if (!words.length) return [];
    return search.map(d => {
      const title = norm(d.title), names = norm([d.ne, d.new, ...d.alt, ...d.terms].filter(Boolean).join(' '));
      let s = 0;
      for (const w of words) { if (title.includes(w)) s += title.startsWith(w) ? 12 : 8; if (names.includes(w)) s += 6; if (d.text.includes(w)) s += 1 + Math.min(3, d.text.split(w).length - 2); }
      if (words.every(w => title.includes(w) || names.includes(w) || d.text.includes(w))) s += 5; else s = s / 3;
      return { d, s };
    }).filter(r => r.s > 1).sort((a, b) => b.s - a.s).slice(0, 24);
  }, [q, search]);
  const key = (k: string) => setQ(v => k === '⌫' ? v.slice(0, -1) : k === 'clear' ? '' : v + k);
  return (
    <div className="search">
      <input className="search-input" value={q} onChange={e => setQ(e.target.value)} placeholder={t('searchPlaceholder')} autoFocus />
      <Keyboard onKey={key} />
      {q.trim().length > 1 && !results.length && <p className="muted">{t('noResults')}</p>}
      <div className="card-grid sm">{results.map(({ d }) => {
        if (d.type === 'topic') { const e = byId.get(d.id); return e ? <TopicCard key={d.id} e={e} size="sm" /> : null; }
        const s = storyById.get(d.id); if (!s) return null;
        return <a key={d.id} className="story-tile" href={href(`story/${s.id}`)}><img src={url(s.scenes[0].image)} alt="" /><div><span className="play-dot"><Icon name="play" size={18} /></span><b>{s.title}</b></div></a>;
      })}</div>
    </div>
  );
}
