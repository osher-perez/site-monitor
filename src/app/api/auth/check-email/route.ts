import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawEmail = searchParams.get("email");

    if (!rawEmail) {
      return NextResponse.json({ error: "אימייל חסר" }, { status: 400 });
    }

    const email = rawEmail.toLowerCase().trim();

    const client = await clientPromise;
    const db = client.db("site_monitor");

    // חיפוש המשתמשים במערכת לפי כתובת האימייל
    const users = await db.collection("users").find({ email }).toArray();

    if (!users || users.length === 0) {
      return NextResponse.json({ exists: false, message: "משתמש לא נמצא" }, { status: 404 });
    }

    // בדיקה האם המשתמש מוגדר כ-admin לפי isAdmin: true או role: "admin"
    const adminUser = users.find((u) => u.isAdmin === true || u.role === "admin");
    const selectedUser = adminUser || users[0];

    // קביעת התפקיד הסופי
    let userRole = "customer";
    if (selectedUser.isAdmin === true || selectedUser.role === "admin") {
      userRole = "admin";
    } else if (selectedUser.role) {
      userRole = selectedUser.role;
    }

    return NextResponse.json({
      exists: true,
      userId: selectedUser._id.toString(),
      email: selectedUser.email,
      role: userRole,
    });
  } catch (error) {
    console.error("Check Email API Error:", error);
    return NextResponse.json({ error: "שגיאה בחיבור לשרת" }, { status: 500 });
  }
}