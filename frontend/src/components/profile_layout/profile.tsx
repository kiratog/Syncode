import { useEffect, useState } from "react";
import { LuHandshake, LuHeart, LuMessageCircle, LuPin, LuTrash2 } from "react-icons/lu";
import { supabase } from "../../lib/supabase";
import { getPerson } from "./peopleApi";
import { deletePost, getProfile, setPinned, type Post, type Profile as User } from "./profileApi";
import Activity, { type ActivityProps } from "./activity";

const action = "grid w-12 shrink-0 cursor-pointer place-items-center border-l disabled:cursor-wait md:w-20";

// 1234 shows as 1.2K, so big numbers still fit
const short = new Intl.NumberFormat("en", { notation: "compact" });

type Count = { count: number }[];
type CountRow = { id: string; likes: Count; comments: Count; interested: Count };

// likes, comments and interested people on each of my posts
async function getCounts(): Promise<Record<string, CountRow>> {
  const { data: auth } = await supabase.auth.getSession();
  const { data, error } = await supabase
    .from("posts")
    .select("id, likes:post_reactions(count), interested:post_reactions(count), comments(count)")
    .eq("student_id", auth.session?.user.id ?? "")
    .eq("likes.type", "like")
    .eq("interested.type", "interested");
  if (error) throw error;
  return Object.fromEntries((data as unknown as CountRow[]).map((row) => [row.id, row]));
}

