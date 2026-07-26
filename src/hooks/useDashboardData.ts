"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getCookie } from "@/utils/cookies";
import { Site, UserProfile, SystemMessage } from "@/types/site";

export function useDashboardData() {
  const searchParams = useSearchParams();
  const viewAsId = searchParams.get("viewAs");

  const MAX_SITES_LIMIT = 3;

  const loggedInUserId = getCookie("userId");
  const userRole = getCookie("userRole");
  const cookieUserName = getCookie("userName");

  const isAdminAction = !!(
    viewAsId &&
    (userRole === "admin" || loggedInUserId === "admin")
  );
  const targetUserId = isAdminAction ? viewAsId : loggedInUserId;

  const [profile] = useState<UserProfile | null>(() => {
    if (!targetUserId) return null;
    if (isAdminAction) {
      return { name: "לקוח מנוהל", plan: "בסיסי (חינם)" };
    }
    return {
      name: cookieUserName || "מנטר מערכת",
      plan: userRole === "admin" ? "מנהל מערכת (Admin)" : "בסיסי (חינם)",
    };
  });

  const [errorMsg] = useState<string | null>(() => {
    if (!targetUserId) return "מזהה משתמש לא נמצא. נא להתחבר מחדש.";
    return null;
  });

  // 1. הגדרת loading ראשוני
  const [loading, setLoading] = useState<boolean>(() => !!targetUserId);
  const [sites, setSites] = useState<Site[]>([]);

  // 2. הודעות סטטיות מוגדרות ישר ב-useState במקום ב-useEffect!
  const [messages] = useState<SystemMessage[]>([
    {
      id: "1",
      type: "success",
      text: "🔒 מערכת הניטור פועלת בצורה מאובטחת וחסינה.",
    },
    {
      id: "2",
      type: "info",
      text: "🤖 בוט הטלגרם זמין! ניתן לחבר אותו באזור ההגדרות לקבלת התראות לנייד.",
    },
  ]);

  useEffect(() => {
    if (!targetUserId) return;

    let isMounted = true;

    fetch(`/api/list-sites?user_id=${targetUserId}`)
      .then((res) => {
        if (!res.ok) throw new Error("נכשל בטעינת רשימת האתרים");
        return res.json();
      })
      .then((data: unknown) => {
        if (!isMounted) return;

        if (Array.isArray(data)) {
          const formatted: Site[] = data.map(
            (item: Record<string, unknown>, index: number) => {
              const rawId = item._id || item.id;
              const siteId =
                typeof rawId === "string" ? rawId : `site-${index}`;
              const url = typeof item.url === "string" ? item.url : "";
              const status =
                typeof item.status === "string" ? item.status : "ONLINE";
              const lastChecked =
                (typeof item.last_checked === "string" && item.last_checked) ||
                (typeof item.lastChecked === "string" && item.lastChecked) ||
                new Date().toISOString();

              const isUp =
                typeof item.isUp === "boolean"
                  ? item.isUp
                  : typeof item.is_up === "boolean"
                  ? item.is_up
                  : status === "ONLINE" || status === "UP";

              return {
                _id: siteId,
                id: siteId,
                url,
                status,
                isUp,
                last_checked: lastChecked,
                lastChecked,
              } as Site;
            }
          );

          setSites(formatted);
        } else {
          setSites([]);
        }
      })
      .catch((err: unknown) => {
        console.error("Dashboard fetch error:", err);
        if (isMounted) setSites([]);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [targetUserId]);

  return {
    loading,
    errorMsg,
    profile,
    sites,
    messages,
    isAdminAction,
    viewAsId,
    MAX_SITES_LIMIT,
  };
}