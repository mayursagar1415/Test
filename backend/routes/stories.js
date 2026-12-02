import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";
import { generateLocalSvgImage } from "../lib/mediaGen.js";

const router = Router();

router.get("/", (req, res) => {
  const stories = readJson("stories", []);
  stories.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ stories });
});

router.get("/:id", (req, res) => {
  const stories = readJson("stories", []);
  const story = stories.find((s) => s.id === req.params.id);
  if (!story) return res.status(404).json({ error: "Story not found" });
  res.json({ story });
});

router.post("/outline", (req, res) => {
  const { title = "Untitled Story", prompt = "A clever villager solves a mystery", style = "Village Folklore", chapters = 3 } = req.body || {};
  const id = `st_${uuid().slice(0, 8)}`;
  const count = Math.min(6, Math.max(2, Number(chapters) || 3));
  const outline = Array.from({ length: count }, (_, i) => ({
    chapter: i + 1,
    heading: i === 0 ? "The Spark" : i === count - 1 ? "The Resolution" : `Rising Action ${i}`,
    summary: `Chapter ${i + 1}: ${prompt} — key turning point and character development.`,
  }));

  const story = {
    id,
    title: title.trim() || "Untitled Story",
    prompt,
    style,
    status: "OUTLINE_READY",
    outline,
    characters: [
      { name: "Raju", role: "Protagonist", traits: "Curious, resourceful, kind" },
      { name: "Meera", role: "Ally", traits: "Wise, observant, brave" },
    ],
    scenes: [],
    createdAt: new Date().toISOString(),
  };

  const stories = readJson("stories", []);
  stories.unshift(story);
  writeJson("stories", stories);
  res.status(201).json({ story });
});

router.post("/:id/compose", (req, res) => {
  const stories = readJson("stories", []);
  const idx = stories.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Story not found" });

  const story = stories[idx];
  const outline = req.body?.outline || story.outline || [];
  story.outline = outline;
  story.scenes = outline.map((ch, i) => {
    const imgId = `sb_${story.id}_${i + 1}`;
    return {
      id: `sc_${i + 1}`,
      chapter: ch.chapter,
      heading: ch.heading,
      narration: `${ch.summary} Warm sunlight spills across the scene as the journey unfolds.`,
      dialogue: i % 2 === 0 ? `Raju: "Look closely — every clue matters!"` : `Meera: "Together we can solve this before sunset."`,
      imageUrl: generateLocalSvgImage(imgId, ch.heading + ": " + ch.summary, story.style, "16:9", `SCENE ${i + 1}`),
      durationSec: 5,
    };
  });
  story.status = "COMPLETED";
  story.updatedAt = new Date().toISOString();
  writeJson("stories", stories);
  res.json({ story });
});

export default router;
