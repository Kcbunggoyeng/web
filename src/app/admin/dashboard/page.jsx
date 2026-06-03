import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  Check,
  X,
  Play,
  Music2 as Music,
  Video as VideoIcon,
  Database,
  Users,
  Loader2,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";
import { useState } from "react";

export default function AdminModerationPage() {
  const { data: user } = useStreamyUser();
  const queryClient = useQueryClient();
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState("");

  const { data: pendingMedia = [], isLoading } = useQuery({
    queryKey: ["admin-pending"],
    queryFn: async () => {
      const response = await fetch("/api/admin/moderation");
      if (!response.ok) throw new Error("Failed to fetch pending media");
      return response.json().then((d) => d.media);
    },
    enabled: !!user && user.role === "admin",
  });

  const { data: allUsersData } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const res = await fetch("/api/user?all=true");
      if (!res.ok) return { users: [] };
      return res.json();
    },
    enabled: !!user && user.role === "admin",
  });

  const moderateMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const response = await fetch("/api/admin/moderation", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-pending"] });
    },
  });

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMsg("");
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      setSeedMsg(data.message || "Seeded successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-pending"] });
    } catch (err) {
      setSeedMsg("Seed failed: " + err.message);
    } finally {
      setSeeding(false);
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="p-20 text-center text-[#B3B3B3]">Access Denied.</div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#E50914] rounded-xl flex items-center justify-center shadow-lg">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase">
              Admin Dashboard
            </h1>
            <p className="text-[#B3B3B3] text-sm">
              Manage content, users, and platform settings.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {seedMsg && (
            <span className="text-xs text-green-400 font-bold bg-green-500/10 px-3 py-2 rounded-lg border border-green-500/20">
              {seedMsg}
            </span>
          )}
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="flex items-center gap-2 bg-[#1f1f1f] border border-[#333] hover:border-[#E50914] text-white px-5 py-3 rounded-xl font-black italic tracking-tighter text-xs uppercase transition-all disabled:opacity-50"
          >
            {seeding ? (
              <Loader2 size={16} className="text-[#E50914]" />
            ) : (
              <Database size={16} className="text-[#E50914]" />
            )}
            {seeding ? "SEEDING..." : "SEED DEMO DATA"}
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        {[
          {
            label: "Pending Review",
            value: pendingMedia.length,
            color: "text-yellow-400",
          },
          {
            label: "Total Users",
            value: allUsersData?.users?.length || "—",
            color: "text-white",
          },
          { label: "Admin Control", value: "ACTIVE", color: "text-green-400" },
        ].map((stat, i) => (
          <div
            key={i}
            className="bg-[#1f1f1f] p-5 rounded-xl border border-[#333]"
          >
            <p className="text-[10px] font-black text-[#555] uppercase tracking-widest mb-2">
              {stat.label}
            </p>
            <p
              className={`text-2xl font-black italic tracking-tighter ${stat.color}`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Moderation Queue */}
      <h2 className="text-xl font-black text-white italic tracking-tighter uppercase mb-4">
        Moderation Queue
      </h2>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 bg-[#1f1f1f] rounded-xl border border-[#333]"
            />
          ))}
        </div>
      ) : pendingMedia.length === 0 ? (
        <div className="bg-[#1f1f1f] border border-[#333] rounded-xl p-16 text-center mb-10">
          <Check className="mx-auto text-green-500 mb-4" size={48} />
          <h3 className="text-xl font-bold text-white mb-2">Queue is clear!</h3>
          <p className="text-[#B3B3B3]">
            All pending uploads have been processed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {pendingMedia.map((item) => (
            <div
              key={item.id}
              className="bg-[#1f1f1f] border border-[#333] rounded-xl overflow-hidden group hover:border-[#E50914] transition-all"
            >
              <div className="aspect-video relative bg-black">
                <img
                  src={
                    item.thumbnail_url ||
                    "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=400&h=225&fit=crop"
                  }
                  alt={item.title}
                  className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity"
                />
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/80 rounded text-[10px] font-black text-white flex items-center gap-1">
                  {item.type === "music" ? (
                    <Music size={10} />
                  ) : (
                    <VideoIcon size={10} />
                  )}{" "}
                  {item.type.toUpperCase()}
                </div>
              </div>
              <div className="p-5">
                <h3 className="font-bold text-white mb-1 truncate">
                  {item.title}
                </h3>
                <p className="text-[10px] text-[#B3B3B3] mb-4 flex items-center gap-1 italic">
                  Uploaded by:{" "}
                  <span className="text-white">{item.uploader_name}</span>
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      moderateMutation.mutate({
                        id: item.id,
                        status: "approved",
                      })
                    }
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded font-bold text-xs flex items-center justify-center gap-1 transition-colors"
                  >
                    <Check size={14} /> APPROVE
                  </button>
                  <button
                    onClick={() =>
                      moderateMutation.mutate({
                        id: item.id,
                        status: "rejected",
                      })
                    }
                    className="flex-1 bg-transparent hover:bg-[#E50914]/10 border border-[#333] hover:border-[#E50914] text-white py-2 rounded font-bold text-xs flex items-center justify-center gap-1 transition-colors"
                  >
                    <X size={14} /> REJECT
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Users Section */}
      {allUsersData?.users?.length > 0 && (
        <>
          <h2 className="text-xl font-black text-white italic tracking-tighter uppercase mb-4 flex items-center gap-2">
            <Users size={20} className="text-[#E50914]" /> User Management
          </h2>
          <div className="bg-[#1f1f1f] rounded-xl border border-[#333] overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#333] text-[10px] text-[#555] uppercase tracking-widest">
                  <th className="px-6 py-4 font-black">Name</th>
                  <th className="px-6 py-4 font-black">Email</th>
                  <th className="px-6 py-4 font-black">Role</th>
                  <th className="px-6 py-4 font-black">Joined</th>
                </tr>
              </thead>
              <tbody>
                {allUsersData.users.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-[#252525] hover:bg-[#252525] transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-white font-bold">
                      {u.name || "—"}
                    </td>
                    <td className="px-6 py-4 text-xs text-[#B3B3B3]">
                      {u.email}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-1 rounded ${
                          u.role === "admin"
                            ? "bg-[#E50914]/10 text-[#E50914]"
                            : u.role === "creator"
                              ? "bg-blue-500/10 text-blue-400"
                              : "bg-white/5 text-[#B3B3B3]"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-[#555]">
                      {u.created_at
                        ? new Date(u.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
