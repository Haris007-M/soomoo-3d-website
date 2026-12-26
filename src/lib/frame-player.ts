import { FRAME_COUNT, FRAME_SETS, PORTRAIT_FRAMING, PORTRAIT_POSITION, frameUrl, type FrameSetName } from "./film";

const DOWNLOADS = 8;
const DECODES = 4;
const AHEAD = 16;
const BEHIND = 6;
const EDGE_WIDTH = 5;
const EDGE_ROWS = 16;
/** Share of the frame blended into the extended wall. The hood starts 5.5% down, so the top stays clear of it. */
const TOP_BLEND = 0.05;
const BOTTOM_BLEND = 0.2;

/** Coarse-to-fine order, so the whole film can be scrubbed early and sharpens as it loads. */
function loadOrder() {
  const order: number[] = [];
  const seen = new Set<number>();
  for (const step of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < FRAME_COUNT; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
}

/** Eases between [progress, value] keyframes. */
function valueAt(keyframes: [number, number][], progress: number) {
  for (let i = 1; i < keyframes.length; i++) {
    const [p1, s1] = keyframes[i];
    if (progress <= p1) {
      const [p0, s0] = keyframes[i - 1];
      return s0 + (s1 - s0) * smoothstep(p0, p1, progress);
    }
  }
  return keyframes[keyframes.length - 1][1];
}

function smoothstep(from: number, to: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Share of the frame's width to show. Squarer landscape windows step back to leave room for text. */
function widthShare(progress: number, landscape: boolean) {
  const share = valueAt(PORTRAIT_FRAMING, progress);
  return landscape ? Math.min(1, share + 0.38 * smoothstep(0.2, 0.52, share)) : share;
}

/**
 * Draws a pre-rendered film to a canvas by progress. Compressed frames stay in memory;
 * only a small window around the playhead is decoded, off the main thread.
 */
export class FramePlayer {
  private ctx: CanvasRenderingContext2D;
  private edge = document.createElement("canvas");
  private edgeCtx: CanvasRenderingContext2D;
  private strip = document.createElement("canvas");
  private stripCtx = this.strip.getContext("2d", { alpha: false })!;
  private blobs = new Map<number, Blob>();
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private queue = loadOrder();
  private abort = new AbortController();
  private index = 0;
  private direction = 1;
  private progress = 0;
  private position = 0;
  private drawn = "";

  constructor(
    private canvas: HTMLCanvasElement,
    private set: FrameSetName,
    private onFirstDraw: () => void,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.edge.width = EDGE_WIDTH;
    this.edge.height = 1;
    this.edgeCtx = this.edge.getContext("2d", { alpha: false })!;
    this.edgeCtx.imageSmoothingQuality = "high";
    for (let i = 0; i < DOWNLOADS; i++) void this.download();
  }

  seek(progress: number) {
    this.position = progress * (FRAME_COUNT - 1);
    const next = Math.round(this.position);
    if (next !== this.index) this.direction = Math.sign(next - this.index);
    this.index = next;
    this.progress = progress;
    this.decodeAround();
    this.draw();
  }

  /** Highest canvas density at which the frames still add detail. */
  usefulRatio(width: number, height: number) {
    const frame = FRAME_SETS[this.set];
    const shown = width < height ? width / 0.52 : Math.max(width, (height * frame.width) / frame.height);
    return Math.max(1, (frame.width * 1.1) / shown);
  }

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.drawn = "";
    this.draw();
  }

  destroy() {
    this.abort.abort();
    this.bitmaps.forEach((bitmap) => bitmap.close());
    this.bitmaps.clear();
    this.blobs.clear();
  }

  private async download() {
    const { signal } = this.abort;
    while (this.queue.length && !signal.aborted) {
      const i = this.queue.shift()!;
      try {
        const response = await fetch(frameUrl(this.set, i), { signal, priority: i === 0 ? "high" : "low" });
        if (!response.ok) continue;
        const blob = await response.blob();
        if (signal.aborted) return;
        this.blobs.set(i, blob);
        this.decodeAround();
      } catch {
        // A missing frame is covered by its nearest neighbour.
      }
    }
  }

  private decodeAround() {
    const lo = this.index - (this.direction > 0 ? BEHIND : AHEAD);
    const hi = this.index + (this.direction > 0 ? AHEAD : BEHIND);

    const wanted: number[] = [];
    for (let i = Math.max(0, lo); i <= Math.min(FRAME_COUNT - 1, hi); i++) {
      if (this.blobs.has(i) && !this.bitmaps.has(i) && !this.decoding.has(i)) wanted.push(i);
    }
    // While frames are still arriving, make sure the closest one available is ready.
    if (!wanted.length && !this.nearest(lo, hi)) {
      const closest = this.closest(this.blobs.keys());
      if (closest !== undefined && !this.bitmaps.has(closest) && !this.decoding.has(closest)) wanted.push(closest);
    }
    wanted.sort((a, b) => Math.abs(a - this.index) - Math.abs(b - this.index));
    for (const i of wanted) {
      if (this.decoding.size >= DECODES) break;
      void this.decode(i);
    }
  }

  private async decode(i: number) {
    this.decoding.add(i);
    try {
      const bitmap = await createImageBitmap(this.blobs.get(i)!);
      if (this.abort.signal.aborted) return bitmap.close();
      this.bitmaps.set(i, bitmap);
      this.evict();
      this.draw();
    } catch {
      this.blobs.delete(i);
    } finally {
      this.decoding.delete(i);
      if (!this.abort.signal.aborted) this.decodeAround();
    }
  }

  private evict() {
    const showing = this.closest(this.bitmaps.keys());
    for (const [i, bitmap] of this.bitmaps) {
      if (Math.abs(i - this.index) > AHEAD + 2 && i !== showing) {
        bitmap.close();
        this.bitmaps.delete(i);
      }
    }
  }

  private nearest(lo: number, hi: number) {
    for (const i of this.bitmaps.keys()) if (i >= lo && i <= hi) return true;
    return false;
  }

  private closest(indices: Iterable<number>) {
    let best: number | undefined;
    for (const i of indices) {
      if (best === undefined || Math.abs(i - this.index) < Math.abs(best - this.index)) best = i;
    }
    return best;
  }

  /** Carries the wall or floor past the frame's edge as a soft gradient, blended over the seam. */
  private extend(frame: ImageBitmap, sourceY: number, x: number, w: number, from: number, to: number, inward: 1 | -1, blend: number) {
    // Copy the strip unscaled first: shrinking straight from the frame bleeds in colour from the garment.
    const { strip } = this;
    if (strip.width !== frame.width) {
      strip.width = frame.width;
      strip.height = EDGE_ROWS;
    }
    this.stripCtx.drawImage(frame, 0, sourceY, frame.width, EDGE_ROWS, 0, 0, frame.width, EDGE_ROWS);
    this.edgeCtx.drawImage(strip, 0, 0, EDGE_WIDTH, 1);
    const { ctx, edge } = this;
    ctx.drawImage(edge, 0, 0, EDGE_WIDTH, 1, x, from, w, to - from);

    const seam = inward > 0 ? to : from;
    const slice = Math.max(1, Math.round(blend / 24));
    const slices = Math.floor(blend / slice);
    for (let n = 0; n < slices; n++) {
      ctx.globalAlpha = (1 - (n + 1) / (slices + 1)) ** 1.5;
      ctx.drawImage(edge, 0, 0, EDGE_WIDTH, 1, x, inward > 0 ? seam + n * slice : seam - (n + 1) * slice, w, slice);
    }
    ctx.globalAlpha = 1;
  }

  private draw() {
    const i = this.closest(this.bitmaps.keys());
    if (i === undefined) return;
    const frame = this.bitmaps.get(i)!;
    const { width: cw, height: ch } = this.canvas;
    const wide = cw / ch >= 1.6;
    const cropped = wide && cw / ch > frame.width / frame.height + 0.01;
    // Between two frames, fade the neighbour in so slow scrolling glides instead of stepping.
    const offset = i === this.index ? this.position - i : 0;
    const next = this.bitmaps.get(i + Math.sign(offset));
    const mix = next ? Math.round(Math.abs(offset) * 20) / 20 : 0;
    const key = `${i}:${Math.sign(offset) * mix}${!wide || cropped ? `:${this.progress.toFixed(4)}` : ""}`;
    if (key === this.drawn) return;

    const cover = Math.max(cw / frame.width, ch / frame.height);
    const scale = wide ? cover : Math.min(cover, cw / (frame.width * widthShare(this.progress, cw >= ch)));
    const w = frame.width * scale;
    const h = frame.height * scale;
    const x = (cw - w) / 2;
    // Very wide screens crop the height: keep collars and hoods in view, then the floor for the closing line.
    let position = 0.5;
    if (cropped) position = 0.12 + 0.63 * smoothstep(0.86, 0.95, this.progress);
    else if (cw < ch) position = valueAt(PORTRAIT_POSITION, this.progress);
    const y = (ch - h) * position;

    this.ctx.drawImage(frame, x, y, w, h);
    if (next && mix) {
      this.ctx.globalAlpha = mix;
      this.ctx.drawImage(next, x, y, w, h);
      this.ctx.globalAlpha = 1;
    }
    if (y > 0) {
      this.extend(frame, 0, x, w, 0, y, 1, h * TOP_BLEND);
      this.extend(frame, frame.height - EDGE_ROWS, x, w, y + h, ch, -1, h * BOTTOM_BLEND);
    }
    if (!this.drawn) this.onFirstDraw();
    this.drawn = key;
  }
}
