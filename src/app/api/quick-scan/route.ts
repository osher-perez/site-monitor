import { NextResponse } from 'next/server';
import { safeFetch, UnsafeUrlError } from '@/lib/safe-fetch';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  let targetUrl = searchParams.get('url')?.trim();

  if (!targetUrl) {
    return NextResponse.json({ success: false, error: 'URL is required' }, { status: 400 });
  }
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = `https://${targetUrl}`;
  }

  try {
    const startTime = Date.now();
    const { response: res, finalUrl } = await safeFetch(targetUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) SiteMonitorScanner/1.0',
      },
    });
    // לא צריך את גוף התשובה, רק סטטוס וכותרות
    await res.body?.cancel();

    const responseTime = ((Date.now() - startTime) / 1000).toFixed(2) + 's';
    const isOnline = res.status >= 200 && res.status < 400;

    // בדיקת כותרות אבטחה (Security Headers)
    const hasXFrame = res.headers.has('x-frame-options');
    const hasHsts = res.headers.has('strict-transport-security');
    const hasContentType = res.headers.has('x-content-type-options');

    // חישוב דירוג אבטחה בסיסי
    let rating = 'B';
    if (hasXFrame && hasHsts && hasContentType) rating = 'A';
    else if (!hasXFrame && !hasHsts) rating = 'D';

    return NextResponse.json({
      success: true,
      realtime_data: {
        url: targetUrl,
        status: isOnline ? 'ONLINE' : 'OFFLINE',
        http_code: res.status,
        speed: responseTime,
        ssl_status: finalUrl.startsWith('https') ? 'תקף ומאובטח (SSL)' : 'לא מאובטח (HTTP)',
        security_rating: rating,
        headers_analysis: {
          'X-Frame-Options': hasXFrame,
          'Strict-Transport-Security': hasHsts,
          'X-Content-Type-Options': hasContentType,
        },
      },
      premium_locked_data: {
        historical_uptime_sla: '99.9%',
        load_variance_graph: 'Available in Premium',
        instant_channels_alerting: 'Available in Premium',
      },
    });
  } catch (error: unknown) {
    if (error instanceof UnsafeUrlError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    // לא מחזירים את הודעת השגיאה הפנימית ללקוח
    return NextResponse.json(
      { success: false, error: 'Failed to reach host' },
      { status: 502 }
    );
  }
}
