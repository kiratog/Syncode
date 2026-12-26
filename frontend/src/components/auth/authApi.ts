// authApi.ts
import { supabase } from "../../lib/supabase";
import type { User } from "@supabase/supabase-js";

export type AuthUser = User;
export async function logIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}

export async function signUp(name: string, email: string, password: string, college: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, college_name: college } },
  });
  if (error) throw new Error(error.message);
  // with email confirmation on there's no session until the link is clicked
  if (!data.session) throw new Error("Check your email to confirm your account.");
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