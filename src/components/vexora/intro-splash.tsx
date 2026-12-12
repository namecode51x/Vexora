"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  m,
  useReducedMotion,
  type Variants,
} from "framer-motion";

/**
 * IntroSplash — animación de entrada de VEXORA.
 *
 * Secuencia (≈2.4 s en total):
 *  1. El cometa se dibuja trazo a trazo (pathLength) sobre la rejilla.
 *  2. La palabra VEXORA entra letra a letra con stagger.
 *  3. Tagline + barra de progreso fina.
 *  4. Flash de velocidad y el telón se levanta con fade + slide,
 *     sincronizado con el stagger del hero (ver INTRO_REVEAL_AT).
 *
 * - Renderiza en SSR: cubre la página desde el primer byte (sin FOUC).
 * - Respeta `prefers-reduced-motion` (versión corta, solo fades).
 * - Failsafe CSS: si el JS nunca hidrata, se auto-oculta a los 6 s
 *   para que el contenido SSR no quede bloqueado.
 */

/** Momento (s) en que el telón empieza a levantarse. El hero arranca su stagger aquí. */
export const INTRO_REVEAL_AT = 1.75;
/** Momento de salida para usuarios con `prefers-reduced-motion`. */
const REDUCED_REVEAL_AT = 0.9;

const EASE = [0.21, 0.65, 0.35, 1] as const; // misma curva que el hero
const EASE_CURTAIN = [0.83, 0, 0.17, 1] as const;

const LETTERS = "VEXORA".split("");

const trailVariants: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: (i: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay: 0.2 + i * 0.16, duration: 0.55, ease: EASE },
      opacity: { delay: 0.2 + i * 0.16, duration: 0.01 },
    },
  }),
};

const headVariants: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay: 0.6, duration: 0.55, ease: EASE },
      opacity: { delay: 0.6, duration: 0.01 },
    },
  },
};

const lettersContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.055, delayChildren: 0.95 } },
};

const letterVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

export function IntroSplash() {
  const reduced = useReducedMotion();
  const [gone, setGone] = useState(false);
  const revealAt = reduced ? REDUCED_REVEAL_AT : INTRO_REVEAL_AT;

  // Bloquea el scroll mientras el splash está en pantalla y levanta
  // el telón cuando toca.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => setGone(true), revealAt * 1000);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
    };
  }, [revealAt]);

  return (
    <AnimatePresence>
      {!gone && (
        <m.div
          key="vexora-intro"
          role="presentation"
          aria-hidden="true"
          className="vexora-intro-failsafe fixed inset-0 z-[9999] flex select-none items-center justify-center overflow-hidden bg-[#050505]"
          exit={{
            opacity: 0,
            y: -72,
            transition: { duration: 0.7, ease: EASE_CURTAIN },
          }}
        >
          {/* Failsafe: si el JS no hidrata, el splash se oculta solo a los 6 s */}
          <style
            href="vexora-intro-failsafe"
            precedence="medium"
          >{`@keyframes vexora-intro-failsafe{to{opacity:0;visibility:hidden}}.vexora-intro-failsafe{animation:vexora-intro-failsafe .6s ease 6s forwards}`}</style>

          {/* Fondo: rejilla + glow radial, mismo lenguaje visual que el hero */}
          <div className="bg-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,black,transparent)]" />
          <m.div
            className="absolute h-[380px] w-[380px] rounded-full bg-white/[0.06] blur-[110px]"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 1.2, ease: EASE }}
          />

          {/* Flash de velocidad justo antes de levantar el telón */}
          {!reduced && (
            <div
              className="pointer-events-none absolute inset-x-0 flex justify-center"
              style={{ top: "calc(50% - 84px)" }}
            >
              <m.div
                className="h-px w-[min(72vw,540px)] bg-gradient-to-r from-transparent via-white/50 to-transparent"
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 1.5, duration: 0.3, ease: EASE }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
              />
            </div>
          )}

          {/* Contenido central */}
          <m.div
            className="relative flex flex-col items-center"
            exit={{
              opacity: 0,
              y: -26,
              transition: { duration: 0.35, ease: "easeIn" },
            }}
          >
            {/* Cometa dibujándose */}
            <svg
              viewBox="0 0 100 100"
              fill="none"
              aria-hidden="true"
              className="h-20 w-20 text-white drop-shadow-[0_0_18px_rgba(255,255,255,0.4)] sm:h-24 sm:w-24"
            >
              <g stroke="currentColor" strokeLinecap="round">
                <m.path
                  d="M41 17 L60 37"
                  strokeWidth="11"
                  variants={trailVariants}
                  custom={0}
                  initial="hidden"
                  animate="visible"
                />
                <m.path
                  d="M16 38 L53 50"
                  strokeWidth="11"
                  variants={trailVariants}
                  custom={1}
                  initial="hidden"
                  animate="visible"
                />
                <m.path
                  d="M30 63 L55 69"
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
              {/* Ignición del cometa (destello al completar el trazo) */}
              {!reduced && (
                <m.circle
                  cx="67"
                  cy="56"
                  r="16"
                  stroke="rgba(255,255,255,0.6)"
                  strokeWidth="15"
                  style={{ filter: "blur(3px)" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.85, 0] }}
                  transition={{
                    delay: 1.05,
                    duration: 0.55,
                    times: [0, 0.35, 1],
                    ease: "easeOut",
                  }}
                />
              )}
            </svg>

            {/* Wordmark letra a letra */}
            <m.div
              className="font-display mt-7 flex text-2xl font-bold text-white sm:text-3xl"
              style={{ letterSpacing: "0.34em", marginRight: "-0.34em" }}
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

            {/* Tagline */}
            <m.p
              className="font-display mt-4 text-[10px] font-medium uppercase text-neutral-500 sm:text-[11px]"
              style={{ letterSpacing: "0.45em", marginRight: "-0.45em" }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.3, duration: 0.5, ease: EASE }}
            >
              Kill the delay. Feel the difference.
            </m.p>

            {/* Barra de progreso fina */}
            <m.div className="mt-9 h-px w-44 overflow-hidden rounded-full bg-white/10">
              <m.div
                className="h-full w-full origin-left bg-white/70"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  delay: 0.6,
                  duration: revealAt - 0.75,
                  ease: EASE,
                }}
              />
            </m.div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
