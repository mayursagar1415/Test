"use client";
import { useEffect, useState } from "react";
import { Users, Copy, Check } from "lucide-react";
import { apiFetch } from "@/lib/api";

export function AffiliateTab() {
  const [data, setData] = useState<any>(null);
  const [amount, setAmount] = useState(1000);
  const [method, setMethod] = useState<"UPI" | "BANK">("UPI");
  const [destination, setDestination] = useState("mayur@upi");
  const [copied, setCopied] = useState(false);

  const load = async () => {
    const res = await apiFetch("/api/affiliate");
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/affiliate/payout", {
      method: "POST",
      body: JSON.stringify({ amount, method, destination }),
    });
    await load();
  };

  if (!data) return <div className="text-sm text-white/50">Loading affiliate stats...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#232426] border border-[#3D3D3D]">
          <div className="text-xs text-white/50">Available Balance</div>
          <div className="text-2xl font-bold text-[#DDEF93] mt-1">₹{data.availableBalance}</div>
        </div>
        <div className="p-5 rounded-2xl bg-[#232426] border border-[#3D3D3D]">
          <div className="text-xs text-white/50">Total Earned</div>
          <div className="text-2xl font-bold text-white mt-1">₹{data.totalEarned}</div>
        </div>
        <div className="p-5 rounded-2xl bg-[#232426] border border-[#3D3D3D]">
          <div className="text-xs text-white/50">Active Referrals</div>
          <div className="text-2xl font-bold text-[#4285F4] mt-1">{data.referralsCount}</div>
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#232426] border border-[#3D3D3D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs text-white/50">Your Referral Link</div>
          <div className="text-sm font-mono text-white mt-1">{data.referralLink}</div>
        </div>
        <button
          onClick={() => {
            navigator.clipboard.writeText(data.referralLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4285F4] text-xs font-bold text-white cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy Link"}
        </button>
      </div>

      <form onSubmit={requestPayout} className="p-6 rounded-2xl bg-[#232426] border border-[#3D3D3D] space-y-4">
        <div className="flex items-center gap-2 font-bold text-white">
          <Users className="w-4 h-4 text-[#DDEF93]" /> Request Payout
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2 text-sm text-white" />
          <select value={method} onChange={(e) => setMethod(e.target.value as any)} className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2 text-sm text-white">
            <option value="UPI">UPI</option>
            <option value="BANK">BANK</option>
          </select>
          <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="UPI ID or Bank Account" className="bg-[#161616] border border-[#3D3D3D] rounded-xl px-3 py-2 text-sm text-white" />
        </div>
        <button type="submit" className="px-5 py-2 rounded-xl bg-[#57B557] text-[#131416] text-xs font-bold cursor-pointer">
          Request Payout
        </button>
      </form>

      <div className="space-y-2">
        {data.payouts?.map((p: any) => (
          <div key={p.id} className="p-3.5 rounded-xl bg-[#232426] border border-[#3D3D3D] flex items-center justify-between text-xs">
            <span>₹{p.amount} via {p.method} ({p.destination})</span>
            <span className="px-2 py-0.5 rounded bg-[#4285F4]/20 text-[#4285F4] font-bold">{p.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
