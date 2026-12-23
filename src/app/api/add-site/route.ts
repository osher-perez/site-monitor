import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { authErrorResponse, ownedBy, requireTargetUser } from '@/lib/session';

// פונקציית ניטור ראשונית בלייב
async function checkSiteHealth(url: string) {
  const startTime = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 שניות Timeout

    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { 'User-Agent': 'SiteMonitor-Bot/1.0' },
    });

    clearTimeout(timeoutId);
    const responseTime = Date.now() - startTime;
    const isUp = res.status >= 200 && res.status < 400;

    return {
      status: isUp ? 'ONLINE' : 'OFFLINE',
      statusCode: res.status,
      responseTime,
      isUp,
    };
  } catch (error) {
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