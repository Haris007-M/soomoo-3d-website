"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { CHAPTERS, FINALE, FRAME_COUNT, HERO, frameUrl, type Chapter } from "@/lib/film";
import { FramePlayer } from "@/lib/frame-player";
import { LiquidGlass } from "./LiquidGlass";
import { SplitText } from "./SplitText";

/** Time constant of the scroll smoothing, in milliseconds. */
const SMOOTHING = 150;

/** Glass pane that lifts into place with its scene. */
const PANE =
  "translate-y-8 opacity-0 transition duration-300 group-data-on/scene:translate-y-0 group-data-on/scene:opacity-100 group-data-on/scene:delay-200 group-data-on/scene:duration-900 group-data-on/scene:ease-rise";
const SCENE = "group/scene invisible absolute inset-0 transition-[visibility] duration-300 data-on:visible";
const DISPLAY = "font-semibold leading-[0.92] tracking-[-0.05em]";

/** Points on the jacket in the opening frame, as percentages of the frame. */
const CALLOUTS = [
  { text: "Ribbed collar", x: 54, y: 17, side: "right", delay: 700 },
  { text: "Angled pockets", x: 59.5, y: 63, side: "right", delay: 850 },
  { text: "Snug cuffs", x: 30, y: 78, side: "left", delay: 1000 },
] as const;

