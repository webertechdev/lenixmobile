import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { appConstants } from "@/drizzle/schema";
import { getCurrentDbUser } from "@/lib/auth/permissions";

const ALLOWED_CATEGORIES = new Set([
  "city",
  "fault_type",
  "aftersales_handler",
  "complaint",
  "other_repair_issue",
  "solution",
]);

export async function GET() {
  try {
    const { user } = await getCurrentDbUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rows = await db.select().from(appConstants).orderBy(asc(appConstants.category), asc(appConstants.value));
    return NextResponse.json(rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Unable to load constants" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { user, dbUser } = await getCurrentDbUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!dbUser || dbUser.role !== "admin") return NextResponse.json({ error: "Only administrators can manage constants." }, { status: 403 });
    const body = await request.json();
    const category = String(body.category || "").trim();
    const value = String(body.value || "").trim();
    if (!ALLOWED_CATEGORIES.has(category) || !value) return NextResponse.json({ error: "A valid category and value are required." }, { status: 400 });
    const metadata = category === "city" && body.region ? { region: String(body.region).trim() } : null;
    const [created] = await db.insert(appConstants).values({ category, value, metadata }).returning();
    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Unable to add constant" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { user, dbUser } = await getCurrentDbUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!dbUser || dbUser.role !== "admin") return NextResponse.json({ error: "Only administrators can manage constants." }, { status: 403 });
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "A valid constant id is required." }, { status: 400 });
    await db.delete(appConstants).where(eq(appConstants.id, id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Unable to delete constant" }, { status: 500 });
  }
}
