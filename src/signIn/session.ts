import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Language } from "@/language/language";
import { userOf, type User } from "./signIn";

const COOKIE = "session";
const THIRTY_DAYS = 30 * 24 * 60 * 60;

export async function readSession(): Promise<string | null> {
  return (await cookies()).get(COOKIE)?.value ?? null;
}

export async function saveSession(session: string) {
  (await cookies()).set(COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: THIRTY_DAYS,
  });
}

export async function forgetSession() {
  (await cookies()).delete(COOKIE);
}

type SignedIn = { session: string; user: User };

/** Whoever is signed in, whatever their role. */
export const signedIn = cache(async (): Promise<SignedIn | null> => {
  const session = await readSession();
  const user = session && (await userOf(session));
  return user ? { session, user } : null;
});

/** Where someone belongs once they are signed in. */
export function homePage(language: Language, role: User["role"]) {
  return role === "admin" ? `/${language}/admin` : `/${language}/dealer`;
}

/**
 * The signed-in person, for a page meant for this role. Anyone else is sent to
 * their own page, or to sign in. This only picks the right screen: the database
 * decides what anyone can see.
 */
export async function requireRole(role: User["role"], language: Language): Promise<SignedIn> {
  const current = await signedIn();
  if (!current) redirect(`/${language}/dealer/sign-in`);
  if (current.user.role !== role) redirect(homePage(language, current.user.role));
  return current;
}
