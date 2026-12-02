"use client";
import { useEffect, useState } from "react";
import { CreditCard, Check } from "lucide-react";
import { apiFetch } from "@/lib/api";

const PLAN_ICONS: Record<string, string> = {
  Free: "/storage/assets/images/pricing/FreePlanIcon.webp",
  Base: "/storage/assets/images/pricing/BasePlan.webp",
  "Base Yearly": "/storage/assets/images/pricing/BasePlan.webp",
  Pro: "/storage/assets/images/pricing/ProPlan.webp",
  "Pro Yearly": "/storage/assets/images/pricing/ProPlan.webp",
  Enterprise: "/storage/assets/images/pricing/EnterprisePlan.webp",
};

export function BillingTab({ onUserUpdated }: { onUserUpdated: () => void }) {
  const [data, setData] = useState<any>(null);
  const [cycle, setCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");

  const load = async () => {
    const res = await apiFetch("/api/billing");
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const switchPlan = async (plan: any) => {
    await apiFetch("/api/billing/switch", {
      method: "POST",
      body: JSON.stringify({ planName: plan.name, credits: plan.credits, amount: `₹${plan.priceINR}` }),
    });
    await load();
    onUserUpdated();
  };

  if (!data) return <div className="text-sm text-white/50">Loading billing...</div>;

  const plans = data.plans?.[cycle] || [];

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-[#1C1F22] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-white/50">Current Plan</div>
          <div className="text-2xl font-bold text-white mt-1">{data.currentPlan}</div>
          <div className="text-xs text-[#DDEF93] mt-1">
            {data.credits} / {data.maxCredits} credits remaining
          </div>
        </div>
        <div className="flex gap-2 bg-[#131517] p-1 rounded-xl border border-white/10">
          {(["MONTHLY", "YEARLY"] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCycle(c)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                cycle === c ? "bg-[#4285F4] text-white" : "text-white/60"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((p: any) => (
          <div key={p.id} className="rounded-2xl bg-[#1C1F22] border border-white/10 p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={PLAN_ICONS[p.name] || "/storage/assets/images/pricing/ProPlan.webp"}
                  alt={p.name}
                  className="w-10 h-10 rounded-xl object-contain"
                />
                <h3 className="font-bold text-lg text-white">{p.name}</h3>
              </div>
              <div className="text-3xl font-bold text-[#DDEF93] mt-3">
                ₹{p.priceINR} <span className="text-xs text-white/40 font-normal">/ {cycle.toLowerCase()}</span>
              </div>
              <ul className="mt-4 space-y-2">
                {p.features?.map((f: string) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-white/75">
                    <Check className="w-3.5 h-3.5 text-[#57B557] shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={() => switchPlan(p)}
              className="w-full py-2.5 rounded-xl bg-[#4285F4] hover:bg-[#4285F4]/90 text-xs font-bold text-white cursor-pointer"
            >
              Select {p.name}
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-[#1C1F22] border border-white/10 p-6">
        <div className="flex items-center gap-2 font-bold text-white mb-4">
          <CreditCard className="w-4 h-4 text-[#4285F4]" /> Invoice History
        </div>
        <div className="space-y-2">
          {data.invoices?.map((inv: any) => (
            <div key={inv.id} className="flex items-center justify-between text-xs p-3 rounded-xl bg-[#131517]">
              <span className="font-mono text-white/60">{inv.id}</span>
              <span className="text-white">{inv.plan}</span>
              <span className="text-white/50">{inv.date}</span>
              <span className="font-bold text-[#DDEF93]">{inv.amount}</span>
              <span className="px-2 py-0.5 rounded bg-[#57B557]/20 text-[#57B557] font-bold">{inv.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
