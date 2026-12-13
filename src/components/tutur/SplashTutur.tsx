import { useCallback, useEffect, useRef, useState } from 'react';
import Vara from 'vara';
import { APP_NAME, APP_TAGLINE } from '../../lib/tuturContent';

const FONT_URL = '/fonts/SatisfySL.json';
const DRAW_MS = 1800;
const HOLD_AFTER_TAGLINE_MS = 1100;
const FONT_TIMEOUT_MS = 1500;
const SAFETY_MS = 6000;

type Phase = 'drawing' | 'tagline' | 'leaving';

let instanceCounter = 0;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Splash tulisan tangan: "Tutur" digambar goresan demi goresan (Vara.js),
 * lalu tagline muncul. Ketuk di mana saja untuk melewati.
 */
export function SplashTutur({ onDone }: { onDone: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const [reduced] = useState(prefersReducedMotion);
  const [phase, setPhase] = useState<Phase>(reduced ? 'tagline' : 'drawing');
  const [useFallback, setUseFallback] = useState(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase('leaving');
    window.setTimeout(onDone, 450);
  }, [onDone]);

  // Gambar tulisan dengan Vara (kecuali gerak dikurangi).
  useEffect(() => {
    if (reduced || useFallback || !hostRef.current) return;

    // Wadah baru per efek, supaya StrictMode / pemasangan ulang tidak menggandakan SVG.
    const mount = document.createElement('div');
    mount.id = `tutur-vara-${++instanceCounter}`;
    mount.className = 'w-full';
    hostRef.current.appendChild(mount);

    let ready = false;
    let cancelled = false;
    const timers: number[] = [];

    const vara = new Vara(
      `#${mount.id}`,
      FONT_URL,
      [{ text: APP_NAME, id: 'tutur', textAlign: 'center' }],
      { fontSize: 92, strokeWidth: 2.6, color: '#2C2825', duration: DRAW_MS, letterSpacing: -2 }
    );
    vara.ready(() => {
      ready = true;
    });
    vara.animationEnd(() => {
      if (cancelled) return;
      setPhase('tagline');
      timers.push(window.setTimeout(finish, HOLD_AFTER_TAGLINE_MS));
    });

    // Font tidak termuat (jaringan lemah)? Pakai animasi cadangan.
    timers.push(
      window.setTimeout(() => {
        if (!ready && !cancelled) setUseFallback(true);
      }, FONT_TIMEOUT_MS)
    );

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
      mount.remove();
    };
  }, [reduced, useFallback, finish]);

  // Cadangan & gerak dikurangi: teks Caveat (disapu tinta), lalu tagline.
  useEffect(() => {
    if (!reduced && !useFallback) return;
    const showTagline = window.setTimeout(() => setPhase('tagline'), reduced ? 0 : 1500);
    const end = window.setTimeout(finish, reduced ? 1400 : 1500 + HOLD_AFTER_TAGLINE_MS);
    return () => {
      window.clearTimeout(showTagline);
      window.clearTimeout(end);
    };
  }, [reduced, useFallback, finish]);

  // Jaring pengaman: splash tidak boleh menahan aplikasi.
  useEffect(() => {
    const t = window.setTimeout(finish, SAFETY_MS);
    return () => window.clearTimeout(t);
  }, [finish]);

  return (
    <div
      role="presentation"
      onClick={finish}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-cream px-8 transition-opacity duration-500 ${
        phase === 'leaving' ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        backgroundImage: 'radial-gradient(rgba(44,40,37,0.045) 1px, transparent 1px)',
        backgroundSize: '5px 5px',
      }}
    >
      <h1 className="sr-only">
        {APP_NAME} — {APP_TAGLINE}
      </h1>

      <div aria-hidden="true" className="flex h-[130px] w-full max-w-[340px] items-center justify-center">
        {reduced || useFallback ? (
          <span
            className={`font-hand text-[104px] font-bold leading-none text-charcoal ${reduced ? '' : 'animate-ink-reveal'}`}
          >
            {APP_NAME}
          </span>
        ) : (
          <div ref={hostRef} className="w-full" />
        )}
      </div>

      <svg aria-hidden="true" viewBox="0 0 220 18" className="-mt-1 h-4 w-[200px]">
        <path
          d="M4 12 C 50 4, 110 16, 160 8 S 210 6, 216 9"
          fill="none"
          stroke="#C2562F"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={phase === 'drawing' ? 1 : 0}
          style={{ transition: reduced ? 'none' : 'stroke-dashoffset 0.7s ease-out' }}
        />
      </svg>

      <p
        aria-hidden="true"
        className={`mt-4 font-hand text-[30px] text-mist transition-all duration-700 ${
          phase === 'drawing' ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {APP_TAGLINE}
      </p>

      <p className="absolute bottom-10 text-[14px] text-mist/80">Ketuk untuk lewati</p>
    </div>
  );
}
