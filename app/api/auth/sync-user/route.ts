import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { db } from '@/lib/db';
import { users, technicians } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    if (!db) return NextResponse.json({ error: 'Database not initialized' }, { status: 503 });

    const email = (user.email || '').trim().toLowerCase();
    const displayName = user.user_metadata?.full_name || email.split('@')[0] || 'User';

    let [currentUser] = await db.select().from(users).where(eq(users.supabaseId, user.id));

    // Merge an existing application account by email instead of creating a duplicate.
    if (!currentUser && email) {
      const [existingByEmail] = await db.select().from(users).where(eq(users.email, email));
      if (existingByEmail) {
        [currentUser] = await db.update(users).set({
          supabaseId: user.id,
          email,
          name: existingByEmail.name || displayName,
          updatedAt: new Date(),
        }).where(eq(users.id, existingByEmail.id)).returning();
      }
    }

    if (!currentUser) {
      [currentUser] = await db.insert(users).values({
        supabaseId: user.id,
        email,
        name: displayName,
        role: 'viewer',
      }).returning();
    }

    let [profile] = await db.select().from(technicians).where(eq(technicians.userId, currentUser.id));
    if (!profile && email) {
      [profile] = await db.select().from(technicians).where(eq(technicians.email, email));
      if (profile) {
        [profile] = await db.update(technicians).set({
          userId: currentUser.id,
          name: profile.name || displayName,
          email,
          updatedAt: new Date(),
        }).where(eq(technicians.id, profile.id)).returning();
      }
    }

    if (!profile) {
      [profile] = await db.insert(technicians).values({
        userId: currentUser.id,
        name: displayName,
        email,
        role: currentUser.role || 'viewer',
        isActive: currentUser.role === 'admin',
        invitationStatus: currentUser.role === 'admin' ? 'accepted' : 'pending',
      }).returning();
    }

    // Admin-created users and existing legacy accounts are active only when accepted.
    if (profile.invitationStatus !== 'accepted' || !profile.isActive) {
      const frozen = profile.invitationStatus === 'accepted' && !profile.isActive;
      return NextResponse.json({
        error: frozen
          ? 'Your account is frozen. Contact an Admin to unfreeze it.'
          : 'Your email is confirmed, but an Admin must approve your account before you can sign in.',
        code: frozen ? 'ACCOUNT_FROZEN' : 'PENDING_APPROVAL',
        user: currentUser,
        profile,
      }, { status: 403 });
    }

    // Keep the single user directory consistent without changing an Admin-selected role.
    if (profile.role !== currentUser.role) {
      await db.update(technicians).set({ role: currentUser.role, updatedAt: new Date() }).where(eq(technicians.id, profile.id));
      profile.role = currentUser.role;
    }
    if (currentUser.email !== email || currentUser.name !== displayName) {
      [currentUser] = await db.update(users).set({ email, name: currentUser.name || displayName, updatedAt: new Date() }).where(eq(users.id, currentUser.id)).returning();
    }

    return NextResponse.json({
      message: 'User already synced',
      user: currentUser,
      profile,
      isFirstUser: false,
      isInvited: profile.invitationStatus === 'accepted',
      role: currentUser.role,
    });
  } catch (error: any) {
    console.error('Error syncing user:', error);
    return NextResponse.json({ error: error?.message || 'Failed to sync user' }, { status: 500 });
  }
}
