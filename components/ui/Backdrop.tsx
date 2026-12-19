import type { CSSProperties } from 'react';

// Posiciones fijas (no aleatorias) para evitar diferencias de hidratación.
const PETALS = [
  { left: '6%', size: 14, dur: 24, delay: 0, dx: 30 },
  { left: '15%', size: 9, dur: 30, delay: 6, dx: -20 },
  { left: '26%', size: 18, dur: 27, delay: 11, dx: 40 },
  { left: '38%', size: 10, dur: 33, delay: 3, dx: -35 },
  { left: '49%', size: 13, dur: 26, delay: 15, dx: 25 },
  { left: '61%', size: 8, dur: 31, delay: 8, dx: -15 },
  { left: '72%', size: 16, dur: 28, delay: 19, dx: 35 },
  { left: '83%', size: 11, dur: 34, delay: 2, dx: -40 },
  { left: '92%', size: 15, dur: 25, delay: 13, dx: 20 },
] as const;

/** Fondo vino con aura cálida y corazones/pétalos que suben muy despacio. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 overflow-hidden bg-aura">
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="absolute -bottom-10 select-none text-blush-300/30 animate-float motion-reduce:hidden"
          style={
            {
              left: p.left,
              fontSize: p.size,
              '--dur': `${p.dur}s`,
              '--delay': `${p.delay}s`,
              '--dx': `${p.dx}px`,
              filter: 'blur(0.4px)',
            } as CSSProperties
          }
        >
          ♥
        </span>
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(transparent_55%,rgba(0,0,0,0.55))]" />
    </div>
  );
}
