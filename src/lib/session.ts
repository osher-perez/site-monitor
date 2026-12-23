import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Db, Document, Filter, ObjectId, WithId } from "mongodb";

export const SESSION_COOKIE = "session";
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // שבוע

export type UserDoc = WithId<Document>;

/** נזרק כשאין סשן תקף (401) או כשאין הרשאה לפעולה (403) */
export class AuthError extends Error {
  constructor(message: string, public readonly status: 401 | 403) {
    super(message);
  }
}

// ב-DB נשמר רק ה-hash, כך שדליפה של האוסף לא חושפת סשנים פעילים
const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export const isAdmin = (user: Document) =>
  user.isAdmin === true || user.role === "admin";

export const getRole = (user: Document): string =>
  isAdmin(user) ? "admin" : user.role || "customer";

/** יוצר סשן חדש וכותב את העוגיות על התשובה */
export async function startSession(
  db: Db,
  user: UserDoc,
  response: NextResponse
): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const now = new Date();

  await db.collection("sessions").insertOne({
    tokenHash: hashToken(token),
    userId: user._id,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000),
  });

  const base = {
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };

  // העוגייה היחידה שהשרת סומך עליה. לא נגישה ל-JavaScript בדפדפן.
  response.cookies.set(SESSION_COOKIE, token, { ...base, httpOnly: true });

  // לתצוגה בלבד (שם הכפתור, ניתוב). אסור להסתמך עליהן להרשאות!
  response.cookies.set("userId", user._id.toString(), {
    ...base,
    httpOnly: false,
  });
  response.cookies.set("userRole", getRole(user), { ...base, httpOnly: false });
}

/** מוחק את הסשן הנוכחי מה-DB */
export async function endSession(db: Db): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) {
    await db.collection("sessions").deleteOne({ tokenHash: hashToken(token) });
  }
}

/** מחזיר את המשתמש המחובר, או זורק AuthError 401 */
export async function requireUser(db: Db): Promise<UserDoc> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token
    ? await db.collection("sessions").findOne({ tokenHash: hashToken(token) })
    : null;

  if (!session || session.expiresAt <= new Date()) {
    throw new AuthError("יש להתחבר מחדש למערכת", 401);
  }

  const user = await db.collection("users").findOne({ _id: session.userId });
  if (!user) throw new AuthError("יש להתחבר מחדש למערכת", 401);
  return user;
}

export async function requireAdmin(db: Db): Promise<UserDoc> {
  const user = await requireUser(db);
  if (!isAdmin(user)) {
    throw new AuthError("גישה דחויה. דרושות הרשאות מנהל מערכת", 403);
  }
  return user;
}

/**
 * קובע על איזה משתמש הפעולה מתבצעת.
 * לקוח פועל רק על עצמו. מנהל רשאי לפעול בשם לקוח (viewAs).
 */
export async function requireTargetUser(
  db: Db,
  requestedId?: unknown
): Promise<UserDoc> {
  const user = await requireUser(db);
  if (!requestedId || requestedId === user._id.toString()) return user;

  if (!isAdmin(user)) {
    throw new AuthError("אין הרשאה לפעול בשם משתמש אחר", 403);
  }

  const target =
    typeof requestedId === "string" && ObjectId.isValid(requestedId)
      ? await db
          .collection("users")
          .findOne({ _id: new ObjectId(requestedId) })
      : null;
  if (!target) throw new AuthError("הלקוח המבוקש לא נמצא", 403);
  return target;
}

/** תנאי בעלות על אתר, כולל רשומות ישנות שנשמרו לפי אימייל או ObjectId */
export function ownedBy(user: UserDoc): Filter<Document> {
  const ids: unknown[] = [user._id, user._id.toString()];
  if (user.email) ids.push(user.email);
  return { $or: [{ userId: { $in: ids } }, { user_id: { $in: ids } }] };
}

/** ממיר AuthError לתשובת JSON. כל שגיאה אחרת מחזירה null לטיפול הרגיל. */
export function authErrorResponse(error: unknown): NextResponse | null {
  if (!(error instanceof AuthError)) return null;
  return NextResponse.json(
    { error: error.message, detail: error.message },
    { status: error.status }
  );
}
