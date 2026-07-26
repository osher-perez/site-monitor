"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getCookie } from "@/utils/cookies";
import { SiteStats, HistoryLog } from "@/types/site";

export function useViewSiteData() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const siteUrl = searchParams.get("url");
  const siteId = searchParams.get("id");
  const viewAsId = searchParams.get("viewAs");

  const [stats, setStats] = useState<SiteStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isImpersonating, setIsImpersonating] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editUrl, setEditUrl] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loggedInUserId = getCookie("userId");
  const userRole = getCookie("userRole");

  const isAdminAction = !!(
    viewAsId &&
    (userRole === "admin" || loggedInUserId === "admin")
  );
  const targetUserId = isAdminAction ? viewAsId : loggedInUserId;

  const round = (num: number) => Math.round(num);

  const fetchHistoryData = useCallback(async () => {
    if ((!siteUrl && !siteId) || !targetUserId) return;

    const endpoint = siteId
      ? `/api/site-details?id=${siteId}`
      : `/api/site-details?url=${encodeURIComponent(siteUrl || "")}&user_id=${targetUserId}`;

    const res = await fetch(endpoint);
    if (!res.ok) {
      throw new Error("נכשל בטעינת פרטי האתר וההיסטוריה משרת הניטור");
    }
    const data = await res.json();

    const history = data.history || [];
    const uptime =
      data.uptime_percentage !== undefined
        ? data.uptime_percentage
        : history.length
        ? round(
            (history.filter(
              (h: HistoryLog) => h.status === "ONLINE" || h.status === "UP"
            ).length /
              history.length) *
              100
          )
        : 100;

    const avgTime =
      data.average_response_time !== undefined
        ? data.average_response_time
        : history.length
        ? round(
            history.reduce(
              (acc: number, log: HistoryLog) =>
                acc + (log.response_time || 0),
              0
            ) / history.length
          )
        : 120;

    const currentUrl = data.site?.url || siteUrl || "";

    setStats({
      url: currentUrl,
      uptime_percentage: uptime,
      average_response_time: avgTime,
      history: history.map(
        (item: {
          timestamp?: string;
          createdAt?: string;
          status?: string;
          responseTime?: number;
          response_time?: number;
        }) => ({
          timestamp:
            item.timestamp || item.createdAt || new Date().toISOString(),
          status: item.status || "ONLINE",
          response_time: item.responseTime || item.response_time || 120,
        })
      ),
    });
    setEditUrl(currentUrl);
    setLoading(false);
  }, [siteUrl, siteId, targetUserId]);

  useEffect(() => {
    if (!siteUrl && !siteId) {
      setErrorMsg("❌ שגיאה: כתובת האתר לא צוינה בקישור.");
      setLoading(false);
      return;
    }
    if (!targetUserId) {
      setErrorMsg("❌ מזהה משתמש לא נמצא. נא להתחבר מחדש.");
      setLoading(false);
      return;
    }
    if (isAdminAction) {
      setIsImpersonating(true);
    }

    fetchHistoryData().catch((err: unknown) => {
      console.error("Fetch Site History Error:", err);
      setErrorMsg("לא ניתן ליצור קשר עם שרת הניטור או שהנתונים אינם קיימים.");
      setLoading(false);
    });
  }, [siteUrl, siteId, targetUserId, isAdminAction, fetchHistoryData]);

  const backLink = isImpersonating
    ? `/dashboard?viewAs=${viewAsId}`
    : "/dashboard";

  const handleManualCheck = async () => {
    if (!stats?.url || actionLoading || !targetUserId) return;
    setActionLoading(true);
    setActionMessage("⚡ מריץ בדיקת שרת יזומה ומעדכן את ההיסטוריה...");

    try {
      const res = await fetch(
        `/api/site-details?url=${encodeURIComponent(stats.url)}&user_id=${targetUserId}&forceCheck=true`
      );
      const data = await res.json();

      if (!res.ok)
        throw new Error(data.error || data.detail || "הבדיקה היזומה נכשלה");

      setActionMessage(
        "✨ הבדיקה הושלמה בהצלחה! הנתונים והסטטוס עודכנו בלייב."
      );
      await fetchHistoryData();

      setTimeout(() => {
        setActionMessage(null);
        setActionLoading(false);
      }, 1500);
    } catch (err: unknown) {
      console.error("Manual check error:", err);
      setActionMessage(
        err instanceof Error
          ? `❌ שגיאה: ${err.message}`
          : "שגיאה בביצוע הסריקה"
      );
      setActionLoading(false);
    }
  };

  const handleDeleteSite = async () => {
    if (
      !window.confirm(
        "🚨 האם אתה בטוח שברצונך למחוק אתר זה? פעולה זו אינה הפיכה!"
      )
    )
      return;
    if (!stats?.url || !targetUserId) return;
    setActionLoading(true);
    setActionMessage("🧹 מוחק את האתר ונתוני הבדיקות מהשרת...");

    try {
      const res = await fetch(
        `/api/delete-site?url=${encodeURIComponent(stats.url)}&user_id=${targetUserId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || data.detail || "נכשל בתהליך המחיקה");

      setActionMessage("✅ האתר נמחק בהצלחה! מחזיר אותך לדשבורד...");
      setTimeout(() => router.push(backLink), 1500);
    } catch (err: unknown) {
      setActionMessage(
        err instanceof Error ? `❌ שגיאה: ${err.message}` : "שגיאה בתקשורת"
      );
      setActionLoading(false);
    }
  };

  const handleUpdateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stats?.url || !targetUserId || !editUrl.trim()) return;
    setActionLoading(true);
    setActionMessage("📝 מעדכן את כתובת האתר ומריץ סריקה ראשונית...");

    try {
      const res = await fetch("/api/update-site", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          old_url: stats.url.trim(),
          new_url: editUrl.trim(),
          user_id: targetUserId.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.error || data.detail || "נכשל בתהליך העדכון בשרת"
        );

      setActionMessage("✅ הכתובת עודכנה בהצלחה! מרענן נתונים...");
      setTimeout(() => {
        setIsEditing(false);
        setActionMessage(null);
        setActionLoading(false);
        router.push(
          isImpersonating
            ? `/dashboard/view-site?url=${encodeURIComponent(editUrl.trim())}&viewAs=${viewAsId}`
            : `/dashboard/view-site?url=${encodeURIComponent(editUrl.trim())}`
        );
      }, 1500);
    } catch (err: unknown) {
      setActionMessage(
        err instanceof Error ? `❌ שגיאה: ${err.message}` : "שגיאה בתקשורת"
      );
      setActionLoading(false);
    }
  };

  return {
    stats,
    loading,
    errorMsg,
    isImpersonating,
    viewAsId,
    backLink,
    isEditing,
    setIsEditing,
    editUrl,
    setEditUrl,
    actionLoading,
    actionMessage,
    setActionMessage,
    handleManualCheck,
    handleDeleteSite,
    handleUpdateSite,
  };
}