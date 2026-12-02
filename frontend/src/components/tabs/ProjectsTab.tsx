"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Copy, Trash2, Edit3, Share2, Plus, Wand2, Layers } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ProjectsTabProps {
  onOpenCreate: () => void;
  refreshSignal: number;
}

export function ProjectsTab({ onOpenCreate, refreshSignal }: ProjectsTabProps) {
  const [projects, setProjects] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "IMAGE" | "ANIMATION">("ALL");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");

  const load = async () => {
    const q = new URLSearchParams();
    if (filterType !== "ALL") q.set("type", filterType);
    if (search.trim()) q.set("q", search.trim());
    const res = await apiFetch(`/api/projects?${q.toString()}`);
    setProjects(res.projects || []);
  };

  useEffect(() => {
    load();
  }, [filterType, refreshSignal]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load();
  };

  const handleRename = async (id: string) => {
    if (!renameVal.trim()) return;
    await apiFetch(`/api/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: renameVal.trim() }),
    });
    setRenamingId(null);
    load();
  };

  const handleDuplicate = async (id: string) => {
    await apiFetch(`/api/projects/${id}/duplicate`, { method: "POST" });
    load();
  };

  const handleToggleShare = async (p: any) => {
    await apiFetch(`/api/projects/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ shared: !p.shared }),
    });
    load();
  };

  const handleTrash = async (id: string) => {
    await apiFetch(`/api/projects/${id}/trash`, { method: "POST" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full bg-[#1C1F22] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-[#4285F4]"
          />
        </form>

        <div className="flex items-center gap-2">
          {(["ALL", "ANIMATION", "IMAGE"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                filterType === t
                  ? "bg-[#4285F4] text-white"
                  : "bg-[#1C1F22] text-white/60 hover:text-white border border-white/10"
              }`}
            >
              {t}
            </button>
          ))}
          <button
            onClick={onOpenCreate}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DDEF93] text-[#131416] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New
          </button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl bg-[#1C1F22] border border-white/10 p-12 text-center text-white/50 text-sm">
          No projects found. Click "Create Project" to start!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="rounded-2xl bg-[#1C1F22] border border-white/10 overflow-hidden flex flex-col justify-between">
              <div className="relative h-36 bg-[#131517]">
                <img
                  src={p.thumbnail || "/storage/assets/thumbnails/lora-styles/1103.png"}
                  alt={p.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 text-[10px] px-2 py-0.5 rounded bg-black/70 text-[#DDEF93] font-bold">
                  {p.projectType}
                </span>
                <span className="absolute top-3 right-3 text-[10px] px-2 py-0.5 rounded bg-black/70 text-white/80">
                  {p.aspectRatio}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  {renamingId === p.id ? (
                    <div className="flex gap-2">
                      <input
                        value={renameVal}
                        onChange={(e) => setRenameVal(e.target.value)}
                        className="flex-1 bg-[#131517] border border-[#4285F4] rounded-lg px-2.5 py-1 text-sm text-white"
                        autoFocus
                      />
                      <button
                        onClick={() => handleRename(p.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#4285F4] text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <h3 className="font-bold text-base text-white truncate">{p.name}</h3>
                  )}

                  <p className="text-xs text-white/50 mt-1">Model: {p.modelName}</p>
                  {p.shared && (
                    <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded bg-[#57B557]/20 text-[#57B557] font-semibold">
                      Shared Link Active
                    </span>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    <Link
                      href={`/generation/${p.id}`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-xs font-semibold text-white"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Studio
                    </Link>
                    <Link
                      href={`/canvas/${p.id}`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#303031] hover:bg-[#3D3D3D] text-xs font-semibold text-white"
                    >
                      <Layers className="w-3.5 h-3.5" /> Canvas
                    </Link>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-white/50">
                    <button
                      onClick={() => {
                        setRenamingId(p.id);
                        setRenameVal(p.name);
                      }}
                      title="Rename"
                      className="p-1.5 hover:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDuplicate(p.id)} title="Duplicate" className="p-1.5 hover:text-white cursor-pointer">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleToggleShare(p)} title="Toggle Share" className="p-1.5 hover:text-white cursor-pointer">
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleTrash(p.id)} title="Move to Trash" className="p-1.5 hover:text-[#E56161] cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
