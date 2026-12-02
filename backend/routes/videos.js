import { Router } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuid } from "uuid";
import { readJson, writeJson, STORAGE_DIR } from "../lib/jsonDb.js";
import { generateLocalSvgImage, renderLocalDemoVideo } from "../lib/mediaGen.js";

const router = Router();
const upload = multer({ dest: path.join(STORAGE_DIR, "uploads") });

router.get("/", (req, res) => {
  const videos = readJson("videos", []);
  videos.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ videos });
});

router.post("/generate", upload.single("referenceImage"), (req, res) => {
  const {
    mode = "TEXT_TO_VIDEO",
    prompt = "Animated hero running through glowing forest",
    aspectRatio = "16:9",
    resolution = "720p",
    duration = 5,
  } = req.body || {};

  const projectId = req.body?.projectId || "proj_101";
  const id = `vid_${uuid().slice(0, 8)}`;
  const dur = Math.min(120, Math.max(3, Number(duration) || 5));
  const previewUrl = generateLocalSvgImage(id, prompt, `${mode} (${resolution})`, aspectRatio, "VIDEO PREVIEW");
  const videoUrl = renderLocalDemoVideo(id, projectId, prompt, dur, aspectRatio);
  const item = {
    id,
    projectId,
    mode,
    prompt,
    aspectRatio,
    resolution,
    duration: dur,
    referenceImageUrl: req.file ? `/storage/uploads/${req.file.filename}` : null,
    previewUrl,
    videoUrl,
    status: "COMPLETED",
    createdAt: new Date().toISOString(),
  };

  const videos = readJson("videos", []);
  videos.unshift(item);
  writeJson("videos", videos);
  res.status(201).json({ video: item });
});

export default router;
