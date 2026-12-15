import { NextResponse } from 'next/server';
import { updateTechnician, deleteTechnician } from '@/features/technicians/services/technician-service';
import { createClient } from '@/utils/supabase/server';
import { requireWriteAccess } from "@/lib/auth/permissions";
import { createAdminClient } from '@/utils/supabase/admin';
import { db } from '@/lib/db';
import { technicians, users } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const techId = parseInt(id);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const writeAccess = await requireWriteAccess();
    if (writeAccess.response) return writeAccess.response;
    if (writeAccess.current.dbUser?.role !== 'admin') {
      return NextResponse.json({ error: 'Only admins can edit team members.' }, { status: 403 });
    }

    const data = await req.json();
    if (!db) return NextResponse.json({ error: 'Database not initialized' }, { status: 503 });

    const [existingTech] = await db.select().from(technicians).where(eq(technicians.id, techId));
    if (!existingTech) return NextResponse.json({ error: 'Team member not found' }, { status: 404 });

    const requestedPassword = typeof data.password === 'string' ? data.password.trim() : '';
    if (requestedPassword && requestedPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    let publicUser = existingTech.userId
      ? (await db.select().from(users).where(eq(users.id, existingTech.userId)))[0]
      : null;
    let adminClient: ReturnType<typeof createAdminClient> | null = null;
    let createdAuthId: string | null = null;

    if (requestedPassword || (publicUser && data.email !== publicUser.email)) {
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
        return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required to manage sign-in accounts.' }, { status: 503 });
      }
      adminClient = createAdminClient();
    }

    try {
      if (requestedPassword && adminClient) {
        if (publicUser) {
          const { error } = await adminClient.auth.admin.updateUserById(publicUser.supabaseId, {
            password: requestedPassword,
            email: data.email,
            email_confirm: true,
            user_metadata: { full_name: data.name, role: data.role || existingTech.role },
          });
          if (error) throw error;
        } else {
          const { data: createdAuth, error } = await adminClient.auth.admin.createUser({
            email: data.email,
            password: requestedPassword,
            email_confirm: true,
            user_metadata: { full_name: data.name, role: data.role || existingTech.role, technician_id: techId },
          });
          if (error || !createdAuth.user) throw error || new Error('Failed to create the authentication account.');
          createdAuthId = createdAuth.user.id;
          const [newUser] = await db.insert(users).values({
            supabaseId: createdAuth.user.id,
            email: data.email,
            name: data.name,
            role: data.role || existingTech.role,
          }).returning();
          publicUser = newUser;
          data.userId = newUser.id;
          data.invitationStatus = 'accepted';
        }
      } else if (publicUser && adminClient && data.email !== publicUser.email) {
        const { error } = await adminClient.auth.admin.updateUserById(publicUser.supabaseId, {
          email: data.email,
          email_confirm: true,
          user_metadata: { full_name: data.name, role: data.role || existingTech.role },
        });
        if (error) throw error;
      }

      if (publicUser) {
        await db.update(users).set({
          email: data.email,
          name: data.name,
          role: data.role || existingTech.role,
          updatedAt: new Date(),
        }).where(eq(users.id, publicUser.id));
      }

      const { password: _password, ...profileData } = data;
      const updatedTech = await updateTechnician(techId, profileData);
      return NextResponse.json(updatedTech);
    } catch (updateError: any) {
      if (createdAuthId && adminClient) {
        await adminClient.auth.admin.deleteUser(createdAuthId);
      }
      throw updateError;
    }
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
    const techId = parseInt(id);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const writeAccess = await requireWriteAccess();
    if (writeAccess.response) return writeAccess.response;
    if (writeAccess.current.dbUser?.role !== 'admin' && writeAccess.current.dbUser?.role !== 'team_lead') {
      return NextResponse.json({ error: 'You do not have permission to delete team members.' }, { status: 403 });
    }

    const deletedTech = await deleteTechnician(techId);
    return NextResponse.json(deletedTech);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
