"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * IntroSplash — animación de entrada de VEXORA (versión original, CSS-first).
 *
 * Coreografía (≈2.45 s con el telón incluido):
 *  1. El cometa se dibuja trazo a trazo (dashoffset) sobre la rejilla.
 *  2. La palabra VEXORA entra letra a letra con stagger.
 *  3. Tagline + barra de progreso fina.
 *  4. Flash de velocidad y el telón se levanta con fade + slide,
 *     sincronizado con el stagger del hero (ver INTRO_REVEAL_AT).
 *
 * POR QUÉ AHORA SE VE AL INSTANTE (fix "tarda en cargar y se ve mal"):
 *  Toda la coreografía es CSS puro (keyframes + fill-mode both) que viaja
 *  dentro del HTML SSR: arranca en el primer paint, sin esperar a que
 *  descargue y hidrate el JavaScript. Antes cada elemento esperaba a
 *  framer-motion y, con la conexión lenta, la página mostraba un fondo
 *  negro "muerto" durante segundos. El telón también es CSS: se levanta
 *  solo a los 1.75 s en el reloj real, incluso si el JS nunca llega.
 *  JS solo gestiona el scroll: se desbloquea en cuanto el telón empieza a
 *  levantarse, el splash se desmonta al terminar y una red de seguridad a
 *  los 4 s restaura el scroll pase lo que pase (fix "no me deja scrollear").
 */

/** Momento (s) en que el telón empieza a levantarse. El stagger del hero
 *  arranca aquí mismo (delays CSS en hero.tsx: mantén ambos sincronizados). */
export const INTRO_REVEAL_AT = 1.75;
/** Momento de salida para usuarios con `prefers-reduced-motion`. */
const REDUCED_REVEAL_AT = 0.9;
/** Duración del telón (debe coincidir con .vexora-curtain en el CSS). */
const CURTAIN_DURATION = 0.7;

const LETTERS = "VEXORA".split("");

