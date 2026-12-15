import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { db } from '@/lib/db';
import { technicians, users } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const { email, password, fullName } = await req.json();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }
    if (String(password).length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    }
    if (!emailPattern.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!db) {
      return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: fullName || normalizedEmail.split('@')[0],
          role: 'viewer',
          approval_status: 'pending',
        },
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!data.user || data.user.identities?.length === 0) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in or use Forgot Password.' },
        { status: 409 },
      );
    }

    const displayName = String(fullName || normalizedEmail.split('@')[0]).trim();
    const [existingUserByAuth] = await db.select().from(users).where(eq(users.supabaseId, data.user.id));
    const [existingUserByEmail] = await db.select().from(users).where(eq(users.email, normalizedEmail));
    const publicUser = existingUserByAuth || existingUserByEmail;

    let userId: number;
    if (publicUser) {
      const [mergedUser] = await db.update(users).set({
        supabaseId: data.user.id,
        email: normalizedEmail,
        name: displayName,
        updatedAt: new Date(),
      }).where(eq(users.id, publicUser.id)).returning();
      userId = mergedUser.id;
    } else {
      const [newUser] = await db.insert(users).values({
        supabaseId: data.user.id,
        email: normalizedEmail,
        name: displayName,
        role: 'viewer',
      }).returning();
      userId = newUser.id;
    }

    const [existingProfile] = await db.select().from(technicians).where(eq(technicians.email, normalizedEmail));
    if (existingProfile) {
      await db.update(technicians).set({
        userId,
        name: displayName,
        email: normalizedEmail,
        role: existingProfile.role || 'viewer',
        isActive: existingProfile.invitationStatus === 'accepted' ? existingProfile.isActive : false,
        updatedAt: new Date(),
      }).where(eq(technicians.id, existingProfile.id));
    } else {
      await db.insert(technicians).values({
        userId,
        name: displayName,
        email: normalizedEmail,
        role: 'viewer',
        isActive: false,
        invitationStatus: 'pending',
      });
    }

    // Never leave a self-signup session active before the Admin approves the account.
    if (data.session) {
      await supabase.auth.signOut();
    }

    return NextResponse.json({
      message: 'Email confirmed or pending confirmation. An Admin must approve your account before you can sign in.',
      user: { id: data.user.id, email: normalizedEmail },
      requiresEmailConfirmation: !data.user.email_confirmed_at && !data.session,
      requiresAdminApproval: true,
      defaultRole: 'viewer',
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating pending signup:', error);
    return NextResponse.json({ error: error?.message || 'Failed to create signup request' }, { status: 500 });
  }
}
