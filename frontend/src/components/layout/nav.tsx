import { LuPlus, LuSearch } from 'react-icons/lu'
import avatar from '../../assets/avatar.jpg'

export default function Navbar() {
  return (
    <header className="flex h-16 shrink-0 border-b md:h-20 content-center">
      <a
        href="/"
        className="flex shrink-0 items-center border-r px-3 text-2xl font-extrabold tracking-tight md:w-56 md:px-5 md:text-4xl h-full"
      >
        <span className="text-red font-boldonse">Syncode</span>
      </a>

      {/* a label, so clicking the icon focuses the input too */}
      <label className="flex min-w-0 flex-1 cursor-text items-center gap-2 px-3 md:gap-3 md:px-6">
        <LuSearch size={24} className="shrink-0 opacity-50" />
        <input
          type="search"
          placeholder="Search colleges, people"
          aria-label="Search colleges and people"
          className="h-full min-w-0 flex-1 border-b-2 border-transparent outline-none"
        />
      </label>

      {/* opens the upload form later */}
      <button
        type="button"
        aria-label="Create post"
        title="Create post"
        className="flex w-12 shrink-0 cursor-pointer items-center justify-center border-l md:w-20"
      >
        <LuPlus size={24} />
      </button>

      <button
        type="button"
        aria-label="Your profile"
        className="flex w-12 shrink-0 items-center justify-center border-l md:w-20"
      >
        <img
          src={avatar}
          alt=""
          className="size-10 rounded-full object-cover md:size-14"
        />
      </button>
    </header>
  );
}