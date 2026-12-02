import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { STORAGE_DIR } from "./jsonDb.js";

function getFfmpegPath() {
  const cached = "E:\\antigravity-cache\\binaries\\ffmpeg.exe";
  if (fs.existsSync(cached)) return cached;
  return "ffmpeg";
}

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PALETTES = [
  ["#1E3A8A", "#4285F4", "#DDEF93"],
  ["#4C1D95", "#A855F7", "#F472B6"],
  ["#064E3B", "#10B981", "#DDEF93"],
  ["#7C2D12", "#F59E0B", "#FEF08A"],
  ["#831843", "#EC4899", "#FBCFE8"],
  ["#1E293B", "#38BDF8", "#E0F2FE"],
];

export function generateLocalSvgImage(id, prompt, style = "Cartoon Studio V2", aspectRatio = "16:9", badge = "AI GENERATED") {
  const [w, h] =
    aspectRatio === "9:16" ? [540, 960] :
    aspectRatio === "1:1" ? [720, 720] :
    aspectRatio === "4:3" ? [800, 600] : [960, 540];

  const hash = [...String(id + prompt)].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const [c1, c2, c3] = PALETTES[hash % PALETTES.length];
  const shortPrompt = escapeXml((prompt || "Untitled Scene").slice(0, 72));
  const safeStyle = escapeXml(style);
  const safeBadge = escapeXml(badge);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="55%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="#131416"/>
    </linearGradient>
    <radialGradient id="glow" cx="70%" cy="30%" r="60%">
      <stop offset="0%" stop-color="${c3}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>
  <circle cx="${Math.round(w * 0.72)}" cy="${Math.round(h * 0.28)}" r="${Math.round(Math.min(w, h) * 0.22)}" fill="${c3}" fill-opacity="0.18"/>
  <path d="M 0 ${Math.round(h * 0.78)} Q ${Math.round(w * 0.3)} ${Math.round(h * 0.62)} ${Math.round(w * 0.6)} ${Math.round(h * 0.75)} T ${w} ${Math.round(h * 0.7)} L ${w} ${h} L 0 ${h} Z" fill="#0B0C0E" fill-opacity="0.55"/>
  <rect x="28" y="28" width="160" height="32" rx="16" fill="#131416" fill-opacity="0.78" stroke="${c3}" stroke-opacity="0.6"/>
  <text x="108" y="49" fill="${c3}" font-family="Inter, sans-serif" font-size="12" font-weight="700" text-anchor="middle">${safeBadge}</text>
  <text x="32" y="${h - 68}" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="22" font-weight="700">${shortPrompt}</text>
  <text x="32" y="${h - 36}" fill="#DDEF93" font-family="Inter, sans-serif" font-size="14" font-weight="500">Style: ${safeStyle} • ${aspectRatio}</text>
</svg>`;

  const filename = `${id}.svg`;
  const filePath = path.join(STORAGE_DIR, "images", filename);
  fs.writeFileSync(filePath, svg, "utf-8");
  return `/storage/images/${filename}`;
}

/**
 * Generates a valid, playable PCM WAV tone/melody locally so <audio> elements work offline.
 */
export function generateLocalWavAudio(id, text = "", freqBase = 330, durationSec = 2.5) {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20); // Linear PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  const seed = [...String(text)].reduce((a, c) => a + c.charCodeAt(0), 0);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const step = Math.floor(t * 4);
    const noteFreq = freqBase + ((seed + step * 37) % 180);
    const env = Math.min(1, t * 8) * Math.min(1, (durationSec - t) * 6);
    const sample = Math.sin(2 * Math.PI * noteFreq * t) * 0.25 * env;
    buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.floor(sample * 32767))), 44 + i * 2);
  }

  const filename = `${id}.wav`;
  const filePath = path.join(STORAGE_DIR, "audio", filename);
  fs.writeFileSync(filePath, buffer);
  return `/storage/audio/${filename}`;
}

function getPythonPath() {
  const venv = "E:\\antigravity-cache\\packages\\venvs\\automation\\Scripts\\python.exe";
  if (fs.existsSync(venv)) return venv;
  return "python";
}

/**
 * Renders a brand-new original 2D Cartoon Story Video (with clean 2-bone IK arms,
 * walk cycles, blinking, lip-sync, and 4 scenes) via backend/cartoon_engine/render_cartoon.py.
 */
export function renderLocalDemoVideo(id, title = "Autodraft Cartoon Story", prompt = "", durationSec = 60, aspectRatio = "16:9") {
  const python = getPythonPath();
  const scriptPath = path.resolve(STORAGE_DIR, "../cartoon_engine/render_cartoon.py");
  const outFilename = `${id}.mp4`;
  const outPath = path.join(STORAGE_DIR, "videos", outFilename);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  execFileSync(
    python,
    [scriptPath, "-o", outPath, "--title", title || prompt || "Autodraft Cartoon Story", "--duration", String(durationSec)],
    { stdio: "ignore", timeout: 180000 }
  );

  return `/storage/videos/${outFilename}`;
}
