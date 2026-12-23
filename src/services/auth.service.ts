import { removeCookie } from "@/utils/cookies";

export const authService = {
  /**
   * הרשמת משתמש חדש
   */
  async register(formData: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<{ message: string; userId?: string }> {
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || data.error || "הרשמה נכשלה");
    }

    return data;
  },

  /**
   * יציאה מהמערכת ואיפוס עוגיות
   */
  async logout(): Promise<void> {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout API error:", err);
    } finally {
      removeCookie("userId");
      removeCookie("userRole");
      removeCookie("userName");
    }
  },
};