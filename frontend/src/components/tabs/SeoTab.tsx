"use client";
import { useEffect, useState } from "react";
import { TrendingUp, Copy, Check } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function SeoTab() {
  const [reports, setReports] = useState<any[]>([]);
  const [title, setTitle] = useState("The Honest Woodcutter Moral Story");
  const [description, setDescription] = useState("A 2D animated moral story for kids and families.");
  const [category, setCategory] = useState("Animation & Storytelling");
  const [language, setLanguage] = useState("English");
  const [copied, setCopied] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const res = await apiFetch("/api/seo");
    setReports(res.reports || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/api/seo/generate", {
        method: "POST",
        body: JSON.stringify({ title, description, category, language }),
      });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const copyText = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleGenerate} className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-white">
          <TrendingUp className="w-5 h-5 text-[#EC4899]" /> YouTube Video SEO Generator
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-white/50 block mb-1">Content Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/50 block mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
                <option>Animation & Storytelling</option>
                <option>Kids & Education</option>
                <option>Tech & AI</option>
                <option>Entertainment</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-white/50 block mb-1">Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
                <option>English</option>
                <option>Hindi</option>
                <option>Spanish</option>
              </select>
            </div>
          </div>
        </div>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description of your video..."
          className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl p-3 text-sm text-white"
        />
        <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-[#4285F4] text-sm font-bold text-white cursor-pointer">
          {loading ? "Optimizing..." : "Generate SEO"}
        </button>
      </form>

      <div className="space-y-4">
        {reports.map((r) => (
          <div key={r.id} className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-bold text-white">{r.inputTitle}</div>
              <span className="px-2.5 py-1 rounded-full bg-[#57B557]/20 text-[#57B557] text-xs font-bold">
                SEO Score: {r.score}/100
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-white/50">Optimized Titles</div>
              {r.optimizedTitles?.map((t: string, i: number) => (
                <div key={i} className="flex items-center justify-between bg-[#161616] px-3 py-2 rounded-xl text-xs">
                  <span>{t}</span>
                  <button onClick={() => copyText(t, `${r.id}-t-${i}`)} className="text-[#4285F4] cursor-pointer">
                    {copied === `${r.id}-t-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>

            <div>
              <div className="text-xs font-semibold text-white/50 mb-1">Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {r.tags?.map((tag: string, i: number) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-[#303031] text-xs text-white/80">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
