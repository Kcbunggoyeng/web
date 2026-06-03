import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useStreamyUser from "@/hooks/useStreamyUser";
import useUpload from "@/utils/useUpload";
import {
  Music2,
  Film,
  Upload as UploadIcon,
  AlertCircle,
  CheckCircle2,
  Loader2,
  CreditCard,
  CheckCircle,
} from "lucide-react";

const FONT = "'Poppins', sans-serif";
const CATEGORIES_MUSIC = [
  "Pop",
  "Hip-Hop",
  "Electronic",
  "Jazz",
  "Classical",
  "R&B",
  "Rock",
  "Lo-fi",
  "Other",
];
const CATEGORIES_VIDEO = [
  "Action",
  "Documentary",
  "Animation",
  "Sci-Fi",
  "Drama",
  "Comedy",
  "Other",
];

export default function UploadPage() {
  const { data: user, refetch: refetchUser } = useStreamyUser();
  const [upload] = useUpload();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("music");
  const [category, setCategory] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: subData } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: async () => {
      const res = await fetch("/api/subscription");
      if (!res.ok) return { activeSub: null };
      return res.json();
    },
    enabled: !!user,
  });

  const activeSub = subData?.activeSub;
  const isSubActive =
    activeSub &&
    (!activeSub.end_date || new Date(activeSub.end_date) > new Date());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!isSubActive) {
      setError("An active Creator subscription is required to upload content.");
      return;
    }
    if (!mediaFile) {
      setError("Please select a media file.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const mediaRes = await upload({ file: mediaFile });
      if (mediaRes.error)
        throw new Error("Media upload failed: " + mediaRes.error);
      let thumbnailUrl = "";
      if (thumbnailFile) {
        const thumbRes = await upload({ file: thumbnailFile });
        if (!thumbRes.error) thumbnailUrl = thumbRes.url;
      }
      const saveRes = await fetch("/api/creator/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          type,
          category,
          media_url: mediaRes.url,
          thumbnail_url: thumbnailUrl,
        }),
      });
      if (!saveRes.ok) {
        const errData = await saveRes.json();
        throw new Error(errData.error || "Failed to save upload");
      }
      setSuccess(true);
      refetchUser();
      if (typeof window !== "undefined")
        setTimeout(() => (window.location.href = "/creator/uploads"), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user || (user.role !== "creator" && user.role !== "admin")) {
    return (
      <div className="p-20 text-center" style={{ fontFamily: FONT }}>
        <AlertCircle size={40} className="mx-auto text-[#E50914] mb-4" />
        <h2
          className="text-xl font-bold text-white mb-3"
          style={{ letterSpacing: "-0.03em" }}
        >
          Creator Access Required
        </h2>
        <a
          href="/subscription"
          className="inline-block bg-[#E50914] text-white px-7 py-2.5 rounded-xl font-semibold text-sm"
        >
          View Creator Plans
        </a>
      </div>
    );
  }

  const categoryOptions =
    type === "music" ? CATEGORIES_MUSIC : CATEGORIES_VIDEO;

  return (
    <div className="max-w-4xl mx-auto py-10 px-7" style={{ fontFamily: FONT }}>
      <div className="mb-9">
        <h1
          className="text-3xl font-bold text-white mb-1"
          style={{ letterSpacing: "-0.04em" }}
        >
          Publish Content
        </h1>
        <p className="text-[#333] text-[13px]">
          Content goes to pending review after upload — admin approves within
          24-48 hours.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Type selector */}
            <div className="flex bg-[#0f0f0f] p-1 rounded-xl border border-[#1a1a1a]">
              <button
                type="button"
                onClick={() => {
                  setType("music");
                  setCategory("");
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-lg font-semibold text-[13px] transition-all ${type === "music" ? "bg-[#E50914] text-white" : "text-[#444] hover:text-white"}`}
              >
                <Music2 size={16} /> Music
              </button>
              <button
                type="button"
                onClick={() => {
                  setType("video");
                  setCategory("");
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-lg font-semibold text-[13px] transition-all ${type === "video" ? "bg-[#E50914] text-white" : "text-[#444] hover:text-white"}`}
              >
                <Film size={16} /> Video
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-[#333] uppercase tracking-widest mb-1.5">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Name of your track or video"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg py-3 px-4 outline-none focus:border-[#2a2a2a] transition-all text-white placeholder-[#2a2a2a] text-[13px]"
                  style={{ fontFamily: FONT }}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#333] uppercase tracking-widest mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg py-3 px-4 outline-none focus:border-[#2a2a2a] transition-all text-[#888] text-[13px]"
                  style={{ fontFamily: FONT }}
                >
                  <option value="">Select a category</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#333] uppercase tracking-widest mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Tell your audience about this content..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg py-3 px-4 outline-none focus:border-[#2a2a2a] transition-all text-white placeholder-[#2a2a2a] resize-none text-[13px]"
                  style={{ fontFamily: FONT }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#333] uppercase tracking-widest mb-1.5">
                    Media File *
                  </label>
                  <label className="flex flex-col items-center justify-center w-full aspect-square bg-[#0f0f0f] border-2 border-dashed border-[#1a1a1a] rounded-xl hover:border-[#2a2a2a] transition-colors cursor-pointer group">
                    <input
                      type="file"
                      className="hidden"
                      accept={type === "music" ? "audio/*" : "video/*"}
                      onChange={(e) => setMediaFile(e.target.files[0])}
                    />
                    <UploadIcon
                      className="text-[#222] group-hover:text-[#444] mb-2 transition-colors"
                      size={28}
                    />
                    <span
                      className="text-[11px] font-medium text-[#333] px-4 text-center"
                      style={{ fontFamily: FONT }}
                    >
                      {mediaFile
                        ? mediaFile.name
                        : `Select ${type === "music" ? "Audio" : "Video"}`}
                    </span>
                  </label>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#333] uppercase tracking-widest mb-1.5">
                    Cover Image
                  </label>
                  <label className="flex flex-col items-center justify-center w-full aspect-square bg-[#0f0f0f] border-2 border-dashed border-[#1a1a1a] rounded-xl hover:border-[#2a2a2a] transition-colors cursor-pointer group">
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => setThumbnailFile(e.target.files[0])}
                    />
                    {thumbnailFile ? (
                      <img
                        src={URL.createObjectURL(thumbnailFile)}
                        alt=""
                        className="w-full h-full object-cover rounded-xl"
                      />
                    ) : (
                      <>
                        <UploadIcon
                          className="text-[#222] group-hover:text-[#444] mb-2 transition-colors"
                          size={28}
                        />
                        <span
                          className="text-[11px] font-medium text-[#333] px-4 text-center"
                          style={{ fontFamily: FONT }}
                        >
                          Select Cover
                        </span>
                      </>
                    )}
                  </label>
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-3 p-4 bg-[#E50914]/8 border border-[#E50914]/20 rounded-xl text-[#E50914] text-[12px] font-semibold">
                <AlertCircle size={16} /> {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-3 p-4 bg-green-500/8 border border-green-500/20 rounded-xl text-green-500 text-[12px] font-semibold">
                <CheckCircle2 size={16} /> Upload successful! Redirecting to
                your uploads...
              </div>
            )}

            <button
              type="submit"
              disabled={saving || !mediaFile || !isSubActive}
              className="w-full bg-[#E50914] text-white py-4 rounded-xl font-bold text-[13px] hover:bg-[#f40a16] transition-all disabled:opacity-40 flex items-center justify-center gap-2.5"
              style={{ fontFamily: FONT }}
            >
              {saving ? (
                <>
                  <Loader2
                    size={16}
                    style={{ animation: "spin 1s linear infinite" }}
                  />{" "}
                  Publishing...
                </>
              ) : (
                "Submit for Review"
              )}
              <style
                jsx
                global
              >{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
            </button>
          </form>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-[#0f0f0f] p-5 rounded-xl border border-[#1a1a1a]">
            <h3
              className="font-bold text-white mb-3 flex items-center gap-2 text-[13px]"
              style={{ fontFamily: FONT }}
            >
              <CreditCard size={15} className="text-[#E50914]" /> Subscription
            </h3>
            {isSubActive ? (
              <div className="flex items-start gap-3 p-3 bg-green-500/6 border border-green-500/15 rounded-lg">
                <CheckCircle
                  size={14}
                  className="text-green-500 mt-0.5 flex-shrink-0"
                />
                <div>
                  <p className="text-[12px] font-bold text-white">
                    {activeSub.plan_name}
                  </p>
                  <p className="text-[10px] text-green-600 mt-0.5">
                    {activeSub.end_date
                      ? `Expires ${new Date(activeSub.end_date).toLocaleDateString("id-ID")}`
                      : "No expiry"}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-3 p-3 bg-[#E50914]/6 border border-[#E50914]/15 rounded-lg mb-3">
                  <AlertCircle
                    size={14}
                    className="text-[#E50914] mt-0.5 flex-shrink-0"
                  />
                  <div>
                    <p className="text-[12px] font-bold text-[#E50914]">
                      No Active Plan
                    </p>
                    <p className="text-[10px] text-[#444] mt-0.5">
                      Required to upload
                    </p>
                  </div>
                </div>
                <a
                  href="/subscription"
                  className="block text-center bg-[#E50914] text-white py-2.5 px-4 rounded-lg font-semibold text-[12px] hover:bg-[#f40a16] transition-all"
                  style={{ fontFamily: FONT }}
                >
                  View Plans
                </a>
              </>
            )}
          </div>

          <div className="bg-[#0f0f0f] p-5 rounded-xl border border-[#1a1a1a]">
            <h3
              className="font-bold text-white mb-3 text-[13px]"
              style={{ fontFamily: FONT }}
            >
              Review Process
            </h3>
            <ol className="space-y-2">
              {[
                "Upload your file",
                "Goes to Pending review",
                "Admin approves in 24-48h",
                "Visible to all users",
              ].map((s, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-[11px] text-[#333]"
                  style={{ fontFamily: FONT }}
                >
                  <span className="text-[#E50914] font-bold flex-shrink-0">
                    {i + 1}.
                  </span>{" "}
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
