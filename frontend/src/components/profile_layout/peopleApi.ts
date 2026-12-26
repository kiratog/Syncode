import { supabase } from "../../lib/supabase";
import fallbackAvatar from "../../assets/avatar.jpg";
import type { Post, Profile } from "./profileApi";

type StudentRow = {
  id: string;
  username: string;
  name: string;
  bio: string | null;
  avatar_path: string | null;
  links: { label: string; url: string }[] | null;
  // PostgREST joins can return an object or an array depending on the query
  colleges: { name: string } | { name: string }[] | null;
};

type PostRow = {
  id: string;
  headline: string;
  description: string | null;
  thumbnail_path: string | null;
  pinned: boolean;
};

function collegeName(colleges: StudentRow["colleges"]): string {
  if (!colleges) return "";
  if (Array.isArray(colleges)) return colleges[0]?.name ?? "";
  return colleges.name ?? "";
}

function avatarUrl(path: string | null) {
  if (!path) return fallbackAvatar;
  if (path.startsWith("http") || path.startsWith("data:") || path.startsWith("/")) return path;
  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

function thumbnailUrl(path: string | null) {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return supabase.storage.from("thumbnails").getPublicUrl(path).data.publicUrl;
}

function toProfile(row: StudentRow, stats?: { followers: number; following: number }): Profile {
  return {
    username: row.username,
    name: row.name,
    college: collegeName(row.colleges),
    bio: row.bio ?? "",
    links: row.links ?? [],
    avatar_path: avatarUrl(row.avatar_path),
    followers: stats?.followers ?? 0,
    following: stats?.following ?? 0,
  };
}

function toPost(row: PostRow): Post {
  return {
    id: row.id,
    headline: row.headline,
    description: row.description ?? "",
    thumbnail_path: thumbnailUrl(row.thumbnail_path),
    pinned: row.pinned,
  };
}

export async function searchPeople(query: string): Promise<Profile[]> {
  // strip characters that would break the filter syntax
  const safe = query.replace(/[%*,()"\\]/g, " ").trim();
  if (!safe) return [];
  const like = `%${safe}%`;

  // matching colleges are looked up first: or() can't reach into a joined table
  const { data: colleges, error: collegeError } = await supabase
    .from("colleges")
    .select("id")
    .ilike("name", like)
    .limit(20);
  if (collegeError) throw collegeError;

  const filters = [`name.ilike.${like}`, `username.ilike.${like}`];
  const ids = (colleges ?? []).map((c) => c.id);
  if (ids.length) filters.push(`college_id.in.(${ids.join(",")})`);

  const { data, error } = await supabase
    .from("students")
    // no !inner, so students without a college still show up
    .select("id, username, name, bio, avatar_path, links, colleges(name)")
    .or(filters.join(","))
    .limit(50);
  if (error) throw error;

  return ((data ?? []) as unknown as StudentRow[]).map((row) => toProfile(row));
}

export async function getPerson(username: string): Promise<{ profile: Profile; posts: Post[] }> {
  const { data: student, error } = await supabase
    .from("students")
    .select("*, colleges(name)")
    .eq("username", username)
    .maybeSingle();

  if (error) throw error;
  if (!student) throw new Error("User not found");

  const row = student as unknown as StudentRow;

  const [{ data: postRows, error: postsError }, statsResult] = await Promise.all([
    supabase
      .from("posts")
      .select("*")
      .eq("student_id", row.id)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("student_stats")
      .select("followers, following")
      .eq("id", row.id)
      .maybeSingle(),
  ]);

  if (postsError) throw postsError;

  const stats = statsResult.data as { followers: number; following: number } | null;

  return {
    profile: toProfile(row, stats ?? undefined),
    posts: ((postRows ?? []) as PostRow[]).map(toPost),
  };
}