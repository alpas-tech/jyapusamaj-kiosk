import { useEffect, useRef } from 'react';
import { useT } from '../data';
import { useConfig } from '../core/store';
import { Icon } from '../ui/icons';

/** 2.5D vector narrator bust: breathing, blinking, head motion and lip sync driven by forced-alignment visemes.
 *  Original fictional characters (content/characters/characters.json) — not likenesses of real people. */
type Look = {
  skin: string; skinShade: string; hair: string; age: 'elder' | 'adult' | 'child'; sex: 'f' | 'm';
  top: string; topShade: string; accent?: string; cap?: string; shawl?: string; shawlTrim?: string; vest?: string;
  apron?: string; beard?: 'moustache' | 'short' | null; bun?: boolean; braids?: boolean; glasses?: boolean; strap?: string; necklace?: string; scarf?: [string, string];
};
export const LOOKS: Record<string, Look> = {
  grandfather: { skin: '#b07a55', skinShade: '#8e5d3e', hair: '#cfcac2', age: 'elder', sex: 'm', top: '#efe6d2', topShade: '#d5c8ad', vest: '#3a3532', cap: '#1d1a19', beard: 'moustache' },
  grandmother: { skin: '#b98262', skinShade: '#966246', hair: '#bdb6ad', age: 'elder', sex: 'f', top: '#6d1f2a', topShade: '#511620', shawl: '#2f5d4a', shawlTrim: '#c9a23a', bun: true, necklace: '#c0473a' },
  musician: { skin: '#a8714c', skinShade: '#86553a', hair: '#1f1a17', age: 'adult', sex: 'm', top: '#f3efe6', topShade: '#d9d1c1', vest: '#4a2e22', cap: '#1d1a19', strap: '#7a4a28' },
  farmer: { skin: '#9c6644', skinShade: '#7a4c31', hair: '#5a5550', age: 'adult', sex: 'm', top: '#5d6a78', topShade: '#475260', accent: '#c9b89a' },
  artisan: { skin: '#a7714e', skinShade: '#85563b', hair: '#2a2420', age: 'adult', sex: 'm', top: '#8a7a64', topShade: '#6e604d', apron: '#5b4a36', beard: 'short', glasses: true },
  guide: { skin: '#b5805e', skinShade: '#936246', hair: '#1c1715', age: 'adult', sex: 'f', top: '#e9dfcf', topShade: '#cfc2ac', scarf: ['#191514', '#a3262c'], bun: true },
  explorerF: { skin: '#b88464', skinShade: '#956449', hair: '#1c1715', age: 'child', sex: 'f', top: '#2f4f7a', topShade: '#243e61', braids: true },
  explorerM: { skin: '#a8714f', skinShade: '#875a3d', hair: '#1c1715', age: 'child', sex: 'm', top: '#c0532f', topShade: '#9c4226', strap: '#333' },
};

// mouth shape parameters: half-width, opening, roundness, teeth, tongue
const VIS: Record<string, [number, number, number, number, number]> = {
  X: [10, 0, 0, 0, 0], M: [9.5, 0, 0, 0, 0], A: [10.5, 8.5, 0.2, 1, 0], E: [12.5, 4.5, 0, 1, 0],
  O: [6.5, 7, 1, 0, 0], F: [10.5, 2, 0, 1, 0], L: [10.5, 5, 0.2, 1, 1], S: [11.5, 2.2, 0, 1, 0],
};

type NarratorProps = { who: string; getTime: () => number; visemes: [number, string][] | null; speaking: boolean; label?: string };
/** The drawn narrator figure, or (default) a plain symbol: the figures are drawings, so they appear only when the
 *  kiosk config switches them on. */
export function Narrator(p: NarratorProps) {
  return useConfig().media.characters ? <NarratorFigure {...p} /> : <Icon name="guide" />;
}

