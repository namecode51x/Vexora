"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  m,
  useReducedMotion,
  type Variants,
} from "framer-motion";

/**
 * IntroSplash — secuencia de apertura cinematográfica de VEXORA.
 *
 * Fases (≈2.9 s con salida incluida):
 *  0.10 Atmósfera: glow central que florece, estrellas que titilan,
 *      grano de película animado y viñeta (profundidad de campo).
 *  0.30 Rayos de velocidad cruzan el escenario (lenguaje "speed").
 *  0.50 El cometa se enciende: la cabeza se dibuja, pulsa al completarse
 *      y los tres trazos de la cola salen disparados desde ella.
 *  1.20 Wordmark: cada letra entra con rotateX + blur (ola 3D) mientras
 *      el tracking se contrae (0.62em → 0.34em); flash de ignición y
 *      barrido de luz especular sobre la marca.
 *  1.55 Tagline con tracking-in y desenfoque a foco.
 *  0.55 Contador 000 → 100 % + línea de progreso sincronizados vía rAF.
 *  2.20 Salida "atravesando la pantalla": la escena escala, se desenfoca
 *      y se disuelve con un bloom de luz — el stagger del hero arranca en
 *      ese mismo instante (ver INTRO_REVEAL_AT) para un continuo perfecto.
 *
 * - SSR desde el primer byte (sin FOUC); posiciones deterministas para
 *   evitar hydration mismatch.
 * - `prefers-reduced-motion`: versión estática con fade corto.
 * - Failsafe CSS: si JS nunca hidrata, se auto-oculta a los 6 s.
 */

/** Momento (s) en que la escena empieza a disolverse. El hero arranca aquí. */
export const INTRO_REVEAL_AT = 2.2;
/** Momento de salida para usuarios con `prefers-reduced-motion`. */
const REDUCED_REVEAL_AT = 0.9;

const EASE_OUT = [0.16, 1, 0.3, 1] as const; // expo-out: llegada elegante
const EASE_EXIT = [0.7, 0, 0.3, 1] as const; // aceleración al salir

const LETTERS = "VEXORA".split("");

/** Grano de película: SVG feTurbulence monocromo, en línea (sin red). */
const GRAIN_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E";

/** Estrellas: posiciones deterministas (mismo resultado en SSR y cliente). */
const STARS = Array.from({ length: 14 }, (_, i) => ({
  left: `${((i * 137.508) % 100).toFixed(2)}%`,
  top: `${((i * 61.803) % 100).toFixed(2)}%`,
  size: i % 3 === 0 ? 2 : 1,
  delay: (i % 7) * 0.35,
  duration: 2.2 + (i % 5) * 0.5,
}));

const STREAKS = [
  { top: "calc(50% - 96px)", width: "42vw", delay: 0.32 },
  { top: "calc(50% + 2px)", width: "58vw", delay: 0.44 },
  { top: "calc(50% + 108px)", width: "36vw", delay: 0.56 },
];

/** Colas del cometa: dibujadas desde la cabeza hacia fuera (path invertido). */
const trailVariants: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: (i: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay: 0.9 + i * 0.12, duration: 0.5, ease: EASE_OUT },
      opacity: { delay: 0.9 + i * 0.12, duration: 0.01 },
    },
  }),
};

const headVariants: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay: 0.5, duration: 0.5, ease: EASE_OUT },
      opacity: { delay: 0.5, duration: 0.01 },
    },
  },
};

/** Contenedor del wordmark: orquesta el stagger y contrae el tracking. */
const lettersContainer: Variants = {
  hidden: { letterSpacing: "0.62em", marginRight: "-0.62em" },
  visible: {
    letterSpacing: "0.34em",
    marginRight: "-0.34em",
    transition: {
      staggerChildren: 0.05,
      delayChildren: 1.2,
      letterSpacing: { delay: 1.2, duration: 0.8, ease: EASE_OUT },
      marginRight: { delay: 1.2, duration: 0.8, ease: EASE_OUT },
    },
  },
};

