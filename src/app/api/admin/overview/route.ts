import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { authErrorResponse, requireAdmin } from '@/lib/session';

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db('site_monitor');

    // זהות המנהל נקבעת לפי הסשן והתפקיד השמור ב-DB, לא לפי העוגיות
    await requireAdmin(db);

    const users = await db.collection('users').find({}).toArray();
    const sites = await db.collection('sites').find({}).toArray();

    const report = users.map((user) => {
      const userIdStr = user._id.toString();
      const userEmail = (user.email || '').toLowerCase().trim();

      const userSites = sites.filter((site) => {
        const siteOwner = (site.user_id || site.userId || '').toString().toLowerCase().trim();
        return siteOwner === userIdStr || siteOwner === userEmail;
      });

      const totalSites = userSites.length;

      const upSites = userSites.filter((s) => {
        if (s.status) {
          return s.status.toString().toUpperCase() === 'ONLINE' || s.status === 200;
        }
        return s.isUp === true || s.is_up === true;
      }).length;

      const downSites = totalSites - upSites;

      return {
        userId: userIdStr,
        name: user.name || user.email?.split('@')[0] || 'ללא שם',
        email: user.email || '',
        phone: user.phone || 'לא הוזן',
        totalSites,
        upSites,
        downSites,
        createdAt: user.createdAt || null,
      };
    });

    return NextResponse.json(report);
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;

    console.error('Admin Overview Error:', error);
    return NextResponse.json(
      { error: 'שגיאה בטעינת נתוני מנהל מהשרת' },
      { status: 500 }
    );
  }
}