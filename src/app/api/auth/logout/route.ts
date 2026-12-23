import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { SESSION_COOKIE, endSession } from '@/lib/session';

export async function POST() {
  try {
    const client = await clientPromise;
    await endSession(client.db('site_monitor'));
  } catch (error) {
    // גם אם ה-DB לא זמין, עדיין מוחקים את העוגיות מהדפדפן
    console.error('Logout API Error:', error);
  }

  const response = NextResponse.json({ success: true, message: 'התנתקת בהצלחה' });
  for (const name of [SESSION_COOKIE, 'userId', 'userRole', 'userName']) {
    response.cookies.delete(name);
  }
  return response;
}