/** Cada letra: ola 3D (rotateX + blur + y). */
const letterVariants: Variants = {
  hidden: { opacity: 0, y: 26, rotateX: -78, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    filter: "blur(0px)",
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

export function IntroSplash() {
  const reduced = useReducedMotion();
  const [gone, setGone] = useState(false);
  const [progress, setProgress] = useState(0);
  const revealAt = reduced ? REDUCED_REVEAL_AT : INTRO_REVEAL_AT;
  const pct = String(Math.round(progress * 100)).padStart(3, "0");

  // Bloquea el scroll durante el splash y disuelve la escena a tiempo.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => setGone(true), revealAt * 1000);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
    };
  }, [revealAt]);

  // Contador 000 → 100 sincronizado con la línea (rAF + easeInOut cúbico).
  useEffect(() => {
    if (reduced) {
      setProgress(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const delay = 550;
    const duration = (INTRO_REVEAL_AT - 0.65) * 1000;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start - delay) / duration));
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setProgress(eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <AnimatePresence>
      {!gone && (
        <m.div
          key="vexora-intro"
          role="presentation"
          aria-hidden="true"
          className="vexora-intro-failsafe fixed inset-0 z-[9999] select-none overflow-hidden bg-[#050505]"
          exit={{
            opacity: 0,
            scale: 1.06,
            filter: "blur(18px)",
            transition: { duration: 0.75, ease: EASE_EXIT },
          }}
        >
          {/* Failsafe + grano: si el JS no hidrata, el splash se oculta a los 6 s */}
          <style href="vexora-intro-failsafe" precedence="medium">{`
            @keyframes vexora-intro-failsafe{to{opacity:0;visibility:hidden}}
            .vexora-intro-failsafe{animation:vexora-intro-failsafe .6s ease 6s forwards}
            @keyframes vexora-grain{0%{transform:translate(0,0)}20%{transform:translate(-3%,2%)}40%{transform:translate(2%,-3%)}60%{transform:translate(-2%,-2%)}80%{transform:translate(3%,2%)}100%{transform:translate(-1%,3%)}}
            .vexora-grain{animation:vexora-grain .7s steps(2) infinite}
          `}</style>

          {/* ——— Atmósfera ——— */}
          <div className="bg-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_55%_55%_at_50%_50%,black,transparent)]" />
          <m.div
            className="absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.07] blur-[130px]"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 1.4, ease: EASE_OUT }}
          />

          {/* Estrellas que titilan (profundidad) */}
          <div className="absolute inset-0">
            {STARS.map((s, i) => (
              <m.span
                key={`star-${i}`}
                className="absolute rounded-full bg-white"
                style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
                initial={{ opacity: 0 }}
                animate={reduced ? { opacity: 0.16 } : { opacity: [0.05, 0.45, 0.05] }}
                transition={
                  reduced
                    ? { delay: 0.2, duration: 0.4 }
                    : {
                        delay: s.delay,
                        duration: s.duration,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                }
              />
            ))}
          </div>

          {/* Grano cinematográfico */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-[50%] opacity-[0.055] ${reduced ? "" : "vexora-grain"}`}
            style={{
              backgroundImage: `url("${GRAIN_URI}")`,
              backgroundSize: "180px 180px",
            }}
          />

          {/* Viñeta: foco al centro */}
          <div className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_at_center,transparent_32%,rgba(0,0,0,0.6)_100%)]" />

          {/* Rayos de velocidad */}
          {!reduced &&
            STREAKS.map((s, i) => (
              <div
                key={`streak-${i}`}
                className="pointer-events-none absolute left-1/2 -translate-x-1/2"
                style={{ top: s.top }}
              >
                <m.div
                  className="h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
                  style={{ width: s.width }}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: [0, 1, 1], opacity: [0, 0.9, 0] }}
                  transition={{
                    delay: s.delay,
                    duration: 0.55,
                    times: [0, 0.5, 1],
                    ease: EASE_OUT,
                  }}
                />
              </div>
            ))}

          {/* Bloom final: la cámara atraviesa la luz */}
          {!reduced && (
            <m.div
              className="absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.16] blur-[90px]"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 1.35] }}
              transition={{
                delay: INTRO_REVEAL_AT - 0.2,
                duration: 0.6,
                times: [0, 0.3, 1],
                ease: "easeOut",
              }}
            />
          )}

          {/* ——— Contenido central ——— */}
          <m.div
            className="relative z-10 flex flex-col items-center"
            exit={{
              opacity: 0,
              y: -18,
              filter: "blur(6px)",
              transition: { duration: 0.4, ease: "easeIn" },
            }}
          >
            {/* Cometa */}
            <div className="relative">
              <m.div
                className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.09] blur-2xl"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.45, duration: 0.9, ease: EASE_OUT }}
              />
              <svg
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
                className="relative h-20 w-20 text-white drop-shadow-[0_0_22px_rgba(255,255,255,0.35)] sm:h-24 sm:w-24"
              >
                <g stroke="currentColor" strokeLinecap="round">
                  <m.path
                    d="M60 37 L41 17"
                    strokeWidth="11"
                    variants={trailVariants}
                    custom={0}
                    initial="hidden"
                    animate="visible"
                  />
                  <m.path
                    d="M53 50 L16 38"
                    strokeWidth="11"
                    variants={trailVariants}
                    custom={1}
                    initial="hidden"
                    animate="visible"
                  />
                  <m.path
                    d="M55 69 L30 63"
                    strokeWidth="11"
                    variants={trailVariants}
                    custom={2}
                    initial="hidden"
                    animate="visible"
                  />
                </g>
                <m.circle
                  cx="67"
                  cy="56"
                  r="16"
                  stroke="currentColor"
                  strokeWidth="12.5"
                  variants={headVariants}
                  initial="hidden"
                  animate="visible"
                />
                {/* Ignición: destello al cerrarse la cabeza */}
                {!reduced && (
                  <m.circle
                    cx="67"
                    cy="56"
                    r="16"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="15"
                    style={{ filter: "blur(3px)" }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0.9, 0] }}
                    transition={{
                      delay: 1.0,
                      duration: 0.5,
                      times: [0, 0.35, 1],
                      ease: "easeOut",
                    }}
                  />
                )}
              </svg>
            </div>

            {/* Wordmark: ola 3D + tracking que se contrae + barrido de luz */}
            <div className="relative mt-7">
              <m.div
                className="font-display flex text-2xl font-bold text-white [perspective:800px] drop-shadow-[0_0_28px_rgba(255,255,255,0.22)] sm:text-3xl"
                variants={lettersContainer}
                initial="hidden"
                animate="visible"
              >
                {LETTERS.map((ch, i) => (
                  <m.span
                    key={`${ch}-${i}`}
                    variants={letterVariants}
                    className="inline-block will-change-transform"
                  >
                    {ch}
                  </m.span>
                ))}
              </m.div>
              {!reduced && (
                <m.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-[38%] mix-blend-screen"
                  initial={{ x: "-130%", opacity: 0 }}
                  animate={{ x: ["-130%", "270%"], opacity: [0, 1, 1, 0] }}
                  transition={{
                    x: { delay: 1.5, duration: 0.8, ease: "easeInOut" },
                    opacity: {
                      delay: 1.5,
                      duration: 0.8,
                      times: [0, 0.18, 0.85, 1],
                      ease: "linear",
                    },
                  }}
                >
                  <div className="h-full w-full -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent blur-[2px]" />
                </m.div>
              )}
            </div>

            {/* Tagline: tracking-in + foco */}
            <m.p
              className="font-display mt-5 text-[10px] font-medium uppercase text-neutral-400 sm:text-[11px]"
              initial={{
                opacity: 0,
                letterSpacing: "0.72em",
                marginRight: "-0.72em",
                filter: "blur(6px)",
              }}
              animate={{
                opacity: 1,
                letterSpacing: "0.45em",
                marginRight: "-0.45em",
                filter: "blur(0px)",
              }}
              transition={{ delay: 1.55, duration: 0.8, ease: EASE_OUT }}
            >
              Kill the delay. Feel the difference.
            </m.p>
          </m.div>

          {/* ——— Contador de carga ——— */}
          <div className="absolute bottom-[13%] left-1/2 z-10 flex -translate-x-1/2 items-center gap-3.5">
            <div className="h-px w-40 overflow-hidden bg-white/10 sm:w-48">
              <div
                className="h-full w-full origin-left bg-gradient-to-r from-white/30 via-white/70 to-white"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>
            <span className="font-display text-[10px] font-medium tabular-nums tracking-[0.18em] text-neutral-500">
              {pct}%
            </span>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
