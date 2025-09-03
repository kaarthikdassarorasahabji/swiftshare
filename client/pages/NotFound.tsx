import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Header } from "@/components/Header";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="min-h-[calc(100vh-72px)] flex items-center justify-center">
        <div className="text-center rounded-2xl border border-white/10 p-10 backdrop-blur-xl bg-white/5 shadow-2xl">
          <h1 className="text-6xl font-extrabold mb-2">404</h1>
          <p className="text-lg text-muted-foreground mb-6">Oops! Page not found</p>
          <a href="/" className="inline-flex items-center rounded-xl bg-gradient-to-r from-primary to-purple-500 px-5 py-3 text-white font-semibold shadow-lg hover:opacity-95">
            Return to Home
          </a>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
