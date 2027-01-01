// Everything the Events feed reads from or writes to Supabase goes through this file.
import { supabase } from "../../lib/supabase";
import fallbackAvatar from "../../assets/avatar.jpg";
import { getMyCollege, type FeedFilter } from "./feedApi";

export type CampusEvent = {
  id: string;
  name: string;
  organiser: string;
  link: string;
  deadline: string; // "2027-01-31"
  eventDate: string;
  mode: "online" | "offline";
  venue: string;
  audience: "college" | "everyone";
  approved: boolean;
  checkedAt: string;
  college: string;
  // null if that account is gone, or there is a block between you
  rep: { username: string; name: string; avatar_path: string } | null;
  isMine: boolean;
};

export type NewEvent = {
  name: string;
  organiser: string;
  link: string;
  deadline: string;
  event_date: string;
  mode: "online" | "offline";
  venue: string | null;
  audience: "college" | "everyone";
};

type EventRow = NewEvent & {
  id: string;
  approved: boolean;
  checked_at: string;
  added_by: string | null;
  colleges: { name: string } | null;
  students: { username: string; name: string; avatar_path: string | null } | null;
};

// a date as "2027-01-31" in the user's time zone, so dates can be compared as text
export const dateText = (daysFromNow = 0) =>
  new Date(Date.now() + daysFromNow * 86_400_000).toLocaleDateString("en-CA");

export const statusOf = (deadline: string) =>
  deadline < dateText() ? "Closed" : deadline <= dateText(3) ? "Closing soon" : "Open";

async function myId() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Not logged in");
  return id;
}

// Upcoming events you can join. "college" and "following" narrow the list, like they do for posts.
export async function getEvents(filter: FeedFilter): Promise<CampusEvent[]> {
  const me = await myId();
  const college = await getMyCollege();

  let query = supabase
    .from("events")
    .select(
      "id, name, organiser, link, deadline, event_date, mode, venue, audience, approved, checked_at, added_by, colleges(name), students(username, name, avatar_path)",
    )
    .gte("event_date", dateText()) // finished events drop off by themselves
    // another college's private events are no use to you
    .or(college ? `audience.eq.everyone,college_id.eq.${college.id}` : "audience.eq.everyone");

  if (filter !== "all") {
    const rules: string[] = [];
    if (filter !== "following" && college) rules.push(`college_id.eq.${college.id}`);
    if (filter !== "college") {
      const { data, error } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", me)
        .order("created_at", { ascending: false })
        .limit(150);
      if (error) throw error;
      if (data.length) rules.push(`added_by.in.(${data.map((f) => f.following_id).join(",")})`);
    }
    query = query.or(rules.join(",") || "id.is.null"); // nothing matches
  }

  const { data, error } = await query.order("deadline").limit(50);
  if (error) throw error;

  const events = (data as unknown as EventRow[]).map((row) => {
    const avatar = row.students?.avatar_path;
    return {
      id: row.id,
      name: row.name,
      organiser: row.organiser,
      link: row.link,
      deadline: row.deadline,
      eventDate: row.event_date,
      mode: row.mode,
      venue: row.venue ?? "",
      audience: row.audience,
      approved: row.approved,
      checkedAt: row.checked_at,
      college: row.colleges?.name ?? "",
      rep: row.students && {
        username: row.students.username,
        name: row.students.name,
        avatar_path: avatar ? supabase.storage.from("avatars").getPublicUrl(avatar).data.publicUrl : fallbackAvatar,
      },
      isMine: row.added_by === me,
    };
  });
  // soonest deadline first, closed ones at the end
  return events.sort((a, b) => Number(statusOf(a.deadline) === "Closed") - Number(statusOf(b.deadline) === "Closed"));
}

// only campus reps have a row here, and you can only see your own
export async function amIRep() {
  const me = await myId();
  const { data, error } = await supabase.from("reps").select("student_id").eq("student_id", me).maybeSingle();
  if (error) throw error;
  return !!data;
}

// the database fills in who added it, for which college, and if it needs approval
export async function addEvent(event: NewEvent) {
  const { error } = await supabase.from("events").insert(event);
  if (error) throw error;
}

export async function deleteEvent(id: string) {
  const { error } = await supabase.from("events").delete().eq("id", id).select("id").single();
  if (error) throw error;
}