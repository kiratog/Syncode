import { useEffect, useState } from 'react';
import { onAuthChange, type AuthUser } from './components/auth/authApi';
import Guest from './components/auth/Guest';
import Navbar from './components/layout/nav'
import Feed from './components/layout/feed'
import Profile from './components/profile_layout/profile';
import ProfileMenu from './components/profile_layout/profileMenu';
import SearchResults from './components/profile_layout/searchResults';

// username is only set on someone else's profile
type View = { page: "feed" | "profile"; username?: string };

const home: View = { page: "feed" };

// history entries left by the logged-out pages count as home
const readView = (state: View | null): View =>
  state?.page === "feed" || state?.page === "profile" ? state : home;

// the logged-in app
function Main() {
  const [view, setView] = useState(() => readView(window.history.state));
  const [query, setQuery] = useState("");
  const { page, username } = view;
  const searching = query.trim() !== "";

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      setQuery("");
      setView(readView(e.state));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goTo = (next: View) => {
    setQuery(""); // closes the search results
    if (next.page === page && next.username === username) return;
    window.history.pushState(next, "");
    setView(next);
  };

  return (
    <>
      <Navbar
        query={query}
        onSearch={setQuery}
        onProfileClick={() => goTo({ page: "profile" })}
        menu={page === "profile" && !username ? <ProfileMenu /> : undefined}
      />

      {/* results take over while there's text in the search box */}
      {searching && (
        <SearchResults query={query} onPick={(name) => goTo({ page: "profile", username: name })} />
      )}
      <div hidden={searching || page !== "feed"}><Feed /></div>
      {!searching && page === "profile" && <Profile key={username} username={username} />}
    </>
  );
}

function App() {
  // undefined = still checking, null = logged out
  const [user, setUser] = useState<AuthUser | null>();
  useEffect(() => onAuthChange(setUser), []);

  if (user === undefined) return null;
  return user ? <Main /> : <Guest />;
}

export default App