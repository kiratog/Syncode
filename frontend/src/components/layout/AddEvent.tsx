import { useState } from "react";
import { LuArrowLeft } from "react-icons/lu";
import { addEvent, dateText } from "./eventApi";

const row = "block border-b px-6 py-4";
const field = "mt-1 w-full border-b-2 border-b-transparent bg-transparent outline-none focus:border-b-blue";

// two square buttons side by side, one of them picked
function Choice<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  // NoInfer: the type comes from "value" only, so older editors don't widen it to string
  options: [NoInfer<T>, string][];
  onChange: (value: NoInfer<T>) => void;
}) {
  return (
    <div className={row}>
      <p className="font-bold">{label}</p>
      <div className="mt-2 flex divide-x border">
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={`flex-1 cursor-pointer py-2 font-bold ${value === key ? "bg-blue text-white" : ""}`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AddEvent({ onBack, onAdded }: { onBack: () => void; onAdded: () => void }) {
  const [name, setName] = useState("");
  const [organiser, setOrganiser] = useState("");
  const [link, setLink] = useState("");
  const [deadline, setDeadline] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [mode, setMode] = useState<"online" | "offline">("online");
  const [venue, setVenue] = useState("");
  const [audience, setAudience] = useState<"college" | "everyone">("college");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy) return;
    // the database checks all of this again
    if (name.trim().length < 3 || organiser.trim().length < 2) return setError("Add the event name and organiser.");
    if (!/^https:\/\/\S+$/.test(link.trim())) return setError("The link must start with https:// and have no spaces.");
    if (deadline > eventDate) return setError("The deadline can't be after the event date.");
    if (mode === "offline" && !venue.trim()) return setError("Add the venue.");

    setBusy(true);
    setError("");
    try {
      await addEvent({
        name: name.trim(),
        organiser: organiser.trim(),
        link: link.trim(),
        deadline,
        event_date: eventDate,
        mode,
        venue: mode === "offline" ? venue.trim() : null,
        audience,
      });
      onAdded();
    } catch {
      setError("Couldn't add the event. Try again.");
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x"
    >
      <div className="flex h-16 shrink-0 border-b md:h-20">
        <button type="button" aria-label="Back" onClick={onBack} className="grid w-16 shrink-0 cursor-pointer place-items-center border-r md:w-20">
          <LuArrowLeft size={24} />
        </button>
        <h1 className="self-center px-4 text-lg font-bold">New event</h1>
      </div>

      <div className="flex-1 overflow-y-auto">
        <label className={row}>
          <span className="font-bold">Event name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required className={`${field} text-2xl font-bold`} />
        </label>
        <label className={row}>
          <span className="font-bold">Organiser</span>
          <input value={organiser} onChange={(e) => setOrganiser(e.target.value)} maxLength={120} required className={field} />
        </label>
        <label className={row}>
          <span className="font-bold">Official link</span>
          <input type="url" value={link} onChange={(e) => setLink(e.target.value)} maxLength={500} required placeholder="https://" className={`${field} placeholder:text-current`} />
        </label>
        <label className={row}>
          <span className="font-bold">Registration deadline</span>
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} min={dateText()} required className={`${field} dark:scheme-dark`} />
        </label>
        <label className={row}>
          <span className="font-bold">Event date</span>
          <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} min={deadline || dateText()} required className={`${field} dark:scheme-dark`} />
        </label>

        <Choice label="Where is it?" value={mode} onChange={setMode} options={[["online", "Online"], ["offline", "Offline"]]} />
        {mode === "offline" && (
          <label className={row}>
            <span className="font-bold">Venue</span>
            <input value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={200} required className={field} />
          </label>
        )}
        <Choice label="Who can join?" value={audience} onChange={setAudience} options={[["college", "My college only"], ["everyone", "Everyone"]]} />
      </div>

      {error && <p role="alert" className="shrink-0 border-t px-4 py-2 font-bold text-red">{error}</p>}

      <button type="submit" disabled={busy} className="h-16 shrink-0 cursor-pointer border-t bg-blue text-lg font-bold text-white disabled:cursor-wait md:h-20">
        {busy ? "Adding..." : "Add event"}
      </button>
    </form>
  );
}