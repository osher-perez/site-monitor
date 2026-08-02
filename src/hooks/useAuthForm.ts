"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/auth.service";

interface UseAuthFormProps {
  isAdminMode?: boolean;
}

export function useAuthForm({ isAdminMode = false }: UseAuthFormProps = {}) {
  const router = useRouter();

  const [step, setStep] = useState<"email" | "login" | "register">("email");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    initialUrl: "",
    marketingConsent: false,
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // שלב א': בדיקה האם המייל קיים במערכת
  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    const cleanedEmail = formData.email.trim().toLowerCase();

    try {
      const res = await fetch(
        `/api/auth/check-email?email=${encodeURIComponent(cleanedEmail)}`,
      );
      const result = await res.json();

      if (!res.ok) {
        setErrorMessage(
          result.error || result.detail || "שגיאה בבדיקת כתובת האימייל",
        );
        return;
      }

      setFormData((prev) => ({ ...prev, email: cleanedEmail }));

      if (result.exists) {
        setStep("login");
      } else {
        if (isAdminMode) {
          setErrorMessage("🚫 שגיאה: משתמש זה אינו רשום כמנהל מערכת.");
          return;
        }
        setStep("register");
      }
    } catch {
      setErrorMessage("לא ניתן להתחבר לשרת לצורך בדיקת הנתונים");
    } finally {
      setLoading(false);
    }
  };

  // שלב ב': הגשת הטופס הסופי (התחברות / הרשמה)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      if (step === "register") {
        await authService.register({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          pass: formData.password,
        });

        // אם הוזן אתר ראשוני לניטור - נוסיף אותו מיד
        if (formData.initialUrl) {
          try {
            await fetch("/api/add-site", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                url: formData.initialUrl,
                user_id: formData.email,
              }),
            });
          } catch (err) {
            console.error("Failed to auto-add initial site:", err);
          }
        }

        router.push("/dashboard");
      } else if (step === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(
            data.detail || data.error || "הסיסמה שהוזנה אינה נכונה",
          );
        }

        // 🚀 זיהוי מקיף של תפקיד המשתמש מה-Response לקבלת ניתוב מדויק
        const detectedRole = data.userRole || data.user?.role;

        if (detectedRole === "admin" || isAdminMode) {
          router.push("/admin-panel");
        } else {
          router.push("/dashboard");
        }
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "אירעה שגיאה בביצוע הפעולה",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBackToEmail = () => {
    setStep("email");
    setErrorMessage(null);
    setFormData((prev) => ({
      ...prev,
      name: "",
      phone: "",
      password: "",
      initialUrl: "",
      marketingConsent: false,
    }));
  };

  return {
    step,
    formData,
    setFormData,
    loading,
    errorMessage,
    handleCheckEmail,
    handleSubmit,
    handleBackToEmail,
  };
}
