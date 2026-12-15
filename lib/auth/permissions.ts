import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { users } from "@/drizzle/schema";
import { db } from "@/lib/db";
import { createClient } from "@/utils/supabase/server";

export async function getCurrentDbUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, dbUser: null };
  }

  if (!db) {
    return { user, dbUser: null };
  }

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.supabaseId, user.id));

  return { user, dbUser: dbUser || null };
}

/**
 * Viewer accounts are deliberately read-only. This check is used by all
 * mutation routes so hiding buttons in the UI is not the only protection.
 */
export async function requireWriteAccess() {
  const current = await getCurrentDbUser();

  if (!current.user) {
    return {
      current,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!current.dbUser) {
    return {
      current,
      response: NextResponse.json({ error: "User profile not found" }, { status: 404 }),
    };
  }

  if (current.dbUser.role === "viewer") {
    return {
      current,
      response: NextResponse.json(
        { error: "Viewer accounts have read-only access and cannot edit this portal." },
        { status: 403 },
      ),
    };
  }

  return { current, response: null };
}

export async function requireAdminAccess() {
  const current = await getCurrentDbUser();

  if (!current.user) {
    return { current, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  if (!current.dbUser || current.dbUser.role !== "admin") {
    return { current, response: NextResponse.json({ error: "Only administrators can delete repairs." }, { status: 403 }) };
  }

  return { current, response: null };
}
