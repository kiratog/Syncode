"use client";

import { useState } from "react";
import {
  LuArrowLeft,
  LuArrowRight,
  LuHandshake,
  LuHeart,
  LuMessageCircle,
  LuSend,
} from "react-icons/lu";

// Fake data, shaped like your posts table. Supabase replaces this later.
const posts = [
  {
    id: 1,
    headline: "Notes swap for our college",
    description: "Seniors upload notes, juniors find them by subject. Looking for a designer.",
    thumbnail_path: "/thumb.jpg",
  },
  {
    id: 2,
    headline: "Split a cab to the station",
    description: "Find students leaving at the same time and share the fare.",
    thumbnail_path: null,
  },
  {
    id: 3,
    headline: "Campus lost and found",
    description: "One place to post what you lost or found.",
    thumbnail_path: null,
  },
];

// adds the id if it's missing, removes it if it's there
function toggle(ids: number[], id: number) {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

const arrow = "grid w-16 shrink-0 cursor-pointer place-items-center md:w-20";
const action = "grid flex-1 cursor-pointer place-items-center";

export default function Feed() {
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState<number[]>([]);
  const [interested, setInterested] = useState<number[]>([]);
  const [showComments, setShowComments] = useState(false);
  // each post's comments, stored under its id
  const [comments, setComments] = useState<Record<number, string[]>>({});
  const [draft, setDraft] = useState("");

  const post = posts[index];
  const isLiked = liked.includes(post.id);
  const isInterested = interested.includes(post.id);
  const postComments = comments[post.id] ?? [];

  // % makes it loop: after the last post comes the first
  const move = (step: number) => {
    setIndex((i) => (i + step + posts.length) % posts.length);
    setShowComments(false);
    setDraft("");
  };

  const addComment = () => {
    const text = draft.trim();
    if (!text) return;
    // newest first, so a new comment shows up at the top
    setComments({ ...comments, [post.id]: [text, ...postComments] });
    setDraft("");
  };

  return (
    // height = screen minus the nav (h-16, or h-20 on wider screens)
    <section className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x">
      {/* The post or its comments. The key makes each view start at the top. */}
      <article
        key={`${post.id}-${showComments}`}
        className="flex-1 overflow-y-auto p-6"
      >
        {showComments ? (
          <>
            <h2 className="text-2xl font-bold">Comments</h2>
            {postComments.length === 0 ? (
              <p className="mt-3 opacity-60">No comments yet. Write the first one.</p>
            ) : (
              <ul className="mt-3 divide-y">
                {postComments.map((text, i) => (
                  <li key={postComments.length - i} className="py-3">
                    <p className="font-bold">You</p>
                    <p className="wrap-break-words">{text}</p>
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
          </>
        )}
      </article>

      {/* Comment box, only while comments are open */}
      {showComments && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addComment();
          }}
          className="flex h-16 shrink-0 border-t md:h-20"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a comment"
            aria-label="Write a comment"
            className="min-w-0 flex-1 border-r bg-transparent px-6 outline-none focus:bg-current/5"
          />
          <button type="submit" aria-label="Post comment" className={arrow}>
            <LuSend size={24} />
          </button>
        </form>
      )}

      {/* Bottom section: previous | like, interested, comment | next */}
      <div className="flex h-16 shrink-0 border-t md:h-20">
        <button
          type="button"
          aria-label="Previous post"
          onClick={() => move(-1)}
          className={arrow}
        >
          <LuArrowLeft size={24} />
        </button>

        <div className="flex flex-1 border-x">
          <button
            type="button"
            aria-label="Like"
            title="Like"
            aria-pressed={isLiked}
            onClick={() => setLiked(toggle(liked, post.id))}
            className={`${action} ${isLiked ? "text-red" : ""}`}
          >
            <LuHeart size={24} className={isLiked ? "fill-current" : ""} />
          </button>
          <button
            type="button"
            aria-label="Interested"
            title="Interested"
            aria-pressed={isInterested}
            onClick={() => setInterested(toggle(interested, post.id))}
            className={`${action} ${isInterested ? "text-blue" : ""}`}
          >
            <LuHandshake size={24} />
          </button>
          <button
            type="button"
            aria-label="Comment"
            title="Comment"
            aria-pressed={showComments}
            onClick={() => setShowComments(!showComments)}
            className={action}
          >
            <LuMessageCircle size={24} className={showComments ? "fill-current" : ""} />
          </button>
        </div>

        <button
          type="button"
          aria-label="Next post"
          onClick={() => move(1)}
          className={arrow}
        >
          <LuArrowRight size={24} />
        </button>
      </div>
    </section>
  );
}