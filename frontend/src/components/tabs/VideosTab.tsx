"use client";
import { useEffect, useState } from "react";
import { Video, Upload, Download } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function VideosTab() {
  const [videos, setVideos] = useState<any[]>([]);
  const [mode, setMode] = useState<"TEXT_TO_VIDEO" | "IMAGE_TO_VIDEO">("TEXT_TO_VIDEO");
  const [prompt, setPrompt] = useState("A young hero running through a sunlit magical village, 2D animation");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [resolution, setResolution] = useState("720p");
  const [duration, setDuration] = useState(5);
  const [refFile, setRefFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const res = await apiFetch("/api/videos");
    setVideos(res.videos || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("mode", mode);
      fd.append("prompt", prompt);
      fd.append("aspectRatio", aspectRatio);
      fd.append("resolution", resolution);
      fd.append("duration", String(duration));
      if (refFile) fd.append("referenceImage", refFile);
      await apiFetch("/api/videos/generate", { method: "POST", body: fd });
      await load();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleGenerate} className="lg:col-span-2 rounded-2xl bg-[#1C1F22] border border-white/10 p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 font-bold text-white">
              <Video className="w-5 h-5 text-[#A855F7]" /> AI Video Generation
            </div>
            <div className="flex gap-2">
              {(["TEXT_TO_VIDEO", "IMAGE_TO_VIDEO"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    mode === m ? "bg-[#4285F4] text-white" : "bg-[#131517] text-white/60 border border-white/10"
                  }`}
                >
                  {m === "TEXT_TO_VIDEO" ? "Text to Video" : "Image to Video"}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe camera motion, character action, and scene..."
            className="w-full bg-[#131517] border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#4285F4]"
          />

          {mode === "IMAGE_TO_VIDEO" && (
            <label className="flex items-center justify-center gap-2 border border-dashed border-white/20 rounded-xl p-4 cursor-pointer hover:border-[#4285F4]">
              <Upload className="w-4 h-4 text-white/50" />
              <span className="text-xs text-white/70">{refFile ? refFile.name : "Upload Reference Image (PNG, JPG, WEBP)"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setRefFile(e.target.files?.[0] || null)} />
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-white/50 block mb-1">Aspect Ratio</label>
              <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-[#131517] border border-white/10 rounded-xl px-3 py-2 text-sm">
                <option value="16:9">16:9 (Landscape)</option>
                <option value="9:16">9:16 (Shorts/Reels)</option>
                <option value="1:1">1:1 (Square)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-white/50 block mb-1">Resolution</label>
              <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full bg-[#131517] border border-white/10 rounded-xl px-3 py-2 text-sm">
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-white/50 block mb-1">Duration</label>
              <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full bg-[#131517] border border-white/10 rounded-xl px-3 py-2 text-sm">
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>60 seconds (1 Min Demo)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-sm font-bold text-white cursor-pointer"
          >
            {loading ? "Generating Video..." : "Generate Video"}
          </button>
        </form>

        <div className="rounded-2xl bg-[#1C1F22] border border-white/10 p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-white/50 mb-2">Live Preview Demo</div>
            <img
              src="/storage/assets/images/home/ai-video-gen.gif"
              alt="AI Video Generation Preview"
              className="w-full h-44 object-cover rounded-xl bg-[#131517]"
            />
          </div>
          <p className="text-xs text-white/55 mt-3">
            Transform static scenes or text prompts into smooth animated clips with local MP4 & SVG rendering.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {videos.map((v) => (
          <div key={v.id} className="rounded-2xl overflow-hidden bg-[#1C1F22] border border-white/10">
            {v.videoUrl ? (
              <video src={v.videoUrl} controls loop muted className="w-full h-44 object-cover bg-black" />
            ) : (
              <img src={v.previewUrl} alt={v.prompt} className="w-full h-44 object-cover" />
            )}
            <div className="p-4 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#A855F7]/20 text-[#A855F7] font-bold">{v.mode}</span>
                <p className="text-xs font-semibold text-white mt-1.5 line-clamp-2">{v.prompt}</p>
                <p className="text-[11px] text-white/45 mt-1">{v.resolution} • {v.duration}s • {v.aspectRatio}</p>
              </div>
              <a href={v.videoUrl || v.previewUrl} download={`${v.id}.mp4`} className="p-2 rounded-lg bg-[#303031] hover:bg-[#3D3D3D]">
                <Download className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
