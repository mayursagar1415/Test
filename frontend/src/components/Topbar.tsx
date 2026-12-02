"use client";
import { Zap, Plus, Bot } from "lucide-react";

interface TopbarProps {
  user: any;
  title: string;
  onCreateProject: () => void;
  onOpenMcp: () => void;
}

export function Topbar({ user, title, onCreateProject, onOpenMcp }: TopbarProps) {
  return (
    <header className="h-14 shrink-0 bg-[#1A1B1E]/95 backdrop-blur border-b border-[#3D3D3D]/60 px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-bold text-white tracking-tight">{title}</h1>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#232426] border border-[#3D3D3D] text-white/60">
          JSON Local Storage
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMcp}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#232426] hover:bg-[#303031] border border-[#3D3D3D] text-xs font-medium text-[#DDEF93] cursor-pointer"
        >
          <Bot className="w-3.5 h-3.5" />
          MCP Tools
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#232426] border border-[#3D3D3D] text-xs">
          <Zap className="w-3.5 h-3.5 text-[#DDEF93]" />
          <span className="font-bold text-white">{user?.credits ?? 2450}</span>
          <span className="text-white/50">credits</span>
          <span className="ml-1 px-1.5 py-0.5 rounded bg-[#4285F4]/20 text-[#4285F4] font-bold text-[10px]">
            {user?.plan || "PRO"}
          </span>
        </div>

        <button
          onClick={onCreateProject}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#4285F4] hover:bg-[#4285F4]/90 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Project
        </button>

        <div
          className="w-8 h-8 rounded-full bg-[#303031] border border-[#3D3D3D] flex items-center justify-center text-xs font-bold text-[#DDEF93]"
          title={user?.email || "mayursagar1415@gmail.com"}
        >
          {(user?.name || "M")[0].toUpperCase()}
        </div>
      </div>
    </header>
  );
}
