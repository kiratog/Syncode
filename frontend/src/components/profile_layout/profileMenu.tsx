import { useEffect, useRef, useState } from "react";
import { LuEllipsisVertical, LuLogOut, LuUserPen } from "react-icons/lu";
import { logOut } from "../auth/authApi";
import EditProfile from "./EditProfile";

export default function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const saved = useRef(false);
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

  // the edit screen is its own history step, so the browser's back button closes it
  useEffect(() => {
    if (!editing) return;
    const onBack = () => {
      if (saved.current) window.location.reload(); // shows the new details everywhere
      else setEditing(false);
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [editing]);

  const editProfile = () => {
    setOpen(false);
    saved.current = false;
    window.history.pushState(window.history.state, ""); // keeps the current page on refresh
    setEditing(true);
  };

  // the ones without onClick aren't functional yet
  const items = [
    { label: "Edit profile", Icon: LuUserPen, onClick: editProfile },
    { label: "Log out", Icon: LuLogOut, color: "text-red", onClick: logOut },
  ];

  return (
    <div ref={menu} className="relative flex shrink-0">
      <button
        type="button"
        aria-label="Profile menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-12 shrink-0 cursor-pointer items-center justify-center border-l md:w-20"
      >
        <LuEllipsisVertical size={24} />
      </button>

      {open && (
        <ul className="absolute top-full right-0 z-40 w-60 divide-y border bg-white text-black antialiased dark:bg-black dark:text-white">
          {items.map(({ label, Icon, color = "", onClick }) => (
            <li key={label}>
              <button type="button" className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 font-bold ${color}`} onClick={onClick}>
                <Icon size={20} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <EditProfile
          onCancel={() => window.history.back()}
          onSaved={() => {
            saved.current = true;
            window.history.back();
          }}
        />
      )}
    </div>
  );
}