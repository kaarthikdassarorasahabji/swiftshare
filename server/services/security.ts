export type ScanResult = {
  status: "clean" | "malicious" | "unknown";
  details?: string;
};

export async function scanWithVirusTotal(fileBuffer: Buffer, filename: string): Promise<ScanResult> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) return { status: "unknown" };
  try {
    const form = new FormData();
    const ab = fileBuffer.buffer.slice(fileBuffer.byteOffset, fileBuffer.byteOffset + fileBuffer.byteLength) as ArrayBuffer;
    form.append("file", new Blob([new Uint8Array(ab)]), filename);
    const res = await fetch("https://www.virustotal.com/api/v3/files", {
      method: "POST",
      headers: { "x-apikey": apiKey },
      body: form as any,
    });
    if (!res.ok) return { status: "unknown", details: await res.text() };
    const data = (await res.json()) as any;
    const analysisId = data.data?.id;
    if (!analysisId) return { status: "unknown" };
    // poll result
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const r2 = await fetch(`https://www.virustotal.com/api/v3/analyses/${analysisId}`, {
        headers: { "x-apikey": apiKey },
      });
      if (!r2.ok) continue;
      const d2 = (await r2.json()) as any;
      const stats = d2.data?.attributes?.stats;
      const status = d2.data?.attributes?.status;
      if (status === "completed" && stats) {
        const malicious = (stats.malicious || 0) + (stats.suspicious || 0);
        return malicious > 0
          ? { status: "malicious", details: JSON.stringify(stats) }
          : { status: "clean", details: JSON.stringify(stats) };
      }
    }
    return { status: "unknown" };
  } catch (e: any) {
    return { status: "unknown", details: e?.message };
  }
}
