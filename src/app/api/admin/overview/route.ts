import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get('userId')?.value;

    if (!userId) {
      return NextResponse.json(
        { error: 'גישה דחויה. משתמש לא מחובר' },
        { status: 401 }
      );
    }

    const client = await clientPromise;
    const db = client.db('site_monitor');

    // 1. אימות ה-userId ישירות מול MongoDB! (מניעת זיוף עוגיות)
    let userQuery = {};
    try {
      userQuery = { _id: new ObjectId(userId) };
    } catch {
      userQuery = { _id: userId };
    }

    const requestingUser = await db.collection('users').findOne(userQuery);

    // בדיקה האם המשתמש קיים והאם הוא אכן Admin במסד הנתונים
    const isActualAdmin =
      requestingUser &&
      (requestingUser.isAdmin === true || requestingUser.role === 'admin');

    if (!isActualAdmin) {
      return NextResponse.json(
        { error: 'גישה דחויה. דרושות הרשאות מנהל מערכת מאומתות' },
        { status: 403 }
      );
    }

    // 2. שליפת הנתונים רק לאחר אימות מוחלט במסד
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
    console.error('Admin Overview Error:', error);
    return NextResponse.json(
      { error: 'שגיאה בטעינת נתוני מנהל מהשרת' },
      { status: 500 }
    );
  }
}