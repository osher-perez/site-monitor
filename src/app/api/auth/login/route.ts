import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "יש להזין אימייל וסיסמה" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("site_monitor");

    const cleanEmail = email.toLowerCase().trim();

    // 1. שליפת המשתמשים לפי האימייל
    const users = await db.collection("users").find({ email: cleanEmail }).toArray();

    if (!users || users.length === 0) {
      return NextResponse.json({ error: "משתמש או סיסמה שגויים" }, { status: 401 });
    }

    // העדפת משתמש אדמין אם קיים (לפי isAdmin: true או role: "admin")
    const user = users.find((u) => u.isAdmin === true || u.role === "admin") || users[0];

    const dbPassword = user.password || user.hashed_password || user.hashedPassword || "";

    // 2. אימות סיסמה (bcrypt / Plain text)
    let isPasswordValid = false;
    if (dbPassword.startsWith("$2")) {
      isPasswordValid = await bcrypt.compare(password, dbPassword);
    } else {
      isPasswordValid = dbPassword === password;
    }

    if (!isPasswordValid) {
      return NextResponse.json({ error: "משתמש או סיסמה שגויים" }, { status: 401 });
    }

    // 3. קביעת ה-Role מתוך המסמך
    let userRole = "customer";
    if (user.isAdmin === true || user.role === "admin") {
      userRole = "admin";
    } else if (user.role) {
      userRole = user.role;
    }

    // 4. יצירת ה-Response
    const response = NextResponse.json({
      message: "התחברות בוצעה בהצלחה",
      userRole: userRole,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name || user.email.split("@")[0],
        role: userRole,
      },
    }, { status: 200 });

    // 5. כתיבת העוגיות עבור ה-Middleware וה-Client
    response.cookies.set("userId", user._id.toString(), {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
    });

    response.cookies.set("userRole", userRole, {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json({ error: "שגיאה בחיבור לשרת" }, { status: 500 });
  }
}