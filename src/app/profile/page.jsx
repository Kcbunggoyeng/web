import {
  ShieldCheck,
  User as UserIcon,
  Mail,
  Calendar,
  AlertCircle,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";
import { useState } from "react";

export default function ProfilePage() {
  const { data: user, refetch } = useStreamyUser();
  const [promoting, setPromoting] = useState(false);

  const handlePromote = async (targetRole) => {
    setPromoting(true);
    try {
      const res = await fetch("/api/user", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: targetRole }),
      });
      if (res.ok) {
        alert(`Role updated to ${targetRole}!`);
        refetch();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPromoting(false);
    }
  };

  if (!user)
    return (
      <div className="p-20 text-center font-black tracking-widest text-[#B3B3B3] uppercase italic">
        Syncing Profile...
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto py-12 px-8">
      <div className="relative mb-20">
        <div className="h-48 bg-gradient-to-r from-[#E50914] to-[#8c060d] rounded-3xl" />
        <div className="absolute -bottom-12 left-12 flex items-end gap-6">
          <div className="w-32 h-32 bg-[#1f1f1f] rounded-2xl border-4 border-[#141414] overflow-hidden shadow-2xl flex items-center justify-center">
            {user.image ? (
              <img
                src={user.image}
                className="w-full h-full object-cover"
                alt=""
              />
            ) : (
              <UserIcon size={48} className="text-[#555]" />
            )}
          </div>
          <div className="pb-4">
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">
              {user.name || "Anonymous User"}
            </h1>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] font-black text-[#E50914] uppercase tracking-widest">
                {user.role}
              </span>
              <span className="w-1 h-1 bg-[#555] rounded-full" />
              <span className="text-[10px] text-[#B3B3B3] font-black tracking-widest uppercase">
                {user.email}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-[#1f1f1f] p-8 rounded-3xl border border-[#333]">
            <h3 className="text-sm font-black text-[#B3B3B3] uppercase tracking-widest mb-6 border-b border-[#333] pb-4 italic tracking-tighter">
              Personal Info
            </h3>
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Mail size={20} className="text-[#E50914]" />
                <div>
                  <p className="text-[10px] text-[#555] font-black uppercase tracking-widest">
                    Email Address
                  </p>
                  <p className="text-white font-medium text-sm">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Calendar size={20} className="text-[#E50914]" />
                <div>
                  <p className="text-[10px] text-[#555] font-black uppercase tracking-widest">
                    Joined On
                  </p>
                  <p className="text-white font-medium text-sm">
                    {new Date(user.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#1f1f1f] p-8 rounded-3xl border border-[#333]">
            <h3 className="text-sm font-black text-[#B3B3B3] uppercase tracking-widest mb-6 border-b border-[#333] pb-4 italic tracking-tighter">
              Role Management
            </h3>
            <div className="bg-[#E50914]/5 border border-[#E50914]/20 p-4 rounded-xl mb-6 flex gap-3">
              <AlertCircle className="text-[#E50914] flex-shrink-0" size={20} />
              <p className="text-[10px] text-[#B3B3B3] leading-relaxed font-medium uppercase tracking-wider">
                Update your role to test different prototype functionalities
                (Creator Studio, Admin Panel).
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <button
                disabled={promoting}
                onClick={() => handlePromote("listener")}
                className={`px-6 py-3 rounded-xl font-black italic tracking-tighter text-xs transition-all uppercase ${user.role === "listener" ? "bg-[#E50914] text-white" : "bg-[#333] text-[#B3B3B3] hover:text-white"}`}
              >
                LISTENER
              </button>
              <button
                disabled={promoting}
                onClick={() => handlePromote("creator")}
                className={`px-6 py-3 rounded-xl font-black italic tracking-tighter text-xs transition-all uppercase ${user.role === "creator" ? "bg-[#E50914] text-white" : "bg-[#333] text-[#B3B3B3] hover:text-white"}`}
              >
                CREATOR
              </button>
              <button
                disabled={promoting}
                onClick={() => handlePromote("admin")}
                className={`px-6 py-3 rounded-xl font-black italic tracking-tighter text-xs transition-all uppercase ${user.role === "admin" ? "bg-[#E50914] text-white" : "bg-[#333] text-[#B3B3B3] hover:text-white"}`}
              >
                ADMIN
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[#1f1f1f] p-8 rounded-3xl border border-[#333]">
            <h3 className="text-sm font-black text-[#B3B3B3] uppercase tracking-widest mb-4 italic tracking-tighter">
              Status
            </h3>
            <div className="flex items-center gap-3 p-3 bg-green-500/10 rounded-xl border border-green-500/20 mb-4">
              <ShieldCheck size={20} className="text-green-500" />
              <span className="text-[10px] font-black text-green-500 uppercase tracking-widest">
                Active User
              </span>
            </div>
            <a
              href="/account/logout"
              className="block text-center w-full bg-white text-black py-4 rounded-xl font-black italic uppercase tracking-tighter text-sm hover:bg-[#B3B3B3] transition-all"
            >
              SIGN OUT
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
