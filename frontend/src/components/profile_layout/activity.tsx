import { useEffect, useState } from "react";
import { LuMessageCircle } from "react-icons/lu";
import { acceptRequest, getInbox, rejectRequest, type Chat, type Person, type Request } from "./InboxApi";

export type Tab = "posts" | "requests" | "inbox";

export type ActivityProps = {
  tab: Tab;
  onTab: (tab: Tab) => void;
  onOpenProfile: (username: string) => void;
  onOpenChat: (chat: Chat) => void;
};

const tabs: Tab[] = ["posts", "requests", "inbox"];

const row = (person: Person, detail: string) => (
  <div className="flex min-w-0 flex-1 items-center gap-4 px-4 py-3 text-left md:px-6">
    <img src={person.avatar} alt="" className="size-16 shrink-0 object-cover" />
    <div className="min-w-0">
      <h2 className="truncate text-xl leading-tight font-bold tracking-tight md:text-2xl">{person.name}</h2>
      {detail && <p className="mt-1 line-clamp-2 text-sm md:text-base">{detail}</p>}
    </div>
  </div>
);

export default function Activity({ tab, onTab, onOpenProfile, onOpenChat }: ActivityProps) {
  const [data, setData] = useState<{ requests: Request[]; chats: Chat[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // reloads on every tab change, so the lists stay fresh
  useEffect(() => {
    getInbox()
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch(() => setError("Couldn't load requests and chats. Refresh to try again."));
  }, [tab]);

  const answer = async (request: Request, accept: boolean) => {
    setBusy(true);
    setError("");
    try {
      await (accept ? acceptRequest : rejectRequest)(request.postId, request.person.id);
      // accepting opens one chat per person, so all their requests go away
      setData(
        (d) =>
          d && {
            ...d,
            requests: d.requests.filter((r) => (accept ? r.person.id !== request.person.id : r !== request)),
          },
      );
      if (accept) setData(await getInbox());
    } catch {
      setError("That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const empty = (text: string) => <p className="p-6">{data ? text : error ? "" : "Loading..."}</p>;

  return (
    <>
      <nav className="grid grid-cols-3 divide-x border-b">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => onTab(t)}
            className={`h-14 cursor-pointer text-lg font-bold capitalize ${tab === t ? "bg-blue text-white" : ""}`}
          >
            {t}
            {t === "requests" && data?.requests.length ? ` (${data.requests.length})` : ""}
          </button>
        ))}
      </nav>

      {tab !== "posts" && error && <p role="alert" className="border-b px-4 py-2 font-bold text-red">{error}</p>}

      {tab === "requests" &&
        (data?.requests.length ? (
          <ul>
            {data.requests.map((r) => (
              <li key={`${r.postId} ${r.person.id}`} className="flex min-h-24 border-b">
                <button type="button" title="Open profile" onClick={() => onOpenProfile(r.person.username)} className="flex min-w-0 flex-1 cursor-pointer">
                  {row(r.person, `Interested in: ${r.headline}`)}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => answer(r, true)}
                  className="w-20 shrink-0 cursor-pointer border-l bg-blue font-bold text-white disabled:cursor-wait md:w-32"
                >
                  Accept
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => answer(r, false)}
                  className="w-20 shrink-0 cursor-pointer border-l font-bold disabled:cursor-wait md:w-32"
                >
                  Reject
                </button>
              </li>
            ))}
          </ul>
        ) : (
          empty("No requests yet.")
        ))}

      {tab === "inbox" &&
        (data?.chats.length ? (
          <ul>
            {data.chats.map((c) => (
              <li key={c.id} className="flex min-h-24 border-b">
                {/* name opens the profile, the rest of the row opens the chat */}
                <button type="button" title="Open profile" onClick={() => onOpenProfile(c.person.username)} className="flex min-w-0 cursor-pointer">
                  {row(c.person, "")}
                </button>
                <button
                  type="button"
                  aria-label={`Chat with ${c.person.name}`}
                  onClick={() => onOpenChat(c)}
                  className="flex min-w-16 flex-1 cursor-pointer items-center justify-end px-6"
                >
                  <LuMessageCircle size={24} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          empty("No chats yet. Accept a request to start one.")
        ))}
    </>
  );
}