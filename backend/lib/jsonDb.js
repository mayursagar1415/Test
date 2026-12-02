import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, "../data");
export const STORAGE_DIR = path.resolve(__dirname, "../storage");

export function ensureDirs() {
  for (const dir of [
    DATA_DIR,
    STORAGE_DIR,
    path.join(STORAGE_DIR, "images"),
    path.join(STORAGE_DIR, "audio"),
    path.join(STORAGE_DIR, "videos"),
    path.join(STORAGE_DIR, "uploads"),
    path.join(STORAGE_DIR, "models"),
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function readJson(name, fallback = []) {
  ensureDirs();
  const filePath = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
    return fallback;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch {
    return fallback;
  }
}

export function writeJson(name, data) {
  ensureDirs();
  const filePath = path.join(DATA_DIR, `${name}.json`);
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpPath, filePath);
  return data;
}

export function seedDatabase() {
  ensureDirs();

  // Users
  readJson("users", [
    {
      id: "usr_mayur_01",
      email: "mayursagar1415@gmail.com",
      password: "MAYURsa@490",
      name: "Mayur Sagar",
      plan: "PRO",
      credits: 2450,
      maxCredits: 3000,
      referral_code: "MAYURAD490",
      youtubeChannel: {
        connected: true,
        channelId: "UC_autodraft_creator",
        channelName: "Mayur Animation Studio",
        subscribers: 14200,
      },
      createdAt: "2026-01-15T10:00:00.000Z",
    },
  ]);

  // Style Model Templates (matches /autodraft-crecoai/model/templates with local downloaded thumbnails)
  const defaultTemplates = [
    {
      id: 1103,
      title: "Cartoon Studio V2",
      type: "ANIMATION",
      description: "Vibrant 2D cartoon animation style with clean outlines and expressive characters.",
      base_model_style: "cartoon-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1103.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#4285F4",
    },
    {
      id: 1104,
      title: "Anime Fantasy",
      type: "IMAGE",
      description: "High-detail Japanese anime cel-shading with dramatic lighting.",
      base_model_style: "coco-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1104.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#A855F7",
    },
    {
      id: 1105,
      title: "Webtoon Pro",
      type: "ANIMATION",
      description: "Modern Korean webtoon & manhwa linework and dynamic panels.",
      base_model_style: "webtoon-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1105.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#EC4899",
    },
    {
      id: 1106,
      title: "Kids Storyteller",
      type: "ANIMATION",
      description: "Warm, friendly children's storybook & rhyme illustration style.",
      base_model_style: "kids-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1106.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#57B557",
    },
    {
      id: 1107,
      title: "Village Folklore",
      type: "ANIMATION",
      description: "Rich Indian & rural village storytelling scenery and characters.",
      base_model_style: "village-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1107.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#F59E0B",
    },
    {
      id: 1109,
      title: "Dark Thriller",
      type: "IMAGE",
      description: "Moody suspense noir lighting for mystery & horror stories.",
      base_model_style: "thriller-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1109.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#E56161",
    },
    {
      id: 1114,
      title: "Digital Painting",
      type: "IMAGE",
      description: "Lush painterly brushstrokes for concept art and backgrounds.",
      base_model_style: "painting-lora-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1114.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#06B6D4",
    },
    {
      id: 1123,
      title: "Semi-Realistic 3D",
      type: "IMAGE",
      description: "Stylized 3D cinematic look for ads, thumbnails, and characters.",
      base_model_style: "semi-realistic-v2",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1123.png",
      state: "ACTIVE",
      auto_optimise: true,
      accent: "#DDEF93",
    },
  ];
  writeJson("templates", defaultTemplates);

  // Projects
  readJson("projects", [
    {
      id: "proj_101",
      name: "Village Moral Story Ep 1",
      projectType: "ANIMATION",
      model_id: 1107,
      modelName: "Village Folklore",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1107.png",
      aspectRatio: "16:9",
      trashed: false,
      shared: false,
      createdAt: "2026-11-28T09:15:00.000Z",
      updatedAt: "2026-12-01T14:20:00.000Z",
    },
    {
      id: "proj_102",
      name: "Cyberpunk Webtoon Trailer",
      projectType: "IMAGE",
      model_id: 1105,
      modelName: "Webtoon Pro",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1105.png",
      aspectRatio: "9:16",
      trashed: false,
      shared: true,
      createdAt: "2026-11-25T16:40:00.000Z",
      updatedAt: "2026-11-30T11:05:00.000Z",
    },
    {
      id: "proj_103",
      name: "Kids Rhymes - Jungle Friends",
      projectType: "ANIMATION",
      model_id: 1106,
      modelName: "Kids Storyteller",
      thumbnail: "/storage/assets/thumbnails/lora-styles/1106.png",
      aspectRatio: "16:9",
      trashed: false,
      shared: false,
      createdAt: "2026-11-20T08:00:00.000Z",
      updatedAt: "2026-11-29T18:30:00.000Z",
    },
  ]);

  // Voices
  readJson("voices", [
    { id: "v_arjun", name: "Arjun (Storyteller)", language: "English (IN)", gender: "Male", tag: "Built-in", cloned: false },
    { id: "v_ananya", name: "Ananya (Warm Narrator)", language: "Hindi", gender: "Female", tag: "Built-in", cloned: false },
    { id: "v_leo", name: "Leo (Cartoon Hero)", language: "English (US)", gender: "Male", tag: "Built-in", cloned: false },
    { id: "v_maya", name: "Maya (Kids & Rhymes)", language: "English (US)", gender: "Female", tag: "Built-in", cloned: false },
    { id: "v_vikram", name: "Vikram (Thriller Deep)", language: "English (IN)", gender: "Male", tag: "Custom", cloned: false },
  ]);

  // Plans
  readJson("plans", {
    MONTHLY: [
      { id: "plan_free", name: "Free", priceINR: 0, priceUSD: 0, credits: 100, features: ["100 Monthly Credits", "Standard Image Gen", "Watermarked Exports"] },
      { id: "plan_base", name: "Base", priceINR: 799, priceUSD: 12, credits: 1000, features: ["1,000 Monthly Credits", "No Watermark", "Voice Cloning (2 voices)", "Commercial License"] },
      { id: "plan_pro", name: "Pro", priceINR: 1999, priceUSD: 29, credits: 3000, features: ["3,000 Monthly Credits", "Priority GPU Queue", "Custom AI Model Training", "Unlimited Storyboards", "MCP Agent Access"] },
    ],
    YEARLY: [
      { id: "plan_base_yr", name: "Base Yearly", priceINR: 7990, priceUSD: 119, credits: 12000, features: ["12,000 Yearly Credits", "2 Months Free", "Voice Cloning", "Commercial License"] },
      { id: "plan_pro_yr", name: "Pro Yearly", priceINR: 19990, priceUSD: 289, credits: 36000, features: ["36,000 Yearly Credits", "2 Months Free", "Custom AI Training", "Priority Queue", "MCP Agent Access"] },
    ],
  });

  // Invoices
  readJson("invoices", [
    { id: "inv_9001", date: "2026-11-01", plan: "Pro Monthly", amount: "₹1,999", status: "PAID" },
    { id: "inv_8942", date: "2026-10-01", plan: "Pro Monthly", amount: "₹1,999", status: "PAID" },
  ]);

  // Initialize empty collections if missing
  readJson("generations", []);
  readJson("audio", []);
  readJson("videos", []);
  readJson("stories", []);
  readJson("seo", []);
  readJson("custom_models", [
    {
      id: "cm_1",
      name: "Raju Character V1",
      styleType: "CARTOON",
      status: "ACTIVE",
      trainingImages: 12,
      createdAt: "2026-11-18T12:00:00.000Z",
    },
  ]);
  readJson("payouts", [
    {
      id: "pay_1",
      amount: 1500,
      currency: "INR",
      method: "UPI",
      destination: "mayur@upi",
      status: "PAID",
      createdAt: "2026-11-10T10:00:00.000Z",
    },
  ]);
  readJson("tickets", []);
  readJson("canvases", {});
  readJson("chat_history", []);
}
