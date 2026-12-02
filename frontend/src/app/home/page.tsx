"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Sidebar, type TabKey } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { DashboardTab } from "@/components/tabs/DashboardTab";
import { ProjectsTab } from "@/components/tabs/ProjectsTab";
import { ImagesTab } from "@/components/tabs/ImagesTab";
import { AudioTab } from "@/components/tabs/AudioTab";
import { VideosTab } from "@/components/tabs/VideosTab";
import { StoryTab } from "@/components/tabs/StoryTab";
import { SeoTab } from "@/components/tabs/SeoTab";
import { TrainingTab } from "@/components/tabs/TrainingTab";
import { BillingTab } from "@/components/tabs/BillingTab";
import { AffiliateTab } from "@/components/tabs/AffiliateTab";
import { TrashTab } from "@/components/tabs/TrashTab";
import { SupportTab } from "@/components/tabs/SupportTab";
import { McpTab } from "@/components/tabs/McpTab";
import { apiFetch } from "@/lib/api";

const VALID_TABS: TabKey[] = [
  "dashboard",
  "projects",
  "images",
  "audio",
  "videos",
  "story_writing",
  "seo_writing",
  "custom_ai_training",
  "mcp_agent",
  "billing",
  "affiliate",
  "trash",
  "help_and_support",
];

const TAB_TITLES: Record<TabKey, string> = {
  dashboard: "Dashboard",
  projects: "My Projects",
  images: "Images & Style Models",
  audio: "AI Audio & Voice Studio",
  videos: "AI Video Generation",
  story_writing: "Story Gen & Storyboard",
  seo_writing: "YouTube Video SEO",
  custom_ai_training: "Custom AI Training",
  mcp_agent: "MCP Agent Console",
  billing: "Billing & Plans",
  affiliate: "Affiliate Program",
  trash: "Trash",
  help_and_support: "Help & Support",
};

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = (searchParams.get("tab") || "dashboard").toLowerCase() as TabKey;
  const activeTab: TabKey = VALID_TABS.includes(rawTab) ? rawTab : "dashboard";

  const [user, setUser] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"ANIMATION" | "IMAGE">("ANIMATION");
  const [newModel, setNewModel] = useState(1103);
  const [newRatio, setNewRatio] = useState("16:9");
  const [templates, setTemplates] = useState<any[]>([]);
  const [refreshSignal, setRefreshSignal] = useState(0);

  const loadUser = () => {
    apiFetch("/api/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => {});
  };

  useEffect(() => {
    const token = localStorage.getItem("ad_token");
    if (!token) {
      router.replace("/sign-in");
      return;
    }
    loadUser();
    apiFetch("/api/models/templates").then((d) => setTemplates(d.templates || [])).catch(() => {});
  }, [router]);

  const selectTab = (tab: TabKey) => {
    router.replace(`/home?tab=${tab}`);
  };

  const handleSignOut = () => {
    localStorage.removeItem("ad_token");
    localStorage.removeItem("ad_user");
    router.push("/sign-in");
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({
        name: newName.trim() || "Untitled Project",
        projectType: newType,
        model_id: newModel,
        aspectRatio: newRatio,
      }),
    });
    setShowCreate(false);
    setNewName("");
    setRefreshSignal((s) => s + 1);
    if (res.project?.id) {
      router.push(`/generation/${res.project.id}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#1A1B1E] text-white flex">
      <Sidebar activeTab={activeTab} onSelectTab={selectTab} onSignOut={handleSignOut} />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          user={user}
          title={TAB_TITLES[activeTab]}
          onCreateProject={() => setShowCreate(true)}
          onOpenMcp={() => selectTab("mcp_agent")}
        />

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {activeTab === "dashboard" && (
            <DashboardTab user={user} onSelectTab={selectTab} onUserUpdated={setUser} />
          )}
          {activeTab === "projects" && (
            <ProjectsTab onOpenCreate={() => setShowCreate(true)} refreshSignal={refreshSignal} />
          )}
          {activeTab === "images" && <ImagesTab />}
          {activeTab === "audio" && <AudioTab />}
          {activeTab === "videos" && <VideosTab />}
          {activeTab === "story_writing" && <StoryTab />}
          {activeTab === "seo_writing" && <SeoTab />}
          {activeTab === "custom_ai_training" && <TrainingTab />}
          {activeTab === "mcp_agent" && <McpTab />}
          {activeTab === "billing" && <BillingTab onUserUpdated={loadUser} />}
          {activeTab === "affiliate" && <AffiliateTab />}
          {activeTab === "trash" && <TrashTab />}
          {activeTab === "help_and_support" && <SupportTab />}
        </main>
      </div>

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-white">Create New Project</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-white/50 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="text-xs text-white/50 block mb-1">Project Name</label>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Jungle Adventure Ep 2"
                className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/50 block mb-1">Type</label>
                <select value={newType} onChange={(e) => setNewType(e.target.value as any)} className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
                  <option value="ANIMATION">ANIMATION</option>
                  <option value="IMAGE">IMAGE</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/50 block mb-1">Aspect Ratio</label>
                <select value={newRatio} onChange={(e) => setNewRatio(e.target.value)} className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="1:1">1:1</option>
                  <option value="4:3">4:3</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs text-white/50 block mb-1">Style Model</label>
              <select value={newModel} onChange={(e) => setNewModel(Number(e.target.value))} className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-xl bg-[#303031] text-xs font-bold text-white cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#4285F4] text-xs font-bold text-white cursor-pointer">
                Create & Open Studio
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#1A1B1E] text-white/60 flex items-center justify-center">Loading...</div>}>
      <HomeContent />
    </Suspense>
  );
}
