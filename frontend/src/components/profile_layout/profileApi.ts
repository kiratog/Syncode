import { supabase } from "../../lib/supabase";
import fallbackAvatar from "../../assets/avatar.jpg";

export type Profile = {
  username: string;
  name: string;
  college: string;
  bio: string;
  links: { label: string; url: string }[];
  avatar_path: string;
  followers: number;
  following: number;
};

export type Post = {
  id: string;
  headline: string;
  description: string;
  thumbnail_path: string | null;
  pinned: boolean;
};

type StudentRow = {
  id: string;
  username: string;
  name: string;
  bio: string | null;
  avatar_path: string | null;
  links: { label: string; url: string }[] | null;
  colleges: { name: string } | null;
};

type PostRow = {
  id: string;
  headline: string;
  description: string | null;
  thumbnail_path: string | null;
  pinned: boolean;
};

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
    college: row.colleges?.name ?? "",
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

async function getStats(studentId: string) {
  const { data } = await supabase
    .from("student_stats")
    .select("followers, following")
    .eq("id", studentId)
    .maybeSingle();
  return data as { followers: number; following: number } | null;
}

export async function getProfile(): Promise<{ profile: Profile; posts: Post[] }> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error("Not logged in");

  const { data: student, error } = await supabase
    .from("students")
    .select("*, colleges(name)")
    .eq("id", user.id)
    .single();
  if (error) throw error;

  const [{ data: postRows, error: postsError }, stats] = await Promise.all([
    supabase
      .from("posts")
      .select("*")
      .eq("student_id", user.id)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
    getStats(user.id),
  ]);
  if (postsError) throw postsError;

  return {
    profile: toProfile(student as StudentRow, stats ?? undefined),
    posts: ((postRows ?? []) as PostRow[]).map(toPost),
  };
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", id)
    .select("id")
    .single();
  if (error) throw error;
}

export async function setPinned(id: string, pinned: boolean): Promise<void> {
  const { error } = await supabase
    .from("posts")
    .update({ pinned })
    .eq("id", id)
    .select("id")
    .single();
  if (error) throw error;
}