// Everything the feed reads from or writes to Supabase goes through this file.
import { supabase } from "../../lib/supabase";
import fallbackAvatar from "../../assets/avatar.jpg";

export type FeedPost = {
  id: string;
  headline: string;
  description: string;
  skills: string[];
  thumbnail_path: string | null;
  author: { id: string; username: string; name: string; college: string; avatar_path: string };
  isMine: boolean;
  liked: boolean;
  interested: boolean;
  following: boolean;
};

export type Comment = { id: string; text: string; name: string; username: string };

// "both" = my college + the people I follow
export type FeedFilter = "all" | "college" | "following" | "both";

type PostRow = {
  id: string;
  headline: string;
  description: string | null;
  skills: string[];
  thumbnail_path: string | null;
  student_id: string;
  students: {
    username: string;
    name: string;
    avatar_path: string | null;
    colleges: { name: string } | null;
  };
  post_reactions: { type: "like" | "interested" }[];
};

type CommentRow = { id: string; text: string; students: { name: string; username: string } | null };

const commentColumns = "id, text, students(name, username)";

const publicUrl = (bucket: "avatars" | "thumbnails", path: string) =>
  supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

async function myId() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Not logged in");
  return id;
}

function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    text: row.text,
    name: row.students?.name ?? "Student",
    username: row.students?.username ?? "",
  };
}

export async function getMyCollege(): Promise<{ id: string; name: string } | null> {
  const me = await myId();
  const { data, error } = await supabase.from("students").select("college_id, colleges(name)").eq("id", me).single();
  if (error) throw error;
  const college = data.colleges as unknown as { name: string } | null;
  return data.college_id && college ? { id: data.college_id, name: college.name } : null;
}

// which posts the feed should include
async function feedRule(filter: FeedFilter, me: string) {
  if (filter === "all") return "student_id.not.is.null"; // everything
  const rules: string[] = [];
  if (filter === "college" || filter === "both") {
    const college = await getMyCollege();
    if (college) rules.push(`college_id.eq.${college.id}`);
  }
  if (filter === "following" || filter === "both") {
    // newest 150 follows, so the request doesn't get too long
    const { data, error } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", me)
      .order("created_at", { ascending: false })
      .limit(150);
    if (error) throw error;
    if (data.length) rules.push(`student_id.in.(${data.map((f) => f.following_id).join(",")})`);
  }
  return rules.join(",") || "student_id.is.null"; // nothing matches
}

// The newest 50 posts. The database already leaves out anyone across a block.
export async function getFeed(filter: FeedFilter): Promise<FeedPost[]> {
  const me = await myId();

  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, headline, description, skills, thumbnail_path, student_id, students(username, name, avatar_path, colleges(name)), post_reactions(type)",
    )
    .eq("post_reactions.student_id", me) // only my own likes and interests
    .or(await feedRule(filter, me))
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  const rows = data as unknown as PostRow[];

  const { data: follows, error: followsError } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", me)
    .in("following_id", rows.map((row) => row.student_id));
  if (followsError) throw followsError;
  const followed = new Set(follows.map((f) => f.following_id));

  return rows.map((row) => ({
    id: row.id,
    headline: row.headline,
    description: row.description ?? "",
    skills: row.skills,
    thumbnail_path: row.thumbnail_path ? publicUrl("thumbnails", row.thumbnail_path) : null,
    author: {
      id: row.student_id,
      username: row.students.username,
      name: row.students.name,
      college: row.students.colleges?.name ?? "",
      avatar_path: row.students.avatar_path
        ? publicUrl("avatars", row.students.avatar_path)
        : fallbackAvatar,
    },
    isMine: row.student_id === me,
    liked: row.post_reactions.some((r) => r.type === "like"),
    interested: row.post_reactions.some((r) => r.type === "interested"),
    following: followed.has(row.student_id),
  }));
}

export async function setReaction(postId: string, type: "like" | "interested", on: boolean) {
  const me = await myId();
  const table = supabase.from("post_reactions");
  const { error } = on
    ? await table.insert({ post_id: postId, student_id: me, type })
    : await table.delete().eq("post_id", postId).eq("student_id", me).eq("type", type);
  // 23505 = it's already there (say, from another tab), which is what we wanted
  if (error && error.code !== "23505") throw error;
}

export async function setFollow(studentId: string, on: boolean) {
  const me = await myId();
  const table = supabase.from("follows");
  const { error } = on
    ? await table.insert({ follower_id: me, following_id: studentId })
    : await table.delete().eq("follower_id", me).eq("following_id", studentId);
  if (error && error.code !== "23505") throw error;
}

// newest first, at most 100
export async function getComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from("comments")
    .select(commentColumns)
    .eq("post_id", postId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data as unknown as CommentRow[]).map(toComment);
}

export async function addComment(postId: string, text: string): Promise<Comment> {
  const me = await myId();
  const { data, error } = await supabase
    .from("comments")
    .insert({ post_id: postId, student_id: me, text })
    .select(commentColumns)
    .single();
  if (error) throw error;
  return toComment(data as unknown as CommentRow);
}

// so tapping your own name can open your own profile
export async function getMyUsername(): Promise<string> {
  const me = await myId();
  const { data, error } = await supabase.from("students").select("username").eq("id", me).single();
  if (error) throw error;
  return data.username;
}