"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Wand2,
  Download,
  Layers,
  Paintbrush,
  PersonStanding,
  Sliders,
  ImagePlus,
  History,
  RefreshCw,
  Zap,
  Eraser,
  Maximize2,
  SunMoon,
  Scissors,
  Upload,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type EditorMode = "TXT2IMG" | "IMG2IMG" | "AI_PAINT" | "POSE" | "AI_EDIT" | "HISTORY";

const PROMPT_TAGS = ["2D Cartoon", "Ghibli", "Cinematic Lighting", "Clean Ink Line", "Vibrant Colors", "Village Background"];

const POSE_PRESETS: Record<string, Record<string, [number, number]>> = {
  Standing: {
    head: [220, 75],
    neck: [220, 110],
    lShoulder: [185, 125],
    lElbow: [165, 175],
    lWrist: [160, 225],
    rShoulder: [255, 125],
    rElbow: [275, 175],
    rWrist: [280, 225],
    hip: [220, 210],
    lKnee: [195, 280],
    lAnkle: [190, 350],
    rKnee: [245, 280],
    rAnkle: [250, 350],
  },
  Dancing: {
    head: [225, 70],
    neck: [220, 105],
    lShoulder: [185, 120],
    lElbow: [140, 95],
    lWrist: [120, 55],
    rShoulder: [255, 120],
    rElbow: [295, 155],
    rWrist: [330, 120],
    hip: [220, 205],
    lKnee: [180, 270],
    lAnkle: [155, 340],
    rKnee: [260, 265],
    rAnkle: [285, 335],
  },
  Karate: {
    head: [215, 80],
    neck: [215, 115],
    lShoulder: [180, 130],
    lElbow: [150, 165],
    lWrist: [190, 145],
    rShoulder: [250, 130],
    rElbow: [305, 130],
    rWrist: [355, 125],
    hip: [215, 215],
    lKnee: [170, 275],
    lAnkle: [150, 345],
    rKnee: [275, 265],
    rAnkle: [315, 330],
  },
  Sitting: {
    head: [210, 95],
    neck: [210, 130],
    lShoulder: [175, 145],
    lElbow: [160, 195],
    lWrist: [185, 230],
    rShoulder: [245, 145],
    rElbow: [265, 195],
    rWrist: [245, 230],
    hip: [210, 230],
    lKnee: [265, 235],
    lAnkle: [270, 320],
    rKnee: [285, 240],
    rAnkle: [290, 325],
  },
};

const EDIT_TOOLS = [
  { id: "removebg", label: "Remove BG", desc: "1-click transparent cutout", thumb: "/storage/assets/canvas-animations/image-edit/bg-remove.png", icon: Scissors },
  { id: "replace_bg", label: "Replace Background", desc: "Swap scene background", thumb: "/storage/assets/canvas-animations/image-edit/bg-remove.png", icon: ImagePlus },
  { id: "upscaleImage", label: "Creative Upscale", desc: "4K detail enhancement", thumb: "/storage/assets/canvas-animations/image-edit/upscale.png", icon: Maximize2 },
  { id: "dayToNight", label: "Day to Night", desc: "Transform scene lighting", thumb: "/storage/assets/canvas-animations/image-edit/day-night1.png", icon: SunMoon },
  { id: "objectRemove", label: "AI Eraser", desc: "Remove unwanted objects", thumb: "/storage/assets/canvas-animations/image-edit/upscale.png", icon: Eraser },
  { id: "outpaint", label: "Extend Object", desc: "Outpaint scene borders", thumb: "/storage/assets/canvas-animations/image-edit/day-night1.png", icon: Maximize2 },
  { id: "lineart", label: "Lineart / Sketch", desc: "Extract clean ink lines", thumb: "/storage/assets/canvas-animations/image-edit/bg-remove.png", icon: Paintbrush },
];

