import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-background/60 border-b border-white/10">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <a href="/" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-purple-500 shadow-lg rotate-12" />
          <div>
            <div className="text-lg font-extrabold tracking-tight">SwiftShare AI</div>
            <div className="text-xs text-muted-foreground">Temporary. Smart. Secure.</div>
          </div>
        </a>
        <nav className="flex items-center gap-3">
          <a href="/access" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Access</a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
