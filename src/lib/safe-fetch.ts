import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

/**
 * fetch לכתובות שמשתמשים מזינים (הגנה מפני SSRF).
 * חוסם כתובות פנימיות (localhost, רשת מקומית, metadata של ענן),
 * בודק מחדש כל הפניה (redirect), ומגביל זמן.
 */

export class UnsafeUrlError extends Error {}

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 5;

const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16], // כולל 169.254.169.254 (metadata של ענן)
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(net, prefix, "ipv6");
}

function isBlockedIp(ip: string): boolean {
  // IPv4 עטוף ב-IPv6, למשל ::ffff:127.0.0.1
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return blocked.check(mapped[1], "ipv4");
  const family = isIP(ip);
  if (family === 4) return blocked.check(ip, "ipv4");
  if (family === 6) return blocked.check(ip, "ipv6");
  return true;
}

/** מנרמל ומאמת כתובת. זורק UnsafeUrlError אם היא לא תקינה או פנימית. */
export async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("כתובת לא תקינה");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UnsafeUrlError("נתמכות רק כתובות http או https");
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError("כתובת עם פרטי התחברות אינה נתמכת");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses: { address: string }[];
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new UnsafeUrlError("לא ניתן לאתר את שם השרת");
  }

  if (!addresses.length || addresses.some((a) => isBlockedIp(a.address))) {
    throw new UnsafeUrlError("כתובת פנימית או חסומה");
  }
  return url;
}

/** fetch בטוח: מאמת כל קפיצה, עם timeout כולל. */
export async function safeFetch(
  raw: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<{ response: Response; finalUrl: string }> {
  const signal = AbortSignal.timeout(timeoutMs);
  let current = raw;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const url = await assertPublicUrl(current);
    const response = await fetch(url, {
      ...init,
      redirect: "manual",
      signal,
      cache: "no-store",
    });

    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      current = new URL(location, url).toString();
      continue;
    }
    return { response, finalUrl: url.toString() };
  }

  throw new UnsafeUrlError("יותר מדי הפניות (redirects)");
}
