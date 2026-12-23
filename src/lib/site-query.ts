import { Document, Filter, ObjectId } from "mongodb";

/** תנאי חיפוש לאתר לפי מזהה, ואם אין מזהה תקין אז לפי כתובת */
export function matchSite(
  id?: unknown,
  url?: unknown
): Filter<Document> | null {
  if (typeof id === "string" && ObjectId.isValid(id)) {
    return { _id: new ObjectId(id) };
  }
  if (typeof url !== "string" || !url.trim()) return null;

  const raw = url.trim();
  const clean = raw.replace(/^\/+/, "");
  const variants = [raw, clean];
  if (!/^https?:\/\//.test(clean)) {
    variants.push(`https://${clean}`, `http://${clean}`);
  }
  return { url: { $in: variants } };
}
