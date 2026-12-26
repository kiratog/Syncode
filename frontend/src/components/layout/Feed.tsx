import { useEffect, useState } from "react";
import {
  LuArrowLeft,
  LuArrowRight,
  LuHandshake,
  LuHeart,
  LuMessageCircle,
  LuSend,
} from "react-icons/lu";
import {
  addComment,
  getComments,
  getFeed,
  setFollow,
  setReaction,
  type Comment,
  type FeedPost,
  type FeedFilter,
} from "./feedApi";

const arrow = "grid w-16 shrink-0 cursor-pointer place-items-center md:w-20";
const action = "grid flex-1 cursor-pointer place-items-center disabled:cursor-wait";

type Props = { onOpenProfile: (username: string) => void; filter: FeedFilter };

export default function Feed({ onOpenProfile, filter }: Props) {
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [index, setIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  // each post's comments, stored under its id
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getFeed(filter)
      .then(setPosts)
      .catch(() => setError("Couldn't load the feed. Refresh to try again."));
  }, []);

  if (!posts) return <p className="p-6">{error || "Loading..."}</p>;
  if (posts.length === 0) return <p className="p-6">No posts yet.</p>;

  const post = posts[index];
  const postComments = comments[post.id];

  // runs one request at a time, and shows an error if it fails
  const run = async (request: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await request();
    } catch {
      setError("That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  // applies the change to every post that matches
  const update = (matches: (p: FeedPost) => boolean, changes: Partial<FeedPost>) =>
    setPosts((all) => all && all.map((p) => (matches(p) ? { ...p, ...changes } : p)));

  const toggleLike = () =>
    run(async () => {
      await setReaction(post.id, "like", !post.liked);
      update((p) => p.id === post.id, { liked: !post.liked });
    });

  const toggleInterested = () =>
    run(async () => {
      await setReaction(post.id, "interested", !post.interested);
      update((p) => p.id === post.id, { interested: !post.interested });
    });

  // following someone updates all of their posts
  const toggleFollow = () =>
    run(async () => {
      await setFollow(post.author.id, !post.following);
      update((p) => p.author.id === post.author.id, { following: !post.following });
    });

  const toggleComments = async () => {
    setShowComments(!showComments);
    setError("");
    if (showComments) return;
    try {
      const list = await getComments(post.id);
      setComments((all) => ({ ...all, [post.id]: list }));
    } catch {
      setError("Couldn't load the comments. Close them and try again.");
    }
  };

  const sendComment = () => {
    const text = draft.trim();
    if (!text || busy) return;
    run(async () => {
      const comment = await addComment(post.id, text);
      setComments((all) => ({ ...all, [post.id]: [comment, ...(all[post.id] ?? [])] }));
      setDraft("");
    });
  };

  // % makes it loop: after the last post comes the first
  const move = (step: number) => {
    setIndex((i) => (i + step + posts.length) % posts.length);
    setShowComments(false);
    setDraft("");
    setError("");
  };

  return (
    // height = screen minus the nav (h-16, or h-20 on wider screens)
    <section className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x">
      {/* Who posted it */}
      <div className="flex h-16 shrink-0 border-b md:h-20">
        <button
          type="button"
          title="Open profile"
          onClick={() => onOpenProfile(post.author.username)}
          className="flex min-w-0 flex-1 cursor-pointer text-left"
        >
          <img
            src={post.author.avatar_path}
            alt=""
            className="h-full w-16 shrink-0 border-r object-cover md:w-20"
          />
          <span className="flex min-w-0 flex-1 flex-col justify-center px-4">
            <span className="truncate font-bold">{post.author.name}</span>
            <span className="truncate text-sm">
              @{post.author.username}
              {post.author.college && ` · ${post.author.college}`}
            </span>
          </span>
        </button>
        {!post.isMine && (
          <button
            type="button"
            aria-pressed={post.following}
            disabled={busy}
            onClick={toggleFollow}
            className={`w-28 shrink-0 cursor-pointer border-l font-bold disabled:cursor-wait ${
              post.following ? "text-blue" : "bg-blue text-white"
            }`}
          >
            {post.following ? "Following" : "Follow"}
          </button>
        )}
      </div>

      {/* The post or its comments. The key makes each view start at the top. */}
      <article
        key={`${post.id}-${showComments}`}
        className="flex-1 overflow-y-auto p-6 wrap-break-word"
      >
        {showComments ? (
          <>
            <h2 className="text-2xl font-bold">Comments</h2>
            {!postComments ? (
              !error && <p className="mt-3">Loading...</p>
            ) : postComments.length === 0 ? (
              <p className="mt-3">No comments yet. Write the first one.</p>
            ) : (
              <ul className="mt-3 divide-y">
                {postComments.map((comment) => (
                  <li key={comment.id} className="py-3">
                    <button
                      type="button"
                      title="Open profile"
                      onClick={() => onOpenProfile(comment.username)}
                      className="cursor-pointer text-left"
                    >
                      <span className="font-bold">{comment.name}</span> @{comment.username}
                    </button>
                    <p>{comment.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            {post.thumbnail_path && (
              <img
                src={post.thumbnail_path}
                alt=""
                className="mb-4 aspect-video w-full object-cover"
              />
            )}
            <h2 className="text-2xl font-bold">{post.headline}</h2>
            <p className="mt-3 whitespace-pre-line">{post.description}</p>
            {post.skills.length > 0 && (
  <>
    <h3 className="mt-6 font-bold">Skills needed</h3>
    <ul className="mt-2 flex flex-wrap gap-2">
      {post.skills.map((skill) => (
        <li key={skill} className="border px-3 py-1">{skill}</li>
      ))}
    </ul>
  </>
)}
          </>
        )}
      </article>

      {error && (
        <p role="alert" className="shrink-0 border-t px-4 py-2 font-bold text-red">
          {error}
        </p>
      )}

      {/* Comment box, only while comments are open */}
      {showComments && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendComment();
          }}
          className="flex h-16 shrink-0 border-t md:h-20"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={2000}
            placeholder="Write a comment"
            aria-label="Write a comment"
            className="min-w-0 flex-1 border-r border-b-2 border-b-transparent bg-transparent px-6 outline-none placeholder:text-current focus:border-b-blue"
          />
          <button
            type="submit"
            aria-label="Post comment"
            disabled={busy || !postComments}
            className={`${arrow} disabled:cursor-wait`}
          >
            <LuSend size={24} />
          </button>
        </form>
      )}

      {/* Bottom section: previous | like, interested, comment | next */}
      <div className="flex h-16 shrink-0 border-t md:h-20">
        <button type="button" aria-label="Previous post" onClick={() => move(-1)} className={arrow}>
          <LuArrowLeft size={24} />
        </button>

        <div className="flex flex-1 border-x">
          <button
            type="button"
            aria-label="Like"
            title="Like"
            aria-pressed={post.liked}
            disabled={busy}
            onClick={toggleLike}
            className={`${action} ${post.liked ? "text-red" : ""}`}
          >
            <LuHeart size={24} className={post.liked ? "fill-current" : ""} />
          </button>
          {/* you can't be interested in your own post */}
          {!post.isMine && (
            <button
              type="button"
              aria-label="Interested"
              title="Interested"
              aria-pressed={post.interested}
              disabled={busy}
              onClick={toggleInterested}
              className={`${action} ${post.interested ? "text-blue" : ""}`}
            >
              <LuHandshake size={24} />
            </button>
          )}
          <button
            type="button"
            aria-label="Comment"
            title="Comment"
            aria-pressed={showComments}
            onClick={toggleComments}
            className={action}
          >
            <LuMessageCircle size={24} className={showComments ? "fill-current" : ""} />
          </button>
        </div>

        <button type="button" aria-label="Next post" onClick={() => move(1)} className={arrow}>
          <LuArrowRight size={24} />
        </button>
      </div>
    </section>
  );
}