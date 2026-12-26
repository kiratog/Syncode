import { useEffect, useState } from "react";
import { LuSearch } from "react-icons/lu";
import AuthForm from "./AuthForm";

type Page = "home" | "login" | "signup";

// anything that isn't log in or sign up counts as home
const readPage = (): Page => {
  const page = window.history.state?.page;
  return page === "login" || page === "signup" ? page : "home";
};

const navButton = "w-20 shrink-0 cursor-pointer border-l font-bold md:w-36 md:text-xl";
const bigButton = "h-15 w-full max-w-72 cursor-pointer text-xl font-semibold";

// everything a logged-out visitor sees
export default function Guest() {
  const [page, setPage] = useState(readPage);

  useEffect(() => {
    const onPop = () => setPage(readPage());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goTo = (next: Page) => {
    if (next === page) return;
    window.history.pushState({ page: next }, "");
    setPage(next);
  };

  return (
    <div className="min-h-dvh bg-white text-black dark:bg-black dark:text-white">
      <header className="flex h-16 shrink-0 border-b md:h-20">
        <a
          href="/"
          className="flex shrink-0 items-center border-r px-3 text-2xl font-extrabold tracking-tight md:w-56 md:px-5 md:text-4xl"
        >
          <span className="text-red font-boldonse">Syncode</span>
        </a>

        {/* looks like search, but sends visitors to log in */}
        <button
          type="button"
          aria-label="Log in to search"
          onClick={() => goTo("login")}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 md:px-6"
        >
          <LuSearch size={24} className="shrink-0" />
          <span className="hidden truncate sm:block">Search colleges, people</span>
        </button>

        <button type="button" onClick={() => goTo("login")} className={`${navButton} bg-blue`}>
          Log in
        </button>
        <button type="button" onClick={() => goTo("signup")} className={navButton}>
          Sign up
        </button>
      </header>

      {page === "home" ? (
        <section className="flex h-[calc(100dvh-4rem)] flex-col items-center justify-center gap-4 px-6 md:h-[calc(100dvh-5rem)] md:flex-row">
          <button type="button" onClick={() => goTo("signup")} className={`${bigButton} bg-blue text-white`}>
            Join Syncode for free
          </button>
          <button type="button" onClick={() => goTo("login")} className={`${bigButton} border`}>
            <span className="text-blue">Already have an account?</span>
          </button>
        </section>
      ) : (
        <AuthForm key={page} mode={page} onSwitch={() => goTo(page === "login" ? "signup" : "login")} />
      )}
    </div>
  );
}