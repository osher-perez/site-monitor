import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId, Filter, Document } from "mongodb";

// פונקציית בדיקה בלייב
async function pingSite(url: string) {
  const startTime = Date.now();
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    let targetUrl = url.trim().replace(/^\/+/, "");
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      targetUrl = `https://${targetUrl}`;
    }

    const res = await fetch(targetUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    clearTimeout(timeoutId);
    const responseTime = Date.now() - startTime;

    const isUp =
      (res.status >= 200 && res.status < 400) ||
      res.status === 403 ||
      res.status === 401;

    return {
      status: isUp ? "ONLINE" : "OFFLINE",
      responseTime,
      statusCode: res.status,
      isUp,
    };
  } catch {
    return {
      status: "OFFLINE",
      responseTime: Date.now() - startTime,
      statusCode: 0,
      isUp: false,
    };
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const urlParam = searchParams.get("url");
    const idParam = searchParams.get("id");
    const userId = searchParams.get("user_id") || searchParams.get("userId");

    const client = await clientPromise;
    const db = client.db("site_monitor");

    const queryConditions: Filter<Document>[] = [];

    if (idParam && ObjectId.isValid(idParam)) {
      queryConditions.push({ _id: new ObjectId(idParam) });
    }

    if (urlParam) {
      const cleanUrl = urlParam.trim();
      const normalizedUrl = cleanUrl.replace(/^\/+/, "");
      queryConditions.push({ url: cleanUrl });
      queryConditions.push({ url: normalizedUrl });
      queryConditions.push({ url: `https://${normalizedOldUrl(cleanUrl)}` });
    }

    function normalizedOldUrl(u: string) {
      return u.trim().replace(/^\/+/, "").replace(/^https?:\/\//, "");
    }

    let site = null;
    if (queryConditions.length > 0) {
      site = await db.collection("sites").findOne({ $or: queryConditions });
    }

    if (!site && urlParam) {
      let clean = urlParam.trim().replace(/^\/+/, "");
      if (!clean.startsWith("http")) clean = `https://${clean}`;
      site = { url: clean, userId };
    }

    const targetUrl = site?.url || urlParam || "";

    // 🚀 1. מריצים בדיקת לייב לקבלת סטטוס עדכני
    const liveCheck = await pingSite(targetUrl);
    const siteIdStr = site?._id ? site._id.toString() : targetUrl;

    // 🚀 2. עדכון הסטטוס ב-DB
    if (site?._id) {
      await db.collection("sites").updateOne(
        { _id: site._id },
        {
          $set: {
            status: liveCheck.status,
            isUp: liveCheck.isUp,
            responseTime: liveCheck.responseTime,
            lastChecked: new Date(),
          },
        }
      );
    }

    // 🚀 3. שמירת בדיקת ה-Live החדשה באוסף הלוגים (site_logs)
    const newLogRecord = {
      siteId: siteIdStr,
      url: targetUrl,
      timestamp: new Date().toISOString(),
      status: liveCheck.status,
      response_time: liveCheck.responseTime,
      isUp: liveCheck.isUp,
      createdAt: new Date(),
    };

    await db.collection("site_logs").insertOne(newLogRecord);

  // 🚀 4. שליפת היסטוריית הלוגים (נרמול מקיף של כתובת ה-URL וה-IDs למניעת פספוסים)
    const cleanUrl = targetUrl.trim().replace(/^\/+/, "").replace(/^https?:\/\//, "").replace(/^http:\/\//, "").replace(/\/+$/, "");

    const searchConditions: Filter<Document>[] = [
      { url: targetUrl },
      { url: cleanUrl },
      { url: `https://${cleanUrl}` },
      { url: `http://${cleanUrl}` },
      { url: `${cleanUrl}/` },
      { url: `https://${cleanUrl}/` }
    ];

    if (site?._id) {
      searchConditions.push({ siteId: site._id.toString() });
      if (ObjectId.isValid(site._id)) {
        searchConditions.push({ siteId: new ObjectId(site._id) });
      }
    }
    if (idParam) {
      searchConditions.push({ siteId: idParam });
      if (ObjectId.isValid(idParam)) {
        searchConditions.push({ siteId: new ObjectId(idParam) });
      }
    }

    const logsFromDb = await db
      .collection("site_logs")
      .find({ $or: searchConditions })
      .sort({ createdAt: -1, timestamp: -1 })
      .limit(20)
      .toArray();

    // 🚀 5. מיפוי וחישוב ממוצעים אמיתיים
    const history = logsFromDb.map((log) => ({
      timestamp: log.timestamp || log.createdAt?.toISOString(),
      status: log.status || "ONLINE",
      response_time: log.response_time || log.responseTime || 0,
      isUp: log.isUp ?? true,
    }));

    const totalLogs = history.length;
    const upLogs = history.filter((h) => h.isUp || h.status === "ONLINE").length;
    const uptimePercentage = totalLogs > 0 ? Math.round((upLogs / totalLogs) * 100) : 100;

    const totalResponseTime = history.reduce((sum, h) => sum + h.response_time, 0);
    const avgResponseTime = totalLogs > 0 ? Math.round(totalResponseTime / totalLogs) : liveCheck.responseTime;

    return NextResponse.json({
      site: {
        _id: site?._id?.toString() || "",
        url: targetUrl,
        status: liveCheck.status,
        isUp: liveCheck.isUp,
      },
      uptime_percentage: uptimePercentage,
      average_response_time: avgResponseTime,
      history,
    });
  } catch (error) {
    console.error("Site Details Error:", error);
    return NextResponse.json(
      { error: "שגיאה בשליפת פרטי האתר" },
      { status: 500 }
    );
  }
}