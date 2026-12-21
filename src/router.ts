import { useEffect, useState } from 'react';
/** Minimal hash router: works from file:// and any static host with no server rewrites. */
export function useRoute(): string[] {
  const get = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean).map(decodeURIComponent);
  const [r, setR] = useState(get);
  useEffect(() => { const on = () => { setR(get()); window.scrollTo(0, 0); }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  return r;
}
export const go = (path: string) => { location.hash = '#/' + path.replace(/^\//, ''); };
export const href = (path: string) => '#/' + path.replace(/^\//, '');
