import { useState } from "react";
import { LuImagePlus } from "react-icons/lu";
import { chooseUsername, logOut, saveAbout } from "./authApi";

// same look as the login form
const ring = "focus:outline-2 focus:-outline-offset-2 focus:outline-blue";
const field = `h-16 w-full border-b bg-transparent px-6 placeholder:text-current ${ring}`;
const primary = "h-16 w-full cursor-pointer bg-blue text-xl font-semibold text-white disabled:cursor-wait";

// Shown once, to Google users. Step 1: username and password. Step 2: optional extras.
export default function ChooseUsername({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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

  // our own error line, so the browser's pop-up bubbles never show (noValidate on the forms)
  const message = error && (
    <p role="alert" className="border-b px-6 py-2 font-bold">
      <span className="text-red">{error}</span>
    </p>
  );

  return (
    <>
      <header className="flex h-16 shrink-0 border-b md:h-20">
        <span className="flex items-center border-r px-3 text-2xl font-extrabold tracking-tight md:w-56 md:px-5 md:text-4xl">
          <span className="font-boldonse text-red">Syncode</span>
        </span>
        <button type="button" onClick={logOut} className="ml-auto cursor-pointer border-l px-5 font-bold md:px-8">
          Log out
        </button>
      </header>

      <section className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col overflow-y-auto md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x">
        <div className="my-auto border-y">
          <div className="border-b px-6 py-8 text-center">
            <h1 className="text-3xl font-bold">{step === 1 ? "Choose your username" : "Tell us about you"}</h1>
            <p className="mt-2">
              {step === 1 ? "With a password, you can log in without Google too" : "All optional"}
            </p>
          </div>

          {step === 1 ? (
            <form
              key="account"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const username = String(data.get("username")).trim().toLowerCase();
                const password = String(data.get("password"));
                if (!/^[a-z0-9_]{3,20}$/.test(username)) return setError("Username: 3-20 letters, numbers or _");
                if (password.length < 8) return setError("Password needs at least 8 characters");
                run(async () => {
                  await chooseUsername(username, password);
                  setStep(2);
                });
              }}
            >
              <input name="username" maxLength={20} placeholder="Username" aria-label="Username" autoComplete="username" autoCapitalize="none" className={field} />
              <input name="password" type="password" placeholder="Password (8+ characters)" aria-label="Password" autoComplete="new-password" className={field} />
              {message}
              <button type="submit" disabled={busy} className={primary}>
                Continue
              </button>
            </form>
          ) : (
            <form
              key="about"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                run(async () => {
                  await saveAbout(
                    photo?.file ?? null,
                    String(data.get("bio")).trim(),
                    String(data.get("college")).trim(),
                  );
                  onDone();
                });
              }}
            >
              <label className="flex cursor-pointer items-center border-b focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-blue">
                <span className="shrink-0 border-r">
                  <span className="grid size-28 place-items-center">
                    {photo ? <img src={photo.url} alt="" className="size-full object-cover" /> : <LuImagePlus size={28} />}
                  </span>
                </span>
                <span className="px-6 font-semibold">{photo ? "Change photo" : "Add a profile photo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (photo) URL.revokeObjectURL(photo.url);
                    setPhoto({ file, url: URL.createObjectURL(file) });
                    setError("");
                  }}
                />
              </label>
              <textarea name="bio" rows={3} maxLength={300} placeholder="Bio" aria-label="Bio" className={`block w-full resize-none border-b bg-transparent px-6 py-5 placeholder:text-current ${ring}`} />
              <input name="college" maxLength={100} placeholder="College" aria-label="College" className={field} />
              {message}
              <button type="submit" disabled={busy} className={primary}>
                Save
              </button>
              <button type="button" disabled={busy} onClick={onDone} className="h-16 w-full cursor-pointer text-lg font-semibold">
                <span className="text-blue">Skip for now</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}