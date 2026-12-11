import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { customers } from '@/drizzle/schema';
import { ilike, or } from 'drizzle-orm';
import { createClient } from '@/utils/supabase/server';
import { requireWriteAccess } from "@/lib/auth/permissions";

export async function GET(req: Request) {
  try {
    const query = new URL(req.url).searchParams.get('q')?.trim() || '';
    const searchCondition = query ? or(
      ilike(customers.name, `%${query}%`),
      ilike(customers.phone, `%${query}%`),
      ilike(customers.email, `%${query}%`),
      ilike(customers.city, `%${query}%`),
      ilike(customers.region, `%${query}%`),
    ) : undefined;
    const allCustomers = await db.select().from(customers).where(searchCondition);
    return NextResponse.json(allCustomers);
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
    const [newCustomer] = await db.insert(customers).values(data).returning();
    return NextResponse.json(newCustomer);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
