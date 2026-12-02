"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Youtube, Send, ArrowUpRight, Sparkles, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { TabKey } from "../Sidebar";

interface DashboardTabProps {
  user: any;
  onSelectTab: (tab: TabKey) => void;
  onUserUpdated: (u: any) => void;
}

const FEATURED_STUDIOS: {
  title: string;
  tag?: string;
  videoUrl: string;
  tab: TabKey;
}[] = [
  {
    title: "Animation Studio",
    tag: "Popular",
    videoUrl: "/storage/assets/internal-assets/animation-studio.mp4",
    tab: "projects",
  },
  {
    title: "Cinema Studio",
    videoUrl: "/storage/assets/internal-assets/cimema-studio.mp4",
    tab: "videos",
  },
  {
    title: "Ad Studio",
    tag: "New",
    videoUrl: "/storage/assets/ad-studio-preview-1.3x.mp4",
    tab: "images",
  },
  {
    title: "Whiteboard AI",
    tag: "New",
    videoUrl: "/storage/assets/internal-assets/whitebaord-c.mp4",
    tab: "story_writing",
  },
];

const CREATOR_TOOLS: {
  heading: string;
  description: string;
  badgeText?: string;
  imageUrl?: string;
  tab: TabKey;
}[] = [
  {
    heading: "Video SEO Writer",
    description: "Optimize video metadata for higher rankings.",
    badgeText: "New",
    tab: "seo_writing",
  },
  {
    heading: "AI Story Writer",
    description: "Draft compelling narratives and scripts instantly.",
    badgeText: "New",
    imageUrl: "/storage/assets/icons/ai-story.png",
    tab: "story_writing",
  },
  {
    heading: "AI Image",
    description: "Generate stunning images from text prompts in seconds.",
    imageUrl: "/storage/assets/icons/ai-image.png",
    tab: "images",
  },
  {
    heading: "AI Voice",
    description: "Create highly realistic voiceovers with emotion.",
    imageUrl: "/storage/assets/icons/ai-voice.png",
    tab: "audio",
  },
  {
    heading: "AI Video",
    description: "Transform text and ideas into dynamic video scenes.",
    imageUrl: "/storage/assets/icons/AI-video.png",
    tab: "videos",
  },
];

