// מצפין סיסמאות שנשמרו גלויות לפני המעבר ל-bcrypt. להריץ פעם אחת, אחרי גיבוי:
//   node --env-file=.env scripts/hash-passwords.mjs           (ספירה בלבד)
//   node --env-file=.env scripts/hash-passwords.mjs --apply   (ביצוע)
import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

if (!process.env.MONGO_URI) throw new Error("MONGO_URI חסר");

const client = await new MongoClient(process.env.MONGO_URI).connect();
try {
  const users = client.db("site_monitor").collection("users");
  const plain = (await users.find({}).toArray()).filter(
    (u) => typeof u.password === "string" && u.password && !u.password.startsWith("$2")
  );
  console.log(`נמצאו ${plain.length} סיסמאות גלויות`);

  if (process.argv.includes("--apply")) {
    for (const user of plain) {
      const password = await bcrypt.hash(user.password, 12);
      // התנאי על הסיסמה הישנה מונע דריסה אם היא השתנתה בינתיים
      await users.updateOne({ _id: user._id, password: user.password }, { $set: { password } });
    }
    console.log("ההצפנה הושלמה");
  }
} finally {
  await client.close();
}
