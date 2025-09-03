import { useState } from "react";
import type { LookupResponse } from "@shared/api";
import { Header } from "@/components/Header";

export default function Access() {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Lookup failed");
      setResult(data as LookupResponse);
    } catch (e: any) {
      setError(e?.message || "Lookup failed");
    } finally {
      setLoading(false);
    }
  };

  const downloadHref = result ? `/api/download/${encodeURIComponent(code)}?password=${encodeURIComponent(password)}` : "#";

  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_600px_at_80%_-10%,rgba(168,85,247,0.2),transparent),radial-gradient(1000px_500px_at_0%_0%,rgba(59,130,246,0.2),transparent)] bg-background text-foreground">
      <Header />
      <div className="min-h-[calc(100vh-72px)] container mx-auto px-4 py-10">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-white/10 p-8 backdrop-blur-xl bg-white/5 shadow-2xl">
            <h1 className="text-2xl font-bold">Access your file</h1>
            <p className="text-sm text-muted-foreground mt-2">Enter the 6-digit code and password to securely download.</p>
            <form onSubmit={lookup} className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                className="rounded-lg border border-white/10 bg-black/20 px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500"
                inputMode="numeric"
              />
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="rounded-lg border border-white/10 bg-black/20 px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-gradient-to-r from-primary to-purple-500 px-4 py-3 font-semibold text-white shadow-lg hover:opacity-95 disabled:opacity-70"
              >
                {loading ? "Checking..." : "Unlock"}
              </button>
            </form>
            {error && <div className="mt-4 text-sm text-red-400">{error}</div>}

            {result && (
              <div className="mt-8 space-y-4">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                  <div className="text-sm text-muted-foreground">File</div>
                  <div className="mt-1 font-medium">{result.file.name}</div>
                  <div className="text-xs text-muted-foreground">{(result.file.size / 1024 / 1024).toFixed(2)} MB · {result.file.contentType}</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur space-y-2">
                  <div className="text-sm text-muted-foreground">AI Insights</div>
                  {result.ai?.summary && <div className="text-sm leading-relaxed">{result.ai.summary}</div>}
                  {result.ai?.imageDescription && (
                    <div className="text-sm leading-relaxed">{result.ai.imageDescription}</div>
                  )}
                  {result.ai?.tags && result.ai.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {result.ai.tags.map((t) => (
                        <span key={t} className="rounded-full bg-white/10 px-3 py-1 text-xs">{t}</span>
                      ))}
                    </div>
                  )}
                  {result.ai?.scanned && (
                    <div className="text-xs text-muted-foreground">Security: {result.ai.scanned}</div>
                  )}
                </div>
                <a
                  href={downloadHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 px-5 py-3 text-white font-semibold shadow-lg hover:opacity-95"
                >
                  Download File
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
