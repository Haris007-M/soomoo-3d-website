import type { CSSProperties } from "react";

/**
 * Letters rise into place one by one when the closest `group/scene` parent gets `data-on`.
 * Screen readers get the plain sentence.
 */
export function SplitText({ text, step = 30, delay = 0 }: { text: string; step?: number; delay?: number }) {
  const words = text.split(" ");
  const starts = words.map((_, w) => words.slice(0, w).join("").length);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <span key={w}>
            <span className="-mx-[0.06em] -mb-[0.22em] -mt-[0.1em] inline-block overflow-clip whitespace-nowrap px-[0.06em] pb-[0.22em] pt-[0.1em]">
              {Array.from(word).map((letter, i) => (
                <span
                  key={i}
                  style={{ "--delay": `${delay + (starts[w] + i) * step}ms` } as CSSProperties}
                  className="inline-block translate-y-[135%] motion-reduce:translate-y-0 motion-reduce:transition-none transition-transform duration-300 ease-in group-data-on/scene:translate-y-0 group-data-on/scene:delay-(--delay) group-data-on/scene:duration-900 group-data-on/scene:ease-rise"
                >
                  {letter}
                </span>
              ))}
            </span>{" "}
          </span>
        ))}
      </span>
    </>
  );
}
