import { Site } from "@/types/site";
import { authService } from "@/services/auth.service";

/** fetch שמנתק ומחזיר למסך הכניסה כשהסשן פג או לא תקף */
async function authFetch(input: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status === 401) {
    await authService.logout();
    window.location.assign("/auth");
  }
  return res;
}

export const sitesService = {
  /**
   * שליפת רשימת האתרים של משתמש
   */
  async getSites(userId: string): Promise<Site[]> {
    const res = await authFetch(`/api/list-sites?user_id=${userId}`);
    if (!res.ok) {
      throw new Error("נכשל בטעינת רשימת האתרים");
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  /**
   * הוספת אתר חדש לניטור
   */
  async addSite(url: string, userId: string): Promise<void> {
    const res = await authFetch("/api/add-site", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: url.trim(),
        user_id: userId.trim(),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || data.error || "שגיאה בהוספת האתר");
    }
  },

  /**
   * מחיקת אתר מניטור
   */
  async deleteSite(url: string, userId: string): Promise<void> {
    const res = await authFetch(
      `/api/delete-site?url=${encodeURIComponent(url)}&user_id=${userId}`,
      { method: "DELETE" }
    );

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || data.error || "נכשל בתהליך המחיקה");
    }
  },

  /**
   * עדכון כתובת URL של אתר
   */
  async updateSite(oldUrl: string, newUrl: string, userId: string): Promise<void> {
    const res = await authFetch("/api/update-site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        old_url: oldUrl.trim(),
        new_url: newUrl.trim(),
        user_id: userId.trim(),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || data.error || "נכשל בתהליך העדכון");
    }
  },

  /**
   * שליפת פרטי אתר והיסטוריית בדיקות
   */
  async getSiteDetails(params: {
    siteId?: string | null;
    siteUrl?: string | null;
    userId?: string | null;
    forceCheck?: boolean;
  }): Promise<unknown> {
    const { siteId, siteUrl, userId, forceCheck } = params;
    
    const query = new URLSearchParams();
    if (siteId) query.append("id", siteId);
    if (siteUrl) query.append("url", siteUrl);
    if (userId) query.append("user_id", userId);
    if (forceCheck) query.append("forceCheck", "true");

    const endpoint = `/api/site-details?${query.toString()}`;

    const res = await authFetch(endpoint, {
      cache: "no-store", // 🚀 מונע שמירת תשובה ישנה בזיכרון מטמון
    });

    if (!res.ok) {
      throw new Error("נכשל בטעינת פרטי האתר וההיסטוריה");
    }

    return await res.json();
  },
};
