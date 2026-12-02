"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Type, Save, Trash2, ArrowUp } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function CanvasEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [canvas, setCanvas] = useState<any>({
    backgroundColor: "#131416",
    brightness: 100,
    contrast: 100,
    blur: 0,
    layers: [],
  });
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    apiFetch(`/api/generations/canvas/${id}`)
      .then((d) => d.canvas && setCanvas(d.canvas))
      .catch(() => {});
  }, [id]);

  const addTextLayer = (preset: "Heading" | "Subheading" | "Body") => {
    const size = preset === "Heading" ? 42 : preset === "Subheading" ? 28 : 18;
    const layer = {
      id: `layer_${Date.now()}`,
      type: "text",
      text: `Click to Edit ${preset}`,
      x: 80 + ((canvas.layers?.length || 0) * 24) % 240,
      y: 90 + ((canvas.layers?.length || 0) * 36) % 220,
      fontSize: size,
      color: "#FFFFFF",
      bold: preset !== "Body",
    };
    setCanvas((c: any) => ({ ...c, layers: [...(c.layers || []), layer] }));
  };

  const updateLayer = (layerId: string, patch: any) => {
    setCanvas((c: any) => ({
      ...c,
      layers: (c.layers || []).map((l: any) => (l.id === layerId ? { ...l, ...patch } : l)),
    }));
  };

  const bringToFront = (layerId: string) => {
    setCanvas((c: any) => {
      const target = c.layers.find((l: any) => l.id === layerId);
      if (!target) return c;
      return { ...c, layers: [...c.layers.filter((l: any) => l.id !== layerId), target] };
    });
  };

  const removeLayer = (layerId: string) => {
    setCanvas((c: any) => ({ ...c, layers: c.layers.filter((l: any) => l.id !== layerId) }));
  };

  const saveCanvas = async () => {
    await apiFetch(`/api/generations/canvas/${id}`, {
      method: "PUT",
      body: JSON.stringify(canvas),
    });
    setSavedMsg("Saved to JSON!");
    setTimeout(() => setSavedMsg(""), 2000);
  };

  return (
    <div className="min-h-screen bg-[#1A1B1E] text-white flex flex-col">
      <header className="h-14 bg-[#161616] border-b border-[#3D3D3D] px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/generation/${id}`} className="p-2 rounded-lg bg-[#232426] hover:bg-[#303031]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-bold text-sm">Canvas & Layer Editor</span>
        </div>
        <div className="flex items-center gap-3">
          {savedMsg && <span className="text-xs text-[#57B557] font-semibold">{savedMsg}</span>}
          <button onClick={saveCanvas} className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#4285F4] text-xs font-bold cursor-pointer">
            <Save className="w-3.5 h-3.5" /> Save Canvas
          </button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
        <aside className="lg:col-span-3 rounded-2xl bg-[#232426] border border-[#3D3D3D] p-5 space-y-5 h-fit">
          <div>
            <div className="text-xs font-bold uppercase text-white/50 mb-2">Add Text Presets</div>
            <div className="space-y-2">
              {(["Heading", "Subheading", "Body"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => addTextLayer(p)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-[#161616] hover:bg-[#303031] text-xs font-semibold cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5 text-[#4285F4]" /> Add {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase text-white/50">Scene Adjustments</div>
            <label className="text-xs flex items-center justify-between">
              Background
              <input
                type="color"
                value={canvas.backgroundColor || "#131416"}
                onChange={(e) => setCanvas({ ...canvas, backgroundColor: e.target.value })}
                className="w-8 h-6 bg-transparent cursor-pointer"
              />
            </label>
            <label className="text-xs block">
              Brightness ({canvas.brightness}%)
              <input
                type="range"
                min={50}
                max={150}
                value={canvas.brightness}
                onChange={(e) => setCanvas({ ...canvas, brightness: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="text-xs block">
              Contrast ({canvas.contrast}%)
              <input
                type="range"
                min={50}
                max={150}
                value={canvas.contrast}
                onChange={(e) => setCanvas({ ...canvas, contrast: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-white/50">Layers ({canvas.layers?.length || 0})</div>
            {canvas.layers?.map((l: any) => (
              <div key={l.id} className="p-2.5 rounded-xl bg-[#161616] border border-[#3D3D3D] space-y-2">
                <input
                  value={l.text}
                  onChange={(e) => updateLayer(l.id, { text: e.target.value })}
                  className="w-full bg-[#232426] rounded px-2 py-1 text-xs text-white"
                />
                <div className="flex items-center justify-between text-white/50">
                  <input
                    type="color"
                    value={l.color}
                    onChange={(e) => updateLayer(l.id, { color: e.target.value })}
                    className="w-6 h-5 bg-transparent cursor-pointer"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => bringToFront(l.id)} title="Bring to front" className="hover:text-white cursor-pointer">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => removeLayer(l.id)} title="Delete" className="hover:text-[#E56161] cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-9 flex items-center justify-center bg-[#131416] rounded-2xl border border-[#3D3D3D] p-6">
          <div
            className="w-full max-w-4xl aspect-video rounded-xl border border-[#3D3D3D] relative overflow-hidden shadow-2xl"
            style={{
              backgroundColor: canvas.backgroundColor,
              filter: `brightness(${canvas.brightness}%) contrast(${canvas.contrast}%) blur(${canvas.blur}px)`,
            }}
          >
            {canvas.layers?.map((l: any) => (
              <div
                key={l.id}
                style={{
                  position: "absolute",
                  left: l.x,
                  top: l.y,
                  fontSize: l.fontSize,
                  color: l.color,
                  fontWeight: l.bold ? 700 : 400,
                }}
              >
                {l.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
