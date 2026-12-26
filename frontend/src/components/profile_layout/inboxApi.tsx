import { supabase } from "../../lib/supabase";
import fallbackAvatar from "../../assets/avatar.jpg";

export type Person = { id: string; name: string; username: string; avatar: string };
export type Request = { postId: string; headline: string; person: Person };
export type Chat = { id: string; person: Person };
export type Message = { id: string; sender_id: string; text: string; created_at: string };

type StudentRow = { id: string; name: string; username: string; avatar_path: string | null };
type ChatRow = { id: string; student_a: string; student_b: string };
type InterestRow = { post_id: string; student_id: string; posts: { headline: string }; students: StudentRow | null };

function toPerson({ id, name, username, avatar_path: path }: StudentRow): Person {
  const avatar = !path
    ? fallbackAvatar
    : path.startsWith("http") || path.startsWith("/")
      ? path
      : supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  return { id, name, username, avatar };
}

async function myId() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Not logged in");
  return data.session.user.id;
}

export async function getInbox(): Promise<{ requests: Request[]; chats: Chat[] }> {
  const me = await myId();
  const [chatRes, interestRes, rejectedRes] = await Promise.all([
    supabase.from("chats").select("id, student_a, student_b").order("created_at", { ascending: false }),
    supabase
      .from("post_reactions")
      .select("post_id, student_id, posts!inner(headline, student_id), students(id, name, username, avatar_path)")
      .eq("type", "interested")
      .eq("posts.student_id", me)
      .neq("student_id", me)
      .order("created_at", { ascending: false }),
    supabase.from("rejected_requests").select("post_id, student_id"),
  ]);
  const failed = chatRes.error || interestRes.error || rejectedRes.error;
  if (failed) throw failed;

  const rows = (chatRes.data ?? []) as ChatRow[];
  const otherId = (c: ChatRow) => (c.student_a === me ? c.student_b : c.student_a);
  const partners = new Set(rows.map(otherId));

  const { data, error } = await supabase
    .from("students")
    .select("id, name, username, avatar_path")
    .in("id", [...partners]);
  if (error) throw error;
  const people = new Map(((data ?? []) as StudentRow[]).map((s) => [s.id, toPerson(s)]));

  // blocked people aren't visible, so their chats are left out
  const chats = rows.flatMap((c) => {
    const person = people.get(otherId(c));
    return person ? [{ id: c.id, person }] : [];
  });

  const rejected = new Set((rejectedRes.data ?? []).map((r) => `${r.post_id} ${r.student_id}`));
  // hide people you already chat with, people you rejected, and blocked people
  const requests = ((interestRes.data ?? []) as unknown as InterestRow[]).flatMap((r) =>
    r.students && !partners.has(r.student_id) && !rejected.has(`${r.post_id} ${r.student_id}`)
      ? [{ postId: r.post_id, headline: r.posts.headline, person: toPerson(r.students) }]
      : [],
  );

  return { requests, chats };
}

export async function acceptRequest(postId: string, personId: string) {
  const { error } = await supabase.rpc("accept_interest", { for_post: postId, from_student: personId });
  if (error) throw error;
}

export async function rejectRequest(postId: string, personId: string) {
  const { error } = await supabase.from("rejected_requests").insert({ post_id: postId, student_id: personId });
  if (error) throw error;
}

export async function getMessages(chatId: string) {
  const { data, error } = await supabase
    .from("messages")
    .select("id, sender_id, text, created_at")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return ((data ?? []) as Message[]).reverse();
}

export async function sendMessage(chatId: string, text: string) {
  const { data, error } = await supabase
    .from("messages")
    .insert({ chat_id: chatId, sender_id: await myId(), text })
    .select("id, sender_id, text, created_at")
    .single();
  if (error) throw error;
  return data as Message;
}