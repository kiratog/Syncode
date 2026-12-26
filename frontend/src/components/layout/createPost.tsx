import { useState } from "react";
import { LuArrowLeft, LuImage } from "react-icons/lu";
import { supabase } from "../../lib/supabase";

const row = "block border-b px-6 py-4";
const field = "mt-1 w-full border-b-2 border-b-transparent bg-transparent outline-none focus:border-b-blue";

// "react, design" -> ["react", "design"], without repeats
const toSkills = (text: string) => [...new Set(text.split(",").map((s) => s.trim()).filter(Boolean))];

async function publish(headline: string, description: string, skills: string[], image: File | null) {
  const { data } = await supabase.auth.getSession();
  const me = data.session?.user.id;
  if (!me) throw new Error("Not logged in");

  // each user's images go in a folder named after their id
  let thumbnail_path: string | null = null;
  if (image) {
    thumbnail_path = `${me}/${Date.now()}.${image.type.split("/")[1]}`;
    const { error } = await supabase.storage.from("thumbnails").upload(thumbnail_path, image);
    if (error) throw error;
  }

  const { error } = await supabase
    .from("posts")
    .insert({ student_id: me, headline, description, skills, thumbnail_path });
  if (error) {
    // don't leave an unused image behind
    if (thumbnail_path) await supabase.storage.from("thumbnails").remove([thumbnail_path]);
    throw error;
  }
}

export default function CreatePost({ onBack, onPosted }: { onBack: () => void; onPosted: () => void }) {
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [skillText, setSkillText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const skills = toSkills(skillText);

  const pickImage = (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Pick a JPG, PNG or WebP image under 5 MB.");
      return;
    }
    setError("");
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async () => {
    if (busy) return;
    if (!headline.trim()) {
      setError("Add a heading first.");
      return;
    }
    if (skills.length > 10) {
      setError("Use at most 10 skills.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await publish(headline.trim(), description.trim(), skills, image);
      onPosted();
    } catch {
      setError("Couldn't post. Try again.");
      setBusy(false);
    }
  };

  return (
    // same column as the feed
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x"
    >
      <div className="flex h-16 shrink-0 border-b md:h-20">
        <button type="button" aria-label="Back" onClick={onBack} className="grid w-16 shrink-0 cursor-pointer place-items-center border-r md:w-20">
          <LuArrowLeft size={24} />
        </button>
        <h1 className="self-center px-4 text-lg font-bold">New post</h1>
      </div>

      <div className="flex-1 overflow-y-auto">
        <label className={row}>
          <span className="font-bold">Heading</span>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={150} required className={`${field} text-2xl font-bold`} />
        </label>

        <label className={row}>
          <span className="font-bold">Description</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} rows={6} className={`${field} resize-none`} />
        </label>

        <label className={row}>
          <span className="font-bold">Skills needed (separate with commas)</span>
          <input value={skillText} onChange={(e) => setSkillText(e.target.value)} maxLength={300} className={field} />
          <span className="mt-2 flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span key={skill} className="border px-3 py-1">{skill}</span>
            ))}
          </span>
        </label>

        <label className={`${row} cursor-pointer`}>
          <span className="flex items-center gap-2 font-bold">
            <LuImage size={24} />
            {image ? "Change image" : "Add an image (optional)"}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              pickImage(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {image && <img src={preview} alt="Selected" className="mt-3 aspect-video w-full object-cover" />}
        </label>
        {image && (
          <button type="button" onClick={() => setImage(null)} className="w-full cursor-pointer border-b px-6 py-3 text-left font-bold text-red">
            Remove image
          </button>
        )}
      </div>

      {error && <p role="alert" className="shrink-0 border-t px-4 py-2 font-bold text-red">{error}</p>}

      <button type="submit" disabled={busy} className="h-16 shrink-0 cursor-pointer border-t bg-blue text-lg font-bold text-white disabled:cursor-wait md:h-20">
        {busy ? "Posting..." : "Post"}
      </button>
    </form>
  );
}