export function IntroSplash() {
  const [gone, setGone] = useState(false);

  // Bloquea el scroll mientras el splash está en pantalla y desmonta la
  // escena justo después de que el telón CSS termine de levantarse.
  // La salida usa el reloj real (performance.now): si la hidratación llega
  // tarde, el telón ya se levantó vía CSS y esto solo limpia el DOM.
  useEffect(() => {
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealAt = reduced ? REDUCED_REVEAL_AT : INTRO_REVEAL_AT;
    const elapsed = performance.now() / 1000;

    // Restaura el scroll UNA sola vez (idempotente): todos los caminos de
    // salida — telón terminado, desmontaje o red de seguridad — acaban aquí.
    let locked = true;
    const unlock = () => {
      if (!locked) return;
      locked = false;
      body.style.overflow = prevOverflow;
    };

    // 1) En cuanto el telón empieza a levantarse el scroll vuelve: el hero ya
    //    es visible y el usuario puede avanzar mientras el fade termina.
    const revealTimer = window.setTimeout(
      unlock,
      Math.max(0.05, revealAt - elapsed) * 1000,
    );

    // 2) Cuando el telón terminó, el splash se desmonta del DOM y el cleanup
    //    re-verifica el desbloqueo (doble red).
    const endTimer = window.setTimeout(
      () => {
        unlock();
        setGone(true);
      },
      Math.max(0.05, revealAt + CURTAIN_DURATION + 0.05 - elapsed) * 1000,
    );

    // 3) Red de seguridad dura: pase lo que pase (pestaña en segundo plano,
    //    timers estrangulados, error en otra parte), a los 4 s el scroll
    //    queda restaurado SIEMPRE.
    const failsafe = window.setTimeout(unlock, 4000);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(endTimer);
      window.clearTimeout(failsafe);
      unlock();
    };
  }, []);

  // FIX SCROLL: sin este return, el splash nunca se desmontaba y el
  // overflow:hidden del efecto quedaba en <body> para siempre — la página
  // dejaba de scrollear. Al desmontar, el cleanup restaura el scroll.
  if (gone) return null;

  return (
    <div
      role="presentation"
      aria-hidden="true"
      className="vexora-curtain pointer-events-none fixed inset-0 z-[9999] flex select-none items-center justify-center overflow-hidden bg-[#050505]"
    >
      {/*
        CSS crítico de la intro (viaja en el HTML SSR, sin JS):
        · Telón: se levanta a los 1.75 s en el reloj REAL desde el primer
          paint — con o sin JavaScript (opacity + slide + visibility).
        · Cometa: dibujo por dashoffset con pathLength="1" (equivalente CSS
          del pathLength de framer-motion).
        · Letras/tagline/barra/glow/flash: keyframes con delay y fill both.
        · prefers-reduced-motion: todo salta al estado final y el telón se
          adelanta a los 0.9 s; ignite y flash se ocultan.
      */}
      <style href="vexora-intro" precedence="medium">{`
        @keyframes vexora-curtain{to{opacity:0;transform:translateY(-72px);visibility:hidden}}
        .vexora-curtain{animation:vexora-curtain .7s cubic-bezier(.83,0,.17,1) 1.75s forwards;will-change:opacity,transform}
        @keyframes vexora-draw{to{stroke-dashoffset:0px}}
        .vexora-trail{stroke-dasharray:1px 1px;stroke-dashoffset:1px;animation:vexora-draw .55s cubic-bezier(.21,.65,.35,1) var(--d,.2s) both}
        .vexora-head{stroke-dasharray:1px 1px;stroke-dashoffset:1px;animation:vexora-draw .55s cubic-bezier(.21,.65,.35,1) .6s both}
        @keyframes vexora-ignite{0%{opacity:0}35%{opacity:.85}100%{opacity:0}}
        .vexora-ignite{opacity:0;animation:vexora-ignite .55s ease-out 1.05s both}
        @keyframes vexora-rise{to{opacity:1;transform:translateY(0)}}
        .vexora-letter{opacity:0;transform:translateY(18px);animation:vexora-rise .45s cubic-bezier(.21,.65,.35,1) var(--d,.95s) both}
        .vexora-tagline{opacity:0;transform:translateY(10px);animation:vexora-rise .5s cubic-bezier(.21,.65,.35,1) 1.3s both}
        @keyframes vexora-bloom{to{opacity:1;transform:scale(1)}}
        .vexora-glow-in{opacity:0;transform:scale(.9);animation:vexora-bloom 1.2s cubic-bezier(.21,.65,.35,1) .15s both}
        @keyframes vexora-flash-in{to{transform:scaleX(1);opacity:1}}
        .vexora-flash-in{transform:scaleX(0);opacity:0;animation:vexora-flash-in .3s cubic-bezier(.21,.65,.35,1) 1.5s both}
        @keyframes vexora-progress{to{transform:scaleX(1)}}
        .vexora-bar{transform:scaleX(0);transform-origin:left;animation:vexora-progress 1s cubic-bezier(.21,.65,.35,1) .6s both}
        @media (prefers-reduced-motion: reduce){
          .vexora-curtain{animation-delay:.9s}
          .vexora-trail,.vexora-head,.vexora-letter,.vexora-tagline,.vexora-glow-in,.vexora-bar{animation-duration:.01s;animation-delay:0s}
          .vexora-ignite,.vexora-flash-in{display:none}
        }
      `}</style>

      {/* Fondo: rejilla + glow radial, mismo lenguaje visual que el hero */}
      <div className="bg-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,black,transparent)]" />
      <div className="vexora-glow-in absolute h-[380px] w-[380px] rounded-full bg-white/[0.06] blur-[110px]" />

      {/* Flash de velocidad justo antes de levantar el telón */}
      <div
        className="pointer-events-none absolute inset-x-0 flex justify-center"
        style={{ top: "calc(50% - 84px)" }}
      >
        <div className="vexora-flash-in h-px w-[min(72vw,540px)] bg-gradient-to-r from-transparent via-white/50 to-transparent" />
      </div>

      {/* Contenido central */}
      <div className="relative flex flex-col items-center">
        {/* Cometa dibujándose */}
        <svg
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
          className="h-20 w-20 text-white drop-shadow-[0_0_18px_rgba(255,255,255,0.4)] sm:h-24 sm:w-24"
        >
          <g stroke="currentColor" strokeLinecap="round">
            <path
              d="M41 17 L60 37"
              strokeWidth="11"
              pathLength={1}
              className="vexora-trail"
              style={{ "--d": "0.2s" } as CSSProperties}
            />
            <path
              d="M16 38 L53 50"
              strokeWidth="11"
              pathLength={1}
              className="vexora-trail"
              style={{ "--d": "0.36s" } as CSSProperties}
            />
            <path
              d="M30 63 L55 69"
              strokeWidth="11"
              pathLength={1}
              className="vexora-trail"
              style={{ "--d": "0.52s" } as CSSProperties}
            />
          </g>
          <circle
            cx="67"
            cy="56"
            r="16"
            stroke="currentColor"
            strokeWidth="12.5"
            pathLength={1}
            className="vexora-head"
          />
          {/* Ignición del cometa (destello al completar el trazo) */}
          <circle
            cx="67"
            cy="56"
            r="16"
            stroke="rgba(255,255,255,0.6)"
            strokeWidth="15"
            style={{ filter: "blur(3px)" }}
            className="vexora-ignite"
          />
        </svg>

        {/* Wordmark letra a letra (stagger CSS: --d por letra) */}
        <div
          className="font-display mt-7 flex text-2xl font-bold text-white sm:text-3xl"
          style={{ letterSpacing: "0.34em", marginRight: "-0.34em" }}
        >
          {LETTERS.map((ch, i) => (
            <span
              key={`${ch}-${i}`}
              className="vexora-letter inline-block will-change-transform"
              style={{ "--d": `${(0.95 + i * 0.055).toFixed(3)}s` } as CSSProperties}
            >
              {ch}
            </span>
          ))}
        </div>

        {/* Tagline */}
        <p
          className="vexora-tagline font-display mt-4 text-[10px] font-medium uppercase text-neutral-500 sm:text-[11px]"
          style={{ letterSpacing: "0.45em", marginRight: "-0.45em" }}
        >
          Kill the delay. Feel the difference.
        </p>

        {/* Barra de progreso fina */}
        <div className="mt-9 h-px w-44 overflow-hidden rounded-full bg-white/10">
          <div className="vexora-bar h-full w-full bg-white/70" />
        </div>
      </div>
    </div>
  );
}
