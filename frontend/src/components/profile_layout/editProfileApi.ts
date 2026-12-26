import { supabase } from "../../lib/supabase";

export type Link = { label: string; url: string };
export type Details = { name: string; username: string; bio: string; phone: string; links: Link[] };
export type MyDetails = Details & { id: string; college: string; avatarPath: string | null };

const avatars = () => supabase.storage.from("avatars");

// turns what is stored in students.avatar_path into an address an <img> can use
export function avatarUrl(path: string | null | undefined) {
  if (!path) return undefined;
  if (path.startsWith("/") || path.startsWith("http")) return path; // already an address
  return avatars().getPublicUrl(path).data.publicUrl;
}

export async function getMyDetails(): Promise<MyDetails> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Not logged in");

  const [student, secret] = await Promise.all([
    supabase.from("students").select("name, username, bio, links, avatar_path, colleges(name)").eq("id", id).single(),
    supabase.from("student_private").select("phone").eq("id", id).maybeSingle(),
  ]);
  if (student.error) throw student.error;
  if (secret.error) throw secret.error;

  const s = student.data;
  const college = s.colleges as unknown as { name: string } | null;
  return {
    id,
    name: s.name,
    username: s.username,
    bio: s.bio ?? "",
    links: Array.isArray(s.links) ? s.links : [],
    avatarPath: s.avatar_path,
    college: college?.name ?? "",
    phone: secret.data?.phone ?? "",
  };
}

const withHttps = (url: string) => {
  const rest = url.trim().replace(/^https?:\/\//i, "");
  return rest ? `https://${rest}` : "";
};

// cleans up what was typed, before it is checked and saved
export function tidy(d: Details): Details {
  return {
    name: d.name.trim(),
    username: d.username,
    bio: d.bio.trim(),
    phone: d.phone.replace(/[-().\s]+/g, " ").trim(),
    links: d.links.map((l) => ({ label: l.label.trim(), url: withHttps(l.url) })).filter((l) => l.label || l.url),
  };
}

const isWebAddress = (url: string) => {
  if (!/^https:\/\/\S{1,190}$/.test(url)) return false;
  try {
    return new URL(url).hostname.includes(".");
  } catch {
    return false;
  }
};

// the same limits as the database, so people get a clear message
export function problem(d: Details) {
  if (!d.name) return "Add your name.";
  if (!/^[a-z0-9_]{3,30}$/.test(d.username)) return "Your username needs 3 to 30 letters, numbers or _.";
  if (d.phone && !/^\+?[0-9][0-9 ]{5,18}[0-9]$/.test(d.phone)) return "Check the phone number. Example: +91 98765 43210.";
  if (d.links.some((l) => !l.label || !isWebAddress(l.url))) return "Give every link a name and a web address, or remove it.";
  return "";
}

// crops to a square and re-encodes, which also drops hidden data such as where the photo was taken
export async function squarePhoto(file: File, size = 512): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, size);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't read the image"))), "image/jpeg", 0.85),
  );
}

export async function saveDetails(me: MyDetails, d: Details, photo: Blob | null) {
  let path = "";
  if (photo) {
    path = `${me.id}/${Date.now()}.jpg`;
    const { error } = await avatars().upload(path, photo, { contentType: "image/jpeg" });
    if (error) throw new Error("Couldn't upload the photo. Try again.");
  }

  const { error } = await supabase
    .from("students")
    .update({
      name: d.name,
      username: d.username,
      bio: d.bio || null,
      links: d.links,
      ...(path ? { avatar_path: path } : {}),
    })
    .eq("id", me.id);
  if (error) {
    if (path) await avatars().remove([path]); // don't leave an unused photo behind
    throw new Error(error.code === "23505" ? "That username is taken." : "Couldn't save. Try again.");
  }

  const secret = await supabase.from("student_private").upsert({ id: me.id, phone: d.phone || null });
  if (secret.error) throw new Error("Saved everything except the phone number. Try again.");

  // the old photo isn't used any more
  if (path && me.avatarPath?.startsWith(`${me.id}/`)) await avatars().remove([me.avatarPath]);
}