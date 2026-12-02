import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";

const router = Router();

router.get("/", (req, res) => {
  const { trashed, type, q } = req.query;
  let projects = readJson("projects", []);
  if (trashed === "true") {
    projects = projects.filter((p) => p.trashed);
  } else {
    projects = projects.filter((p) => !p.trashed);
  }
  if (type && type !== "ALL") {
    projects = projects.filter((p) => p.projectType === type);
  }
  if (q) {
    const query = String(q).toLowerCase();
    projects = projects.filter((p) => p.name.toLowerCase().includes(query));
  }
  projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json({ projects });
});

router.get("/:id", (req, res) => {
  const projects = readJson("projects", []);
  const project = projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  res.json({ project });
});

router.post("/", (req, res) => {
  const { name, projectType = "IMAGE", model_id = 1103, aspectRatio = "16:9" } = req.body || {};
  const templates = readJson("templates", []);
  const tpl = templates.find((t) => String(t.id) === String(model_id)) || templates[0];
  const now = new Date().toISOString();
  const project = {
    id: `proj_${uuid().slice(0, 8)}`,
    name: name?.trim() || "Untitled Project",
    projectType: projectType === "ANIMATION" ? "ANIMATION" : "IMAGE",
    model_id: tpl ? tpl.id : Number(model_id),
    modelName: tpl ? tpl.title : "Cartoon Studio V2",
    thumbnail: tpl ? tpl.thumbnail : "/storage/assets/thumbnails/lora-styles/1103.png",
    aspectRatio,
    trashed: false,
    shared: false,
    createdAt: now,
    updatedAt: now,
  };
  const projects = readJson("projects", []);
  projects.unshift(project);
  writeJson("projects", projects);
  res.status(201).json({ project });
});

router.patch("/:id", (req, res) => {
  const projects = readJson("projects", []);
  const idx = projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Project not found" });
  const { name, shared, aspectRatio, model_id } = req.body || {};
  if (name !== undefined) projects[idx].name = String(name).trim() || projects[idx].name;
  if (shared !== undefined) projects[idx].shared = Boolean(shared);
  if (aspectRatio !== undefined) projects[idx].aspectRatio = aspectRatio;
  if (model_id !== undefined) projects[idx].model_id = model_id;
  projects[idx].updatedAt = new Date().toISOString();
  writeJson("projects", projects);
  res.json({ project: projects[idx] });
});

router.post("/:id/duplicate", (req, res) => {
  const projects = readJson("projects", []);
  const src = projects.find((p) => p.id === req.params.id);
  if (!src) return res.status(404).json({ error: "Project not found" });
  const now = new Date().toISOString();
  const copy = {
    ...src,
    id: `proj_${uuid().slice(0, 8)}`,
    name: `${src.name} (Copy)`,
    createdAt: now,
    updatedAt: now,
  };
  projects.unshift(copy);
  writeJson("projects", projects);
  res.status(201).json({ project: copy });
});

router.post("/:id/trash", (req, res) => {
  const projects = readJson("projects", []);
  const idx = projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Project not found" });
  projects[idx].trashed = true;
  projects[idx].updatedAt = new Date().toISOString();
  writeJson("projects", projects);
  res.json({ project: projects[idx] });
});

router.post("/:id/restore", (req, res) => {
  const projects = readJson("projects", []);
  const idx = projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Project not found" });
  projects[idx].trashed = false;
  projects[idx].updatedAt = new Date().toISOString();
  writeJson("projects", projects);
  res.json({ project: projects[idx] });
});

router.delete("/:id", (req, res) => {
  const projects = readJson("projects", []);
  const filtered = projects.filter((p) => p.id !== req.params.id);
  if (filtered.length === projects.length) return res.status(404).json({ error: "Project not found" });
  writeJson("projects", filtered);
  res.json({ deleted: true, id: req.params.id });
});

export default router;
