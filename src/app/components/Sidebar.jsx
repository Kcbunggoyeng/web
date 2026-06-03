"use client";
import { useEffect, useState } from "react";
import {
  Home,
  Music2,
  Film,
  Heart,
  ListMusic,
  Upload,
  Library,
  BarChart2,
  CreditCard,
  User,
  LogOut,
  ShieldCheck,
  Disc3,
  Shield,
  Cpu,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const NavItem = ({ icon: Icon, label, href, active, tag }) => (
  <a
    href={href}
    className={`flex items-center justify-between gap-3 px-4 py-2.5 mx-2 rounded-lg group transition-all duration-150 ${
      active
        ? "bg-white/5 text-white"
        : "text-[#555] hover:text-white hover:bg-white/3"
    }`}
  >
    <div className="flex items-center gap-3 min-w-0">
      <Icon
        size={16}
        className={`flex-shrink-0 transition-colors ${active ? "text-[#E50914]" : "group-hover:text-[#E50914]"}`}
      />
      <span
        className="text-[13px] font-semibold truncate"
        style={{ fontFamily: "'Poppins', sans-serif" }}
      >
        {label}
      </span>
    </div>
    {tag && (
      <span className="text-[8px] font-black bg-[#E50914]/15 text-[#E50914] px-1.5 py-0.5 rounded uppercase tracking-wider flex-shrink-0">
        {tag}
      </span>
    )}
  </a>
);

const SectionLabel = ({ children }) => (
  <p
    className="px-6 mb-1 mt-5 text-[9px] font-black text-[#2a2a2a] uppercase tracking-[0.15em]"
    style={{ fontFamily: "'Poppins', sans-serif" }}
  >
    {children}
  </p>
);

export default function Sidebar() {
  const { data: user } = useStreamyUser();
  const [path, setPath] = useState("");

  useEffect(() => {
    setPath(window.location.pathname);
    const handler = () => setPath(window.location.pathname);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  if (
    path.startsWith("/account") ||
    path.startsWith("/stream/") ||
    path.startsWith("/live/")
  )
    return null;

  const isCreator = user?.role === "creator" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  return (
    <aside
      className="w-[216px] flex flex-col h-full shrink-0"
      style={{
        background: "#0B0B0F",
        borderRight: "1px solid rgba(255,255,255,0.04)",
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <div className="px-5 py-5 border-b border-[#111]">
        <a href="/" className="flex items-center gap-2.5">
          <Disc3 size={18} className="text-[#E50914]" />
          <span
            className="text-white text-lg font-black"
            style={{ letterSpacing: "-0.04em" }}
          >
            Streamy
          </span>
        </a>
        <p className="text-[9px] text-[#2a2a2a] mt-1 font-medium tracking-wider">
          Closed Streaming Platform
        </p>
      </div>

      <nav
        className="flex-1 py-3 overflow-y-auto"
        style={{ scrollbarWidth: "none" }}
      >
        <SectionLabel>Discover</SectionLabel>
        <NavItem icon={Home} label="Home" href="/" active={path === "/"} />
        <NavItem
          icon={Music2}
          label="Music"
          href="/stream/music"
          active={path.startsWith("/stream/music")}
        />
        <NavItem
          icon={Film}
          label="Video"
          href="/stream/video"
          active={path.startsWith("/stream/video")}
        />

        <SectionLabel>Library</SectionLabel>
        <NavItem
          icon={Heart}
          label="Favorites"
          href="/favorites"
          active={path === "/favorites"}
        />
        <NavItem
          icon={ListMusic}
          label="Playlists"
          href="/playlists"
          active={path === "/playlists"}
        />

        {isCreator && (
          <>
            <SectionLabel>Creator</SectionLabel>
            <NavItem
              icon={BarChart2}
              label="Studio"
              href="/creator"
              active={path === "/creator"}
              tag="PRO"
            />
            <NavItem
              icon={Upload}
              label="Upload"
              href="/creator/upload"
              active={path === "/creator/upload"}
            />
            <NavItem
              icon={Library}
              label="My Uploads"
              href="/creator/uploads"
              active={path === "/creator/uploads"}
            />
            <NavItem
              icon={BarChart2}
              label="Analytics"
              href="/creator/analytics"
              active={path === "/creator/analytics"}
            />
          </>
        )}

        {isAdmin && (
          <>
            <SectionLabel>Admin</SectionLabel>
            <NavItem
              icon={ShieldCheck}
              label="Moderation"
              href="/admin/dashboard"
              active={path === "/admin/dashboard"}
            />
            <NavItem
              icon={Shield}
              label="Security Logs"
              href="/admin/security"
              active={path === "/admin/security"}
            />
            <NavItem
              icon={Cpu}
              label="Transcode Queue"
              href="/admin/transcode"
              active={path === "/admin/transcode"}
            />
          </>
        )}

        <SectionLabel>Account</SectionLabel>
        <NavItem
          icon={CreditCard}
          label="Subscription"
          href="/subscription"
          active={path === "/subscription"}
        />
        <NavItem
          icon={User}
          label="Profile"
          href="/profile"
          active={path === "/profile"}
        />
        <NavItem
          icon={LogOut}
          label="Sign Out"
          href="/account/logout"
          active={false}
        />
      </nav>

      <div className="p-3 border-t border-[#111]">
        <a
          href="/subscription"
          className="block p-3 rounded-xl bg-[#0f0f0f] border border-[#1a1a1a] hover:border-[#2a2a2a] transition-all group"
        >
          {user?.subscription_status === "active" ? (
            <>
              <p className="text-[9px] font-black text-[#333] uppercase tracking-widest mb-1">
                Current Plan
              </p>
              <p className="text-[12px] font-bold text-white">
                {user.plan_name || "Active"}
              </p>
            </>
          ) : (
            <>
              <p className="text-[9px] font-black text-[#333] uppercase tracking-widest mb-1">
                Free Plan
              </p>
              <p className="text-[11px] font-semibold text-[#E50914]">
                Upgrade to Creator →
              </p>
            </>
          )}
        </a>
      </div>
    </aside>
  );
}
