import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";

const router = Router();

router.get("/options", (req, res) => {
  res.json({
    categories: ["Animation & Storytelling", "Kids & Education", "Tech & AI", "Gaming", "Entertainment", "Shorts & Reels"],
    languages: ["English", "Hindi", "Spanish", "Japanese", "Korean"],
  });
});

router.get("/", (req, res) => {
  const seo = readJson("seo", []);
  seo.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ reports: seo });
});

router.post("/generate", (req, res) => {
  const { title = "", description = "", category = "Animation & Storytelling", language = "English" } = req.body || {};
  if (!title.trim()) return res.status(400).json({ error: "Title is required" });

  const id = `seo_${uuid().slice(0, 8)}`;
  const cleanTitle = title.trim();
  const report = {
    id,
    inputTitle: cleanTitle,
    inputDescription: description,
    category,
    language,
    optimizedTitles: [
      `${cleanTitle} | Full Animated Story (${language})`,
      `Why Everyone Loves ${cleanTitle} — Watch Now!`,
      `${cleanTitle} • Moral Story & 2D Animation`,
    ],
    optimizedDescription: `${description || cleanTitle}\n\nCreated with Autodraft AI Animation Studio.\n\nChapters:\n00:00 Intro\n00:35 Main Story\n02:10 Moral & Ending\n\nSubscribe for more ${category} videos!`,
    tags: [
      cleanTitle.toLowerCase(),
      category.toLowerCase(),
      "2d animation",
      "ai animation",
      "autodraft ai",
      `${language.toLowerCase()} story`,
      "cartoon story",
    ],
    hashtags: ["#Animation", "#AutodraftAI", "#Storytelling", "#YouTubeAnimation"],
    thumbnailPrompt: `Vibrant YouTube thumbnail for "${cleanTitle}", expressive character close-up, bold rim lighting, high contrast, 16:9`,
    score: 92,
    status: "COMPLETED",
    createdAt: new Date().toISOString(),
  };

  const list = readJson("seo", []);
  list.unshift(report);
  writeJson("seo", list);
  res.status(201).json({ report });
});

export default router;
