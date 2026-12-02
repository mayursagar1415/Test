"use client";
import { useEffect, useState } from "react";
import { HelpCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function SupportTab() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [category, setCategory] = useState("Image Accuracy Related Issue");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const load = async () => {
    const res = await apiFetch("/api/support/tickets");
    setTickets(res.tickets || []);
  };

  useEffect(() => {
    load();
  }, []);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    await apiFetch("/api/support/tickets", {
      method: "POST",
      body: JSON.stringify({ category, subject, description }),
    });
    setSubject("");
    setDescription("");
    load();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submitTicket} className="p-6 rounded-2xl bg-[#232426] border border-[#3D3D3D] space-y-4">
        <div className="flex items-center gap-2 font-bold text-white">
          <HelpCircle className="w-5 h-5 text-[#4285F4]" /> Help & Support
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white">
          <option>Image Accuracy Related Issue</option>
          <option>Payment Related Issues</option>
          <option>Business Related</option>
          <option>Other&apos;s</option>
        </select>
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2.5 text-sm text-white"
        />
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe your issue..."
          className="w-full bg-[#161616] border border-[#3D3D3D] rounded-xl p-3 text-sm text-white"
        />
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#4285F4] text-sm font-bold text-white cursor-pointer">
          Submit Ticket
        </button>
      </form>

      <div className="space-y-2">
        {tickets.map((t) => (
          <div key={t.id} className="p-4 rounded-2xl bg-[#232426] border border-[#3D3D3D] flex items-center justify-between">
            <div>
              <div className="font-bold text-sm text-white">{t.subject}</div>
              <div className="text-xs text-white/50">{t.category} • {t.description}</div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[#57B557]/20 text-[#57B557] font-bold">{t.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
