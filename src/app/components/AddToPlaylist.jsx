"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ListMusic, Plus, Check, Loader2, ChevronDown } from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

export default function AddToPlaylist({ mediaId }) {
  const { data: user } = useStreamyUser();
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(null);
  const qc = useQueryClient();

  const { data: playlistsData } = useQuery({
    queryKey: ["playlists"],
    queryFn: async () => {
      const res = await fetch("/api/playlists");
      if (!res.ok) return { playlists: [] };
      return res.json();
    },
    enabled: !!user && open,
  });

  const addMutation = useMutation({
    mutationFn: async (playlistId) => {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_item",
          playlist_id: playlistId,
          media_id: mediaId,
        }),
      });
      if (!res.ok) throw new Error("Failed to add");
      return res.json();
    },
    onSuccess: (_, playlistId) => {
      qc.invalidateQueries({ queryKey: ["playlist-items"] });
      setAdded(playlistId);
      setTimeout(() => {
        setAdded(null);
        setOpen(false);
      }, 1200);
    },
  });

  if (!user) return null;

  const playlists = playlistsData?.playlists || [];

  return (
    <div className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="flex items-center gap-1 text-[#555] hover:text-white transition-colors"
        title="Add to Playlist"
      >
        <ListMusic size={15} />
      </button>

      {open && (
        <div
          className="absolute bottom-full mb-2 right-0 w-52 bg-[#252525] border border-[#333] rounded-xl shadow-2xl z-50 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-2 border-b border-[#333] text-[10px] font-black text-[#555] uppercase tracking-widest">
            Add to Playlist
          </div>
          {playlists.length === 0 ? (
            <div className="px-4 py-3 text-center">
              <p className="text-xs text-[#555]">No playlists yet</p>
              <a
                href="/playlists"
                className="text-xs text-[#E50914] hover:underline font-bold mt-1 inline-block"
              >
                Create one →
              </a>
            </div>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                onClick={() => addMutation.mutate(pl.id)}
                disabled={addMutation.isPending}
                className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#333] transition-colors text-sm text-white"
              >
                <span className="truncate font-medium">{pl.name}</span>
                {added === pl.id ? (
                  <Check size={14} className="text-green-400 flex-shrink-0" />
                ) : addMutation.isPending ? (
                  <Loader2 size={14} className="text-[#E50914] flex-shrink-0" />
                ) : (
                  <Plus size={14} className="text-[#555] flex-shrink-0" />
                )}
              </button>
            ))
          )}
        </div>
      )}

      {/* Close overlay */}
      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </div>
  );
}
