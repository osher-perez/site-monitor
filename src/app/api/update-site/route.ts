import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { authErrorResponse, ownedBy, requireTargetUser } from "@/lib/session";
import { matchSite } from "@/lib/site-query";
import { assertPublicUrl, UnsafeUrlError } from "@/lib/safe-fetch";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { old_url, new_url, site_id, user_id } = body;

    const client = await clientPromise;
    const db = client.db("site_monitor");
    const user = await requireTargetUser(db, user_id);

    const siteFilter = matchSite(site_id, old_url);
    if (!siteFilter || typeof new_url !== "string" || !new_url.trim()) {
      return NextResponse.json(
        { detail: "חסרים נתונים חיוניים לעדכון הכתובת" },
        { status: 400 }
      );
    }

    // 🧼 ניקוי יסודי של הכתובת החדשה
    let cleanNewUrl = new_url.trim().replace(/^\/+/, "");
    if (!cleanNewUrl.startsWith("http://") && !cleanNewUrl.startsWith("https://")) {
      cleanNewUrl = `https://${cleanNewUrl}`;
    }

    // לא שומרים כתובות פנימיות (גם ה-worker ייגש אליהן אחר כך)
    try {
      await assertPublicUrl(cleanNewUrl);
    } catch (err) {
      if (err instanceof UnsafeUrlError) {
        return NextResponse.json({ detail: err.message }, { status: 400 });
      }
      throw err;
    }

    const finalQuery = { $and: [siteFilter, ownedBy(user)] };

    const updateResult = await db.collection("sites").updateOne(finalQuery, {
      $set: {
        url: cleanNewUrl,
        lastChecked: new Date(),
      },
    });

    if (updateResult.matchedCount === 0) {
      return NextResponse.json(
        { detail: "האתר לעדכון לא נמצא במסד הנתונים" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "כתובת ה-URL עודכנה בהצלחה",
      updatedUrl: cleanNewUrl,
    });
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;

    console.error("Update Site Error:", error);
    return NextResponse.json(
      { detail: "שגיאה פנימית בעדכון האתר" },
      { status: 500 }
    );
  }
}