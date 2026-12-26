import { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { logIn, logInWithGoogle, signUp } from "./authApi";

// no greys: full colour placeholder, blue outline on focus
const field =
  "h-16 w-full border-b bg-transparent px-6 placeholder:text-current focus:outline-2 focus:-outline-offset-2 focus:outline-blue";

export default function AuthForm({ mode, onSwitch }: { mode: "login" | "signup"; onSwitch: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isSignup = mode === "signup";

  const run = async (request: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await request();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    // the column reaches the bottom of the screen
    <section className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col overflow-y-auto md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x">
      {/* my-auto centres the group, and short screens can still scroll */}
      <div className="my-auto border-y">
        <h1 className="border-b px-6 py-8 text-center text-3xl font-bold">
          {isSignup ? "Join Syncode for free" : "Log in to Syncode"}
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const value = (key: string) => String(data.get(key));
            const username = value("username").trim().toLowerCase();
            run(() =>
              isSignup
                ? signUp(value("name"), username, value("email"), value("password"), value("college"))
                : logIn(username, value("password")),
            );
          }}
        >
          {isSignup && (
            <input name="name" required maxLength={100} placeholder="Name" aria-label="Name" autoComplete="name" className={field} />
          )}
          <input
            name="username"
            required
            pattern={isSignup ? "[A-Za-z0-9_]{3,20}" : undefined}
            title="3-20 letters, numbers or _"
            placeholder="Username"
            aria-label="Username"
            autoComplete="username"
            autoCapitalize="none"
            className={field}
          />
          {isSignup && (
            <input name="email" type="email" required placeholder="Email" aria-label="Email" autoComplete="email" className={field} />
          )}
          <input
            name="password"
            type="password"
            required
            minLength={isSignup ? 8 : undefined}
            placeholder={isSignup ? "Password (8+ characters)" : "Password"}
            aria-label="Password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            className={field}
          />
          {isSignup && (
            <input name="college" maxLength={100} placeholder="College (optional)" aria-label="College" className={field} />
          )}

          {error && (
            <p role="alert" className="border-b px-6 py-2 font-bold">
              <span className="text-red">{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-16 w-full cursor-pointer bg-blue text-xl font-semibold text-white disabled:cursor-wait"
          >
            {isSignup ? "Sign up" : "Log in"}
          </button>
        </form>

        <p className="border-y py-3 text-center font-bold">or</p>

        <button
          type="button"
          disabled={busy}
          onClick={() => run(logInWithGoogle)}
          className="flex h-16 w-full cursor-pointer items-center justify-center gap-3 border-b text-lg font-semibold disabled:cursor-wait"
        >
          <FcGoogle size={24} />
          Continue with Google
        </button>

        <button type="button" onClick={onSwitch} className="h-16 w-full cursor-pointer text-lg font-semibold">
          <span className="text-blue">{isSignup ? "Already have an account?" : "New here? Join for free"}</span>
        </button>
      </div>
    </section>
  );
}