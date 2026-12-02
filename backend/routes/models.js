import { Router } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuid } from "uuid";
import { readJson, writeJson, STORAGE_DIR } from "../lib/jsonDb.js";

const router = Router();
const upload = multer({ dest: path.join(STORAGE_DIR, "models") });

router.get("/templates", (req, res) => {
  res.json({ templates: readJson("templates", []) });
});

router.get("/custom", (req, res) => {
  const models = readJson("custom_models", []);
  models.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ models });
});

router.post("/custom/train", upload.array("images", 12), (req, res) => {
  const { name, styleType = "REALISTIC" } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: "Model name is required" });

  const model = {
    id: `cm_${uuid().slice(0, 8)}`,
    name: name.trim(),
    styleType,
    status: "ACTIVE",
    trainingImages: req.files?.length || 5,
    files: (req.files || []).map((f) => `/storage/models/${f.filename}`),
    createdAt: new Date().toISOString(),
  };
  const models = readJson("custom_models", []);
  models.unshift(model);
  writeJson("custom_models", models);
  res.status(201).json({ model });
});

export default router;
