import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { authErrorResponse, ownedBy, requireTargetUser } from "@/lib/session";
import { matchSite } from "@/lib/site-query";

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedUserId =
      searchParams.get("user_id") || searchParams.get("userId");

    const client = await clientPromise;
    const db = client.db("site_monitor");
    const user = await requireTargetUser(db, requestedUserId);

    const siteFilter = matchSite(searchParams.get("id"), searchParams.get("url"));
    if (!siteFilter) {
      return NextResponse.json(
        { detail: "חסרים פרמטרים חיוניים למחיקה (url או id)" },
        { status: 400 }
      );
    }

    const result = await db
      .collection("sites")
      .deleteMany({ $and: [siteFilter, ownedBy(user)] });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { detail: "האתר לא נמצא במסד הנתונים או שאין הרשאה למחוק אותו" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "האתר נמחק בהצלחה",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    const denied = authErrorResponse(error);
    if (denied) return denied;

    console.error("Delete Site Error:", error);
    return NextResponse.json(
      { detail: "שגיאה פנימית בשרת בעת ניסיון המחיקה" },
      { status: 500 }
    );
  }
}
