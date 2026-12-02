"use client";
import {
  Home,
  FolderKanban,
  Image as ImageIcon,
  Volume2,
  Video,
  BookOpen,
  TrendingUp,
  Cpu,
  CreditCard,
  Users,
  Trash2,
  HelpCircle,
  LogOut,
  Bot,
} from "lucide-react";

export type TabKey =
  | "dashboard"
  | "projects"
  | "images"
  | "audio"
  | "videos"
  | "story_writing"
  | "seo_writing"
  | "custom_ai_training"
  | "mcp_agent"
  | "billing"
  | "affiliate"
  | "trash"
  | "help_and_support";

interface SidebarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onSignOut: () => void;
}

const MAIN_ITEMS: { key: TabKey; label: string; icon: any; badge?: string }[] = [
  { key: "dashboard", label: "Home", icon: Home },
  { key: "projects", label: "Projects", icon: FolderKanban },
  { key: "images", label: "Images", icon: ImageIcon },
  { key: "audio", label: "Audio", icon: Volume2 },
  { key: "videos", label: "Videos", icon: Video },
  { key: "story_writing", label: "Story Gen", icon: BookOpen },
  { key: "seo_writing", label: "Video SEO", icon: TrendingUp },
  { key: "custom_ai_training", label: "Custom AI", icon: Cpu },
  { key: "mcp_agent", label: "MCP Agent", icon: Bot, badge: "MCP" },
];

const BOTTOM_ITEMS: { key: TabKey; label: string; icon: any }[] = [
  { key: "billing", label: "Billing", icon: CreditCard },
  { key: "affiliate", label: "Affiliate", icon: Users },
  { key: "trash", label: "Trash", icon: Trash2 },
  { key: "help_and_support", label: "Help & Support", icon: HelpCircle },
];

export function Sidebar({ activeTab, onSelectTab, onSignOut }: SidebarProps) {
  return (
    <aside className="w-60 shrink-0 bg-[#131516] border-r border-white/10 flex flex-col h-screen sticky top-0 select-none">
      <div className="px-4 py-4 flex items-center gap-2.5 border-b border-white/10">
        <img
          src="/storage/assets/watermarkLogo/Autodraft.png"
          alt="Autodraft AI"
          className="h-8 w-auto object-contain"
        />
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {MAIN_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelectTab(item.key)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#4285F4]/15 text-[#4285F4] border border-[#4285F4]/30"
                  : "text-white/70 hover:bg-[#232426] hover:text-white border border-transparent"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4" />
                {item.label}
              </span>
              {item.badge && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#DDEF93]/15 text-[#DDEF93] font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-2.5 py-3 border-t border-white/10 space-y-1">
        {BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelectTab(item.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#4285F4]/15 text-[#4285F4]"
                  : "text-white/60 hover:bg-[#232426] hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}

        <button
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#E56161]/80 hover:bg-[#E56161]/10 hover:text-[#E56161] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