export function DashboardTab({ user, onSelectTab, onUserUpdated }: DashboardTabProps) {
  const [projects, setProjects] = useState<any[]>([]);
  const [generations, setGenerations] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [channelName, setChannelName] = useState("Mayur Animation Studio");

  useEffect(() => {
    apiFetch("/api/projects").then((d) => setProjects(d.projects || [])).catch(() => {});
    apiFetch("/api/generations?limit=6").then((d) => setGenerations(d.generations || [])).catch(() => {});
    apiFetch("/api/models/templates").then((d) => setTemplates(d.templates || [])).catch(() => {});
    apiFetch("/api/support/chat").then((d) => setMessages(d.messages || [])).catch(() => {});
  }, []);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatInput("");
    const res = await apiFetch("/api/support/chat", {
      method: "POST",
      body: JSON.stringify({ message: msg }),
    });
    setMessages(res.messages || []);
  };

  const toggleYoutube = async () => {
    if (user?.youtubeChannel?.connected) {
      const res = await apiFetch("/api/auth/youtube/disconnect", { method: "POST" });
      onUserUpdated(res.user);
    } else {
      const res = await apiFetch("/api/auth/youtube/connect", {
        method: "POST",
        body: JSON.stringify({ channelName }),
      });
      onUserUpdated(res.user);
    }
  };

  return (
    <div className="space-y-8">
      {/* Featured Studios (1:1 live video cards) */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white/60">Featured Studios</h2>
          <button
            onClick={() => onSelectTab("mcp_agent")}
            className="text-xs px-3 py-1 rounded-full bg-[#4285F4]/15 text-[#4285F4] font-semibold hover:bg-[#4285F4]/25 cursor-pointer"
          >
            MCP Agent Ready
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_STUDIOS.map((st) => (
            <button
              key={st.title}
              onClick={() => onSelectTab(st.tab)}
              className="group relative flex flex-col rounded-[20px] bg-[#111315] border border-white/10 overflow-hidden shadow-xl hover:-translate-y-1 transition-all text-left cursor-pointer"
            >
              <div className="relative h-36 w-full bg-black overflow-hidden">
                <video
                  src={st.videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-transparent to-transparent" />
                {st.tag && (
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#4285F4] text-white">
                    {st.tag}
                  </span>
                )}
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-bold text-sm text-white">{st.title}</span>
                <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-white" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Creator Tools Row (1:1 gradient + live PNG icons) */}
      <section>
        <h3 className="text-sm font-bold uppercase tracking-wider text-white/60 mb-3">AI Creator Tools</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CREATOR_TOOLS.map((tool) => (
            <button
              key={tool.heading}
              onClick={() => onSelectTab(tool.tab)}
              style={{ background: "linear-gradient(180deg, #1C1F22 0%, #131517 100%)" }}
              className="relative flex flex-col justify-between h-[190px] rounded-[16px] border border-white/10 p-4 text-left hover:border-[#4285F4]/60 transition-all group cursor-pointer overflow-hidden"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-white flex items-center gap-1.5">
                    {tool.heading}
                  </div>
                  <p className="text-[11px] text-white/55 mt-1.5 leading-relaxed">{tool.description}</p>
                </div>
                {tool.badgeText && (
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#DDEF93]/20 text-[#DDEF93] text-[10px] font-bold">
                    {tool.badgeText}
                  </span>
                )}
              </div>

              <div className="flex items-end justify-between mt-auto">
                <span className="text-[11px] font-semibold text-[#4285F4] group-hover:underline">Try Now →</span>
                {tool.imageUrl ? (
                  <img src={tool.imageUrl} alt={tool.heading} className="w-12 h-12 object-contain" />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[#4285F4]/15 flex items-center justify-center text-[#4285F4]">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Projects & AI Channel Guru */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white/60">Recent Projects</h3>
            <button onClick={() => onSelectTab("projects")} className="text-xs text-[#4285F4] hover:underline cursor-pointer">
              View all
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {projects.slice(0, 4).map((p) => (
              <div key={p.id} className="rounded-2xl bg-[#1C1F22] border border-white/10 overflow-hidden flex flex-col">
                <div className="relative h-32 bg-[#131517]">
                  <img
                    src={p.thumbnail || "/storage/assets/thumbnails/lora-styles/1103.png"}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 text-[10px] px-2 py-0.5 rounded bg-black/70 text-[#DDEF93] font-bold">
                    {p.projectType}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-white text-sm truncate">{p.name}</h4>
                    <p className="text-xs text-white/50 mt-0.5">{p.modelName} • {p.aspectRatio}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/generation/${p.id}`} className="flex-1 text-center py-1.5 rounded-lg bg-[#4285F4] hover:bg-[#4285F4]/90 text-xs font-semibold text-white">
                      Generate
                    </Link>
                    <Link href={`/canvas/${p.id}`} className="flex-1 text-center py-1.5 rounded-lg bg-[#303031] hover:bg-[#3D3D3D] text-xs font-semibold text-white">
                      Canvas
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {generations.length > 0 && (
            <div className="pt-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white/60 mb-3">Recent Generations</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {generations.map((g) => (
                  <div key={g.id} className="rounded-xl overflow-hidden bg-[#1C1F22] border border-white/10">
                    <img src={g.imageUrl} alt={g.prompt} className="w-full h-28 object-cover" />
                    <div className="p-2 text-[11px] text-white/75 truncate">{g.prompt}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* AI Channel Guru */}
        <div className="rounded-2xl bg-[#1C1F22] border border-white/10 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Youtube className="w-5 h-5 text-[#E56161]" />
              <span className="font-bold text-sm">AI Channel Guru</span>
            </div>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                user?.youtubeChannel?.connected ? "bg-[#57B557]/20 text-[#57B557]" : "bg-white/10 text-white/50"
              }`}
            >
              {user?.youtubeChannel?.connected ? "CONNECTED" : "UNLINKED"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#131517] border border-white/10 text-xs space-y-2">
            {user?.youtubeChannel?.connected ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-white">{user.youtubeChannel.channelName}</div>
                  <div className="text-white/50">{user.youtubeChannel.subscribers?.toLocaleString()} subscribers</div>
                </div>
                <button
                  onClick={toggleYoutube}
                  className="px-2.5 py-1 rounded bg-[#E56161]/20 text-[#E56161] hover:bg-[#E56161]/30 font-semibold cursor-pointer"
                >
                  Unlink
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  value={channelName}
                  onChange={(e) => setChannelName(e.target.value)}
                  className="w-full bg-[#1C1F22] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  placeholder="YouTube Channel Name"
                />
                <button onClick={toggleYoutube} className="w-full py-1.5 rounded-lg bg-[#4285F4] text-white font-semibold cursor-pointer">
                  Connect YouTube Channel
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[180px] max-h-[260px] overflow-y-auto space-y-2 pr-1">
            {messages.length === 0 ? (
              <p className="text-xs text-white/40 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#DDEF93]" /> Ask AI Guru for animation ideas or YouTube growth tips.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-2.5 rounded-xl text-xs ${
                    m.role === "user"
                      ? "bg-[#4285F4]/20 text-white ml-6"
                      : "bg-[#131517] text-white/80 mr-4 border border-white/10"
                  }`}
                >
                  {m.text}
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendChat} className="flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask AI Guru..."
              className="flex-1 bg-[#131517] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#4285F4]"
            />
            <button type="submit" className="p-2 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-white cursor-pointer">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Consistent Style Models with real LoRA thumbnails */}
      <section>
        <h3 className="text-sm font-bold uppercase tracking-wider text-white/60 mb-3">Consistent Style Models</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {templates.map((t) => (
            <button
              key={t.id}
              onClick={() => onSelectTab("images")}
              className="group rounded-2xl bg-[#1C1F22] border border-white/10 overflow-hidden text-left hover:border-[#4285F4]/60 transition-all cursor-pointer"
            >
              <div className="relative h-32 bg-[#131517] overflow-hidden">
                <img
                  src={t.thumbnail || `/storage/assets/thumbnails/lora-styles/${t.id}.png`}
                  alt={t.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-bold text-white">
                  {t.type}
                </span>
              </div>
              <div className="p-3.5">
                <div className="font-bold text-sm text-white">{t.title}</div>
                <div className="text-[11px] text-white/50 mt-1 line-clamp-2">{t.description}</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
