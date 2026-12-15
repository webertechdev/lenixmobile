import { NextResponse } from 'next/server';
import { createRepair } from '@/features/repairs/services/repair-service';
import { createClient } from '@/utils/supabase/server';
import { requireWriteAccess } from "@/lib/auth/permissions";
import { db } from '@/lib/db';
import { users } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const writeAccess = await requireWriteAccess();
    if (writeAccess.response) return writeAccess.response;

    let dbUser = await db.select().from(users).where(eq(users.supabaseId, user.id));
    let userId = dbUser[0]?.id;
    
    // Auto-create user if not found
    if (!userId) {
      try {
        const [newUser] = await db.insert(users).values({
          supabaseId: user.id,
          email: user.email || '',
          name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          role: 'admin',
        }).returning();
        userId = newUser.id;
      } catch (err) {
        console.error('Failed to auto-create user:', err);
        // Continue with null userId - repair will still be created
      }
    }

    const data = await req.json();
    const newRepair = await createRepair(data, userId);
    
    return NextResponse.json(newRepair);
  } catch (error: any) {
    return NextResponse.json({ error: error.message, existingRepairId: error.existingRepairId }, { status: error.statusCode || 500 });
  }
}