export default function GenerationStudioPage() {
  const { id } = useParams<{ id: string }>();
  const [mode, setMode] = useState<EditorMode>("TXT2IMG");
  const [project, setProject] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [generations, setGenerations] = useState<any[]>([]);
  const [selectedGen, setSelectedGen] = useState<any>(null);
  const [user, setUser] = useState<any>(null);

  const [prompt, setPrompt] = useState("A brave young hero standing in a sunlit cartoon village, expressive pose");
  const [negativePrompt, setNegativePrompt] = useState("blurry, distorted, low quality, extra limbs");
  const [style, setStyle] = useState("Cartoon Studio V2");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [count, setCount] = useState(2);
  const [seed, setSeed] = useState(42081);
  const [strength, setStrength] = useState(75);
  const [quality, setQuality] = useState<"Low" | "Medium" | "High">("High");
  const [autoOptimise, setAutoOptimise] = useState(true);
  const [loading, setLoading] = useState(false);

  // Img2Img upload
  const [refPreview, setRefPreview] = useState<string | null>(null);

  // AI Paint canvas
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [brushSize, setBrushSize] = useState(24);
  const [isDrawing, setIsDrawing] = useState(false);

  // Pose Maker
  const [mannequin, setMannequin] = useState<"Male" | "Female" | "Child">("Male");
  const [poseName, setPoseName] = useState("Standing");
  const [joints, setJoints] = useState<Record<string, [number, number]>>(POSE_PRESETS.Standing);
  const [dragJoint, setDragJoint] = useState<string | null>(null);
  const [poseSavedMsg, setPoseSavedMsg] = useState("");

  const load = async () => {
    const [p, g, t, u] = await Promise.all([
      apiFetch(`/api/projects/${id}`).catch(() => ({ project: null })),
      apiFetch(`/api/generations?projectId=${id}`),
      apiFetch("/api/models/templates").catch(() => ({ templates: [] })),
      apiFetch("/api/auth/me").catch(() => ({ user: null })),
    ]);
    if (p.project) {
      setProject(p.project);
      setStyle(p.project.modelName || "Cartoon Studio V2");
      setAspectRatio(p.project.aspectRatio || "16:9");
    }
    const list = g.generations || [];
    setGenerations(list);
    if (list.length > 0 && !selectedGen) setSelectedGen(list[0]);
    setTemplates(t.templates || []);
    if (u.user) setUser(u.user);
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleOptimise = async () => {
    const res = await apiFetch("/api/generations/optimise-prompt", {
      method: "POST",
      body: JSON.stringify({ prompt }),
    });
    if (res.optimisedPrompt) setPrompt(res.optimisedPrompt);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch("/api/generations/generate", {
        method: "POST",
        body: JSON.stringify({
          projectId: id,
          prompt: mode === "POSE" ? `${prompt} [Pose: ${poseName}, ${mannequin}]` : prompt,
          negativePrompt,
          style,
          aspectRatio,
          count,
          autoOptimise,
        }),
      });
      await load();
      if (res.generations?.[0]) setSelectedGen(res.generations[0]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (action: string, customPrompt?: string) => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/generations/edit", {
        method: "POST",
        body: JSON.stringify({
          generationId: selectedGen?.id,
          action,
          prompt: customPrompt || prompt,
          projectId: id,
        }),
      });
      await load();
      if (res.generation) setSelectedGen(res.generation);
    } finally {
      setLoading(false);
    }
  };

  // AI Paint drawing handlers
  const drawMaskPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "rgba(66, 133, 244, 0.55)";
    ctx.beginPath();
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const clearPaintMask = () => {
    const canvas = paintCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const savePose = async () => {
    await apiFetch("/api/generations/poses", {
      method: "POST",
      body: JSON.stringify({ name: `${poseName} (${mannequin})`, mannequin, joints }),
    });
    setPoseSavedMsg("Pose saved to JSON!");
    setTimeout(() => setPoseSavedMsg(""), 2000);
  };

  const BONES: [string, string][] = [
    ["head", "neck"],
    ["neck", "lShoulder"],
    ["lShoulder", "lElbow"],
    ["lElbow", "lWrist"],
    ["neck", "rShoulder"],
    ["rShoulder", "rElbow"],
    ["rElbow", "rWrist"],
    ["neck", "hip"],
    ["hip", "lKnee"],
    ["lKnee", "lAnkle"],
    ["hip", "rKnee"],
    ["rKnee", "rAnkle"],
  ];

  const navModes: { key: EditorMode; label: string; icon: any }[] = [
    { key: "TXT2IMG", label: "Text to Image", icon: Wand2 },
    { key: "IMG2IMG", label: "Image to Image", icon: ImagePlus },
    { key: "AI_PAINT", label: "AI Paint", icon: Paintbrush },
    { key: "POSE", label: "Pose Maker", icon: PersonStanding },
    { key: "AI_EDIT", label: "AI Edit", icon: Sliders },
    { key: "HISTORY", label: "My Generations", icon: History },
  ];

  return (
    <div className="h-screen bg-[#131517] text-white flex flex-col overflow-hidden">
      {/* Top Editor Header */}
      <header className="h-14 shrink-0 bg-[#1A1B1E] border-b border-white/10 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/home?tab=projects" className="p-2 rounded-lg bg-[#232426] hover:bg-[#303031]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <img src="/storage/assets/watermarkLogo/Autodraft.png" alt="Autodraft" className="h-6 w-auto hidden sm:block" />
          <div className="h-5 w-px bg-white/10 hidden sm:block" />
          <div>
            <div className="font-bold text-sm">{project?.name || `Project ${id}`}</div>
            <div className="text-[11px] text-white/50">{style} • {aspectRatio}</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#232426] border border-white/10 text-xs">
            <Zap className="w-3.5 h-3.5 text-[#DDEF93]" />
            <span className="font-bold">{user?.credits ?? 2450}</span>
            <span className="text-white/50">credits</span>
          </div>
          <Link
            href={`/canvas/${id}`}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4285F4] hover:bg-[#4285F4]/90 text-xs font-semibold text-white"
          >
            <Layers className="w-3.5 h-3.5" /> Move to Canvas
          </Link>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Left Mode Rail */}
        <aside className="w-20 shrink-0 bg-[#16181A] border-r border-white/10 py-3 px-1.5 flex flex-col gap-1.5">
          {navModes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.key;
            return (
              <button
                key={m.key}
                onClick={() => setMode(m.key)}
                className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl text-[10px] font-semibold gap-1 transition-colors cursor-pointer ${
                  active ? "bg-[#4285F4]/20 text-[#4285F4] border border-[#4285F4]/40" : "text-white/60 hover:bg-[#232426] hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-center leading-tight">{m.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Left Controls / Inspector */}
        <aside className="w-80 shrink-0 bg-[#1A1B1E] border-r border-white/10 overflow-y-auto p-4 space-y-4">
          {/* Style Model Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-white/50 block mb-2">Consistent Style Model</label>
            <div className="grid grid-cols-2 gap-2">
              {templates.slice(0, 6).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStyle(t.title)}
                  className={`rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                    style === t.title ? "border-[#4285F4] ring-1 ring-[#4285F4]" : "border-white/10 opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={t.thumbnail || `/storage/assets/thumbnails/lora-styles/${t.id}.png`} alt={t.title} className="w-full h-14 object-cover" />
                  <div className="px-2 py-1 text-[10px] font-semibold truncate bg-[#232426]">{t.title}</div>
                </button>
              ))}
            </div>
          </div>

          {mode === "IMG2IMG" && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-white/50 block mb-1.5">Select Image Input</label>
              <label className="flex flex-col items-center justify-center border border-dashed border-white/20 rounded-xl p-3 cursor-pointer hover:border-[#4285F4]">
                <Upload className="w-4 h-4 text-white/50 mb-1" />
                <span className="text-[11px] text-white/60">{refPreview ? "Reference Loaded" : "Upload Reference Image"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setRefPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
            </div>
          )}

          {/* Prompt */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-white/50">Prompt</label>
              <button type="button" onClick={handleOptimise} className="flex items-center gap-1 text-[11px] text-[#DDEF93] hover:underline cursor-pointer">
                <Sparkles className="w-3 h-3" /> Auto-Optimise
              </button>
            </div>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the image you are looking for..."
              className="w-full bg-[#131517] border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-[#4285F4]"
            />
            <div className="flex flex-wrap gap-1 mt-2">
              {PROMPT_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setPrompt((p) => (p.includes(tag) ? p : `${p}, ${tag}`))}
                  className="px-2 py-0.5 rounded-md bg-[#232426] hover:bg-[#303031] border border-white/10 text-[10px] text-white/75 cursor-pointer"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Negative Prompt */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-white/50 block mb-1">Negative Prompts</label>
            <input
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              className="w-full bg-[#131517] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white"
            />
          </div>

          {/* Aspect Ratio & Count */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-white/50 block mb-1">Aspect Ratio</label>
              <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-[#131517] border border-white/10 rounded-xl px-2.5 py-2 text-xs">
                <option value="16:9">16:9</option>
                <option value="9:16">9:16</option>
                <option value="1:1">1:1</option>
                <option value="4:3">4:3</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-white/50 block mb-1">Images</label>
              <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full bg-[#131517] border border-white/10 rounded-xl px-2.5 py-2 text-xs">
                <option value={1}>1 Image</option>
                <option value={2}>2 Images</option>
                <option value={4}>4 Images</option>
              </select>
            </div>
          </div>

          {/* Advanced Options */}
          <div className="p-3 rounded-xl bg-[#131517] border border-white/10 space-y-2.5">
            <div className="text-[11px] font-bold text-white/60">Advanced Options</div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/50">Model Strength ({strength}%)</span>
              <input type="range" min={20} max={100} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="w-24" />
            </div>
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="text-white/50">Seed</span>
              <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} className="w-24 bg-[#1A1B1E] border border-white/10 rounded px-2 py-1 text-xs" />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/50">Quality</span>
              <div className="flex gap-1">
                {(["Low", "Medium", "High"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuality(q)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${quality === q ? "bg-[#4285F4] text-white" : "bg-[#232426] text-white/60"}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-white/50">Auto-Optimise Prompt</span>
              <input type="checkbox" checked={autoOptimise} onChange={(e) => setAutoOptimise(e.target.checked)} />
            </label>
          </div>

          <button
            type="button"
            onClick={() => (mode === "IMG2IMG" ? handleEdit("img2img") : handleGenerate())}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-sm font-bold text-white cursor-pointer disabled:opacity-50"
          >
            {loading ? "Generating..." : mode === "IMG2IMG" ? "Generate Image to Image" : "Generate"}
          </button>
        </aside>

        {/* Center Interactive Stage + Bottom Filmstrip */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#0E1012]">
          <div className="flex-1 p-6 overflow-y-auto flex items-center justify-center">
            {mode === "AI_PAINT" ? (
              <div className="w-full max-w-3xl space-y-4">
                <div className="flex items-center justify-between bg-[#1A1B1E] border border-white/10 rounded-xl px-4 py-2.5">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-bold text-[#DDEF93]">AI Paint Mask</span>
                    <span>Brush size: {brushSize}px</span>
                    <input type="range" min={8} max={64} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={clearPaintMask} className="px-3 py-1 rounded-lg bg-[#232426] text-xs cursor-pointer">Clear</button>
                    <button onClick={() => handleEdit("inpaint")} className="px-3 py-1 rounded-lg bg-[#4285F4] text-xs font-bold cursor-pointer">Apply Inpaint</button>
                  </div>
                </div>
                <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#16181A] aspect-video">
                  {selectedGen && <img src={selectedGen.imageUrl} alt="Base" className="w-full h-full object-cover" />}
                  <canvas
                    ref={paintCanvasRef}
                    width={960}
                    height={540}
                    onMouseDown={(e) => { setIsDrawing(true); drawMaskPoint(e); }}
                    onMouseMove={(e) => isDrawing && drawMaskPoint(e)}
                    onMouseUp={() => setIsDrawing(false)}
                    onMouseLeave={() => setIsDrawing(false)}
                    className="absolute inset-0 w-full h-full cursor-crosshair"
                  />
                </div>
              </div>
            ) : mode === "POSE" ? (
              <div className="w-full max-w-3xl grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-7 rounded-2xl bg-[#1A1B1E] border border-white/10 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#DDEF93]">Pose Maker ({mannequin}) — Drag Joints</span>
                    {poseSavedMsg && <span className="text-xs text-[#57B557]">{poseSavedMsg}</span>}
                  </div>
                  <svg
                    viewBox="0 0 440 390"
                    className="w-full h-80 bg-[#131517] rounded-xl border border-white/10 select-none"
                    onMouseMove={(e) => {
                      if (!dragJoint) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = ((e.clientX - rect.left) / rect.width) * 440;
                      const y = ((e.clientY - rect.top) / rect.height) * 390;
                      setJoints((j) => ({ ...j, [dragJoint]: [Math.round(x), Math.round(y)] }));
                    }}
                    onMouseUp={() => setDragJoint(null)}
                    onMouseLeave={() => setDragJoint(null)}
                  >
                    {BONES.map(([a, b]) => (
                      <line
                        key={`${a}-${b}`}
                        x1={joints[a][0]}
                        y1={joints[a][1]}
                        x2={joints[b][0]}
                        y2={joints[b][1]}
                        stroke="#4285F4"
                        strokeWidth={6}
                        strokeLinecap="round"
                      />
                    ))}
                    {Object.entries(joints).map(([k, [x, y]]) => (
                      <circle
                        key={k}
                        cx={x}
                        cy={y}
                        r={k === "head" ? 16 : 7}
                        fill={k === "head" ? "#DDEF93" : "#FFFFFF"}
                        stroke="#131517"
                        strokeWidth={2}
                        className="cursor-grab"
                        onMouseDown={() => setDragJoint(k)}
                      />
                    ))}
                  </svg>
                </div>

                <div className="md:col-span-5 rounded-2xl bg-[#1A1B1E] border border-white/10 p-4 space-y-4">
                  <div>
                    <div className="text-xs font-bold text-white/50 mb-1.5">Select Mannequin</div>
                    <div className="flex gap-2">
                      {(["Male", "Female", "Child"] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setMannequin(m)}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${mannequin === m ? "bg-[#4285F4] text-white" : "bg-[#131517] text-white/60"}`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white/50 mb-1.5">Existing Poses</div>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.keys(POSE_PRESETS).map((p) => (
                        <button
                          key={p}
                          onClick={() => { setPoseName(p); setJoints(POSE_PRESETS[p]); }}
                          className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${poseName === p ? "bg-[#DDEF93] text-[#131416]" : "bg-[#131517] text-white/75"}`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={savePose} className="flex-1 py-2 rounded-xl bg-[#303031] text-xs font-bold cursor-pointer">Save Pose</button>
                    <button onClick={() => handleGenerate()} className="flex-1 py-2 rounded-xl bg-[#4285F4] text-xs font-bold cursor-pointer">Apply & Generate</button>
                  </div>
                </div>
              </div>
            ) : mode === "AI_EDIT" ? (
              <div className="w-full max-w-4xl space-y-6">
                {selectedGen && (
                  <div className="rounded-2xl overflow-hidden bg-[#1A1B1E] border border-white/10">
                    <img src={selectedGen.imageUrl} alt={selectedGen.prompt} className="w-full max-h-[340px] object-contain bg-[#131517]" />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {EDIT_TOOLS.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        onClick={() => handleEdit(tool.id)}
                        disabled={loading}
                        className="flex items-center gap-3 p-3 rounded-2xl bg-[#1A1B1E] hover:bg-[#232426] border border-white/10 text-left cursor-pointer"
                      >
                        <img src={tool.thumb} alt={tool.label} className="w-14 h-14 rounded-xl object-cover bg-[#131517]" />
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5 text-[#4285F4]" /> {tool.label}
                          </div>
                          <div className="text-[11px] text-white/50 mt-0.5">{tool.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : mode === "HISTORY" ? (
              <div className="w-full max-w-5xl grid grid-cols-2 sm:grid-cols-3 gap-4 self-start">
                {generations.map((g) => (
                  <div
                    key={g.id}
                    onClick={() => { setSelectedGen(g); setMode("TXT2IMG"); }}
                    className="rounded-2xl overflow-hidden bg-[#1A1B1E] border border-white/10 hover:border-[#4285F4] cursor-pointer"
                  >
                    <img src={g.imageUrl} alt={g.prompt} className="w-full h-44 object-cover" />
                    <div className="p-3">
                      <div className="text-[10px] text-[#4285F4] font-bold">{g.action} • {g.style}</div>
                      <div className="text-xs text-white/80 truncate mt-1">{g.prompt}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : selectedGen ? (
              <div className="w-full max-w-3xl space-y-4">
                <div className="rounded-2xl overflow-hidden bg-[#1A1B1E] border border-white/10 shadow-2xl">
                  <img src={selectedGen.imageUrl} alt={selectedGen.prompt} className="w-full max-h-[430px] object-contain bg-[#131517]" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1B1E] border border-white/10 rounded-xl px-4 py-2.5">
                  <div className="text-xs text-white/75 truncate max-w-md">{selectedGen.prompt}</div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleGenerate()} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#232426] hover:bg-[#303031] text-xs cursor-pointer">
                      <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                    </button>
                    <button onClick={() => setMode("AI_PAINT")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#232426] hover:bg-[#303031] text-xs cursor-pointer">
                      <Paintbrush className="w-3.5 h-3.5" /> AI Paint
                    </button>
                    <button onClick={() => handleEdit("upscaleImage")} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#232426] hover:bg-[#303031] text-xs cursor-pointer">
                      <Maximize2 className="w-3.5 h-3.5" /> Enhance
                    </button>
                    <a href={selectedGen.imageUrl} download={`${selectedGen.id}.svg`} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#4285F4] text-xs font-semibold">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-3 max-w-md">
                <img src="/storage/assets/icons/ai-image.png" alt="AI Image" className="w-16 h-16 mx-auto opacity-80" />
                <div className="text-base font-bold">Start Creating in {project?.name || "Studio"}</div>
                <p className="text-xs text-white/50">Choose a Consistent Style Model on the left, enter your prompt, and click Generate.</p>
              </div>
            )}
          </div>

          {/* Bottom Generation Filmstrip */}
          {generations.length > 0 && (
            <div className="h-24 shrink-0 bg-[#16181A] border-t border-white/10 px-4 flex items-center gap-3 overflow-x-auto">
              {generations.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setSelectedGen(g)}
                  className={`shrink-0 h-16 w-28 rounded-xl overflow-hidden border-2 cursor-pointer ${
                    selectedGen?.id === g.id ? "border-[#4285F4]" : "border-transparent opacity-65 hover:opacity-100"
                  }`}
                >
                  <img src={g.imageUrl} alt={g.prompt} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
