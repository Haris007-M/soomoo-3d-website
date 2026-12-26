// Cuts video/shot-1.mp4 … shot-5.mp4 into the WebP frames used by the scroll film.
// Usage: npm run frames
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import ffmpeg from "ffmpeg-static";

const run = promisify(execFile);
const FRAMES_PER_SHOT = 64;
const SETS = {
  desktop: { width: 1600, height: 900, quality: 64 },
  mobile: { width: 1120, height: 630, quality: 60 },
};

const shots = [1, 2, 3, 4, 5].map((n) => `video/shot-${n}.mp4`).filter((f) => existsSync(f));
if (!shots.length) throw new Error("No clips found in video/");

const version = `v${Date.now().toString(36)}`;
const temp = `public/frames/${version}`;

/**
 * Picks the source frames to keep so each scroll step moves the picture by a similar amount:
 * fast camera passes get more frames, near-still moments fewer.
 */
async function pickFrames(shot) {
  const { stdout } = await run(
    ffmpeg,
    ["-v", "error", "-i", shot, "-vf",
      "scale=480:-1,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-f", "null", "-"],
    { maxBuffer: 1 << 24 },
  );
  const motion = [...stdout.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const base = motion.reduce((a, b) => a + b, 0) / motion.length / 2;
  const travelled = [0];
  for (const m of motion) travelled.push(travelled.at(-1) + m + base);

  const last = travelled.length - 1;
  if (last + 1 < FRAMES_PER_SHOT) throw new Error(`${shot} is too short`);
  const picks = [];
  for (let k = 0, i = 0; k < FRAMES_PER_SHOT; k++) {
    const target = (travelled[last] * k) / (FRAMES_PER_SHOT - 1);
    while (i < last && Math.abs(travelled[i + 1] - target) <= Math.abs(travelled[i] - target)) i++;
    const lowest = k ? picks[k - 1] + 1 : 0;
    const highest = last - (FRAMES_PER_SHOT - 1 - k);
    picks.push(Math.min(Math.max(i, lowest), highest));
  }
  return picks;
}

const picks = await Promise.all(shots.map(pickFrames));

await Promise.all(
  Object.entries(SETS).map(async ([name, { width, height, quality }]) => {
    await mkdir(`${temp}/${name}`, { recursive: true });
    const chain = shots
      .map((_, i) => `[${i}:v]select='${picks[i].map((n) => `eq(n,${n})`).join("+")}',setpts=N/24/TB,scale=${width}:${height}:flags=lanczos,setsar=1[s${i}]`)
      .join(";");
    const join = shots.map((_, i) => `[s${i}]`).join("");
    await run(
      ffmpeg,
      ["-v", "error", ...shots.flatMap((s) => ["-i", s]), "-filter_complex", `${chain};${join}concat=n=${shots.length}:v=1[out]`,
        "-map", "[out]", "-fps_mode", "passthrough", "-c:v", "libwebp", "-quality", String(quality), "-compression_level", "6", "-preset", "photo", "-start_number", "0", `${temp}/${name}/%04d.webp`],
      { maxBuffer: 1 << 24 },
    );
  }),
);

const count = (await readdir(`${temp}/desktop`)).length;
const sets = Object.fromEntries(Object.entries(SETS).map(([k, { width, height }]) => [k, { width, height }]));
await writeFile("src/lib/frames.json", JSON.stringify({ version, count, sets }, null, 2) + "\n");
for (const old of await readdir("public/frames")) {
  if (/^v[0-9a-z]+$/.test(old) && old !== version) await rm(`public/frames/${old}`, { recursive: true });
}
console.log(`${count} frames per set (${version})`);
