import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { authErrorResponse, ownedBy, requireTargetUser } from '@/lib/session';
import { assertPublicUrl, safeFetch, UnsafeUrlError } from '@/lib/safe-fetch';

// פונקציית ניטור ראשונית בלייב
async function checkSiteHealth(url: string) {
  const startTime = Date.now();
  try {
    const { response: res } = await safeFetch(
      url,
      { method: 'GET', headers: { 'User-Agent': 'SiteMonitor-Bot/1.0' } },
      5000
    );
    await res.body?.cancel();
    const responseTime = Date.now() - startTime;
    const isUp = res.status >= 200 && res.status < 400;

    return {
      status: isUp ? 'ONLINE' : 'OFFLINE',
      statusCode: res.status,
      responseTime,
      isUp,
    };
  } catch {
    return {
      status: 'OFFLINE',
      statusCode: 0,
      responseTime: Date.now() - startTime,
      isUp: false,
    };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { url, user_id } = body;

    const client = await clientPromise;
    const db = client.db('site_monitor');
    const user = await requireTargetUser(db, user_id);
    const ownerId = user._id.toString();

    if (typeof url !== 'string' || !url.trim()) {
      return NextResponse.json(
        { detail: 'נא לספק כתובת אתר' },
        { status: 400 }
      );
    }

    let cleanUrl = url.trim();
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = `https://${cleanUrl}`;
    }

    // לא שומרים כתובות פנימיות (גם ה-worker ייגש אליהן אחר כך)
    try {
      await assertPublicUrl(cleanUrl);
    } catch (err) {
      if (err instanceof UnsafeUrlError) {
        return NextResponse.json({ detail: err.message }, { status: 400 });
      }
      throw err;
    }

    // בדיקה האם האתר כבר מנוטר עבור המשתמש הזה
    const existing = await db.collection('sites').findOne({
      $and: [{ url: cleanUrl }, ownedBy(user)],
    });

    if (existing) {
      return NextResponse.json(
        { detail: 'אתר זה כבר קיים ברשימת הניטור שלך' },
        { status: 400 }
      );
    }

    // 🚀 מריצים בדיקה ראשונית בלייב!
    const health = await checkSiteHealth(cleanUrl);

    const newSite = {
      userId: ownerId,
      user_id: ownerId, // שמירה בשני הפורמטים למניעת בעיות תאימות
      url: cleanUrl,
      status: health.status,
      statusCode: health.statusCode,
      responseTime: health.responseTime,
      isUp: health.isUp,
      createdAt: new Date(),
      lastChecked: new Date(),
    };

    const result = await db.collection('sites').insertOne(newSite);

    return NextResponse.json({
      success: true,
      message: 'האתר נוסף בהצלחה ונבדק בלייב',
      siteId: result.insertedId.toString(),
      health,
    });
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;

    console.error('Add Site Error:', error);
    return NextResponse.json(
      { detail: 'שגיאה פנימית בשמירת האתר במסד הנתונים' },
      { status: 500 }
    );
  }
}