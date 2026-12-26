"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const BEZEL = 26;
const BEND = 60;

type Lens = { width: number; height: number; map: string };

/** Displacement map of a rounded pane: flat in the middle, bending light inwards near the rim. */
function drawLens(width: number, height: number, radius: number): string {
  const w = Math.ceil(width / 2);
  const h = Math.ceil(height / 2);
  const r = Math.min(radius, width / 2, height / 2) / 2;
  const bezel = Math.min(BEZEL / 2, Math.min(w, h) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = r - corner - Math.min(Math.max(qx, qy), 0);

      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        nx = (qx / corner) * Math.sign(px);
        ny = (qy / corner) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);

      const bend = Math.min(1, Math.max(0, 1 - depth / bezel)) ** 2;
      const i = (y * w + x) * 4;
      image.data[i] = 128 - nx * bend * 127;
      image.data[i + 1] = 128 - ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Only Chromium can bend what is behind an element; other browsers keep the frosted `glass` surface. */
function canRefract() {
  const { userAgentData } = navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } };
  return Boolean(userAgentData?.brands.some(({ brand }) => brand === "Chromium"));
}

export function LiquidGlass({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `lens-${useId().replace(/[^\w-]/g, "")}`;
  const [lens, setLens] = useState<Lens>();

  useEffect(() => {
    const element = ref.current!;
    if (!canRefract()) return;
    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = element;
      if (!width || !height) return;
      setLens({ width, height, map: drawLens(width, height, parseFloat(getComputedStyle(element).borderTopLeftRadius)) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`glass ${className}`}
      style={lens && { backdropFilter: `blur(5px) url(#${id}) saturate(1.5)` }}
    >
      {lens && (
        <svg aria-hidden="true" className="absolute size-0">
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width={lens.width} height={lens.height} colorInterpolationFilters="sRGB">
            <feImage href={lens.map} x="0" y="0" width={lens.width} height={lens.height} preserveAspectRatio="none" result="lens" />
            <feDisplacementMap in="SourceGraphic" in2="lens" scale={BEND} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
}
