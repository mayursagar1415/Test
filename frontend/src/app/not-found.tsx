import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#1A1B1E] text-white flex flex-col items-center justify-center p-6">
      <h1 className="text-2xl font-bold">Page Not Found</h1>
      <Link href="/home?tab=dashboard" className="mt-4 px-4 py-2 rounded-xl bg-[#4285F4] text-sm font-semibold">
        Back to Dashboard
      </Link>
    </div>
  );
}
