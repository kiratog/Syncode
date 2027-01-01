import { lazy, Suspense, useEffect, useState } from 'react';
import { needsUsername, onAuthChange, type AuthUser } from './components/auth/authApi';
import Guest from './components/auth/Guest';
import ChooseUsername from './components/auth/ChooseUsername';
import Navbar from './components/layout/Nav'
import Feed from './components/layout/Feed'
import { getMyUsername, type FeedFilter } from './components/layout/feedApi';
const Profile = lazy(() => import('./components/profile_layout/Profile'));
import ProfileMenu from './components/profile_layout/ProfileMenu';
import SearchResults from './components/profile_layout/SearchResults';
import CreatePost from './components/layout/CreatePost';
import Events from './components/layout/Events';
import AddEvent from './components/layout/AddEvent';
import ChatView from './components/profile_layout/ChatView';
import type { Tab } from './components/profile_layout/Activity';
import type { Chat } from './components/profile_layout/InboxApi';

// username is only set on someone else's profile
type View = { page: "feed" | "profile" | "chat" | "create" | "addEvent"; username?: string; tab?: Tab; chat?: Chat };

const home: View = { page: "feed" };

// history entries left by the logged-out pages count as home
const readView = (state: View | null): View =>
  state?.page === "feed" || state?.page === "profile" || state?.page === "chat" || state?.page === "create" || state?.page === "addEvent" ? state : home;

// the logged-in app
function Main() {
  const [view, setView] = useState(() => readView(window.history.state));
  const [query, setQuery] = useState("");
  const [myUsername, setMyUsername] = useState("");
  const [feedKey, setFeedKey] = useState(0);
  const [filter, setFilter] = useState<FeedFilter>("all");
  const [events, setEvents] = useState(false); // the feed shows events instead of posts
  const { page, username, tab = "posts", chat } = view;
  const searching = query.trim() !== "";

  useEffect(() => {
    getMyUsername().then(setMyUsername).catch(() => {});
  }, []);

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

  // remembered in history, so Back returns to the same tab
  const setTab = (next: Tab) => {
    const updated: View = { page: "profile", tab: next };
    window.history.replaceState(updated, "");
    setView(updated);
  };

  // tapping yourself opens your own profile, not the visitor view
  const openProfile = (name: string) =>
    goTo({ page: "profile", username: name === myUsername ? undefined : name });

  return (
    <>
      <Navbar
        query={query}
        onSearch={setQuery}
        onCreateClick={() => goTo({ page: "create" })}
        filter={filter}
        onFilter={(next) => {
          setFilter(next);
          goTo(home); // show the filtered feed
        }}
        events={events}
        onEvents={(on) => {
          setEvents(on);
          goTo(home);
        }}
        onProfileClick={() => goTo({ page: "profile" })}
        menu={page === "profile" && !username ? <ProfileMenu /> : undefined}
      />

      {/* results take over while there's text in the search box */}
      {searching && <SearchResults query={query} onPick={openProfile} />}
      <div hidden={searching || page !== "feed"}>
        {events ? (
          <Events key={`${feedKey}-${filter}`} filter={filter} onOpenProfile={openProfile} onAdd={() => goTo({ page: "addEvent" })} />
        ) : (
          <Feed key={`${feedKey}-${filter}`} filter={filter} onOpenProfile={openProfile} />
        )}
      </div>
      {!searching && page === "profile" && (
        <Suspense fallback={<p className="p-6">Loading...</p>}>
         <Profile
           key={username}
           username={username}
            tab={tab}
            onTab={setTab}
            onOpenProfile={openProfile}
            onOpenChat={(next) => goTo({ page: "chat", chat: next })}
          />
        </Suspense>
      )}
      {page === "create" && (
        <div hidden={searching}>
          <CreatePost
            onBack={() => window.history.back()}
            onPosted={() => {
              setFilter("all"); // so the new post is not filtered out
              setEvents(false);
              setFeedKey((k) => k + 1); // reloads the feed, so the new post shows
              window.history.replaceState(home, "");
              setView(home);
            }}
          />
        </div>
      )}
      {page === "addEvent" && (
        <div hidden={searching}>
          <AddEvent
            onBack={() => window.history.back()}
            onAdded={() => {
              setFilter("all");
              setEvents(true);
              setFeedKey((k) => k + 1); // reloads the events, so the new one shows
              window.history.replaceState(home, "");
              setView(home);
            }}
          />
        </div>
      )}
      {!searching && page === "chat" && chat && (
        <ChatView key={chat.id} chat={chat} onBack={() => window.history.back()} onOpenProfile={openProfile} />
      )}
    </>
  );
}

function App() {
  // undefined = still checking, null = logged out
  const [user, setUser] = useState<AuthUser | null>();
  const [check, setCheck] = useState<{ id: string; needs: boolean }>();
  useEffect(() => onAuthChange(setUser), []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    needsUsername(userId)
      .catch(() => false)
      .then((needs) => setCheck({ id: userId, needs }));
  }, [userId]);

  if (user === undefined) return null;
  if (!user) return <Guest />;
  if (check?.id !== user.id) return null;
  if (check.needs) return <ChooseUsername onDone={() => setCheck({ id: user.id, needs: false })} />;
  return <Main />;
}

export default App