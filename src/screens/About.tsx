import { useMemo } from 'react';
import { useData, useT } from '../data';
import { Picture } from '../components/media';
import type { Photo } from '../types';

export function AboutScreen() {
  const { k } = useData(); const t = useT();
  const byType = k.sources.reduce<Record<string, typeof k.sources>>((m, s) => ((m[s.type] ??= []).push(s), m), {});
  const photos = useMemo(() => {
    const m = new Map<string, Photo>();
    for (const e of k.entities) for (const p of [e.photos.hero, ...e.photos.gallery, ...e.photos.scenes]) if (p) m.set(p.id, p);
    return [...m.values()];
  }, [k]);
  const newaCount = k.entities.filter(e => e.i18n.new).length;
  return (
    <div className="about">
      <h1>{t('about')}</h1>
      <section className="notice"><h2>{t('noticeTitle')}</h2><p>{k.notice}</p>
        <ul lang="en">
          <li>Every topic cites the public sources it was compiled from, and each topic page shows its research confidence and verification level.</li>
          <li>Topics about secret or initiation-only practice, and claims we could not support with evidence, are kept out of this kiosk.</li>
          <li>Photographs come from Wikimedia Commons under open licences, credited on screen with their photographer and licence. They have been resized, and some are animated with a depth-motion effect, which is labelled wherever it appears. Drawings are generated reconstructions and are labelled as such.</li>
          <li>All narration is synthetic speech; no real person's voice was cloned. The narrator characters are original illustrated characters, not portraits of real people.</li>
          <li>Background sound is an original synthetic ambience composed for the kiosk, not traditional or sacred music.</li>
          <li>Corrections from the community are welcome. They can be made by editing the structured files in the content repository.</li>
        </ul>
        <p className="muted">Content version {k.contentVersion} · built {k.generated.slice(0, 10)} · {k.entities.length} topics · {k.sources.length} sources · {photos.length} photographs</p>
      </section>
      <section><h2>{t('aboutLanguages')}</h2>
        <p>{t('aboutLanguagesText')}</p>
        <ul className="muted" lang="en">
          <li>Nepal Bhasa titles and summaries for {newaCount} topics come from Nepal Bhasa Wikipedia (CC BY-SA 4.0, Wikipedia contributors). Interface terms come from MediaWiki's Nepal Bhasa translations. Nepal Bhasa narration is synthesised by the MMS model (CC BY-NC 4.0) from that sourced text only, and its pronunciation is unverified.</li>
          <li>Nepali text and narration are a draft AI translation of the English research text.</li>
        </ul>
      </section>
      <section><h2>{t('photoCredits')} ({photos.length})</h2>
        <ul className="credits-list">{photos.map(p => (
          <li key={p.id}><Picture p={p} sizes="96px" /><span><b>{p.caption}</b><br />{p.creator ?? t('unknownCreator')} · {p.licence}<br /><span className="src-url">{p.sourceUrl}</span></span></li>))}
        </ul>
      </section>
      <section><h2>{t('sources')}</h2>
        {Object.entries(byType).sort((a, b) => b[1].length - a[1].length).map(([type, list]) => (
          <details key={type} open={list.length < 12}><summary>{type} ({list.length})</summary>
            <ol className="sources">{list.map(s => <li key={s.id}><b>{s.title}</b>{s.publisher && <> — {s.publisher}</>}{s.url && <div className="src-url">{s.url}</div>}</li>)}</ol>
          </details>))}
      </section>
      <section><h2>Acknowledgements</h2>
        <p lang="en">Typefaces: Noto Serif, Noto Sans, Noto Sans Devanagari and Noto Serif Devanagari, used under the SIL Open Font License 1.1. Speech models: Kokoro-82M (Apache-2.0), ngo-nepali-tts-v1 (Apache-2.0), facebook/mms-tts-new (CC BY-NC 4.0). Depth model: Depth-Anything-V2-Small (Apache-2.0). With gratitude to the Jyapu and wider Newa communities of Lalitpur, whose living culture this kiosk tries to describe faithfully, and to the photographers, scholars, journalists and institutions credited above.</p>
      </section>
    </div>
  );
}
