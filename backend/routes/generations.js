import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";
import { generateLocalSvgImage } from "../lib/mediaGen.js";

const router = Router();

function deductCredits(amount) {
  const users = readJson("users", []);
  if (users[0]) {
    users[0].credits = Math.max(0, (users[0].credits ?? 0) - amount);
    writeJson("users", users);
    return users[0].credits;
  }
  return 0;
}

router.get("/", (req, res) => {
  const { projectId, limit = 50 } = req.query;
  let gens = readJson("generations", []);
  if (projectId) gens = gens.filter((g) => g.projectId === projectId);
  gens.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ generations: gens.slice(0, Number(limit)) });
});

router.post("/generate", (req, res) => {
  const {
    projectId = "proj_101",
    prompt = "A vibrant cartoon scene",
    negativePrompt = "",
    style = "Cartoon Studio V2",
    aspectRatio = "16:9",
    count = 2,
    autoOptimise = false,
  } = req.body || {};

  const finalPrompt = autoOptimise
    ? `${prompt}, ultra-detailed, consistent line art, cinematic lighting, vibrant palette`
    : prompt;

  const num = Math.min(4, Math.max(1, Number(count) || 2));
  const items = [];
  const generations = readJson("generations", []);

  for (let i = 0; i < num; i++) {
    const id = `gen_${uuid().slice(0, 8)}`;
    const imageUrl = generateLocalSvgImage(id, `${finalPrompt} #${i + 1}`, style, aspectRatio, "AUTODRAFT AI");
    const item = {
      id,
      projectId,
      action: "TXT2IMG",
      prompt: finalPrompt,
      negativePrompt,
      style,
      aspectRatio,
      imageUrl,
      status: "COMPLETED",
      createdAt: new Date().toISOString(),
    };
    items.push(item);
    generations.unshift(item);
  }

  writeJson("generations", generations);
  const remainingCredits = deductCredits(num * 5);
  res.status(201).json({ generations: items, remainingCredits });
});

router.post("/edit", (req, res) => {
  const { generationId, action = "upscaleImage", prompt = "", projectId = "proj_101" } = req.body || {};
  const generations = readJson("generations", []);
  const src = generations.find((g) => g.id === generationId);
  const id = `gen_${uuid().slice(0, 8)}`;
  const labelMap = {
    removebg: "BG REMOVED",
    replace_bg: "NEW BG",
    upscaleImage: "4K UPSCALED",
    tileUpscale: "TILE UPSCALED",
    inpaint: "INPAINTED",
    outpaint: "OUTPAINTED",
    objectRemove: "AI ERASER",
    lineart: "LINEART",
    dayToNight: "DAY TO NIGHT",
    img2img: "IMG2IMG",
  };
  const badge = labelMap[action] || action.toUpperCase();
  const basePrompt = prompt || src?.prompt || "Edited artwork";
  const imageUrl = generateLocalSvgImage(
    id,
    basePrompt,
    src?.style || "Cartoon Studio V2",
    src?.aspectRatio || "16:9",
    badge
  );
  const item = {
    id,
    projectId: src?.projectId || projectId,
    action,
    prompt: basePrompt,
    style: src?.style || "Cartoon Studio V2",
    aspectRatio: src?.aspectRatio || "16:9",
    imageUrl,
    parentId: generationId || null,
    status: "COMPLETED",
    createdAt: new Date().toISOString(),
  };
  generations.unshift(item);
  writeJson("generations", generations);
  const remainingCredits = deductCredits(4);
  res.status(201).json({ generation: item, remainingCredits });
});

router.post("/optimise-prompt", (req, res) => {
  const { prompt = "" } = req.body || {};
  const base = prompt.trim() || "A young hero standing in a magical forest";
  res.json({
    optimisedPrompt: `${base}, expressive 2D animation keyframe, clean vector linework, dynamic rim lighting, rich atmospheric depth, studio quality`,
  });
});

// Canvas state persistence per project
router.get("/canvas/:projectId", (req, res) => {
  const canvases = readJson("canvases", {});
  const canvas = canvases[req.params.projectId] || {
    projectId: req.params.projectId,
    backgroundColor: "#131416",
    width: 1280,
    height: 720,
    brightness: 100,
    contrast: 100,
    blur: 0,
    layers: [
      { id: "layer_1", type: "text", text: "Autodraft Canvas", x: 120, y: 140, fontSize: 44, color: "#FFFFFF", bold: true },
    ],
  };
  res.json({ canvas });
});

router.put("/canvas/:projectId", (req, res) => {
  const canvases = readJson("canvases", {});
  canvases[req.params.projectId] = {
    ...req.body,
    projectId: req.params.projectId,
    updatedAt: new Date().toISOString(),
  };
  writeJson("canvases", canvases);
  res.json({ canvas: canvases[req.params.projectId] });
});

router.get("/poses", (req, res) => {
  res.json({ poses: readJson("poses", []) });
});

router.post("/poses", (req, res) => {
  const { name = "Custom Pose", mannequin = "Male", joints = {} } = req.body || {};
  const poses = readJson("poses", []);
  const pose = { id: `pose_${uuid().slice(0, 6)}`, name, mannequin, joints, createdAt: new Date().toISOString() };
  poses.unshift(pose);
  writeJson("poses", poses);
  res.status(201).json({ pose });
});

export default router;
