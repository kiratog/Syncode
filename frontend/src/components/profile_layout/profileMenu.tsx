import { useEffect, useRef, useState } from "react";
import { LuEllipsisVertical, LuLogOut, LuSettings, LuSlidersHorizontal, LuUserPen } from "react-icons/lu";
import { logOut } from "../auth/authApi";

// not functional yet: add an onClick to each one later
const items = [
  { label: "Edit profile", Icon: LuUserPen },
  { label: "Customise feed", Icon: LuSlidersHorizontal },
  { label: "Settings", Icon: LuSettings },
  { label: "Log out", Icon: LuLogOut, color: "text-red", onClick: logOut},
];

export default function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  // close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={menu} className="relative">
      <button
        type="button"
        aria-label="Profile menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid size-16 cursor-pointer place-items-center border-l md:size-20"
      >
        <LuEllipsisVertical size={24} />
      </button>

      {open && (
        <ul className="absolute top-full right-0 z-20 w-60 divide-y border bg-white text-black antialiased dark:bg-black dark:text-white">
          {items.map(({ label, Icon, color = "", onClick}) => (
            <li key={label}>
              <button type="button" className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 font-bold ${color}`} onClick={onClick}>
                <Icon size={20} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}