import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email")?.toLowerCase().trim();

    if (!email) {
      return NextResponse.json({ error: "אימייל חסר" }, { status: 400 });
    }

    const client = await clientPromise;
    const user = await client
      .db("site_monitor")
      .collection("users")
      .findOne({ email });

    // נקודת קצה ציבורית: לא להחזיר כאן מזהה משתמש, תפקיד או פרט אחר
    return NextResponse.json({ exists: user !== null });
  } catch (error) {
    console.error("Check Email API Error:", error);
    return NextResponse.json({ error: "שגיאה בחיבור לשרת" }, { status: 500 });
  }
}
