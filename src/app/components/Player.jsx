import { useState } from "react";
import useStreamyUser from "@/hooks/useStreamyUser";
import { Link } from "react-router";

export default function Player({ track }) {
  const { isAuthenticated } = useStreamyUser();
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  const handlePlay = () => {
    if (!isAuthenticated) {
      setShowLoginPrompt(true);
      return;
    }
    // Logika play musik kamu di sini...
  };

  if (!isAuthenticated) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-[#181818] border-t border-[#282828] p-4 flex items-center justify-between">
        <p className="text-[#B3B3B3] text-sm">
          🎵 Dengarkan musik tanpa batas —{" "}
          <Link to="/account/signin" className="text-white font-bold hover:text-[#E50914]">
            Login sekarang
          </Link>
        </p>
        <Link
          to="/account/signup"
          className="bg-white text-black px-6 py-2 rounded-full text-sm font-bold hover:bg-[#e0e0e0] transition-all"
        >
          Daftar Gratis
        </Link>
      </div>
    );
  }

  // Player normal untuk user yang sudah login
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#181818] border-t border-[#282828] p-4">
      {/* Player controls kamu di sini */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white font-medium">{track?.title ?? "Lagu sedang diputar"}</p>
          <p className="text-[#B3B3B3] text-sm">{track?.artist ?? "Artis"}</p>
        </div>
        <div className="flex items-center gap-4">
          <button className="text-white hover:text-[#E50914] transition-colors">⏮</button>
          <button 
            onClick={handlePlay}
            className="w-12 h-12 bg-[#E50914] rounded-full flex items-center justify-center hover:bg-[#f40a16] transition-all"
          >
            ▶
          </button>
          <button className="text-white hover:text-[#E50914] transition-colors">⏭</button>
        </div>
      </div>
    </div>
  );
}