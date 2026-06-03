"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ListMusic,
  Plus,
  Play,
  Pause,
  Trash2,
  ChevronRight,
  Music,
  Video as VideoIcon,
  X,
} from "lucide-react";
import { usePlayer } from "@/app/components/PlayerContext";
import useStreamyUser from "@/hooks/useStreamyUser";
import SecurePlayer from "@/app/components/SecurePlayer";

const VideoModal = ({ item, user, onClose }) => (
  <div
    className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="w-full max-w-4xl rounded-2xl overflow-hidden border border-[#1a1a1a] bg-[#0a0a0a]"
      onClick={(e) => e.stopPropagation()}
    >
      <SecurePlayer
        mediaId={item.media_id}
        type="video"
        watermarkEnabled
        userId={user?.id}
        autoPlay
        className="w-full"
      />
      <div className="p-5 flex items-center justify-between">
        <div>
          <h2
            className="font-bold text-white"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            {item.title}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="text-[#444] hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  </div>
);

const CreatePlaylistModal = ({ onClose, onCreate }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({ name: name.trim(), description: description.trim() });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 z-[200] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#1f1f1f] rounded-2xl border border-[#333] p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-black text-white italic tracking-tighter uppercase mb-6">
          New Playlist
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Playlist name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
            className="w-full bg-[#141414] border border-[#333] focus:border-[#E50914] rounded-lg py-3 px-4 text-white outline-none transition-all placeholder-[#555]"
          />
          <textarea
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full bg-[#141414] border border-[#333] focus:border-[#E50914] rounded-lg py-3 px-4 text-white outline-none transition-all placeholder-[#555] resize-none"
          />
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 bg-[#E50914] text-white py-3 rounded-lg font-black italic tracking-tighter text-sm hover:bg-[#f40a16] transition-all"
            >
              CREATE
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-[#333] text-white py-3 rounded-lg font-black italic tracking-tighter text-sm hover:bg-[#444] transition-all"
            >
              CANCEL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function PlaylistsPage() {
  const { data: user } = useStreamyUser();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [videoModal, setVideoModal] = useState(null);
  const qc = useQueryClient();

  const { data: playlistsData, isLoading } = useQuery({
    queryKey: ["playlists"],
    queryFn: async () => {
      const res = await fetch("/api/playlists");
      if (!res.ok) throw new Error("Failed to fetch playlists");
      return res.json();
    },
    enabled: !!user,
  });

  const { data: itemsData, isLoading: itemsLoading } = useQuery({
    queryKey: ["playlist-items", selectedPlaylist?.id],
    queryFn: async () => {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "get_items",
          playlist_id: selectedPlaylist.id,
        }),
      });
      if (!res.ok) throw new Error("Failed to fetch items");
      return res.json();
    },
    enabled: !!selectedPlaylist,
  });

  const createMutation = useMutation({
    mutationFn: async ({ name, description }) => {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name, description }),
      });
      if (!res.ok) throw new Error("Failed to create");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["playlists"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (playlistId) => {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", playlist_id: playlistId }),
      });
      if (!res.ok) throw new Error("Failed to delete");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["playlists"] });
      setSelectedPlaylist(null);
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async ({ playlist_id, media_id }) => {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "remove_item",
          playlist_id,
          media_id,
        }),
      });
      if (!res.ok) throw new Error("Failed to remove");
      return res.json();
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["playlist-items", selectedPlaylist?.id],
      }),
  });

  const playlists = playlistsData?.playlists || [];
  const items = itemsData?.items || [];

  const handlePlayItem = (item) => {
    if (item.type === "music") {
      if (currentTrack?.id === item.media_id) {
        togglePlay();
      } else {
        playTrack({
          id: item.media_id,
          title: item.title,
          artist: item.uploader_name || "Unknown",
          thumbnail: item.thumbnail_url,
          // url intentionally omitted — Player uses secure proxy
        });
      }
    } else {
      setVideoModal(item);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center px-8">
        <ListMusic size={64} className="text-[#333] mb-6" />
        <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase mb-2">
          Sign in to see your playlists
        </h2>
        <a
          href="/account/signin"
          className="mt-4 bg-[#E50914] text-white px-8 py-3 rounded-lg font-black italic tracking-tighter text-sm hover:bg-[#f40a16] transition-all"
        >
          SIGN IN
        </a>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {videoModal && (
        <VideoModal
          item={videoModal}
          user={user}
          onClose={() => setVideoModal(null)}
        />
      )}
      {showCreate && (
        <CreatePlaylistModal
          onClose={() => setShowCreate(false)}
          onCreate={(data) => createMutation.mutate(data)}
        />
      )}

      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <ListMusic size={32} className="text-[#E50914]" />
          <div>
            <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase leading-none">
              Playlists
            </h1>
            <p className="text-[#B3B3B3] font-medium mt-1">
              {playlists.length}{" "}
              {playlists.length === 1 ? "playlist" : "playlists"}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-[#E50914] text-white px-6 py-3 rounded-xl font-black italic tracking-tighter text-sm hover:bg-[#f40a16] transition-all shadow-[0_0_20px_rgba(229,9,20,0.3)]"
        >
          <Plus size={18} /> NEW PLAYLIST
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Playlist List */}
        <div className="lg:col-span-1 space-y-3">
          {isLoading ? (
            [...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-20 bg-[#1f1f1f] rounded-xl border border-[#333]"
              />
            ))
          ) : playlists.length === 0 ? (
            <div className="text-center py-16 bg-[#1f1f1f] rounded-xl border border-[#333]">
              <ListMusic size={40} className="mx-auto text-[#333] mb-4" />
              <p className="text-[#B3B3B3] text-sm font-bold uppercase tracking-widest">
                No playlists yet
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-4 text-xs text-[#E50914] font-black hover:underline uppercase tracking-widest"
              >
                Create your first
              </button>
            </div>
          ) : (
            playlists.map((pl) => (
              <motion.div
                key={pl.id}
                whileHover={{ x: 2 }}
                className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all border group ${selectedPlaylist?.id === pl.id ? "bg-[#E50914]/10 border-[#E50914]/30" : "bg-[#1f1f1f] border-transparent hover:border-[#333]"}`}
                onClick={() => setSelectedPlaylist(pl)}
              >
                <div className="w-12 h-12 bg-[#333] rounded-lg flex items-center justify-center flex-shrink-0">
                  <ListMusic
                    size={20}
                    className={
                      selectedPlaylist?.id === pl.id
                        ? "text-[#E50914]"
                        : "text-[#B3B3B3]"
                    }
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white text-sm truncate">
                    {pl.name}
                  </p>
                  <p className="text-xs text-[#B3B3B3]">
                    {pl.item_count || 0}{" "}
                    {pl.item_count === 1 ? "track" : "tracks"}
                  </p>
                </div>
                <ChevronRight
                  size={16}
                  className={`text-[#555] flex-shrink-0 ${selectedPlaylist?.id === pl.id ? "text-[#E50914]" : ""}`}
                />
              </motion.div>
            ))
          )}
        </div>

        {/* Playlist Detail */}
        <div className="lg:col-span-2">
          {!selectedPlaylist ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] bg-[#1f1f1f] rounded-2xl border border-[#333] text-center p-8">
              <ListMusic size={48} className="text-[#333] mb-4" />
              <p className="text-[#B3B3B3] font-bold uppercase tracking-widest text-sm">
                Select a playlist to view tracks
              </p>
            </div>
          ) : (
            <div className="bg-[#1f1f1f] rounded-2xl border border-[#333] overflow-hidden">
              <div className="p-6 border-b border-[#252525] flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-white italic tracking-tighter uppercase">
                    {selectedPlaylist.name}
                  </h2>
                  {selectedPlaylist.description && (
                    <p className="text-sm text-[#B3B3B3] mt-1">
                      {selectedPlaylist.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deleteMutation.mutate(selectedPlaylist.id)}
                  className="text-[#555] hover:text-[#E50914] transition-colors"
                  title="Delete playlist"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {itemsLoading ? (
                <div className="p-6 space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-14 bg-[#252525] rounded-lg" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="p-12 text-center">
                  <ListMusic size={40} className="mx-auto text-[#333] mb-4" />
                  <p className="text-[#B3B3B3] text-sm font-bold uppercase tracking-widest">
                    No tracks in this playlist
                  </p>
                  <p className="text-xs text-[#555] mt-2">
                    Browse Music or Video pages and add items here
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#252525]">
                  {items.map((item, idx) => {
                    const isCurrentPlaying =
                      currentTrack?.id === item.media_id && isPlaying;
                    const isCurrent = currentTrack?.id === item.media_id;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-4 px-6 py-4 hover:bg-[#252525] transition-all group cursor-pointer ${isCurrent ? "bg-[#E50914]/5" : ""}`}
                        onClick={() => handlePlayItem(item)}
                      >
                        <span className="text-[#555] text-xs font-mono w-5 text-center flex-shrink-0">
                          {isCurrentPlaying ? (
                            <Pause
                              size={12}
                              className="text-[#E50914] mx-auto"
                            />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <div className="w-10 h-10 rounded overflow-hidden bg-[#333] flex-shrink-0">
                          <img
                            src={
                              item.thumbnail_url ||
                              "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=40&h=40&fit=crop"
                            }
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`font-bold text-sm truncate ${isCurrent ? "text-[#E50914]" : "text-white"}`}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs text-[#B3B3B3] truncate">
                            {item.uploader_name || "Unknown"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 px-2 py-0.5 bg-[#333] rounded text-[9px] font-black text-[#B3B3B3] uppercase flex-shrink-0">
                          {item.type === "music" ? (
                            <Music size={9} />
                          ) : (
                            <VideoIcon size={9} />
                          )}
                          {item.type}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeItemMutation.mutate({
                              playlist_id: selectedPlaylist.id,
                              media_id: item.media_id,
                            });
                          }}
                          className="text-[#555] hover:text-[#E50914] transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
