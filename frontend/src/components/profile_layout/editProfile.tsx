import { useEffect, useState } from "react";
import { LuCamera, LuPlus, LuUser, LuX } from "react-icons/lu";
import { avatarUrl, getMyDetails, problem, saveDetails, squarePhoto, tidy, type Details, type Link, type MyDetails } from "./editProfileApi";

const row = "grid border-b md:grid-cols-[14rem_1fr]";
const label = "px-4 pt-3 font-bold md:border-r md:py-4";
const field =
  "w-full min-w-0 bg-transparent px-4 pt-1 pb-3 text-lg outline-none focus:outline-2 focus:-outline-offset-2 focus:outline-blue md:py-4";
const hint = "block px-4 pb-3 text-sm";
const action = "cursor-pointer border-l px-5 font-bold disabled:cursor-wait md:px-8";

export default function EditProfile({ onCancel, onSaved }: { onCancel: () => void; onSaved: () => void }) {
  const [me, setMe] = useState<MyDetails | null>(null);
  const [form, setForm] = useState<Details | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyDetails()
      .then((data) => {
        setMe(data);
        setForm(data);
      })
      .catch(() => setError("Couldn't load your details. Close this and try again."));
  }, []);

  // frees the preview image when it's replaced or the screen closes
  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

  const set = <K extends keyof Details>(key: K, value: Details[K]) => setForm((f) => f && { ...f, [key]: value });
  const setLinks = (links: Link[]) => set("links", links);

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const blob = await squarePhoto(file);
      setPhoto(blob);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setError("Couldn't read that image. Try a JPG or PNG.");
    }
  };

  const save = async () => {
    if (!me || !form) return;
    const details = tidy(form);
    setForm(details);
    const wrong = problem(details);
    setError(wrong);
    if (wrong) return;
    setSaving(true);
    try {
      await saveDetails(me, details, photo);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  const picture = preview || avatarUrl(me?.avatarPath);

  return (
    // covers the page below the nav
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="fixed inset-x-0 top-16 bottom-0 z-30 overflow-y-auto bg-white text-left text-black antialiased  dark:bg-black dark:text-white"
    >
      <div className="sticky top-0 z-10 bg-white dark:bg-black">
        <div className="flex h-14 border-b">
          <h1 className="flex-1 self-center px-4 text-2xl font-bold tracking-tight md:px-6">Edit profile</h1>
          <button type="button" onClick={onCancel} className={action}>
            Cancel
          </button>
          <button type="submit" disabled={!form || saving} className={action}>
            <span className="text-blue">{saving ? "Saving..." : "Save"}</span>
          </button>
        </div>
        {error && (
          <p role="alert" className="border-b px-4 py-2 font-bold text-red md:px-6">
            {error}
          </p>
        )}
      </div>

      {!me || !form ? (
        !error && <p className="p-6">Loading...</p>
      ) : (
        <>
          <div className="grid grid-cols-[9rem_1fr] border-b md:grid-cols-[14rem_1fr]">
            {picture ? (
              <img src={picture} alt="Your profile photo" className="size-36 border-r object-cover md:size-56" />
            ) : (
              <div className="grid size-36 place-items-center border-r md:size-56">
                <LuUser size={48} />
              </div>
            )}
            <label className="flex cursor-pointer items-center gap-3 px-4 font-bold text-blue focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-blue md:px-6">
              <LuCamera size={24} />
              {picture ? "Change photo" : "Add photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => pickPhoto(e.target.files?.[0])}
              />
            </label>
          </div>

          <label className={row}>
            <span className={label}>Name</span>
            <input className={field} value={form.name} maxLength={60} autoComplete="name" onChange={(e) => set("name", e.target.value)} />
          </label>

          <label className={row}>
            <span className={label}>Username</span>
            <input
              className={field}
              value={form.username}
              maxLength={30}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            />
          </label>

          <label className={row}>
            <span className={label}>Bio</span>
            <span className="block">
              <textarea
                className={`${field} block resize-none`}
                rows={3}
                maxLength={300}
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
              />
              <span className={`${hint} text-right`}>{form.bio.length}/300</span>
            </span>
          </label>

          <div className={row}>
            <span className={label}>College</span>
            <div>
              <p className="px-4 pt-1 pb-1 text-lg md:pt-4">{me.college || "Not set"}</p>
              <span className={hint}>Can't be changed yet.</span>
            </div>
          </div>

          <label className={row}>
            <span className={label}>Phone number</span>
            <span className="block">
              <input
                type="tel"
                className={field}
                value={form.phone}
                maxLength={24}
                autoComplete="tel"
                placeholder="+91 98765 43210"
                onChange={(e) => set("phone", e.target.value)}
              />
              <span className={hint}>Only you can see this.</span>
            </span>
          </label>

          <div className={row} role="group" aria-label="Links">
            <span className={label}>Links</span>
            <div className="mt-2 min-w-0 border-t md:mt-0 md:border-t-0">
              {form.links.map((link, i) => {
                const change = (part: Partial<Link>) => setLinks(form.links.map((l, j) => (j === i ? { ...l, ...part } : l)));
                return (
                  <div key={i} className="flex border-b">
                    <div className="grid min-w-0 flex-1 md:grid-cols-[14rem_1fr]">
                      <input
                        className={`${field} border-b pt-3 md:border-r md:border-b-0 md:pt-4`}
                        value={link.label}
                        maxLength={30}
                        placeholder="Name"
                        aria-label={`Link ${i + 1} name`}
                        onChange={(e) => change({ label: e.target.value })}
                      />
                      <input
                        type="url"
                        className={`${field} pt-3 md:pt-4`}
                        value={link.url}
                        maxLength={198}
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="github.com/you"
                        aria-label={`Link ${i + 1} web address`}
                        onChange={(e) => change({ url: e.target.value })}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove link ${i + 1}`}
                      onClick={() => setLinks(form.links.filter((_, j) => j !== i))}
                      className="grid w-12 shrink-0 cursor-pointer place-items-center border-l md:w-20"
                    >
                      <LuX size={24} />
                    </button>
                  </div>
                );
              })}
              {form.links.length < 5 && (
                <button
                  type="button"
                  onClick={() => setLinks([...form.links, { label: "", url: "" }])}
                  className="flex w-full cursor-pointer items-center gap-2 px-4 py-4 font-bold text-blue"
                >
                  <LuPlus size={20} />
                  Add link
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </form>
  );
}