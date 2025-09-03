import { useCallback, useRef, useState } from "react";
import type { UploadResponse } from "@shared/api";

export function UploadArea() {
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (!e.dataTransfer.files?.length) return;
    await upload(e.dataTransfer.files[0]);
  }, []);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await upload(file);
  };

  const upload = async (file: File) => {
    setError(null);
    if (file.size > 100 * 1024 * 1024) {
      setError("Max file size is 100MB");
      return;
    }
    setProgress(0);
    setResult(null);

    const form = new FormData();
    form.append("file", file);

    await new Promise<void>((resolve) => setTimeout(resolve, 200));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onload = () => {
      try {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText) as UploadResponse;
          setResult(data);
        } else {
          const data = JSON.parse(xhr.responseText);
          setError(data?.error || "Upload failed");
        }
      } catch (e) {
        setError("Upload failed");
      }
      setProgress(null);
    };
    xhr.onerror = () => {
      setError("Network error");
      setProgress(null);
    };
    xhr.send(form);
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`relative rounded-2xl border border-white/10 p-10 text-center transition-all backdrop-blur-xl bg-white/5 dark:bg-black/20 shadow-2xl ${dragOver ? "ring-2 ring-purple-500/60 scale-[1.01]" : ""}`}
      >
        <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-white/10 to-transparent opacity-60" />
        <div className="relative z-10">
          <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-purple-500 shadow-xl flex items-center justify-center text-white text-2xl font-bold">
            ⤓
          </div>
          <h2 className="text-2xl font-bold">Drag & Drop to Upload</h2>
          <p className="text-sm text-muted-foreground mt-2">or click to select a file (max 100MB)</p>
          <button
            onClick={() => inputRef.current?.click()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-purple-500 px-5 py-3 text-white font-semibold shadow-lg hover:opacity-95 active:opacity-90"
          >
            Choose File
          </button>
          <input ref={inputRef} type="file" className="hidden" onChange={onChange} />

          {progress !== null && (
            <div className="mt-6">
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-2 bg-gradient-to-r from-primary to-purple-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 text-sm text-muted-foreground">Uploading {progress}%</div>
            </div>
          )}

          {error && <div className="mt-4 text-sm text-red-400">{error}</div>}

          {result && (
            <div className="mt-8 text-left space-y-4">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                <div className="text-sm text-muted-foreground">Share this code and password</div>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-black/30 px-3 py-2 font-mono text-lg tracking-widest">{result.code}</div>
                  <div className="rounded-lg bg-black/30 px-3 py-2 font-mono text-lg tracking-widest">{result.password}</div>
                </div>
                <div className="mt-3 flex gap-3">
                  <button onClick={() => copy(result.code)} className="rounded-md border border-white/10 px-3 py-2 text-sm hover:bg-white/10">Copy code</button>
                  <button onClick={() => copy(result.password)} className="rounded-md border border-white/10 px-3 py-2 text-sm hover:bg-white/10">Copy password</button>
                </div>
              </div>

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
                href="/access"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-purple-500 px-5 py-3 text-white font-semibold shadow-lg hover:opacity-95"
              >
                Go to Access Page
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