function Details({ details, className = "" }: { details: Chapter["details"]; className?: string }) {
  return (
    <dl className={className}>
      {details.map(({ label, text }) => (
        <div key={label} className="grid grid-cols-[4.5rem_1fr] gap-x-3 border-t border-ink/15 pt-2.5 wide:block wide:pt-3">
          <dt className="font-semibold">{label}</dt>
          <dd className="text-pretty leading-snug text-ink/90">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function ChapterScene({ chapter }: { chapter: Chapter }) {
  const { title, body, details } = chapter;
  if (chapter.layout === "bar") {
    return (
      <LiquidGlass
        className={`absolute inset-x-4 bottom-4 rounded-[2rem] p-6 [--fill:0.7] sm:inset-x-10 sm:bottom-8 wide:grid wide:grid-cols-[auto_1fr] wide:items-end wide:gap-x-[4vw] wide:px-10 wide:py-8 ${PANE}`}
      >
        <div>
          <h2 className={`text-[13vw] mid:text-6xl wide:text-[5.6vw] ${DISPLAY}`}>
            <SplitText text={title} delay={250} />
          </h2>
          <p className="mt-3 max-w-md text-pretty text-base leading-snug wide:text-[max(1rem,1.15vw)]">{body}</p>
        </div>
        <Details details={details} className="mt-4 space-y-2.5 text-sm mid:hidden wide:mt-0 wide:grid wide:grid-cols-3 wide:gap-6 wide:space-y-0 wide:text-[max(1rem,1.1vw)] wide:max-lg:hidden" />
      </LiquidGlass>
    );
  }
  return (
    <>
      <h2
        className={`absolute inset-x-5 top-24 text-[14vw] mid:text-[5.2vw] sm:inset-x-10 wide:right-auto wide:top-1/2 wide:w-[calc(var(--side)-2.5rem)] wide:-translate-y-1/2 wide:text-[calc((var(--side)-3.5rem)/3.6)] ${DISPLAY}`}
      >
        <SplitText text={title} />
      </h2>
      <div className="absolute inset-x-4 bottom-4 sm:inset-x-10 sm:bottom-8 wide:bottom-auto wide:left-auto wide:top-1/2 wide:w-[calc(var(--side)-4rem)] wide:-translate-y-1/2 wide:max-lg:hidden">
        <LiquidGlass className={`rounded-[2rem] p-5 [--fill:0.55] wide:p-[max(1.5rem,1.7vw)] ${PANE}`}>
          <p className="text-pretty text-base font-medium leading-snug wide:text-[max(1.05rem,1.3vw)]">{body}</p>
          <Details details={details} className="mt-4 space-y-2.5 text-sm mid:hidden wide:mt-6 wide:space-y-3 wide:text-[max(0.95rem,1.05vw)]" />
        </LiquidGlass>
      </div>
    </>
  );
}

export function ScrollFilm() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const layers = Array.from(section.querySelectorAll<HTMLElement>("[data-from]"));

    let stop = () => {};

    const start = () => {
      const small = Math.min(window.innerWidth, window.innerHeight) < 640;
      const player = new FramePlayer(canvas, small ? "mobile" : "desktop", () => {
        canvas.style.opacity = "1";
      });

      let current = -1;
      let target = 0;
      let raf = 0;
      let last = 0;

      const measure = () => {
        const rect = section.getBoundingClientRect();
        const travel = rect.height - canvas.clientHeight;
        // Always come to rest on a whole frame; the player blends frames only while moving.
        const progress = Math.min(1, Math.max(0, -rect.top / travel));
        target = Math.round(progress * (FRAME_COUNT - 1)) / (FRAME_COUNT - 1);
      };

      const render = () => {
        player.seek(current);
        for (const layer of layers) {
          layer.toggleAttribute("data-on", current >= Number(layer.dataset.from) && current <= Number(layer.dataset.to));
        }
        if (barRef.current) barRef.current.style.transform = `scaleX(${current})`;
      };

      const tick = (now: number) => {
        const elapsed = Math.min(64, now - last);
        last = now;
        current += (target - current) * (1 - Math.exp(-elapsed / SMOOTHING));
        if (Math.abs(target - current) < 0.0002) current = target;
        render();
        raf = current === target ? 0 : requestAnimationFrame(tick);
      };

      const onScroll = () => {
        measure();
        if (!raf && current !== target) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      };

      const resizer = new ResizeObserver(() => {
        // Drawing more pixels than the frames contain only costs time.
        const ratio = Math.min(window.devicePixelRatio || 1, player.usefulRatio(canvas.clientWidth, canvas.clientHeight));
        player.resize(Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio));
        onScroll();
      });

      measure();
      current = target;
      render();
      resizer.observe(canvas);
      window.addEventListener("scroll", onScroll, { passive: true });

      return () => {
        cancelAnimationFrame(raf);
        resizer.disconnect();
        window.removeEventListener("scroll", onScroll);
        player.destroy();
      };
    };

    const apply = () => {
      stop();
      stop = motion.matches ? () => {} : start();
    };
    apply();
    motion.addEventListener("change", apply);
    return () => {
      motion.removeEventListener("change", apply);
      stop();
    };
  }, []);

  return (
    <>
      <section ref={sectionRef} aria-label="The SOOMOO collection in motion" className="relative h-[900vh] bg-studio motion-reduce:hidden">
        {/* --side: space between the screen edge and the garment on wide screens. */}
        <div className="sticky top-0 h-lvh overflow-hidden [--side:calc(50vw-0.222*max(100vw,177.78svh))]">
          {/* First frame, painted before any script runs. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={frameUrl("desktop", 0)}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 size-full hidden object-cover object-[50%_12%] wide:block"
          />
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full opacity-0 transition-opacity duration-300" />

          <div className="absolute inset-x-0 top-0 h-svh">
            <div data-from={HERO.from} data-to={HERO.to} className={SCENE}>
              <h1 className={DISPLAY}>
                <span className="absolute left-5 top-24 text-[17vw] mid:w-[30vw] mid:text-[6vw] sm:left-10 wide:top-1/2 wide:w-[calc(var(--side)-2.5rem)] wide:-translate-y-1/2 wide:text-[calc((var(--side)-3.5rem)/4.2)]">
                  <SplitText text="Everyday layers." delay={150} step={40} />
                </span>{" "}
                <span className="absolute bottom-36 right-5 text-[17vw] mid:bottom-20 mid:text-[7vw] sm:right-10 wide:bottom-auto wide:top-1/2 wide:-translate-y-1/2 wide:text-[calc((var(--side)-3.5rem)/4.2)]">
                  <SplitText text="Elevated." delay={750} step={40} />
                </span>
              </h1>
              <p
                className={`absolute inset-x-5 bottom-18 text-pretty text-right text-base font-medium leading-snug mid:hidden sm:inset-x-10 wide:left-auto wide:top-[62%] wide:bottom-auto wide:w-[calc(var(--side)-5rem)] wide:text-[max(0.95rem,1.25vw)] ${PANE}`}
              >
                Jackets, coats and hoodies made to be worn together.
              </p>

              {/* Same box as the full-bleed frame, so the callouts stay on the jacket. */}
              <div className="absolute left-1/2 top-[calc((100lvh-max(100lvh,56.25vw))*0.12)] hidden aspect-video w-[max(100vw,177.78lvh)] -translate-x-1/2 wide:lg:block">
                {CALLOUTS.map(({ text, x, y, side, delay }) => (
                  <div
                    key={text}
                    style={{ [side === "right" ? "left" : "right"]: `${side === "right" ? x : 100 - x}%`, top: `${y}%`, "--delay": `${delay}ms` } as CSSProperties}
                    className={`absolute flex -translate-y-1/2 items-center ${side === "left" ? "flex-row-reverse" : ""}`}
                  >
                    <span className="size-2.5 rounded-full bg-white opacity-0 ring-4 ring-white/35 transition-opacity duration-300 group-data-on/scene:opacity-100 group-data-on/scene:delay-(--delay)" />
                    <span
                      className={`h-px w-[7vw] scale-x-0 bg-white transition-transform duration-300 group-data-on/scene:scale-x-100 group-data-on/scene:delay-(--delay) group-data-on/scene:duration-700 ${side === "left" ? "origin-right" : "origin-left"}`}
                    />
                    <LiquidGlass className="rounded-full px-5 py-2.5 text-base font-semibold opacity-0 transition-opacity duration-300 group-data-on/scene:opacity-100 group-data-on/scene:delay-(--delay) group-data-on/scene:duration-700">
                      <SplitText text={text} delay={delay + 250} step={22} />
                    </LiquidGlass>
                  </div>
                ))}
              </div>

              <p className="absolute inset-x-0 bottom-6 text-center text-sm font-medium wide:max-lg:hidden">Scroll to explore</p>
            </div>

            {CHAPTERS.map((chapter) => (
              <div key={chapter.id} data-from={chapter.from} data-to={chapter.to} className={SCENE}>
                <ChapterScene chapter={chapter} />
              </div>
            ))}

            <div data-from={FINALE.from} data-to={FINALE.to} className={SCENE}>
              <h2 className={`absolute inset-x-5 bottom-[12svh] text-center text-[19vw] mid:bottom-[8svh] mid:text-[12vw] wide:bottom-[3svh] wide:text-[min(12.4vw,24svh)] ${DISPLAY}`}>
                <SplitText text="Find your layer." step={45} />
              </h2>
            </div>
          </div>

          <div ref={barRef} aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-ink" />
        </div>
      </section>

      {/* Reduced motion: the same story as still images. */}
      <section aria-label="The SOOMOO collection" className="hidden bg-studio motion-reduce:block">
        <h1 className="px-5 pb-10 pt-32 text-[clamp(3.4rem,10vw,11rem)] font-semibold leading-[0.95] tracking-[-0.045em] sm:px-10">
          Everyday layers. Elevated.
        </h1>
        {CHAPTERS.map((chapter) => (
          <figure key={chapter.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={frameUrl("desktop", Math.round(chapter.still * (FRAME_COUNT - 1)))}
              alt=""
              loading="lazy"
              width={1600}
              height={900}
              className="h-auto w-full"
            />
            <figcaption className="grid gap-6 px-5 py-12 sm:px-10 lg:grid-cols-2">
              <div>
                <h2 className={`text-[clamp(2.6rem,6vw,6rem)] ${DISPLAY}`}>{chapter.title}</h2>
                <p className="mt-4 max-w-md text-pretty text-lg leading-snug">{chapter.body}</p>
              </div>
              <Details details={chapter.details} className="space-y-3" />
            </figcaption>
          </figure>
        ))}
      </section>
    </>
  );
}
