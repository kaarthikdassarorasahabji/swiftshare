import { Header } from "@/components/Header";
import { UploadArea } from "@/components/UploadArea";

export default function Index() {
  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_600px_at_80%_-10%,rgba(168,85,247,0.25),transparent),radial-gradient(1000px_500px_at_0%_0%,rgba(59,130,246,0.25),transparent)] bg-background text-foreground">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <section className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
            SwiftShare AI
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Temporary file sharing with AI summaries, image captions, smart tags, and malware scanning.
          </p>
          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
            <span className="rounded-full border border-white/10 px-3 py-1 backdrop-blur">100MB max</span>
            <span className="rounded-full border border-white/10 px-3 py-1 backdrop-blur">24h expiry</span>
            <span className="rounded-full border border-white/10 px-3 py-1 backdrop-blur">One-time download</span>
            <span className="rounded-full border border-white/10 px-3 py-1 backdrop-blur">AI-powered</span>
          </div>
        </section>

        <section className="mt-12">
          <UploadArea />
        </section>

        <section className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Feature title="AI Document Summaries" desc="Summarize PDFs, DOCX, and TXT files to preview the essence before downloading."/>
          <Feature title="AI Image Descriptions" desc="Get smart captions for images using Google Vision API."/>
          <Feature title="AI Security Scan" desc="VirusTotal checks help block malware before it reaches your device."/>
        </section>
      </main>
    </div>
  );
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-white/10 p-6 backdrop-blur-xl bg-white/5 shadow-xl">
      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-purple-500 mb-4" />
      <div className="font-semibold">{title}</div>
      <div className="text-sm text-muted-foreground mt-1">{desc}</div>
    </div>
  );
}
