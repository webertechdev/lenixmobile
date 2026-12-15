import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { repairs, customers } from "@/drizzle/schema";
import { getCurrentDbUser } from "@/lib/auth/permissions";

export async function GET(request: Request) {
  try {
    const { user } = await getCurrentDbUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const imei = new URL(request.url).searchParams.get("imei")?.trim();
    if (!imei) return NextResponse.json({ repair: null });
    const rows = await db.select({ repair: repairs, customerName: customers.name })
      .from(repairs)
      .leftJoin(customers, eq(repairs.customerId, customers.id))
      .where(eq(repairs.imei, imei))
      .orderBy(desc(sql`CASE WHEN ${repairs.status} <> 'completed' THEN 1 ELSE 0 END`), desc(repairs.createdAt), desc(repairs.id))
      .limit(1);
    if (!rows.length) return NextResponse.json({ repair: null });
    return NextResponse.json({ repair: { ...rows[0].repair, customerName: rows[0].customerName } });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Unable to check IMEI" }, { status: 500 });
  }
}
