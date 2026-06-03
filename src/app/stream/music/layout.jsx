"use client";
import { useState, useEffect } from "react";
import {
  Home,
  Library,
  Heart,
  ListMusic,
  Search,
  User,
  BarChart2,
  ChevronLeft,
  Disc3,
  Mic2,
  CreditCard,
  Upload,
  ArrowUpRight,
} from "lucide-react";
import Player from "@/app/components/Player";
import useStreamyUser from "@/hooks/useStreamyUser";

const NavItem = ({ icon: Icon, label, href, active }) => (
  <a
    href={href}
    className={`flex items-center gap-3 px-4 py-2.5 mx-1.5 rounded-lg transition-all duration-150 group ${active ? "bg-white/5 text-white" : "text-[#444] hover:text-white hover:bg-white/3"}`}
  >
    <Icon
      size={15}
      className={`flex-shrink-0 transition-colors ${active ? "text-[#E50914]" : "group-hover:text-[#E50914]"}`}
    />
    <span
      className="text-[13px] font-semibold"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      {label}
    </span>
  </a>
);

const SectionLabel = ({ children }) => (
  <p className="px-5 mb-1 mt-5 text-[9px] font-black text-[#252525] uppercase tracking-[0.15em]">
    {children}
  </p>
);

function MusicSidebar({ pathname }) {
  const { data: user } = useStreamyUser();
  const isCreator = user?.role === "creator" || user?.role === "admin";
  return (
    <aside className="w-52 bg-[#060606] flex flex-col h-full shrink-0 border-r border-[#111]">
      <div className="px-4 pt-4 pb-3 border-b border-[#111]">
        <a
          href="/"
          className="flex items-center gap-1.5 mb-3 text-[#2a2a2a] hover:text-[#444] transition-colors"
        >
          <ChevronLeft size={13} />
          <span
            className="text-[10px] font-bold uppercase tracking-widest"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            Main
          </span>
        </a>
        <div className="flex items-center gap-2">
          <Disc3 size={16} className="text-[#E50914]" />
          <span
            className="text-white font-black text-base"
            style={{
              fontFamily: "'Poppins', sans-serif",
              letterSpacing: "-0.03em",
            }}
          >
            Music
          </span>
        </div>
      </div>
      <nav
        className="flex-1 py-2 overflow-y-auto"
        style={{ scrollbarWidth: "none" }}
      >
        <SectionLabel>Browse</SectionLabel>
        <NavItem
          icon={Home}
          label="Home"
          href="/stream/music"
          active={pathname === "/stream/music"}
        />
        <NavItem
          icon={Library}
          label="Library"
          href="/stream/music/library"
          active={pathname.includes("/library")}
        />
        <NavItem
          icon={Disc3}
          label="Albums"
          href="/stream/music/albums"
          active={pathname.includes("/albums")}
        />
        <NavItem
          icon={Mic2}
          label="Artists"
          href="/stream/music/artists"
          active={pathname.includes("/artists")}
        />
        <SectionLabel>Your Music</SectionLabel>
        <NavItem
          icon={ListMusic}
          label="Playlists"
          href="/playlists"
          active={false}
        />
        <NavItem
          icon={Heart}
          label="Favorites"
          href="/favorites"
          active={false}
        />
        {isCreator && (
          <>
            <SectionLabel>Creator</SectionLabel>
            <NavItem
              icon={Upload}
              label="Upload Music"
              href="/creator/upload"
              active={false}
            />
            <NavItem
              icon={BarChart2}
              label="Analytics"
              href="/creator/analytics"
              active={false}
            />
          </>
        )}
        <SectionLabel>Account</SectionLabel>
        <NavItem icon={User} label="Profile" href="/profile" active={false} />
        <NavItem
          icon={CreditCard}
          label="Subscription"
          href="/subscription"
          active={false}
        />
      </nav>
      <div className="p-3 border-t border-[#111]">
        <a
          href="/stream/video"
          className="flex items-center justify-between p-3 rounded-xl bg-[#0f0f0f] border border-[#151515] hover:border-[#1f1f1f] transition-all group"
        >
          <span
            className="text-[10px] font-semibold text-[#2a2a2a] group-hover:text-[#444] transition-colors"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            Switch to Video
          </span>
          <ArrowUpRight
            size={12}
            className="text-[#222] group-hover:text-[#333]"
          />
        </a>
      </div>
    </aside>
  );
}

export default function MusicLayout({ children }) {
  const [pathname, setPathname] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    setPathname(window.location.pathname);
    const handler = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);
  return (
    <div
      className="h-screen bg-[#0c0c0c] text-white flex flex-col overflow-hidden"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <header
        className="bg-[#060606] border-b border-[#111] flex items-center px-5 gap-4 shrink-0 z-20"
        style={{ height: "50px" }}
      >
        <div className="flex-1 max-w-lg mx-auto relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2a2a2a]"
          />
          <input
            type="text"
            placeholder="Search songs, artists, albums..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111] border border-[#181818] focus:border-[#2a2a2a] rounded-full py-1.5 pl-8 pr-4 text-[13px] text-white placeholder-[#2a2a2a] outline-none transition-all"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          />
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <MusicSidebar pathname={pathname} />
        <main
          className="flex-1 overflow-y-auto"
          style={{
            paddingBottom: "88px",
            scrollbarWidth: "thin",
            scrollbarColor: "#1a1a1a transparent",
          }}
        >
          {children}
        </main>
      </div>
      <Player />
    </div>
  );
}
