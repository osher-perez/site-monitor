import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import clientPromise from "@/lib/mongodb";
import { getRole, isAdmin, startSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return NextResponse.json({ error: "יש להזין אימייל וסיסמה" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("site_monitor");

    const users = await db
      .collection("users")
      .find({ email: email.toLowerCase().trim() })
      .toArray();

    // העדפת משתמש אדמין אם קיים
    const user = users.find(isAdmin) || users[0];
    const dbPassword: string =
      user?.password || user?.hashed_password || user?.hashedPassword || "";

    const isHashed = dbPassword.startsWith("$2");
    const isPasswordValid = isHashed
      ? await bcrypt.compare(password, dbPassword)
      : dbPassword !== "" && dbPassword === password;

    if (!user || !isPasswordValid) {
      return NextResponse.json({ error: "משתמש או סיסמה שגויים" }, { status: 401 });
    }

    // חשבון ישן עם סיסמה גלויה: מצפינים אותה בהתחברות הראשונה
    if (!isHashed) {
      await db
        .collection("users")
        .updateOne({ _id: user._id }, { $set: { password: await bcrypt.hash(password, 12) } });
    }

    const userRole = getRole(user);
    const response = NextResponse.json({
      message: "התחברות בוצעה בהצלחה",
      userRole,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name || user.email.split("@")[0],
        role: userRole,
      },
    });

    await startSession(db, user, response);
    return response;
  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json({ error: "שגיאה בחיבור לשרת" }, { status: 500 });
  }
}
