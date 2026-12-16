import { NextResponse } from 'next/server';
import { updateRepair, deleteRepair } from '@/features/repairs/services/repair-service';
import { createClient } from '@/utils/supabase/server';
import { requireWriteAccess, requireAdminAccess } from "@/lib/auth/permissions";
import { db } from '@/lib/db';
import { users, repairs, customers } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

async function getUserId(supabaseId: string) {
  const dbUser = await db.select().from(users).where(eq(users.supabaseId, supabaseId));
  return dbUser[0]?.id || null;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const repairId = parseInt(id);
    const [result] = await db.select({
      repair: repairs,
      customerName: customers.name,
      customerEmail: customers.email,
      customerPhone: customers.phone,
      customerCity: customers.city,
      customerRegion: customers.region,
    })
      .from(repairs)
      .leftJoin(customers, eq(repairs.customerId, customers.id))
      .where(eq(repairs.id, repairId));
    
    if (!result) {
      return NextResponse.json({ error: 'Repair not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...result.repair,
      customerName: result.customerName || '',
      customerEmail: result.customerEmail || '',
      customerPhone: result.customerPhone || result.repair.phoneNumber || '',
      city: result.repair.city || result.customerCity || '',
      region: result.repair.region || result.customerRegion || '',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const repairId = parseInt(id);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const writeAccess = await requireWriteAccess();
    if (writeAccess.response) return writeAccess.response;

    const userId = await getUserId(user.id);
    const data = await req.json();
    
    const updatedRepair = await updateRepair(repairId, data, userId || 0);
    return NextResponse.json(updatedRepair);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const repairId = parseInt(id);
    if (!Number.isInteger(repairId) || repairId < 1) {
      return NextResponse.json({ error: 'Invalid repair ID' }, { status: 400 });
    }
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminAccess = await requireAdminAccess();
    if (adminAccess.response) return adminAccess.response;

    const userId = await getUserId(user.id);
    const deletedRepair = await deleteRepair(repairId, userId || 0);
    return NextResponse.json(deletedRepair);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
