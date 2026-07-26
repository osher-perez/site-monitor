"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getCookie } from "@/utils/cookies";

export function useAddSite() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isMaxedOut, setIsMaxedOut] = useState(false);

  const impersonatedUserId = searchParams.get("userId");
  const loggedInUserId = getCookie("userId");
  const userRole = getCookie("userRole");

  const isAdminAction = !!(
    impersonatedUserId &&
    (userRole === "admin" || loggedInUserId === "admin")
  );
  const finalUserId = isAdminAction ? impersonatedUserId : loggedInUserId;

  const MAX_SITES_LIMIT = 3;

  useEffect(() => {
    if (!finalUserId) return;

    fetch(`/api/list-sites?user_id=${finalUserId}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((sites) => {
        if (Array.isArray(sites) && sites.length >= MAX_SITES_LIMIT) {
          setIsMaxedOut(true);
          setMessage(
            `🔒 הגעת למגבלת החבילה החינמית (${MAX_SITES_LIMIT} אתרים). לא ניתן להוסיף אתרים נוספים.`
          );
        }
      })
      .catch((err) => console.error("Error verifying site limit:", err));
  }, [finalUserId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMaxedOut) return;

    setMessage("🔍 שומר את האתר במערכת ומריץ סריקה ראשונית...");
    setIsLoading(true);

    try {
      if (!finalUserId) {
        throw new Error("מזהה משתמש לא נמצא במערכת, אנא התחבר מחדש.");
      }

      const res = await fetch("/api/add-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          user_id: finalUserId.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "השרת החזיר שגיאה בתהליך השמירה");
      }

      setMessage("✅ האתר נוסף בהצלחה לניטור והופעלה סריקה ראשונית!");
      setUrl("");

      setTimeout(() => {
        router.push(
          isAdminAction
            ? `/dashboard?viewAs=${impersonatedUserId}`
            : "/dashboard"
        );
      }, 2000);
    } catch (err: unknown) {
      console.error("Add Site Error:", err);
      let friendlyMessage = "שגיאה בחיבור לשרת או שהאתר כבר קיים במערכת";
      if (err instanceof Error) friendlyMessage = err.message;
      setMessage(`❌ ${friendlyMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const backLink = isAdminAction
    ? `/dashboard?viewAs=${impersonatedUserId}`
    : "/dashboard";

  return {
    url,
    setUrl,
    message,
    isLoading,
    isMaxedOut,
    isAdminAction,
    backLink,
    handleSubmit,
  };
}