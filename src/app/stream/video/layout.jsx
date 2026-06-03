"use client";
import { useState, useEffect } from "react";
import { Search, User, Menu, X } from "lucide-react";

function VideoTopNav({ pathname }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    {
      label: "Home",
      href: "/stream/video",
      active: pathname === "/stream/video",
    },
    {
      label: "Library",
      href: "/stream/video/library",
      active: pathname.includes("/library"),
    },
    {
      label: "Movies",
      href: "/stream/video/movies",
      active: pathname.includes("/movies"),
    },
    {
      label: "Series",
      href: "/stream/video/series",
      active: pathname.includes("/series"),
    },
    { label: "Favorites", href: "/favorites", active: false },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? "bg-[#141414]/98 backdrop-blur-sm shadow-2xl" : "bg-gradient-to-b from-black/70 to-transparent"}`}
    >
      <div className="flex items-center justify-between px-8 h-16">
        <div className="flex items-center gap-10">
          <a href="/">
            <span
              className="text-[#E50914] text-xl font-black tracking-tight"
              style={{
                fontFamily: "'Poppins', sans-serif",
                letterSpacing: "-0.04em",
              }}
            >
              Streamy
            </span>
          </a>
          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`text-[13px] font-semibold transition-colors ${link.active ? "text-white" : "text-[#999] hover:text-white"}`}
                style={{ fontFamily: "'Poppins', sans-serif" }}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-5">
          <button className="text-[#888] hover:text-white transition-colors">
            <Search size={17} />
          </button>
          <a
            href="/stream/music"
            className="hidden md:block text-[10px] font-bold text-[#444] hover:text-white uppercase tracking-widest transition-colors"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            Music →
          </a>
          <a href="/profile">
            <div className="w-7 h-7 bg-[#E50914] rounded-full flex items-center justify-center">
              <User size={13} className="text-white" />
            </div>
          </a>
          <button
            className="md:hidden text-[#888]"
            onClick={() => setMobileMenu((m) => !m)}
          >
            {mobileMenu ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      {mobileMenu && (
        <div className="md:hidden bg-[#141414]/98 border-t border-[#1f1f1f] px-8 py-4 space-y-2">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`block text-[13px] font-semibold py-2 ${link.active ? "text-white" : "text-[#888]"}`}
              style={{ fontFamily: "'Poppins', sans-serif" }}
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}

export default function VideoLayout({ children }) {
  const [pathname, setPathname] = useState("");
  useEffect(() => {
    setPathname(window.location.pathname);
    const handler = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);
  return (
    <div
      className="min-h-screen bg-[#141414] text-white"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <VideoTopNav pathname={pathname} />
      <main className="pt-16">{children}</main>
    </div>
  );
}