function NarratorFigure({ who, getTime, visemes, speaking, label }:
  { who: string; getTime: () => number; visemes: [number, string][] | null; speaking: boolean; label?: string }) {
  const t = useT(); const L = LOOKS[who] ?? LOOKS.guide;
  const root = useRef<SVGSVGElement>(null);
  const live = useRef({ visemes, speaking }); live.current = { visemes, speaking };

  useEffect(() => {
    const svg = root.current!; const q = (s: string) => svg.querySelector(s) as SVGElement;
    const head = q('.n-head'), torso = q('.n-torso'), lidL = q('.n-lid-l'), lidR = q('.n-lid-r'), brows = q('.n-brows'), pupils = q('.n-pupils');
    const lipU = q('.n-lip-u'), lipL = q('.n-lip-l'), mouthIn = q('.n-mouth-in'), teeth = q('.n-teeth'), tongue = q('.n-tongue');
    let raf = 0; const cur = [...VIS.X]; let nextBlink = performance.now() + 1500, blinkT = -1, gaze = [0, 0], gazeTarget = [0, 0], nextGaze = 0;
    let lastWordAt = -1, nod = 0;
    const frame = (now: number) => {
      const s = now / 1000; const { visemes: vs, speaking: sp } = live.current; const tm = getTime();
      // viseme target from aligned keyframes
      let target = 'X';
      if (sp && vs?.length) { let lo = 0, hi = vs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (vs[m][0] <= tm) lo = m; else hi = m - 1; } if (vs[lo][0] <= tm) target = vs[lo][1]; }
      const tv = VIS[target] ?? VIS.X; const k = target === 'X' || target === 'M' ? 0.45 : 0.6;
      for (let i = 0; i < 5; i++) cur[i] += (tv[i] - cur[i]) * k;
      // a gentle nod when a new open vowel starts after a pause
      if (sp && target === 'A' && tm - lastWordAt > 0.6) { nod = 1; lastWordAt = tm; }
      if (target !== 'X') lastWordAt = Math.max(lastWordAt, tm - 0.0001);
      nod *= 0.93;
      // breathing + sway
      const br = Math.sin(s * (sp ? 1.6 : 1.1)) * 0.5 + 0.5;
      torso.setAttribute('transform', `translate(0 ${(-br * 1.2).toFixed(2)}) scale(1 ${(1 + br * 0.008).toFixed(4)})`);
      const sway = Math.sin(s * 0.45) * (sp ? 2.2 : 1.4), tilt = Math.sin(s * 0.31 + 1) * 1.6;
      head.setAttribute('transform', `translate(${(sway * 0.4).toFixed(2)} ${(-br * 1.5 + nod * 2.2).toFixed(2)}) rotate(${(tilt + nod * 2).toFixed(2)} 100 128)`);
      // blink
      if (now > nextBlink) { blinkT = now; nextBlink = now + 2500 + Math.random() * 3500; }
      const bp = blinkT < 0 ? 0 : Math.max(0, 1 - Math.abs(now - blinkT - 70) / 70);
      lidL.setAttribute('transform', `translate(0 ${(-9 + bp * 9).toFixed(2)})`); lidR.setAttribute('transform', `translate(0 ${(-9 + bp * 9).toFixed(2)})`);
      // gaze
      if (now > nextGaze) { gazeTarget = Math.random() < 0.6 ? [0, 0] : [(Math.random() - 0.5) * 3, (Math.random() - 0.5) * 1.5]; nextGaze = now + 1200 + Math.random() * 2600; }
      gaze = gaze.map((g, i) => g + (gazeTarget[i] - g) * 0.12) as number[];
      pupils.setAttribute('transform', `translate(${gaze[0].toFixed(2)} ${gaze[1].toFixed(2)})`);
      brows.setAttribute('transform', `translate(0 ${(-nod * 1.6 - (sp ? 0.4 : 0)).toFixed(2)})`);
      // mouth
      const [w, h, r, th, tg] = cur; const cx = 100, cy = 152; const lw = w * (1 - r * 0.15);
      const up = `M${cx - lw} ${cy} Q${cx - lw * 0.5} ${cy - 2.6 - h * 0.15} ${cx} ${cy - 1.6 - h * 0.2} Q${cx + lw * 0.5} ${cy - 2.6 - h * 0.15} ${cx + lw} ${cy}`;
      const lo = `M${cx - lw} ${cy} Q${cx - lw * 0.6} ${cy + h + 2.2 + r * 1.5} ${cx} ${cy + h + 3} Q${cx + lw * 0.6} ${cy + h + 2.2 + r * 1.5} ${cx + lw} ${cy}`;
      lipU.setAttribute('d', `${up} Q${cx} ${cy - 0.5 + h * 0.1} ${cx - lw} ${cy}Z`);
      lipL.setAttribute('d', `${lo} Q${cx} ${cy + h + 0.6} ${cx - lw} ${cy}Z`);
      mouthIn.setAttribute('d', `M${cx - lw + 1} ${cy} Q${cx} ${cy - 1 - h * 0.15} ${cx + lw - 1} ${cy} Q${cx} ${cy + h + 0.8} ${cx - lw + 1} ${cy}Z`);
      mouthIn.setAttribute('opacity', String(Math.min(1, h / 1.5)));
      teeth.setAttribute('opacity', String(th * Math.min(1, h / 2))); teeth.setAttribute('width', String(lw * 1.3)); teeth.setAttribute('x', String(cx - lw * 0.65)); teeth.setAttribute('y', String(cy - 0.8 - h * 0.15));
      tongue.setAttribute('opacity', String(tg * Math.min(1, h / 3))); tongue.setAttribute('cy', String(cy + h * 0.75));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [who]);

  const elder = L.age === 'elder', child = L.age === 'child', f = L.sex === 'f';
  const faceRy = child ? 40 : 44, faceRx = child ? 35 : f ? 34 : 36;
  // A skull with temples, cheekbones and a jaw rather than an ellipse; light falls from the upper left.
  const l = 100 - faceRx, rr = 100 + faceRx, jaw = f || child ? 11 : 15, chin = 124 + faceRy;
  const face = `M${l} 110 C${l - 1} ${76 - (child ? -4 : 0)} ${rr + 1} ${76 - (child ? -4 : 0)} ${rr} 110 C${rr + .5} 128 ${rr - 2} 142 ${rr - 8} 152 C${rr - 13} 160 ${100 + jaw + 3} ${chin - 1} ${100 + jaw - 4} ${chin + .5} Q100 ${chin + 3.5} ${100 - jaw + 4} ${chin + .5} C${100 - jaw - 3} ${chin - 1} ${l + 13} 160 ${l + 8} 152 C${l + 2} 142 ${l - .5} 128 ${l} 110Z`;
  const G = (n: string) => `url(#${n}-${who})`;
  return (
    <svg ref={root} className="narrator" viewBox="7 48 186 186" role="img" aria-label={label ?? `${t('narratedBy')} ${t('char_' + who)}`}>
      <defs>
        <radialGradient id={`sk-${who}`} cx=".42" cy=".38" r=".75"><stop offset="0" stopColor={L.skin} /><stop offset=".75" stopColor={L.skin} /><stop offset="1" stopColor={L.skinShade} /></radialGradient>
        <linearGradient id={`tp-${who}`} x1="0" x2="1"><stop offset="0" stopColor={L.top} /><stop offset="1" stopColor={L.topShade} /></linearGradient>
        <radialGradient id={`oc-${who}`}><stop offset="0" stopColor="#2b130a" stopOpacity=".42" /><stop offset=".55" stopColor="#2b130a" stopOpacity=".16" /><stop offset="1" stopColor="#2b130a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`hi-${who}`}><stop offset="0" stopColor="#ffe3c2" stopOpacity=".5" /><stop offset="1" stopColor="#ffe3c2" stopOpacity="0" /></radialGradient>
        <radialGradient id={`bl-${who}`}><stop offset="0" stopColor="#b8452f" stopOpacity=".3" /><stop offset="1" stopColor="#b8452f" stopOpacity="0" /></radialGradient>
        <linearGradient id={`sd-${who}`} x1="0" y1=".2" x2="1" y2=".55"><stop offset=".45" stopColor="#2b130a" stopOpacity="0" /><stop offset="1" stopColor="#2b130a" stopOpacity=".5" /></linearGradient>
        <linearGradient id={`nk-${who}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e0c05" stopOpacity=".62" /><stop offset="1" stopColor="#1e0c05" stopOpacity="0" /></linearGradient>
        <linearGradient id={`hr-${who}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".26" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient>
        <linearGradient id={`cs-${who}`} x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stopColor="#fff" stopOpacity=".14" /><stop offset=".45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <radialGradient id={`ir-${who}`}><stop offset=".3" stopColor="#120905" /><stop offset=".55" stopColor="#4a2c1a" /><stop offset=".85" stopColor="#2a160c" /><stop offset="1" stopColor="#120905" /></radialGradient>
        <pattern id={`wv-${who}`} width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3M0 0V3" stroke="#000" strokeOpacity=".13" strokeWidth=".7" /><path d="M0 1.5H3" stroke="#fff" strokeOpacity=".06" strokeWidth=".6" /></pattern>
        <clipPath id={`fc-${who}`}><path d={face} /></clipPath>
        <clipPath id={`cl-${who}`}><circle cx="100" cy="130" r="128" /></clipPath>
      </defs>
      <g clipPath={`url(#cl-${who})`}>
        {/* torso */}
        <g transform="translate(0 -16)"><g className="n-torso" style={{ transformOrigin: '100px 260px' }}>
                    <path d={`M${child ? 38 : 22} 262 C${child ? 42 : 26} 222 ${child ? 60 : 50} 204 82 198 L118 198 C${child ? 140 : 150} 204 ${child ? 158 : 174} 222 ${child ? 162 : 178} 262Z`} fill={`url(#tp-${who})`} />
          <path d="M84 198 L100 222 L116 198" fill="none" stroke={L.topShade} strokeWidth="2" />
          {L.vest && <path d={`M30 262 C34 230 52 210 80 202 L92 236 L86 262Z M170 262 C166 230 148 210 120 202 L108 236 L114 262Z`} fill={L.vest} />}
          {L.shawl && <><path d="M46 262 C58 230 80 210 112 200 L150 214 C120 226 96 244 86 262Z" fill={L.shawl} /><path d="M112 200 L150 214" stroke={L.shawlTrim} strokeWidth="3" /><path d="M86 262 C96 244 120 226 150 214" fill="none" stroke={L.shawlTrim} strokeWidth="2.5" /></>}
          {L.scarf && <><path d="M76 200 C70 220 74 240 70 262 L86 262 C88 240 86 220 92 204Z" fill={L.scarf[0]} /><path d="M70 262 L86 262" stroke={L.scarf[1]} strokeWidth="6" /><path d="M124 200 C132 222 128 240 132 262 L118 262 C114 240 116 222 108 204Z" fill={L.scarf[0]} /></>}
          {L.apron && <path d="M70 262 L74 222 L126 222 L130 262Z" fill={L.apron} />}
          {L.strap && <path d="M58 206 L150 262" stroke={L.strap} strokeWidth="9" strokeLinecap="round" />}
          {L.accent && <path d="M60 248 L140 248" stroke={L.accent} strokeWidth="5" opacity=".7" />}
          {L.necklace && <path d="M84 200 Q100 222 116 200" fill="none" stroke={L.necklace} strokeWidth="3.5" strokeDasharray="3 2.2" />}
          <path d={`M${child ? 38 : 22} 262 C${child ? 42 : 26} 222 ${child ? 60 : 50} 204 82 198 L118 198 C${child ? 140 : 150} 204 ${child ? 158 : 174} 222 ${child ? 162 : 178} 262Z`} fill={G('wv')} />
          <path d={`M${child ? 38 : 22} 262 C${child ? 42 : 26} 222 ${child ? 60 : 50} 204 82 198 L118 198 C${child ? 140 : 150} 204 ${child ? 158 : 174} 222 ${child ? 162 : 178} 262Z`} fill={G('cs')} />
          <g fill="none" strokeLinecap="round"><g stroke="#000" strokeOpacity=".2" strokeWidth="2.4"><path d="M54 214 C50 230 54 244 48 262" /><path d="M66 208 C70 226 62 240 68 262" /><path d="M146 212 C142 230 150 244 146 262" /><path d="M132 206 C130 222 138 236 134 262" /></g><g stroke="#fff" strokeOpacity=".12" strokeWidth="1.4"><path d="M51.5 214 C47 230 51 244 45 262" /><path d="M63.5 208 C67 226 59 240 65 262" /><path d="M129.5 206 C127 222 135 236 131 262" /></g></g>
        </g></g>
        {/* neck */}
        <path d="M87 162 L87 186 Q100 194 113 186 L113 162Z" fill={L.skinShade} /><path d="M84 160 L84 188 Q100 196 116 188 L116 160Z" fill={G('nk')} /><path d="M92 176 Q94 186 98 190 M108 176 Q106 186 102 190" stroke="#2b130a" strokeOpacity=".28" strokeWidth="1.3" fill="none" />
        <g className="n-head">
          {/* back hair */}
          {f && <ellipse cx="100" cy="112" rx={faceRx + 6} ry={faceRy + 4} fill={L.hair} />}
          {L.bun && <circle cx="100" cy="66" r="15" fill={L.hair} />}
          {L.bun && <path d="M88 70 Q100 76 112 70" stroke="#b3262c" strokeWidth="2.5" fill="none" />}
          {L.braids && <><path d="M64 120 Q58 160 66 196" stroke={L.hair} strokeWidth="9" strokeLinecap="round" fill="none" /><path d="M136 120 Q142 160 134 196" stroke={L.hair} strokeWidth="9" strokeLinecap="round" fill="none" /><circle cx="66" cy="196" r="3.5" fill="#b3262c" /><circle cx="134" cy="196" r="3.5" fill="#b3262c" /></>}
          {/* ears */}
          <ellipse cx={100 - faceRx + 1} cy="126" rx="6" ry="10" fill={L.skinShade} /><ellipse cx={100 + faceRx - 1} cy="126" rx="6" ry="10" fill={L.skinShade} />
          {f && <><circle cx={100 - faceRx + 1} cy="138" r="2.4" fill="#d4a536" /><circle cx={100 + faceRx - 1} cy="138" r="2.4" fill="#d4a536" /></>}
          {/* face */}
          <path d={face} fill={G('sk')} />
          <g clipPath={G('fc')}>
            <path d={face} fill={G('sd')} />
            <ellipse cx="88" cy="96" rx="22" ry="14" fill={G('hi')} /><ellipse cx="80" cy="132" rx="11" ry="9" fill={G('hi')} opacity=".8" />
            <ellipse cx="79" cy="136" rx="12" ry="9" fill={G('bl')} /><ellipse cx="121" cy="136" rx="12" ry="9" fill={G('bl')} />
            <ellipse cx="85" cy="113" rx="13" ry="9.5" fill={G('oc')} opacity={elder ? 1 : .75} /><ellipse cx="115" cy="113" rx="13" ry="9.5" fill={G('oc')} opacity={elder ? 1 : .85} />
            <ellipse cx={l + 7} cy="146" rx="9" ry="17" fill={G('oc')} opacity=".7" /><ellipse cx={rr - 6} cy="144" rx="12" ry="22" fill={G('oc')} />
            <ellipse cx="100" cy="160.5" rx="9" ry="3.6" fill={G('oc')} opacity=".8" /><ellipse cx="99" cy={chin - 5} rx="8" ry="5" fill={G('hi')} opacity=".55" />
            {elder && <g stroke="#2b130a" strokeOpacity=".26" strokeWidth="1" fill="none"><path d="M80 95 Q100 91 120 95" /><path d="M83 99.5 Q100 96 117 99.5" /><path d="M72 136 Q76 146 75 154 M128 136 Q124 146 125 154" /></g>}
            {!f && !child && L.beard !== 'short' && <ellipse cx="100" cy="158" rx="26" ry="15" fill="#20130d" opacity=".12" />}
          </g>
          {/* front hair / cap */}
          {L.cap ? <g><path d={`M${100 - faceRx - 1} 102 L${100 - faceRx + 3} 70 Q100 60 ${100 + faceRx - 1} 66 L${100 + faceRx + 1} 102 Q100 94 ${100 - faceRx - 1} 102Z`} fill={L.cap} />
              <path d={`M${100 - faceRx + 3} 70 Q100 60 ${100 + faceRx - 1} 66`} stroke="#ffffff22" strokeWidth="1.5" fill="none" />
              <path d={`M${100 + 8} 64 L${100 + 2} 98`} stroke="#ffffff14" strokeWidth="1.2" /><path d={`M${l - 1} 102 L${l + 3} 70 Q100 60 ${rr - 1} 66 L${rr + 1} 102 Q100 94 ${l - 1} 102Z`} fill={G('wv')} /><path d={`M${l - 1} 102 L${l + 3} 70 Q100 60 ${rr - 1} 66 L${rr + 1} 102 Q100 94 ${l - 1} 102Z`} fill={G('hr')} /><path d={`M${l} 103 Q100 95 ${rr} 103 L${rr} 107 Q100 99 ${l} 107Z`} fill="#1e0c05" opacity=".34" /></g>
            : f ? <path d={`M${100 - faceRx - 1} 118 C${100 - faceRx - 4} 80 ${100 + faceRx + 4} 74 ${100 + faceRx + 1} 118 C${100 + faceRx - 6} 96 ${100 + 4} 88 100 94 C${100 - 8} 88 ${100 - faceRx + 6} 96 ${100 - faceRx - 1} 118Z`} fill={L.hair} />
            : <path d={`M${100 - faceRx - 1} 112 C${100 - faceRx - 2} 78 ${100 + faceRx + 2} 74 ${100 + faceRx + 1} 112 C${100 + faceRx - 4} 94 ${100 - faceRx + 10} 90 ${100 - faceRx - 1} 112Z`} fill={L.hair} />}
          {!L.cap && (() => { const d = f ? `M${l - 1} 118 C${l - 4} 80 ${rr + 4} 74 ${rr + 1} 118 C${rr - 6} 96 104 88 100 94 C92 88 ${l + 6} 96 ${l - 1} 118Z` : `M${l - 1} 112 C${l - 2} 78 ${rr + 2} 74 ${rr + 1} 112 C${rr - 4} 94 ${l + 10} 90 ${l - 1} 112Z`; return <><path d={d} fill={G('hr')} /><g stroke={elder ? '#6d675f' : '#fff'} strokeOpacity={elder ? .5 : .13} strokeWidth=".9" fill="none">{f ? <><path d="M99 92 C86 86 74 94 68 110" /><path d="M99 89 C84 82 72 90 66.5 106" /><path d="M101 92 C114 86 126 94 132 110" /><path d="M101 89 C116 82 128 90 133.5 106" /></> : <><path d="M72 98 C82 86 104 84 124 90" /><path d="M70 104 C78 90 96 88 116 90" /><path d="M78 90 C92 82 112 82 128 94" /></>}</g></>; })()}
          {L.cap && elder && <><path d={`M${100 - faceRx} 104 l3 8`} stroke={L.hair} strokeWidth="4" /><path d={`M${100 + faceRx} 104 l-3 8`} stroke={L.hair} strokeWidth="4" /></>}
          {L.glasses && <g stroke="#3b2a1f" strokeWidth="1.6" fill="none" opacity=".85"><rect x="76" y="86" width="20" height="9" rx="4" /><rect x="104" y="86" width="20" height="9" rx="4" /><path d="M96 90 h8" /></g>}
          {/* brows */}
          <g className="n-brows" stroke={elder ? L.hair : '#2a1f1a'} strokeWidth={elder ? 3.2 : 2.8} strokeLinecap="round" fill="none">
            <path d="M76 106 Q85 101 94 104" /><path d="M106 104 Q115 101 124 106" />
          </g>
          {/* eyes */}
          <g>
            <ellipse cx="85" cy="117" rx="7.5" ry={child ? 5 : 4.4} fill="#e9dfd2" /><ellipse cx="115" cy="117" rx="7.5" ry={child ? 5 : 4.4} fill="#e9dfd2" />
            <g className="n-pupils"><circle cx="85" cy="117" r="4" fill={G('ir')} /><circle cx="115" cy="117" r="4" fill={G('ir')} /><circle cx="86.2" cy="115.8" r="1" fill="#fff" /><circle cx="116.2" cy="115.8" r="1" fill="#fff" /></g>
            <clipPath id={`eyeL-${who}`}><ellipse cx="85" cy="117" rx="8" ry="5.5" /></clipPath><clipPath id={`eyeR-${who}`}><ellipse cx="115" cy="117" rx="8" ry="5.5" /></clipPath>
            <g clipPath={`url(#eyeL-${who})`}><rect className="n-lid-l" x="76" y="108" width="18" height="10" fill={L.skin} /></g>
            <g clipPath={`url(#eyeR-${who})`}><rect className="n-lid-r" x="106" y="108" width="18" height="10" fill={L.skin} /></g>
            <path d="M77 115.5 Q84 110.5 93 115.5" stroke="#1d100a" strokeWidth={f ? 2.1 : 1.7} fill="none" strokeLinecap="round" /><path d="M107 115.5 Q116 110.5 123 115.5" stroke="#1d100a" strokeWidth={f ? 2.1 : 1.7} fill="none" strokeLinecap="round" /><path d="M77.5 111.5 Q85 107.5 92.5 111.5 M107.5 111.5 Q115 107.5 122.5 111.5" stroke="#2b130a" strokeOpacity=".45" strokeWidth="1" fill="none" /><path d="M78.5 119.5 Q85 123 91.5 119.5 M108.5 119.5 Q115 123 121.5 119.5" stroke="#2b130a" strokeOpacity=".32" strokeWidth=".9" fill="none" />
            {elder && <g stroke={L.skinShade} strokeWidth="1.1" fill="none" opacity=".9"><path d="M70 117 l-4 -2 M70 120 l-4 1" /><path d="M130 117 l4 -2 M130 120 l4 1" /><path d="M80 124 Q85 126 90 124" /><path d="M110 124 Q115 126 120 124" /><path d="M86 97 Q100 94 114 97" /></g>}
          </g>
          {/* nose */}
          <path d="M103 112 C104 122 105.5 130 108.5 137 Q108 142 103 142.5 L99 142 Z" fill="#2b130a" opacity=".2" /><ellipse cx="98.5" cy="136.5" rx="4.2" ry="3.6" fill={G('hi')} /><path d="M98.5 110 Q97.5 124 98 133" stroke="#ffe3c2" strokeOpacity=".3" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M93 139.5 Q92.5 142.5 95.5 142.3 Q100 144.8 104.5 142.3 Q107.5 142.5 107 139.5" fill="none" stroke="#2b130a" strokeOpacity=".5" strokeWidth="1.3" strokeLinecap="round" /><ellipse cx="96.3" cy="141.7" rx="1.7" ry=".9" fill="#2b130a" opacity=".6" /><ellipse cx="103.7" cy="141.7" rx="1.7" ry=".9" fill="#2b130a" opacity=".6" /><path d="M98.6 145 L98.9 148 M101.4 145 L101.1 148" stroke="#2b130a" strokeOpacity=".16" strokeWidth="1" />
          {/* cheeks / smile lines */}
          {!child && <g stroke={L.skinShade} strokeWidth="1.2" fill="none" opacity={elder ? 0.9 : 0.45}><path d="M83 142 Q84 150 86 156" /><path d="M117 142 Q116 150 114 156" /></g>}
          {f && <circle cx="105" cy="139" r="1.3" fill="#d4a536" />}
          {/* mouth */}
          <path className="n-mouth-in" fill="#4a1d1a" />
          <rect className="n-teeth" height="2.6" rx="1" fill="#f3ece2" />
          <ellipse className="n-tongue" cx="100" rx="5" ry="2.4" fill="#b2555a" />
          <path className="n-lip-u" fill="#8c4a3e" /><path className="n-lip-l" fill="#9d5446" />
          {L.beard === 'moustache' && <path transform="translate(0 -5)" d="M86 152 Q93 146 100 150 Q107 146 114 152 Q107 154 100 152.5 Q93 154 86 152Z" fill={L.hair} />}
          {L.beard === 'short' && <path d={`M${100 - faceRx + 4} 130 Q${100 - faceRx + 6} 166 100 170 Q${100 + faceRx - 6} 166 ${100 + faceRx - 4} 130 Q${100 + faceRx - 10} 160 100 162 Q${100 - faceRx + 10} 160 ${100 - faceRx + 4} 130Z`} fill={L.hair} opacity=".85" />}
          {/* lids (blink) are on top of eyes; jaw shading */}
          <path d={`M${100 - faceRx + 6} 150 Q100 ${124 + faceRy + 6} ${100 + faceRx - 6} 150`} fill="none" stroke={L.skinShade} strokeWidth="1" opacity=".35" />
        </g>
      </g>
    </svg>
  );
}
