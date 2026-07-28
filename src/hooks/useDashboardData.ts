"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getCookie } from "@/utils/cookies";
import { Site, UserProfile, SystemMessage } from "@/types/site";
import { sitesService } from "@/services/sites.service";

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

  const [loading, setLoading] = useState<boolean>(() => !!targetUserId);
  const [sites, setSites] = useState<Site[]>([]);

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

    sitesService
      .getSites(targetUserId)
      .then((data: Site[]) => {
        if (!isMounted) return;
        setSites(Array.isArray(data) ? data : []);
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