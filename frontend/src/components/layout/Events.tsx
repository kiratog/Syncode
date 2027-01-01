import { useEffect, useState } from "react";
import { LuArrowLeft, LuArrowRight, LuExternalLink, LuPlus } from "react-icons/lu";
import { amIRep, deleteEvent, getEvents, statusOf, type CampusEvent } from "./eventApi";
import type { FeedFilter } from "./feedApi";

// same column as the feed
const column = "mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x";
const arrow = "grid w-16 shrink-0 cursor-pointer place-items-center md:w-20";
const statusStyle = { Open: "text-blue", "Closing soon": "bg-red text-white", Closed: "text-red" };

// "2027-01-31" -> "31 Jan 2027"
const showDate = (date: string) =>
  new Date(date.length === 10 ? `${date}T00:00` : date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

type Props = { filter: FeedFilter; onOpenProfile: (username: string) => void; onAdd: () => void };

export default function Events({ filter, onOpenProfile, onAdd }: Props) {
  const [events, setEvents] = useState<CampusEvent[] | null>(null);
  const [index, setIndex] = useState(0);
  const [rep, setRep] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getEvents(filter)
      .then(setEvents)
      .catch(() => setError("Couldn't load the events. Refresh to try again."));
    amIRep().then(setRep).catch(() => {});
  }, []);

  if (!events) return <p className="p-6">{error || "Loading..."}</p>;

  // only reps see this
  const addButton = rep && (
    <button
      type="button"
      onClick={onAdd}
      className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 border-b bg-blue font-bold text-white"
    >
      <LuPlus size={20} /> Add event
    </button>
  );

  if (events.length === 0) {
    return (
      <section className={column}>
        {addButton}
        <p className="p-6">No upcoming events.</p>
      </section>
    );
  }

  const event = events[index];
  const status = statusOf(event.deadline);
  const details = [
    ["Register by", showDate(event.deadline)],
    ["Event date", showDate(event.eventDate)],
    ["Where", event.mode === "online" ? "Online" : `Offline · ${event.venue}`],
    ["Who can join", event.audience === "everyone" ? "Everyone" : `${event.college} only`],
  ];

  // % makes it loop, like the feed
  const move = (step: number) => {
    setIndex((i) => (i + step + events.length) % events.length);
    setConfirming(false);
    setError("");
  };

  // first tap asks, second tap deletes
  const remove = async () => {
    if (!confirming) return setConfirming(true);
    setBusy(true);
    setError("");
    try {
      await deleteEvent(event.id);
      setEvents(events.filter((e) => e.id !== event.id));
      setIndex(0);
    } catch {
      setError("Couldn't delete it. Try again.");
    }
    setBusy(false);
    setConfirming(false);
  };

  return (
    <section className={column}>
      {addButton}

      {/* Which rep added it, and if registration is open */}
      <div className="flex h-16 shrink-0 border-b md:h-20">
        <button
          type="button"
          title="Open profile"
          disabled={!event.rep}
          onClick={() => event.rep && onOpenProfile(event.rep.username)}
          className="flex min-w-0 flex-1 cursor-pointer text-left disabled:cursor-default"
        >
          {event.rep && <img src={event.rep.avatar_path} alt="" className="h-full w-16 shrink-0 border-r object-cover md:w-20" />}
          <span className="flex min-w-0 flex-1 flex-col justify-center px-4">
            <span className="truncate font-bold">{event.rep?.name ?? "Campus rep"}</span>
            <span className="truncate text-sm">
              {event.rep && `@${event.rep.username} · `}Rep, {event.college}
            </span>
          </span>
        </button>
        <p className={`grid w-28 shrink-0 place-items-center border-l text-center font-bold ${statusStyle[status]}`}>
          {status}
        </p>
      </div>

      <article key={event.id} className="flex-1 overflow-y-auto p-6 wrap-break-word">
        {!event.approved && <p className="mb-3 font-bold text-red">Waiting for approval. Only you can see this.</p>}
        <h2 className="text-2xl font-bold">{event.name}</h2>
        <p>by {event.organiser}</p>

        <dl className="mt-4 divide-y border-y">
          {details.map(([label, value]) => (
            <div key={label} className="flex gap-4 py-3">
              <dt className="w-32 shrink-0 font-bold">{label}</dt>
              <dd className="min-w-0">{value}</dd>
            </div>
          ))}
        </dl>

        <a
          href={event.link}
          target="_blank"
          rel="noreferrer"
          className="mt-6 flex items-center justify-center gap-2 border border-blue py-3 font-bold text-blue"
        >
          Official link <LuExternalLink size={20} />
        </a>
        <p className="mt-4 text-sm">Last checked {showDate(event.checkedAt)}</p>

        {event.isMine && (
          <button type="button" disabled={busy} onClick={remove} className="mt-4 cursor-pointer font-bold text-red disabled:cursor-wait">
            {confirming ? "Tap again to delete" : "Delete event"}
          </button>
        )}
      </article>

      {error && (
        <p role="alert" className="shrink-0 border-t px-4 py-2 font-bold text-red">
          {error}
        </p>
      )}

      {/* previous | where you are | next */}
      <div className="flex h-16 shrink-0 border-t md:h-20">
        <button type="button" aria-label="Previous event" onClick={() => move(-1)} className={arrow}>
          <LuArrowLeft size={24} />
        </button>
        <p className="grid flex-1 place-items-center border-x font-bold">
          {index + 1} of {events.length}
        </p>
        <button type="button" aria-label="Next event" onClick={() => move(1)} className={arrow}>
          <LuArrowRight size={24} />
        </button>
      </div>
    </section>
  );
}