"use client";
import { useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function TrashTab() {
  const [projects, setProjects] = useState<any[]>([]);

  const load = async () => {
    const res = await apiFetch("/api/projects?trashed=true");
    setProjects(res.projects || []);
  };

  useEffect(() => {
    load();
  }, []);

  const restore = async (id: string) => {
    await apiFetch(`/api/projects/${id}/restore`, { method: "POST" });
    load();
  };

  const removeForever = async (id: string) => {
    await apiFetch(`/api/projects/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">Trash ({projects.length})</h2>
      {projects.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#232426] border border-[#3D3D3D] text-center text-sm text-white/50">
          Trash is empty.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="p-5 rounded-2xl bg-[#232426] border border-[#3D3D3D] space-y-3">
              <div className="font-bold text-white">{p.name}</div>
              <div className="text-xs text-white/50">{p.projectType} • {p.modelName}</div>
              <div className="flex gap-2">
                <button
                  onClick={() => restore(p.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#4285F4] text-xs font-semibold text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
                <button
                  onClick={() => removeForever(p.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#E56161]/20 text-[#E56161] text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
