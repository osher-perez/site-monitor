import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import clientPromise from '@/lib/mongodb';
import { startSession } from '@/lib/session';

const MIN_PASSWORD_LENGTH = 8;

const asText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = asText(body.email).toLowerCase();
    const password = body.password;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'כתובת האימייל אינה תקינה' }, { status: 400 });
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `הסיסמה חייבת להכיל לפחות ${MIN_PASSWORD_LENGTH} תווים` },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('site_monitor');
    const users = db.collection('users');

    if (await users.findOne({ email })) {
      return NextResponse.json({ error: 'משתמש עם אימייל זה כבר קיים' }, { status: 400 });
    }

    const newUser = {
      email,
      password: await bcrypt.hash(password, 12),
      name: asText(body.name),
      phone: asText(body.phone),
      createdAt: new Date(),
    };
    const { insertedId } = await users.insertOne(newUser);

    const response = NextResponse.json({
      message: 'ההרשמה הושלמה בהצלחה',
      userId: insertedId.toString(),
    });

    // המשתמש מחובר מיד לאחר ההרשמה
    await startSession(db, { ...newUser, _id: insertedId }, response);
    return response;
  } catch (error) {
    console.error('Register API Error:', error);
    return NextResponse.json({ error: 'ההרשמה נכשלה, נסה שוב' }, { status: 500 });
  }
}
