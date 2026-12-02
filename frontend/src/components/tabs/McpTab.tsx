"use client";
import { useEffect, useState } from "react";
import { Bot, Play, Copy, Check } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function McpTab() {
  const [tools, setTools] = useState<any[]>([]);
  const [selectedTool, setSelectedTool] = useState<string>("list_projects");
  const [argsText, setArgsText] = useState<string>("{}");
  const [output, setOutput] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiFetch("/api/mcp/tools").then((d) => {
      setTools(d.tools || []);
      if (d.tools?.[0]) {
        setSelectedTool(d.tools[0].name);
      }
    });
  }, []);

  const runTool = async () => {
    setRunning(true);
    try {
      const parsed = JSON.parse(argsText || "{}");
      const res = await apiFetch("/api/mcp/call", {
        method: "POST",
        body: JSON.stringify({ name: selectedTool, arguments: parsed }),
      });
      setOutput(JSON.stringify(res, null, 2));
    } catch (err: any) {
      setOutput(JSON.stringify({ error: err.message }, null, 2));
    } finally {
      setRunning(false);
    }
  };

  const mcpConfig = JSON.stringify(
    {
      mcpServers: {
        "autodraft-studio": {
          command: "node",
          args: ["c:/Users/Mayur/OneDrive/Desktop/Autofraft/mcp-server/index.js"],
        },
      },
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <Bot className="w-5 h-5 text-[#DDEF93]" /> Integrated MCP Server (AI Agent Ready)
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(mcpConfig);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#303031] text-xs font-semibold text-[#DDEF93] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied Config" : "Copy mcpServers JSON"}
          </button>
        </div>
        <p className="text-xs text-white/60">
          Any AI agent (Antigravity, Claude Desktop, Cursor) can connect via stdio (`mcp-server/index.js`) or HTTP (`/api/mcp/tools`, `/api/mcp/call`) to read/write local JSON state and generate assets.
        </p>
        <pre className="bg-[#161616] border border-[#3D3D3D] rounded-xl p-3 text-[11px] text-[#DDEF93] overflow-x-auto">
          {mcpConfig}
        </pre>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-[#232426] border border-[#3D3D3D] p-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-white/50 mb-2">
            Available MCP Tools ({tools.length})
          </div>
          {tools.map((t) => (
            <button
              key={t.name}
              onClick={() => {
                setSelectedTool(t.name);
                setArgsText("{}");
              }}
              className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer ${
                selectedTool === t.name
                  ? "bg-[#4285F4]/15 border-[#4285F4]/40 text-white"
                  : "bg-[#161616] border-[#3D3D3D]/60 text-white/70 hover:text-white"
              }`}
            >
              <div className="font-mono font-bold text-[#DDEF93]">{t.name}</div>
              <div className="text-[11px] text-white/50 mt-0.5">{t.description}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-[#232426] border border-[#3D3D3D] p-6 space-y-4">
          <div className="font-bold text-sm text-white">
            Execute Tool: <span className="font-mono text-[#DDEF93]">{selectedTool}</span>
          </div>
          <div>
            <label className="text-xs text-white/50 block mb-1">JSON Arguments</label>
            <textarea
              rows={5}
              value={argsText}
              onChange={(e) => setArgsText(e.target.value)}
              className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl p-3 font-mono text-xs text-white"
            />
          </div>
          <button
            onClick={runTool}
            disabled={running}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4285F4] text-xs font-bold text-white cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> {running ? "Running..." : "Invoke MCP Tool"}
          </button>

          {output && (
            <pre className="bg-[#161616] border border-[#3D3D3D] rounded-xl p-4 font-mono text-xs text-[#57B557] overflow-x-auto max-h-80">
              {output}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
