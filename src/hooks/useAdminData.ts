"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCookie } from "@/utils/cookies";
import { authService } from "@/services/auth.service";
import { CustomerReport } from "@/types/user";

export function useAdminData() {
  const router = useRouter();

  const [customers, setCustomers] = useState<CustomerReport[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loggedInUserId = getCookie("userId");
    const userRole = getCookie("userRole");

    if (userRole !== "admin" && loggedInUserId !== "admin") {
      const timer = setTimeout(() => {
        setError("🚫 גישה נדחתה. עמוד זה מיועד למנהלי מערכת בלבד.");
        setLoading(false);
        router.replace("/auth");
      }, 0);
      return () => clearTimeout(timer);
    }

    async function fetchAdminData() {
      try {
        const response = await fetch("/api/admin/overview");
        if (response.status === 401) {
          await authService.logout();
          router.replace("/auth");
          return;
        }
        if (!response.ok) {
          throw new Error("נכשל בטעינת נתוני מנהל מהשרת");
        }
        const data = await response.json();
        setCustomers(data);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("שגיאה בלתי צפויה בתקשורת עם השרת");
        }
      } finally {
        setLoading(false);
      }
    }

    fetchAdminData();
  }, [router]);

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalSitesCount = customers.reduce((acc, curr) => acc + curr.upSites + curr.downSites, 0);
  const totalUpSites = customers.reduce((acc, curr) => acc + curr.upSites, 0);
  const totalDownSites = customers.reduce((acc, curr) => acc + curr.downSites, 0);

  const handleManageCustomer = (userId: string) => {
    router.push(`/dashboard?viewAs=${userId}`);
  };

  return {
    customers,
    filteredCustomers,
    searchQuery,
    setSearchQuery,
    loading,
    error,
    totalSitesCount,
    totalUpSites,
    totalDownSites,
    handleManageCustomer,
  };
}