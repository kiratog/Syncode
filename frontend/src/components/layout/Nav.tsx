import { LuCheck, LuPlus, LuSearch, LuSlidersHorizontal, LuUser } from 'react-icons/lu'
import { useEffect, useState, type ReactNode } from "react";
import { getMyCollege, type FeedFilter } from './feedApi';
import { getProfile } from '../profile_layout/profileApi';

export default function Navbar({ onProfileClick, onCreateClick, menu, query, onSearch, filter, onFilter, events, onEvents }: {
  onProfileClick: () => void;
  onCreateClick: () => void;
  menu?: ReactNode;
  query: string;
  onSearch: (value: string) => void;
  filter: FeedFilter;
  onFilter: (filter: FeedFilter) => void;
  events: boolean;
  onEvents: (on: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  // undefined = still loading, "" = no college
  const [college, setCollege] = useState<string>();
  const [pfp, setPfp] = useState<string>();

  // the logged-in user's own picture
  useEffect(() => {
    getProfile()
      .then((data) => setPfp(data.profile.avatar_path))
      .catch(() => {});
  }, []);

  const toggle = () => {
    setOpen(!open);
    if (!open) getMyCollege().then((c) => setCollege(c?.name ?? "")).catch(() => {});
  };

  // college and following: neither = everything, both = either one. Events = show events instead of posts
  const fromCollege = filter === "college" || filter === "both";
  const fromFollowing = filter === "following" || filter === "both";
  const choose = (mine: boolean, followed: boolean) =>
    onFilter(mine && followed ? "both" : mine ? "college" : followed ? "following" : "all");

  const options = [
    {
      label: college === "" ? "No college on your account" : `From ${college ?? "your college"}`,
      on: fromCollege,
      disabled: !college,
      toggle: () => choose(!fromCollege, fromFollowing),
    },
    {
      label: "People you follow",
      on: fromFollowing,
      disabled: false,
      toggle: () => choose(fromCollege, !fromFollowing),
    },
    { label: "Events", on: events, disabled: false, toggle: () => onEvents(!events) },
  ];

  return (
    <header className="flex h-16 shrink-0 border-b md:h-16 content-center">
      <a
        href="/"
        className="flex shrink-0 items-center border-r px-3 text-2xl font-extrabold tracking-tight md:w-56 md:px-5 md:text-4xl h-full"
      >
        <span className="text-red font-boldonse text-3xl">Syncode</span>
      </a>

      {/* a label, so clicking the icon focuses the input too */}
      <label className="flex min-w-0 flex-1 cursor-text items-center gap-2 px-3 md:gap-3 md:px-6">
        <LuSearch size={24} className="shrink-0 opacity-50" />
        <input
          type="search"
          placeholder="Search colleges, people"
          aria-label="Search colleges and people"
          className="h-full min-w-0 flex-1 border-b-2 border-transparent outline-none"
          value={query}
          onChange={(e) => onSearch(e.target.value)}
        />
      </label>

      <div className="relative flex shrink-0 border-l">
        <button
          type="button"
          aria-label="Filter feed"
          title="Filter feed"
          aria-expanded={open}
          onClick={toggle}
          className={`flex w-12 cursor-pointer items-center justify-center md:w-20 ${filter === "all" && !events ? "" : "text-blue"}`}
        >
          <LuSlidersHorizontal size={24} />
        </button>
        {open && (
          <>
            {/* clicking anywhere else closes the list */}
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <ul className="absolute top-full right-0 z-20 w-64 divide-y border bg-white text-black dark:bg-black dark:text-white">
              {options.map((option) => (
                <li key={option.label}>
                  <button
                    type="button"
                    aria-pressed={option.on}
                    disabled={option.disabled}
                    onClick={option.toggle}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left font-bold disabled:cursor-default ${option.on ? "bg-blue text-white" : ""}`}
                  >
                    {option.label}
                    {option.on && <LuCheck size={20} className="shrink-0" />}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <button
        type="button"
        aria-label="Create post"
        title="Create post"
        className="flex w-12 shrink-0 cursor-pointer items-center justify-center border-l md:w-20"
        onClick={onCreateClick}
      >
        <LuPlus size={24} />
      </button>
      { menu ?? (
        <button
          type="button"
          aria-label="Your profile"
          className="flex w-12 shrink-0 items-center justify-center border-l md:w-20"
          onClick={onProfileClick}
        >
          {pfp ? (
            <img
              src={pfp}
              alt=""
              className="size-10 rounded-full object-cover md:size-14"
            />
          ) : (
            <LuUser size={24} />
          )}
        </button>
      )}
    </header>
  );
}