import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { inventory } from '@/drizzle/schema';
import { ilike, or, sql } from 'drizzle-orm';
import { createClient } from '@/utils/supabase/server';
import { requireWriteAccess } from "@/lib/auth/permissions";

export async function GET(req: Request) {
  try {
    const query = new URL(req.url).searchParams.get('q')?.trim() || '';
    const searchCondition = query ? or(
      ilike(inventory.partName, `%${query}%`),
      ilike(inventory.partCode, `%${query}%`),
      ilike(inventory.supplier, `%${query}%`),
      ilike(inventory.category, `%${query}%`),
      sql`cast(${inventory.quantity} as text) ilike ${`%${query}%`}`,
    ) : undefined;
    const items = await db.select().from(inventory).where(searchCondition);
    return NextResponse.json(items);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const writeAccess = await requireWriteAccess();
    if (writeAccess.response) return writeAccess.response;

    const data = await req.json();
    const [newItem] = await db.insert(inventory).values({
      ...data,
      quantity: parseInt(data.quantity.toString()),
      minimumStock: parseInt(data.minimumStock.toString()),
    }).returning();
    return NextResponse.json(newItem);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
