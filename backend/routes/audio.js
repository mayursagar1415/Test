import { Router } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuid } from "uuid";
import { readJson, writeJson, STORAGE_DIR } from "../lib/jsonDb.js";
import { generateLocalWavAudio } from "../lib/mediaGen.js";

const router = Router();
const upload = multer({ dest: path.join(STORAGE_DIR, "uploads") });

router.get("/voices", (req, res) => {
  const voices = readJson("voices", []);
  res.json({ voices });
});

router.get("/history", (req, res) => {
  const audio = readJson("audio", []);
  audio.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ audio });
});

router.post("/speech", (req, res) => {
  const { text = "Welcome to Autodraft AI Studio!", voiceId = "v_arjun", language = "English (IN)" } = req.body || {};
  const voices = readJson("voices", []);
  const voice = voices.find((v) => v.id === voiceId) || voices[0];
  const id = `aud_${uuid().slice(0, 8)}`;
  const audioUrl = generateLocalWavAudio(id, text, 280, Math.min(6, Math.max(1.5, text.length * 0.05)));

  const item = {
    id,
    kind: "SPEECH",
    text,
    voiceId: voice?.id || voiceId,
    voiceName: voice?.name || "Arjun",
    language,
    audioUrl,
    status: "COMPLETED",
    createdAt: new Date().toISOString(),
  };
  const list = readJson("audio", []);
  list.unshift(item);
  writeJson("audio", list);
  res.status(201).json({ audio: item });
});

router.post("/music", (req, res) => {
  const { prompt = "Upbeat cartoon adventure background", kind = "MUSIC", duration = 4 } = req.body || {};
  const id = `mus_${uuid().slice(0, 8)}`;
  const audioUrl = generateLocalWavAudio(id, prompt, kind === "SFX" ? 520 : 220, Math.min(8, Number(duration) || 4));
  const item = {
    id,
    kind,
    text: prompt,
    voiceName: kind === "SFX" ? "Sound Effect" : "AI Music",
    language: "Instrumental",
    audioUrl,
    status: "COMPLETED",
    createdAt: new Date().toISOString(),
  };
  const list = readJson("audio", []);
  list.unshift(item);
  writeJson("audio", list);
  res.status(201).json({ audio: item });
});

router.post("/clone", upload.single("sample"), (req, res) => {
  const { name, language = "English (US)" } = req.body || {};
  if (!name) return res.status(400).json({ error: "Voice name is required" });
  const voices = readJson("voices", []);
  const voice = {
    id: `v_clone_${uuid().slice(0, 6)}`,
    name: name.trim(),
    language,
    gender: "Custom",
    tag: "Cloned",
    cloned: true,
    samplePath: req.file ? `/storage/uploads/${req.file.filename}` : null,
  };
  voices.unshift(voice);
  writeJson("voices", voices);
  res.status(201).json({ voice });
});

export default router;
