"use client";
import { useEffect, useState } from "react";
import { BookOpen, Sparkles, CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function StoryTab() {
  const [stories, setStories] = useState<any[]>([]);
  const [title, setTitle] = useState("The Clever Potter of Chandpur");
  const [prompt, setPrompt] = useState("A kind village potter discovers a magical clay lamp that teaches honesty.");
  const [style, setStyle] = useState("Village Folklore");
  const [chapters, setChapters] = useState(3);
  const [activeStory, setActiveStory] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const res = await apiFetch("/api/stories");
    setStories(res.stories || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleOutline = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch("/api/stories/outline", {
        method: "POST",
        body: JSON.stringify({ title, prompt, style, chapters }),
      });
      setActiveStory(res.story);
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleCompose = async () => {
    if (!activeStory) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/api/stories/${activeStory.id}/compose`, {
        method: "POST",
        body: JSON.stringify({ outline: activeStory.outline }),
      });
      setActiveStory(res.story);
      await load();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleOutline} className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-white">
          <BookOpen className="w-5 h-5 text-[#F59E0B]" /> Story Gen & Storyboard
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Story Title"
            className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white"
          />
          <select value={style} onChange={(e) => setStyle(e.target.value)} className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
            <option>Village Folklore</option>
            <option>Cartoon Studio V2</option>
            <option>Kids Storyteller</option>
            <option>Webtoon Pro</option>
          </select>
          <select value={chapters} onChange={(e) => setChapters(Number(e.target.value))} className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
            <option value={2}>2 Chapters</option>
            <option value={3}>3 Chapters</option>
            <option value={4}>4 Chapters</option>
            <option value={5}>5 Chapters</option>
          </select>
        </div>
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Enter your story plot..."
          className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl p-3 text-sm text-white"
        />
        <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-[#4285F4] text-sm font-bold text-white cursor-pointer">
          {loading ? "Generating..." : "Generate Outline"}
        </button>
      </form>

      {activeStory && (
        <div className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white">{activeStory.title}</h3>
              <p className="text-xs text-white/50">{activeStory.style} • {activeStory.status}</p>
            </div>
            {activeStory.status !== "COMPLETED" && (
              <button
                onClick={handleCompose}
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#57B557] text-[#131416] text-xs font-bold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Compose Story & Storyboard
              </button>
            )}
          </div>

          <div className="space-y-3">
            {activeStory.outline?.map((ch: any, idx: number) => (
              <div key={idx} className="p-3.5 rounded-xl bg-[#161616] border border-[#3D3D3D]/70">
                <div className="text-xs font-bold text-[#DDEF93]">Chapter {ch.chapter}: {ch.heading}</div>
                <p className="text-xs text-white/75 mt-1">{ch.summary}</p>
              </div>
            ))}
          </div>

          {activeStory.scenes?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {activeStory.scenes.map((sc: any) => (
                <div key={sc.id} className="rounded-xl overflow-hidden bg-[#161616] border border-[#3D3D3D]">
                  <img src={sc.imageUrl} alt={sc.heading} className="w-full h-36 object-cover" />
                  <div className="p-3 space-y-1.5">
                    <div className="text-xs font-bold text-white">{sc.heading}</div>
                    <p className="text-[11px] text-white/65">{sc.narration}</p>
                    <p className="text-[11px] text-[#4285F4] italic">{sc.dialogue}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {stories.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white/50">Generated History</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stories.map((st) => (
              <button
                key={st.id}
                onClick={() => setActiveStory(st)}
                className="text-left p-4 rounded-2xl bg-[#232426] hover:bg-[#2B2C30] border border-[#3D3D3D] cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white truncate">{st.title}</span>
                  <CheckCircle2 className="w-4 h-4 text-[#57B557] shrink-0" />
                </div>
                <p className="text-xs text-white/50 mt-1">{st.style} • {st.scenes?.length || 0} scenes</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
