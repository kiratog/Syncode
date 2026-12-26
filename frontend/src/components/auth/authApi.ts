// authApi.ts
import { supabase } from "../../lib/supabase";
import type { User } from "@supabase/supabase-js";

export type AuthUser = User;
export async function logIn(username: string, password: string) {
  const { data, error } = await supabase.functions.invoke("login", { body: { username, password } });
  if (error) {
    const body = await error.context?.json?.().catch(() => null);
    throw new Error(body?.error ?? "Couldn't log in. Try again.");
  }
  const { error: sessionError } = await supabase.auth.setSession(data);
  if (sessionError) throw new Error(sessionError.message);
}

export async function signUp(name: string, username: string, email: string, password: string, college: string) {
  const { data: free, error: checkError } = await supabase.rpc("username_available", { wanted: username });
  if (checkError) throw new Error(checkError.message);
  if (!free) throw new Error("That username is taken or not allowed");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, username, college_name: college } },
  });
  if (error) throw new Error(error.message);
  // with email confirmation on there's no session until the link is clicked
  if (!data.session) throw new Error("Check your email to confirm your account.");
}

export async function needsUsername(userId: string) {
  const { data, error } = await supabase.from("students").select("username_set").eq("id", userId).single();
  if (error) throw error;
  return !data.username_set;
}

export async function chooseUsername(username: string, password: string) {
  // password first: if it's rejected, nothing else has changed
  const { error: passwordError } = await supabase.auth.updateUser({ password });
  // same_password = it was already saved on an earlier try
  if (passwordError && passwordError.code !== "same_password") throw new Error(passwordError.message);
  const { error } = await supabase.rpc("set_username", { wanted: username });
  if (error) throw new Error(error.message);
}

export async function logInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw new Error(error.message);
}

// for Google users and "Edit profile" later; an empty name clears it
export async function setMyCollege(college: string) {
  const { error } = await supabase.rpc("set_my_college", { college_name: college });
  if (error) throw new Error(error.message);
}

// centre-crops to a small square JPEG, which also drops the location data in phone photos
async function squarePhoto(file: File) {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Couldn't read that photo. Try a JPG or PNG.");
  });
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const paint = canvas.getContext("2d")!;
  paint.fillStyle = "white"; // see-through PNGs would turn black
  paint.fillRect(0, 0, 512, 512);
  paint.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 512, 512);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't prepare that photo."))), "image/jpeg", 0.85),
  );
}

// the optional step after choosing a username; anything left empty is skipped
export async function saveAbout(photo: File | null, bio: string, college: string) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not logged in");
  const userId = session.user.id;
  const changes: { bio?: string; avatar_path?: string } = {};
  if (bio) changes.bio = bio;
  if (photo) {
    const path = `${userId}/${Date.now()}.jpg`;
    const { error } = await supabase.storage
      .from("avatars")
      .upload(path, await squarePhoto(photo), { contentType: "image/jpeg" });
    if (error) throw new Error(error.message);
    changes.avatar_path = path;
  }
  if (Object.keys(changes).length > 0) {
    const { error } = await supabase.from("students").update(changes).eq("id", userId);
    if (error) throw new Error(error.message);
  }
  if (college) await setMyCollege(college);
}

export function onAuthChange(callback: (user: AuthUser | null) => void) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => data.subscription.unsubscribe();
}

export async function logOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}