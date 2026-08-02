import { Site, SiteStats } from "@/types/site";

export const sitesService = {
  /**
   * שליפת רשימת האתרים של משתמש
   */
  async getSites(userId: string): Promise<Site[]> {
    const res = await fetch(`/api/list-sites?user_id=${userId}`);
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
    const res = await fetch("/api/add-site", {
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
    const res = await fetch(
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
    const res = await fetch("/api/update-site", {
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

    const res = await fetch(endpoint, {
      cache: "no-store", // 🚀 מונע שמירת תשובה ישנה בזיכרון מטמון
    });

    if (!res.ok) {
      throw new Error("נכשל בטעינת פרטי האתר וההיסטוריה");
    }

    return await res.json();
  },
};
