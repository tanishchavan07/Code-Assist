
"use client";

import { useSearchParams } from "next/navigation";

export default function Dashboard() {
  const searchParams = useSearchParams();
  const githubConnected = searchParams.get("github") === "connected";

  return (
    <main className="min-h-screen bg-gray-950 text-white p-10">
      <h1 className="text-3xl font-bold">
        Code Assist Dashboard
      </h1>

      {githubConnected && (
        <div className="mt-6 rounded-lg bg-green-900/30 p-4 text-green-400">
          GitHub connected successfully!
        </div>
      )}
    </main>
  );
}
