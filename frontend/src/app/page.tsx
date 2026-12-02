"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RootPage() {
  const router = useRouter();
  useEffect(() => {
    const token = localStorage.getItem("ad_token");
    if (token) {
      router.replace("/home?tab=dashboard");
    } else {
      router.replace("/sign-in");
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-[#1A1B1E] flex items-center justify-center text-white/60 text-sm">
      Loading Autodraft AI Studio...
    </div>
  );
}
