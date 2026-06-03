"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Player from "./components/Player";
import { PlayerProvider } from "./components/PlayerContext";
import useStreamyUser from "@/hooks/useStreamyUser";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppShell({ children }) {
  const [path, setPath] = useState(
    typeof window !== "undefined" ? window.location.pathname : "",
  );
  const { isAuthenticated, isLoading } = useStreamyUser();

  useEffect(() => {
    setPath(window.location.pathname);
    const handler = () => setPath(window.location.pathname);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  // Halaman auth (signin/signup/logout) - TAMPILAN MINIMAL
  const isAuthPath = path.startsWith("/account");
  
  // Halaman stream - TAMPILAN MINIMAL (tanpa sidebar/navbar)
  const isStreamPath = path.startsWith("/stream/");

  if (isAuthPath || isStreamPath) {
    return (
      <div
        className="min-h-screen text-white"
        style={{ background: "#0B0B0F" }}
      >
        {children}
      </div>
    );
  }

  // Default main shell — Navbar + Sidebar + Player (hanya untuk user yang sudah login)
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0B0B0F" }}>
        <div className="text-white text-xl animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen text-white"
      style={{
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Inter', system-ui, sans-serif",
        background: "#0B0B0F",
      }}
    >
      <Navbar />
      <div
        style={{
          display: "flex",
          flex: 1,
          overflow: "hidden",
          height: "calc(100vh - 56px)",
        }}
      >
        <Sidebar />
        <main
          style={{
            flex: 1,
            overflowY: "auto",
            paddingBottom: "96px",
            background: "#0B0B0F",
          }}
        >
          {children}
        </main>
      </div>
      <Player />
    </div>
  );
}

export default function RootLayout({ children }) {
  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        <PlayerProvider>
          <AppShell>{children}</AppShell>
        </PlayerProvider>
      </QueryClientProvider>
    </SessionProvider>
  );
}