"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";

const CHARACTER_SKINS = [
  { name: "Hero Boy", src: "/storage/assets/canvas-animations/skin/thumbnails/rn0.png" },
  { name: "Adventurer", src: "/storage/assets/canvas-animations/skin/thumbnails/rn1.png" },
  { name: "Anime Girl", src: "/storage/assets/canvas-animations/skin/thumbnails/rn3.webp" },
  { name: "Webtoon Hero", src: "/storage/assets/canvas-animations/skin/thumbnails/rn4.webp" },
  { name: "Villager", src: "/storage/assets/canvas-animations/skin/thumbnails/rn5.png" },
  { name: "Kids Mascot", src: "/storage/assets/canvas-animations/skin/thumbnails/rn6.png" },
  { name: "Detective", src: "/storage/assets/canvas-animations/skin/thumbnails/rn7.png" },
  { name: "Storyteller", src: "/storage/assets/canvas-animations/skin/thumbnails/rn8.png" },
];

const EDIT_TOOLS = [
  { name: "Background Removal", desc: "Remove backgrounds in 1 click", src: "/storage/assets/canvas-animations/image-edit/bg-remove.png" },
  { name: "Day to Night", desc: "Transform scene lighting", src: "/storage/assets/canvas-animations/image-edit/day-night1.png" },
  { name: "4K Creative Upscale", desc: "Enhance resolution & crispness", src: "/storage/assets/canvas-animations/image-edit/upscale.png" },
];

export function ImagesTab() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [generations, setGenerations] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/api/models/templates").then((d) => setTemplates(d.templates || [])).catch(() => {});
    apiFetch("/api/projects").then((d) => setProjects(d.projects || [])).catch(() => {});
    apiFetch("/api/generations?limit=12").then((d) => setGenerations(d.generations || [])).catch(() => {});
  }, []);

  const defaultProjectId = projects[0]?.id || "proj_101";

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">AI Image Models & Consistent Styles</h2>
          <p className="text-xs text-white/55 mt-1">Select a LoRA style model, character skin, or AI edit tool.</p>
        </div>
        <Link
          href={`/generation/${defaultProjectId}`}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-xs font-bold text-white"
        >
          <Sparkles className="w-4 h-4" /> Open Image Studio
        </Link>
      </div>

      {/* Style Models with real LoRA thumbnails */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {templates.map((t) => (
          <div key={t.id} className="rounded-2xl bg-[#1C1F22] border border-white/10 overflow-hidden flex flex-col justify-between">
            <div className="relative h-36 bg-[#131517]">
              <img
                src={t.thumbnail || `/storage/assets/thumbnails/lora-styles/${t.id}.png`}
                alt={t.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-bold bg-black/75 text-white">
                {t.type}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-sm">{t.title}</h3>
                <p className="text-xs text-white/55 mt-1">{t.description}</p>
              </div>
              <Link
                href={`/generation/${defaultProjectId}?style=${encodeURIComponent(t.title)}`}
                className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#303031] hover:bg-[#4285F4] text-xs font-semibold text-white transition-colors"
              >
                Use Style <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Character Skins */}
      <section>
        <h3 className="text-sm font-bold uppercase tracking-wider text-white/50 mb-3">Character Skins & Presets</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {CHARACTER_SKINS.map((c) => (
            <Link
              key={c.name}
              href={`/generation/${defaultProjectId}`}
              className="rounded-xl bg-[#1C1F22] border border-white/10 p-2 text-center hover:border-[#4285F4] transition-colors"
            >
              <img src={c.src} alt={c.name} className="w-full h-20 object-contain rounded-lg bg-[#131517]" />
              <div className="text-[11px] font-semibold text-white mt-1.5 truncate">{c.name}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* AI Image Edit Tools */}
      <section>
        <h3 className="text-sm font-bold uppercase tracking-wider text-white/50 mb-3">AI Image Edit Tools</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {EDIT_TOOLS.map((tool) => (
            <Link
              key={tool.name}
              href={`/generation/${defaultProjectId}`}
              className="rounded-2xl bg-[#1C1F22] border border-white/10 p-4 flex items-center gap-4 hover:border-[#4285F4] transition-colors"
            >
              <img src={tool.src} alt={tool.name} className="w-16 h-16 rounded-xl object-cover bg-[#131517]" />
              <div>
                <div className="font-bold text-sm text-white">{tool.name}</div>
                <div className="text-xs text-white/55 mt-0.5">{tool.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-white/50 mb-3">Generated Gallery</h3>
        {generations.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#1C1F22] border border-white/10 text-center text-xs text-white/50">
            No images generated yet. Open the Image Studio to generate your first scene!
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {generations.map((g) => (
              <div key={g.id} className="rounded-2xl overflow-hidden bg-[#1C1F22] border border-white/10">
                <img src={g.imageUrl} alt={g.prompt} className="w-full h-40 object-cover" />
                <div className="p-3">
                  <div className="text-xs font-semibold text-white truncate">{g.prompt}</div>
                  <div className="text-[10px] text-white/45 mt-1">{g.style} • {g.action}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
