import { useState } from "react";
import { Link } from "react-router";
import useStreamyUser from "@/hooks/useStreamyUser";

// Komponen Modal Login untuk Guest
function LoginPromptModal({ isOpen, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[#333] rounded-2xl p-8 max-w-sm w-full mx-4 text-center">
        <div className="text-4xl mb-4">🎵</div>
        <h2 className="text-white text-xl font-bold mb-2">
          Nikmati Musik Tanpa Batas
        </h2>
        <p className="text-[#B3B3B3] text-sm mb-6">
          Login atau buat akun gratis untuk mulai memutar musik dan mengakses
          semua fitur Streamy.
        </p>
        <div className="space-y-3">
          <Link
            to="/account/signup"
            className="block w-full bg-[#E50914] text-white py-3 rounded-lg font-bold hover:bg-[#f40a16] transition-all"
          >
            Buat Akun Gratis
          </Link>
          <Link
            to="/account/signin"
            className="block w-full bg-transparent border border-[#555] text-white py-3 rounded-lg font-bold hover:border-white transition-all"
          >
            Masuk
          </Link>
        </div>
        <button
          onClick={onClose}
          className="mt-4 text-[#B3B3B3] text-sm hover:text-white transition-colors"
        >
          Lanjutkan sebagai Tamu
        </button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { user, isAuthenticated, isGuest, isLoading } = useStreamyUser();
  const [showLoginModal, setShowLoginModal] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex items-center justify-center">
        <div className="text-white text-xl animate-pulse">Loading Streamy...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white">
      {/* Banner khusus untuk Guest - OPSIONAL */}
      {isGuest && (
        <div className="bg-gradient-to-r from-[#E50914] to-[#b0060f] text-white text-center py-3 px-4">
          <span className="text-sm font-medium">
            Kamu sedang menjelajahi sebagai Tamu.{" "}
            <Link
              to="/account/signin"
              className="font-bold underline hover:no-underline"
            >
              Login
            </Link>{" "}
            atau{" "}
            <Link
              to="/account/signup"
              className="font-bold underline hover:no-underline"
            >
              Daftar
            </Link>{" "}
            untuk akses penuh!
          </span>
        </div>
      )}

      {/* Header dihapus karena sudah ada di Navbar.jsx */}

      {/* Konten Utama */}
      <main className="px-8 py-6">
        {/* Hero Section */}
        <section className="mb-10">
          <h1 className="text-3xl font-bold mb-1">
            {isAuthenticated ? `Selamat datang kembali, ${user?.name?.split(" ")[0]}! 👋` : "Selamat Datang di Streamy 🎵"}
          </h1>
          <p className="text-[#B3B3B3] text-sm">
            {isAuthenticated
              ? "Lanjutkan mendengarkan favoritmu."
              : "Jelajahi musik terbaik. Login untuk pengalaman penuh."}
          </p>
        </section>

        {/* Featured Content - Bisa dilihat semua orang */}
        <section className="mb-10">
          <h2 className="text-xl font-bold mb-4">🔥 Trending Sekarang</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-[#1a1a1a] rounded-xl p-3 hover:bg-[#252525] transition-colors group cursor-pointer relative"
                onClick={() => !isAuthenticated && setShowLoginModal(true)}
              >
                <div className="aspect-square bg-gradient-to-br from-[#E50914]/30 to-purple-900/30 rounded-lg mb-3 flex items-center justify-center relative overflow-hidden">
                  <span className="text-3xl">🎵</span>
                  {isGuest && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                      <span className="text-white text-xs font-bold text-center px-2">
                        🔒 Login untuk putar
                      </span>
                    </div>
                  )}
                  {isAuthenticated && (
                    <div className="absolute bottom-2 right-2 w-10 h-10 bg-[#E50914] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 shadow-lg">
                      <span className="text-white text-sm">▶</span>
                    </div>
                  )}
                </div>
                <p className="text-white text-sm font-medium truncate">Lagu #{i}</p>
                <p className="text-[#B3B3B3] text-xs truncate">Artis #{i}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section khusus untuk user yang sudah login */}
        {isAuthenticated && (
          <section className="mb-10">
            <h2 className="text-xl font-bold mb-4">📋 Playlist Kamu</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-[#1a1a1a] rounded-xl p-4 hover:bg-[#252525] transition-colors cursor-pointer">
                  <div className="aspect-square bg-gradient-to-br from-purple-600/30 to-blue-600/30 rounded-lg mb-3 flex items-center justify-center">
                    <span className="text-3xl">📁</span>
                  </div>
                  <p className="text-white text-sm font-medium">Playlist #{i}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CTA untuk guest */}
        {isGuest && (
          <section className="bg-gradient-to-r from-[#1a0505] to-[#1a1a2e] border border-[#E50914]/20 rounded-2xl p-8 text-center">
            <h2 className="text-2xl font-bold mb-2">Buka Semua Fitur Streamy</h2>
            <p className="text-[#B3B3B3] mb-6 max-w-md mx-auto">
              Buat playlist, putar musik tanpa batas, ikuti artis favorit, dan nikmati kualitas audio premium.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                to="/account/signup"
                className="bg-[#E50914] text-white px-8 py-3 rounded-full font-bold hover:bg-[#f40a16] transition-all"
              >
                Mulai Gratis
              </Link>
              <Link
                to="/account/signin"
                className="border border-[#555] text-white px-8 py-3 rounded-full font-bold hover:border-white transition-all"
              >
                Sudah Punya Akun?
              </Link>
            </div>
          </section>
        )}
      </main>

      {/* Modal Login Prompt */}
      <LoginPromptModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </div>
  );
}