import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";
import { generateLocalSvgImage, generateLocalWavAudio, renderLocalDemoVideo } from "../lib/mediaGen.js";

const router = Router();

export const MCP_TOOLS = [
  {
    name: "get_user_profile",
    description: "Get the current Autodraft user profile, plan, credits, and YouTube channel status.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_projects",
    description: "List Autodraft projects (active or trashed).",
    inputSchema: {
      type: "object",
      properties: { trashed: { type: "boolean" }, type: { type: "string", enum: ["ALL", "IMAGE", "ANIMATION"] } },
    },
  },
  {
    name: "create_project",
    description: "Create a new Autodraft project and save it to local JSON.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string" },
        projectType: { type: "string", enum: ["IMAGE", "ANIMATION"] },
        model_id: { type: "number" },
        aspectRatio: { type: "string" },
      },
    },
  },
  {
    name: "trash_project",
    description: "Move a project to Trash or restore it.",
    inputSchema: {
      type: "object",
      required: ["projectId"],
      properties: { projectId: { type: "string" }, restore: { type: "boolean" } },
    },
  },
  {
    name: "generate_image",
    description: "Generate an AI image locally and attach it to a project.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        projectId: { type: "string" },
        prompt: { type: "string" },
        style: { type: "string" },
        aspectRatio: { type: "string" },
      },
    },
  },
  {
    name: "generate_speech",
    description: "Generate a local TTS WAV voiceover using an Autodraft voice.",
    inputSchema: {
      type: "object",
      required: ["text"],
      properties: { text: { type: "string" }, voiceId: { type: "string" } },
    },
  },
  {
    name: "generate_story",
    description: "Generate a full multi-chapter story with scenes and storyboard images.",
    inputSchema: {
      type: "object",
      required: ["title", "prompt"],
      properties: { title: { type: "string" }, prompt: { type: "string" }, style: { type: "string" }, chapters: { type: "number" } },
    },
  },
  {
    name: "generate_video_seo",
    description: "Generate optimized YouTube titles, description, tags, and thumbnail prompt.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: { title: { type: "string" }, description: { type: "string" }, category: { type: "string" }, language: { type: "string" } },
    },
  },
  {
    name: "list_templates",
    description: "List available Autodraft style model templates.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "generate_video",
    description: "Render a brand-new original 2D Cartoon MP4 video (e.g. 60-second 1-minute story) for a project using the Autodraft Cartoon Engine and save it to JSON.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        projectId: { type: "string" },
        title: { type: "string" },
        prompt: { type: "string" },
        duration: { type: "number", description: "Duration in seconds (default 60 for 1-minute demo)" },
        aspectRatio: { type: "string", enum: ["16:9", "9:16", "1:1"] },
        resolution: { type: "string", enum: ["720p", "1080p"] },
      },
    },
  },
  {
    name: "list_videos",
    description: "List all generated videos stored in local JSON.",
    inputSchema: { type: "object", properties: {} },
  },
];

