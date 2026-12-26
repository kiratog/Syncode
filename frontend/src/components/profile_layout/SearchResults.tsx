import { useEffect, useState } from "react";
import { searchPeople } from "./peopleApi";
import type { Profile } from "./profileApi";

export default function SearchResults({ query, onPick }: { query: string; onPick: (username: string) => void }) {
  const [people, setPeople] = useState<Profile[] | null>(null);

  useEffect(() => {
    let stale = false; // ignores late answers for older text
    searchPeople(query).then((found) => {
      if (!stale) setPeople(found);
    });
    return () => {
      stale = true;
    };
  }, [query]);

  if (!people) return null;

  return (
    <section className="h-[calc(100dvh-4rem)] w-full overflow-y-auto md:h-[calc(100dvh-5rem)]">
      {people.length === 0 && <p className="p-6">No one found for “{query}”.</p>}
      <ul>
        {people.map((p) => (
          <li key={p.username} className="border-b">
            <button
              type="button"
              onClick={() => onPick(p.username)}
              className="flex w-full cursor-pointer items-center text-left"
            >
              <img src={p.avatar_path} alt="" className="size-20 shrink-0 border-r object-cover md:size-24" />
              <span className="min-w-0 px-4 md:px-6">
                <span className="block truncate text-xl font-bold">{p.name}</span>
                <span className="block truncate">
                  @{p.username} · {p.college}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}