// no username = your own profile (with pin and delete)
export default function Profile({ username, ...activity }: { username?: string } & ActivityProps) {
  const isMine = !username;
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [counts, setCounts] = useState<Record<string, CountRow>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const view = isMine ? activity.tab : "posts"; // visitors only see posts

  useEffect(() => {
    (username ? getPerson(username) : getProfile())
      .then((data) => {
        setUser(data.profile);
        setPosts(data.posts);
      })
      .catch(() => setError("Couldn't load the profile. Refresh to try again."));
  }, [username]);

  useEffect(() => {
    if (username) return;
    getCounts()
      .then(setCounts)
      .catch(() => setError("Couldn't load the counts. Refresh to try again."));
  }, [username]);

  // runs a request for one post, and only updates the screen if it worked
  const run = async (id: string, request: () => Promise<void>, update: () => void) => {
    setBusyId(id);
    setError("");
    try {
      await request();
      update();
    } catch {
      setError("That didn't work. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = (post: Post) => {
    if (!window.confirm(`Delete "${post.headline}"?`)) return;
    run(post.id, () => deletePost(post.id), () =>
      setPosts((all) => all.filter((p) => p.id !== post.id)),
    );
  };

  const togglePin = (post: Post) =>
    run(post.id, () => setPinned(post.id, !post.pinned), () =>
      setPosts((all) => all.map((p) => (p.id === post.id ? { ...p, pinned: !p.pinned } : p))),
    );

  if (!user) return <p className="p-6">{error || "Loading..."}</p>;

  // pinned posts first, the rest keep their order
  const sorted = [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const stats = [
    { label: "Posts", value: posts.length },
    { label: "Followers", value: user.followers },
    { label: "Following", value: user.following },
  ];

  // long names step down a size so words don't break in half
  const nameSize = user.name.length > 16 ? "md:text-2xl lg:text-4xl" : "md:text-3xl lg:text-5xl";

  return (
    // height = screen minus the nav
    <section className="h-[calc(100dvh-4rem)] w-full overflow-y-auto md:h-[calc(100dvh-5rem)]">
      {/* Row 1: pfp | details | counts. On phones: pfp | counts, details below. */}
      <div className="grid grid-cols-[9rem_1fr] border-b md:grid-cols-[14rem_1fr_1fr]">
        <img
          src={user.avatar_path}
          alt={`${user.name}'s profile picture`}
          className="size-36 border-r object-cover md:size-56"
        />

        <div className="order-last col-span-2 min-w-0 border-t p-4 wrap-break-word md:order-0 md:col-span-1 md:flex md:h-56 md:flex-col md:justify-center-safe md:overflow-y-auto md:border-t-0 md:border-r md:px-6 md:py-4">
          {/* name first: it's the most important line */}
          <h1 className={`text-4xl leading-[1.05] font-bold tracking-[-0.01em] ${nameSize}`}>{user.name}</h1>
          <p className="mt-3 flex flex-wrap gap-x-4">
            <span>@{user.username}</span>
            <span className="font-bold">{user.college}</span>
          </p>
          <p className="mt-2 max-w-[60ch] whitespace-pre-line">{user.bio}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5">
            {user.links.map((link) => (
              <li key={link.url}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue underline decoration-1 underline-offset-4 hover:decoration-2"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <dl className="grid grid-rows-3 divide-y md:grid-cols-3 md:grid-rows-1 md:divide-y-0">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-row-reverse items-center justify-end gap-2 px-4 md:flex-col-reverse md:justify-center md:gap-2 md:px-2">
              <dt className="text-sm">{s.label}</dt>
              <dd className="text-3xl leading-none font-bold tracking-[-0.01em] md:text-4xl lg:text-5xl">
                {short.format(s.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {error && <p role="alert" className="border-b px-4 py-2 font-bold text-red">{error}</p>}
      {isMine && <Activity {...activity} />}

      {/* One row per post: content | counts, pin and delete (your own profile only) */}
      {view !== "posts" ? null : sorted.length === 0 ? (
        <p className="p-6">No posts yet.</p>
      ) : (
        <ul>
          {sorted.map((post) => (
            <li key={post.id} className="flex min-h-24 border-b">
              <div className="flex min-w-0 flex-1 items-center gap-4 px-4 py-3 md:px-6">
                {post.thumbnail_path && (
                  <img src={post.thumbnail_path} alt="" className="size-16 shrink-0 object-cover" />
                )}
                <div className="min-w-0">
                  <h2 className="line-clamp-2 text-xl leading-tight font-bold tracking-tight md:line-clamp-1 md:text-2xl">
                    {post.headline}
                  </h2>
                  <p className="mt-1 line-clamp-2 max-w-[70ch] text-sm leading-normal md:text-base">{post.description}</p>
                </div>
              </div>
              {isMine ? (
                <>
                  {/* stacked on phones, side by side on wider screens */}
                  <dl className="flex shrink-0 flex-col justify-center border-l md:flex-row md:divide-x">
                    {[
                      { label: "Likes", Icon: LuHeart, row: counts[post.id]?.likes },
                      { label: "Comments", Icon: LuMessageCircle, row: counts[post.id]?.comments },
                      { label: "Interested", Icon: LuHandshake, row: counts[post.id]?.interested },
                    ].map(({ label, Icon, row }) => (
                      <div key={label} title={label} className="flex items-center gap-1 px-3 md:w-20 md:flex-col md:justify-center md:px-0">
                        <Icon size={20} aria-hidden />
                        <dt className="sr-only">{label}</dt>
                        <dd className="text-sm font-bold">{short.format(row?.[0]?.count ?? 0)}</dd>
                      </div>
                    ))}
                  </dl>
                  <button
                    type="button"
                    aria-label={`Pin ${post.headline}`}
                    title={post.pinned ? "Unpin" : "Pin"}
                    aria-pressed={post.pinned}
                    disabled={busyId !== null}
                    onClick={() => togglePin(post)}
                    className={`${action} ${post.pinned ? "text-blue" : ""}`}
                  >
                    <LuPin size={24} className={post.pinned ? "fill-current" : ""} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${post.headline}`}
                    title="Delete"
                    disabled={busyId !== null}
                    onClick={() => remove(post)}
                    className={action}
                  >
                    <LuTrash2 size={24} />
                  </button>
                </>
              ) : (
                // visitors only see that it's pinned
                post.pinned && (
                  <div className="grid w-12 shrink-0 place-items-center text-blue md:w-20">
                    <LuPin size={24} className="fill-current" aria-label="Pinned" />
                  </div>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}