export function executeMcpTool(name, args = {}) {
  switch (name) {
    case "get_user_profile": {
      const users = readJson("users", []);
      const u = users[0];
      if (!u) return { error: "No user found" };
      const { password: _, ...safe } = u;
      return safe;
    }
    case "list_projects": {
      let list = readJson("projects", []);
      list = list.filter((p) => (args.trashed ? p.trashed : !p.trashed));
      if (args.type && args.type !== "ALL") list = list.filter((p) => p.projectType === args.type);
      return { projects: list };
    }
    case "create_project": {
      const templates = readJson("templates", []);
      const tpl = templates.find((t) => String(t.id) === String(args.model_id || 1103)) || templates[0];
      const now = new Date().toISOString();
      const project = {
        id: `proj_${uuid().slice(0, 8)}`,
        name: args.name || "MCP Project",
        projectType: args.projectType === "ANIMATION" ? "ANIMATION" : "IMAGE",
        model_id: tpl?.id || 1103,
        modelName: tpl?.title || "Cartoon Studio V2",
        aspectRatio: args.aspectRatio || "16:9",
        trashed: false,
        shared: false,
        createdAt: now,
        updatedAt: now,
      };
      const projects = readJson("projects", []);
      projects.unshift(project);
      writeJson("projects", projects);
      return { project };
    }
    case "trash_project": {
      const projects = readJson("projects", []);
      const idx = projects.findIndex((p) => p.id === args.projectId);
      if (idx === -1) return { error: "Project not found" };
      projects[idx].trashed = !args.restore;
      projects[idx].updatedAt = new Date().toISOString();
      writeJson("projects", projects);
      return { project: projects[idx] };
    }
    case "generate_image": {
      const id = `gen_${uuid().slice(0, 8)}`;
      const style = args.style || "Cartoon Studio V2";
      const aspectRatio = args.aspectRatio || "16:9";
      const imageUrl = generateLocalSvgImage(id, args.prompt, style, aspectRatio, "MCP GENERATED");
      const item = {
        id,
        projectId: args.projectId || "proj_101",
        action: "TXT2IMG",
        prompt: args.prompt,
        style,
        aspectRatio,
        imageUrl,
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
      };
      const gens = readJson("generations", []);
      gens.unshift(item);
      writeJson("generations", gens);
      return { generation: item };
    }
    case "generate_speech": {
      const id = `aud_${uuid().slice(0, 8)}`;
      const audioUrl = generateLocalWavAudio(id, args.text, 280, 2.5);
      const item = {
        id,
        kind: "SPEECH",
        text: args.text,
        voiceId: args.voiceId || "v_arjun",
        voiceName: "Arjun (Storyteller)",
        language: "English (IN)",
        audioUrl,
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
      };
      const list = readJson("audio", []);
      list.unshift(item);
      writeJson("audio", list);
      return { audio: item };
    }
    case "generate_story": {
      const id = `st_${uuid().slice(0, 8)}`;
      const count = Math.min(6, Math.max(2, Number(args.chapters) || 3));
      const style = args.style || "Village Folklore";
      const scenes = Array.from({ length: count }, (_, i) => ({
        id: `sc_${i + 1}`,
        chapter: i + 1,
        heading: `Chapter ${i + 1}`,
        narration: `${args.prompt} — scene ${i + 1} narration.`,
        dialogue: `Hero: "Let's keep moving forward!"`,
        imageUrl: generateLocalSvgImage(`sb_${id}_${i + 1}`, `${args.title} Ch ${i + 1}`, style, "16:9", `SCENE ${i + 1}`),
        durationSec: 5,
      }));
      const story = {
        id,
        title: args.title,
        prompt: args.prompt,
        style,
        status: "COMPLETED",
        outline: scenes.map((s) => ({ chapter: s.chapter, heading: s.heading, summary: s.narration })),
        characters: [{ name: "Hero", role: "Protagonist", traits: "Brave" }],
        scenes,
        createdAt: new Date().toISOString(),
      };
      const stories = readJson("stories", []);
      stories.unshift(story);
      writeJson("stories", stories);
      return { story };
    }
    case "generate_video_seo": {
      const id = `seo_${uuid().slice(0, 8)}`;
      const report = {
        id,
        inputTitle: args.title,
        inputDescription: args.description || "",
        category: args.category || "Animation & Storytelling",
        language: args.language || "English",
        optimizedTitles: [`${args.title} | Animated Story`, `Watch ${args.title} Now!`],
        optimizedDescription: `${args.description || args.title}\n\n#AutodraftAI`,
        tags: [args.title.toLowerCase(), "animation", "autodraft ai"],
        hashtags: ["#Animation", "#AutodraftAI"],
        thumbnailPrompt: `Vibrant thumbnail for ${args.title}`,
        score: 94,
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
      };
      const list = readJson("seo", []);
      list.unshift(report);
      writeJson("seo", list);
      return { report };
    }
    case "list_templates":
      return { templates: readJson("templates", []) };
    case "generate_video": {
      const id = `vid_${uuid().slice(0, 8)}`;
      const dur = Math.min(120, Math.max(3, Number(args.duration) || 60));
      const aspectRatio = args.aspectRatio || "16:9";
      const resolution = args.resolution || "720p";
      const title = args.title || "Autodraft 1-Min Demo";
      const previewUrl = generateLocalSvgImage(id, args.prompt, `MCP VIDEO (${resolution})`, aspectRatio, `${dur}S DEMO`);
      const videoUrl = renderLocalDemoVideo(id, title, args.prompt, dur, aspectRatio);
      const item = {
        id,
        projectId: args.projectId || "proj_101",
        title,
        mode: "MCP_DEMO_VIDEO",
        prompt: args.prompt,
        aspectRatio,
        resolution,
        duration: dur,
        previewUrl,
        videoUrl,
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
      };
      const videos = readJson("videos", []);
      videos.unshift(item);
      writeJson("videos", videos);
      return { video: item };
    }
    case "list_videos":
      return { videos: readJson("videos", []) };
    default:
      return { error: `Unknown MCP tool: ${name}` };
  }
}

router.get("/tools", (req, res) => {
  res.json({ tools: MCP_TOOLS });
});

router.post("/call", (req, res) => {
  const { name, arguments: args = {} } = req.body || {};
  if (!name) return res.status(400).json({ error: "Tool name is required" });
  const result = executeMcpTool(name, args);
  res.json({ tool: name, result });
});

export default router;
