"use client";
import { useEffect, useState } from "react";
import { Volume2, Mic, Music, Upload, Download } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function AudioTab() {
  const [voices, setVoices] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [text, setText] = useState("Welcome to Autodraft AI! Let's bring your cartoon story to life.");
  const [selectedVoice, setSelectedVoice] = useState("v_arjun");
  const [musicPrompt, setMusicPrompt] = useState("Upbeat playful cartoon adventure background music");
  const [cloneName, setCloneName] = useState("");
  const [cloneLang, setCloneLang] = useState("English (US)");
  const [cloneFile, setCloneFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const [v, h] = await Promise.all([apiFetch("/api/audio/voices"), apiFetch("/api/audio/history")]);
    setVoices(v.voices || []);
    setHistory(h.audio || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerateSpeech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      await apiFetch("/api/audio/speech", {
        method: "POST",
        body: JSON.stringify({ text, voiceId: selectedVoice }),
      });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMusic = async (kind: "MUSIC" | "SFX") => {
    setLoading(true);
    try {
      await apiFetch("/api/audio/music", {
        method: "POST",
        body: JSON.stringify({ prompt: musicPrompt, kind }),
      });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleCloneVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneName.trim()) return;
    const fd = new FormData();
    fd.append("name", cloneName.trim());
    fd.append("language", cloneLang);
    if (cloneFile) fd.append("sample", cloneFile);
    await apiFetch("/api/audio/clone", { method: "POST", body: fd });
    setCloneName("");
    setCloneFile(null);
    await load();
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TTS Generator */}
        <form onSubmit={handleGenerateSpeech} className="lg:col-span-2 rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-white">
            <Volume2 className="w-5 h-5 text-[#4285F4]" /> Generate Speech (TTS)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/50 block mb-1">Voice</label>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white"
              >
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.language}) [{v.tag}]
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-white/50 block mb-1">Script / Dialogue</label>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl p-3 text-sm text-white focus:outline-none focus:border-[#4285F4]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-sm font-semibold text-white cursor-pointer"
          >
            {loading ? "Generating..." : "Generate Speech"}
          </button>
        </form>

        {/* Clone Voice */}
        <form onSubmit={handleCloneVoice} className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-white">
            <Mic className="w-5 h-5 text-[#DDEF93]" /> Clone Voice
          </div>
          <input
            value={cloneName}
            onChange={(e) => setCloneName(e.target.value)}
            placeholder="Enter voice name"
            className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2 text-sm text-white"
          />
          <select
            value={cloneLang}
            onChange={(e) => setCloneLang(e.target.value)}
            className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2 text-sm text-white"
          >
            <option>English (US)</option>
            <option>English (IN)</option>
            <option>Hindi</option>
          </select>
          <label className="flex flex-col items-center justify-center border border-dashed border-[#3D3D3D] rounded-xl p-4 cursor-pointer hover:border-[#4285F4]">
            <Upload className="w-5 h-5 text-white/50 mb-1" />
            <span className="text-xs text-white/60">{cloneFile ? cloneFile.name : "Upload Sample Audio (MP3/WAV)"}</span>
            <input type="file" accept="audio/*" className="hidden" onChange={(e) => setCloneFile(e.target.files?.[0] || null)} />
          </label>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#303031] hover:bg-[#3D3D3D] text-xs font-bold text-[#DDEF93] cursor-pointer"
          >
            Save Cloned Voice
          </button>
        </form>
      </div>

      {/* Music & SFX */}
      <div className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-3">
        <div className="flex items-center gap-2 font-bold text-white">
          <Music className="w-5 h-5 text-[#57B557]" /> Music & Sound Effects
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={musicPrompt}
            onChange={(e) => setMusicPrompt(e.target.value)}
            className="flex-1 bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2 text-sm text-white"
            placeholder="Describe background music or sound effect..."
          />
          <button
            onClick={() => handleGenerateMusic("MUSIC")}
            className="px-4 py-2 rounded-xl bg-[#57B557] text-[#131416] text-xs font-bold cursor-pointer"
          >
            Generate Music
          </button>
          <button
            onClick={() => handleGenerateMusic("SFX")}
            className="px-4 py-2 rounded-xl bg-[#303031] text-white text-xs font-bold cursor-pointer"
          >
            Generate SFX
          </button>
        </div>
      </div>

      {/* Audio History */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white/50">Generated Audio ({history.length})</h3>
        {history.map((a) => (
          <div key={a.id} className="p-4 rounded-2xl bg-[#232426] border border-[#3D3D3D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#4285F4]/20 text-[#4285F4] font-bold">{a.kind}</span>
                <span className="text-xs font-semibold text-white">{a.voiceName}</span>
              </div>
              <p className="text-xs text-white/60 mt-1 truncate">{a.text}</p>
            </div>
            <div className="flex items-center gap-3">
              <audio controls src={a.audioUrl} className="h-8" />
              <a href={a.audioUrl} download={`${a.id}.wav`} className="p-2 rounded-lg bg-[#303031] hover:bg-[#3D3D3D] text-white">
                <Download className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
