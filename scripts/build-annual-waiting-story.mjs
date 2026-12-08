import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import path from "node:path";

const root = fileURLToPath(new URL("../public/annual-theater-media/", import.meta.url));
const ffmpeg = process.argv[2] || "ffmpeg";
const scenes = [
  ["opening", 120], // gold-lit theater door
  ["m01", 97], // track across fresh snow
  ["m02", 97], // sea at late winter
  ["m04", 97], // blossom-lined lane
  ["m05", 97], // tea field and green hills
  ["m07", 97], // coast and open sea
  ["m08", 97], // midsummer reed field
  ["m09", 97], // soft light across rice fields
  ["m10", 97], // late autumn woodland
  ["m12", 97], // warmer windows at nightfall
];
const seconds = frames => (frames / 24).toFixed(6);
const dissolve = 12;
const run = args => {
  const result = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0) throw new Error(result.error?.message || result.stderr);
  return result.stdout;
};
const inputs = scenes.flatMap(([id]) => ["-i", path.join(root, id + ".mp4")]);
const filters = [], segments = [];
let frames = 0;
for (let i = 0; i < scenes.length; i++) {
  const length = scenes[i][1], hasLead = i > 0, hasTail = i + 1 < scenes.length;
  const mainStart = hasLead ? dissolve : 0, mainEnd = hasTail ? length - dissolve : length;
  const labels = [(hasLead ? "[l" + i + "]" : ""), "[m" + i + "]", (hasTail ? "[t" + i + "]" : "")].filter(Boolean);
  filters.push("[" + i + ":v]scale=1280:720:flags=lanczos,setsar=1,fps=24,trim=end_frame=" + length + ",settb=1/24,setpts=PTS-STARTPTS,format=yuv420p,split=" + labels.length + labels.join(""));
  if (hasLead) filters.push("[l" + i + "]trim=end_frame=" + dissolve + ",setpts=PTS-STARTPTS[lead" + i + "]");
  if (hasTail) filters.push("[t" + i + "]trim=start_frame=" + mainEnd + ",setpts=PTS-STARTPTS[tail" + i + "]");
  filters.push("[m" + i + "]trim=start_frame=" + mainStart + ":end_frame=" + mainEnd + ",setpts=PTS-STARTPTS[main" + i + "]");
  if (hasLead) {
    const amount = "min(max((N-1)/" + (dissolve - 1) + ",0),1)";
    filters.push("[tail" + (i-1) + "][lead" + i + "]blend=all_expr='A*(1-" + amount + ")+B*" + amount + "':shortest=1:repeatlast=0[blend" + i + "]");
    segments.push("[blend" + i + "]");
    frames += dissolve;
  }
  segments.push("[main" + i + "]");
  frames += mainEnd - mainStart;
}
filters.push(segments.join("") + "concat=n=" + segments.length + ":v=1:a=0,fps=24[out]");
const media = "waiting-story-long.mp4";
const poster = "posters/waiting-story.jpg";
run([...inputs, "-filter_complex_threads", "1", "-filter_complex", filters.join(";"), "-map", "[out]", "-frames:v", String(frames), "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-maxrate", "2100k", "-bufsize", "3000k", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(root, media)]);
// Static/reduced-motion fallback is the first scene, not the ending.
run(["-i", path.join(root, "posters/opening.jpg"), "-vf", "scale=960:-2:flags=lanczos", "-frames:v", "1", "-q:v", "3", path.join(root, poster)]);
const bytes = await readFile(path.join(root, media));
const decoded = run(["-progress", "pipe:1", "-i", path.join(root, media), "-map", "0:v:0", "-an", "-f", "null", "-"]);
const renderedFrames = Number([...decoded.matchAll(/^frame=(\d+)[ \r]*$/gm)].at(-1)?.[1]);
if (!renderedFrames || Math.abs(frames - renderedFrames) > 1) throw new Error("Unexpected rendered frame count: " + renderedFrames);
const manifestPath = path.join(root, "manifest.json");
const baseManifest = (await readFile(manifestPath, "utf8")).trimEnd();
JSON.parse(baseManifest);
const waiting = { file: media, poster, seconds: +seconds(renderedFrames), resolution: [1280,720], fps: 24, audioIncluded: false, sources: scenes.map(([id]) => id), sha256: createHash("sha256").update(bytes).digest("hex") };
const withoutWaiting = baseManifest.replace(/,\n  "waiting": \{[\s\S]*\}\n\}$/, "\n}");
const updatedManifest = withoutWaiting.replace(/\n\}$/, ",\n  \"waiting\": " + JSON.stringify(waiting,null,2).replace(/\n/g,"\n  ") + "\n}\n");
JSON.parse(updatedManifest);
await writeFile(manifestPath, updatedManifest);
console.log(JSON.stringify({ ...waiting, bytes: bytes.length }));
