"use client";
import { useEffect, useState } from "react";
import { Cpu, Upload } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function TrainingTab() {
  const [models, setModels] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [styleType, setStyleType] = useState("CARTOON");
  const [files, setFiles] = useState<FileList | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const res = await apiFetch("/api/models/custom");
    setModels(res.models || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleTrain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", name.trim());
      fd.append("styleType", styleType);
      if (files) {
        Array.from(files).forEach((f) => fd.append("images", f));
      }
      await apiFetch("/api/models/custom/train", { method: "POST", body: fd });
      setName("");
      setFiles(null);
      await load();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleTrain} className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-white">
          <Cpu className="w-5 h-5 text-[#DDEF93]" /> Custom AI Character / Style Training
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name your Model (e.g., Raju Character V2)"
            className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white"
          />
          <select value={styleType} onChange={(e) => setStyleType(e.target.value)} className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
            <option value="CARTOON">Cartoon</option>
            <option value="REALISTIC">Realistic</option>
            <option value="ANIME">Anime</option>
            <option value="WEBTOON">Webtoon</option>
          </select>
        </div>

        <label className="flex flex-col items-center justify-center border border-dashed border-[#3D3D3D] rounded-xl p-6 cursor-pointer hover:border-[#4285F4]">
          <Upload className="w-6 h-6 text-white/50 mb-1.5" />
          <span className="text-xs text-white/70">
            {files?.length ? `${files.length} training image(s) selected` : "Upload 5–12 Character Reference Images"}
          </span>
          <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => setFiles(e.target.files)} />
        </label>

        <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-[#4285F4] text-sm font-bold text-white cursor-pointer">
          {loading ? "Training..." : "Start Custom Training"}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {models.map((m) => (
          <div key={m.id} className="p-5 rounded-2xl bg-[#232426] border border-[#3D3D3D] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#57B557]/20 text-[#57B557] font-bold">{m.status}</span>
              <span className="text-[11px] text-white/50">{m.styleType}</span>
            </div>
            <div className="font-bold text-white">{m.name}</div>
            <div className="text-xs text-white/50">{m.trainingImages} reference images • Local LoRA JSON</div>
          </div>
        ))}
      </div>
    </div>
  );
}
